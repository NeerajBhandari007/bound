"""New pieces of a video in real pictures, on one sheet with a line under each (owner 2026-12-16): moves, props, screens, looks, in the rooms they belong to.
   python kit3d/piecesheet.py <episode folder> <tests.json> <out folder> [--only name,name]
tests.json = [{"name": "wall run", "room": "gravity_30", "hide": [], "people": [{"who": "pike", "at": [0.9, 0.5], "facing": "right", "look": "age17", "pose": "wallRun", ...any actor key}],
  "props": [], "overlays": [], "fx": [], "cam": [cx, cy, zoom] | "who", "moments": [0.5, 1.0]}]      at = [0..1 across the room, 0..1 back to front]; or "xz": [x, z] in metres (room.json furniture boxes are in metres too); the pose begins at 0.3 s; "go": [x, z, t0, t1] = he travels there meanwhile (metres, seconds)"""
import sys, os, json, subprocess, copy
from PIL import Image, ImageDraw, ImageFont
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, os.path.join(ROOT, 'scripts'))
import unbound as U, stagemap as SM
A = sys.argv[1:]; ep = json.load(open(os.path.join(A[0], 'episode.json'), encoding='utf8')); T = json.load(open(A[1], encoding='utf8')); out = os.path.abspath(A[2])
if '--only' in A: T = [t for t in T if t['name'] in A[A.index('--only') + 1].split(',')]
base = json.load(open(os.path.join(ROOT, 'build', 'hold.timeline.json'), encoding='utf8')); s0 = base['shots'][0]; shots, ts, at = [], [], 0.0
for k in ('acting', 'sfx', 'ambience', 'overlays', 'props', 'fx'): s0.pop(k, None)
for t in T:
    loc, e = U.location_set(ep, {'location': t['room'], 'hide': t.get('hide', [])})
    if e: sys.exit(f'{t["name"]}: {e}')
    m = SM.map_for(loc['spec']); D = max(t['moments']) + 0.8; s = copy.deepcopy(s0); s.update(at=at, start=at, end=at + D, set=loc['spec'], foreground='none', props=t.get('props', []), overlays=[{'t': 0, **o} for o in t.get('overlays', [])], fx=t.get('fx', []), actors=[])
    for j, p in enumerate(t.get('people', [])):
        p = dict(p); pr = m['proj']; mx = p.pop('xz', None); go = p.pop('go', None); uw = p.pop('at', None) or [(mx[0] - pr['xL']) / (pr['xR'] - pr['xL']), (mx[1] - pr['zB']) / (pr['zF'] - pr['zB'])]; q = SM.stand(m, *uw); po = p.pop('pose', 'idle'); g = SM.stand(m, (go[0] - pr['xL']) / (pr['xR'] - pr['xL']), (go[1] - pr['zB']) / (pr['zF'] - pr['zB'])) if go else None; p.update({'path': [{'t': 0, 'x': round(q['x'], 1), 'y': round(q['y'], 1)}, {'t': go[2], 'x': round(q['x'], 1), 'y': round(q['y'], 1)}, {'t': go[3], 'x': round(g['x'], 1), 'y': round(g['y'], 1)}]} if go else {}); L = p.pop('look', None); L = {k: v for n in (L.split('+') if isinstance(L, str) else []) for k, v in ep['cast'][p['who']]['looks'][n].items()} if L else {}; p.update({'look': L} if L else {}); s['actors'].append({'id': p['who'], 'x': round(q['x'], 1), 'y': round(q['y'], 1), 'facing': 'right', 'pose': 'idle', 'poses': p.pop('poses', None) or ([{'t': 0, 'pose': po}] if p.get('seatOn') else [{'t': 0, 'pose': 'idle'}, {'t': 0.3, 'pose': po}]), **p})
    c = t.get('cam') or [960, 600, 1.1]
    s['camera'] = {'on': [a['id'] for a in s['actors'][:1]], 'frame': 'ws', 'track': [{'t': 0, 'cx': c[0], 'cy': c[1], 'zoom': c[2]}], 'move': 'static', 'handheld': 0, 'planned': True}
    shots.append(s); ts.append([round(at + x, 2) for x in t['moments']]); at += round(D, 2)
base['style'] = {**(base.get('style') or {}), 'realCamera': False, **({'haze': False} if (ep.get('style') or {}).get('haze') is False else {})}; base['cast'] = ep['cast']; base.update(shots=shots, duration=at, words=[], lines=[], musts=[]); base['images'], gone = U.collect_images(A[0], shots); gone and print('PICTURES MISSING:', gone); os.makedirs(out, exist_ok=True); tl = os.path.join(out, 'sheet.timeline.json'); json.dump(base, open(tl, 'w', encoding='utf8')); raw = os.path.join(out, 'raw')
r = subprocess.run(['node', os.path.join(ROOT, 'kit3d', 'chapter.mjs'), tl, '--stills', ','.join(str(x) for q in ts for x in q), '--out', raw], capture_output=True, text=True, encoding='utf8'); print(r.stdout[-1800:])
if r.returncode: sys.exit(r.stderr[-2500:])
f = ImageFont.truetype('arialbd.ttf', 24); im = lambda x: Image.open(next(p for p in (os.path.join(raw, f'f{int(x * 30 + 0.5) + e:05d}.png') for e in (0, 1, -1)) if os.path.exists(p))).convert('RGB')
for t, q in zip(T, ts):
    n = len(q); W = 1920 // max(2, n); H = W * 9 // 16; sh = Image.new('RGB', (W * n, H + 34), 'white')
    for i, x in enumerate(q): sh.paste(im(x).resize((W, H)), (i * W, 0))
    ImageDraw.Draw(sh).text((8, H + 4), t.get('say', t['name']), 'black', f); sh.save(os.path.join(out, t['name'].replace(' ', '_') + '.png'))
print(len(T), 'pieces ->', out)
