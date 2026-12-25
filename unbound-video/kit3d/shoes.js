// THE SOLE (2026-12-15, the owner: "in characters foot there is rectangular block ... looks weird"): it was a plain box under a rounded shoe, so its
// four corners stuck out. Now it has the shoe's own outline: round heel, a little wider at the ball of the foot, soft edges. Everybody's body uses this one.
import * as THREE from 'three';
/** middle of the sole at 0; y up, toes to +z */
export function soleGeometry(low = false) { const N = low ? 20 : 44, L = 0.068, H = 0.012, out = (a, d) => { const c = Math.cos(a), s = Math.sin(a), z = s * 0.063 + (s >= 0 ? L : -L), w = 0.0585 + 0.006 * Math.sin(Math.PI * Math.min(1, Math.max(0, (z + 0.04) / 0.17))); return [Math.sign(c) * Math.abs(c) ** 0.9 * (w - d), z - Math.sign(s) * Math.abs(s) * d]; };
  const rings = [[0.007, -H], [0.0015, -H + 0.004], [0, 0], [0.0015, H - 0.003], [0.006, H]], P = [], I = [], uv = [];
  for (const [d, y] of rings) for (let i = 0; i < N; i++) { const [x, z] = out(2 * Math.PI * (i + 0.5) / N, d); P.push(x, y, z); uv.push(0, 0); }
  for (let r = 0; r + 1 < rings.length; r++) for (let i = 0; i < N; i++) { const a = r * N + i, b = r * N + (i + 1) % N; I.push(a, a + N, b, b, a + N, b + N); }
  for (const [r, y, up] of [[0, -H, 0], [rings.length - 1, H, 1]]) { const c = P.length / 3; P.push(0, y, 0); uv.push(0, 0); for (let i = 0; i < N; i++) { const a = r * N + i, b = r * N + (i + 1) % N; up ? I.push(c, b, a) : I.push(c, a, b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(I); g.computeVertexNormals(); return g; }
