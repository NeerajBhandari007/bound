"""Pictures of ready-made 3D things, cut out on white, for thought and memory bubbles ("pic": "pics/<name>.webp").
   python kit3d/bubblepics.py <episode folder> <prop> [<prop> ...]      then look at build/bubblepics.jpg
   --turn=<radians>: a label towards the camera (0.5 without it)
   --hue=<degrees>: the thing's own colour again where the warm house light changed it (a lemon came out orange: 52)"""
import pathlib, subprocess, sys
import numpy as np
from PIL import Image, ImageEnhance, ImageFilter
from scipy import ndimage as N
ROOT = pathlib.Path(__file__).resolve().parent.parent; ep, names = pathlib.Path(sys.argv[1]), [a for a in sys.argv[2:] if not a.startswith('--')]; out = ROOT / 'build/bubblepics'; HUE = next((float(z[6:]) for z in sys.argv if z.startswith('--hue=')), None); (ep / 'pics').mkdir(exist_ok=True)
if '--again' not in sys.argv: subprocess.run(['node', str(ROOT / 'kit3d/run.mjs'), '--page', str(ROOT / 'kit3d/examples/look_props.html'), '--q', 'p=' + ','.join(names) + ''.join('&turn=' + a[7:] for a in sys.argv if a.startswith('--turn=')), '--stills', '0,1', '--out', str(out)], check=True, stdout=subprocess.DEVNULL)
im = Image.open(out / 'f0000.png').convert('RGB'); m = np.asarray(Image.open(out / 'f0001.png').convert('L')) > 90
l, k = N.label(N.binary_dilation(m, iterations=9)); B = [[s[1].start, s[0].start, s[1].stop, s[0].stop] for j, s in enumerate(N.find_objects(l)) if (l[s] == j + 1).sum() > 900]
while len(B) > len(names):      # a stalk, a handle: loose parts belong to the thing next to them
    B.sort(); g = [B[i + 1][0] - max(b[2] for b in B[:i + 1]) for i in range(len(B) - 1)]; i = g.index(min(g)); q = B.pop(i + 1); B[i] = [min(B[i][0], q[0]), min(B[i][1], q[1]), max(B[i][2], q[2]), max(B[i][3], q[3])]
if len(B) != len(names): sys.exit(f'{len(names)} things, {len(B)} outlines found')
boxes = [(slice(b[1], b[3]), slice(b[0], b[2])) for b in sorted(B)]
sheet = Image.new('RGB', (404 * len(names), 207))
for i, (n, (y, x)) in enumerate(zip(names, boxes)):
    c = im.crop((x.start, y.start, x.stop, y.stop)).point(lambda v: min(255, int(255 * (v / 255) ** 0.5))); c = ImageEnhance.Color(c).enhance(1.45)
    if HUE is not None: h, q, v = (np.asarray(z).astype(float) for z in c.convert('HSV').split()); o = ((h < 40) | (h > 225)) & (q > 35); h[o] = HUE * 255 / 360; q[o] = np.clip(q[o] * 1.25, 0, 235); v[o] = np.clip(v[o] * 1.12, 0, 255); c = Image.merge('HSV', [Image.fromarray(z.astype('uint8')) for z in (h, q, v)]).convert('RGB')
    c = c.convert('RGBA')
    c.putalpha(Image.fromarray((N.binary_dilation(m[y, x], iterations=2) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(0.8))); c = c.crop(c.getbbox()); f = min(330 / c.width, 370 / c.height)
    c = c.resize((int(c.width * f), int(c.height * f)), Image.LANCZOS); w = Image.new('RGBA', (808, 414), 'white'); w.alpha_composite(c, ((808 - c.width) // 2, (414 - c.height) // 2)); w.convert('RGB').save(ep / 'pics' / f'{n}.webp', quality=94); sheet.paste(w.convert('RGB').resize((404, 207)), (404 * i, 0))
sheet.save(ROOT / 'build/bubblepics.jpg'); print('look at build/bubblepics.jpg:', ', '.join(names))
