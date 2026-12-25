// LOCKED 2026-12-13: owner approved on crush sheet 3. Change only with a yes.
// School chemistry lab, daytime (what-if-crush-feels-everything c03 "In chemistry, Kofi flicks your ear. At the far bench,
// Nia slaps a hand over the same ear"; c05 Thursday: Nia sits on the stool right next to Mike). Built with the Miko room
// kit (place 'school', grey boards). Seen from the back toward the front: two columns of long lab benches (dark tops, a
// gas tap + a small sink each), two stools on the near side of each (seat marks seat_<bench><a|b>), the teacher's bench at
// the front with a tap and glassware, a board, a colour-grid element chart (no words), a fume cupboard on the left, safety
// goggles on hooks, windows in the right wall.
import * as miko from '../miko.js';

export const camera = { pos: [-0.6, 1.75, 4.7], at: [0.4, 1.0, -3.2], fov: 54 };
export const time = 'day';
export const look = 'soft';
export const softOpts = miko.soft(false, 1.4);
export const background = '#2a2026';
export const recipe = 'miko';
export const post = miko.post;

const GLASS = ['#9cc6d6', '#b8dcc2', '#e9c3d6', '#f0dc9c'];

export function build(k, o = {}) {
  const { THREE, M, box, cyl, ball, plane, tex } = k;
  const night = !!o.night;
  const xL = -4.4, xR = 4.4, zB = -3.6, zF = 4.8, h = 3.0;
  const wins = [-1.8, 1.2].map(z => ({ wall: 'right', a0: z - 0.85, a1: z + 0.85, y0: 1.05, y1: 2.6 }));
  miko.shell(k, { place: 'school', night, camera, size: { xL, xR, zB, zF, h }, floor: 'grey', floorRep: [6, 7], windows: wins });
  wins.forEach(w => miko.dressWindow(k, w, { plants: false }));
  box(xR - xL, 0.9, 0.03, '#a7b2a0', 0, 0.45, zB + 0.016); box(xR - xL, 0.05, 0.06, '#8a9786', 0, 0.92, zB + 0.03, false);

  // the board (faint molecule drawings) and the element chart (a grid of colour blocks, no words)
  const chalk = tex(768, 300, (g, w, hh) => { g.fillStyle = '#2f4a3e'; g.fillRect(0, 0, w, hh); g.strokeStyle = 'rgba(235,240,230,0.55)'; g.lineWidth = 4;
    const at = [[120, 150], [200, 100], [280, 150], [200, 200]]; g.beginPath(); at.forEach(([x, y]) => { g.moveTo(200, 150); g.lineTo(x, y); }); g.stroke(); at.concat([[200, 150]]).forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 18, 0, 7); g.stroke(); });
    g.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.lineTo(520 + Math.cos(a) * 60, 150 + Math.sin(a) * 60); } g.closePath(); g.stroke(); });
  plane(2.8, 1.1, M('#ffffff', { map: chalk }), -0.4, 1.85, zB + 0.03); box(2.94, 1.24, 0.02, '#7d5e44', -0.4, 1.85, zB + 0.01, false);
  const chart = tex(288, 160, (g, w, hh) => { g.fillStyle = '#f3efe4'; g.fillRect(0, 0, w, hh); const C = ['#e98aa8', '#f0b27a', '#f3d27a', '#9fd0a6', '#8fc3e0', '#b7a3dc'];
    for (let r = 0; r < 7; r++) for (let c = 0; c < 18; c++) { if (r === 0 && c > 0 && c < 17) continue; if ((r === 1 || r === 2) && c > 1 && c < 12) continue;
      g.fillStyle = C[(c < 2 ? 0 : c < 12 ? 1 + (r % 2) : c < 16 ? 3 + (c % 2) : 5)]; g.fillRect(6 + c * 15.5, 8 + r * 20, 13, 17); } });
  plane(1.5, 0.85, M('#ffffff', { map: chart }), 2.6, 1.9, zB + 0.035); box(1.56, 0.91, 0.02, '#6e5844', 2.6, 1.9, zB + 0.015, false);
  const clk = tex(96, 96, (g) => { g.fillStyle = '#f2eee4'; g.beginPath(); g.arc(48, 48, 44, 0, 7); g.fill(); g.strokeStyle = '#3d3a40'; g.lineWidth = 6; g.stroke(); g.lineWidth = 4; g.beginPath(); g.moveTo(48, 48); g.lineTo(48, 18); g.moveTo(48, 48); g.lineTo(70, 56); g.stroke(); });
  plane(0.34, 0.34, new THREE.MeshBasicMaterial({ map: clk, transparent: true }), -0.4, 2.7, zB + 0.03);

  // the teacher's bench at the front: dark top, a tap, glassware on a rack
  k.furniture('teacherBench', { pad: 0.05 }, () => {
    box(2.4, 0.9, 0.75, '#b8a58c', -0.4, 0.45, zB + 1.3); box(2.46, 0.05, 0.8, '#3a3d44', -0.4, 0.92, zB + 1.3);
    cyl(0.02, 0.02, 0.3, '#c9ccd2', -1.2, 1.08, zB + 1.1); box(0.14, 0.02, 0.02, '#c9ccd2', -1.15, 1.22, zB + 1.1, false);
    for (let i = 0; i < 5; i++) { cyl(0.05, 0.06, 0.14 + (i % 2) * 0.06, GLASS[i % 4], 0.0 + i * 0.16, 1.02 + (i % 2) * 0.03, zB + 1.3); }
    cyl(0.1, 0.1, 0.03, '#c9ccd2', 0.6, 0.96, zB + 1.45); });
  // the fume cupboard on the left wall: a glass-fronted box on legs
  k.furniture('fumeCupboard', { pad: 0.04 }, () => {
    box(0.8, 0.9, 1.4, '#c7c9c4', xL + 0.4, 0.45, -1.9); box(0.8, 1.2, 1.4, '#d8dbd6', xL + 0.4, 1.5, -1.9);
    plane(1.3, 0.8, new THREE.MeshBasicMaterial({ color: '#cfe2ea', transparent: true, opacity: 0.55 }), xL + 0.81, 1.45, -1.9, Math.PI / 2);
    box(0.8, 0.4, 1.4, '#b6b9b4', xL + 0.4, 2.3, -1.9); for (let i = 0; i < 3; i++) cyl(0.04, 0.05, 0.16, GLASS[i], xL + 0.4, 1.0, -2.3 + i * 0.4); });
  // goggles on hooks + lab coats by the door
  for (let i = 0; i < 6; i++) box(0.04, 0.06, 0.16, ['#f0dc9c', '#9cc6d6'][i % 2], xL + 0.03, 1.55, 1.2 + i * 0.24, false);
  for (let i = 0; i < 3; i++) box(0.04, 0.8, 0.36, '#efeae0', xL + 0.04, 1.3, 3.0 + i * 0.42, false);

  // long lab benches: 2 columns x 2 rows; dark top, cupboards, a gas tap + small sink; stools on the near side
  const benches = [['bench1', -2.0, -1.0], ['bench2', 1.6, -1.0], ['bench3', -2.0, 1.4], ['bench4', 1.6, 1.4]];
  benches.forEach(([id, x, z], bi) => {
    k.furniture(id, { pad: 0.05 }, () => {
      box(2.2, 0.86, 0.7, '#b8a58c', x, 0.43, z); box(2.26, 0.05, 0.76, '#3a3d44', x, 0.885, z);
      for (const dx of [-0.55, 0.55]) box(0.5, 0.6, 0.02, '#a3917a', x + dx, 0.45, z + 0.355, false);
      box(0.3, 0.02, 0.24, '#8a8f96', x, 0.915, z - 0.18, false); cyl(0.015, 0.015, 0.22, '#c9ccd2', x, 1.02, z - 0.3); box(0.1, 0.015, 0.015, '#c9ccd2', x + 0.04, 1.13, z - 0.3, false);
      cyl(0.02, 0.02, 0.08, '#e0b040', x - 0.7, 0.95, z - 0.25); cyl(0.02, 0.02, 0.08, '#e0b040', x + 0.7, 0.95, z - 0.25);
      for (let i = 0; i < 2; i++) { cyl(0.04, 0.05, 0.12, GLASS[(bi + i) % 4], x - 0.45 + i * 0.9, 0.97, z - 0.05); }
      box(0.3, 0.01, 0.22, '#f3efe4', x - 0.4, 0.915, z + 0.15, false); box(0.28, 0.01, 0.2, '#efe3cf', x + 0.4, 0.915, z + 0.12, false); });
    [['a', -0.45], ['b', 0.45]].forEach(([sfx, dx]) => { const sx = x + dx, sz = z + 0.62, sid = id + '_stool' + sfx;
      k.furniture(sid, { pad: 0.02, seat: 0.62 }, () => { cyl(0.17, 0.17, 0.04, '#7f8fb0', sx, 0.62, sz); for (const a of [0.8, 2.4, 4.0, 5.6]) cyl(0.015, 0.02, 0.62, '#5a5e66', sx + Math.cos(a) * 0.12, 0.31, sz + Math.sin(a) * 0.12, false); });
      k.mark('seat_' + id + sfx, sx, sz); });
  });

  miko.plant(k, xR - 0.3, zB + 0.35, { size: 0.7 }); cyl(0.18, 0.15, 0.4, '#5f7b8a', 1.4, 0.2, zB + 0.3);
  k.door({ id: 'doorLeft', wall: 'left', a0: 0.0, a1: 1.0, h: 2.2, frame: '#e8e2d4', dark: '#3b3a40' });
  // ceiling: two long light panels
  for (const x of [-1.8, 1.8]) box(0.5, 0.05, 1.6, new THREE.MeshBasicMaterial({ color: '#f6f1e6' }), x, h - 0.03, 0, false);

  // marks
  k.mark('board', -0.4, zB + 2.1); k.mark('aisle', -0.2, 0.2); k.mark('aisleBack', -0.2, 2.8); k.mark('centre', -0.2, -0.2);
  k.mark('front', -0.2, 3.4); k.mark('door', xL + 0.7, 0.5); k.mark('left', -2.0, 2.9); k.mark('right', 1.6, 2.9);
  miko.light(k);
}
