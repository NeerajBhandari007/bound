"""Automatic placing: free floor spots for everyone in a shot, picked so they already pass the stagecheck rules.

Owner 2026-12-13: two hours lost placing people by hand (guess, check fails, move, check again).
The room map knows which spots are free, so the computer picks the spots before anything is rendered.

What a chosen spot passes (the same rules stagecheck uses):
  - standable: not inside furniture, not hidden behind a room piece, whole body in the establishing view
  - inside the shot's camera frame (when one is given), head included
  - nobody's body overlaps another's on screen (no one hidden behind someone)
  - a pointer has nobody within arm's reach in the direction they face (else the point becomes "talks with hands")

Use from a stage file:
    import sys; sys.path.insert(0, str(ROOT / 'tools')); from place import spots
    P = spots(ep, F, [{'who': 'pike', 'near': [0.55, 0.8]}, {'who': 'rook', 'near': 'tent', 'points': True}],
              frame={'focus': [960, 640], 'zoom': 1.1})
    P['pike'] -> [u, w]

Command line (to look before writing a stage file):
    python -I tools/place.py <episode> '<set json>' '<people json>' ['<frame json>']
"""
import json, math, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'scripts'))
import unbound as U, stagemap as SM   # noqa: E402

REACH_U, REACH_W = 0.12, 0.25   # blocking.py: a point at someone this close is hidden behind them


def _map(ep, set_spec):
    loc, err = U.location_set(ep, dict(set_spec))
    if err:
        raise SystemExit(f'place: {err}')
    m = SM.without(SM.map_for(loc['spec']), dict(set_spec).get('free'))
    if m and ((ep.get('style') or {}).get('look3d') or (ep.get('style') or {}).get('three') or '3d' in json.dumps(ep.get('style') or {}).lower()):
        m = {**m, 'freeCam': True}      # full 3D: the camera goes anywhere, the builder sets the same flag (2026-12-17)
    return m


def _box(m, uw):
    q = SM.stand(m, uw[0], uw[1]); h = SM.BODY_PX * q['scale']
    return q['x'] - 0.27 * h, q['x'] + 0.27 * h, q['y'] - h, q['y']


def _in_frame(m, uw, frame):
    if not frame:
        return True
    fx, fy = frame['focus']; z = frame.get('zoom', 1.0); hw, hh = 960 / z, 540 / z
    x0, x1, y0, y1 = _box(m, uw); pad = 0.02 * hw
    return x0 > fx - hw + pad and x1 < fx + hw - pad and y0 > fy - hh and y1 < fy + hh


def _space(m):
    """the builder's own spacing (blocking.py SPACE_U / SPACE_W: 1.1 m across, 1.2 m deep, capped at 0.13 / 0.2)"""
    pr = m['proj']
    return min(0.13, 1.1 / max(0.1, abs(pr['xR'] - pr['xL']))), min(0.2, 1.2 / max(0.1, abs(pr['zF'] - pr['zB'])))


def _clash(m, a, b):
    """True when the builder would move one of them: closer than its spacing on the floor, or overlapping on screen
    (2026-12-13: place.py used a looser test, so the builder moved Nia and Jace's sister away from the spots planned)"""
    if m.get('freeCam') and m.get('proj'):      # 3D: real metres, and not straight behind one another for a camera in front
        d = _metres(m, a, b); pr = m['proj']; ex, ez = (a[0] - b[0]) * (pr['xR'] - pr['xL']), (a[1] - b[1]) * (pr['zF'] - pr['zB'])
        f = (pr.get('P') or [[], [], []])[2]   # the room camera's real line of sight (2026-12-22, I25: across x alone, Ox 1.2 m in front of Hazel counted as 0.55 m apart; seen by the 20-degree room camera he was 0.1 m off and hid her)
        if len(f) >= 3 and math.hypot(f[0], f[2]) > 1e-6:
            n = math.hypot(f[0], f[2]); dx = abs(ex * (-f[2] / n) + ez * (f[0] / n))
        else:
            dx = abs(ex)
        return d < 1.1 or dx < 0.55
    su, sw = _space(m)
    if abs(a[0] - b[0]) < su and abs(a[1] - b[1]) < sw:
        return True
    if SM.screen_overlap(m, a, b):
        return True
    ax0, ax1, ay0, ay1 = _box(m, a); bx0, bx1, by0, by1 = _box(m, b)
    ov = min(ax1, bx1) - max(ax0, bx0)
    return ov > 0.08 * min(ax1 - ax0, bx1 - bx0) and min(ay1, by1) > max(ay0, by0)


def _metres(m, a, b):
    pr = m['proj']
    return math.hypot((a[0] - b[0]) * (pr['xR'] - pr['xL']), (a[1] - b[1]) * (pr['zF'] - pr['zB']))


def _in_reach(m, pointer, facing, other):
    sg = 1 if facing == 'right' else -1; ru, rw = SM.reach_uw(m)   # the same reach blocking.py uses
    if m.get('freeCam') and m.get('proj') and _metres(m, pointer, other) >= 1.5:   # blocking.py's real arm's reach: in a wide square 3.6 m counted as near (2026-12-17)
        return False
    return 0 < (other[0] - pointer[0]) * sg < ru and abs(other[1] - pointer[1]) < rw


def _grid(m, frame):
    """Candidate floor spots, spread evenly on SCREEN (a floor grid bunches up far away and skips near ground)."""
    out, seen = [], set()
    for y in range(560, 1076, 6):
        for x in range(30, 1900, 14):
            uw = SM.uw_of(m, x, y) if m.get('proj') else None
            if not uw or not (0.0 <= uw[0] <= 1.0 and 0.0 <= uw[1] <= 1.05):
                continue
            q = (round(uw[0], 4), round(uw[1], 4))
            if q in seen:
                continue
            seen.add(q)
            if SM.standable(m, q) and _in_frame(m, q, frame):
                out.append(q)
    return out


def spots(ep, set_spec, people, frame=None, fixed=None):
    """people: [{'who', 'near': [u, w] | mark name, 'points': bool, 'facing': 'left'|'right'}], most important first;
    {'who', 'at': [u, w]} pins someone where they are (a seat, a set spot) and still counts for the rules;
    'with': <who> lets them stand against that person (hands on a face, a hug).
    fixed: {'who': [u, w]} already placed (seated, hanging): others keep clear of them.
    Returns {'who': [u, w]}; raises with a plain reason when someone has no spot."""
    m = _map(ep, set_spec); grid = _grid(m, frame)
    placed = {k: tuple(v) for k, v in (fixed or {}).items()}
    face = {p['who']: p.get('facing', 'right') for p in people}
    pointers = [p['who'] for p in people if p.get('points')]
    for p in people:
        if p.get('at'):   # pinned (seated, hanging, a set spot): kept as is, others keep clear of it
            q = tuple(p['at'])
            if not p.get('seat') and not SM.in_furniture(m, q, 0) and not SM.standable(m, q) or SM.in_furniture(m, q, 0.01) and not p.get('seat'):
                q = tuple(SM.free_spot(m, q))   # the builder moves a standing person off a blocked spot: plan round where they really end up (2026-12-13: Rook's spot was inside the tent, she landed between Jace and Mike)
            placed[p['who']] = q; continue
        near = p.get('near')
        tgt = SM.mark_uw(m, near) if isinstance(near, str) else tuple(near) if near else (0.5, 0.8)
        ok = []
        for q in grid:
            if any(_clash(m, q, o) for k, o in placed.items() if k != p.get('with')):
                continue
            # 'with': someone they stand right by may overlap on screen, but never closer on the floor than the builder allows
            # (2026-12-13: 'with' put Jace's sister on Jace's own spot; the builder moved her onto Nia's, and Nia across the road)
            w_ = placed.get(p.get('with')) if p.get('with') else None
            su, sw_ = _space(m)
            if w_ is not None and abs(q[0] - w_[0]) < su and abs(q[1] - w_[1]) < sw_:
                continue
            if any(w in placed and _in_reach(m, placed[w], face[w], q) for w in pointers if w != p['who']):
                continue
            if p['who'] in pointers and any(_in_reach(m, q, face[p['who']], o) for o in placed.values()):
                continue
            ok.append(q)
        if not ok:
            raise SystemExit(f'place: no free spot for {p["who"]} in this frame (widen the camera or drop someone)')
        # nearest on screen to the wanted spot (floor u is squeezed far away, screen distance is what the eye sees)
        tq = SM.stand(m, tgt[0], tgt[1])
        best = min(ok, key=lambda q: math.hypot(SM.stand(m, *q)['x'] - tq['x'], 3 * (SM.stand(m, *q)['y'] - tq['y'])))   # depth counts 3x: it changes their size
        placed[p['who']] = best
    return {k: list(v) for k, v in placed.items() if k not in (fixed or {})}   # pinned people come back unchanged


if __name__ == '__main__':
    epdir = pathlib.Path(sys.argv[1]); ep = json.loads((epdir / 'episode.json').read_text(encoding='utf-8'))
    res = spots(ep, json.loads(sys.argv[2]), json.loads(sys.argv[3]), json.loads(sys.argv[4]) if len(sys.argv) > 4 else None)
    m = _map(ep, json.loads(sys.argv[2]))
    for k, v in res.items():
        q = SM.stand(m, *v); print(f'{k}: [{v[0]}, {v[1]}]  screen x {q["x"]:.0f} y {q["y"]:.0f}')
