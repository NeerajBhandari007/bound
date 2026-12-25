"""Conversation camera for scene blocks (staging plan step 4).

Sources: animeStudio camera.ts conversationCamera + core/camera.ts (smoothDamp, zoom in log space, band()),
He/Cohen/Salesin 1996 "Virtual Cinematographer" idioms, Galvane 2015 continuity editing, vanshs22 GRAMMAR (every move
has a why). The camera is planned from the block (who is where at every moment), never guessed per frame:

  - every block opens on a wide establishing shot of the room, held until the first line or event
  - the camera frames a GROUP: the speaker and the person spoken to (one two-shot holds through a back-and-forth:
    no cut on every line); someone coming in and the person they come to; a strong reaction (one person, closer);
    a shot that asks for it ("camera": {"on": "you", "frame": "mcu"})
  - nobody is in the group before they are in the room (no framing an empty doorway, no camera ahead of the story)
  - a new group re-frames: a small change (centre shift < 0.35 frame, size ratio < 1.6) blends with a critically damped
    spring (smoothDamp, zoom in log space, ~1.2 s); anything bigger is a cut. A walker in the group is followed.
  - at least 1.5 s between camera changes; reactions and requests wait their turn or are dropped
  - framing: heads 10% from the top (the band is locked to the tallest head, so the room never bobs), only the bottom
    may crop, nobody else half in frame (they are taken in, or the frame slides until they are fully out), lead room
    on the side the subject faces, singles sit ~40% across with the open side toward whoever they face; a group too
    wide for the frame falls back to a single of the speaker
  - no handheld, no random moves. The camera stays inside the establishing view (zoom >= 1).
Output per shot: camera = {"track": [{t, cx, cy, zoom}], "why": [...], "move": "static", "handheld": 0, "planned": true};
the engine interpolates the keys (two keys at one time = a cut).
"""
import json, math, os, re
HERO = 'you'   # set by blocking.configure() (the cast member who is \"you\")
import stagemap as SM

POSE_LIFT = {'hang': 250, 'fly': 120}   # engine/lib/character.js pose 'lift' (body px at scale 1)
POSE_SINK = {'sitFloor': 150, 'sitFloorBreathe': 150, 'sitFloorHold': 150, 'sitFloorLookDown': 150, 'sitFloorNod': 150, 'kneel': 80}   # negative 'lift': the body is drawn that much lower,
# hips on the floor: frame the shorter body (crush c07 2026-12-14: Mike on the corridor floor fell out of the bottom of his ms/cu)
H_PER_SCALE = 440.0      # body height (head top to feet) per unit of actor scale (measured on the v2 cast)
HALF_W = 0.3             # half a body width, in body heights (arms at rest, plus a safety margin over the drawn box)
HALF_W_LYING = 1.0       # someone lying down: a body length to one side of the feet point (owner rule: nobody half-cropped; stagecheck 2026-12-07)
_UNDER = set()           # who is pinned under a prop right now (filled by _people)
_LYING = set()           # who is lying down at the time _people last looked
_LIFTED = set()          # who stands up a ladder / on the rig (liftM): never 'standing behind' a floor shot
def _hw(who, h):
    return (HALF_W_LYING if who in _LYING else HALF_W) * h
MIN_HOLD = 1.5
LYING_TOP = 0.3          # a lying body reaches about 30% of a standing height off the floor
LYING_BELOW = 0.3        # ...and a forward fall (lieFwd) draws the head this far below the standing feet point
SMOOTH = 0.3             # smoothDamp time: settles in about 4x this
DT = 1 / 15
LOOK = 0.4               # frame where people will be this far ahead (the camera anticipates a walker)
SIZES = {'fs': 1.15, 'mfs': 0.85, 'ms': 0.62, 'mcu': 0.5, 'cu': 0.36}   # big heads: the head is ~40% of the body
HAIR = 0.07              # hair and hats above the head-top point, in body heights   # fraction of the body shown from the head down
STRONG = {'shock', 'scared', 'surprised', 'cry', 'sad', 'angry', 'think', 'happy', 'love', 'smug'}


def _people(cast, m, t):
    """Everyone in the room and visible at t: {who: (x, y, h, facing)}."""
    out = {}
    for who, A in cast.items():
        if not A.here(t) or A.pos(t) is None or getattr(A, 'extra', False):
            continue
        u, w = A.pos(t)
        if m and m.get('kind') == 'room' and (u < -0.01 or u > 1.01 or w < -0.01):
            continue    # still beyond the doorway
        if m and m.get('kind') == 'room':
            q = SM.stand(m, u, w); x, y, sc = q['x'], q['y'], q['scale']
        else:
            x, y, sc = u, w, SM.stand(None, u, w)['scale']
        lift = (getattr(A, 'spec', None) or {}).get('liftM') or 0   # up a ladder / on a truss (2026-12-08): frame them up there
        y -= lift * H_PER_SCALE * sc / 1.55
        (_LIFTED.add if lift else _LIFTED.discard)(who)
        pose = A.rest
        for k in A.poses:
            if k[0] <= t:
                pose = k[1]
        hh = H_PER_SCALE * sc
        if pose in POSE_LIFT:   # the pose lifts the body (hanging from the bar): frame them up there, arms and bar too
            y -= POSE_LIFT[pose] * sc; hh *= 1.35   # (owner 2026-12-13: hanging Mike's head and the bar were cut off the top)
        elif FLOOR_FRAME and pose in POSE_SINK:   # sitting on the floor / kneeling: the head is lower, the feet point stays the floor line
            hh -= POSE_SINK[pose] * sc
        out[who] = (x, y, hh, A.facing(t) or 'right')
        (_LYING.add if pose in ('lie', 'fall', 'sleep', 'lieFwd', 'fallFwd') else _LYING.discard)(who)
        (_UNDER.add if getattr(A, 'under', False) else _UNDER.discard)(who)
    return out


# Motivated camera (owner 2026-12-11, "Miko's camera moves make sense, not a pattern"): style.cameraMotive = true.
# Every move has a reason from the line (shot camera.motive or a strong reaction); no reason = the camera holds still.
#   feeling -> cut in 10% wider, then a quick ease-out push-in (smoothDamp: ~80% in 0.45 s, ~90% in 0.6 s), then hold
#   end     -> slow pull back to the whole room over the shot (end of a scene)
#   place / talk / thing / joke / follow / hold -> still. Never the same move twice in a row. No automatic drift.
MOTIVE = False           # set by unbound.py from style.cameraMotive
FLOOR_FRAME = False      # set by unbound.py from style.floorFrame (crush 2026-12-14 on; finished episodes keep their framing)
PUSH = 1.10
MAX_ZOOM = 2.4           # background plates are rendered for this (sharper than this would be upscaled)


def item_frame(blk, item, P=None, with_=()):
    """(cx, cy, zoom) framing a set object of a 3D room ("camera": {"item": "rig", "with": ["priya"]}): its box from
    the room's room.json, projected with the room camera, plus anyone named in `with` (owner 2026-12-07: the hook
    must SHOW the rig over Priya before it falls). None when the set is not a 3D room or has no such item."""
    m = blk.get('map') or {}; pr = m.get('proj'); name = str(blk.get('set') or '')
    if not pr or not name.startswith('@'):
        return None
    try:
        R = json.load(open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets', 'library',
                                        'rooms', name[1:], 'room.json'), encoding='utf-8'))
    except OSError:
        return None
    f = next((f for f in R.get('furniture', []) if f.get('id') == item), None)
    if not f:
        return None
    x0, x1, z0, z1 = f['box']; top = f.get('top', 1.0); bot = max(0.0, top - 1.2) if top > 2 else 0.0
    pts = [SM._prj(pr['P'], x, y, z) for x in (x0, x1) for y in (bot, top) for z in (z0, z1)]
    for w_ in with_ or ():
        if P and w_ in P:
            x, y, h, _ = P[w_]; pts += [(x - _hw(w_, h), y), (x + _hw(w_, h), y - h * (1 + HAIR))]
    taken = set(with_ or ())
    for _ in range(6):
        xs, ys = [q[0] for q in pts], [q[1] for q in pts]
        w, h = max(xs) - min(xs), max(ys) - min(ys)
        z = min(1920 * 0.82 / max(1, w), 1080 * 0.82 / max(1, h))
        F = _clamp((min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2, z)
        bad = _partial(*F, list(taken), P or {})   # nobody half in frame: take them in
        if not bad:
            break
        for who, l, r in bad:
            x, y, hh, _ = P[who]; taken.add(who); pts += [(l, y), (r, y - hh * (1 + HAIR))]
    return F


def _clamp(cx, cy, z):
    z = min(MAX_ZOOM, max(1.0, z))
    return (min(max(cx, 960 / z), 1920 - 960 / z), min(max(cy, 540 / z), 1080 - 540 / z), z)


def frame(group, size, P, lead=None):
    """(cx, cy, zoom) that frames the people in `group` (who list) at shot size `size`."""
    G = [P[g] for g in group if g in P]
    if not G:
        return (960, 540, 1.0)
    if size == 'ws':
        return (960, 540, 1.0)
    h = max(g[2] for g in G)
    lying = [g for g in group if g in P and g in _LYING]
    # someone lying on the floor is low and long (owner rule: nobody half-cropped): their top is near the floor
    top = min(P[g][1] - P[g][2] * (LYING_TOP if g in _LYING else 1 + HAIR) for g in group if g in P)
    x0 = min(P[g][0] - _hw(g, P[g][2]) for g in group if g in P); x1 = max(P[g][0] + _hw(g, P[g][2]) for g in group if g in P)
    if size == 'auto':
        size = 'ms' if len(G) == 1 else 'mfs'
    z_h = 1080 * 0.9 / (SIZES[size] * h)
    z_w = 1920 * 0.86 / max(1, (x1 - x0))
    z = min(z_h, z_w)
    if FLOOR_FRAME:   # place the head band with the zoom the shot will really get (it is capped at MAX_ZOOM later;
        z = min(z, MAX_ZOOM)   # crush c07 2026-12-14: an uncapped 7x put a floor-sitter's head at the bottom edge)
    if len(G) == 1:
        x, f = G[0][0], (lead or G[0][3])
        cx = x + (1 if f == 'right' else -1) * 0.1 * 1920 / z      # subject ~40% across, open side ahead of them
    else:
        cx = (x0 + x1) / 2
    cy = top + (540 - 0.1 * 1080) / z                                # heads 10% from the top (the band)
    if size == 'fs':
        cy = top + SIZES['fs'] * h / 2 - 0.03 * h
    if lying:   # the whole lying body (it is all at floor level) stays in frame, never cut at the bottom edge
        bottom = max(P[g][1] for g in lying) + LYING_BELOW * h   # a forward fall lands below the feet point
        if len(lying) == len(G):
            cy = (top + bottom) / 2
            for _ in range(3):   # anyone standing behind the floor shot keeps their head: widen up to it
                hw_ = 960 / z
                tops = [y_ - h_ * (1 + HAIR) for w_, (x_, y_, h_, f_) in P.items()
                        if w_ not in group and w_ not in _UNDER and w_ not in _LYING and w_ not in _LIFTED and abs(x_ - cx) < hw_ + _hw(w_, h_) and y_ - h_ < cy + 540 / z]
                if not tops or min(tops) >= cy - 540 / z:
                    break
                t_ = min(tops) - 0.03 * h; z = min(z, 1080 / max(1, bottom - t_)); cy = (t_ + bottom) / 2
        elif cy + 540 / z < bottom:
            z = min(z, 1080 * 0.92 / max(1, bottom - top + 0.1 * h)); cy = max(top + (540 - 0.08 * 1080) / z, bottom - 540 / z)
        if len(G) == 1:
            cx = (x0 + x1) / 2
    return _clamp(cx, cy, z)


def _extras(cast, m, t):
    """Background extras standing still at t: {who: (x, y, h)} (a walking extra crossing the edge is a normal entrance)."""
    out = {}
    for who, A in cast.items():
        if not getattr(A, 'extra', False) or not A.here(t) or A.pos(t) is None or not A.here(t + 0.3) or A.pos(t + 0.3) is None:
            continue
        (u, w), (u2, w2) = A.pos(t), A.pos(t + 0.3)
        if abs(u - u2) + abs(w - w2) > 1e-3 or not (m and m.get('kind') == 'room') or u < -0.01 or u > 1.01 or w < -0.01:
            continue
        q = SM.stand(m, u, w); out[who] = (q['x'], q['y'], H_PER_SCALE * q['scale'])
    return out


def _edge_cut(cx, cy, z, E, skip=()):
    """Extras cut by the left/right frame edge: [(l, r)]."""
    hw, out = 960 / z, []
    for who, (x, y, h) in E.items():
        if who in skip:
            continue
        l, r = x - HALF_W * h, x + HALF_W * h
        if y - h < cy + 540 / z and r > cx - hw and l < cx + hw and (l < cx - hw or r > cx + hw):
            out.append((l, r))
    return out


def _slide_extras(F, grp, P, E):
    """Owner rule (nobody half-cropped, c04 2026-12-08: a background kid cut in half at the frame edge): slide the frame
    sideways, by the smallest amount, until no still-standing extra is half in it; the group and story people stay
    clean. If no slide works the frame is kept as it was."""
    cx0, cy0, z0 = F
    if not _edge_cut(cx0, cy0, z0, E) or z0 <= 1.0001:
        return F
    gl = min((P[g][0] - _hw(g, P[g][2]) for g in grp if g in P), default=cx0); gr = max((P[g][0] + _hw(g, P[g][2]) for g in grp if g in P), default=cx0)
    top = min((P[g][1] - P[g][2] * (1 + HAIR) for g in grp if g in P), default=cy0 - 540 / z0)
    for k in (1.0, 0.94, 0.88, 0.82, 0.76):   # slide first; widen a little only when a slide alone cannot clear everyone
        z = max(1.0, z0 * k); hw = 960 / z
        cy = min(max(top + (cy0 - 540 / z0 - top) * k + 540 / z, 540 / z), 1080 - 540 / z)   # heads keep their band
        cx = min(max(cx0, hw), 1920 - hw)
        bad = _edge_cut(cx, cy, z, E)
        opts = [cx] + sorted({o for l, r in bad for o in (l - hw - 4, r + hw + 4, r - hw + 4, l + hw - 4)}, key=lambda o: abs(o - cx0))
        for o in opts:
            if abs(o - cx0) > 0.5 * hw or not (hw - 1e-6 <= o <= 1920 - hw + 1e-6) or o - hw > gl or o + hw < gr:
                continue
            if not _edge_cut(o, cy, z, E) and not _partial(o, cy, z, grp, P):
                return (o, cy, z)
        if z <= 1.0001:
            break
    return F


def _partial(cx, cy, z, group, P, skip_under=False):
    """People (not in the group) cut by the left/right edge of frame (cx, cy, z): [(who, l, r)]."""
    hw, out = 960 / z, []
    for who, (x, y, h, f) in P.items():
        if who in group or (skip_under and who in _UNDER):
            continue   # deciding IF a close-up can be had: someone pinned under a prop never rules it out (the framing then slides or widens)
        l, r = x - _hw(who, h), x + _hw(who, h)
        if y < cy - 540 / z + 0.05 * h:
            continue   # up a ladder / on the rig and all above the frame (2026-12-08, c07): not cut, nothing to take in
        top = y - (LYING_TOP if who in _LYING else 1.0) * h   # someone lying on the floor is low: a close-up above them is clean
        if top < cy + 540 / z and r > cx - hw and l < cx + hw and (l < cx - hw or r > cx + hw):
            out.append((who, l, r))
    return out


def _sides(F, group, P, close=False):
    """Nobody half in frame: slide until they are fully out (only if that cuts nobody else and keeps the group),
    else take them in. A close-up (mcu, cu) of one person first tightens, subject centred, to push a neighbour out;
    when no clean close-up exists the returned group is bigger than the one asked for."""
    cx, cy, z = F; group = list(group)
    for _ in range(8):
        bad = _partial(cx, cy, z, group, P)
        if not bad:
            return (cx, cy, z), group
        who, l, r = bad[0]; hw = 960 / z
        if close and len(group) == 1 and group[0] in P:
            sx = P[group[0]][0]; gap = min(abs(sx - l), abs(sx - r)) if not (l < sx < r) else 0
            if gap > 0 and 960 / gap * 1.04 <= frame(group, 'cu', P)[2] * 1.05:
                nz = max(z, 960 / gap * 1.04); top = P[group[0]][1] - P[group[0]][2] * (1 + HAIR)
                if not _partial(sx, top + 432 / nz, nz, group, P):
                    cx, cy, z = _clamp(sx, top + 432 / nz, nz); continue
        gl = min(P[g][0] - _hw(g, P[g][2]) for g in group if g in P); gr = max(P[g][0] + _hw(g, P[g][2]) for g in group if g in P)
        ncx = (l - hw - 4) if (l + r) / 2 > cx else (r + hw + 4)
        if ncx - hw <= gl and ncx + hw >= gr and 960 / z <= ncx <= 1920 - 960 / z and not _partial(ncx, cy, z, group, P):
            cx = ncx; continue
        group.append(who)
        cx, cy, z = frame(group, 'mfs', P)
    return (cx, cy, z), group


def _exit_start(cast, who, t):
    """When who is on their way out at t (their time in the scene ends after the walk they are on): the walk's start."""
    A = cast.get(who)
    if not A:
        return None
    for a, b in A.present:
        if b is None or not (a <= t <= b + 0.05):
            continue
        for w0, w1 in getattr(A, 'walks', []):
            if w0 <= t + 1e-6 and abs(w1 - b) < 0.35:
                return w0
    return None


def plan_block(blk, shots_in, t0, t1, log=None):
    """Plan the camera over a block; writes camera tracks into the block's shots (chapter-time start/end on each)."""
    cast, m = blk['cast'], blk['map']
    B = blk['spec']; lines = sorted(B.get('_lines', []), key=lambda x: x[1]); events = B.get('_events', [])
    # 1. wanted framings (t, group, size, why, priority)
    want = [(t0, None, 'ws', 'establishing: the whole room', 3)]
    first = min([l[1] for l in lines] + [e[1] for e in events if e[0] == 'enter'] + [t1])
    for sp, ls, le, to in lines:
        want.append((ls - 0.25, [sp, to], 'auto', f'{sp} talks to {to}', 2))
    hits, arcs, gone, slam = [], [], {}, {}
    for kind, t, who, x, arr in events:
        if getattr(cast.get(who), 'extra', False):
            continue   # background extras (a seated class, passers-by) react in whatever shot is up; they never steer the camera
        if kind == 'enter':
            tgt = x or (HERO if who != HERO else None)
            # an entrance is seen whole: the newcomer and who they come to, full figure; nobody to come to -> hold wide
            want.append((t, [who, tgt] if tgt else None, 'fs' if tgt else 'ws', f'{who} comes in' + (f' to {tgt}' if tgt else ' (wide)'), 2))
        elif kind == 'exit':
            # an exit is seen: the leaver and whoever is near them, full figure, from just before they set off
            want.append((max(t0, t - 0.4), [who], 'fs', f'{who} leaves', 1)); gone[who] = arr
        elif kind == 'action' and re.match(r'(hit|knock|drop|getUp|blockHit)', arr):
            if arr == 'getUp' and who in slam:   # thrown to the floor: that he gets up again is seen, with the one who threw him
                want.append((t, [who, slam.pop(who)], 'fs', f'{who} gets up again', 1))
            continue   # what a blow does to somebody plays in the picture of the blow
        elif kind == 'action':   # 3D (2026-12-15; Bordwell on Jackie Chan: the blow and what it does stay in ONE picture, no cut before it has landed)
            if arr == 'setDown' and x and x not in cast:
                continue   # laid on a piece of the room (2026-12-21, the file on the table): hand and table are in the picture already, a cut here jumped behind a lamp at the very moment it lands
            sp = (B.get('_3d') or {}).get(arr, {}); fx_ = sp.get('fx') or {}
            if sp.get('lifts') and x:
                slam[x] = who
            if arr == 'throwDown':
                x = next((k for k, v in slam.items() if v == who), x)
            wide = sp.get('lifts') or arr == 'throwDown' or sp.get('far') or sp.get('travel') or re.search(r'^(super|powerBig|powerSummon)', arr)
            want.append((max(t0, t - 0.5), [w for w in (who, x) if w], 'ws' if wide else 'fs', f'{who}: {arr}' + (f' on {x}' if x else '') + (' (wide: it needs the room)' if wide else ''), 1))
            if sp.get('strike'):
                hits.append(t + 0.42)
                if x and not getattr(cast.get(x), 'extra', False):
                    want.append((t + 0.42 + 1.3, [x], 'fs', f'{x} after the {arr}', 2))
            if fx_.get('power') in ('charge', 'rise'):
                arcs.append((t, arr))
        elif kind == 'face' and x in STRONG:
            want.append((t, [who], 'mcu', f'{who} reacts ({x})' + (' [feeling]' if MOTIVE else ''), 1))
    for s in shots_in:
        c = s.get('camera') or {}
        if c.get('plan') is False:
            continue
        if c.get('item'):
            want.append((s['start'], ['@item:' + c['item']] + list(c.get('with') or []), 'item', f'asked for by the shot (the {c["item"]})', 0))
        if c.get('on'):
            on = c['on'] if isinstance(c['on'], list) else [c['on']]
            want.append((s['start'], on, c.get('frame', 'auto'), f'asked for by the shot ({",".join(on)} {c.get("frame", "auto")})'
                         + (f' [{c["motive"]}]' if MOTIVE and c.get('motive') else ''), 0))
    # a shot that asks for its own framing holds it: automatic reaction / talk push-ins inside it are dropped (2026-12-08
    # c02: a reaction blend inside each asked shot read as camera shake). Entrances and exits still steer the camera.
    asked = [(s['start'], s['end']) for s in shots_in if (s.get('camera') or {}).get('on') or (s.get('camera') or {}).get('item')]
    want = [w_ for w_ in want if w_[4] == 0 or not (' reacts (' in w_[3] or ' talks to ' in w_[3])
            or not any(a0 - 0.01 <= w_[0] < a1 for a0, a1 in asked)]
    # a close-up that cannot be clean (people shoulder to shoulder) is not cut to: the reaction plays in the current shot
    keep = []
    for w_ in want:
        t, g, size = w_[0], w_[1], w_[2]
        if size in ('mcu', 'cu') and g and len(g) == 1 and w_[4] == 0:
            keep.append(w_); continue   # owner 2026-12-09 'edge cuts OK': a close-up the shot asks for is kept even when a neighbour is cut at the edge (c08 line-up stayed wide)
        if size in ('mcu', 'cu') and g and len(g) == 1:
            def unclean(tt):
                P = _people(cast, m, min(t1, tt + LOOK))
                return g[0] in P and bool(_partial(*frame(g, size, P), g, P, skip_under=True))
            if any(unclean(t + k * 0.2) for k in range(int(MIN_HOLD / 0.2) + 1)):
                if log:
                    cut_ = sorted({c_[0] for k in range(int(MIN_HOLD / 0.2) + 1) for P_ in [_people(cast, m, min(t1, t + k * 0.2 + LOOK))]
                                   if g[0] in P_ for c_ in _partial(*frame(g, size, P_), g, P_)})
                    log(f'camera: no clean close-up of {g[0]} at {t:.1f}s ({w_[3]}; cut by {",".join(cut_)}): stays on the current shot')
                if w_[4] == 0:   # asked for by the shot: frame the group instead
                    keep.append((t, g, 'auto', w_[3] + ' (as a group: no clean close-up)', 0))
                continue
        keep.append(w_)
    # a shot that asks for its own framing at the block's start replaces the establishing wide (owner 2026-12-08 hook:
    # the wide was queued behind it and blended in 0.5 s at +1.5 s, a jerky pull-out the stagecheck flagged as camshake)
    if any(w_[4] == 0 and w_[0] <= t0 + 0.05 for w_ in keep):
        keep = [w_ for w_ in keep if w_[3] != 'establishing: the whole room']
    want = sorted(keep, key=lambda x: (x[0], x[4]))
    # 2. schedule: at least MIN_HOLD between changes; the establishing shot holds until the first line/event
    segs = []
    for t, g, size, why, pr in want:
        t = max(t0, t)
        moved_ = (MOTIVE and re.search(r'\[(feeling|end)\]', why)) or (B.get('_3d') and why.endswith(' leaves'))   # a reasoned move on the same framing is still a new segment
        if segs and (g, size) == (segs[-1][1], segs[-1][2]) and not moved_:
            continue
        # a cut the shot asks for is not pushed back by an automatic one just before it (2026-12-08, c06: "Mum is
        # standing" stayed on you 0.8 s because mum's entrance cut came 0.7 s earlier): the automatic one goes
        while pr == 0 and segs and segs[-1][4] != 0 and t < segs[-1][0] + MIN_HOLD and len(segs) > 1:
            segs.pop()
        if segs and (g, size) == (segs[-1][1], segs[-1][2]) and not moved_:
            continue
        if segs and t < segs[-1][0] + MIN_HOLD:
            t = segs[-1][0] + MIN_HOLD                                 # wait its turn (never drop what is showing)
            if t >= t1 - 0.5:
                continue
        segs.append((t, g, size, why, pr))
    # 2b. who is in each segment's frame is decided once for the whole segment: anyone who would be half in frame at any
    #     moment is taken in from the start (a frame that slides or widens mid-shot reads as a whip pan)
    seg_grp = []
    for i, (ts, g, size, why, pr) in enumerate(segs):
        te = segs[i + 1][0] if i + 1 < len(segs) else t1
        if g is None or size in ('ws', 'item'):
            seg_grp.append(None); continue
        grp = list(g); tt = ts
        if B.get('_3d') and why.endswith(' leaves'):
            seg_grp.append(grp); continue              # 3D: the camera goes with the one who leaves; whoever stays may slip out of the picture
        if pr == 0 and size in ('ms', 'mcu', 'cu'):   # owner 2026-12-09 'edge cuts OK': a close framing the shot asks for keeps its people;
            seg_grp.append(grp); continue              # a neighbour cut at the edge is fine (c08 line-up: every close shot grew back to the wide)
        while tt <= te + 1e-6:
            P = _people(cast, m, min(t1, tt + LOOK)); cur_g = [x for x in grp if x in P]
            for _ in range(8):
                cur_g = [x for x in grp if x in P]
                if not cur_g:
                    break
                bad = _partial(*frame(cur_g, size, P), cur_g, P)
                if not bad:
                    break
                grp += [w_ for w_, l, r in bad if w_ not in grp]
            tt += DT
        seg_grp.append(grp)
    # 3. simulate: targets per sample, cut or blend at each change, smoothDamp toward moving targets
    track, whys = [], []
    cur = None; vel = [0.0, 0.0, 0.0]; t = t0; seg_i = -1; last = None; last_grp = None; last_move = None; inplace = set()
    seg_slide = {}; door_F = None
    while t <= t1 + 1e-6:
        while seg_i + 1 < len(segs) and segs[seg_i + 1][0] <= t + 1e-6:
            seg_i += 1
        _, g, size, why, _ = segs[seg_i]
        P = _people(cast, m, min(t1, t + LOOK))
        grp = [x for x in (seg_grp[seg_i] or list(P)) if x in P] or list(P)
        # someone walking out (owner 2026-12-07: mom's storm-out happened off screen) stays in the shot, but the frame
        # holds where they started: they are seen walking out of it, and it never follows them to the door
        PF = dict(P)
        for x in grp:
            ws = _exit_start(cast, x, t)
            thr = getattr(cast.get(x), 'through', None) if B.get('_3d') else None   # 3D: a camera that travels goes with them as far as the door
            if ws is not None and thr is not None:
                ws = min(t + LOOK, thr)
            if ws is not None:
                p0 = _people(cast, m, ws).get(x)
                if p0:
                    PF[x] = p0
        F = frame(grp, size if g is not None and size != 'item' else 'ws', PF)
        if size == 'item':
            F = item_frame(blk, g[0][6:], P, g[1:]) or F
        if size != 'ws' and len(grp) > 1 and F[2] <= 1.0001 and frame(grp[:1], 'ms', P)[2] > 1:   # too wide: single of the speaker
            F = frame(grp[:1], 'ms', P, lead=('right' if P[grp[1]][0] > P[grp[0]][0] else 'left'))
            grp = grp[:1]
            F, grp = _sides(F, grp, P)   # the single must not half-cut a neighbour either (stagecheck crop, 2026-12-07)
        if size in ('mcu', 'cu') and segs[seg_i][4] != 0:
            F, grp = _sides(F, grp, P, close=True)
        if g is not None and size not in ('ws', 'item'):
            # decided once per segment (a per-frame decision flips and shakes the camera), then kept as an offset
            if seg_i not in seg_slide:
                F2 = _slide_extras(F, grp, P, _extras(cast, m, min(t1, t + LOOK)))
                seg_slide[seg_i] = (F2[0] - F[0], F2[1] - F[1], F2[2] / F[2])
            dx, dy, kz = seg_slide[seg_i]
            if (dx, dy, kz) != (0.0, 0.0, 1.0):
                F = _clamp(F[0] + dx, F[1] + dy, F[2] * kz)
        if B.get('_3d') and why.endswith(' leaves'):
            if g[0] in P:
                door_F = F
            elif door_F and t < gone.get(g[0], 0) + 1.2:
                F, grp = door_F, list(last_grp or grp)   # stays until the door has shut
        mv_ = (re.search(r'\[(\w+)\]', segs[seg_i][3]) or [None, None])[1] if MOTIVE else None
        if mv_ == 'end':
            ts_ = segs[seg_i][0]; te_ = segs[seg_i + 1][0] if seg_i + 1 < len(segs) else t1
            k_ = min(1.0, max(0.0, (t - ts_ - 0.3) / max(0.5, te_ - ts_ - 0.5))); k_ = k_ * k_ * (3 - 2 * k_)
            F = (F[0] + (960 - F[0]) * k_, F[1] + (540 - F[1]) * k_, math.exp(math.log(F[2]) * (1 - k_)))
        tgt = [F[0], F[1], math.log(F[2])]
        new_seg = seg_i != last
        # the people in frame changed inside a segment (an exit, an entrance): same rule as a new segment, so a big
        # change is a clean cut, never a half-second push-in (stagecheck counted one as two cuts 0.1 s apart)
        regroup = not new_seg and last_grp is not None and set(grp) != set(last_grp)
        if cur is None:
            cur = tgt[:]; track.append((t, F, True)); whys.append((t, segs[seg_i][3], 'cut'))
        elif new_seg or regroup:
            z0 = math.exp(cur[2]); small = abs(tgt[0] - cur[0]) * z0 / 1920 < 0.35 and abs(tgt[2] - cur[2]) < math.log(1.6)
            if new_seg and segs[seg_i][4] == 0:   # a framing the shot asks for is a new picture: cut to it (2026-12-07:
                # the rig insert became a slow push), unless it is nearly the same framing (that would be a jump cut)
                small = abs(tgt[0] - cur[0]) * z0 / 1920 < 0.08 and abs(tgt[2] - cur[2]) < math.log(1.15)
            elif new_seg and ' comes in' in segs[seg_i][3] and tgt[2] < cur[2] - math.log(1.08):
                # pipeline fix 5 (owner 2026-12-07 "the guard steps in, the camera moves back but he comes from the
                # front"; still seen at 8:17 of what-if-every-laugh): an entrance never pulls the camera back while the
                # newcomer walks in. It is a clean cut to the wider framing.
                small = False
            push_ = MOTIVE and new_seg and mv_ == 'feeling' and last_move != 'push'
            if MOTIVE and new_seg and mv_ == 'feeling' and not push_ and log:
                log(f'camera: no push-in at {t:.1f}s: the shot before already pushed in (never the same move twice)')
            if push_ and small:   # same framing: push in from where the camera is (no jump cut)
                inplace.add(seg_i)
            elif push_:
                small = False
            if small:
                whys.append((t, segs[seg_i][3], 'blend'))
            else:
                track.append((t, (cur[0], cur[1], math.exp(cur[2])), False))      # hold the old framing up to the cut
                cur = tgt[:]; vel = [0.0, 0.0, 0.0]
                if push_:   # cut in a little wider, the smoothDamp below is the quick ease-out push
                    cur[2] = max(0.0, tgt[2] - math.log(PUSH))
                whys.append((t, segs[seg_i][3] + (' -> quick push-in' if push_ else ''), 'cut'))
                track.append((t, (cur[0], cur[1], math.exp(cur[2])), True))
            if MOTIVE and new_seg:
                last_move = 'push' if push_ else ('pull' if mv_ == 'end' else 'hold')
                if mv_ == 'end':
                    whys.append((t, segs[seg_i][3] + ' -> slow pull back to the room', 'move'))
                elif seg_i in inplace:
                    whys.append((t, segs[seg_i][3] + ' -> quick push-in (same framing, no cut)', 'move'))
        if seg_i in inplace:
            tgt[2] = min(math.log(MAX_ZOOM), tgt[2] + math.log(PUSH))
        last = seg_i; last_grp = grp
        # smoothDamp (Unity / animeStudio core/camera.ts) on cx, cy, log zoom
        om = 2 / SMOOTH; x = om * DT; ex = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x)
        for i in range(3):
            ch = cur[i] - tgt[i]; tmp = (vel[i] + om * ch) * DT
            vel[i] = (vel[i] - om * tmp) * ex; cur[i] = tgt[i] + (ch + tmp) * ex
        if not (track and track[-1][2] and abs(track[-1][0] - t) < 1e-9):
            track.append((t, (cur[0], cur[1], math.exp(cur[2])), False))
        t += DT
    # 3a. a blow that lands: a quick push of 8 % (0.1 s in, 0.5 s out), the only fast move there is
    for h in hits:
        for i, (tt, F_, cut_) in enumerate(track):
            k_ = 0 if tt < h - 0.1 or tt > h + 0.55 else (tt - h + 0.1) / 0.1 if tt < h else 1 - (tt - h) / 0.55
            if k_ > 0:
                k_ = k_ * k_ * (3 - 2 * k_); track[i] = (tt, _clamp(F_[0], F_[1], F_[2] * (1 + 0.08 * k_)), cut_)
    # 3b. no flash frames (owner 2026-12-07: a 2-frame close-up "flicker" at 6 s): when a cut is followed by another cut
    #     sooner than MIN_HOLD, the first one is dropped and the old framing holds until the second
    while True:
        cuts = [i for i, p in enumerate(track) if p[2] and i > 0]
        pair = next(((a, b) for a, b in zip(cuts, cuts[1:]) if track[b][0] - track[a][0] < MIN_HOLD - 1e-6), None)
        if not pair:
            break
        a, b = pair; old = track[a - 1][1]
        for i in range(a, b - 1):   # b - 1 is the hold key written just before the second cut
            track[i] = (track[i][0], old, False)
        if b - 1 > a:
            track[b - 1] = (track[b - 1][0], old, False)
        whys[:] = [(tt, w, ('dropped (too close to the next cut)' if k == 'cut' and abs(tt - track[a][0]) < 1e-6 else k)) for tt, w, k in whys]
        if log:
            log(f'camera: cut at {track[a][0]:.2f}s dropped: the next cut is {track[b][0] - track[a][0]:.2f}s later (no flash frames)')
    # 4. per shot: keys (shot time), cuts as two keys at one time, holds compressed
    for si_, s in enumerate(shots_in):
        s0, s1 = s['start'], s['end']
        if (s.get('camera') or {}).get('plan') is False:   # a hand camera ("focus": [x, y], "zoom"): kept as written (2026-12-09,
            s['camera'] = dict(s['camera'], planned=False)  # a long truck / a pole at the plate's edge the planner's wide crops)
            continue
        keys = []
        # the track's own value at the shot's first and last instant, so a shot change inside a block is seamless
        # (owner 2026-12-07 qa: a 5 px camera jump at 19.9 s; the point before s0 used to be clamped onto t=0)
        def at(tq, after):
            """track value at time tq; at a cut instant, after=True gives the new framing, after=False the old one"""
            before = [p for p in track if p[0] < tq - 1e-9]
            same = [p for p in track if abs(p[0] - tq) < 1e-9]
            later = [p for p in track if p[0] > tq + 1e-9]
            if same:
                return same[-1] if after else same[0]
            if before and later:
                p0, p1 = before[-1], later[0]
                k = (tq - p0[0]) / (p1[0] - p0[0])
                return (tq, tuple(x + (y - x) * k for x, y in zip(p0[1], p1[1])), False)
            return (before or later or [None])[-1 if before else 0]
        inner = [p for p in track if s0 + 1e-9 < p[0] < s1 - 1e-9 or (p[2] and abs(p[0] - s0) < 1e-9)]
        first = at(s0, True)
        pts = ([] if inner and inner[0][2] and abs(inner[0][0] - s0) < 1e-9 else [(s0, first[1], False)]) + inner
        last = at(s1, False)
        if last and (not pts or pts[-1][0] < s1 - 1e-9):
            pts.append((s1, last[1], False))
        # 2026-12-14 (QA FLASH c01 0:39; 54 stubs in one episode): a framing change a frame or two after the shot's start
        # left the old framing on screen for 0.00-0.09 s = a flash frame. The shot change is already a cut, so a change
        # within 0.3 s of the start lands ON the start; one within 0.3 s of the end waits for the next shot (whose first
        # key is the track's new framing anyway).
        ci_ = next((k for k, p in enumerate(pts) if p[2] and 1e-9 < p[0] - s0 < 0.3), None)
        if ci_ is not None:
            pts = [(s0, pts[ci_][1], False)] + pts[ci_ + 1:]
        ce_ = next((k for k, p in enumerate(pts) if k > 0 and p[2] and 1e-9 < s1 - p[0] < 0.3), None)
        if ce_ is not None:
            pts = pts[:ce_] + [(s1, pts[ce_ - 1][1], False)]
        for t, (cx, cy, z), is_cut in pts:
            kk = {'t': round(max(0.0, t - s0), 3), 'cx': round(cx, 1), 'cy': round(cy, 1), 'zoom': round(z, 4)}
            if is_cut and keys:
                kk['cut'] = True
            keys.append(kk)
        keys = _compress(keys)
        # owner 2026-12-07 ("is the pace slow? compare to Miko"): measured on 3 Miko videos, the whole picture is moving
        # 75-91% of the time (a slow push / drift on every shot) and never still for more than 2 s; preview2 was still
        # in 41% of its seconds (9 s at most). Every planned shot now breathes: a slow push-in (0.9 %/s, 4 % at most)
        # and a small sideways drift, alternating direction shot to shot. "drift": false on the shot or camera holds.
        if not MOTIVE and s.get('drift', True) is not False and (s.get('camera') or {}).get('drift', True) is not False and keys:
            # a framed (zoomed) shot drifts OUT: pulling back never cuts anyone the framing kept whole (a push-in
            # cropped kid4 at the edge); the wide room view (zoom ~1) pushes in a little and slides sideways
            d_ = max(0.5, s1 - s0); amt = min(0.04, 0.009 * d_); sgn = 1 if si_ % 2 == 0 else -1
            if len(keys) == 1:
                keys.append(dict(keys[0], t=round(d_, 3)))
            for kk in keys:
                f_ = kk['t'] / d_
                if kk['zoom'] > 1.05:
                    kk['zoom'] = round(max(1.0, kk['zoom'] * (1 - amt * f_)), 4)
                else:
                    kk['zoom'] = round(kk['zoom'] * (1 + amt * f_), 4)
                    kk['cx'] = round(kk['cx'] + sgn * 8.0 * d_ * f_, 1)
        c = {k: v for k, v in (s.get('camera') or {}).items() if k in ('on', 'frame', 'item', 'with', 'real', 'arc', 'rise', 'straight', 'live', 'turn', 'spot', 'part', 'hands', 'clear', 'handR', 'handAt')}
        if B.get('_3d') and 'arc' not in c and any(s0 - 0.5 <= t < s1 - 0.6 for t, _ in arcs):
            c['arc'] = 14   # a power gathers: the camera circles them a little
        c.update({'track': keys, 'move': 'static', 'handheld': 0, 'planned': True,
                  'why': [f'{round(t - s0, 2)}s {kind}: {w}' for t, w, kind in whys if s0 - 0.01 <= t < s1]})
        if B.get('_3d'):   # the scene camera (kit3d/director.js) finds the angles itself: when, who and how close is all it needs
            c['segs'] = [{'t': round(max(0.0, t - s0), 3), 'kind': kind, 'on': list(next((g_[1] for g_ in reversed(segs) if g_[0] <= t + 0.05), ()) or ()), 'size': next((g_[2] for g_ in reversed(segs) if g_[0] <= t + 0.05), None), 'why': w} for t, w, kind in whys if s0 - 0.01 <= t < s1]
        s['camera'] = c
        s['foreground'] = s.get('foreground', 'none')
    return segs, whys


def _compress(keys, tol=0.6):
    """Drop keys that a straight line between neighbours reproduces (holds become two keys). Cuts are kept."""
    if len(keys) < 3:
        return keys
    out = [keys[0]]
    for i in range(1, len(keys) - 1):
        a, b, c = out[-1], keys[i], keys[i + 1]
        if b.get('cut') or c.get('cut'):
            out.append(b); continue
        span = c['t'] - a['t']
        if span <= 0:
            out.append(b); continue
        r = (b['t'] - a['t']) / span
        if all(abs(a[q] + (c[q] - a[q]) * r - b[q]) < (tol if q != 'zoom' else tol / 1000) for q in ('cx', 'cy', 'zoom')):
            continue
        out.append(b)
    out.append(keys[-1])
    return out
