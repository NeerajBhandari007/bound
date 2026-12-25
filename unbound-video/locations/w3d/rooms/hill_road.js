// what-if-weakest (owner 2026-12-12) c07/c08: Hill Road, "the steepest road in town". Looking UP the hill from the
// bottom: the road climbs away between terraced houses (stepping up) on the left and the school field's green fence on
// the right, the primary school at the top. The coach (movable) is on the road coming down; Mike stands at the bottom on
// the flat by the white stop line ("The coach stops at the white line"). Lively: parked cars up the hill, lamp posts,
// wheelie bins, a give-way sign, kids at the fence, trees on the field side.
import { lights } from '../kit.js';
import { terrace } from '../miko.js';
import { car, turn } from './_weakest_util.js';
import { coach } from './_weakest_coach.js';
export const camera = { pos: [-1.0, 1.5, 9.0], at: [0.6, 3.0, -30.0], fov: 52 };
export const time = 'day';
const S = 0.16, FLAT = 1.0;   // flat for the bottom 8 m (z 9 .. 1), then rising 16 cm per metre up the hill (-z)
export const rise = (z) => Math.max(0, (FLAT - z) * S);
export function build(k, o = {}) {
  const { THREE, M, box, cyl, ball, plane, tex } = k;
  const asphalt = tex(256, 256, (g, w, h) => { g.fillStyle = '#55545a'; g.fillRect(0, 0, w, h); let s = 5; for (let i = 0; i < 1600; i++) { s = (s * 16807) % 2147483647; g.fillStyle = s % 2 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.06)'; g.fillRect(s % w, (s >> 8) % h, 2, 2); } }, [2, 2]);
  k.room({ xL: -30, xR: 30, zB: -80, zF: 14, h: 30, wall: '#cfd8e6', side: '#cfd8e6', floor: '#ffffff', floorMap: asphalt, ceiling: '#cfd8e6' });
  // the hill: road (x -3.2..3.2) + pavements as one rising slab per strip
  const slope = (x0, x1, c, y = 0) => { const L = 80 * Math.hypot(1, S), p = plane(x1 - x0, L, M(c), (x0 + x1) / 2, y + rise(-40 + FLAT) / 2 + 0.0, FLAT - 40, 0, 0); p.rotation.set(-Math.PI / 2 + Math.atan(S), 0, 0); p.position.set((x0 + x1) / 2, y + 40 * S, FLAT - 40); return p; };
  slope(-3.2, 3.2, '#55545a', 0.01); slope(-5.4, -3.2, '#b3afa6', 0.14); slope(3.2, 5.4, '#b3afa6', 0.14);
  plane(10.8, 0.3, new THREE.MeshBasicMaterial({ color: '#f4efe6' }), 0, 0.02, 2.0, 0, -Math.PI / 2);   // the white stop line at the bottom
  for (let z = -2; z > -78; z -= 4) { const p = plane(0.14, 2.0, new THREE.MeshBasicMaterial({ color: '#efe6c8' }), 0, rise(z) + 0.03, z, 0, -Math.PI / 2); p.rotation.x = -Math.PI / 2 + Math.atan(S); }
  for (let z = 9; z > -78; z -= 4) { const p = plane(0.12, 4, new THREE.MeshBasicMaterial({ color: '#e2c24a' }), -3.0, rise(z) + 0.03, z, 0, -Math.PI / 2); p.rotation.x = -Math.PI / 2 + Math.atan(S); }
  // left: terraced houses stepping up the hill (fronts face the road, +x): the shared Miko terrace, each house at its ground
  terrace(k, { x0: -5.5, z: 6, n: 16, w: 4.8, face: 1, ry: Math.PI / 2, seed: 2, id: 'hillHouse', ground: (x, z) => rise(z) + 0.14 });
  for (let i = 0; i < 16; i++) { const z = 6 - i * 4.8; if (i % 3 === 1) k.furniture('bin' + i, { pad: 0.03 }, () => box(0.55, 1.0, 0.6, ['#2f4f45', '#3f4a6a'][i % 2], -5.0, rise(z - 1.8) + 0.64, z - 1.8)); }
  // right: the field fence, trees and grass beyond; kids' shapes at the fence near the bottom
  for (let z = 8; z > -78; z -= 2.5) box(0.08, 2.1, 0.08, '#2f5a3a', 5.6, rise(z) + 1.05 + 0.14, z, false);
  { const meshT = tex(128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#2f5a3a'; g.lineWidth = 3; for (let x = 0; x <= w; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y <= h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } }, [40, 1]);
    const fm = new THREE.MeshBasicMaterial({ map: meshT, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide });
    plane(8, 2.0, fm, 5.6, 1.15 + 0.14, (FLAT + 9) / 2, Math.PI / 2);   // the flat bottom stretch
    const f = plane(79 * Math.hypot(1, S), 2.0, fm, 5.6, 0, 0, Math.PI / 2); f.rotateZ(Math.atan(S)); f.position.set(5.6, rise((FLAT - 78) / 2) + 1.15 + 0.14, (FLAT - 78) / 2); }   // up the hill: the panel's length runs uphill (-z), tilted in its own plane
  // the bank under the right pavement down to the field (a grass slope with a brick kerb wall), so the pavement does not float
  { const c = rise(-35) * 0.6 - 0.2, fy = (z) => c + (-35 - z) * Math.tan(Math.atan(S) * 0.6), top = (z) => rise(z) + 0.15;
    const sh = new THREE.Shape(); sh.moveTo(-9, Math.min(-0.3, fy(9))); sh.lineTo(-9, top(9)); sh.lineTo(-FLAT, top(FLAT)); sh.lineTo(80, top(-80)); sh.lineTo(80, fy(-80)); sh.lineTo(-9, Math.min(-0.3, fy(9)));
    const bank = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.6, bevelEnabled: false }), M('#7f9a62')); bank.rotation.y = Math.PI / 2; bank.position.set(5.4, 0, 0); bank.receiveShadow = true; k.furniture('bank', { occlude: false }, () => k.add(bank)); }
  { const p = plane(30, 90, M('#86ac6b'), 21, 0, -35, 0, 0); p.rotation.set(-Math.PI / 2 + Math.atan(S) * 0.6, 0, 0); p.position.set(21, rise(-35) * 0.6 - 0.2, -35); }
  for (const [x, z] of [[10, -6], [14, -20], [9, -34], [16, -46], [11, -60]]) { const y = rise(-35) * 0.6 - 0.2 + (-35 - z) * Math.tan(Math.atan(S) * 0.6) - 0.1;   /* on the field plane, sunk 10 cm */ cyl(0.2, 0.28, 3.4, '#4a3526', x, y + 1.7, z, false); ball(2.0, '#5f8a52', x, y + 4.6, z, false); ball(1.3, '#6d985c', x - 0.8, y + 5.3, z + 0.6, false); }
  // the primary school at the top, a sign on a post
  box(16, 4.0, 7, '#b5553e', -1, rise(-74) + 2.0, -78, false); box(16.4, 0.3, 7.4, '#4c4250', -1, rise(-74) + 4.1, -78, false);
  // parked cars up the hill on the left, lamp posts on the right pavement, a give-way sign at the bottom
  for (const [z, c] of [[-14, '#e3b341'], [-30, '#3f6fb5'], [-48, '#c8322e']]) k.furniture('parked' + (-z), { pad: 0.05 }, () => { const ms = car(k, -2.3, 0, z, c); turn(k, ms, [-2.3, 0, z], [0, Math.PI / 2, Math.atan(S)], [0, rise(z), 0]); });
  for (const z of [4, -16, -36, -56]) { const y = rise(z); cyl(0.06, 0.08, 5.0, '#3a3d44', 4.8, y + 2.6, z, false); box(0.8, 0.08, 0.1, '#3a3d44', 4.45, y + 5.06, z, false); box(0.3, 0.14, 0.26, '#2d3036', 4.0, y + 5.0, z, false); }
  k.furniture('giveWay', { pad: 0.04 }, () => { cyl(0.04, 0.04, 2.4, '#3a3d44', 4.6, 1.2, 3.4); const t = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.7, 3), M('#f3efe6')); t.rotation.set(Math.PI / 2, 0, Math.PI); t.position.set(4.6, 2.4, 3.42); k.add(t); });
  // o.mumCar (what-if-weakest c08 "Mum's car comes up Hill Road"): Mum's car, movable (slides in), pulled in at the bottom left kerb, facing uphill
  if (o.mumCar) k.furniture('mumCar', { movable: true, pad: 0.05 }, () => { const ms = car(k, -2.0, 0, 0.6, '#5c8f7a'); turn(k, ms, [-2.0, 0, 0.6], [0, Math.PI / 2, 0], [0, 0, 0]); });
  // THE COACH (movable): on the road coming down the hill, front toward the camera
  const CZ = o.coachZ != null ? o.coachZ : -20;
  k.furniture('coach', { movable: true, pad: 0.1 }, () => { const ms = coach(k, 0.8, CZ); turn(k, ms, [0.8, 0, CZ], [Math.atan(S), -Math.PI / 2, 0], [0, rise(CZ) + 0.1, 0]); });
  k.mark('stopLine', 0.4, 2.6); k.mark('road', 0.6, 4.0); k.mark('bottom', -1.4, 5.5); k.mark('pavementL', -4.3, 5.0); k.mark('pavementR', 4.3, 5.0); k.mark('fence', 4.6, 6.6); k.mark('centre', 0.0, 5.0); k.mark('front', -0.5, 7.0);
  lights(k.S, { sunPos: [16, 14, 8], sunAt: [0, 0, -10], sun: '#ffefd2', sunI: 1.45, hemi: 0.95, sky: '#dfe8f5', ground: '#6a6458', fillI: 0.3 });
}
