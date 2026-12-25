// LOCKED 2026-12-13 (owner: "yes lock them and build sheet 2", review/designs/sheet1_places.jpg in what-if-crush-feels-everything)
// School boys' toilets, daytime (what-if-crush-feels-everything c05: at break Mike plunges his face into a sink of cold
// water, the dive reflex; Kofi watches with the fitness watch). Built with the Miko room kit (place 'school', check floor).
// Seen from the doorway: a row of three sinks with mirrors along the right wall (the one in the middle filled), cubicle
// doors along the back wall, a frosted window high in the left wall, tiles to head height, a hand dryer, a bin.
import * as miko from '../miko.js';

export const camera = { pos: [-0.9, 1.6, 3.4], at: [0.5, 1.0, -2.0], fov: 58 };
export const time = 'day';
export const look = 'soft';
export const softOpts = miko.soft(false);
export const background = '#2a2026';
export const recipe = 'miko';
export const post = miko.post;

export function build(k, o = {}) {
  const { THREE, M, box, cyl, ball, plane, tex } = k;
  const night = !!o.night;
  const xL = -2.6, xR = 2.4, zB = -2.4, zF = 3.6, h = 2.7;
  const win = { wall: 'left', a0: -1.8, a1: -0.4, y0: 1.75, y1: 2.4 };
  miko.shell(k, { place: 'school', night, camera, size: { xL, xR, zB, zF, h }, floor: 'check', floorRep: [9, 10], windows: [win] });
  miko.dressWindow(k, win, { plants: false });
  plane(win.a1 - win.a0, win.y1 - win.y0, new THREE.MeshBasicMaterial({ color: '#eef0ea', transparent: true, opacity: 0.6 }), xL + 0.02, (win.y0 + win.y1) / 2, (win.a0 + win.a1) / 2, Math.PI / 2);
  // pale blue-green school tiles to head height on every wall, a dark rail on top
  const tile = (rep) => tex(256, 256, (g, w, hh) => { g.fillStyle = '#d3e2de'; g.fillRect(0, 0, w, hh); g.strokeStyle = 'rgba(130,150,145,0.55)'; g.lineWidth = 3;
    for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * w / 4, 0); g.lineTo(i * w / 4, hh); g.stroke(); g.beginPath(); g.moveTo(0, i * hh / 4); g.lineTo(w, i * hh / 4); g.stroke(); } }, rep);
  const TH = 1.6, D = zF - zB;
  plane(xR - xL, TH, M('#ffffff', { map: tile([6, 2]) }), (xL + xR) / 2, TH / 2, zB + 0.012);
  plane(D, TH, M('#ffffff', { map: tile([7, 2]) }), xR - 0.012, TH / 2, (zB + zF) / 2, -Math.PI / 2);
  plane(D, TH, M('#ffffff', { map: tile([7, 2]) }), xL + 0.012, TH / 2, (zB + zF) / 2, Math.PI / 2);
  box(xR - xL, 0.05, 0.04, '#7f9690', (xL + xR) / 2, TH, zB + 0.03, false); box(0.04, 0.05, D, '#7f9690', xR - 0.03, TH, (zB + zF) / 2, false); box(0.04, 0.05, D, '#7f9690', xL + 0.03, TH, (zB + zF) / 2, false);

  // cubicles along the back wall: three doors in pastel blue, partitions, a gap under each
  for (let i = 0; i < 3; i++) { const x = -1.9 + i * 0.95;
    k.furniture('cubicle' + i, { pad: 0.03 }, () => {
      box(0.86, 1.8, 0.04, '#8fb0c8', x, 1.05, zB + 1.3); box(0.04, 0.05, 0.12, '#c9ccd2', x + 0.32, 1.0, zB + 1.34, false);
      box(0.04, 1.85, 1.3, '#a9c0d0', x + 0.47, 1.07, zB + 0.65); if (i === 0) box(0.04, 1.85, 1.3, '#a9c0d0', x - 0.47, 1.07, zB + 0.65);
      cyl(0.02, 0.02, 0.15, '#c9ccd2', x + 0.47, 0.075, zB + 1.28, false); }); }

  // three sinks on the right wall, mirrors above; the middle one filled with water (c05)
  for (let i = 0; i < 3; i++) { const z = -1.2 + i * 1.0, full = i === 1, id = full ? 'sink' : 'sink' + i;
    k.furniture(id, { pad: 0.04 }, () => {
      box(0.5, 0.16, 0.62, '#f1ece6', xR - 0.26, 0.82, z); box(0.36, 0.02, 0.46, full ? '#9cc6d6' : '#d8dfe2', xR - 0.28, 0.9, z, false);
      if (full) box(0.34, 0.01, 0.44, new THREE.MeshBasicMaterial({ color: '#cfe6ee', transparent: true, opacity: 0.6 }), xR - 0.28, 0.905, z, false);
      cyl(0.05, 0.04, 0.12, '#dcd6ce', xR - 0.26, 0.68, z); cyl(0.04, 0.04, 0.6, '#dcd6ce', xR - 0.26, 0.35, z);
      cyl(0.016, 0.016, 0.14, '#c9ccd2', xR - 0.07, 0.96, z); box(0.12, 0.02, 0.025, '#c9ccd2', xR - 0.12, 1.03, z, false); });
    box(0.04, 0.6, 0.55, '#8a9690', xR - 0.02, 1.4, z, false);
    plane(0.5, 0.55, M('#ffffff', { map: tex(64, 80, (g, w, hh) => { const gr = g.createLinearGradient(0, 0, w, hh); gr.addColorStop(0, '#dfe8ea'); gr.addColorStop(1, '#a9bac4'); g.fillStyle = gr; g.fillRect(0, 0, w, hh);
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.moveTo(w * 0.15, 0); g.lineTo(w * 0.35, 0); g.lineTo(w * 0.05, hh * 0.5); g.lineTo(0, hh * 0.4); g.fill(); }) }), xR - 0.045, 1.4, z, -Math.PI / 2); }
  // hand dryer + soap, paper towel bin, a poster about washing hands (pictures only)
  box(0.14, 0.32, 0.26, '#e6e2da', xR - 0.08, 1.25, 1.5); box(0.1, 0.03, 0.14, '#3a3d44', xR - 0.12, 1.08, 1.5, false);
  k.furniture('bin', { pad: 0.02 }, () => cyl(0.18, 0.16, 0.55, '#7f8fb0', xR - 0.3, 0.275, 2.1));
  box(0.4, 0.5, 0.02, '#f3efe4', 0.9, 2.0, zB + 0.02, false); for (let j = 0; j < 3; j++) ball(0.06, ['#5f9bd6', '#6fb07a', '#e9b44c'][j], 0.78 + j * 0.12, 2.05, zB + 0.04, false);
  box(0.06, 0.25, 0.1, '#e9e1d6', xR - 0.04, 1.15, -1.7, false);
  // ceiling light: a long panel
  box(1.2, 0.05, 0.3, new THREE.MeshBasicMaterial({ color: '#f6f1e6' }), 0, h - 0.03, 0, false);
  k.door({ id: 'doorLeft', wall: 'left', a0: 1.6, a1: 2.5, h: 2.1, frame: '#e8e2d4', dark: '#3b3a40' });

  // marks: at the filled sink (facing right), beside it (Kofi), the open floor, the door
  k.mark('sink', xR - 0.8, -0.2); k.mark('besideSink', xR - 1.15, 0.75); k.mark('centre', -0.3, 0.6); k.mark('door', xL + 0.7, 2.05); k.mark('front', 0, 2.2);
  miko.light(k);
}
