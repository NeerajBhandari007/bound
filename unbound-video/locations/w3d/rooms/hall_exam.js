// what-if-smarter (2026-12-10) c09: the school hall laid out for the teachers' exam. Seen from the back: the stage
// at the back (floor level, curtains closed) with a BIG SCREEN over it (the questions: bigScreen), a podium front
// left of the stage (Mrs Webb: podium), a clock high on the right wall (clock). Rows of single exam desks with a
// chair each, a centre aisle: the front row is the teachers' (Dad's desk = examDesk, front row left of the aisle),
// the rows behind are the students watching. Seat marks seat_<desk id>. Daylight from high windows.
import { lights } from '../kit.js';

export const camera = { pos: [0, 2.35, 7.6], at: [0, 1.0, -4.0], fov: 50 };
export const time = 'day';

export function build(k) {
  const { THREE, M, box, cyl, ball, plane, paint, planks, tex } = k;
  k.room({ xL: -6.2, xR: 6.2, zB: -5.0, zF: 8.0, h: 4.6, wall: '#ffffff', wallMap: paint('#e8dcc2', '#c4b190', [3, 1], 31),
    side: '#ffffff', sideMap: paint('#d4c5a8', '#b3a07e', [3, 1], 7), floor: '#ffffff',
    floorMap: planks(['#c7955f', '#bd8c58', '#cc9c66', '#b88755'], [8, 10]), ceiling: '#a39b8e' });
  const r = k.R.room;
  for (const s of [-1, 1]) { const x = s * 6.2 - s * 0.016; box(0.03, 1.1, 12.6, '#7d5f44', x, 0.55, 1.5); box(0.06, 0.05, 12.6, '#5f4733', x - s * 0.015, 1.12, 1.5, false); }
  // ---- the stage: closed curtains, a dark stage floor at the back, a gold trim ----
  const red = M('#9e2f2f'), redD = M('#7a2222');
  plane(12.0, 2.6, M('#5e1a1a'), 0, 1.3, r.zB + 0.06);
  for (let i = 0; i < 28; i++) cyl(0.17, 0.17, 2.5, i % 2 ? redD : red, -5.8 + i * 0.43, 1.25, r.zB + 0.25, false, 10);
  box(12.4, 0.12, 0.12, '#c9a050', 0, 2.56, r.zB + 0.32, false);
  plane(11.6, 1.8, M('#ffffff', { map: planks(['#4a3a30', '#433429', '#4f3e33', '#3f3127'], [5, 2]) }), 0, 0.004, r.zB + 0.95, 0, -Math.PI / 2);
  box(11.6, 0.06, 0.12, '#2a211c', 0, 0.03, r.zB + 1.85, false);
  // ---- THE BIG SCREEN over the stage: question 1 (a number + lines of a question, no readable words) ----
  k.furniture('bigScreen', { occlude: false, block: false }, () => {
    box(4.4, 2.3, 0.1, '#1d1a24', 0, 3.55, r.zB + 0.12);
    const q = tex(512, 256, (g, w, h) => { g.fillStyle = '#f4f6fa'; g.fillRect(0, 0, w, h); g.fillStyle = '#2f5f9a'; g.fillRect(0, 0, w, 40);
      g.fillStyle = '#1d1a24'; g.font = 'bold 64px Arial'; g.fillText('1', 30, 120);
      g.fillStyle = '#5a6070'; for (const [y, l] of [[86, 380], [118, 410], [150, 300], [196, 220]]) g.fillRect(100, y, l, 12);
      g.strokeStyle = '#2f5f9a'; g.lineWidth = 5; for (const [x, y] of [[100, 222], [300, 222]]) { g.strokeRect(x, y, 22, 22); } });
    plane(4.2, 2.1, new THREE.MeshBasicMaterial({ map: q }), 0, 3.55, r.zB + 0.18);
  });
  // ---- the podium, front left of the stage ----
  k.furniture('podium', { pad: 0.05 }, () => { box(0.8, 1.15, 0.55, '#7a573c', -3.4, 0.575, r.zB + 2.0); box(0.9, 0.06, 0.65, '#8a6446', -3.4, 1.18, r.zB + 1.98);
    box(0.5, 0.3, 0.02, '#c9a050', -3.4, 0.75, r.zB + 2.28, false); cyl(0.01, 0.01, 0.35, '#2a2c32', -3.25, 1.35, r.zB + 1.85, false); ball(0.035, '#2a2c32', -3.25, 1.54, r.zB + 1.85, false); });
  // ---- the clock, high on the right wall ----
  k.furniture('clock', { occlude: false, block: false }, () => {
    const c = cyl(0.36, 0.36, 0.08, '#2a2c32', r.xR - 0.05, 3.1, -1.4, true, 32); c.rotation.z = Math.PI / 2;
    const f = cyl(0.31, 0.31, 0.02, '#f6f3ea', r.xR - 0.1, 3.1, -1.4, false, 32); f.rotation.z = Math.PI / 2;
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; box(0.01, 0.05, 0.02, '#1d1a24', r.xR - 0.115, 3.1 + Math.cos(a) * 0.26, -1.4 + Math.sin(a) * 0.26, false); }
    box(0.01, 0.2, 0.025, '#1d1a24', r.xR - 0.12, 3.18, -1.4, false); box(0.01, 0.025, 0.15, '#1d1a24', r.xR - 0.12, 3.1, -1.46, false);
  });
  // high windows on both side walls
  const sky = tex(256, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#6fa8d6'); gr.addColorStop(1, '#bcd9e6'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  for (const s of [-1, 1]) for (const z of [0.6, 3.2, 5.8]) { const x = s * 6.2 - s * 0.012; box(0.02, 1.2, 1.8, '#e9e3d6', x, 3.2, z, false); plane(1.65, 1.05, new THREE.MeshBasicMaterial({ map: sky }), x - s * 0.02, 3.2, z, -s * Math.PI / 2); }
  // ---- the exam desks: 6 columns (centre aisle), 5 rows; front row = the teachers ----
  const COLS = [-4.5, -3.0, -1.5, 1.5, 3.0, 4.5], ROWS = [-1.6, -0.2, 1.2, 2.6, 4.0];
  const desk = (id, x, z) => {
    k.furniture(id, { pad: 0.04 }, () => { box(0.8, 0.04, 0.55, '#c39a6b', x, 0.72, z); for (const [dx, dz] of [[-0.36, -0.24], [0.36, -0.24], [-0.36, 0.24], [0.36, 0.24]]) box(0.035, 0.7, 0.035, '#6b7078', x + dx, 0.35, z + dz, false);
      box(0.24, 0.006, 0.32, '#fffdf6', x - 0.05, 0.743, z + 0.02, false); });                                   // the exam paper
    k.furniture(id + '_seat', { occlude: false, seat: 0.46 }, () => { box(0.42, 0.04, 0.42, '#6f8aa3', x, 0.44, z + 0.5); for (const [dx, dz] of [[-0.18, 0.32], [0.18, 0.32]]) box(0.03, 0.44, 0.03, '#6b7078', x + dx, 0.22, z + dz, false); });
    k.furniture(id + '_chair', { lowM: 0.5, block: false }, () => { box(0.42, 0.24, 0.04, '#6f8aa3', x, 0.64, z + 0.71); for (const dx of [-0.18, 0.18]) box(0.03, 0.66, 0.03, '#6b7078', x + dx, 0.33, z + 0.68, false); });
    k.mark('seat_' + id, x, z + 0.5);
  };
  ROWS.forEach((z, ri) => COLS.forEach((x, ci) => desk(ri === 0 && ci === 2 ? 'examDesk' : `desk_r${ri + 1}c${ci + 1}`, x, z)));
  // doors in both side walls, near the back
  k.door({ id: 'doorLeft', wall: 'left', a0: 5.6, a1: 7.0, h: 2.3, frame: '#8a6a4e', dark: '#20232c' });
  k.door({ id: 'doorRight', wall: 'right', a0: 5.6, a1: 7.0, h: 2.3, frame: '#8a6a4e', dark: '#20232c' });
  // ceiling lights
  for (const x of [-3, 0, 3]) for (const z of [-2, 2, 6]) plane(0.5, 1.2, new THREE.MeshBasicMaterial({ color: '#fbf8ef' }), x, r.h - 0.02, z, 0, Math.PI / 2);

  // ---- marks ----
  k.mark('podium', -3.4, r.zB + 2.75); k.mark('stage', 0, r.zB + 1.0); k.mark('stageLeft', -2.2, r.zB + 1.0); k.mark('stageRight', 2.2, r.zB + 1.0);
  k.mark('aisleFront', 0, -1.2); k.mark('aisle', 0, 1.0); k.mark('aisleBack', 0, 3.6); k.mark('back', 0, 5.6); k.mark('examDesk', -1.5, -1.1);
  k.mark('front', 0, -2.6); k.mark('doorLeft', r.xL + 0.9, 6.3); k.mark('doorRight', r.xR - 0.9, 6.3); k.mark('centre', 0, 0.4);
  lights(k.S, { sunPos: [-7, 8, 2], sunAt: [2, 0, 0], sunI: 1.0, hemi: 0.55, sky: '#eef0f2', ground: '#6a5a46' });
}

export function post(o2, W, H) {
  o2.globalCompositeOperation = 'multiply';
  const g = o2.createRadialGradient(W * 0.5, H * 0.5, W * 0.3, W * 0.5, H * 0.5, W * 0.8); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(150,140,150,1)');
  o2.fillStyle = g; o2.fillRect(0, 0, W, H); o2.globalCompositeOperation = 'source-over';
}
