// LOCKED 2026-12-13 (owner: "yes lock them and build sheet 2", review/designs/sheet1_places.jpg in what-if-crush-feels-everything)
// Nia's bathroom, morning (what-if-crush-feels-everything c01: she brushes her teeth, a sharp pain in her foot, nothing on
// the floor). Built with the Miko room kit (place 'bathroom': mauve walls, mint and cream check floor, like Miko's kitchen).
// Seen from the doorway end: the bath along the back wall, the sink + mirror on the right wall (she stands side-on to the
// camera, facing right), a frosted window in the left wall, tiles to shoulder height, towels, plants, bottles.
import * as miko from '../miko.js';

export const camera = { pos: [-0.6, 1.6, 3.1], at: [0.5, 1.0, -1.8], fov: 58 };
export const time = 'day';
export const look = 'soft';
export const softOpts = miko.soft(false);
export const background = '#2a2026';
export const recipe = 'miko';
export const post = miko.post;

export function build(k, o = {}) {
  const { THREE, M, box, cyl, ball, plane, tex } = k;
  const night = !!o.night;
  const xL = -2.3, xR = 2.3, zB = -2.1, zF = 3.4, h = 2.5;
  const win = { wall: 'left', a0: -1.5, a1: -0.4, y0: 1.25, y1: 2.15 };
  miko.shell(k, { place: 'bathroom', night, camera, size: { xL, xR, zB, zF, h }, floorRep: [8, 9], windows: [win] });
  miko.dressWindow(k, win, { plants: false });
  // frosted glass over the window: soft light, no view
  plane(win.a1 - win.a0, win.y1 - win.y0, new THREE.MeshBasicMaterial({ color: '#f3ece6', transparent: true, opacity: 0.55 }), xL + 0.02, (win.y0 + win.y1) / 2, (win.a0 + win.a1) / 2, Math.PI / 2);
  // tiles to shoulder height on the back + right walls (pale sage squares, thin grout), a rail on top
  const tile = (rep) => tex(256, 256, (g, w, hh) => { g.fillStyle = '#dfe6dc'; g.fillRect(0, 0, w, hh); g.strokeStyle = 'rgba(150,160,150,0.55)'; g.lineWidth = 3;
    for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * w / 4, 0); g.lineTo(i * w / 4, hh); g.stroke(); g.beginPath(); g.moveTo(0, i * hh / 4); g.lineTo(w, i * hh / 4); g.stroke(); } }, rep);
  const TH = 1.35;
  plane(xR - xL, TH, M('#ffffff', { map: tile([5, 2]) }), 0, TH / 2, zB + 0.012);
  plane(zF - zB - 1.2, TH, M('#ffffff', { map: tile([5, 2]) }), xR - 0.012, TH / 2, (zB + zF - 1.2) / 2, -Math.PI / 2);
  box(xR - xL, 0.04, 0.04, '#c8d2c6', 0, TH, zB + 0.03, false); box(0.04, 0.04, zF - zB - 1.2, '#c8d2c6', xR - 0.03, TH, (zB + zF - 1.2) / 2, false);

  // the bath along the back wall, a shower curtain bunched at its left end, bottles on the edge
  k.furniture('bath', { pad: 0.04 }, () => {
    box(1.75, 0.55, 0.78, '#f1ece6', 1.25, 0.275, zB + 0.41); box(1.55, 0.04, 0.6, '#d9d4ce', 1.25, 0.55, zB + 0.41, false);
    box(1.75, 0.04, 0.08, '#e6e0d8', 1.25, 0.57, zB + 0.78, false);
    cyl(0.04, 0.04, 0.16, '#c97a8a', 2.0, 0.65, zB + 0.12); cyl(0.035, 0.035, 0.2, '#8fa6c4', 1.88, 0.67, zB + 0.12); cyl(0.03, 0.03, 0.12, '#e9d27a', 1.77, 0.63, zB + 0.12); });
  box(0.02, 0.02, 0.8, '#c9ccd2', 0.4, 2.0, zB + 0.41, false);   // curtain rail
  for (let i = 0; i < 5; i++) box(0.06, 1.4, 0.16, i % 2 ? '#a9c4d6' : '#bcd2e0', 0.42 + (i % 2) * 0.03, 1.3, zB + 0.1 + i * 0.13, false);
  // shelf above the bath: a plant, a jar, rolled towels
  box(1.0, 0.04, 0.2, '#efe6da', 1.3, 1.75, zB + 0.1, false); miko.plant(k, 0.95, zB + 0.12, { y: 1.77, size: 0.32 });
  cyl(0.06, 0.06, 0.14, '#efe8dc', 1.35, 1.84, zB + 0.1); for (const x of [1.58, 1.7]) { const t = cyl(0.05, 0.05, 0.2, '#e9c6b4', x, 1.82, zB + 0.11); t.rotation.z = Math.PI / 2; }

  // the sink on the right wall: a white basin on a wood cabinet, the mirror above, a toothbrush cup with two brushes
  const sz = 0.2;
  k.furniture('sink', { pad: 0.04 }, () => {
    box(0.5, 0.78, 0.9, '#b89474', xR - 0.25, 0.39, sz); box(0.02, 0.6, 0.38, '#a8846a', xR - 0.505, 0.4, sz - 0.21, false); box(0.02, 0.6, 0.38, '#a8846a', xR - 0.505, 0.4, sz + 0.21, false);
    box(0.56, 0.08, 0.96, '#f3efea', xR - 0.28, 0.82, sz); box(0.36, 0.03, 0.6, '#d8dfe2', xR - 0.3, 0.865, sz, false);
    cyl(0.018, 0.018, 0.18, '#c9ccd2', xR - 0.08, 0.95, sz); { const sp = box(0.16, 0.025, 0.03, '#c9ccd2', xR - 0.15, 1.03, sz, false); }
    cyl(0.04, 0.035, 0.1, '#9fc2b4', xR - 0.12, 0.92, sz + 0.36); for (const [dz, c] of [[-0.012, '#e07a8a'], [0.014, '#7fa6d6']]) { const b = box(0.012, 0.2, 0.012, c, xR - 0.12, 1.0, sz + 0.36 + dz, false); b.rotation.x = dz * 12; }
    box(0.08, 0.04, 0.12, '#f0e2c0', xR - 0.12, 0.88, sz - 0.38, false); });
  // mirror: pale blue-grey glass, a soft highlight, a wood frame
  box(0.04, 0.8, 0.66, '#9a7a62', xR - 0.02, 1.62, sz, false);
  plane(0.58, 0.72, M('#ffffff', { map: tex(128, 160, (g, w, hh) => { const gr = g.createLinearGradient(0, 0, w, hh); gr.addColorStop(0, '#dde6ea'); gr.addColorStop(0.5, '#b9c7d0'); gr.addColorStop(1, '#a6b6c2'); g.fillStyle = gr; g.fillRect(0, 0, w, hh);
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.moveTo(w * 0.15, 0); g.lineTo(w * 0.35, 0); g.lineTo(w * 0.05, hh * 0.5); g.lineTo(0, hh * 0.4); g.fill(); }) }), xR - 0.045, 1.62, sz, -Math.PI / 2).userData.mirror = true;
  box(0.12, 0.08, 0.12, '#efe8dc', xR - 0.07, 2.1, sz, false); ball(0.05, new THREE.MeshBasicMaterial({ color: '#fff0d0' }), xR - 0.1, 2.05, sz, false);   // light over the mirror

  // towel rail on the left wall by the door, two towels; a bath mat in front of the sink; a small bin; a laundry basket
  box(0.9, 0.04, 0.04, '#c9ccd2', -1.55, 1.15, zB + 0.06, false);
  box(0.38, 0.6, 0.05, '#e9a48a', -1.78, 0.88, zB + 0.08, false); box(0.36, 0.5, 0.05, '#9fc2b4', -1.32, 0.92, zB + 0.08, false);
  k.furniture('mat', { block: false, occlude: false }, () => plane(0.6, 0.9, M('#c9a4b8'), xR - 0.85, 0.006, sz, 0, -Math.PI / 2));
  cyl(0.13, 0.11, 0.3, '#d8c3a0', xR - 0.2, 0.15, sz + 0.75);
  k.furniture('basket', { pad: 0.03 }, () => cyl(0.24, 0.2, 0.52, '#c9b08a', xL + 0.35, 0.26, 0.2));
  miko.plant(k, -0.75, zB + 0.3, { size: 0.55, pot: '#d8c3a0' });
  miko.picture(k, 'back', -1.4, 1.8, { w: 0.4, h: 0.32, sky: '#cfe0e6', hill: '#9fc2b4' });
  k.door({ id: 'doorLeft', wall: 'left', a0: 1.1, a1: 1.95, h: 2.05, frame: '#efe4d6', dark: '#3b2e32' });

  // marks: where she stands at the sink (facing right), the open floor, the door, by the bath
  k.mark('sink', xR - 0.85, sz); k.mark('centre', 0.2, 0.9); k.mark('door', xL + 0.7, 1.5); k.mark('bath', 0.5, zB + 1.1); k.mark('front', 0, 1.9);
  miko.light(k);
}
