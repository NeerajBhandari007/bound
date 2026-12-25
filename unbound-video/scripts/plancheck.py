"""The plan check: staging mistakes that are already visible in the timing plan, told in the same second the plan is made.

Owner 2026-12-17: the full check (tools/stagecheck.mjs) opens every room in 3D and takes one to two minutes; 20 of the 33
"the picture does not show the word" failures of three chapters (a pose that starts after its word, the wrong room name)
needed no picture at all. The rules here are the full check's own rules, read from the same data: whatever fails here fails
there too. It replaces nothing: the full check still runs before the board.

Every line says what to change: the moment, the spot or the beat.
"""
import json, math, os, re
import stagemap as SM

# a room's other versions: the same place at night, with the light off, on the next floor (owner 2026-12-17)
VERSION = re.compile(r'(_(night|day|dusk|dawn|evening|morning|dark|off|[2-9]))+$')
WALKS = ('walk', 'walkBack', 'carryWalk', 'sneak', 'run', 'tow', 'towed', 'limp', 'hop')
MOVING_OK = re.compile(r'slideOut|fly|float|jump|fall|swim|dive|ride|drive|sit|lie|crawl|spin|dance|custom')
NEEDS_TOUCH = ('catch', 'push', 'shove', 'give')


def room_name(shot):
    st = shot.get('set')
    if isinstance(st, dict):
        return (st.get('room3d') or {}).get('room') or st.get('room') or st.get('preset') or ''
    return st or ''


def same_place(asked, shown):
    """The plain name was asked for and a version of that room is shown. Asking for one version by name still needs that version."""
    a, b = str(asked).lstrip('@'), str(shown).lstrip('@')
    return a == b or (b.startswith(a) and bool(VERSION.fullmatch(b[len(a):])))


def settle_places(musts, shots):
    """set:@sleep_lab while sleep_lab_night is on screen: the must takes the shown version's name, so every later check agrees."""
    for m in musts:
        if m.get('kind') != 'set':
            continue
        for d in (0, 0.4, 0.8, 1.2, 1.6, -0.4):      # the same moments the full check looks at
            s = shot_at(shots, m['t'] + d); nm = room_name(s)
            if nm and same_place(m['what'], nm):
                if m['what'].lstrip('@') != nm:
                    m['what'] = '@' + nm
                break
    return musts


def _share(cam, r3, it):
    """the share of a room piece a still view shows (0..1): the same sum as the item rule in engine/player.js"""
    R, P = r3['plate']['rect'], r3['P']; xs, ys = [], []
    for x in it['box'][:2]:
        for z in it['box'][2:]:
            for y in (0, it['top']):
                a, b, c = (p[0] * x + p[1] * y + p[2] * z + p[3] for p in P)
                xs.append(min(max(a / c, R[0]), R[2])); ys.append(min(max(b / c, R[1]), R[3]))
    Z, (cx, cy) = cam['zoom'], cam['focus']
    x0, x1 = ((v - cx) * Z + 960 for v in (min(xs), max(xs))); y0, y1 = ((v - cy) * Z + 540 for v in (min(ys), max(ys)))
    return max(0, min(1920, x1) - max(0, x0)) * max(0, min(1080, y1) - max(0, y0)) / max(1, (x1 - x0) * (y1 - y0))


def fit_named(musts, shots):
    """2026-12-21 (villain c08, a ceiling 17 m wide): a still view set on a spot was closer than the piece the line names is big.
    It opens up by itself, as little as needed, until more than half of the piece is in the picture; never past the whole view."""
    for m in musts:
        s = shot_at(shots, m['t']) if m.get('kind') == 'item' else None
        cam, r3 = (s or {}).get('camera') or {}, ((s or {}).get('set') or {}).get('room3d') or {}
        if cam.get('plan') is not False or cam.get('item') or not cam.get('focus') or cam.get('zoom', 1) <= 1 or not r3.get('P') or not r3.get('plate'):
            continue
        it = next((i for i in r3.get('furniture', []) if i['id'] == m['what']), None)
        if not it or _share(cam, r3, it) > 0.52 or _share({'zoom': 1.0, 'focus': [960, 540]}, r3, it) <= 0.52:
            continue
        z, (cx, cy) = cam['zoom'], cam['focus']
        while z > 1 and _share(cam, r3, it) <= 0.52:
            z = max(1.0, round(z - 0.01, 3)); hw, hh = 960 / z, 540 / z
            cam.update(zoom=z, focus=[round(min(1920 - hw, max(hw, cx))), round(min(1080 - hh, max(hh, cy)))])
        print(f'  the view of "{m["word"]}" at {m["t"]:.1f}s opened up to {z} so that {m["what"]} is in it')


def shot_at(shots, t):
    r = shots[0]
    for s in shots:
        if s['start'] <= t:
            r = s
        else:
            break
    return r


def _key(keys, name, lt, first):
    v = first
    for k in keys or []:
        if (k.get('t') or 0) <= lt:
            v = k.get(name)
    return v


def pose_at(a, lt):
    p = _key(a.get('poses'), 'pose', lt, a.get('pose') or 'idle')
    return p if isinstance(p, str) else 'custom'


def face_at(a, lt):
    return str(_key(a.get('faces'), 'face', lt, None) or a.get('face') or a.get('expr') or 'neutral')


def _ease(kind, p):
    p = min(1, max(0, p))
    return p if kind == 'linear' else (1 - (1 - p) ** 3 if kind == 'out' else p * p * (3 - 2 * p))


def pos_at(a, lt):
    P = a.get('path')
    if not P:
        return (a['x'], a['y']) if isinstance(a.get('x'), (int, float)) and isinstance(a.get('y'), (int, float)) else None
    y0 = a.get('y') if isinstance(a.get('y'), (int, float)) else 880
    Y = lambda k: k['y'] if k.get('y') is not None else y0
    if lt <= (P[0].get('t') or 0):
        return P[0]['x'], Y(P[0])
    for p, q in zip(P, P[1:]):
        if lt < (q.get('t') or 0):
            d = (q.get('t') or 0) - (p.get('t') or 0); k = _ease(q.get('ease') or 'inOut', (lt - (p.get('t') or 0)) / d if d else 1)
            return p['x'] + (q['x'] - p['x']) * k, Y(p) + (Y(q) - Y(p)) * k
    return P[-1]['x'], Y(P[-1])


def _who(shot, cast, who):
    G = cast.get(who) or {}
    if G.get('crowd'):
        return [a for a in shot.get('actors') or [] if a.get('extra')]
    ids = G.get('members') or [who]
    return [a for a in shot.get('actors') or [] if a.get('who') in ids and not a.get('extra') and (a.get('opacity') is None or not isinstance(a.get('opacity'), (int, float)) or a['opacity'] > 0.5)]


def _moments(t, fps, n):
    """the 21 moments round a word, on the full check's own grid (five a second)"""
    g = round(fps / 5); out = []
    for k in range(-4, 17):
        f = math.floor((t + k / 10) * fps + 0.5)
        if 0 <= f < n:
            out.append(min((n - 1) // g, max(0, math.floor(f / g + 0.5))) * g / fps)
    return out


def _thing(s, what):
    """is a prop of this type anywhere in the shot: standing, held at some time, or in a bubble"""
    ty = lambda p: p if isinstance(p, str) else p.get('type') if isinstance(p, dict) else None
    if any(what in (p.get('type'), p.get('of'), p.get('id')) for p in (s.get('props') or []) + [p for b in s.get('bubbles') or [] for p in b.get('props') or []]):
        return True
    return any(ty(h) == what for a in s.get('actors') or [] for h in [a.get('hold'), a.get('holdBack')] + [k.get('prop') for k in a.get('holds') or []])


def _starts(shots, cast, who, want, field, name):
    """every time this pose / face begins in the chapter"""
    out = []
    for s in shots:
        for a in _who(s, cast, who):
            K = a.get(field) or ([{'t': 0, name: a.get(name)}] if a.get(name) else [])
            for i, k in enumerate(K):
                if want(str(k.get(name))):
                    out.append((s['start'] + max(0, k.get('t') or 0), s['start'] + K[i + 1]['t'] if i + 1 < len(K) else s['end']))
    return out


def words(tl):
    """a named pose, face or place that is not there while its word is said"""
    shots, cast, fps = tl['shots'], tl.get('cast') or {}, tl.get('fps') or 30
    n = math.floor((tl.get('duration') or shots[-1]['end']) * fps); out = []
    for m in tl.get('musts') or []:
        kind = m['kind']; T = _moments(m['t'], fps, n); no = shots.index(shot_at(shots, m['t'])) + 1
        if kind == 'set':
            R = [room_name(shot_at(shots, t)) for t in T]
            if sum(same_place(m['what'], r) and r == m['what'].lstrip('@') for r in R) < 4:
                near = [s for s in shots if same_place(m['what'], room_name(s))]
                s = min(near, key=lambda s: abs(s['start'] - m['t'])) if near else None
                out.append(('must', no, m['t'], f'"{m["word"]}" names {m["target"]} but the picture is in {R[len(R) // 2]}. Fix: ' + (f'the shot in {room_name(s)} runs {s["start"]:.1f}-{s["end"]:.1f}s, cut to it by {m["t"]:.1f}s' if s else 'no shot of this chapter is there: stage one, or correct the name in the show table')))
            continue
        if kind == 'prop':
            if not any(_thing(shot_at(shots, t), m['what']) for t in T):
                S = [s for s in shots if _thing(s, m['what'])]; s = min(S, key=lambda s: abs(s['start'] - m['t'])) if S else None
                out.append(('must', no, m['t'], f'"{m["word"]}" -> {m["target"]}: there is no {m["what"]} in this shot, in a hand or on its own. Fix: ' + (f'add it here too (it is in the shot at {s["start"]:.1f}s)' if s else 'give it to somebody ("hold") or add it to the props of the shot')))
            continue
        if kind not in ('act', 'face', 'cast'):
            continue
        W = str(m.get('what') or '').split('|')
        want = (lambda p: any(p == w or p.startswith(w) for w in W)) if kind == 'act' else (lambda p: p in W)
        read = pose_at if kind == 'act' else face_at; got, saw, ok = [], 0, 0
        for t in T:
            s = shot_at(shots, t); A = _who(s, cast, m['who']); saw += bool(A)
            if kind == 'cast':
                ok += bool(A) or any(p.get('type') == 'person' and p.get('who') == m['who'] for b in s.get('bubbles') or [] for p in b.get('props') or [])
                continue
            v = [read(a, t - s['start']) for a in A]; got += v[:1]; ok += any(want(p) for p in v)
        if ok >= 4:
            continue
        if not saw:
            S = [s for s in shots if _who(s, cast, m['who'])]; s = min(S, key=lambda s: abs(s['start'] - m['t'])) if S else None
            out.append(('must', no, m['t'], f'"{m["word"]}" -> {m["target"]}: {m["who"]} is not in this shot. Fix: ' + (f'{m["who"]} stands here as background ("extra"), which never counts for a person the line names: take "extra" away' if any(a.get('who') == m['who'] and a.get('extra') for a in (shot_at(shots, m['t']).get('actors') or [])) else f'add {m["who"]} here (they are in the shot at {s["start"]:.1f}s)' if s else f'add {m["who"]} to the cast of this shot')))
            continue
        now = max(set(got), key=got.count) if got else '?'
        S = _starts(shots, cast, m['who'], want, 'poses' if kind == 'act' else 'faces', 'pose' if kind == 'act' else 'face')
        near = min(S, key=lambda q: min(abs(q[0] - m['t']), abs(q[1] - m['t']))) if S else None
        if near and near[0] > m['t'] and near[0] - m['t'] < 6:
            fix = f'it starts at {near[0]:.1f}s, the word is at {m["t"]:.1f}s: start that beat {near[0] - m["t"]:.1f}s earlier (a walk before it: start the walk earlier or stand closer)'
        elif near and near[1] - near[0] < 0.5 and abs(near[0] - m['t']) < 2:
            fix = f'it lasts only {near[1] - near[0]:.1f}s before the next beat: hold it to {m["t"] + 0.6:.1f}s'
        elif near and near[1] <= m['t'] + 0.4 and m['t'] - near[1] < 6:
            fix = f'it is over at {near[1]:.1f}s: hold it past {m["t"] + 0.6:.1f}s or start it on the word'
        else:
            fix = f'no beat gives it: add {{"at": "{m["word"]}", "who": "{m["who"]}", "{"pose" if kind == "act" else "face"}": "{W[0]}"}}'
        out.append(('must', no, m['t'], f'"{m["word"]}" -> {m["target"]}: {m["who"]} is in "{now}" while it is said. Fix: {fix}'))
    return out


def _on_top(m, fid, air, lt):
    """the acting key air [[t, x, height of his soles, z], ...]: up at or above the top of the piece he sits on it or flies over it; lower = he stands in it (2026-12-21, the same rule as onTop in stagecheck.mjs)"""
    if not air or not m.get('room3d'):
        return False
    p = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets', 'library', 'rooms', str(m['room3d']), 'room.json')
    top = next((f.get('top') or 0 for f in (json.load(open(p, encoding='utf-8')) if os.path.exists(p) else {}).get('furniture', []) if f['id'] == fid), 0); y = air[0][2]
    for i, k in enumerate(air):
        if lt >= k[0]: y = k[2]
        if i and air[i - 1][0] < lt < k[0]: y = air[i - 1][2] + (k[2] - air[i - 1][2]) * (lt - air[i - 1][0]) / (k[0] - air[i - 1][0])
    return top > 0.2 and y >= top - 0.05


def _clear_spot(m, uw, others):
    """the nearest open floor to uw, an arm's length from everybody else"""
    pr = m['proj']; mu, mw = abs(pr['xR'] - pr['xL']), abs(pr['zF'] - pr['zB'])
    apart = lambda q: all(math.hypot((q[0] - o[0]) * mu, (q[1] - o[1]) * mw) > 0.6 for o in others)
    q = SM.free_spot(m, uw, apart)
    return (round(q[0], 2), round(q[1], 2)) if SM.standable(m, q) and apart(q) else None


def floor(tl, maps):
    """people inside furniture, a give / push that touches nothing, people who slide"""
    out = []
    for i, s in enumerate(tl['shots']):
        m = maps[i]; on = (s.get('camera') or {}).get('on')
        on = [on] if isinstance(on, str) else on
        for a in s.get('actors') or []:
            if a.get('extra') or (isinstance(on, list) and a.get('who') not in on and a.get('id') not in on):      # out of this picture: the full check, which knows the camera, decides
                continue
            R = {}
            def add(kind, t, msg): R.setdefault(kind, []).append((t, msg))
            prev = None
            for k in range(math.ceil(s['start'] * 10 - 1e-6), math.ceil(s['end'] * 10 - 1e-6)):      # the full check's own moments: every tenth of a second of the chapter
                lt = k / 10 - s['start']; pose = pose_at(a, lt); q = pos_at(a, lt)
                C = a.get('contacts') or ([a['contact']] if a.get('contact') else [])
                if pose in NEEDS_TOUCH and not C:
                    add('touch', lt, f'{a["who"]} is in a {pose} pose touching nothing. Fix: add "contact": <who or prop> to that beat')
                if not (m and m.get('proj') and q):
                    prev = None; continue
                uw = SM.uw_of(m, *q); pr = m['proj']
                if not uw:
                    prev = None; continue
                f = SM.in_furniture(m, uw)
                if f and a.get('z', 1) == 1 and not re.search(r'stair|^steps$|^stage$', f['id'], re.I) and not a.get('under') and a.get('seatOn') != f['id'] and not (a.get('standOn') == f['id'] and (a.get('liftM') or 0) >= 0.3) and not (a.get('seatOn') and pose.startswith('sit')) and not C and not _on_top(m, f['id'], a.get('air'), lt):
                    add('furniture', lt, (uw, f['id']))
                g = ((pr['xL'] + uw[0] * (pr['xR'] - pr['xL'])) / pr['personM'], (pr['zB'] + uw[1] * (pr['zF'] - pr['zB'])) / pr['personM'])
                if prev and pose == prev[1] and pose not in WALKS and not MOVING_OK.search(pose) and not a.get('glide') and not C:
                    v = math.dist(g, prev[0]) / 0.1
                    if v > 0.3:
                        add('glide', lt, (v, pose))
                prev = (g, pose)
            for kind, L in R.items():
                if len(L) < 3:      # the full check fails at two moments in a row; a hair's breadth is left to it
                    continue
                t0, t1 = s['start'] + L[0][0], s['start'] + L[-1][0]; msg = L[0][1]
                if kind == 'furniture':
                    uw, fid = L[len(L) // 2][1]; still = math.dist(L[0][1][0], L[-1][1][0]) < 0.02
                    oth = [SM.uw_of(m, *p) for o in s.get('actors') or [] if o is not a and not o.get('seatOn') for p in [pos_at(o, L[0][0])] if p]
                    spot = _clear_spot(m, uw, [o for o in oth if o])
                    msg = ('' if isinstance(on, list) and still else '(if they are in this picture) ') + f'{a["who"]} {"stands in" if still else "walks through"} the {fid} at [{uw[0]:.2f}, {uw[1]:.2f}]. Fix: ' + ((f'move them to [{spot[0]}, {spot[1]}]' if still else f'send the walk by way of [{spot[0]}, {spot[1]}], or start it from the other side') if spot else f'no open floor near it: use another side of the {fid}')
                elif kind == 'glide':
                    v, pose = max(x[1] for x in L); msg = f'{a["who"]} slides ({v:.1f} body heights a second) in a {pose} pose. Fix: the {pose} beat starts while they still walk: start it after {t1 + 0.1:.1f}s, or let the walk start earlier'
                out.append((kind, i + 1, t0, msg))
    return out


def _x(a, m, lt):
    """where somebody is across the picture; a sitter is where the piece they sit on is"""
    if a.get('seatOn') and not a.get('path') and not isinstance(a.get('x'), (int, float)):
        f = next((f for f in (m or {}).get('items') or [] if f['id'] == a['seatOn']), None)
        if not f or not m.get('proj'):
            return None
        b = f['box']; return SM._prj(m['proj']['P'], (b[0] + b[1]) / 2, 0, (b[2] + b[3]) / 2)[0]
    q = pos_at(a, lt); return q[0] if q else None


def facing(tl, maps):
    """the speaker faces who they talk to, the others in the picture face the speaker (the full check's two rules)"""
    out, shots = {}, tl['shots']; LIE = ('lie', 'sleep', 'fall', 'lieFwd', 'fallFwd'); voice = {}
    for k, c in (tl.get('cast') or {}).items():
        if isinstance(c, dict) and c.get('voice'):
            voice[c['voice']] = k
    W = [(w['s'], w['e'], voice.get(w.get('who'), w.get('who'))) for w in tl.get('words') or []]
    said = [w for w in W if w[2] and w[2] != 'narrator']

    def since(t, who):
        s0 = t
        for s, e, k in reversed(W):
            if s > t:
                continue
            if k != who or s0 - e > 1.0:
                break
            s0 = s
        return s0

    def way(a, lt):
        x, x2 = pos_at(a, lt), pos_at(a, lt + 0.05)
        if a.get('path') and x and x2 and abs(x2[0] - x[0]) > 0.6:
            return 1 if x2[0] > x[0] else -1
        K = a.get('facings') or []; f = a.get('facing')
        if K:
            f = K[0]['facing']
            for k in K:
                if (k.get('t') or 0) <= lt:
                    f = k['facing']
        return {'right': 1, 'left': -1, 1: 1, -1: -1}.get(f)

    for i, s in enumerate(shots):
        on = (s.get('camera') or {}).get('on'); on = [on] if isinstance(on, str) else on
        P = [a for a in s.get('actors') or [] if not a.get('extra')]; by = lambda w: next((a for a in P if w in (a.get('id'), a.get('who'))), None)
        for k in range(math.ceil(s['start'] * 10 - 1e-6), math.ceil(s['end'] * 10 - 1e-6)):
            t = k / 10; lt = t - s['start']
            def wrong(a, b, text):      # a faces away from b
                if a.get('contacts') or a.get('facingFree') or (a.get('from') or 0) > lt or (a.get('until') is not None and a['until'] < lt) or pose_at(a, lt) in WALKS + LIE:
                    return
                xa, xb, w = _x(a, maps[i], lt), _x(b, maps[i], lt), way(a, lt)
                if xa is None or xb is None or w is None or abs(xa - xb) < 60:
                    return
                if w != (1 if xb > xa else -1):
                    out.setdefault((i, a['who'], b['who'], text), []).append(t)
            spk = next((w[2] for w in said if w[0] - 0.12 <= t <= w[1] + 0.12), None); S = by(spk) if spk else None
            if S and t - since(t, spk) >= 0.5:
                for a in P:
                    if a is not S and (not isinstance(on, list) or a['who'] in on or a.get('id') in on):
                        wrong(a, S, f'{a["who"]} faces away from {S["who"]} who is talking')
            for l in tl.get('lines') or []:
                if l[1] + 0.5 <= t <= l[2] + 1.5:
                    A, B = by(l[0]), by(l[3])
                    if A and B and A is not B:
                        wrong(A, B, f'{A["who"]} talks to {B["who"]} but faces away from them')
    return [('facing', i + 1, L[0], f'{text} until {L[-1]:.1f}s. Fix: add the beat {{"who": "{who}", "turn": "{to}"}} by {L[0]:.1f}s') for (i, who, to, text), L in out.items() if len(L) >= 3]


def check(tl, maps=None):
    """[(kind, shot, time, text)] in time order; owner waivers (the same list the full check reads) are left out"""
    if maps is None:
        maps = SM.maps_for([s.get('set') for s in tl['shots']])
    W = tl.get('waive') or []
    waived = lambda kind, shot: any(w.get('check') == kind and w.get('shot') in (None, shot) and len(w.get('why') or '') >= 8 for w in W)
    return sorted((r for r in words(tl) + floor(tl, maps) + facing(tl, maps) if not waived(r[0], r[1])), key=lambda r: r[2])


def sure(R):
    """without the 'if they are in this picture' ones (a walk past furniture, a wide: c04 passed the full check with one): those are notes, only the full check knows the camera"""
    return [r for r in R if not r[3].startswith('(if ')]


if __name__ == '__main__':
    import sys
    for p in sys.argv[1:]:
        tl = json.load(open(p, encoding='utf-8')); R = check(tl)
        print(f'{tl.get("chapter")}: {len(R)} found in the plan')
        for kind, no, t, msg in R:
            print(f'  ! plan {kind} shot {no} {t:.1f}s  {msg}')
