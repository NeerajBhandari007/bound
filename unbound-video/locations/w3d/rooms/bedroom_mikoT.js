// Built with the Miko room kit (../miko.js) since 2026-12-11 (owner: "yes switch them"); hand-built version: _archive/bak/smarter_build_20261210/bedroom_mikoT.pre_kit.js
// LOCKED 2026-12-11 (owner: "yes lock it"). Was TEST (owner 2026-12-11 "do the bedroom next"): the bedroom the Miko way (recipe: references/locked-decisions.md):
// night = warm desk-lamp pool + cool moonlight through a real window hole + fairy lights, dusty mauve walls, haze,
// more things, angled view. Day (bedroom_mikoT_day.js) = morning sun through the same window. Same ids + marks as bedroom.js.
// Your bedroom at night (testing the power): bed on the left with the shoebox under it, desk + lamp under the window
// at the back, a tall mirror on the right wall, posters (no readable text). Open floor in the middle.
import * as miko from '../miko.js';

export const camera = { pos: [1.3, 1.7, 4.3], at: [-0.5, 1.0, -2.8], fov: 54 };
export const time = 'night';
export const look = 'soft';
export const softOpts = miko.soft(true, 1.5);
export const recipe = 'miko';
export const background = '#1c1626';

export function build(k, o = {}) {
  const day = !!o.day;   // bedroom_day.js (owner 2026-12-09: "Monday morning outside is still dark")
  const { THREE, M, box, cyl, ball, plane, tex } = k;
  // shell from the Miko room kit: the back window is a real hole, so moonlight / morning sun comes in as a patch on the floor
  const xL = -3.0, xR = 3.0, zB = -2.8, zF = 4.6, h = 2.6;
  miko.shell(k, { place: 'bedroom', night: !day, camera, size: { xL, xR, zB, zF, h }, floorRep: [3, 4],
    windows: [{ wall: 'back', a0: -0.15, a1: 1.35, y0: 1.13, y1: 2.17 }] });
  const r = k.R.room;
  // window at the back: night sky, moon
  const sky = tex(256, 160, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h);
    if (day) { gr.addColorStop(0, '#f2cdb8'); gr.addColorStop(1, '#f9e8da'); } else { gr.addColorStop(0, '#1a1840'); gr.addColorStop(1, '#3c3a72'); }
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    if (!day) { g.fillStyle = '#f3ecd0'; g.beginPath(); g.arc(190, 45, 14, 0, 7); g.fill(); g.fillStyle = '#fff'; [[30, 30], [80, 60], [120, 25], [230, 90]].forEach(([x, y]) => g.fillRect(x, y, 2, 2)); }
    g.fillStyle = day ? '#c4a28e' : '#1c1a3a'; [[30, 160, 60], [150, 170, 70], [250, 160, 50]].forEach(([x, y, rr]) => { g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); }); });
  plane(2.2, 1.6, new THREE.MeshBasicMaterial({ map: sky }), 0.6, 1.65, r.zB - 0.6);
  box(1.6, 0.06, 0.08, '#e9e3d6', 0.6, 2.17, r.zB + 0.04, false); box(1.6, 0.06, 0.08, '#e9e3d6', 0.6, 1.13, r.zB + 0.04, false); box(0.06, 1.05, 0.08, '#e9e3d6', 0.6, 1.65, r.zB + 0.04, false);
  box(0.06, 1.1, 0.08, '#e9e3d6', -0.15, 1.65, r.zB + 0.04, false); box(0.06, 1.1, 0.08, '#e9e3d6', 1.35, 1.65, r.zB + 0.04, false);
  for (const [x, c] of [[-0.42, '#9a7a9a'], [1.62, '#9a7a9a']]) box(0.32, 1.9, 0.05, c, x, 1.4, r.zB + 0.06, false);   // curtains
  // posters (shapes only)
  box(0.7, 0.9, 0.02, '#d9a85a', -1.35, 1.75, r.zB + 0.02, false); ball(0.18, '#c46a50', -1.35, 1.85, r.zB + 0.04, false);
  plane(0.6, 0.8, k.M('#7f9a86'), r.xL + 0.01, 1.7, 0.6, Math.PI / 2); plane(0.45, 0.6, k.M('#8fa6c4'), r.xL + 0.01, 1.85, 1.4, Math.PI / 2);
  // bed on the left wall, duvet, pillow; the shoebox under it
  k.furniture('bed', { pad: 0.05, seat: 0.58 }, () => {
    box(1.0, 0.35, 2.0, '#7a5a3e', r.xL + 0.55, 0.18, -1.2); box(0.96, 0.18, 1.9, '#e9e3d6', r.xL + 0.55, 0.44, -1.2);
    box(0.98, 0.12, 1.4, '#b0647a', r.xL + 0.55, 0.56, -0.95); box(0.6, 0.12, 0.35, '#f3efe4', r.xL + 0.55, 0.58, -1.95);
    box(1.0, 0.7, 0.06, '#7a5a3e', r.xL + 0.55, 0.5, -2.2);
    box(0.36, 0.14, 0.24, '#d8c39a', r.xL + 0.95, 0.07, -0.6);                                          // shoebox
  });
  // desk under the window with a lamp and books
  k.furniture('desk', { pad: 0.05 }, () => {
    box(1.4, 0.05, 0.6, '#c9a272', 0.6, 0.74, r.zB + 0.35); for (const dx of [-0.65, 0.65]) box(0.05, 0.72, 0.55, '#a07a52', 0.6 + dx, 0.36, r.zB + 0.35);
    cyl(0.12, 0.16, 0.18, '#e2b04a', 1.1, 0.855, r.zB + 0.3); box(0.28, 0.08, 0.2, '#6f86a6', 0.25, 0.805, r.zB + 0.3); box(0.26, 0.06, 0.19, '#c97a62', 0.26, 0.875, r.zB + 0.3); box(0.3, 0.01, 0.22, '#efe8dc', 0.65, 0.77, r.zB + 0.42); cyl(0.04, 0.035, 0.1, '#a9bfa6', 0.85, 0.815, r.zB + 0.25);   // lamp stands on the desk top (0.765) 
  });
  // desk chair on four legs (gate 3 structure check: it floated); a seat for seatOn ("chair", top 0.485)
  k.furniture('chair', { pad: 0.02, seat: 0.485 }, () => {
    box(0.45, 0.05, 0.45, '#6f7fa6', 0.6, 0.46, r.zB + 0.95); box(0.45, 0.45, 0.05, '#6f7fa6', 0.6, 0.7, r.zB + 0.73); box(0.5, 0.06, 0.3, '#c9a4b4', 0.6, 0.94, r.zB + 0.75, false);   // a hoodie over the back   // backrest on the desk side: the chair is turned to face the room
    for (const [dx, dz] of [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]]) box(0.04, 0.435, 0.04, '#2b2f3a', 0.6 + dx, 0.2175, r.zB + 0.95 + dz);
  });
  // tall mirror on the right wall
  k.furniture('mirror', { pad: 0.04, block: false }, () => { box(0.06, 1.6, 0.7, '#7a5a3e', r.xR - 0.05, 1.0, -0.6);
    plane(0.6, 1.5, new THREE.MeshBasicMaterial({ color: day ? '#d6dbe6' : '#56527a' }), r.xR - 0.09, 1.0, -0.6, -Math.PI / 2).userData.mirror = true; });
  k.door({ id: 'doorRight', wall: 'right', a0: -2.5, a1: -1.5, h: 2.05, frame: '#e9e3d6', dark: '#0b0d14' });
  // desk lamp light
  if (!day) miko.lamp(k, [1.1, 1.25, r.zB + 0.5], { i: 6.5, dist: 7, decay: 1.4, shadow: true, radius: 10, bulb: [1.1, 1.0, r.zB + 0.32], bulbR: 0.07, main: true });
  // lived-in (Miko recipe 4): shelf with books + toys over the desk, bedside table + clock, rug, backpack, laundry basket, plant
  box(1.1, 0.04, 0.22, '#b08c70', -1.35, 1.12, r.zB + 0.11, false);
  for (let i = 0; i < 7; i++) box(0.07, 0.2 + (i % 3) * 0.03, 0.16, ['#c97a62', '#8fa6c4', '#d9b86a', '#9fb49a', '#b0647a', '#efe8dc', '#7f8fb0'][i], -1.8 + i * 0.09, 1.24 + (i % 3) * 0.015, r.zB + 0.11, false);
  ball(0.08, '#d9a85a', -1.0, 1.22, r.zB + 0.11, false); box(0.12, 0.14, 0.1, '#8fa6c4', -1.17, 1.21, r.zB + 0.11, false);
  k.furniture('bedside', { pad: 0.02 }, () => { box(0.4, 0.5, 0.36, '#b08c70', r.xL + 0.25, 0.25, -2.55); box(0.14, 0.1, 0.06, '#efe8dc', r.xL + 0.2, 0.55, -2.55); cyl(0.06, 0.05, 0.12, '#c97a62', r.xL + 0.35, 0.56, -2.5); });
  k.furniture('rug', { block: false, occlude: false }, () => { const m_ = plane(1.6, 1.1, M('#8f7a9e'), 0.1, 0.005, 0.3, 0, -Math.PI / 2); void m_; });
  box(0.3, 0.38, 0.16, '#5f7a6a', 1.7, 0.19, r.zB + 0.5); box(0.42, 0.32, 0.32, '#d8c8b0', r.xR - 0.35, 0.16, 0.9); box(0.36, 0.06, 0.26, '#8fa6c4', r.xR - 0.35, 0.33, 0.9, false);
  cyl(0.12, 0.1, 0.24, '#c9785a', r.xR - 0.3, 0.12, -2.45); for (let i = 0; i < 5; i++) { const l = ball(0.16, i % 2 ? '#6d8a62' : '#7f9a6e', r.xR - 0.3 + Math.sin(i * 1.3) * 0.12, 0.42 + (i % 3) * 0.14, -2.45 + Math.cos(i * 1.3) * 0.1); l.scale.set(0.7, 1.2, 0.7); }
  // fairy lights along the wall over the bed (they glow at night)
  box(0.01, 0.01, 2.4, '#5a4a52', r.xL + 0.03, 1.55, -1.2, false);
  for (let i = 0; i < 12; i++) ball(0.025, day ? M('#efe0c0') : new THREE.MeshBasicMaterial({ color: '#ffe2a8' }), r.xL + 0.05, 1.5 + Math.sin(i * 1.1) * 0.04, -2.3 + i * 0.2, false);

  // ---- marks ----
  k.mark('bedSide', r.xL + 1.35, -0.6); k.mark('desk', 0.6, r.zB + 1.2); k.mark('mirror', r.xR - 0.75, -0.6);
  k.mark('centre', 0, 0.2); k.mark('left', -1.2, 0.8); k.mark('right', 1.2, 0.6); k.mark('front', 0, 1.6); k.mark('frontRight', 1.5, 1.7);

  // ONE main light (kit): day = low warm morning sun through the back window; night = the desk lamp + cool moonlight
  miko.light(k, day ? { sunPos: [1.6, 3.6, -8], sunAt: [0.2, 0, 1.2], sunI: 7.5, hemi: 1.15 } : { sunPos: [1.4, 3.8, -8], sunAt: [0.2, 0, 1.0], sunI: 2.0, hemi: 0.55 });
}

export const post = miko.post;
