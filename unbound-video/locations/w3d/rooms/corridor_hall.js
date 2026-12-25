// LOCKED 2026-12-13: owner approved on crush sheet 3. Change only with a yes.
// The corridor outside the school hall, concert night (what-if-crush-feels-everything c07-c08: "You sit down on the floor
// of the empty corridor, with your back against the wall by the hall doors"; "Then the doors open. Nia comes out ... and
// sits down on the floor, next to you"). Built with the Miko room kit (place 'school', night: ceiling lights on, dark
// windows). Seen across the corridor: the hall's double doors in the far wall with round windows glowing warm, the
// winter-concert poster beside them (the one Nia painted), a notice board, lockers further along, a bench, a radiator.
// The door leaves are movable (their 3D sprites bang open: hallDoors hinge left, hallDoors2 hinge right).
import * as miko from '../miko.js';

export const camera = { pos: [0.6, 1.3, 4.2], at: [-0.2, 0.75, -1.6], fov: 54 };
export const time = 'night';
export const look = 'soft';
export const softOpts = miko.soft(true);
export const background = '#1c1824';
export const recipe = 'miko';
export const post = miko.post;

export function build(k, o = {}) {
  const { THREE, M, box, cyl, ball, plane, tex } = k;
  const night = o.night !== false;
  const xL = -4.6, xR = 4.6, zB = -1.8, zF = 4.6, h = 2.8;
  const wins = [{ wall: 'left', a0: 0.4, a1: 2.0, y0: 1.2, y1: 2.3 }];
  miko.shell(k, { place: 'school', night, camera, size: { xL, xR, zB, zF, h }, floor: 'check', floorRep: [8, 6], windows: wins });
  miko.dressWindow(k, wins[0], { plants: false });
  box(xR - xL, 0.9, 0.03, '#a7b2a0', 0, 0.45, zB + 0.016); box(xR - xL, 0.05, 0.06, '#8a9786', 0, 0.92, zB + 0.03, false);

  // the hall doorway: warm light beyond (seen when the leaves swing open), a frame, a sign plate with a music note
  const DX = -1.4, DW = 1.8, DH = 2.15;
  plane(DW, DH, new THREE.MeshBasicMaterial({ color: '#f2c98a' }), DX, DH / 2, zB - 0.02);
  box(DW + 0.16, 0.1, 0.1, '#7d5e44', DX, DH + 0.05, zB + 0.04, false); for (const s of [-1, 1]) box(0.08, DH, 0.1, '#7d5e44', DX + s * (DW / 2 + 0.04), DH / 2, zB + 0.04, false);
  const plate = tex(96, 48, (g, w, hh) => { g.fillStyle = '#2f3466'; g.fillRect(0, 0, w, hh); g.fillStyle = '#f3d27a'; g.beginPath(); g.ellipse(40, 32, 9, 7, -0.4, 0, 7); g.fill(); g.fillRect(46, 8, 3, 24); g.fillRect(46, 8, 14, 4); });
  plane(0.4, 0.2, new THREE.MeshBasicMaterial({ map: plate }), DX, DH + 0.28, zB + 0.03);
  const leaf = (id, x0, hinge) => k.furniture(id, { pad: 0, block: false, occlude: false, movable: true }, () => {
    const cx = x0 + DW / 4; box(DW / 2 - 0.02, DH - 0.04, 0.05, '#5f7f9f', cx, DH / 2, zB + 0.03);
    const win = new THREE.Mesh(new THREE.CircleGeometry(0.16, 24), new THREE.MeshBasicMaterial({ color: '#f6d9a0' })); win.position.set(cx, 1.5, zB + 0.06); k.add(win);
    box(0.05, 0.3, 0.05, '#c9ccd2', hinge === 'left' ? x0 + DW / 2 - 0.1 : x0 + 0.1, 1.0, zB + 0.08, false); });
  leaf('hallDoors', DX - DW / 2, 'left'); leaf('hallDoors2', DX, 'right');
  // the doorway people walk through (crush c08 2026-12-14: Nia comes out of the hall): a door entry only; the leaves above are
  // the movable pieces (sprite anim 'bang' swings them open)
  k.R.doors.push({ id: 'hallDoorway', wall: 'back', a0: DX - DW / 2, a1: DX + DW / 2, h: DH });

  // the concert poster Nia painted (same picture as in the art room, finished), a notice board
  const poster = tex(160, 200, (g, w, hh) => { g.fillStyle = '#2f3466'; g.fillRect(0, 0, w, hh);
    g.fillStyle = 'rgba(255,230,160,0.5)'; g.beginPath(); g.moveTo(w * 0.5, 0); g.lineTo(w * 0.15, hh * 0.85); g.lineTo(w * 0.85, hh * 0.85); g.fill();
    g.fillStyle = '#f3d27a'; for (const [x, y] of [[30, 50], [120, 40], [40, 120], [125, 110]]) { g.beginPath(); g.ellipse(x, y, 9, 7, -0.4, 0, 7); g.fill(); g.fillRect(x + 6, y - 32, 3, 32); }
    g.fillStyle = '#e98aa8'; g.beginPath(); g.arc(w * 0.5, hh * 0.62, 16, 0, 7); g.fill(); g.fillRect(w * 0.5 - 14, hh * 0.66, 28, 40);
    g.fillStyle = '#f6eeda'; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc((i * 47) % w, (i * 31) % (hh * 0.5), 2, 0, 7); g.fill(); } });
  plane(0.6, 0.75, M('#ffffff', { map: poster }), 0.35, 1.55, zB + 0.03); box(0.64, 0.79, 0.02, '#e8e2d4', 0.35, 1.55, zB + 0.012, false);
  box(1.3, 0.8, 0.03, '#b98d5f', 2.0, 1.7, zB + 0.02, false);
  [[1.65, 1.85, '#f3efe4', 0.3, 0.36], [2.05, 1.9, '#e9dcb8', 0.26, 0.3], [2.4, 1.75, '#dfe7ea', 0.28, 0.36], [1.85, 1.45, '#f0d9c8', 0.32, 0.24]].forEach(([x, y, c, w, hh]) => box(w, hh, 0.01, c, x, y, zB + 0.04, false));
  // lockers along the far right, a bench on the left, a radiator under the board
  k.furniture('lockers', { pad: 0.04 }, () => { for (let i = 0; i < 4; i++) { box(0.42, 1.8, 0.4, ['#4f7a8f', '#5a8799'][i % 2], 3.0 + i * 0.43, 0.9, zB + 0.21); box(0.26, 0.22, 0.02, '#3c5e6e', 3.0 + i * 0.43, 1.55, zB + 0.42, false); } });
  k.furniture('bench', { pad: 0.04, seat: 0.45 }, () => { box(1.6, 0.06, 0.4, '#8a6a4e', -3.6, 0.45, zB + 0.35); for (const dx of [-0.7, 0.7]) box(0.06, 0.44, 0.36, '#5a5e66', -3.6 + dx, 0.22, zB + 0.35, false); });
  box(1.2, 0.5, 0.08, '#d8d4cc', 2.0, 0.45, zB + 0.06, false); for (let i = 0; i < 10; i++) box(0.04, 0.46, 0.1, '#c9c5bd', 1.45 + i * 0.12, 0.45, zB + 0.08, false);
  // ceiling lights
  for (const x of [-2.4, 0.4, 3.0]) box(0.9, 0.05, 0.3, new THREE.MeshBasicMaterial({ color: '#f6f1e6' }), x, h - 0.03, 0.6, false);

  // marks: the floor spot against the wall right of the doors (Mike sits here), the one next to it (Nia), in front of the doors
  k.mark('wallSit', 0.0, zB + 0.35); k.mark('wallSit2', 0.75, zB + 0.35); k.mark('doors', DX, zB + 0.6); k.mark('doorsOut', DX, 0.6);
  k.mark('centre', 0.2, 1.0); k.mark('left', -2.6, 1.0); k.mark('right', 2.4, 1.0); k.mark('front', 0.2, 2.2);
  miko.light(k);
  // night: the corridor's own ceiling lights are the light (the middle one is the main light: shadow + haze), warm hall glow at the doors
  for (const x of [-2.4, 0.4, 3.0]) miko.lamp(k, [x, h - 0.25, 0.6], { i: x === 0.4 ? 5 : 3.5, dist: 5.5, decay: 1.5, bulb: false, colour: '#fff0d8', shadow: x === 0.4, main: x === 0.4 });
  miko.lamp(k, [DX, 1.6, zB + 0.5], { i: 1.6, dist: 2.2, decay: 1.8, bulb: false, colour: '#ffc98e' });
}
