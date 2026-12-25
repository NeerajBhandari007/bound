// the bathroom of Ivy's dorm: small, full of her black towels and bottles
import { plan } from 'http://local/kit3d/roomplan.js';
export const spec = { place: 'bathroom', size: [3.8, 4.8, 2.6], door: 'right', window: { mid: -1.5, w: 0.9, y0: 1.35 }, put: [
  { p: 'shower', corner: 'backLeft', walkIn: true }, { p: 'vanity', wall: 'back', along: 0.62 }, { p: 'mirror_cabinet', wall: 'back', along: 0.63, y: 1.3 }, { p: 'toothpaste', movable: true, on: 'vanity', spot: [0.62, 0.2] }, { p: 'water_bottle', on: 'vanity', spot: [-0.66, 0] },
  { p: 'toilet', wall: 'left', along: 0.62 }, { p: 'towel_rail', wall: 'right', along: 0.62, y: 1.1 }, { p: 'laundry_basket', wall: 'right', along: 0.7 }, { p: 'houseplant', wall: 'left', along: 0.85, h: 0.8 }, { p: 'rug', at: [0.3, -0.6], h: 0.02 } ],
  // her curtain, always drawn: round the glass on both open sides, on a rail, down to just over the floor (2026-12-17: the glass box showed everything)
  extra: k => k.furniture('showerCurtain', { pad: 0, block: false, occlude: false }, () => { const T = k.THREE, P = [], I = [], zs = -1.86, xs = -0.58, x0 = -1.72, z0 = -2.94, L1 = xs - x0, L2 = zs - z0, n = 150, y0 = 0.14, y1 = 2.02;
    for (let i = 0; i <= n; i++) { const d = (L1 + L2) * i / n, w = 0.026 * Math.sin(i * 0.95) + 0.008 * Math.sin(i * 0.37), a = d < L1 ? [x0 + d, zs + w] : [xs + w, zs - (d - L1)]; P.push(a[0], y0, a[1], a[0], y1, a[1]); if (i < n) { const q = i * 2; I.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const m = new T.Mesh(g, new T.MeshLambertMaterial({ color: '#6d4a94', side: T.DoubleSide })); m.castShadow = true; k.add(m, false);
    k.box(L1 + 0.03, 0.03, 0.03, '#d9d2e6', (x0 + xs) / 2, y1 + 0.01, zs, false); k.box(0.03, 0.03, L2, '#d9d2e6', xs, y1 + 0.01, (z0 + zs) / 2, false); }) };
export default plan(spec);
