// A thick 3D arrow that shows where a force goes (2026-12-20, what-if-crush-secret-villain: the push and its kick). One piece for every room.
//   arrow(k, id, { at: [x, y, z], way: 'right' | 'left' | 'down' | 'up', color, size, anim: 'slide', hidden })
//   at = its tail; it grows out of there and slides on (prop { type: 'sprite', of: id, anim: 'slide', dur, far }). hidden: true = only seen while the shot moves it.
import * as THREE from 'three';
import { sm } from 'http://local/kit3d/storybits.js';
const TURN = { right: [0, 0], left: [Math.PI, 0], down: [0, -Math.PI / 2], up: [0, Math.PI / 2] }, GO = { right: [1, 0], left: [-1, 0], down: [0, -1], up: [0, 1] };
export function arrow(k, id, o) {
  const col = o.color || '#d8343e', n = o.size || 1, [x, y, z] = o.at, [ry, rz] = TURN[o.way || 'right'], [gx, gy] = GO[o.way || 'right']; let G = null;
  const s = new THREE.Shape([[0, -0.16], [1.35, -0.16], [1.35, -0.42], [2.15, 0], [1.35, 0.42], [1.35, 0.16], [0, 0.16]].map(p => new THREE.Vector2(...p)));
  k.furniture(id, { movable: true, block: false, occlude: false, pad: 0 }, () => { G = new THREE.Group(); G.add(new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }), k.M(col, { emissive: col, emissiveIntensity: 0.55 }))); G.rotation.set(0, ry, rz); G.position.set(x, y, z); k.add(G, false); });
  const put = (u, far) => { G.scale.set((0.15 + 0.85 * u) * n, n, n); G.position.set(x + gx * 0.5 * u * far, y + gy * 0.5 * u * far, z); };
  const rest = () => { G.visible = !o.hidden; put(1, 1); };
  k.motion(id, { [o.anim || 'slide']: (t, p) => { G.visible = t > 0; put(sm(t / (p.dur || 0.7)), p.far || 1); } }, rest); rest(); return G;
}
