// what-if-weakest (owner 2026-12-12) c06-c08: the school field on Strength Day. "Six hundred kids on the field. And a woman
// from the Hero Office called Ms Rook, watching from a tent." Grip meter, the rope, the climbing frame with a mat under
// it; "The sprint track runs along the bottom of the field, next to Hill Road. At the top of the road, the primary
// school's old coach is parked". Day. Grass; the white Hero Office tent front left; a grip-meter table; a rope frame; the
// climbing frame right with a blue mat; the sprint track along the green fence at the back with a start line; beyond the
// fence Hill Road rising to the right between terraced houses, the coach parked at the top (movable: it rolls down).
// Lively: bunting, flags, benches, a water cooler, cones, kit bags, the school building far left, trees.
import { lights } from '../kit.js';
import { terrace } from '../miko.js';
import { bags, turn } from './_weakest_util.js';
import { coach } from './_weakest_coach.js';
export const camera = { pos: [0.0, 1.7, 9.5], at: [1.0, 1.4, -10.0], fov: 56 };
export const time = 'day';
export const SLOPE = 0.16;   // Hill Road rises 16 cm per metre to the right (the steepest road in town)
export function build(k) {
  const { THREE, M, box, cyl, ball, plane, tex } = k;
  const grass = tex(256, 256, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#7fa565' : '#86ac6b'; g.fillRect(0, i * 32, w, 32); } let s = 3; for (let i = 0; i < 900; i++) { s = (s * 16807) % 2147483647; g.fillStyle = 'rgba(40,70,30,0.12)'; g.fillRect(s % w, (s >> 9) % h, 2, 3); } }, [12, 6]);
  k.room({ xL: -40, xR: 40, zB: -26, zF: 14, h: 18, wall: '#cfd8e6', side: '#cfd8e6', floor: '#ffffff', floorMap: grass, ceiling: '#cfd8e6' });
  // ---- the sprint track along the back of the field, start line on the left, lane numbers ----
  const TZ0 = -10.5, TZ1 = -7.0; plane(80, TZ1 - TZ0, M('#c8705a'), 0, 0.006, (TZ0 + TZ1) / 2, 0, -Math.PI / 2);
  for (let i = 0; i <= 4; i++) plane(80, 0.06, new THREE.MeshBasicMaterial({ color: '#f4efe6' }), 0, 0.01, TZ0 + i * (TZ1 - TZ0) / 4, 0, -Math.PI / 2);
  plane(0.1, TZ1 - TZ0, new THREE.MeshBasicMaterial({ color: '#f4efe6' }), -6.0, 0.011, (TZ0 + TZ1) / 2, 0, -Math.PI / 2);
  // ---- the fence: green weld-mesh panels on posts ----
  const FZ = -11.2, mesh = tex(128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#2f5a3a'; g.lineWidth = 3; for (let x = 0; x <= w; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y <= h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } }, [40, 1]);
  plane(80, 2.0, new THREE.MeshBasicMaterial({ map: mesh, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide }), 0, 1.0, FZ);
  for (let x = -40; x <= 40; x += 2.5) box(0.08, 2.1, 0.08, '#2f5a3a', x, 1.05, FZ, false);
  k.furniture('fence', { pad: 0.1, occlude: false }, () => box(80, 0.05, 0.05, '#2f5a3a', 0, 2.05, FZ, false));
  // ---- Hill Road beyond the fence, rising to the right, a pavement, terraced houses stepping up on the far side ----
  const RZ = -14.5, rise = (x) => Math.max(0, (x + 8) * SLOPE);
  const road = tex(256, 64, (g, w, h) => { g.fillStyle = '#55545a'; g.fillRect(0, 0, w, h); g.fillStyle = '#efe6c8'; for (let x = 0; x < w; x += 32) g.fillRect(x, h / 2 - 2, 16, 4); }, [8, 1]);
  { const Lr = 48 * Math.hypot(1, SLOPE), p = plane(Lr, 5.5, M('#ffffff', { map: road }), 16 + 0, rise(16) / 1, RZ, 0, -Math.PI / 2); p.rotation.set(-Math.PI / 2, 0, Math.atan(SLOPE), 'ZYX'); p.position.set(16, rise(16), RZ); }
  plane(40, 5.5, M('#55545a'), -28, 0.004, RZ, 0, -Math.PI / 2);   // the flat bottom of the road (the main road beyond, left)
  terrace(k, { x0: -25.6, z: RZ - 3.4, n: 16, face: 1, seed: 4, id: 'hillHouse', ground: (x) => rise(x) });   // the shared Miko terrace, stepping up the hill
  // the hill itself: a grass bank under the road and the houses (a wedge, flat at the left, rising to the right), so
  // nothing stands in the air; a low brick retaining wall along the road's front edge
  k.furniture('hillBank', { occlude: false }, () => { const sh = new THREE.Shape(); sh.moveTo(-8, 0); sh.lineTo(44, 0); sh.lineTo(44, rise(44)); sh.lineTo(-8, 0);
    const z0 = RZ - 8.0, z1 = RZ + 2.75, bank = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: z1 - z0, bevelEnabled: false }), M('#7f9a62'));
    bank.position.set(0, -0.02, z0); bank.receiveShadow = true; k.add(bank);
    const wsh = new THREE.Shape(); wsh.moveTo(-8, 0); wsh.lineTo(44, 0); wsh.lineTo(44, rise(44) + 0.35); wsh.lineTo(-8, 0.35); wsh.lineTo(-8, 0);
    const wall = new THREE.Mesh(new THREE.ExtrudeGeometry(wsh, { depth: 0.25, bevelEnabled: false }), M('#a4594a')); wall.position.set(0, -0.02, z1); k.add(wall); });
  // the coach parked at the top of the road (movable: it rolls down Hill Road)
  k.furniture('coach', { movable: true, pad: 0.1 }, () => { const CX = 26, ms = coach(k, CX, RZ - 0.8); turn(k, ms, [CX, 0, RZ - 0.8], [0, Math.PI, Math.atan(SLOPE) * -1], [0, rise(CX), 0]); });
  // the primary school at the top (low brick building, a fence, a sign board)
  box(14, 3.6, 6, '#b5553e', 40, rise(40) + 1.8 - 0.8, RZ - 6, false); box(14.4, 0.3, 6.4, '#4c4250', 40, rise(40) + 3.5 - 0.8, RZ - 6, false);
  // the school building far left of the field, trees along the side
  k.furniture('schoolBlock', { occlude: false }, () => box(18, 7, 8, '#c9b6a0', -30, 3.5, -2, false)); for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) plane(2.2, 1.4, new THREE.MeshBasicMaterial({ color: '#cfd4e2' }), -36 + i * 3.4, 2 + j * 3, 2.01);
  for (const [x, z] of [[-20, -16], [-14, -17], [34, 6], [30, -2], [-24, 8]]) k.furniture('tree' + x, { occlude: false }, () => { cyl(0.2, 0.28, 3.4, '#4a3526', x, 1.7, z, false); ball(2.0, '#5f8a52', x, 4.6, z, false); ball(1.4, '#6d985c', x + 0.8, 5.4, z + 0.4, false); });
  // ---- THE TENT: white gazebo, front left, open at the front, the Hero Office banner ----
  const TX = -5.6, TZc = -1.0;
  k.furniture('tent', { pad: 0.1 }, () => {
    for (const dx of [-1.5, 1.5]) for (const dz of [-1.5, 1.5]) cyl(0.04, 0.04, 2.3, '#c9ccd1', TX + dx, 1.15, TZc + dz);
    const roofM = M('#f4f1ea'); const rf = new THREE.Mesh(new THREE.ConeGeometry(2.3, 1.0, 4), roofM); rf.position.set(TX, 2.8, TZc); rf.rotation.y = Math.PI / 4; k.add(rf);
    box(3.1, 0.35, 0.02, '#f4f1ea', TX, 2.15, TZc + 1.52, false); box(0.02, 2.0, 3.1, '#efebe2', TX - 1.52, 1.25, TZc); box(0.02, 2.0, 3.1, '#efebe2', TX + 1.52, 1.25, TZc, false);
    box(3.1, 2.0, 0.02, '#efebe2', TX, 1.25, TZc - 1.52, false);
    const ban = tex(512, 64, (g, w, h) => { g.fillStyle = '#2f4f8f'; g.fillRect(0, 0, w, h); g.fillStyle = '#f4c542'; g.font = 'bold 38px sans-serif'; g.textAlign = 'center'; g.fillText('★  HERO OFFICE  ★', w / 2, 46); });
    plane(3.0, 0.34, new THREE.MeshBasicMaterial({ map: ban }), TX, 2.15, TZc + 1.54);
    box(1.6, 0.05, 0.7, '#f3efe6', TX, 0.74, TZc + 0.2); for (const dx of [-0.75, 0.75]) box(0.04, 0.72, 0.6, '#c9ccd1', TX + dx, 0.36, TZc + 0.2, false);
    box(0.4, 0.02, 0.3, '#2a2c33', TX - 0.3, 0.78, TZc + 0.2, false); box(0.3, 0.2, 0.02, '#2a2c33', TX + 0.3, 0.86, TZc + 0.05, false); cyl(0.04, 0.04, 0.22, '#7fb6de', TX + 0.6, 0.88, TZc + 0.3, false);
    box(0.45, 0.04, 0.45, '#2f4f8f', TX - 0.5, 0.45, TZc - 0.5); box(0.45, 0.45, 0.04, '#2f4f8f', TX - 0.5, 0.68, TZc - 0.72, false);
  });
  // ---- grip-meter table, rope frame, climbing frame + mat ----
  k.furniture('gripTable', { pad: 0.05 }, () => { box(1.4, 0.05, 0.6, '#f3efe6', -1.6, 0.74, -3.2); for (const dx of [-0.65, 0.65]) box(0.04, 0.72, 0.5, '#8f97a0', -1.6 + dx, 0.36, -3.2, false);
    cyl(0.08, 0.08, 0.04, '#c9ccd1', -1.8, 0.8, -3.2); box(0.05, 0.18, 0.05, '#3f6fa0', -1.8, 0.9, -3.2); box(0.3, 0.02, 0.22, '#f3efe6', -1.2, 0.77, -3.1, false); });
  k.furniture('ropeFrame', { pad: 0.05, occlude: false }, () => { for (const s of [-1, 1]) { const a = box(0.12, 5.2, 0.12, '#8a6a4e', 1.6 + s * 0.9, 2.5, -4.8); a.rotation.z = s * 0.18; }
    box(2.4, 0.14, 0.14, '#8a6a4e', 1.6, 5.0, -4.8); cyl(0.035, 0.035, 4.6, '#c9a46a', 1.6, 2.7, -4.8); ball(0.07, '#c9a46a', 1.6, 0.42, -4.8, false); plane(1.6, 1.2, M('#3f6fa0'), 1.6, 0.02, -4.6, 0, -Math.PI / 2); });
  const CFX = 6.4, CFZ = -3.6;
  k.furniture('climbingFrame', { pad: 0.05, occlude: false }, () => { for (const dx of [-1.2, 1.2]) for (const dz of [-0.8, 0.8]) box(0.1, 3.8, 0.1, '#c0453f', CFX + dx, 1.9, CFZ + dz);
    for (let i = 1; i < 7; i++) for (const dz of [-0.8, 0.8]) { const b = cyl(0.03, 0.03, 2.4, '#e0b040', CFX, i * 0.55, CFZ + dz, false); b.rotation.z = Math.PI / 2; }
    for (const dx of [-1.2, 0, 1.2]) { const t = cyl(0.03, 0.03, 1.6, '#e0b040', CFX + dx, 3.8, CFZ, false); t.rotation.x = Math.PI / 2; }
    for (const dz of [-0.8, 0.8]) { const t = cyl(0.03, 0.03, 2.4, '#e0b040', CFX, 3.8, CFZ + dz, false); t.rotation.z = Math.PI / 2; } });
  k.furniture('mat', { pad: 0.02, block: false, occlude: false }, () => { box(2.6, 0.22, 2.0, '#3f6fa0', CFX, 0.11, CFZ + 0.1); box(2.6, 0.02, 2.0, '#4f7fb0', CFX, 0.225, CFZ + 0.1, false); });
  // ---- lived-in: bunting between poles, flags, benches with bags, a water cooler, cones ----
  for (const [x0, x1, z] of [[-9, 9, -6.0]]) { for (const x of [x0, x1]) cyl(0.04, 0.04, 3.2, '#c9ccd1', x, 1.6, z, false);
    for (let i = 0; i < 30; i++) { const x = x0 + (i + 0.5) * (x1 - x0) / 30, f = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.3, 3), M(['#c9563c', '#3f6fa0', '#e0b040', '#5a9a6a'][i % 4])); f.rotation.x = Math.PI; f.position.set(x, 3.0 - Math.sin(i / 29 * Math.PI) * 0.5, z); k.add(f, false); }
    const cy = (x) => 3.15 - Math.sin(Math.max(0, Math.min(1, (x - x0 - 0.3) / (x1 - x0 - 0.6))) * Math.PI) * 0.5, N = 40;   // the cord the flags hang from
    for (let j = 0; j < N; j++) { const xa = x0 + j * (x1 - x0) / N, xb = x0 + (j + 1) * (x1 - x0) / N, ya = cy(xa), yb = cy(xb), c = cyl(0.012, 0.012, Math.hypot(xb - xa, yb - ya) + 0.02, '#e8e2d4', (xa + xb) / 2, (ya + yb) / 2, z, false); c.rotation.z = Math.atan2(yb - ya, xb - xa) - Math.PI / 2; } }
  for (const [x, c] of [[-9.5, '#2f4f8f'], [9.5, '#c0453f']]) { cyl(0.03, 0.03, 3.6, '#c9ccd1', x, 1.8, -5.0, false); box(0.02, 0.6, 0.9, c, x, 3.2, -4.55, false); }
  k.furniture('bench1', { pad: 0.05, seat: 0.45 }, () => { box(2.4, 0.06, 0.4, '#8a6a4e', 9.2, 0.45, 1.2); for (const dx of [-1.0, 1.0]) box(0.06, 0.44, 0.36, '#5a5e66', 9.2 + dx, 0.22, 1.2, false); });
  bags(k, 8.2, 1.9, 5, 0.45, 0, 2); bags(k, -10.0, -4.4, 4, 0.5, 0, 5);
  k.furniture('cooler', { pad: 0.03 }, () => { box(0.4, 0.9, 0.4, '#e8e2d4', -3.4, 0.45, -1.6); cyl(0.15, 0.15, 0.45, '#7fb6de', -3.4, 1.12, -1.6); });
  for (let i = 0; i < 6; i++) { cyl(0.03, 0.15, 0.3, '#e86a2a', -4 + i * 1.8, 0.15, -6.6, false); }
  // the near field (in view): a PE ball trolley, a stack of hurdles, cones, a kit bag pile, a second bench
  k.furniture('ballTrolley', { pad: 0.05 }, () => { const X = 9.6, Z = 1.6; /* off the mat's line of sight (final check 2026-12-13: kids landed on the balls) */ box(1.0, 0.06, 0.6, '#5a5e66', X, 0.35, Z); for (const dx of [-0.48, 0.48]) for (const dz of [-0.28, 0.28]) box(0.04, 0.8, 0.04, '#5a5e66', X + dx, 0.6, Z + dz, false);
    for (let i = 0; i < 9; i++) ball(0.13, ['#e86a2a', '#f4efe6', '#3f6fa0', '#e0b040'][i % 4], X - 0.33 + (i % 3) * 0.33, 0.5 + Math.floor(i / 3) * 0.2, Z - 0.15 + ((i * 5) % 3) * 0.15, false);
    for (const dx of [-0.4, 0.4]) cyl(0.06, 0.06, 0.04, '#26272d', X + dx, 0.06, Z + 0.3, false); });
  k.furniture('hurdles', { pad: 0.05 }, () => { for (let i = 0; i < 4; i++) { const X = -2.6, Z = 4.4 + i * 0.12, y = 0.04 * i; box(1.0, 0.08, 0.03, '#f4efe6', X, 0.7 + y, Z); for (const dx of [-0.48, 0.48]) { box(0.03, 0.7, 0.03, '#c0453f', X + dx, 0.35 + y, Z, false); box(0.03, 0.03, 0.4, '#c0453f', X + dx, 0.02 + y, Z, false); } } });
  for (const [x, z] of [[0.6, 5.2], [1.4, 5.0], [-0.4, 6.0], [5.0, 5.6]]) cyl(0.03, 0.15, 0.3, '#e86a2a', x, 0.15, z, false);
  bags(k, -4.6, 5.0, 4, 0.45, 0.1, 6);
  k.furniture('bench2', { pad: 0.05, seat: 0.45 }, () => { box(2.4, 0.06, 0.4, '#8a6a4e', -8.6, 0.45, 3.4); for (const dx of [-1.0, 1.0]) box(0.06, 0.44, 0.36, '#5a5e66', -8.6 + dx, 0.22, 3.4, false); });
  // ---- marks ----
  k.mark('tent', TX, TZc + 2.0); k.mark('tentInside', TX + 0.3, TZc - 0.2); k.mark('gripTable', -1.6, -2.4); k.mark('rope', 1.6, -4.0); k.mark('climbingFrame', CFX - 1.8, CFZ + 1.2); k.mark('mat', CFX, CFZ + 1.4);
  k.mark('startLine', -6.4, -8.8); k.mark('lane1', -6.4, -9.9); k.mark('lane2', -6.4, -9.0); k.mark('lane3', -6.4, -8.1); k.mark('fence', 2.0, -10.4); k.mark('fenceLeft', -2.0, -10.4); k.mark('fenceRight', 6.0, -10.4);
  k.mark('centre', 0.5, 0.0); k.mark('left', -2.5, 1.0); k.mark('right', 3.5, 1.0); k.mark('front', 0.5, 3.5); k.mark('crowd1', -1.0, -5.6); k.mark('crowd2', 3.0, -5.8);
  lights(k.S, { sunPos: [14, 12, 10], sunAt: [0, 0, -4], sun: '#ffefd2', sunI: 1.45, hemi: 0.95, sky: '#dfe8f5', ground: '#6a6458', fillI: 0.3 });
}
