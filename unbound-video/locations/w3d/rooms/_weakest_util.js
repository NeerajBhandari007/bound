// shared helpers for the what-if-weakest places (owner 2026-12-12 "build everything ... make it look livelier, not empty")
// cars come from the shared builder (miko.car, the rounded Miko car, owner 2026-12-12): same call, (k, x, y, z, colour, { len })
export { car } from '../miko.js';
// turn a set of meshes as one piece about a pivot: rot = [rx, ry, rz] radians, then move by d
export function turn(k, meshes, pivot, rot, d = [0, 0, 0]) {
  const { THREE } = k, G = new THREE.Group(); G.position.set(...pivot); meshes[0].parent.add(G);
  for (const m of meshes) G.attach(m);
  G.rotation.set(...rot); G.position.set(pivot[0] + d[0], pivot[1] + d[1], pivot[2] + d[2]); G.updateMatrixWorld(true);
  return G;
}
// a crowd's worth of school bags, coats and bottles along a line (lived-in)
export function bags(k, x0, z0, n, dx, dz, seed = 0) {
  const cols = ['#c5603e', '#3f6f8f', '#5f7a62', '#d8b86a', '#7a5a7a', '#2f3f5e', '#b0647a'];
  for (let i = 0; i < n; i++) { const c = cols[(i * 3 + seed) % cols.length], x = x0 + i * dx, z = z0 + i * dz;
    if ((i + seed) % 3 === 0) { k.cyl(0.04, 0.04, 0.24, ['#7fb6de', '#e86a8a', '#9fd39a'][i % 3], x + 0.25, 0.12, z + 0.1, false); }
    k.box(0.34, 0.4, 0.18, c, x, 0.2, z); k.box(0.24, 0.14, 0.04, k.M(c).color.clone().multiplyScalar(0.8).getStyle(), x, 0.16, z + 0.1, false); }
}
