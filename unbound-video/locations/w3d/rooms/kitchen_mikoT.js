// Built with the Miko room kit (../miko.js) since 2026-12-11 (owner: "yes switch them"); hand-built version: _archive/bak/smarter_build_20261210/kitchen_mikoT.pre_kit.js
// LOCKED 2026-12-11 (owner: "yes lock it"): the reference for rooms the Miko way. Was TEST (owner 2026-12-11 "yes do the kitchen test"): the family kitchen rebuilt the Miko way, to compare with Miko's
// kitchen frame (references/look/miko). Approved + locked; not used by an episode yet. What changes vs kitchen.js:
//   light   - ONE main light: low warm sun through a window in the left wall, a bright patch on the floor and the
//             back wall, the rest falls off into soft warm shade (weak sky light, no flat fill); a small pendant glow
//   colours - muted and warm: peach-beige walls, sage cupboards, terracotta floor tiles, dusky mauve ceiling
//   haze    - a light warm veil, stronger near the window (post)
//   detail  - sink + tap, dish rack, kettle, toaster, jars, hanging utensils, shelf of plates, oven, plants on the
//             sill, fruit bowl, picture, clock, calendar
// (the news TV of home_kitchen is not in yet: add it before an episode uses this kitchen)
//   camera  - from the right, a little high, looking across the room (not straight at the back wall)
import * as miko from '../miko.js';

export const camera = { pos: [1.7, 1.65, 5.0], at: [-0.1, 1.0, -2.8], fov: 56 };
export const time = 'day';
export const look = 'soft';
export const softOpts = miko.soft(false, 1.25);
export const recipe = 'miko';
export const background = '#2a2026';

export function build(k, o = {}) {
  const { THREE, box, cyl, ball, plane, tex, M } = k;
  // options (owner 2026-12-11 night kitchen): night (2 a.m.: table lamp + under-cupboard glow + moonlight), tv (the news,
  // home_kitchen), noNote, movChair. With no options the day kitchen is exactly the locked one.
  const night = !!o.night;
  const xL = -3.4, xR = 3.4, zB = -3.2, zF = 5.0, h = 2.7;
  // ---- shell + the left window, from the Miko room kit (real window hole: the sun comes in as a shaft) ----
  miko.shell(k, { place: 'home', night, camera: o.camera || camera, size: { xL, xR, zB, zF, h }, front: false, floorRep: [5, 6], ceilGlow: 0.12,
    seeds: { wall: [[2, 1], 31], side: [[3, 1], 9] }, windows: [{ wall: 'left', a0: -1.3, a1: 0.5, y0: 1.0, y1: 2.25 }] });
  miko.dressWindow(k, { wall: 'left', a0: -1.3, a1: 0.5, y0: 1.0, y1: 2.25 });

  // ---- back wall: tiles, counter run, sink under a small back window, shelf, oven ----
  const bwin = tex(256, 160, (g, w, hh) => { const gr = g.createLinearGradient(0, 0, 0, hh); if (night) { gr.addColorStop(0, '#1a1840'); gr.addColorStop(1, '#2e2c5e'); } else { gr.addColorStop(0, '#e9cdb4'); gr.addColorStop(1, '#f6e6d6'); } g.fillStyle = gr; g.fillRect(0, 0, w, hh);
    g.fillStyle = night ? '#141230' : '#b59a8c'; g.fillRect(20, 90, 60, 70); g.fillRect(150, 70, 80, 90); g.fillStyle = night ? '#e8c27a' : '#e7d7c9'; for (const [x, y] of [[32, 104], [56, 104], [166, 86], [196, 86], [166, 116], [196, 116]]) g.fillRect(x, y, 14, 16); });
  plane(1.2, 0.85, new THREE.MeshBasicMaterial({ map: bwin }), 0.2, 1.72, zB + 0.01);
  for (const [w_, hh, x, y] of [[1.3, 0.06, 0.2, 2.17], [1.3, 0.06, 0.2, 1.27], [0.06, 0.95, -0.42, 1.72], [0.06, 0.95, 0.82, 1.72], [0.04, 0.9, 0.2, 1.72]]) box(w_, hh, 0.08, '#4d3f46', x, y, zB + 0.04, false);
  plane(6.8, 0.5, M('#ffffff', { map: tex(128, 32, (g, w, hh) => { g.fillStyle = '#e6ddd0'; g.fillRect(0, 0, w, hh); g.strokeStyle = 'rgba(120,96,90,0.35)'; g.lineWidth = 2;
    for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 16, 0); g.lineTo(i * 16, hh); g.stroke(); } g.beginPath(); g.moveTo(0, 16); g.lineTo(w, 16); g.stroke(); }, [6, 1]) }), 0, 1.18, zB + 0.008);
  k.furniture('counter', { pad: 0.05 }, () => {
    box(5.2, 0.88, 0.62, '#a3bc9c', 0.3, 0.44, zB + 0.33); box(5.3, 0.05, 0.68, '#e7ddcc', 0.3, 0.905, zB + 0.35);
    for (let i = 0; i < 7; i++) box(0.02, 0.7, 0.02, '#7a9478', -2.0 + i * 0.75, 0.45, zB + 0.65, false);
    for (let i = 0; i < 6; i++) box(0.12, 0.02, 0.02, '#d9cbb3', -1.62 + i * 0.75, 0.72, zB + 0.66, false);      // handles
    box(0.72, 0.04, 0.42, '#b8b4b6', 0.2, 0.93, zB + 0.33, false);                                         // sink
    cyl(0.015, 0.015, 0.28, '#c9c4c6', 0.2, 1.06, zB + 0.12, false); box(0.02, 0.02, 0.16, '#c9c4c6', 0.2, 1.19, zB + 0.2, false);   // tap
    box(0.34, 0.16, 0.26, '#d6d0cc', 0.75, 1.0, zB + 0.33); for (let i = 0; i < 4; i++) box(0.01, 0.2, 0.22, '#efe9e4', 0.65 + i * 0.06, 1.08, zB + 0.33, false);   // dish rack + plates
    cyl(0.1, 0.12, 0.22, '#c0644c', -1.2, 1.04, zB + 0.32); box(0.06, 0.03, 0.02, '#3a2e30', -1.06, 1.1, zB + 0.32, false);          // kettle
    box(0.3, 0.2, 0.18, '#d8cfc4', -0.6, 1.03, zB + 0.3);                                                  // toaster
    [['#c9a06a', -1.9], ['#d8b88a', -1.75], ['#b5886a', -1.6]].forEach(([c, x], i) => cyl(0.06, 0.06, 0.18 + i * 0.03, c, x, 1.02 + i * 0.015, zB + 0.25));   // jars
    if (!o.tv) box(0.12, 0.2, 0.12, '#7f9a6e', 1.8, 1.03, zB + 0.28);                                                 // herb pot
  });
  // oven at the right end of the run
  k.furniture('oven', { pad: 0.03 }, () => { box(0.7, 0.88, 0.62, '#d8d2cc', 2.55, 0.44, zB + 0.33); box(0.56, 0.42, 0.02, '#3c3238', 2.55, 0.42, zB + 0.645, false);
    box(0.5, 0.03, 0.02, '#a49a98', 2.55, 0.7, zB + 0.66, false); for (const dx of [-0.16, 0.16]) for (const dz of [-0.12, 0.12]) cyl(0.08, 0.08, 0.01, '#4a4046', 2.55 + dx, 0.91, zB + 0.33 + dz, false);
    box(0.42, 0.02, 0.2, '#c7ad8f', 2.4, 0.6, zB + 0.66, false); });   // tea towel
  // wall cupboards + an open shelf with plates + hanging utensils
  for (const x of [-1.9, -1.15, 1.45, 2.2]) box(0.72, 0.6, 0.34, '#a9c0a2', x, 2.15, zB + 0.18);
  box(1.0, 0.04, 0.24, '#c9a580', -0.05 + 1.1, 2.2, zB + 0.12, false);
  for (let i = 0; i < 4; i++) cyl(0.11, 0.11, 0.02, ['#e9e1d6', '#d9b9a2', '#e9e1d6', '#a9bfa6'][i], 0.75 + i * 0.2, 2.33, zB + 0.1, false, 18).rotation.set(Math.PI / 2, 0, 0);
  box(0.9, 0.02, 0.02, '#8a7a72', -1.5, 1.62, zB + 0.05, false);
  for (let i = 0; i < 5; i++) { box(0.015, 0.24, 0.015, '#8a7a72', -1.85 + i * 0.17, 1.5, zB + 0.06, false); ball(0.035, '#8a7a72', -1.85 + i * 0.17, 1.37, zB + 0.06, false); }
  // picture, clock, calendar on the right wall
  box(0.04, 0.5, 0.65, '#6e5a62', xR - 0.03, 1.75, -0.6, false); plane(0.55, 0.4, M('#ffffff', { map: tex(64, 48, (g) => { g.fillStyle = '#e8c8a8'; g.fillRect(0, 0, 64, 48); g.fillStyle = '#9fb49a'; g.beginPath(); g.moveTo(0, 48); g.lineTo(24, 20); g.lineTo(44, 40); g.lineTo(64, 26); g.lineTo(64, 48); g.fill(); }) }), xR - 0.055, 1.75, -0.6, -Math.PI / 2);
  cyl(0.18, 0.18, 0.04, '#efe6da', xR - 0.04, 2.25, 0.6, false).rotation.set(0, 0, Math.PI / 2); box(0.01, 0.12, 0.012, '#3a2e30', xR - 0.07, 2.28, 0.6, false); box(0.01, 0.012, 0.09, '#3a2e30', xR - 0.07, 2.25, 0.64, false);
  box(0.02, 0.5, 0.36, '#f1e9df', xR - 0.02, 1.5, 0.6, false); box(0.022, 0.18, 0.34, '#c97a62', xR - 0.025, 1.66, 0.6, false);
  // fridge back left
  k.furniture('fridge', { pad: 0.05 }, () => { box(0.8, 1.9, 0.7, '#e9e4e2', xL + 0.45, 0.95, -2.5); box(0.04, 0.4, 0.04, '#a8a0a2', xL + 0.84, 1.25, -2.25, false);
    box(0.82, 0.02, 0.02, '#cdc6c6', xL + 0.45, 1.3, -2.15, false);
    [['#e2b04a', 1.55], ['#9fb49a', 1.1], ['#f3efe4', 0.8], ['#d98a72', 1.4]].forEach(([c, y], i) => box(0.02, 0.14, 0.12, c, xL + 0.86, y, -2.55 + (i % 2) * 0.2, false)); });
  // table + chairs front right, fruit bowl + mugs
  k.furniture('table', { pad: 0.05 }, () => {
    cyl(0.55, 0.55, 0.05, '#c79a70', 1.9, 0.74, 1.4); cyl(0.06, 0.1, 0.72, '#7a5a48', 1.9, 0.36, 1.4);
    cyl(0.16, 0.1, 0.08, '#e7ddcc', 2.05, 0.8, 1.25); for (const [dx, c] of [[-0.05, '#e2a24a'], [0.05, '#c9563c'], [0, '#9fb45a']]) ball(0.055, c, 2.05 + dx, 0.86, 1.25 + (dx ? 0 : 0.05), false);
    cyl(0.045, 0.04, 0.1, '#d98a72', 2.2, 0.82, 1.6);
  });
  // the news TV (home_kitchen): on the counter right of the sink, screen on
  if (o.tv) k.furniture('tv', { pad: 0.02, block: false }, () => {
    box(0.62, 0.42, 0.12, '#2e2a30', 1.75, 1.16, zB + 0.3); box(0.18, 0.04, 0.16, '#2e2a30', 1.75, 0.94, zB + 0.3); box(0.06, 0.06, 0.06, '#2e2a30', 1.75, 0.97, zB + 0.3, false);
    plane(0.54, 0.34, new THREE.MeshBasicMaterial({ map: tex(128, 80, (g, w, hh) => { const gr = g.createLinearGradient(0, 0, 0, hh); gr.addColorStop(0, '#5f86b8'); gr.addColorStop(1, '#3f5f8c'); g.fillStyle = gr; g.fillRect(0, 0, w, hh);
      g.fillStyle = '#efe8dc'; g.beginPath(); g.arc(64, 40, 14, 0, 7); g.fill(); g.fillRect(46, 52, 36, 28); g.fillStyle = '#c94a5a'; g.fillRect(0, 62, w, 12); g.fillStyle = '#efe8dc'; g.fillRect(6, 65, 60, 6); }) }), 1.75, 1.16, zB + 0.362);
  });
  if (o.tv && night) miko.lamp(k, [1.75, 1.2, zB + 0.7], { colour: '#8fb0e8', i: 0.8, dist: 2.5, decay: 1.6, bulb: false });   // the TV's glow
  if (night && !o.noNote) box(0.28, 0.01, 0.2, '#f3efe4', 2.1, 0.775, 1.55);   // a note on the table
  // same chair ids + spots as kitchen.js, so scenes staged there sit the same here
  for (const [x, z] of [[1.05, 1.5], [2.75, 1.3]]) k.furniture('chair' + x, Object.assign({ pad: 0.03, seat: 0.485 }, o.movChair && x === 1.05 ? { movable: true } : {}), () => { box(0.42, 0.05, 0.42, '#a9795c', x, 0.46, z); box(0.42, 0.5, 0.05, '#a9795c', x, 0.73, z - 0.19); for (const dx of [-0.18, 0.18]) for (const dz of [-0.18, 0.18]) box(0.04, 0.45, 0.04, '#7a5a48', x + dx, 0.22, z + dz); });
  // rug by the counter (flat, does not block)
  k.furniture('rug', { block: false, occlude: false }, () => plane(1.6, 0.8, M('#b88f8c'), -0.3, 0.005, -1.8, 0, -Math.PI / 2));
  k.door({ id: 'doorRight', wall: 'right', a0: -2.6, a1: -1.5, h: 2.1, frame: '#efe4d6', dark: '#3b2e32' });
  // pendant lamp over the table, warm glow
  miko.pendant(k, 1.9, 1.4);

  if (night) {   // the back door (story: the key), on the left wall in front of the window; a warm glow under the wall cupboards
    k.door({ id: 'backDoor', wall: 'left', a0: 1.2, a1: 2.2, h: 2.05, frame: '#efe4d6', dark: '#100e1c' });
    box(0.05, 2.03, 0.98, '#7a8f78', xL + 0.04, 1.025, 1.7); plane(0.55, 0.7, new THREE.MeshBasicMaterial({ color: '#2a2850' }), xL + 0.075, 1.5, 1.7, Math.PI / 2);
    box(0.05, 0.12, 0.08, '#b9bec4', xL + 0.08, 1.0, 2.05, false); box(0.04, 0.07, 0.03, '#d8b04a', xL + 0.1, 1.0, 1.93, false);
    k.mark('backDoor', xL + 0.8, 1.8);
    for (const x of [-1.5, 1.8]) miko.lamp(k, [x, 1.75, zB + 0.35], { colour: '#ffcf98', i: 0.7, dist: 1.8, decay: 1.8, bulb: false });   // under-cupboard glow
  }
  // ---- marks ----
  k.mark('counter', 0.2, zB + 1.1); k.mark('counterLeft', -1.3, zB + 1.1); k.mark('fridge', xL + 1.3, -1.9);
  k.mark('centre', -0.2, -0.2); k.mark('left', -1.5, 0.4); k.mark('right', 0.9, -0.4); k.mark('front', -0.4, 1.8);
  k.mark('tableLeft', 1.05, 1.5); k.mark('tableRight', 2.75, 1.3); k.mark('window', xL + 1.0, -0.4);

  // ONE main light (kit): low warm sun from the left through the window; night = the pendant + cool moonlight
  miko.light(k, night ? { sunPos: [-9, 4.6, 4.2], sunAt: [0.4, 0, -2.0], sunI: 2.4, hemi: 0.28 } : { sunPos: [-9, 4.6, 4.2], sunAt: [0.4, 0, -2.0], sunI: 5.0, hemi: 0.8 });
}

export const post = miko.post;
