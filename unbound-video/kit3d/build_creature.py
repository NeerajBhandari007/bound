"""A ready-made rigged monster -> a small file our people's skeleton can move (2026-12-20): python -I kit3d/build_creature.py <model.glb> <name>
   reads the mesh, its joints and its pictures; writes assets/library/creatures/<name>.bin (shape, weights, joints), <name>_look.png (cracks | heat, all parts on one sheet) and <name>_normal.png.
   Used by kit3d/creature3d.js: cast setting "model": "<name>". The model stands z-up and looks to -y in its file (Character Creator / Sketchfab); it comes out y-up, looking to +z, feet on 0."""
import sys, os, io, json, struct
import numpy as np
from PIL import Image, ImageFilter
Image.MAX_IMAGE_PIXELS = None
src, name = sys.argv[1], sys.argv[2]; ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = os.path.join(ROOT, 'assets', 'library', 'creatures'); os.makedirs(OUT, exist_ok=True); TILE, N = 768, 4
b = open(src, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + n]); BIN = b[28 + n:]
CT = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def acc(i):
    a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; t = np.dtype(CT[a['componentType']]); c = NC[a['type']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride') or t.itemsize * c
    raw = np.lib.stride_tricks.as_strided(np.frombuffer(BIN, np.uint8, offset=o), shape=(a['count'], t.itemsize * c), strides=(st, 1)).copy(); out = raw.reshape(-1).view(t).reshape(a['count'], c)
    return out.astype(np.float32) / np.iinfo(t).max if a.get('normalized') else out
def pic(t):
    v = J['bufferViews'][J['images'][J['textures'][t['index']]['source']]['bufferView']]; o = v.get('byteOffset', 0); return Image.open(io.BytesIO(BIN[o:o + v['byteLength']])).convert('RGB')
sk = J['skins'][0]; joints = [J['nodes'][i].get('name', '?') for i in sk['joints']]; ibm = acc(sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1); bind = np.linalg.inv(ibm)[:, :3, 3]
par = {c: i for i, q in enumerate(J['nodes']) for c in q.get('children', [])}; jset = {q: k for k, q in enumerate(sk['joints'])}
def parent(q):
    while q in par:
        q = par[q]
        if q in jset: return jset[q]
    return -1
parents = [parent(q) for q in sk['joints']]
turn = lambda p: np.stack([p[:, 0], p[:, 2], -p[:, 1]], 1)
P, NO, UV, IX, SI, SW, MT = [], [], [], [], [], [], []; look = np.full((TILE * N, TILE * N, 3), 128, np.uint8); norm = np.zeros((TILE * N, TILE * N, 3), np.uint8); norm[:] = (128, 128, 255); tiles, base = {}, 0
for q in J['nodes']:
    if 'mesh' not in q or 'skin' not in q: continue
    for pr in J['meshes'][q['mesh']]['primitives']:
        A = pr['attributes']; m = J['materials'][pr['material']]; p = acc(A['POSITION']); uv = acc(A['TEXCOORD_0']).astype(np.float64) if 'TEXCOORD_0' in A else np.zeros((len(p), 2)); ix = acc(pr['indices']).reshape(-1).astype(np.int64); tex = m.get('pbrMetallicRoughness', {}).get('baseColorTexture')
        fl = np.floor((uv.min(0) + uv.max(0)) / 2); uv = np.clip(uv - fl, 0.002, 0.998)
        if tex:
            if m['name'] not in tiles:
                k = tiles[m['name']] = len(tiles); im = pic(tex); size = im.size; im = im.resize((TILE, TILE), Image.LANCZOS); W = (0.3, 0.6, 0.1); f = lambda i: np.asarray(i, np.float32) / 255; lin = lambda a: np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
                L = lambda a: np.sqrt(np.clip(lin(a) @ np.array(W, np.float32), 0, 1)); lu = L(f(im)); lw = L(f(im.filter(ImageFilter.GaussianBlur(TILE / 46)))); s = lin(f(im.filter(ImageFilter.GaussianBlur(1.1)))); heat = s[..., 0] - s[..., 2] - 0.35 * s[..., 1]
                y, x = k // N * TILE, k % N * TILE; look[y:y + TILE, x:x + TILE] = np.clip(np.stack([0.5 + (lw - lu), 0.5 + heat * 0.5, lu], -1) * 255, 0, 255).astype(np.uint8); nt = m.get('normalTexture')
                if nt: norm[y:y + TILE, x:x + TILE] = np.asarray(pic(nt).resize((TILE, TILE), Image.LANCZOS))
                print(m['name'], 'picture', size, 'tile', k)
            k = tiles[m['name']]; uv = (uv + [k % N, k // N]) / N
        w = acc(A['WEIGHTS_0']).astype(np.float32); w /= np.maximum(w.sum(1, keepdims=True), 1e-6)
        P.append(p); NO.append(acc(A['NORMAL'])); UV.append(uv.astype(np.float32)); IX.append(ix + base); SI.append(acc(A['JOINTS_0']).astype(np.uint8)); SW.append(w); MT.append(np.full(len(p), 0 if tex else 1, np.uint8)); base += len(p)
raw = np.concatenate(P); NO = turn(np.concatenate(NO)); UV, IX, SI, SW, MT = map(np.concatenate, (UV, IX, SI, SW, MT))
key = np.unique(np.round(raw, 3), axis=0, return_inverse=True)[1].reshape(-1); acc_n = np.zeros((key.max() + 1, 3)); np.add.at(acc_n, key, NO); NO = acc_n[key]; NO /= np.maximum(np.linalg.norm(NO, axis=1, keepdims=True), 1e-9)      # one normal where two parts meet, so the ink line has no gaps
pos = turn(raw); floor = pos[:, 1].min(); pos[:, 1] -= floor; jp = turn(bind); jp[:, 1] -= floor; H = pos[:, 1].max()
isname = lambda *k: np.array([any(x in j for x in k) for j in joints]); w_of = lambda mask: (SW * mask[SI]).sum(1)
part = np.where(w_of(isname('Head', 'Jaw', 'Teeth', 'Eye', 'Facial', 'Tongue')) > 0.5, 1, np.where(w_of(np.array([('Hand' in j or any(f + d in j for f in ('Pinky', 'Ring', 'Mid', 'Index', 'Thumb') for d in '123')) and 'Toe' not in j for j in joints])) > 0.5, 2, 0)).astype(np.uint8); part[MT == 1] = 3
out = [('pos', (pos / H).astype(np.float32)), ('nor', NO.astype(np.float32)), ('uv', UV), ('wei', SW.astype(np.float32)), ('idx', IX.astype(np.uint32)), ('joi', SI), ('part', part)]; head = {'name': name, 'joints': [{'name': j, 'up': int(u), 'at': [round(float(v), 5) for v in q / H]} for j, u, q in zip(joints, parents, jp)], 'arrays': [], 'scale': float(1 / H), 'floor': float(floor)}; o = 0
for k, a in out: head['arrays'].append([k, a.dtype.name, int(a.size), o]); o += (a.nbytes + 3) // 4 * 4
h = json.dumps(head).encode(); h += b' ' * (-len(h) % 4)
with open(os.path.join(OUT, name + '.bin'), 'wb') as f:
    f.write(struct.pack('<I', len(h)) + h)
    for k, a in out: d = a.tobytes(); f.write(d + b'\0' * (-len(d) % 4))
Image.fromarray(look).save(os.path.join(OUT, name + '_look.png'), optimize=True); Image.fromarray(norm).save(os.path.join(OUT, name + '_normal.png'), optimize=True)
print('points', len(pos), 'triangles', len(IX) // 3, 'parts', {int(k): int((part == k).sum()) for k in np.unique(part)}); e = pos[part == 3] / H; print('eyes', [e[e[:, 0] * s > 0].mean(0).round(4).tolist() for s in (1, -1)], 'box', (pos.min(0) / H).round(3), (pos.max(0) / H).round(3))
for j in head['joints']:
    if any(k in j['name'] for k in ('Hip_', 'Pelvis', 'L_Thigh_', 'L_Calf_', 'L_Foot', 'Waist', 'Spine0', 'Neck', 'Head', 'L_Clav', 'L_Upperarm_', 'L_Forearm_', 'L_Hand')): print(j)
