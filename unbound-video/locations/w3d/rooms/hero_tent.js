// what-if-weakest (owner 2026-12-12) c06 + c09: inside the Hero Office tent on the field. "She calls you into the tent";
// "In the tent, Mum holds your hand. Ms Rook turns to her." White canvas walls with seams, the front flap tied open on the
// sunny field, a folding table with Ms Rook's laptop, a tablet, files, a Hero Office banner and a standing badge sign,
// folding chairs (Mike + Mum sit), crates, water bottles, a fan, a first-aid box, cables on the grass. Day light through canvas.
export const camera = { pos: [-0.4, 1.5, 3.9], at: [0.2, 1.0, -2.6], fov: 56 };
export const time = 'day';
export function build(k) {
  const { THREE, M, box, cyl, ball, plane, paint, tex } = k;
  const canvas = tex(256, 256, (g, w, h) => { g.fillStyle = '#efebe2'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(120,110,100,0.25)'; g.lineWidth = 3; for (let x = 0; x <= w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } }, [3, 1]);
  const grass = tex(256, 256, (g, w, h) => { g.fillStyle = '#7f9f62'; g.fillRect(0, 0, w, h); let s = 3; for (let i = 0; i < 900; i++) { s = (s * 16807) % 2147483647; g.fillStyle = 'rgba(40,70,30,0.15)'; g.fillRect(s % w, (s >> 9) % h, 2, 3); } }, [4, 4]);
  k.room({ xL: -2.6, xR: 2.6, zB: -2.8, zF: 4.6, h: 2.5, wall: '#ffffff', wallMap: canvas, side: '#ffffff', sideMap: canvas, floor: '#ffffff', floorMap: grass, ceiling: '#e9e4da' });
  const r = k.R.room;
  // the open front flap in the left wall: the sunny field outside, a flap tied back
  const field = tex(256, 192, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#f1d6bb'); gr.addColorStop(0.55, '#f8eadb'); gr.addColorStop(0.56, '#9fbf7f'); gr.addColorStop(1, '#86ac6b'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#c0453f'; g.fillRect(170, 60, 50, 50); g.fillStyle = '#5f8a52'; [[30, 100, 30], [90, 104, 24]].forEach(([x, y, rr]) => { g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); }); });
  k.door({ id: 'flap', wall: 'left', a0: -0.6, a1: 1.0, h: 2.1, open: true });
  plane(1.6, 2.1, new THREE.MeshBasicMaterial({ map: field }), r.xL + 0.08, 1.05, 0.2, Math.PI / 2).userData = { solid: true, window: true };   // the open flap is where the day light comes in (no glass window on a tent)
  { const f = box(0.03, 2.1, 0.5, '#e3ddd1', r.xL + 0.12, 1.05, 1.25, false); f.rotation.y = 0.5; box(0.05, 0.05, 0.05, '#8a6a4e', r.xL + 0.1, 1.2, 1.3, false); }
  // roof poles and the ridge
  for (const x of [-2.5, 2.5]) for (const z of [-2.7, 1.0, 4.5]) cyl(0.03, 0.03, 2.5, '#c9ccd1', x, 1.25, z, false);
  box(5.2, 0.06, 0.06, '#c9ccd1', 0, 2.44, -0.8, false);
  // banner + table + laptop + tablet + files + badge sign
  const ban = tex(512, 96, (g, w, h) => { g.fillStyle = '#2f4f8f'; g.fillRect(0, 0, w, h); g.fillStyle = '#f4c542'; g.font = 'bold 48px sans-serif'; g.textAlign = 'center'; g.fillText('★  HERO OFFICE  ★', w / 2, 64); });
  plane(2.4, 0.45, new THREE.MeshBasicMaterial({ map: ban }), 0.3, 2.0, r.zB + 0.03);
  k.furniture('table', { pad: 0.05 }, () => { box(1.8, 0.05, 0.8, '#f3efe6', 0.3, 0.74, -1.6); for (const dx of [-0.85, 0.85]) box(0.04, 0.72, 0.7, '#8f97a0', 0.3 + dx, 0.36, -1.6, false);
    box(0.4, 0.02, 0.3, '#2a2c33', 0.0, 0.775, -1.65, false); const sc = box(0.4, 0.26, 0.02, '#2a2c33', 0.0, 0.9, -1.8, false); sc.rotation.x = -0.2; plane(0.36, 0.22, new THREE.MeshBasicMaterial({ color: '#cfe0ec' }), 0.0, 0.9, -1.785).rotation.x = -0.2;
    box(0.26, 0.015, 0.18, '#2a2c33', 0.6, 0.77, -1.45, false);
    for (let i = 0; i < 3; i++) box(0.3, 0.03, 0.22, ['#2f4f8f', '#e0b040', '#f3efe6'][i], 0.85, 0.78 + i * 0.03, -1.75, false);
    box(0.24, 0.3, 0.02, '#2f4f8f', -0.45, 0.92, -1.9, false); ball(0.05, '#f4c542', -0.45, 0.95, -1.885, false);
    cyl(0.035, 0.035, 0.2, '#7fb6de', 1.05, 0.86, -1.4, false); cyl(0.035, 0.035, 0.2, '#7fb6de', 1.12, 0.86, -1.5, false); });
  k.furniture('rookChair', { pad: 0.04, seat: 0.46 }, () => { box(0.44, 0.04, 0.44, '#2f4f8f', 0.3, 0.46, -2.35); box(0.44, 0.45, 0.04, '#2f4f8f', 0.3, 0.7, -2.58, false); for (const dx of [-0.2, 0.2]) box(0.03, 0.46, 0.4, '#8f97a0', 0.3 + dx, 0.23, -2.35, false); });
  for (const [id, x] of [['chairA', -0.4], ['chairB', 0.6]]) {
    k.furniture(id + '_seat', { occlude: false, seat: 0.46 }, () => { box(0.44, 0.04, 0.44, '#2f4f8f', x, 0.46, -0.6); for (const dx of [-0.2, 0.2]) box(0.03, 0.46, 0.4, '#8f97a0', x + dx, 0.23, -0.6, false); });
    k.furniture(id + '_chair', { lowM: 0.5, block: false }, () => { box(0.44, 0.3, 0.04, '#2f4f8f', x, 0.72, -0.38); for (const dx of [-0.2, 0.2]) box(0.03, 0.74, 0.03, '#8f97a0', x + dx, 0.37, -0.38, false); });
    k.mark('seat_' + id, x, -0.6); }
  // crates, a first-aid box, a fan on a stand, cables, a coat on a pole hook
  k.furniture('crates', { pad: 0.04 }, () => { box(0.6, 0.4, 0.45, '#5f6b78', r.xR - 0.45, 0.2, -2.2); box(0.6, 0.4, 0.45, '#3f6f8f', r.xR - 0.45, 0.6, -2.2); box(0.3, 0.22, 0.2, '#f3efe6', r.xR - 0.45, 0.91, -2.2); box(0.12, 0.04, 0.02, '#c8322e', r.xR - 0.45, 0.93, -2.09, false); box(0.04, 0.12, 0.02, '#c8322e', r.xR - 0.45, 0.93, -2.088, false); });
  k.furniture('fan', { pad: 0.03 }, () => { cyl(0.02, 0.02, 1.1, '#8f97a0', r.xR - 0.5, 0.55, 0.6); box(0.36, 0.03, 0.36, '#8f97a0', r.xR - 0.5, 0.015, 0.6); cyl(0.2, 0.2, 0.08, '#e8e2d4', r.xR - 0.55, 1.18, 0.6).rotation.z = Math.PI / 2; });
  for (let i = 0; i < 3; i++) { const c = cyl(0.01, 0.01, 1.6, '#26272d', -0.4 + i * 0.3, 0.01, -1.0 + i * 0.2, false); c.rotation.z = Math.PI / 2; c.rotation.y = 0.3 * i; }
  box(0.06, 0.7, 0.26, '#7a5a48', r.xR - 0.06, 1.5, 3.0, false);
  k.mark('rook', 0.3, -2.3); k.mark('tableFront', 0.3, -0.95); k.mark('flap', r.xL + 0.7, 0.2); k.mark('centre', 0.0, 0.6); k.mark('left', -1.3, 0.9); k.mark('right', 1.4, 0.4); k.mark('front', 0.0, 2.2);
}
