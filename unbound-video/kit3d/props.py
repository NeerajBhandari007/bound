"""Ready-made 3D props, in this order: our library, Polyfork, Sozai (KayKit, Polygonal Mind, Poly Haven ...), then made with Sculta.
  python -I kit3d/props.py find "desk lamp"         what there is (+ a picture sheet build/props_find.jpg)
  python -I kit3d/props.py kits [word]              the themed furniture sets (hospital, office, cafe ...); with a word: what is in them
  python -I kit3d/props.py add <id> <name> [<id> <name> ...]   fetch props -> assets/library/props3d/<name>.glb + its SOURCES.txt line
  python -I kit3d/props.py make <file.sculta> <name>    build a missing one (words: kit3d/bin/sculta.exe spec)
  python -I kit3d/props.py set <name> turn=90 h=0.5 seat=0.45   what a room plan must know: degrees that bring its front forward, its real height, its seat height
  python -I kit3d/props.py look <name> [<name> ...]  our props in the real room, light and look -> build/props_look.png
  python -I kit3d/props.py list
Polyfork: free in videos, no credit. Sozai: only free-licence libraries are searched; a licence that asks for credit is printed as CREDIT."""
import io, json, os, pathlib, re, shutil, subprocess, sys, tempfile, time, urllib.request
HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parent; LIB = ROOT / 'assets/library/props3d'; SRC = LIB / 'SOURCES.txt'; CAT = HERE / 'data/polyfork.json'
CATALOG = 'https://raw.githubusercontent.com/lucas-martinic/polyfork-catalog/main/catalog.json'
sys.stdout.reconfigure(encoding='utf-8')


def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'prop-fetch'}), timeout=60).read()


def ours():
    return [l.split('\t') for l in SRC.read_text(encoding='utf-8').splitlines() if l.strip()] if SRC.exists() else []


def polyfork():
    if not CAT.exists() or time.time() - CAT.stat().st_mtime > 30 * 86400:
        try: CAT.write_bytes(get(CATALOG))
        except OSError as e: print('polyfork list not refreshed:', e)
    return json.loads(CAT.read_text(encoding='utf-8'))['assets']


def sozai(*args):
    env = dict(os.environ, PYTHONPATH=str(HERE / 'vendor/sozai'), SOZAI_HOME=str(HERE / 'data/sozai'), SOZAI_SEMANTIC='0', PYTHONIOENCODING='utf-8')
    r = subprocess.run([sys.executable, '-m', 'sozai', *args], env=env, capture_output=True, text=True, encoding='utf-8')
    if r.returncode: raise SystemExit('sozai: ' + (r.stderr or r.stdout)[-400:])
    return json.loads(r.stdout)


def score(text, words):
    t = re.findall(r'[a-z0-9]+', text.lower()); return sum(2 if w in t else 1 if any(w in x for x in t) else 0 for w in words)


def find(q):
    words = re.findall(r'[a-z0-9]+', q.lower()); rows = []
    for r in ours():
        if score(r[0], words) >= len(words): print(f'HAVE      {r[0]}  ({r[1]})')
    best = sorted((a for a in polyfork() if a['type'] in ('prop', 'ultra', 'vehicle', 'building')), key=lambda a: -score(a['title'], words))[:8]
    for a in best:
        if score(a['title'], words) >= max(1, len(words)): rows.append((a['id'], a['title'], a.get('thumbnail'))); print(f"POLYFORK  {a['id']}  |  {a['title']}  |  {a['triangles']} triangles")
    try:
        res = sozai('search', q, '--kind', 'model', '--source', 'kaykit', '--source', 'polygonalmind', '--source', 'polyhaven', '--limit', '8')
        for a in res['results']:
            rec = sozai('get', a['id']); rows.append((a['id'], a['title'], rec.get('thumbnail_url'))); print(f"SOZAI     {a['id']}  |  {a['title']}  |  {a.get('polycount')} triangles  |  {rec.get('licence')}")
    except SystemExit as e: print(e)
    if not rows: return print('nothing ready-made: build it with Sculta (make)')
    try:
        from PIL import Image, ImageDraw
        S = Image.new('RGB', (4 * 300, 330 * -(-len(rows) // 4)), '#cfc6d8'); D = ImageDraw.Draw(S)
        for i, (pid, _, th) in enumerate(rows):
            x, y = i % 4 * 300, i // 4 * 330
            try: im = Image.open(io.BytesIO(get(th))).convert('RGBA'); im.thumbnail((290, 290)); S.paste(im, (x + 5, y + 5), im)
            except Exception: D.text((x + 90, y + 140), 'no picture', fill='#2a2342')
            D.text((x + 6, y + 305), pid[:46], fill='#2a2342')
        out = ROOT / 'build/props_find.jpg'; out.parent.mkdir(exist_ok=True); S.save(out, quality=88); print('pictures:', out)
    except ImportError: pass


def kits(word=None):
    sets = {}
    for a in polyfork(): sets.setdefault(re.sub('-[0-9a-f]{6}$', '', a.get('kit') or 'no set'), []).append(a)
    if not word: return print('  '.join(f'{k} ({len(v)})' for k, v in sorted(sets.items(), key=lambda x: -len(x[1]))))
    for k, v in sets.items():
        if word in k: print(f'== {k}'); print('\n'.join(f"{a['id']}  |  {a['title']}" for a in v if a['type'] != 'character'))


def size(glb):
    """width, height, depth in metres, from the file's own numbers (every part's box, moved by its place in the model)"""
    import struct
    b = glb.read_bytes(); j = json.loads(b[20:20 + struct.unpack('<I', b[12:16])[0]]); lo, hi = [9e9] * 3, [-9e9] * 3
    def mul(a, c): return [sum(a[k * 4 + r] * c[q * 4 + k] for k in range(4)) for q in range(4) for r in range(4)]
    def mat(n):
        if 'matrix' in n: return n['matrix']
        x, y, z, w = n.get('rotation', [0, 0, 0, 1]); sx, sy, sz = n.get('scale', [1, 1, 1]); t = n.get('translation', [0, 0, 0])
        return [(1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0, 2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0, 2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0, *t, 1]
    def walk(i, m):
        n = j['nodes'][i]; m = mul(m, mat(n))
        for p in j['meshes'][n['mesh']]['primitives'] if 'mesh' in n else []:
            a = j['accessors'][p['attributes']['POSITION']]
            for c in range(8):
                v = [a['max' if c >> k & 1 else 'min'][k] for k in range(3)]
                for k in range(3): q = sum(m[r * 4 + k] * v[r] for r in range(3)) + m[12 + k]; lo[k] = min(lo[k], q); hi[k] = max(hi[k], q)
        for c in n.get('children', []): walk(c, m)
    for i in j['scenes'][j.get('scene', 0)]['nodes']: walk(i, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1])
    return [round(hi[k] - lo[k], 2) for k in range(3)]


def fact(name, **more):
    f = LIB / 'facts.json'; d = json.loads(f.read_text(encoding='utf-8')) if f.exists() else {}
    d.setdefault(name, {})['size'] = size(LIB / f'{name}.glb'); d[name].update(more); f.write_text('{\n' + ',\n'.join(f'  {json.dumps(k)}: {json.dumps(v)}' for k, v in sorted(d.items())) + '\n}\n', encoding='utf-8'); return d[name]['size']


def keep(name, glb, src, ref, lic):
    if not re.fullmatch(r'[a-z0-9_]+', name): raise SystemExit('name: small letters, numbers and _ only')
    again = any(r[0] == name for r in ours()); own = again and any(l.split('\t')[:3] == [name, 'sculta', ref] for l in SRC.read_text(encoding='utf-8').splitlines())      # our own model made again from its changed file replaces itself
    if again and not own: raise SystemExit(f'{name} is already in the library')
    LIB.mkdir(parents=True, exist_ok=True); shutil.copyfile(glb, LIB / f'{name}.glb')
    if not own:
        with SRC.open('a', encoding='utf-8') as f: f.write(f'{name}\t{src}\t{ref}\t{lic}\n')
    print('made again' if own else 'added', name, '| metres w h d', fact(name), '|', lic)


def add(pid, name):
    with tempfile.TemporaryDirectory() as d:
        hit = next((a for a in polyfork() if a['id'] == pid), None)
        if hit:
            p = pathlib.Path(d) / 'a.glb'; p.write_bytes(get(hit['glb'])); return keep(name, p, 'polyfork', pid, 'free, no credit needed (polyfork.dev/licensing)')
        rec = sozai('get', pid); sozai('fetch', pid, d, '--quality', 'web'); g = list(pathlib.Path(d).rglob('*.glb'))
        if not g: raise SystemExit('no glb came for ' + pid)
        lic = str(rec.get('licence') or 'unknown'); lic += '' if 'cc0' in lic.lower() else ' | CREDIT: ' + str(rec.get('credit') or rec.get('url'))
        keep(name, g[0], 'sozai', pid, lic)


def make(src, name):
    with tempfile.TemporaryDirectory() as d:
        p = pathlib.Path(d) / 'a.glb'; subprocess.run([str(HERE / 'bin/sculta.exe'), 'eval', '--strict', '--scene', '--out', str(p), '--render', str(ROOT / 'build' / f'{name}.png'), src], check=True)
        keep(name, p, 'sculta', src, 'our own')


def look(names):
    bad = [n for n in names if not (LIB / f'{n}.glb').exists()]
    if bad: raise SystemExit('not in the library: ' + ', '.join(bad))
    out = ROOT / 'build/props_look'; subprocess.run(['node', str(HERE / 'run.mjs'), '--page', str(HERE / 'examples/look_props.html'), '--q', 'p=' + ','.join(names), '--stills', '0', '--out', str(out)], check=True)
    shutil.copyfile(out / 'f0000.png', ROOT / 'build/props_look.png'); print('picture:', ROOT / 'build/props_look.png')


if __name__ == '__main__':
    a = sys.argv[1:]
    if a[:1] == ['find'] and len(a) == 2: find(a[1])
    elif a[:1] == ['add'] and len(a) > 2 and len(a) % 2: [add(x, y) for x, y in zip(a[1::2], a[2::2])]
    elif a[:1] == ['kits']: kits(*a[1:2])
    elif a[:1] == ['set'] and len(a) > 2: print(a[1], fact(a[1], **{k: float(v) for k, v in (x.split('=') for x in a[2:])}), a[2:])
    elif a == ['sizes']: [print(r[0], fact(r[0])) for r in ours()]
    elif a[:1] == ['make'] and len(a) == 3: make(a[1], a[2])
    elif a[:1] == ['look'] and len(a) > 1: look(a[1:])
    elif a[:1] == ['list']: print('\n'.join('  '.join(r[:2]) for r in ours()))
    else: raise SystemExit(__doc__)
