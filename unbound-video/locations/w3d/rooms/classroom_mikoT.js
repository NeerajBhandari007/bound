// Built with the Miko room kit (../miko.js) since 2026-12-11 (owner: "yes switch them"); hand-built version: _archive/bak/smarter_build_20261210/classroom_mikoT.pre_kit.js
// LOCKED 2026-12-11 (owner: "yes lock it"). Was TEST (owner 2026-12-11 "do the classroom next"): the classroom the Miko way (recipe: references/locked-decisions.md,
// reference kitchen_mikoT.js): sun through real windows with half-down blinds (striped light), muted warm colours,
// haze, more things in the room, angled view. Same furniture ids + marks as classroom.js. Colours cool like Miko's classroom.
// Classroom, daytime. Seen from the back of the room toward the board: the board and the teacher's desk at the
// front, a door in the left wall near the front, windows in the right wall, two columns of student desks with a
// centre aisle. Open floor: the front strip by the board and the aisle (where people stand and talk).
import * as miko from '../miko.js';

export const camera = { pos: [-1.5, 1.75, 4.9], at: [1.0, 1.05, -3.2], fov: 54 };
export const time = 'day';
export const look = 'soft';
export const softOpts = miko.soft(false, 1.4);
export const recipe = 'miko';
export const background = '#2a2026';

export function build(k) {
  const { THREE, M, box, cyl, ball, plane, tex } = k;
  // shell from the Miko room kit: the right wall has two real window holes, so the sun comes in as shafts
  const xL = -4.6, xR = 4.6, zB = -3.6, zF = 5.2, h = 3.1;
  miko.shell(k, { place: 'school', camera, size: { xL, xR, zB, zF, h }, floorRep: [6, 7], seeds: { wall: [[3, 1], 21], side: [[3, 1], 5] },
    windows: [-1.6, 1.3].map(z => ({ wall: 'right', a0: z - 0.9, a1: z + 0.9, y0: 1.0, y1: 2.75 })) });
  const r = k.R.room;
  // wainscot: warm wood panel along the lower walls, with a rail
  box(9.2, 0.95, 0.03, '#93a491', 0, 0.475, r.zB + 0.016); box(9.2, 0.05, 0.06, '#7a8b78', 0, 0.97, r.zB + 0.03, false);
  for (const s of [-1, 1]) { const x = s * 4.6 - s * 0.016; box(0.03, 0.95, 8.8, '#93a491', x, 0.475, 0.8); box(0.06, 0.05, 8.8, '#7a8b78', x - s * 0.015, 0.97, 0.8, false); }

  // ---- the board (no readable text: a faint diagram and chalk lines) ----
  const chalk = tex(1024, 400, (g, w, h) => { g.fillStyle = '#41594c'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,255,255,0.025)'; g.fillRect((i * 173) % w, (i * 61) % h, 160, 40); }
    g.strokeStyle = 'rgba(235,240,230,0.55)'; g.lineWidth = 4; g.lineCap = 'round';
    g.beginPath(); g.moveTo(90, 300); g.lineTo(90, 90); g.moveTo(90, 300); g.lineTo(330, 300); g.stroke();
    g.beginPath(); g.moveTo(100, 280); for (let x = 100; x <= 320; x += 10) g.lineTo(x, 290 - Math.pow((x - 100) / 220, 2) * 180); g.stroke();
    g.beginPath(); g.arc(560, 190, 80, 0, 7); g.stroke(); g.beginPath(); g.moveTo(480, 190); g.lineTo(640, 190); g.moveTo(560, 110); g.lineTo(560, 270); g.stroke();
    g.lineWidth = 3; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(720, 90 + i * 50); g.lineTo(720 + 120 + ((i * 53) % 130), 90 + i * 50); g.stroke(); } });
  plane(3.6, 1.3, M('#ffffff', { map: chalk }), 0, 1.75, r.zB + 0.03);
  const fr = '#7d5e44'; box(3.76, 0.08, 0.06, fr, 0, 2.44, r.zB + 0.04); box(3.76, 0.08, 0.06, fr, 0, 1.06, r.zB + 0.04); box(0.08, 1.46, 0.06, fr, -1.84, 1.75, r.zB + 0.04); box(0.08, 1.46, 0.06, fr, 1.84, 1.75, r.zB + 0.04);
  box(3.7, 0.04, 0.12, '#8a6a4e', 0, 1.06, r.zB + 0.09, false); box(0.12, 0.03, 0.03, '#f1eee6', -0.8, 1.095, r.zB + 0.1, false); box(0.16, 0.05, 0.06, '#c9c2b4', 0.9, 1.1, r.zB + 0.1, false);
  // clock above the board, a cork board with plain papers on the right, a map poster (shapes only) on the left
  const clk = tex(128, 128, (g) => { g.fillStyle = '#f2eee4'; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill(); g.strokeStyle = '#3d3a40'; g.lineWidth = 7; g.stroke();
    g.strokeStyle = '#2a2633'; g.lineWidth = 5; g.beginPath(); g.moveTo(64, 64); g.lineTo(64, 24); g.moveTo(64, 64); g.lineTo(88, 76); g.stroke(); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.fillRect(64 + Math.cos(a) * 48 - 2, 64 + Math.sin(a) * 48 - 2, 4, 4); } });
  plane(0.42, 0.42, new THREE.MeshBasicMaterial({ map: clk, transparent: true }), 0, 2.78, r.zB + 0.02);
  box(1.3, 0.95, 0.03, '#b98d5f', 3.0, 1.75, r.zB + 0.02);
  [[2.62, 1.95, '#f3efe4', 0.32, 0.4], [3.0, 2.02, '#e9dcb8', 0.28, 0.32], [3.36, 1.9, '#f3efe4', 0.3, 0.42], [2.75, 1.5, '#dfe7ea', 0.34, 0.28], [3.25, 1.5, '#f0d9c8', 0.3, 0.3]]
    .forEach(([x, y, c, w, h]) => box(w, h, 0.01, c, x, y, r.zB + 0.04, false));
  const map = tex(512, 320, (g, w, h) => { g.fillStyle = '#c8dbe0'; g.fillRect(0, 0, w, h); g.fillStyle = '#a9c08f';
    [[60, 60, 140, 110], [110, 170, 70, 110], [240, 50, 110, 80], [260, 140, 80, 120], [360, 60, 120, 100], [400, 200, 70, 50]].forEach(([x, y, a, b]) => { g.beginPath(); g.ellipse(x + a / 2, y + b / 2, a / 2, b / 2, 0.3, 0, 7); g.fill(); }); });
  plane(1.25, 0.8, M('#ffffff', { map }), -2.75, 1.95, r.zB + 0.035); box(1.31, 0.86, 0.02, '#6e5844', -2.75, 1.95, r.zB + 0.012, false);

  // ---- right wall: two tall windows with a sunny schoolyard (trees) ----
  const yard = tex(512, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#f1d6bb'); gr.addColorStop(0.6, '#f8eadb'); gr.addColorStop(1, '#f8eadb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#c8b49a'; g.fillRect(0, h * 0.72, w, h); g.fillStyle = '#b9a48c'; [[60, 300, 90], [210, 280, 120], [380, 310, 100]].forEach(([x, y, rr]) => { g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); });
    g.fillStyle = '#c4ae96'; [[130, 330, 70], [300, 320, 80], [470, 340, 60]].forEach(([x, y, rr]) => { g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); }); });
  for (const z of [-1.6, 1.3]) {
    plane(2.8, 2.6, new THREE.MeshBasicMaterial({ map: yard }), r.xR + 0.9, 1.85, z, -Math.PI / 2);
    for (let b = 0; b < 7; b++) box(0.03, 0.03, 1.8, '#efe4d4', r.xR - 0.07, 2.66 - b * 0.12, z, false);   // blinds, half down: striped light
    box(0.05, 0.08, 1.86, '#e3d6c4', r.xR - 0.07, 2.72, z, false);
    for (const dz of [-0.45, 0.4]) { cyl(0.07, 0.055, 0.12, dz < 0 ? '#c9785a' : '#d8c3a0', r.xR - 0.1, 1.03, z + dz); ball(0.1, '#7f9a6e', r.xR - 0.1, 1.17, z + dz); }
    const wf = '#e8e2d4'; box(0.08, 0.06, 1.92, wf, r.xR - 0.04, 2.78, z); box(0.08, 0.06, 1.92, wf, r.xR - 0.04, 0.97, z); box(0.08, 1.84, 0.06, wf, r.xR - 0.04, 1.875, z - 0.93); box(0.08, 1.84, 0.06, wf, r.xR - 0.04, 1.875, z + 0.93); box(0.06, 1.8, 0.04, wf, r.xR - 0.04, 1.875, z);
    box(0.16, 0.04, 2.0, wf, r.xR - 0.08, 0.95, z, false);
  }
  // left wall: the door to the corridor near the front, a coat rail further back
  k.door({ id: 'doorLeft', wall: 'left', a0: -3.4, a1: -2.4,   // upstage (owner 2026-12-07 walk paths): walking in/out stays above the seated students' heads
    h: 2.15, frame: '#8a6a4e', dark: '#20232c' });
  // back door (owner 2026-12-07 walk paths): leaving toward the camera along the left wall, in front of the seated
  // students, instead of vanishing behind their heads on the way to the front door
  k.door({ id: 'doorBack', wall: 'left', a0: 3.0, a1: 4.0, h: 2.15, frame: '#8a6a4e', dark: '#20232c' });
  box(0.05, 0.05, 1.4, '#7f6248', r.xL + 0.08, 1.65, 1.6, false); [1.1, 1.5, 1.9].forEach((z, i) => box(0.06, 0.55, 0.32, ['#6f7f99', '#9a5a4a', '#5f7a62'][i], r.xL + 0.12, 1.35, z));

  // ---- furniture (blocks floor; occludes people standing behind it) ----
  // teacher's desk at the front right, facing the class
  k.furniture('teacherDesk', () => {
    box(1.6, 0.06, 0.75, '#8a6446', 2.3, 0.78, -2.35); box(1.5, 0.66, 0.05, '#7a573c', 2.3, 0.42, -2.0); for (const dx of [-0.74, 0.74]) box(0.06, 0.75, 0.7, '#7a573c', 2.3 + dx, 0.375, -2.35);
    box(0.36, 0.06, 0.26, '#3f6f8f', 1.85, 0.84, -2.4); box(0.32, 0.05, 0.24, '#b55a46', 1.87, 0.895, -2.42); cyl(0.05, 0.05, 0.12, '#e5dccb', 2.75, 0.87, -2.45);
    cyl(0.01, 0.06, 0.16, '#5b4a3a', 2.4, 0.89, -2.5, false); ball(0.13, '#7fa6b8', 2.4, 1.09, -2.5);
  });
  // the teacher's chair behind the desk
  k.furniture('teacherChair', { lowM: 9, seat: 0.505 }, () => { box(0.46, 0.05, 0.46, '#5f6b78', 3.45, 0.48, -2.95); box(0.46, 0.5, 0.05, '#5f6b78', 3.45, 0.75, -3.17); cyl(0.03, 0.03, 0.47, '#4a4f57', 3.45, 0.235, -2.95, false); });
  // student desks (owner 2026-12-07: "a crowd of students, the desks are empty"): 2 columns x 2 rows of two-seat desks.
  // Each chair is its own piece (its back is drawn over a student sitting on it) and has a seat mark: seat_<desk><a|b>.
  // Students sit facing the board, seen from behind (rig back view); a block fills them with "class": true.
  const studentDesk = (id, x, z, bags = []) => {
    k.furniture(id, () => {
      box(1.5, 0.05, 0.6, '#c39a6b', x, 0.72, z); for (const [dx, dz] of [[-0.7, -0.25], [0.7, -0.25], [-0.7, 0.25], [0.7, 0.25]]) box(0.04, 0.7, 0.04, '#6b7078', x + dx, 0.35, z + dz, false);
      box(1.4, 0.12, 0.5, '#8d939a', x, 0.6, z - 0.02, false); // book tray
      box(0.3, 0.04, 0.22, ['#c97a62', '#7f9ab0', '#d8b86a', '#9fb49a'][Math.abs(Math.round(x * 3 + z * 5)) % 4], x - 0.42, 0.765, z - 0.08, false); box(0.24, 0.01, 0.3, '#efe8dc', x + 0.3, 0.75, z - 0.05, false); cyl(0.025, 0.025, 0.16, '#d06a4a', x + 0.05, 0.76, z - 0.15, false).rotation.set(0, 0, Math.PI / 2);
    });
    [['a', -0.38], ['b', 0.38]].forEach(([sfx, dx], i) => {
      const cx = x + dx;
      // owner 2026-12-07 ("they look standing, Miko's look seated"): the SEAT is part of the background plate (never drawn
      // over the student, so the thighs on it and the bent knees show); only the backrest + back legs are an occluder.
      k.furniture(id + '_seat' + sfx, { occlude: false }, () => {
        box(0.42, 0.04, 0.42, '#8a9bb0', cx, 0.44, z + 0.55);
        for (const [ddx, dz] of [[-0.18, 0.37], [0.18, 0.37]]) box(0.03, 0.44, 0.03, '#6b7078', cx + ddx, 0.22, z + dz, false);
      });
      k.furniture(id + '_chair' + sfx, { lowM: 0.5, block: false }, () => {   // backrest in front of the student (seen from behind); the seat stays in the plate under them
        if (bags[i]) box(0.3, 0.36, 0.14, bags[i], cx, 0.62, z + 0.86);
        box(0.42, 0.24, 0.04, '#8a9bb0', cx, 0.64, z + 0.76);   // low back: the seated student's back shows above it
        for (const [ddx, dz] of [[-0.18, 0.73], [0.18, 0.73]]) box(0.03, 0.66, 0.03, '#6b7078', cx + ddx, 0.33, z + dz, false);   // back legs run up into the backrest (it floated)
      });
      k.mark('seat_' + id + sfx, cx, z + 0.55);
    });
  };
  // columns at x +-2.3 (was 2.6): the outer students' heads stay inside the room camera's frame (owner 2026-12-07)
  studentDesk('deskL1', -2.3, -0.4, ['#c5603e']); studentDesk('deskR1', 2.3, -0.4); studentDesk('deskL2', -2.3, 1.3); studentDesk('deskR2', 2.3, 1.3, [null, '#3f6f8f']);
  // a small bookcase against the back wall, left of the board
  k.furniture('bookcase', () => { const z = r.zB + 0.19, c = '#8a6a4e';
    box(1.0, 1.25, 0.03, '#6e5440', -3.6, 0.625, r.zB + 0.03); box(0.04, 1.25, 0.34, c, -4.08, 0.625, z); box(0.04, 1.25, 0.34, c, -3.12, 0.625, z);
    for (const y of [0.03, 0.43, 0.83, 1.23]) box(0.98, 0.035, 0.34, c, -3.6, y, z);
    const cols = ['#9a5a4a', '#5f7a62', '#c9a45c', '#6f7f99', '#d8cfbf', '#7a5a7a', '#b5553e'];
    for (const [y, n0] of [[0.06, 0], [0.46, 3], [0.86, 5]]) for (let i = 0; i < 6; i++) { const hgt = 0.24 + ((i * 7 + n0) % 4) * 0.03; box(0.1, hgt, 0.24, cols[(i + n0) % cols.length], -3.98 + i * 0.125, y + hgt / 2, z + 0.02, false); }
    cyl(0.1, 0.12, 0.18, '#7fa6b8', -3.35, 1.34, z, true); });
  // ceiling lights: two long fluorescent panels
  for (const x of [-1.8, 1.8]) for (const z of [-1.8, 1.0]) { box(0.5, 0.06, 1.3, '#d9d6cf', x, r.h - 0.03, z, true); plane(0.42, 1.2, new THREE.MeshBasicMaterial({ color: '#ddd3c8' }), x, r.h - 0.065, z, 0, Math.PI / 2); }
  // backpacks hanging on two chairs and a bin by the desk: small colour accents that belong in a classroom
  cyl(0.16, 0.13, 0.36, '#5f6b78', 1.25, 0.18, -2.75);
  // a plant in the back right corner
  k.furniture('plant', () => { cyl(0.2, 0.16, 0.4, '#8a6a52', 4.15, 0.2, r.zB + 0.35); for (let i = 0; i < 8; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), M(i % 2 ? '#5f7f55' : '#6d8f5f'));
    l.scale.set(0.55, 1.35, 0.55); l.position.set(4.15 + Math.sin(i * 0.8) * 0.22, 0.65 + (i % 4) * 0.22, r.zB + 0.35 + Math.cos(i * 0.8) * 0.18); l.rotation.z = Math.sin(i) * 0.5; k.add(l); } });

  // lived-in (Miko recipe 4): student pictures on the left wall, coloured cards over the board, bunting, papers + an apple on the teacher's desk
  for (let i = 0; i < 6; i++) { const zz = -0.9 + i * 0.5; box(0.01, 0.34, 0.42, '#f1e9df', r.xL + 0.02, 2.15, zz, false); box(0.012, 0.18, 0.3, ['#d98a72', '#9fb49a', '#e2c06a', '#8fa6c4', '#c98aa6', '#a9c49a'][i], r.xL + 0.025, 2.17, zz, false); }
  for (let i = 0; i < 8; i++) { if (i === 3 || i === 4) continue; box(0.3, 0.22, 0.01, ['#e2c06a', '#d98a72', '#9fb49a', '#8fa6c4'][i % 4], -1.75 + i * 0.5, 2.68, r.zB + 0.02, false); }
  box(9.2, 0.01, 0.01, '#8a7a72', 0, 2.82, -2.4, false); for (let i = 0; i < 16; i++) { const f = box(0.17, 0.17, 0.01, ['#d98a72', '#e2c06a', '#9fb49a', '#8fa6c4'][i % 4], -3.6 + i * 0.48, 2.73, -2.4, false); f.rotation.z = Math.PI / 4; }
  box(0.3, 0.04, 0.22, '#efe8dc', 2.7, 0.83, -2.2, false); box(0.28, 0.03, 0.2, '#e9dcc4', 2.72, 0.865, -2.2, false); ball(0.05, '#c9563c', 1.6, 0.86, -2.2, false);
  // ---- marks (metres): where people stand ----
  k.mark('board', 0, -2.7);          // in front of the board, centre
  k.mark('boardLeft', -1.2, -2.7);
  k.mark('teacherDesk', 2.3, -3.05); // behind the teacher's desk (drawn behind it)
  k.mark('deskFront', 1.1, -1.9);    // in front of the teacher's desk, aisle side
  k.mark('deskLeft', -1.25, -0.2);   // in the aisle by the left desks
  k.mark('deskRight', 1.25, -0.2);   // in the aisle by the right desks
  k.mark('aisle', 0, 0.6);
  k.mark('aisleBack', 0, 2.2);
  k.mark('door', -3.9, -2.9);        // just inside the door
  // the generic left / right / centre spots, placed on open floor (not right behind a desk, which would hide legs)
  k.mark('frontLeft', -2.2, -2.75); k.mark('midLeft', -0.75, -1.4); k.mark('midRight', 0.75, -1.4);   // either side of the centre line (centre is in line with the board/teacher)
  k.mark('left', -2.3, -1.85); k.mark('right', 1.7, -1.4); k.mark('centre', 0, -1.3); k.mark('front', 0, -0.4);

  // ONE main light (kit): low warm sun from the right through the windows + blinds
  miko.light(k, { sunPos: [10, 4.4, 2.0], sunAt: [-1.0, 0, -0.8], sunI: 6.5, hemi: 0.9 });
}

export const post = miko.post;
