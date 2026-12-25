"""Every pose name the chapter builder knows, on a 3D body, at two moments, with its name under it. Run after adding a pose and LOOK at it.
   python kit3d/posesheet.py [out folder] [--only punch,kick] [--who pike] [--fx|--fx3]     (--fx3: the 3D effects of actions.json; --fx: every effect, one on each picture)
   python kit3d/posesheet.py [out folder] --actions [--only kick,roll] [--span 4 = ten moments over 4 seconds]     the action moves (actions.json), five moments each;  --clips: every clip of every library"""
import sys, os, json, subprocess, copy, shutil
from PIL import Image, ImageDraw, ImageFont
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, os.path.join(ROOT, 'scripts'))
import unbound as U
A = sys.argv[1:]; opt = lambda k, d=None: A[A.index(k) + 1] if k in A else d
out = os.path.abspath(A[0] if A and not A[0].startswith('--') else os.path.join(ROOT, 'build', 'posesheet')); who = opt('--who', 'pike'); fx = '--fx' in A or '--fx3' in A
V = U.engine_vocab(); MV = os.path.join(ROOT, 'assets', 'library', 'moves3d'); AC = json.load(open(os.path.join(MV, 'actions.json')))
def clips():
    import struct
    for lib, (file, _) in AC['libs'].items():
        b = open(os.path.join(MV, file), 'rb'); b.read(12); n, _t = struct.unpack('<II', b.read(8))
        for x in json.loads(b.read(n))['animations']:
            if not x['name'].endswith(('Pose', 'TPose')): yield lib + '/' + x['name']
acts = '--actions' in A or '--clips' in A
names = opt('--only').split(',') if acts and opt('--only') else list(clips()) if '--clips' in A else list(AC['actions']) if acts else opt('--only').split(',') if opt('--only') else list(AC['effects']) if '--fx3' in A else sorted(V['fx'] if fx else V['poses'] - {'bark', 'wag', 'scratch'} - set(AC['actions'])) if isinstance(V['poses'], (set, frozenset)) else list(AC['effects']) if '--fx3' in A else sorted(V['fx'] if fx else V['poses'])
base = json.load(open(os.path.join(ROOT, 'build', 'hold.timeline.json'), encoding='utf8')); s0 = base['shots'][0]
for k in ('acting', 'sfx', 'ambience', 'overlays'): s0.pop(k, None)
PER = 1 if fx else 3 if acts else 6; shots = []; SPAN = float(opt('--span', 0)); D = SPAN + 0.8 if SPAN else 3.0 if acts else 2.0
for i in range(0, len(names), PER):
    g = names[i:i + PER]; s = copy.deepcopy(s0); at = len(shots) * D; s.update(at=at, start=at, end=at + D); s['camera'] = {'on': ['p0'], 'frame': 'ws', 'track': [{'t': 0, 'cx': 960, 'cy': 600, 'zoom': 1.15}], 'move': 'static', 'handheld': 0, 'planned': True}
    s['actors'] = [{'who': who, 'id': f'p{j}', 'x': 960 if fx else 380 + j * 580 if acts else 330 + j * 252, 'y': 870, 'facing': 'right', 'pose': 'idle', 'poses': [{'t': 0, 'pose': 'idle'}, {'t': 0.3, 'pose': 'idle' if fx else n}]} for j, n in enumerate(g)]
    if fx: s['fx'] = [{'type': g[0], 't': 0.6, 'dur': 1.2, **({} if g[0] in ('rain', 'snow', 'confetti', 'moneyRain', 'blackout', 'flash', 'shake', 'tint', 'freeze') else {'on': 'p0'})}]
    shots.append(s)
base['style'] = {**(base.get('style') or {}), 'realCamera': False}      # a sheet is looked at from the front, never through the travelling camera
base.update(shots=shots, duration=len(shots) * D, words=[], lines=[], musts=[]); os.makedirs(out, exist_ok=True); tl = os.path.join(out, 'sheet.timeline.json'); json.dump(base, open(tl, 'w', encoding='utf8'))
MOM = [round(0.35 + SPAN * k / 9, 2) for k in range(10)] if SPAN else [0.5, 0.72, 1.0, 1.4, 2.2] if acts else [0.65, 0.72, 0.85, 1.1, 1.5] if '--fx3' in A else [0.9, 1.4]; ts = [round(k * D + m, 2) for k in range(len(shots)) for m in MOM]; raw = os.path.join(out, 'raw')
r = subprocess.run(['node', os.path.join(ROOT, 'kit3d', 'chapter.mjs'), tl, '--stills', ','.join(map(str, ts)), '--out', raw], capture_output=True, text=True, encoding='utf8'); print(r.stdout[-900:]);
if r.returncode: sys.exit(r.stderr[-2000:])
f = ImageFont.truetype('arialbd.ttf', 26); im = lambda t: Image.open(next(p for p in (os.path.join(raw, f'f{int(t * 30 + 0.5) + e:05d}.png') for e in (0, 1, -1)) if os.path.exists(p))).convert('RGB')
if acts:
    CW, CH, N = 190, 210, len(MOM); cols, rows = (1 if len(names) < 13 else 2), min(12, len(names))
    for p in range(0, len(names), 24):
        sh = Image.new('RGB', (cols * (CW * N + 12), rows * (CH + 26)), 'white'); d = ImageDraw.Draw(sh); f2 = ImageFont.truetype('arialbd.ttf', 20)
        for q, n in enumerate(names[p:p + 24]):
            k, j = divmod(p + q, PER); x0, y0 = q // 12 * (CW * N + 12), q % 12 * (CH + 26); cx = 960 + (380 + j * 580 - 960) * 1.15
            for m, t in enumerate(MOM): sh.paste(im(k * D + t).crop((int(cx - 290), 250, int(cx + 290), 890)).resize((CW, CH)), (x0 + m * CW, y0))
            d.text((x0 + 4, y0 + CH + 1), n, 'black', f2)
        sh.save(os.path.join(out, f'actions{p // 24:02d}.png'))
elif '--fx3' in A:
    for p in range(0, len(names), 8):
        sh = Image.new('RGB', (5 * 400, 8 * 300), 'white'); d = ImageDraw.Draw(sh)
        for q, n in enumerate(names[p:p + 8]):
            for m, t in enumerate(MOM): sh.paste(im((p + q) * D + t).crop((360, 120, 1560, 930)).resize((400, 270)), (m * 400, q * 300))
            d.text((8, q * 300 + 271), n, 'black', f)
        sh.save(os.path.join(out, f'fx3_{p // 8}.png'))
elif fx:
    W = 480; sh = Image.new('RGB', (W * 4, (270 + 30) * ((len(names) + 3) // 4)), 'white'); d = ImageDraw.Draw(sh)
    for k, n in enumerate(names): x, y = k % 4 * W, k // 4 * 300; sh.paste(im(k * D + MOM[0]).resize((W, 270)), (x, y)); d.text((x + 8, y + 270), n, 'black', f)
    sh.save(os.path.join(out, 'fx.png'))
else:
    for p in range(0, len(shots), 2):
        sh = Image.new('RGB', (1920, 4 * 560), 'white'); d = ImageDraw.Draw(sh)
        for q in range(2):
            if p + q >= len(shots): break
            for m in range(2): sh.paste(im((p + q) * D + MOM[m]).crop((0, 330, 1920, 860)), (0, (q * 2 + m) * 560)); [d.text((180 + j * 290, (q * 2 + m) * 560 + 530), n, 'black', f) for j, n in enumerate(names[(p + q) * PER:(p + q) * PER + PER])]
        sh.save(os.path.join(out, f'poses{p // 2:02d}.png'))
print(len(names), 'names,', len(shots), 'shots ->', out)
