"""Stage maps for the Python planner (staging plan step 2).

The maps come from the engine itself (engine/lib/stage.js, through tools/stagemap.mjs), so the planner and the
drawing can never disagree. A room point is (u, w): u 0..1 across the back wall, w depth (0 = back wall, 1 = near
edge of the drawn floor). stand() is the same projection as Stage.P in stage.js.
"""
import json, math, os, subprocess, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ENGINE = os.path.join(ROOT, 'engine')
_cache = {}


def maps_for(specs):
    """[set spec] -> [stage map or None]; one node call for all the specs not seen before."""
    keys = [json.dumps(s, sort_keys=True) for s in specs]
    todo = [k for k in dict.fromkeys(keys) if k not in _cache]
    if todo:
        r = subprocess.run(['node', os.path.join(ROOT, 'tools', 'stagemap.mjs'), ENGINE], input='[' + ','.join(todo) + ']',
                           capture_output=True, text=True, encoding='utf-8', check=True)
        for k, m in zip(todo, json.loads(r.stdout)):
            if m and m.get('proj') and not any(n.startswith('seat_') for n in m.get('marks') or {}):   # a room with chairs has class seats by itself (2026-12-17)
                pr = m['proj']
                for f in m.get('items') or []:
                    b = f.get('box')
                    if b and f.get('seat') and re.search(r'chair|stool|seat', f['id'], re.I) and max(abs(b[1] - b[0]), abs(b[3] - b[2])) < 0.75:
                        m.setdefault('marks', {})['seat_' + f['id']] = [((b[0] + b[1]) / 2 - pr['xL']) / (pr['xR'] - pr['xL']), ((b[2] + b[3]) / 2 - pr['zB']) / (pr['zF'] - pr['zB'])]
            _cache[k] = m
    return [_cache[k] for k in keys]


def map_for(spec):
    return maps_for([spec])[0]


def spread(g, w):
    return 1 / (1 + (1 / g['K'] - 1) * w)


BODY_PX = 440  # drawn body height at scale 1 (stage.js BODY_PX)


def _prj(P, x, y, z):
    h = [R[0] * x + R[1] * y + R[2] * z + R[3] for R in P]
    return h[0] / h[2], h[1] / h[2]


def stand(m, u, w):
    """Feet point and scale of floor point (u, w) in a room map. Open maps take (x, y)."""
    if not m or m.get('kind') != 'room':
        return {'x': u, 'y': w, 'scale': min(2.2, max(0.35, 1 + (w - 900) * 0.0019))}
    if m.get('proj'):   # 3D room (stage.js of3d)
        pr = m['proj']; x = pr['xL'] + u * (pr['xR'] - pr['xL']); z = pr['zB'] + w * (pr['zF'] - pr['zB'])
        fx, fy = _prj(pr['P'], x, 0, z); _, ty = _prj(pr['P'], x, pr['personM'], z)
        return {'x': fx, 'y': fy, 'scale': max(0.05, (fy - ty) / BODY_PX)}
    g = m['g']; s = spread(g, w)
    return {'x': g['vp'][0] + (g['bx0'] + (g['bx1'] - g['bx0']) * u - g['vp'][0]) * s,
            'y': g['vp'][1] + (g['by1'] - g['vp'][1]) * s, 'scale': s * m['unit']}


def uw_of(m, x, y):
    if m.get('proj'):
        pr = m['proj']; H = pr['Hinv']
        X = H[0] * x + H[1] * y + H[2]; Z = H[3] * x + H[4] * y + H[5]; W = H[6] * x + H[7] * y + H[8]
        if W == 0 or y <= _prj(pr['P'], (pr['xL'] + pr['xR']) / 2, 0, -1e4)[1] + 2:
            return None
        return (X / W - pr['xL']) / (pr['xR'] - pr['xL']), (Z / W - pr['zB']) / (pr['zF'] - pr['zB'])
    g = m['g']; s = (y - g['vp'][1]) / (g['by1'] - g['vp'][1])
    if s <= 0.05:
        return None
    return ((x - g['vp'][0]) / s + g['vp'][0] - g['bx0']) / (g['bx1'] - g['bx0']), (1 - 1 / s) / (1 - 1 / g['K'])


def mark_uw(m, p):
    """A place -> (u, w): a mark name, [u, w] or {mark, du, dw}. None if unknown."""
    if m is None or p is None:
        return None
    if isinstance(p, str):
        q = m['marks'].get(p); return tuple(q) if q else None
    if isinstance(p, (list, tuple)):
        return (p[0], p[1])
    if isinstance(p, dict) and p.get('mark'):
        q = m['marks'].get(p['mark'])
        return (q[0] + p.get('du', 0), q[1] + p.get('dw', 0)) if q else None
    return None


def place(m, p):
    q = mark_uw(m, p)
    return stand(m, *q) if q else None


def door_route(m, door_id, dest_uw, outward=False, obst=None):
    """Floor points (u, w) for walking in through a door to dest (or out to the door when outward):
    beyond the doorway -> just inside it -> destination. People beyond the doorway are drawn clipped to it."""
    d = next((d for d in m.get('doors', []) if d['id'] == door_id), None) or (m.get('doors') or [None])[0]
    if d is None:
        return None
    ins, dst = tuple(d['inside']), tuple(dest_uw)
    # owner 2026-12-13 ("why is he running through the wall"): a side door past the front of the floor (w > 1) is behind the
    # camera - walking to it cut through the side wall. Then people leave / come in straight past the camera instead.
    if ins[1] > 1.0:
        pts = [_off_frame(m, dst), dst]
        return list(reversed(pts)) if outward else pts
    # FRONT LANE (owner 2026-12-07, stagecheck 'hidden'): walking in/out cuts no diagonal behind seated people or furniture
    # toward the camera; it keeps to the door's depth along the room first, then comes forward to the spot (reverse when
    # leaving). Only when the spot is clearly downstage of the door and the lane point is free floor.
    via = [ins]
    if abs(dst[0] - ins[0]) > 0.08 and abs(dst[1] - ins[1]) > 0.06:
        lane = (dst[0], ins[1])   # a back door: straight down from the spot (the aisle), then across at the door's depth
        # only when both legs are straight (owner 2026-12-07: a desk on the lane sent mom sprinting the wrong way first)
        if not in_furniture(m, lane, obst=obst) and not _seg_hits(m, lane, dst) and not _seg_hits(m, ins, lane):   # furniture only: route() steps round people
            via.append(lane)
    pts = [tuple(d['outside'])] + route(m, via + [dst], obst)
    return list(reversed(pts)) if outward else pts


def _off_frame(m, dst):
    """Where someone leaving past the camera ends up out of shot. Straight toward the camera when that takes the whole body
    below the frame while still in front of the lens; on a camera looking down it never does (the walk flipped onto the
    back wall, c03 kid 2026-12-13: "it should look correct, not vanish or go through a wall"): then off the nearer side
    edge of the frame at the same depth."""
    q = stand(m, dst[0], 1.4)
    if q['y'] > 1080 and math.isfinite(q['y']):   # the walk past the lens projects in front of the camera: the old way out (c05 garage)
        return (dst[0], 1.4)
    for i in range(1, 60):
        w = dst[1] + (0.99 - dst[1]) * i / 59
        q = stand(m, dst[0], w)
        if q['y'] - BODY_PX * q['scale'] > 1100:
            return (dst[0], w)
    q0 = stand(m, dst[0], dst[1]); left = q0['x'] < 960
    for i in range(1, 80):
        u = dst[0] + (-1 if left else 1) * 0.02 * i
        q = stand(m, u, dst[1]); hw = 0.35 * BODY_PX * q['scale']
        if (q['x'] + hw < 0) if left else (q['x'] - hw > 1920):
            return (u, dst[1])
    return (dst[0] + (-1.6 if left else 1.6), dst[1])


def nearest_door(m, uw):
    ds = m.get('doors') or []
    if not ds:
        return None
    return min(ds, key=lambda d: (d['inside'][0] - uw[0]) ** 2 + (d['inside'][1] - uw[1]) ** 2)['id']


# ---- furniture (3D rooms): blocked floor. Same clearance as stage.js inFurniture. ----
def reach_uw(m):
    """Arm's reach for a point (0.12 u, 0.25 w in a room); big outdoor sets (over 20 m) cap it at the same metres
    (2026-12-13: on the 80 m field 0.12 u was 10 m, and Doyle had to stand at the far end to fire the gun)."""
    pr = (m or {}).get('proj')
    if not pr:
        return 0.12, 0.25
    return 0.12 * min(1.0, 20.0 / abs(pr['xR'] - pr['xL'])), 0.25 * min(1.0, 20.0 / abs(pr['zF'] - pr['zB']))


def _clear(m):
    pr = m['proj']; return 0.18 / (pr['xR'] - pr['xL']), 0.12 / (pr['zF'] - pr['zB'])


# pieces people stand ON, not beside (the same names as UPON in kit3d/chapter.js): a mark on the stage was moved off it and the speaker stood in the street (2026-12-16)
UPON = re.compile(r'stair|^steps$|^stage$', re.I)


def in_furniture(m, uw, extra=0.0, obst=None):
    """The furniture footprint (u, w) stands in, or None. extra widens the clearance; obst adds more footprints
    (people standing still: {'id', 'u': [u0, u1], 'w': [w0, w1]})."""
    if not m or not m.get('proj') or not (m.get('furniture') or obst):
        return None
    bu, bw = _clear(m); bu += extra; bw += extra
    u, w = uw
    for f in (m.get('furniture') or []) + (obst or []):
        if UPON.search(str(f.get('id') or '')):
            continue
        if f['u'][0] - bu < u < f['u'][1] + bu and f['w'][0] - bw < w < f['w'][1] + bw:
            return f
    return None


THREE_D = False   # set by unbound.py: a 3D episode hides things by real depth, not by flat cut-outs
_CAM = {}
def _really_before(m, uw, fid):
    """3D: does the line from the room's camera to someone at uw cross that piece's footprint? A locker bank beside them does not (crush 2026-12-14:
    nobody was allowed to stand at the corridor's lockers, so the whole crowd lined up at the far end)."""
    name = m.get('room3d'); pr = m['proj']; f = next((f for f in m.get('furniture') or [] if f['id'] == fid), None)
    if not isinstance(name, str) or not f:
        return True
    if name not in _CAM:
        try:
            _CAM[name] = json.load(open(os.path.join(ROOT, 'assets', 'library', 'rooms', name, 'room.json'), encoding='utf-8'))['camera']['pos']
        except (OSError, KeyError, ValueError):
            _CAM[name] = None
    if not _CAM[name]:
        return True
    cu, cw = (_CAM[name][0] - pr['xL']) / (pr['xR'] - pr['xL']), (_CAM[name][2] - pr['zB']) / (pr['zF'] - pr['zB'])
    for side in (-0.2, 0.0, 0.2):   # the body's width
        a = (uw[0] + side / (pr['xR'] - pr['xL']), uw[1]); n = 0
        for i in range(1, 60):
            t = i / 60; u, w = a[0] + (cu - a[0]) * t, a[1] + (cw - a[1]) * t; n += f['u'][0] < u < f['u'][1] and f['w'][0] < w < f['w'][1]
        if n:
            return True
    return False


def hidden_by(m, uw, limit=0.25):
    """The furniture cut-out nearer the camera that would cover more than `limit` of someone standing at uw, or None
    (3D rooms: the desk in front of someone's legs)."""
    if not m or not m.get('proj') or not m.get('occluders') or m.get('freeCam'):   # a camera that goes anywhere looks round the table (2026-12-17)
        return None
    q = stand(m, uw[0], uw[1]); h = BODY_PX * q['scale']; x0, x1, y0, y1 = q['x'] - 0.27 * h, q['x'] + 0.27 * h, q['y'] - h, q['y']
    for o in m['occluders']:
        if o['ySort'] <= q['y']:
            continue
        ox0, oy0 = o['rect'][0], o['rect'][1]; ox1, oy1 = ox0 + o['rect'][2], oy0 + o['rect'][3]
        bx0, bx1, by0, by1 = max(x0, ox0), min(x1, ox1), max(y0, oy0), min(y1, oy1)
        ov = max(0, bx1 - bx0) * max(0, by1 - by0)
        if ov <= limit * (x1 - x0) * (y1 - y0):
            continue
        # crush 2026-12-14 (stairs landing got no crowd): count the cut-out's own drawn pixels, not its bounding box: a
        # see-through railing's box covers half the picture, but it hides almost none of a person behind it
        a = _occ_alpha(o)
        if a is not None:
            sx, sy = a.shape[1] / max(1e-6, o['rect'][2]), a.shape[0] / max(1e-6, o['rect'][3])
            cut = a[int((by0 - oy0) * sy):int((by1 - oy0) * sy) + 1, int((bx0 - ox0) * sx):int((bx1 - ox0) * sx) + 1]
            ov = float((cut > 128).sum()) / (sx * sy)
            if ov <= limit * (x1 - x0) * (y1 - y0):
                continue
        if THREE_D and not _really_before(m, uw, o['id']):
            continue
        return o['id']
    return None


_OCC = {}
def _occ_alpha(o):
    """an occluder cut-out's alpha channel (numpy array), cached; None when its image is not there"""
    src = o.get('src')
    if not src:
        return None
    if src not in _OCC:
        p = os.path.join(ROOT, 'assets', 'library', src)
        try:
            from PIL import Image
            import numpy as np
            _OCC[src] = np.asarray(Image.open(p).convert('RGBA'))[:, :, 3]
        except Exception:
            _OCC[src] = None
    return _OCC[src]


def in_view(m, uw):
    """Whole body inside the neutral (establishing) frame, so every camera can show them."""
    q = stand(m, uw[0], uw[1]); hw = 0.3 * BODY_PX * q['scale']
    return q['x'] - hw > 20 and q['x'] + hw < 1900 and q['y'] < 1075


def screen_overlap(m, a, b, limit=0.2):
    """Two people standing at a and b (u, w) overlap on screen by more than `limit` of the narrower body."""
    if m and m.get('freeCam'):   # the old fixed view says nothing about a camera that goes anywhere
        return False
    qa, qb = stand(m, a[0], a[1]), stand(m, b[0], b[1])
    ha, hb = 0.27 * BODY_PX * qa['scale'], 0.27 * BODY_PX * qb['scale']
    ov = min(qa['x'] + ha, qb['x'] + hb) - max(qa['x'] - ha, qb['x'] - hb)
    return ov > limit * 2 * min(ha, hb)


def on_top(m, uw):
    """on a piece people stand on (a stage, its steps, a flight of stairs)"""
    return any(f['u'][0] < uw[0] < f['u'][1] and f['w'][0] < uw[1] < f['w'][1] for f in (m or {}).get('furniture') or [] if UPON.search(str(f.get('id') or '')))


_WALLS = {}
def _walls(m):
    """the room's own camera (x, z) and its solid pieces taller than a person, in metres (from its room.json)"""
    name = str(m.get('room3d') or '')
    if name not in _WALLS:
        import os
        here = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'library', 'rooms')
        f = next((os.path.join(here, n, 'room.json') for n in (name, name.split('@')[0]) if n and os.path.isfile(os.path.join(here, n, 'room.json'))), None)
        try:
            r = json.load(open(f, encoding='utf-8')) if f else {}
        except (OSError, ValueError):
            r = {}
        c = (r.get('camera') or {}).get('pos')
        _WALLS[name] = (c[0], c[2], [o['box'] for o in r.get('furniture', []) if o.get('block') and (o.get('top') or 0) >= 2.2 and max(o['box'][1] - o['box'][0], o['box'][3] - o['box'][2]) >= 1.5]) if c else None      # a wall or a building, not a lamp post
    return _WALLS[name]


def behind_wall(m, uw):
    """3D (a camera that goes anywhere): a solid piece taller than a person stands between the room's own camera and this spot,
    so the front cameras never see him there (2026-12-21, villain c05: the stone man was moved behind the jail wall and stayed hidden all the shot)"""
    w = m and m.get('freeCam') and m.get('proj') and _walls(m)
    if not w:
        return False
    pr = m['proj']; x = pr['xL'] + uw[0] * (pr['xR'] - pr['xL']); z = pr['zB'] + uw[1] * (pr['zF'] - pr['zB']); cx, cz, boxes = w
    for x0, x1, z0, z1 in boxes:
        if x0 <= x <= x1 and z0 <= z <= z1:
            continue
        lo, hi = 0.0, 1.0
        for a, d, b0, b1 in ((cx, x - cx, x0, x1), (cz, z - cz, z0, z1)):
            if abs(d) < 1e-9:
                if not b0 <= a <= b1: lo, hi = 1, 0
                continue
            t0, t1 = sorted(((b0 - a) / d, (b1 - a) / d)); lo, hi = max(lo, t0), min(hi, t1)
        if lo < hi and lo < 0.97:
            return True
    return False


def without(m, ids):
    """set key "free": pieces somebody may stand close to or tread on (2026-12-21: the monster steps on the news camera): they block and hide nobody here. Never for a piece that is only hidden to be drawn as a moving one: that still stands there"""
    return {**m, 'trod': [o for o in m.get('furniture') or [] if o.get('id') in ids], **{k: [o for o in m[k] if o.get('id') not in ids] for k in ('furniture', 'occluders') if m.get(k)}} if m and ids else m


def standable(m, uw):   # a free spot for somebody nobody placed: never up on the stage (the crowd stood behind the speaker, 2026-12-16)
    return not on_top(m, uw) and not in_furniture(m, uw, 0.01) and not hidden_by(m, uw) and in_view(m, uw) and not behind_wall(m, uw)


def free_spot(m, uw, ok=None):
    """The nearest standable floor point to uw (uw itself when it is free); ok = extra test."""
    test = lambda q: standable(m, q) and (ok is None or ok(q))
    if test(uw):
        return uw
    fallback = None
    for r in range(1, 70):
        d = r * 0.01
        for k in range(24):
            a = k * math.pi / 12; q = (uw[0] + d * math.cos(a) * 0.8, uw[1] + d * math.sin(a))
            if not (0.05 < q[0] < 0.95 and 0.03 < q[1] < 1.0):
                continue
            if test(q):
                return q
            if fallback is None and standable(m, q):
                fallback = q
    return fallback or uw


def _free_spot_old(m, uw):
    if not in_furniture(m, uw, 0.01):
        return uw
    best = None
    for r in range(1, 40):
        d = r * 0.01
        for k in range(16):
            a = k * math.pi / 8; q = (uw[0] + d * math.cos(a) * 0.8, uw[1] + d * math.sin(a))
            if 0.05 < q[0] < 0.95 and 0.03 < q[1] < 1.0 and not in_furniture(m, q, 0.01):
                return q
    return uw


def _seg_hits(m, a, b, extra=0.012, obst=None):
    # the walking clearance is a real distance (about 10 cm), not a fixed slice of the room: on the wide field 0.012
    # of its width was a metre and closed every gap (2026-12-13)
    if not m or not m.get('proj') or not (m.get('furniture') or obst):
        return None
    pr = m['proj']; bu, bw = _clear(m)
    bu += extra * min(1.0, 20.0 / abs(pr['xR'] - pr['xL'])); bw += extra * min(1.0, 20.0 / abs(pr['zF'] - pr['zB']))   # rooms as before; capped on big sets
    for k in range(1, 20):
        t = k / 20; u = a[0] + (b[0] - a[0]) * t; w = a[1] + (b[1] - a[1]) * t
        for f in (m.get('furniture') or []) + (obst or []):
            if f['u'][0] - bu < u < f['u'][1] + bu and f['w'][0] - bw < w < f['w'][1] + bw:
                return f
    return None


def person_box(m, uw, who=''):
    """A standing person as an obstacle for walkers (about 0.8 m wide, 0.6 m deep incl. clearance)."""
    if not m or not m.get('proj'):
        return None
    pr = m['proj']; du = 0.22 / (pr['xR'] - pr['xL']); dw = 0.18 / (pr['zF'] - pr['zB'])
    return {'id': who or 'someone', 'person': True, 'u': [uw[0] - du, uw[0] + du], 'w': [uw[1] - dw, uw[1] + dw]}


def route(m, pts, obst=None):
    """Walk around furniture (and people standing still, obst): the shortest path through the corners of the
    blocked boxes (a small visibility graph), leg by leg."""
    if m and m.get('trod'):      # a free piece may be stood on, but somebody who only passes still walks round it (2026-12-21: Hazel ran through the crushed news camera)
        bu, bw = _clear(m); obst = list(obst or []) + [f for f in m['trod'] if not any(f['u'][0] - bu <= p[0] <= f['u'][1] + bu and f['w'][0] - bw <= p[1] <= f['w'][1] + bw for p in pts)]
    if not m or not m.get('proj') or not (m.get('furniture') or obst):
        return list(pts)
    on = [f for f in m.get('furniture') or [] if UPON.search(str(f.get('id') or ''))]
    if any(f['u'][0] <= p_[0] <= f['u'][1] and f['w'][0] <= p_[1] <= f['w'][1] for f in on for p_ in pts):   # he starts or ends up there: that piece is a floor, not a wall
        m = {**m, 'furniture': [f for f in m['furniture'] if f not in on]}
    bu, bw = _clear(m); pr0 = m['proj']
    gu, gw = 0.03 * min(1.0, 20.0 / abs(pr0['xR'] - pr0['xL'])), 0.03 * min(1.0, 20.0 / abs(pr0['zF'] - pr0['zB']))   # rooms keep 0.03; big outdoor sets (over 20 m) cap it at 0.6 m (2026-12-13: 0.03 was 2.4 m on the field and closed every gap)
    corners = []
    for f in (m.get('furniture') or []) + (obst or []):
        for cu in (f['u'][0] - bu - gu, f['u'][1] + bu + gu):
            for cw in (f['w'][0] - bw - gw, f['w'][1] + bw + gw):
                c = (cu, cw)
                if 0.04 < cu < 0.96 and cw > 0.02 and not in_furniture(m, c, 0, obst):
                    corners.append(c)
    pr = m['proj']; SU, SW = abs(pr['xR'] - pr['xL']), abs(pr['zF'] - pr['zB'])
    dist = lambda a, b: math.hypot((a[0] - b[0]) * SU, (a[1] - b[1]) * SW)   # real floor metres (2026-12-13: on the wide field the old u/w weights sent Mike on a detour off the screen)
    ends = [tuple(p) for p in pts]
    def inside(p):   # in a piece's real footprint (not just its walking margin)
        return any(f['u'][0] < p[0] < f['u'][1] and f['w'][0] < p[1] < f['w'][1] for f in (m.get('furniture') or []) + (obst or []))
    def _off(o, a, b):   # metres from the middle of somebody to the way a-b
        c = [(o[k][0] + o[k][1]) / 2 for k in 'uw']; px, pz = (c[0] - a[0]) * SU, (c[1] - a[1]) * SW; dx, dz = (b[0] - a[0]) * SU, (b[1] - a[1]) * SW
        k = max(0.0, min(1.0, (px * dx + pz * dz) / max(1e-9, dx * dx + dz * dz))); return math.hypot(px - k * dx, pz - k * dz)
    def hits(a, b):
        # someone standing right against a desk (inside the walk margin) can still step straight away from it:
        # judge the leg from just clear of that end (owner 2026-12-07: mom stood by a desk and sprinted the long
        # way round its far corner first)
        ob = [o for o in obst or [] if SU <= 20 and SW <= 20 or not o.get('person') or _off(o, a, b) < 0.5]      # in a long place the margins (shares of its length) keep 0.9 m round somebody: there half a metre from the middle of a body is enough (2026-12-21: Mike ran the long way round Hazel in the station)
        h = _seg_hits(m, a, b, obst=ob)
        if not h:
            return h
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        if L < 1e-6:
            return h
        k = min(0.05, 0.3 * L) / L
        a2 = (a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k) if a in ends and not inside(a) else a
        b2 = (b[0] - (b[0] - a[0]) * k, b[1] - (b[1] - a[1]) * k) if b in ends and not inside(b) else b
        return _seg_hits(m, a2, b2, obst=ob) if (a2, b2) != (a, b) else h
    out = [tuple(pts[0])]
    for b in pts[1:]:
        a = out[-1]; b = tuple(b)
        if not hits(a, b):
            out.append(b); continue
        nodes = [a, b] + corners; n = len(nodes); best = {0: 0.0}; prev = {}; todo = {0}
        while todo:
            i_ = min(todo, key=lambda k: best[k]); todo.discard(i_)
            if i_ == 1:
                break
            for j in range(1, n):
                if j == i_:
                    continue
                d = best[i_] + dist(nodes[i_], nodes[j])
                if d < best.get(j, 1e9) - 1e-9 and not hits(nodes[i_], nodes[j]):
                    best[j] = d; prev[j] = i_; todo.add(j)
        if 1 not in prev:
            out.append(b); continue          # boxed in: walk straight (the checker will flag it)
        path = []; k = 1
        while k != 0:
            path.append(nodes[k]); k = prev[k]
        out += list(reversed(path))
    return out
