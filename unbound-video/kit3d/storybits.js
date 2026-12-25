// STORY BITS (2026-12-20, what-if-crush-secret-villain): things that break, fold, crack or fall, for any room. Everything is worked out from the time alone.
//   bendy(k, obj)            -> set(fn): every point of a ready-made piece is moved by fn(v) (v in the piece's own space): squash, fold, flatten
//   manHole(k, o)            a hole in a wall with the outline of a big man: the street seen through it, torn bricks round it, rubble below
//   crack(k, pts, o)         -> draw(u): a dark jagged crack that runs along the points, u = 0..1
//   rubble(k, x, z, o)       a heap of broken concrete (seeded, the same in every render)
//   shards(k, n, o)          -> place(t): pieces that fly out and come to rest on the floor, t = seconds since the burst (< 0 = hidden)
import * as THREE from 'three';
export const sm = u => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); };
// leanGrip(G, o) -> grip(x) for k.motion's 4th argument: where a pushing or holding hand stays on a piece that leans or rises about its foot
//   (G = the piece's group, turned about x; o.h = hand height in metres (1.62), o.face = its face's distance in front of the middle (0.19), o.half = half its width).
//   Owner 2026-12-22 (I25): a pusher stood metres off a rising wall with her arms in the air. Any piece somebody pushes or holds up gives a grip; the pusher uses gripOn.
export const leanGrip = (G, o = {}) => x => { G.updateMatrixWorld(true); const h = o.half || 99; return G.localToWorld(new THREE.Vector3(Math.max(-h, Math.min(h, x)), ((o.h || 1.62) - G.position.y) / Math.cos(G.rotation.x), o.face == null ? 0.19 : o.face)); };
export const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
export const boxOf = (k, id) => { const F = k.R.furniture.find(f => f.id === id), bb = new THREE.Box3().setFromObject(F.group, true); F.box = [bb.min.x, bb.max.x, bb.min.z, bb.max.z]; F.top = bb.max.y; return F; };

export function bendy(k, obj) {
  obj.updateMatrixWorld(true); const back = obj.matrixWorld.clone().invert(), L = [];
  obj.traverse(m => { if (!m.isMesh || !m.geometry.attributes.position) return; const g = m.geometry = m.geometry.clone(), A = g.attributes.position, P = new Float32Array(A.count * 3), to = back.clone().multiply(m.matrixWorld), v = new THREE.Vector3(), base = new Float32Array(A.count * 3);
    for (let i = 0; i < A.count; i++) { v.fromBufferAttribute(A, i); v.toArray(P, i * 3); v.applyMatrix4(to).toArray(base, i * 3); } const B = new THREE.BufferAttribute(P, 3); g.setAttribute('position', B); L.push({ g, B, base, inv: to.clone().invert() }); m.frustumCulled = false; });
  const v = new THREE.Vector3();
  return fn => { for (const { g, B, base, inv } of L) { for (let i = 0; i < B.count; i++) { v.fromArray(base, i * 3); fn(v); v.applyMatrix4(inv); B.setXYZ(i, v.x, v.y, v.z); } B.needsUpdate = true; g.computeVertexNormals(); } };
}

/** the outline of a nine feet tall man with his arms and legs flung out; u 0..1 round him, size 1 = 2.75 m tall */
const MAN = [[-0.14, 2.75], [0.14, 2.75], [0.33, 2.62], [0.36, 2.36], [0.28, 2.2], [0.62, 2.16], [1.0, 2.34], [1.32, 2.6], [1.56, 2.5], [1.5, 2.22], [1.18, 1.92], [0.82, 1.66], [0.7, 1.4], [0.66, 1.06], [0.78, 0.7], [0.98, 0.3], [1.06, 0.03], [0.62, 0.03], [0.42, 0.36], [0.16, 0.82], [0, 0.94],
  [-0.16, 0.82], [-0.42, 0.36], [-0.62, 0.03], [-1.06, 0.03], [-0.98, 0.3], [-0.78, 0.7], [-0.66, 1.06], [-0.7, 1.4], [-0.82, 1.66], [-1.18, 1.92], [-1.5, 2.22], [-1.56, 2.5], [-1.32, 2.6], [-1.0, 2.34], [-0.62, 2.16], [-0.28, 2.2], [-0.36, 2.36], [-0.33, 2.62]];
export function manHole(k, o) {
  const { M, tex } = k, s = o.size || 1, r = seeded(o.seed || 7), g = k.furniture(o.id || 'manHole', { occlude: false, block: false, pad: 0 }, () => {
    const P = []; MAN.forEach(([x, y], i) => { const [x2, y2] = MAN[(i + 1) % MAN.length]; for (let j = 0; j < 2; j++) { const u = j / 2; P.push([(x + (x2 - x) * u + (r() - 0.5) * 0.06) * s, Math.max(0.02, (y + (y2 - y) * u + (r() - 0.5) * 0.06)) * s]); } });
    const shape = new THREE.Shape(P.map(p => new THREE.Vector2(...p))), see = tex(640, 560, (c, w, h) => { if (o.inside) { c.fillStyle = '#2c2430'; c.fillRect(0, 0, w, h); const d = c.createLinearGradient(0, 0, 0, h); d.addColorStop(0, '#1f1926'); d.addColorStop(0.75, '#3d3240'); d.addColorStop(1, '#57485a'); c.fillStyle = d; c.fillRect(0, 0, w, h); return; }
      const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8cc3ea'); gr.addColorStop(1, '#dcebea'); c.fillStyle = gr; c.fillRect(0, 0, w, h); ['#b5705a', '#a39ab6', '#c08a6c'].forEach((q, i) => { const x = i * 220 - 10; c.fillStyle = q; c.fillRect(x, 40 + i * 24 % 50, 212, h); c.fillStyle = '#cfe0e6'; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) c.fillRect(x + 22 + a * 64, 80 + b * 92, 38, 56); }); c.fillStyle = '#c9c1b6'; c.fillRect(0, h * 0.74, w, 34); c.fillStyle = '#5c5a62'; c.fillRect(0, h * 0.8, w, h * 0.2); });
    const G = new THREE.ShapeGeometry(shape), U = G.attributes.uv, Q = G.attributes.position; for (let i = 0; i < U.count; i++) U.setXY(i, Q.getX(i) / (3.4 * s) + 0.5, Q.getY(i) / (2.9 * s)); const hole = new THREE.Mesh(G, new THREE.MeshBasicMaterial({ map: see })); hole.position.z = 0.02; hole.userData.keep = true; hole.userData.noLine = true; k.add(hole, false);
    // torn edge: plaster rim and bricks that stick out
    const bricks = o.cols || ['#b5705a', '#a8655a', '#c08a6c'], rim = M('#efe3d2'); P.forEach(([x, y], i) => { const [x2, y2] = P[(i + 1) % P.length], d = Math.hypot(x2 - x, y2 - y), b = k.box(d + 0.05, 0.07 + r() * 0.07, 0.07 + r() * 0.05, i % 3 ? rim : M(bricks[i % 9 / 3 | 0]), (x + x2) / 2, (y + y2) / 2, 0.045, false); b.rotation.z = Math.atan2(y2 - y, x2 - x) + (r() - 0.5) * 0.25; });
    for (let i = 0; i < 26; i++) { const x = (r() - 0.5) * 2.9 * s, z = 0.16 + r() * r() * 1.1, q = 0.07 + r() * 0.13, b = k.box(q * 1.7, q * 0.8, q, M(i % 4 ? bricks[i % 3] : '#e6dac8'), x, q * 0.4, z); b.rotation.set(0, r() * 3, (r() - 0.5) * 0.4); }
  });
  g.position.set(o.x || 0, o.y || 0, o.z || 0); g.rotation.y = (o.ry || 0) * Math.PI / 180; g.updateMatrixWorld(true);
  const F = k.R.furniture.find(f => f.group === g), bb = new THREE.Box3().setFromObject(g, true); if (F) { F.box = [bb.min.x, bb.max.x, bb.min.z, bb.max.z]; F.top = bb.max.y; }      // measured where it ends up, not where it was made (2026-12-20)
  return g;
}

export function crack(k, pts, o = {}) {
  const r = seeded(o.seed || 5), mat = new THREE.MeshBasicMaterial({ color: o.color || '#1c1822' }), P = [], w0 = o.w || 0.12, n = o.n || 9, up = o.up ? new THREE.Vector3(...o.up) : new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < pts.length - 1; i++) { const a = new THREE.Vector3(...pts[i]), b = new THREE.Vector3(...pts[i + 1]), side = b.clone().sub(a).normalize().cross(up); for (let j = 0; j < n; j++) P.push(a.clone().lerp(b, j / n).addScaledVector(side, i + j ? (r() - 0.5) * (o.jag || 0.35) : 0)); } P.push(new THREE.Vector3(...pts[pts.length - 1]));
  const bits = [], piece = (a, b, u0, u1, wa, wb) => { const side = b.clone().sub(a).normalize().cross(up).normalize(), q = [a.clone().addScaledVector(side, wa / 2), a.clone().addScaledVector(side, -wa / 2), b.clone().addScaledVector(side, wb / 2), b.clone().addScaledVector(side, -wb / 2)], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q.flatMap(v => v.toArray()), 3)); g.setIndex([0, 1, 2, 2, 1, 3, 0, 2, 1, 2, 3, 1]); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.userData.noLine = true; m.castShadow = m.receiveShadow = false; k.add(m, false); m.castShadow = false; bits.push({ m, u0, u1 }); };
  const N = P.length - 1, W = i => w0 * (0.35 + 0.65 * (1 - i / N)) * (0.75 + r() * 0.5); let wa = w0; for (let i = 0; i < N; i++) { const wb = i === N - 1 ? 0.01 : W(i); piece(P[i], P[i + 1], i / N, (i + 1) / N, wa, wb); wa = wb;
    if (r() < (o.branch != null ? o.branch : 0.35)) { const d = P[i + 1].clone().sub(P[i]), side = d.clone().normalize().cross(up).multiplyScalar(r() < 0.5 ? 1 : -1), e = P[i].clone().addScaledVector(d, 0.8 + r()).addScaledVector(side, (0.5 + r()) * d.length()); piece(P[i].clone(), e, (i + 0.4) / N, (i + 1.4) / N, wb * 0.6, 0.008); } }
  return u => { for (const { m, u0 } of bits) m.visible = u > u0 + 1e-6; };
}

export function rubble(k, x, z, o = {}) {
  const r = seeded(o.seed || 3), all = [], n = o.n || 40, R = o.r || 2.5, H = o.h || 1.2, cols = o.cols || ['#a9a4a8', '#938d93', '#bdb6b4', '#857f88', '#b5705a'];
  for (let i = 0; i < n; i++) { const a = r() * 6.283, d = Math.sqrt(r()), q = (0.16 + r() * 0.42) * (o.s || 1), y = H * Math.pow(1 - d, 1.2) * (0.35 + 0.65 * r()), b = k.box(q * (1.2 + r() * 1.4), q * (0.35 + r() * 0.5), q * (0.8 + r()), cols[Math.floor(r() * cols.length)], x + Math.cos(a) * d * R, Math.max(q * 0.22, y), z + Math.sin(a) * d * R * (o.flat || 1)); b.rotation.set((r() - 0.5) * 0.9, r() * 3, (r() - 0.5) * 0.9); all.push(b); }
  // every lump lies on the ground or on another lump: one that hangs in the air sinks until it does
  const bb = m => { m.updateMatrix(); m.geometry.computeBoundingBox(); return m.geometry.boundingBox.clone().applyMatrix4(m.matrix).expandByScalar(0.005); }, lie = []; for (const e of all.map(m => ({ m, b: bb(m) })).sort((p, q) => p.b.min.y - q.b.min.y)) { while (e.b.min.y > 0.01 && !lie.some(q => q.intersectsBox(e.b))) { e.m.position.y -= Math.min(0.04, e.b.min.y); e.b = bb(e.m); } lie.push(e.b); }
  if (o.rods !== false) for (let i = 0; i < n / 9; i++) { const c = k.cyl(0.018, 0.018, 0.9 + r() * 0.7, '#7a5a4c', x + (r() - 0.5) * R, H * 0.5, z + (r() - 0.5) * R, false, 6); c.rotation.set((r() - 0.5) * 1.6, 0, (r() - 0.5) * 1.6); }
}

export function shards(k, n, o) {
  const r = seeded(o.seed || 11), L = [], [x0, y0, z0] = o.at, sp = o.spread || 1.4; for (let i = 0; i < n; i++) { const q = (o.s || 0.1) * (0.5 + r()), c = [].concat(o.cols)[i % [].concat(o.cols).length], m = o.round ? k.ball(q * 0.6, c, 0, 0, 0) : k.box(q * 1.6, q * (o.thin || 0.7), q, c, 0, 0, 0); L.push({ m, q, a: r() * 6.283, d: 0.25 + r() * sp, h: 0.5 + r() * (o.up || 1.6), s: (r() - 0.5) * 9, ox: (r() - 0.5) * (o.w || 0.8), oy: (r() - 0.5) * (o.hh || 0.4), T: 0.45 + r() * 0.35 }); const e = L[L.length - 1]; m.position.set(x0 + e.ox, y0 + e.oy, z0); m.visible = false; /* they wait inside the thing: left in the middle of the place they were measured with it, and its box closed half the street (2026-12-20) */ }
  return t => { for (const e of L) { e.m.visible = t >= 0; if (t < 0) continue; const u = Math.min(1, t / e.T), floor = e.q * 0.35, y = (y0 + e.oy) * (1 - u) + floor * u + 4 * e.h * u * (1 - u); e.m.position.set(x0 + e.ox + Math.cos(e.a) * e.d * u * (o.fx || 1), y, z0 + Math.sin(e.a) * e.d * u * (o.fz || 1)); e.m.rotation.set(e.s * u, e.a, e.s * 0.6 * u); } };
}
