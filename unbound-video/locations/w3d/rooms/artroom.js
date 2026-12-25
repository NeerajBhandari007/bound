// LOCKED 2026-12-13 (owner: "yes lock them and build sheet 2", review/designs/sheet1_places.jpg in what-if-crush-feels-everything)
// School art room, daytime (what-if-crush-feels-everything c04, Tuesday art: Kofi paints, Nia leans closer, Mike's heart
// drums). Built with the Miko room kit (place 'school', cool sage like the locked classroom), checked against Miko's warm
// classroom. Seen from the back toward the front: four big shared tables with stools (two each side), paint pots,
// water jars and brushes on them; a still life (a bowl of fruit on a draped stool) in the middle; easels by the windows
// in the right wall, one holding the half-painted concert poster; a sink + drying rack in the back left; pupils' paintings
// pinned all over the back wall; paint shelves on the left wall.
import * as miko from '../miko.js';

export const camera = { pos: [-1.4, 1.85, 4.65], at: [0.9, 0.95, -3.0], fov: 54 };
export const time = 'day';
export const look = 'soft';
export const softOpts = miko.soft(false, 1.4);
export const background = '#2a2026';
export const recipe = 'miko';
export const post = miko.post;

const PAINT = ['#d9604f', '#e9b44c', '#5f9bd6', '#6fb07a', '#b06fb8', '#f08a5d', '#3f7fa8', '#e98aa8'];

export function build(k, o = {}) {
  const { THREE, M, box, cyl, ball, plane, tex } = k;
  const night = !!o.night;
  const xL = -4.4, xR = 4.4, zB = -3.4, zF = 4.8, h = 3.0;
  const wins = [-1.6, 1.3].map(z => ({ wall: 'right', a0: z - 0.85, a1: z + 0.85, y0: 1.0, y1: 2.6 }));
  miko.shell(k, { place: 'school', night, camera, size: { xL, xR, zB, zF, h }, floorRep: [6, 7], windows: wins });
  wins.forEach(w => miko.dressWindow(k, w, { plants: false }));
  // paint-splashed wood panel along the lower walls
  box(xR - xL, 0.9, 0.03, '#a7b2a0', 0, 0.45, zB + 0.016); box(xR - xL, 0.05, 0.06, '#8a9786', 0, 0.92, zB + 0.03, false);

  // a painting: a small canvas texture of loose colour shapes (no words)
  const art = (seed, bg) => tex(128, 96, (g, w, hh) => { g.fillStyle = bg || '#f3ede2'; g.fillRect(0, 0, w, hh);
    for (let i = 0; i < 6; i++) { g.fillStyle = PAINT[(seed + i * 3) % PAINT.length]; g.beginPath(); g.ellipse(((seed * 37 + i * 29) % 110) + 9, ((seed * 17 + i * 23) % 70) + 13, 10 + (i * 7 + seed) % 18, 8 + (i * 5 + seed) % 14, i, 0, 7); g.fill(); } });
  // the back wall: a big pinboard of pupils' paintings
  box(5.6, 1.4, 0.03, '#b98d5f', -0.6, 1.95, zB + 0.02, false);
  for (let r = 0; r < 2; r++) for (let c = 0; c < 7; c++) { const W = 0.6, H = 0.45;
    plane(W, H, M('#ffffff', { map: art(r * 7 + c, ['#f3ede2', '#efe3cf', '#e6eef0'][(r + c) % 3]) }), -3.15 + c * 0.8 + (r ? 0.15 : 0), 2.3 - r * 0.62, zB + 0.045); }
  // clock
  const clk = tex(96, 96, (g) => { g.fillStyle = '#f2eee4'; g.beginPath(); g.arc(48, 48, 44, 0, 7); g.fill(); g.strokeStyle = '#3d3a40'; g.lineWidth = 6; g.stroke(); g.lineWidth = 4; g.beginPath(); g.moveTo(48, 48); g.lineTo(48, 18); g.moveTo(48, 48); g.lineTo(68, 58); g.stroke(); });
  plane(0.36, 0.36, new THREE.MeshBasicMaterial({ map: clk, transparent: true }), 2.9, 2.55, zB + 0.03);

  // back left: the sink unit with a tap, a drying rack of paintings next to it
  k.furniture('sinkUnit', { pad: 0.04 }, () => {
    box(1.5, 0.85, 0.6, '#b8a58c', -3.4, 0.425, zB + 0.32); box(1.56, 0.05, 0.64, '#e6e2da', -3.4, 0.87, zB + 0.32);
    box(0.6, 0.03, 0.4, '#c9ccd2', -3.5, 0.895, zB + 0.3, false); cyl(0.02, 0.02, 0.25, '#c9ccd2', -3.5, 1.02, zB + 0.1);
    for (let i = 0; i < 5; i++) cyl(0.05, 0.05, 0.12, PAINT[i], -2.95 + (i % 2) * 0.12, 0.95, zB + 0.2 + i * 0.07); });
  k.furniture('dryingRack', { pad: 0.04 }, () => {
    for (const dx of [-0.45, 0.45]) box(0.04, 1.4, 0.04, '#8a8f96', -1.6 + dx, 0.7, zB + 0.3);
    for (let i = 0; i < 6; i++) { box(0.94, 0.02, 0.5, '#9aa0a8', -1.6, 0.25 + i * 0.2, zB + 0.3, false); plane(0.5, 0.36, M('#ffffff', { map: art(20 + i) }), -1.6, 0.27 + i * 0.2, zB + 0.3, 0, -Math.PI / 2); } });

  // left wall: shelves of paint pots and rolled paper
  for (const y of [1.2, 1.65, 2.1]) { box(0.3, 0.04, 2.6, '#b08c70', xL + 0.15, y, 0.6, false);
    for (let i = 0; i < 9; i++) cyl(0.07, 0.07, 0.16, PAINT[(i + y * 10) % PAINT.length | 0], xL + 0.15, y + 0.1, -0.5 + i * 0.27); }
  for (let i = 0; i < 4; i++) { const r = cyl(0.05, 0.05, 0.6, ['#efe8dc', '#e9dcb8', '#dfe7ea', '#f0d9c8'][i], xL + 0.2, 0.3, 2.3 + i * 0.12); }

  // four big shared tables, stools two each side; paint pots, a water jar, brushes and paper on each
  const tables = [[-2.0, -1.4], [1.4, -1.4], [-2.0, 1.2], [1.4, 1.2]];
  tables.forEach(([x, z], ti) => {
    k.furniture('table' + ti, { pad: 0.05 }, () => {
      box(1.9, 0.06, 1.0, '#c9b49a', x, 0.76, z); for (const dx of [-0.88, 0.88]) for (const dz of [-0.44, 0.44]) box(0.06, 0.73, 0.06, '#7d7f86', x + dx, 0.365, z + dz, false);
      box(0.6, 0.01, 0.42, '#f3efe4', x - 0.4, 0.795, z - 0.15, false); box(0.55, 0.01, 0.4, '#efe3cf', x + 0.45, 0.795, z + 0.18, false);
      for (let i = 0; i < 4; i++) cyl(0.035, 0.035, 0.07, PAINT[(ti * 2 + i) % PAINT.length], x - 0.05 + i * 0.09, 0.825, z + 0.05);
      cyl(0.05, 0.045, 0.12, '#bcd8e6', x + 0.15, 0.85, z - 0.2); for (const [dx, c] of [[-0.01, '#c98a5a'], [0.015, '#d9b86a']]) { const b = box(0.012, 0.22, 0.012, c, x + 0.15 + dx, 0.95, z - 0.2, false); b.rotation.z = dx * 20; } });
    for (const side of [-1, 1]) for (const dx of [-0.5, 0.5]) {
      const sx = x + dx, sz = z + side * 0.78, id = `stool${ti}${side < 0 ? 'b' : 'f'}${dx < 0 ? 'L' : 'R'}`;
      k.furniture(id, { pad: 0.02, seat: 0.6 }, () => { cyl(0.18, 0.18, 0.04, '#7f8fb0', sx, 0.6, sz); for (const a of [0.8, 2.4, 4.0, 5.6]) { const l = cyl(0.015, 0.02, 0.6, '#5a5e66', sx + Math.cos(a) * 0.12, 0.3, sz + Math.sin(a) * 0.12, false); } });
      k.mark('seat_' + id, sx, sz);
    } });

  // the still life: a bowl of fruit on a draped stool between the tables
  k.furniture('stillLife', { pad: 0.04 }, () => {
    cyl(0.22, 0.22, 0.7, '#e9e1d6', -0.3, 0.35, 0.2); cyl(0.27, 0.3, 0.16, '#e6c9d6', -0.3, 0.63, 0.2, false);
    cyl(0.18, 0.1, 0.08, '#d8c3a0', -0.3, 0.75, 0.2);
    for (const [dx, dz, c, r] of [[-0.06, 0, '#d9604f', 0.06], [0.06, 0.03, '#e9b44c', 0.055], [0, -0.06, '#6fb07a', 0.055], [0.02, 0.05, '#b06fb8', 0.045]]) ball(r, c, -0.3 + dx, 0.82, 0.2 + dz);
    const ban = cyl(0.025, 0.025, 0.2, '#f0d46a', -0.27, 0.86, 0.17); ban.rotation.z = 1.2; });

  // a stool right beside the still life (crush 2026-12-14, owner sheet: Mike "puts his head down on the bowl of fruit" -
  // from the table stools the bowl was out of reach); whoever sits here faces the bowl and a head-down lands on it
  k.furniture('stoolStill', { pad: 0.02, seat: 0.6 }, () => { cyl(0.18, 0.18, 0.04, '#7f8fb0', -0.82, 0.6, 0.2); for (const a of [0.8, 2.4, 4.0, 5.6]) cyl(0.015, 0.02, 0.6, '#5a5e66', -0.82 + Math.cos(a) * 0.12, 0.3, 0.2 + Math.sin(a) * 0.12, false); });
  k.mark('seat_stoolStill', -0.82, 0.2);

  // easels by the windows; the middle one holds the concert poster being painted (notes + a spotlight, no words)
  const easel = (id, x, z, map) => k.furniture(id, { pad: 0.05 }, () => {
    const c = '#a8845e'; const l1 = box(0.04, 1.7, 0.04, c, x - 0.3, 0.85, z); l1.rotation.z = 0.12; const l2 = box(0.04, 1.7, 0.04, c, x + 0.3, 0.85, z); l2.rotation.z = -0.12;
    const l3 = box(0.04, 1.6, 0.04, c, x, 0.78, z - 0.35); l3.rotation.x = 0.25; box(0.8, 0.04, 0.08, c, x, 0.78, z + 0.02);
    box(0.72, 0.9, 0.03, '#f3efe4', x, 1.25, z + 0.04); plane(0.68, 0.86, M('#ffffff', { map }), x, 1.25, z + 0.058); });
  const poster = tex(160, 200, (g, w, hh) => { g.fillStyle = '#2f3466'; g.fillRect(0, 0, w, hh);
    g.fillStyle = 'rgba(255,230,160,0.5)'; g.beginPath(); g.moveTo(w * 0.5, 0); g.lineTo(w * 0.15, hh * 0.85); g.lineTo(w * 0.85, hh * 0.85); g.fill();
    g.fillStyle = '#f3d27a'; for (const [x, y] of [[30, 50], [120, 40], [40, 120], [125, 110]]) { g.beginPath(); g.ellipse(x, y, 9, 7, -0.4, 0, 7); g.fill(); g.fillRect(x + 6, y - 32, 3, 32); }
    g.fillStyle = '#e98aa8'; g.beginPath(); g.arc(w * 0.5, hh * 0.62, 16, 0, 7); g.fill(); g.fillRect(w * 0.5 - 14, hh * 0.66, 28, 40);
    g.fillStyle = '#f3efe4'; g.fillRect(w * 0.62, hh * 0.3, w * 0.38, hh * 0.7); });   // the right side still blank: half-painted
  easel('easelPoster', 2.9, -2.6, poster);
  easel('easel2', 3.5, 0.0, art(31));
  easel('easel3', 3.4, 2.7, art(44));

  // plants, a bin, aprons on hooks by the door
  miko.plant(k, xR - 0.3, -2.95, { size: 0.7 }); miko.plant(k, xL + 0.35, 3.9, { size: 0.6, pot: '#d8c3a0' });
  cyl(0.18, 0.15, 0.4, '#5f7b8a', -0.9, 0.2, zB + 0.3);
  for (let i = 0; i < 3; i++) box(0.04, 0.7, 0.36, ['#d9604f', '#5f9bd6', '#e9b44c'][i], xL + 0.04, 1.2, 3.0 - i * 0.45, false);
  k.door({ id: 'doorLeft', wall: 'left', a0: -2.9, a1: -1.9, h: 2.2, frame: '#e8e2d4', dark: '#3b3a40' });

  // marks
  k.mark('centre', -0.3, 1.0); k.mark('poster', 2.4, -2.0); k.mark('front', 0, 3.4); k.mark('door', xL + 0.7, -2.4);
  k.mark('aisle', -0.3, -0.3); k.mark('left', -2.0, 0.2); k.mark('right', 1.4, 0.2);
  miko.light(k);
}
