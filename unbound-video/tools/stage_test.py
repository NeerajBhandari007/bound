# python tools/stage_test.py <outDir> [preset | @room ...]      (default: classroom kitchen; @classroom = the 3D room)
# Stage map test (staging plan step 2). For each set it renders:
#   map_<set>.jpg       the map drawn over the set: floor edge (green), doors (red), marks (yellow), and people
#                       standing on the back / centre / front marks, so sizes against the door and furniture can be judged
#   enter_<set>_N.jpg   someone walking in through the door to the centre mark (beyond the doorway they must be
#                       clipped by the door opening, never drawn over the wall)
# Then it runs tools/stagecheck.mjs on the entrance: it must pass.
import sys, json, pathlib, subprocess
ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import stagemap as SM
import unbound as UB

out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
sets = sys.argv[2:] or ['classroom', 'kitchen']
cast = json.load(open(ROOT / 'config/brand.json', encoding='utf-8'))['cast']
base = json.load(open(ROOT / 'tools/lab/n5_tl.json'))
cam = {'frame': 'ws', 'move': 'static', 'handheld': 0, 'focus': [960, 540]}


def overlay(m):
    """SVG of the map: floor edge, doors, marks (world coordinates, drawn on the actors' plane)."""
    f = lambda p: f'{p[0]:.1f} {p[1]:.1f}'
    edge = [SM.stand(m, u, w) for u, w in [(0, 0), (1, 0), (1, 1.2), (0, 1.2)]]
    s = '<path d="M' + ' L'.join(f((q['x'], q['y'])) for q in edge) + ' Z" fill="none" stroke="#2ee86b" stroke-width="5" stroke-dasharray="18 10"/>'
    for fu in m.get('furniture', []):   # blocked floor (3D rooms), with the body clearance
        bu, bw = SM._clear(m); c = [SM.stand(m, u, w) for u, w in [(fu['u'][0] - bu, fu['w'][0] - bw), (fu['u'][1] + bu, fu['w'][0] - bw), (fu['u'][1] + bu, fu['w'][1] + bw), (fu['u'][0] - bu, fu['w'][1] + bw)]]
        s += '<path d="M' + ' L'.join(f((q['x'], q['y'])) for q in c) + ' Z" fill="#ff8a00" fill-opacity="0.25" stroke="#ff8a00" stroke-width="4"/>'
    for d in m['doors']:
        s += '<path d="M' + ' L'.join(f(p) for p in d['poly']) + ' Z" fill="none" stroke="#ff3b3b" stroke-width="6"/>'
    for name, (u, w) in m['marks'].items():
        q = SM.stand(m, u, w)
        s += (f'<path d="M{q["x"] - 18:.0f} {q["y"]:.0f} L{q["x"] + 18:.0f} {q["y"]:.0f} M{q["x"]:.0f} {q["y"] - 18:.0f} L{q["x"]:.0f} {q["y"] + 18:.0f}" stroke="#ffd400" stroke-width="6"/>'
              f'<text x="{q["x"] + 14:.0f}" y="{q["y"] + 34:.0f}" font-size="26" font-family="sans-serif" fill="#ffd400" stroke="#000" stroke-width="5" paint-order="stroke">{name}</text>')
    return {'type': 'custom', 'z': 1.02, 'svg': s}


shots, times, names, t = [], [], [], 0.0
def spec_of(st, extra=None):
    if st.startswith('@'):
        loc, err = UB.location_set({}, st)
        if err:
            sys.exit(err)
        sp = dict(loc['spec']); sp['items'] = list(sp['items']) + (extra or []); return sp
    return {'preset': st, 'add': extra or []} if extra else st


for st in sets:
    m = SM.map_for(spec_of(st))
    if not m or m.get('kind') != 'room':
        print(st, ': not a room, skipped'); continue
    people = [('you', 'backLeft', 'right'), ('teacher', 'centre', 'left'), ('mom', 'frontLeft', 'right'), ('guard', 'backRight', 'left')]
    if m.get('proj'):   # 3D room: someone behind the furniture (must be hidden by it), the rest on the room's own marks
        people = [('teacher', 'teacherDesk', 'left'), ('you', 'board', 'right'), ('mom', 'deskLeft', 'right'), ('guard', 'aisle', 'left')]
    people = [p_ for p_ in people if p_[1] in m['marks']]
    shots.append({'set': spec_of(st, [overlay(m)]), 'start': t, 'end': t + 1, 'camera': cam,
                  'actors': [{'who': w, 'id': w, 'mark': mk, 'pose': 'idle', 'facing': fc, 'face': 'neutral', 'act': False, 'still': True} for w, mk, fc in people]})
    times.append(t + 0.5); names.append(f'map_{st.strip("@")}'); t += 1
    door = m['doors'][0]['id'] if m['doors'] else None
    if door:
        route = SM.door_route(m, door, m['marks']['centre'])
        L = [0] + [((route[i + 1][0] - route[i][0]) ** 2 + (route[i + 1][1] - route[i][1]) ** 2) ** 0.5 for i in range(len(route) - 1)]
        tot = sum(L); acc = 0; path = [{'t': 0, 'mark': list(route[0])}]
        for i, q in enumerate(route):
            acc += L[i]; path.append({'t': round(0.4 + 3.2 * acc / tot, 3), 'mark': list(q), 'ease': 'linear'} if i else {'t': 0.4, 'mark': list(q)})
        shots.append({'set': spec_of(st), 'start': t, 'end': t + 4.2, 'camera': cam,
                      'actors': [{'who': 'guard', 'id': 'guard', 'path': path, 'poses': [{'t': 0, 'pose': 'walk'}, {'t': 3.6, 'pose': 'idle'}], 'face': 'neutral', 'act': False},
                                 {'who': 'you', 'id': 'you', 'mark': 'right', 'pose': 'idle', 'facing': 'left', 'face': 'neutral', 'act': False}]})
        for k, dt in enumerate([0.6, 1.0, 1.4, 2.2, 3.9]):
            times.append(t + dt); names.append(f'enter_{st.strip("@")}_{k + 1}')
        t += 4.2
imgs, missing = UB.collect_images(str(ROOT), shots)
if missing:
    sys.exit(f'missing pictures: {missing}')
base.update({'cast': cast, 'shots': shots, 'duration': t, 'words': [], 'images': imgs})
base.setdefault('style', {}).update({'handheld': 0, 'autoForeground': False, 'vignette': 0, 'grain': 0})
tl = out / '_stage_test.json'; json.dump(base, open(tl, 'w'), indent=1)
subprocess.run(['node', str(ROOT / 'tools/tlframes.mjs'), str(ROOT / 'engine'), str(tl), str(out), ','.join(f'{x:.3f}' for x in times)], check=True)
for k, n in enumerate(names):
    src = out / f'{k:03d}.jpg'
    if src.exists():
        src.replace(out / f'{n}.jpg')
print('sheets:', ', '.join(names))
r = subprocess.run(['node', str(ROOT / 'tools/stagecheck.mjs'), str(ROOT / 'engine'), str(tl)])
sys.exit(r.returncode)
