// what-if-weakest (owner 2026-12-12) c03: "Tuesday. The stairs." The school stairwell seen from the TOP landing (people
// stand on the landing; the rig cannot stand on steps), the flight going down away from the camera to a half landing
// with a tall window, then turning. A metal handrail on posts runs down the right of the flight and along the edge of
// the landing: the top section by the first step is 'rail' (movable; school_stairs_bent bends it "like a straw").
// Busy school stairwell: noticeboards, posters, a fire extinguisher, a radiator, a bin, bags left by the wall.
import { bags } from './_weakest_util.js';
export const camera = { pos: [-2.0, 1.75, 1.6], at: [1.0, -0.8, -3.0], fov: 58 };   // on the landing to the left of the well, looking across and down the flight (the treads read; 2026-12-12 straight-down view read as a pit)
export const time = 'day';
export function build(k, o = {}) {
  const { THREE, M, box, cyl, plane, paint, planks, tex } = k;
  k.room({ xL: -2.6, xR: 2.8, zB: -7.4, zF: 5.2, h: 3.2, wall: '#ffffff', wallMap: paint('#eadcc2', '#dccdb0', [2, 1], 21), side: '#ffffff', sideMap: paint('#e6d8bd', '#d6c6a8', [4, 1], 5),
    floor: '#ffffff', floorMap: planks(['#b98d64', '#ad8259', '#c29a70', '#a77c55'], [3, 4]), ceiling: '#e8e0d4' });   // school colours (2026-12-12: all-grey walls + floor went one flat mauve in the house grade)
  const r = k.R.room, LZ = -0.6, STEP = 0.165, DEEP = 0.3, N = 13, X0 = -0.9, X1 = 1.7, W = X1 - X0, CX = (X0 + X1) / 2;
  // the floor only covers the landing (z > LZ); in front of it the stairwell drops
  k.S.traverse(m => { if (m.isMesh && m.geometry?.type === 'PlaneGeometry' && Math.abs(m.position.y) < 1e-3 && Math.abs(m.rotation.x + Math.PI / 2) < 1e-3) m.visible = false; });
  plane(r.xR - r.xL, r.zF - LZ, M('#ffffff', { map: planks(['#b98d64', '#ad8259', '#c29a70', '#a77c55'], [3, 3]) }), (r.xL + r.xR) / 2, 0, (LZ + r.zF) / 2, 0, -Math.PI / 2);
  plane(r.xR - X1, LZ - r.zB, M('#ffffff', { map: planks(['#b98d64', '#ad8259'], [1, 3]) }), (X1 + r.xR) / 2, 0, (LZ + r.zB) / 2, 0, -Math.PI / 2);   // the side landing past the rail
  plane(X0 - r.xL, LZ - r.zB, M('#ffffff', { map: planks(['#b98d64', '#ad8259'], [1, 3]) }), (X0 + r.xL) / 2, 0, (LZ + r.zB) / 2, 0, -Math.PI / 2);
  // the flight down: N steps, grey treads with a yellow safety nosing, then the half landing
  for (let i = 0; i < N; i++) { const y = -(i + 1) * STEP, z = LZ - i * DEEP - DEEP / 2;
    box(W, STEP, DEEP, '#8f9db3', CX, y + STEP / 2, z); box(W, 0.025, 0.07, '#f0c030', CX, y + STEP + 0.006, z + DEEP / 2 - 0.035, false); }   // blue-grey treads, a bold yellow safety edge
  const HY = -N * STEP, HZ0 = LZ - N * DEEP; plane(W + 0.2, HZ0 - r.zB, M('#9399a8'), CX, HY, (HZ0 + r.zB) / 2, 0, -Math.PI / 2);
  k.furniture('wellWall', { occlude: false, pad: 0.02 }, () => { for (const x of [X0 - 0.05, X1 + 0.05]) box(0.1, -HY, LZ - r.zB, '#b4b9a0', x, HY / 2, (LZ + r.zB) / 2, false); });   // stairwell side walls under the landings
  plane(W + 0.2, -HY, M('#c6cbb3'), CX, HY / 2, r.zB + 0.01);   // the back wall of the well, below the landing level
  // the half-landing window, tall, with a sunny yard outside
  const yard = tex(256, 384, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#f1d6bb'); gr.addColorStop(0.7, '#f8eadb'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#b9a48c'; [[50, 300, 80], [200, 290, 100]].forEach(([x, y, rr]) => { g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); }); });
  plane(1.6, 2.6, new THREE.MeshBasicMaterial({ map: yard }), CX, HY + 2.4, r.zB + 0.02); box(1.7, 0.08, 0.06, '#e8e2d4', CX, HY + 1.08, r.zB + 0.04, false); box(1.7, 0.08, 0.06, '#e8e2d4', CX, HY + 3.72, r.zB + 0.04, false); box(0.06, 2.64, 0.05, '#e8e2d4', CX, HY + 2.4, r.zB + 0.04, false);
  // handrail: posts + rail down the right of the flight, and along the landing edge (the top piece is the one that bends)
  const rail = '#2f63a8', post = (x, y, z) => box(0.05, 0.95, 0.05, rail, x, y + 0.475, z);
  for (let i = 2; i < N; i += 3) post(X1 - 0.05, -(i + 1) * STEP, LZ - i * DEEP - DEEP / 2);
  { const L = (N - 2) * Math.hypot(STEP, DEEP), a = Math.atan2(STEP, DEEP), zc = LZ - DEEP * (N + 1) / 2, yc = -STEP * (N + 1) / 2 + 0.95;
    const rr = cyl(0.03, 0.03, L, rail, X1 - 0.05, yc - 0.06, zc - 0.25); rr.rotation.x = Math.PI / 2 - a; }
  k.furniture('rail', { movable: true, pad: 0.03, block: false }, () => {
    post(X1 - 0.05, 0, LZ + 0.05); post(X1 - 0.05, -STEP, LZ - DEEP * 0.5);
    if (!o.bent) { const t = cyl(0.03, 0.03, 0.9, rail, X1 - 0.05, 0.95, LZ - 0.25); t.rotation.x = Math.PI / 2 - 0.25; }
    else { // bent "like a straw": the top section folded down and out where a hand closed on it, a kink at the grip
      const a1 = cyl(0.03, 0.03, 0.5, rail, X1 + 0.02, 0.86, LZ - 0.02); a1.rotation.set(Math.PI / 2 - 0.9, 0, 0.35);
      const a2 = cyl(0.03, 0.03, 0.5, rail, X1 + 0.06, 0.82, LZ - 0.48); a2.rotation.set(Math.PI / 2 + 0.7, 0, 0.3);
      k.ball(0.045, rail, X1 + 0.1, 0.66, LZ - 0.24, false); }
  });
  // the well's left edge (the side landing drops into the well there): a guard rail along it, the flight top stays open
  k.furniture('wellRail', { pad: 0.04 }, () => { for (const z of [LZ - 0.1, LZ - 1.9, LZ - 3.7]) post(X0 + 0.03, 0, z); const t = cyl(0.03, 0.03, 3.7, rail, X0 + 0.03, 0.95, LZ - 1.9); t.rotation.x = Math.PI / 2;
    for (let z = LZ - 0.25; z > LZ - 3.7; z -= 0.15) box(0.015, 0.93, 0.015, rail, X0 + 0.03, 0.465, z, false); });
  // a tall window on the left wall over the side landing: the day light comes in across the well
  const sky = tex(256, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#bcd6ea'); gr.addColorStop(1, '#eef0e6'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#a9c08f'; g.beginPath(); g.arc(60, 250, 90, 0, 7); g.arc(210, 260, 80, 0, 7); g.fill(); });
  plane(1.8, 1.5, new THREE.MeshBasicMaterial({ map: sky }), r.xL + 0.02, 1.75, -2.6, Math.PI / 2); box(0.06, 0.08, 1.9, '#e8e2d4', r.xL + 0.04, 0.98, -2.6, false); box(0.06, 0.08, 1.9, '#e8e2d4', r.xL + 0.04, 2.52, -2.6, false); box(0.05, 1.5, 0.06, '#e8e2d4', r.xL + 0.04, 1.75, -2.6, false);
  // the flight down is open between the landing rail posts only on the right (where people go down): leave a gap by the rail
  // lived-in: noticeboards with papers, posters, a fire extinguisher, a radiator, a bin, bags by the wall
  for (const [z, c] of [[1.2, '#b98d5f'], [3.2, '#c9785a']]) { box(0.03, 0.9, 1.3, c, r.xL + 0.02, 1.6, z, false);
    [[0.25, 0.2, '#f3efe4'], [-0.3, 0.22, '#e9dcb8'], [0.1, -0.2, '#dfe7ea'], [-0.35, -0.15, '#f0d9c8']].forEach(([dz, dy, cc]) => box(0.01, 0.3, 0.36, cc, r.xL + 0.04, 1.6 + dy, z + dz, false)); }
  for (const [z, cc] of [[0.6, '#8fa6c4'], [2.4, '#e2c06a']]) { box(0.02, 0.8, 0.56, '#f1e9df', r.xR - 0.02, 1.7, z, false); box(0.022, 0.4, 0.4, cc, r.xR - 0.03, 1.75, z, false); }
  k.furniture('extinguisher', { pad: 0.03 }, () => { cyl(0.09, 0.09, 0.5, '#c8322e', r.xR - 0.15, 0.85, 1.6); box(0.06, 0.08, 0.1, '#26272d', r.xR - 0.15, 1.13, 1.6); box(0.3, 0.2, 0.02, '#c8322e', r.xR - 0.03, 1.35, 1.6, false); });
  k.furniture('radiator', { pad: 0.03 }, () => { box(0.1, 0.6, 1.4, '#e8e2d4', r.xL + 0.08, 0.45, 3.5); for (let i = 0; i < 10; i++) box(0.11, 0.56, 0.03, '#d8d2c4', r.xL + 0.09, 0.45, 2.9 + i * 0.13, false); });
  k.furniture('bin', { pad: 0.03 }, () => { k.cyl(0.18, 0.15, 0.5, '#3f6f8f', r.xR - 0.3, 0.25, 3.9); });
  bags(k, r.xL + 0.3, -4.6, 2, 0, -0.5, 3);   // the far end of the side landing, in view
  // ceiling panel lights, switched on (2026-12-12: lit only by the sky light the room went one flat grey-mauve, no colour)
  for (const [x, z] of [[-1.0, 1.0], [0.4, -2.2], [0.4, -5.0]]) { const pan = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.05, 1.2), new THREE.MeshBasicMaterial({ color: '#fff4e0' })); pan.position.set(x, r.h - 0.03, z); k.add(pan, false);
    const L = new THREE.PointLight('#ffe8c8', 2.2, 7, 1.6); L.position.set(x, r.h - 0.25, z); k.S.add(L); }
  k.door({ id: 'doorLeft', wall: 'left', a0: 4.0, a1: 5.0, h: 2.15, frame: '#8a6a4e', dark: '#20232c' });
  // school paint: a blue lower band on every wall at landing level, and down the well walls
  const band = M('#5f86b0'); for (const [w, x, z, ry] of [[r.zF - r.zB, r.xL + 0.012, (r.zF + r.zB) / 2, Math.PI / 2], [r.zF - r.zB, r.xR - 0.012, (r.zF + r.zB) / 2, -Math.PI / 2], [r.xR - r.xL, (r.xL + r.xR) / 2, r.zB + 0.012, 0]]) plane(w, 1.0, band, x, 0.5, z, ry);
  box(r.xR - r.xL, 0.05, 0.03, '#3f5f86', (r.xL + r.xR) / 2, 1.0, r.zB + 0.02, false); box(0.03, 0.05, r.zF - r.zB, '#3f5f86', r.xR - 0.02, 1.0, (r.zF + r.zB) / 2, false); box(0.03, 0.05, r.zF - r.zB, '#3f5f86', r.xL + 0.02, 1.0, (r.zF + r.zB) / 2, false);
  plane(W + 0.2, -HY, M('#5f86b0'), CX, HY / 2, r.zB + 0.015);
  // what the camera sees on the right wall and the back wall: a cork noticeboard full of papers, posters, an exit sign
  const cork = (x, z, ry, w) => { box(0.03, 1.0, w, '#c08a55', x, 1.75, z, false);
    [[0.3, 0.22, '#f3efe4'], [-0.35, 0.2, '#f2c4b8'], [0.05, -0.2, '#cfe3f0'], [-0.3, -0.22, '#f5e08a'], [0.42, -0.18, '#d8ecc8']].forEach(([dz, dy, cc]) => box(0.012, 0.3, 0.26, cc, x + (x > 0 ? -0.02 : 0.02), 1.75 + dy, z + dz * w / 1.3, false)); };
  cork(r.xR - 0.02, -2.2, 0, 1.4);
  for (const [z, cc, c2] of [[-4.4, '#e0785a', '#f4e2b0'], [-5.6, '#5aa07a', '#f2efe6']]) { box(0.02, 0.9, 0.65, cc, r.xR - 0.02, 1.7, z, false); box(0.022, 0.35, 0.45, c2, r.xR - 0.03, 1.8, z, false); }
  for (const [x, cc] of [[-1.9, '#d8a040'], [2.3, '#b06a8a']]) { box(0.7, 0.95, 0.02, cc, x, 1.75, r.zB + 0.02, false); box(0.5, 0.4, 0.022, '#f4ece0', x, 1.85, r.zB + 0.03, false); }
  box(0.4, 0.16, 0.05, '#2f9a5a', CX, 2.95, r.zB + 0.03, false);   // green exit sign over the window
  // the landing is used: bags dropped by the wall, a jumper on the floor, a bench
  bags(k, 2.45, -1.0, 3, 0, -0.55, 7);   // along the right wall past the rail, in full view
  k.box(0.5, 0.04, 0.35, '#c8463c', 2.0, 0.02, -3.0, false);
  k.furniture('bench', { pad: 0.05 }, () => { box(0.4, 0.06, 1.6, '#b98d64', r.xL + 0.3, 0.45, -2.6); for (const dz of [-0.7, 0.7]) box(0.36, 0.42, 0.06, '#3f5f86', r.xL + 0.3, 0.21, -2.6 + dz); });
  k.mark('top', X1 - 0.6, LZ + 0.55); k.mark('topStep', X1 - 0.5, LZ + 0.3); k.mark('railSide', X1 - 0.25, LZ + 0.7); k.mark('wall', r.xL + 0.5, 0.8);
  k.mark('stepsBelow', CX, LZ + 0.15); k.mark('landing', 0.0, 1.4); k.mark('left', -1.2, 1.2); k.mark('right', 1.4, 1.6); k.mark('centre', 0.2, 1.0); k.mark('front', 0.0, 2.6);
}
