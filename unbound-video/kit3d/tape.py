# TAPE ON A THING: lays strips of tape on the surface of a ready-made glb (each strip follows the body) and saves it as a new prop.
#   python kit3d/tape.py <in.glb> <out.glb> strips.json      strips: [{"from": [x,y,z], "dir": [x,y,z], "along": [x,y,z], "len": 1.2, "w": 0.09, "c": [r,g,b]}]
# A strip is thrown at the thing from "from" in direction "dir" (model metres, y up) and runs "along".
import sys, json, struct, numpy as np
def read(p):
    b = open(p, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20+n]); o = 20+n; m = struct.unpack('<I', b[o:o+4])[0]; return j, bytearray(b[o+8:o+8+m])
def tris(j, B):
    T = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}; K = {'SCALAR': 1, 'VEC3': 3}; out = []
    def acc(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; t = np.dtype(T[a['componentType']]); k = K[a['type']]; o = v.get('byteOffset', 0)+a.get('byteOffset', 0); st = v.get('byteStride', t.itemsize*k)
        return np.array([np.frombuffer(B, t, k, o+st*q) for q in range(a['count'])])
    def mat(n):
        if 'matrix' in n: return np.array(n['matrix']).reshape(4, 4).T
        M = np.eye(4); x, y, z, w = n.get('rotation', [0, 0, 0, 1]); R = np.array([[1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)], [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)], [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]])
        M[:3, :3] = R*np.array(n.get('scale', [1, 1, 1])); M[:3, 3] = n.get('translation', [0, 0, 0]); return M
    def go(i, P):
        n = j['nodes'][i]; M = P@mat(n)
        if 'mesh' in n:
            for p in j['meshes'][n['mesh']]['primitives']:
                v = acc(p['attributes']['POSITION']).astype(float); v = (M[:3, :3]@v.T).T+M[:3, 3]; q = acc(p['indices']).ravel().astype(int) if 'indices' in p else np.arange(len(v)); out.append(v[q].reshape(-1, 3, 3))
        for c in n.get('children', []): go(c, M)
    for r in j['scenes'][j.get('scene', 0)]['nodes']: go(r, np.eye(4))
    return np.concatenate(out)
def hit(T, o, d):
    a, e1, e2 = T[:, 0], T[:, 1]-T[:, 0], T[:, 2]-T[:, 0]; h = np.cross(d, e2); det = (e1*h).sum(1); ok = abs(det) > 1e-9; f = np.where(ok, 1/np.where(ok, det, 1), 0); s = o-a; u = f*(s*h).sum(1); q = np.cross(s, e1); v = f*(q@d); t = f*(e2*q).sum(1)
    g = ok & (u >= 0) & (v >= 0) & (u+v <= 1) & (t > 1e-4); return o+d*t[g].min() if g.any() else None
if __name__ == '__main__':
    j, B = read(sys.argv[1]); T = tris(j, B); lo, hi = T.min((0, 1)), T.max((0, 1)); print('size', hi-lo, 'from', lo, 'to', hi); S = json.load(open(sys.argv[3])); cols = {}
    for s in S:
        o, d, al = (np.array(s[k], float) for k in ('from', 'dir', 'along')); d /= np.linalg.norm(d); al /= np.linalg.norm(al); ac = np.cross(d, al); n = max(2, int(s['len']/0.05)); w = s.get('w', 0.09); rows = []
        for i in range(n+1):
            p = [hit(T, o+al*(i/n-0.5)*s['len']+ac*k*w, d) for k in (-0.5, 0, 0.5)]; rows.append(None if any(x is None for x in p) else [x-d*0.012 for x in p])
        for a, b in zip(rows, rows[1:]):
            if a is None or b is None or max(np.linalg.norm(a[k]-b[k]) for k in range(3)) > 0.16: continue      # never across a gap
            for k in (0, 1):
                for t in ((a[k], a[k+1], b[k+1]), (a[k], b[k+1], b[k])):
                    nn = np.cross(t[1]-t[0], t[2]-t[0]); t = t if nn@d < 0 else (t[0], t[2], t[1]); cols.setdefault(tuple(s.get('c', [0.72, 0.73, 0.78])), []).append(t)
    for c, ts in cols.items():
        v = np.array(ts, np.float32).reshape(-1, 3); nn = np.cross(v[1::3]-v[::3], v[2::3]-v[::3]); nn /= np.linalg.norm(nn, axis=1, keepdims=True)+1e-9; N = np.repeat(nn, 3, 0).astype(np.float32); ids = []
        for arr, mm in ((v, True), (N, False)):
            while len(B) % 4: B.append(0)
            j['bufferViews'].append({'buffer': 0, 'byteOffset': len(B), 'byteLength': arr.nbytes}); B += arr.tobytes(); A = {'bufferView': len(j['bufferViews'])-1, 'componentType': 5126, 'count': len(arr), 'type': 'VEC3'}
            if mm: A.update(min=arr.min(0).tolist(), max=arr.max(0).tolist())
            j['accessors'].append(A); ids.append(len(j['accessors'])-1)
        lin = [x/12.92 if x <= 0.04045 else ((x+0.055)/1.055)**2.4 for x in c]; j.setdefault('materials', []).append({'pbrMetallicRoughness': {'baseColorFactor': [*lin, 1], 'metallicFactor': 0, 'roughnessFactor': 0.6}, 'doubleSided': True})
        j['meshes'].append({'primitives': [{'attributes': {'POSITION': ids[0], 'NORMAL': ids[1]}, 'material': len(j['materials'])-1}]}); j['nodes'].append({'mesh': len(j['meshes'])-1}); j['scenes'][j.get('scene', 0)]['nodes'].append(len(j['nodes'])-1)
        print('tape', c, len(ts), 'triangles')
    while len(B) % 4: B.append(0)
    j['buffers'][0]['byteLength'] = len(B); J = json.dumps(j, separators=(',', ':')).encode(); J += b' '*(-len(J) % 4)
    open(sys.argv[2], 'wb').write(struct.pack('<III', 0x46546C67, 2, 28+len(J)+len(B))+struct.pack('<II', len(J), 0x4E4F534A)+J+struct.pack('<II', len(B), 0x004E4942)+bytes(B))
