// School canteen, lunchtime. Long tables with benches in rows, a serving counter along the back wall with trays,
// a vending machine on the right wall (it tips in chapter 3), windows high on the left wall. Open aisle up the middle.
import { lights } from '../kit.js';

export const camera = { pos: [0, 1.55, 5.4], at: [0, 1.05, -5.0], fov: 50 };
export const time = 'day';

export function build(k) {
  const { THREE, box, cyl, plane, paint, tex } = k;
  k.room({ xL: -4.4, xR: 4.4, zB: -6.2, zF: 6.0, h: 3.2, wall: '#ffffff', wallMap: paint('#efe3c4', '#d6c59c', [2, 1], 23),
    side: '#ffffff', sideMap: paint('#e9dcbc', '#cdbb92', [4, 1], 7), floor: '#ffffff',
    floorMap: tex(256, 256, (g, w, h) => { const c = ['#d9d2c0', '#c7bfab']; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = c[(i + j) % 2]; g.fillRect(i * 64, j * 64, 64, 64); } g.strokeStyle = 'rgba(60,50,40,0.22)'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); } }, [8, 12]),
    ceiling: '#ebe6da' });
  const r = k.R.room;
  // green tiles behind the counter
  plane(8.8, 1.3, k.M('#ffffff', { map: tex(256, 64, (g, w, h) => { g.fillStyle = '#8fb59a'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(40,70,50,0.35)'; g.lineWidth = 2; for (let i = 0; i <= 16; i++) { g.beginPath(); g.moveTo(i * 16, 0); g.lineTo(i * 16, h); g.stroke(); } for (let j = 0; j <= 4; j++) { g.beginPath(); g.moveTo(0, j * 16); g.lineTo(w, j * 16); g.stroke(); } }, [4, 1]) }), 0, 1.5, r.zB + 0.01);
  // serving counter with a steel top, trays stacked at one end, food pans
  k.furniture('counter', { pad: 0.06 }, () => {
    box(6.0, 0.95, 0.75, '#b9714a', -0.6, 0.475, r.zB + 0.55); box(6.1, 0.06, 0.85, '#c9ccd1', -0.6, 0.98, r.zB + 0.55);
    for (let i = 0; i < 5; i++) box(0.9, 0.08, 0.5, ['#e2b04a', '#d06a3a', '#7aa65a', '#e9e3cf', '#c9563c'][i], -2.9 + i * 1.15, 1.05, r.zB + 0.55);
    for (let i = 0; i < 6; i++) box(0.5, 0.03, 0.36, '#3f6fa0', 2.6, 1.03 + i * 0.03, r.zB + 0.55);
    box(6.1, 0.05, 0.3, '#c9ccd1', -0.6, 1.45, r.zB + 0.85, false);           // sneeze guard rail
    for (const x of [-3.5, -0.6, 2.3]) box(0.04, 0.42, 0.04, '#9aa1a8', x, 1.22, r.zB + 0.85, false);   // posts down to the counter top (it floated)
  });
  // menu board (pictures, no readable text)
  box(1.8, 0.8, 0.04, '#2f3b33', -0.6, 2.45, r.zB + 0.03, false);
  [['#e2b04a', -1.1], ['#d06a3a', -0.6], ['#7aa65a', -0.1]].forEach(([c, x]) => box(0.34, 0.34, 0.02, c, x, 2.5, r.zB + 0.06, false));
  // high windows on the left wall
  const sky = tex(256, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#6fa8d6'); gr.addColorStop(1, '#bcd9e6'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  for (const z of [-4.2, -1.6, 1.0]) { box(0.02, 1.0, 1.7, '#e9e3d6', r.xL + 0.01, 2.35, z, false); plane(1.6, 0.9, new THREE.MeshBasicMaterial({ map: sky }), r.xL + 0.03, 2.35, z, Math.PI / 2); }
  // vending machine on the right wall
  k.furniture('vending', { pad: 0.05, movable: true }, () => {
    box(0.85, 1.9, 0.8, '#c23b3b', r.xR - 0.45, 0.95, -2.2);
    box(0.02, 1.3, 0.55, '#2a2f3a', r.xR - 0.88, 1.15, -2.3, false);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) box(0.02, 0.12, 0.12, ['#e2b04a', '#4f8fc9', '#7aa65a', '#e9e3cf'][(i + j) % 4], r.xR - 0.895, 1.6 - i * 0.28, -2.48 + j * 0.18, false);
    box(0.02, 0.15, 0.4, '#1d1a24', r.xR - 0.88, 0.3, -2.3, false);
  });
  // rows of tables with benches: two columns, open aisle in the middle
  const table = (id, x, z) => k.furniture(id, { pad: 0.05, seat: 0.465 }, () => {
    box(2.2, 0.05, 0.8, '#d8c39a', x, 0.74, z); for (const dx of [-0.9, 0.9]) box(0.06, 0.72, 0.6, '#6f6f78', x + dx, 0.36, z);
    for (const dz of [-0.62, 0.62]) { box(2.1, 0.05, 0.3, '#4f7aa0', x, 0.44, z + dz); for (const dx of [-0.85, 0.85]) box(0.05, 0.42, 0.05, '#6f6f78', x + dx, 0.21, z + dz); }
  });
  table('tableL1', -2.3, -3.4); table('tableR1', 2.0, -3.6);
  table('tableL2', -2.3, -0.9); table('tableR2', 2.2, -0.4);
  table('tableL3', -2.4, 1.9);
  // bench seats (seat_* marks): a seated lunch crowd ("class": true / n), two a side on each table
  for (const [id, x, z] of [['L1', -2.3, -3.4], ['R1', 2.0, -3.6], ['L2', -2.3, -0.9], ['R2', 2.2, -0.4], ['L3', -2.4, 1.9]])
    for (const [s, dz] of [['b', -0.62], ['f', 0.62]]) for (const dx of [-0.55, 0.55]) k.mark(`seat_${id}${s}${dx < 0 ? 'a' : 'b'}`, x + dx, z + dz);
  // bins by the right wall
  cyl(0.22, 0.18, 0.62, '#5f6b78', r.xR - 0.4, 0.31, 1.2); cyl(0.22, 0.18, 0.62, '#4f8a5a', r.xR - 0.4, 0.31, 1.7);
  // ceiling lights
  for (const x of [-2.2, 2.2]) for (let z = -4.5; z < 4; z += 3) { box(0.5, 0.05, 1.2, '#d9d6cf', x, r.h - 0.03, z, true); plane(0.42, 1.1, new THREE.MeshBasicMaterial({ color: '#fbf8ef' }), x, r.h - 0.06, z, 0, Math.PI / 2); }

  // ---- marks ----
  k.mark('counter', -0.6, r.zB + 1.35); k.mark('counterLeft', -2.4, r.zB + 1.35); k.mark('counterRight', 1.4, r.zB + 1.35);
  k.mark('vending', r.xR - 1.25, -2.2); k.mark('aisle', 0, -1.6); k.mark('centre', 0, -0.2); k.mark('front', 0, 2.2);
  k.mark('seatL1', -2.3, -2.7); k.mark('seatR1', 2.0, -2.9); k.mark('seatL2', -2.0, -0.2); k.mark('seatR2', 2.2, 0.3); k.mark('seatL3', -2.4, 2.6);
  k.mark('left', -1.2, 0.6); k.mark('right', 1.2, 0.8); k.mark('frontLeft', -1.3, 2.6); k.mark('frontRight', 1.5, 2.4);
  k.door({ id: 'doorRight', wall: 'right', a0: 1.9, a1: 3.2, h: 2.2, frame: '#8a6a4e', dark: '#20232c' });
  k.door({ id: 'doorLeft', wall: 'left', a0: 2.4, a1: 3.6, h: 2.2, frame: '#8a6a4e', dark: '#20232c' });

  lights(k.S, { sunPos: [-6, 6, -1], sunAt: [2, 0, 0], sunI: 0.85, hemi: 0.85, sky: '#eef0f2', ground: '#8a7f6a' });
}

export function post(o2, W, H) {
  o2.globalCompositeOperation = 'multiply';
  const g = o2.createRadialGradient(W * 0.5, H * 0.5, W * 0.3, W * 0.5, H * 0.5, W * 0.8); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(150,140,150,1)');
  o2.fillStyle = g; o2.fillRect(0, 0, W, H); o2.globalCompositeOperation = 'source-over';
}
