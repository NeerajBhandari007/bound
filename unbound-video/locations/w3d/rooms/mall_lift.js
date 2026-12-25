// what-if-weakest (owner 2026-12-12) c02: "Midnight, a lift stuck in the empty shopping centre, and you carry it up to
// the next floor." The ground floor of a shopping centre at night, shut: shop fronts with their shutters down and dim
// signs (made-up names), a glass lift shaft rising through the ceiling, the lift car stuck high in it (movable: carried
// up), an escalator going up on the left, planters with trees, benches, a kiosk under a cover, a cleaner's trolley,
// a few security lights and green exit signs. Night, quiet.
import { bags } from './_weakest_util.js';
export const camera = { pos: [-1.0, 1.6, 6.4], at: [0.8, 1.6, -5.0], fov: 56 };
export const time = 'night';
export function build(k) {
  const { THREE, M, box, cyl, ball, plane, paint, tex } = k;
  const tiles = tex(256, 256, (g, w, h) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#d8d2c8' : '#cfc8bc'; g.fillRect(i * 64, j * 64, 64, 64); } g.strokeStyle = 'rgba(90,80,70,0.3)'; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); } }, [8, 8]);
  k.room({ xL: -7, xR: 7, zB: -6, zF: 8, h: 4.4, wall: '#ffffff', wallMap: paint('#d9d2c4', '#c4bcae', [3, 1], 13), side: '#ffffff', sideMap: paint('#d4ccbe', '#bdb5a6', [4, 1], 7), floor: '#ffffff', floorMap: tiles, ceiling: '#bdb6ae' });
  const r = k.R.room;
  // shop fronts along the back wall: frame, sign, shutter down (ribbed)
  const shutter = tex(128, 128, (g, w, h) => { g.fillStyle = '#9aa0a8'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) { g.fillStyle = 'rgba(40,40,50,0.25)'; g.fillRect(0, y, w, 2); } }, [1, 3]);
  [['BOOKS', '#2f4f8f'], ['SHOES', '#8a2531'], ['CAFE', '#2f5a3a'], ['TOYS', '#c97a20']].forEach(([name, c], i) => { const x = -5.1 + i * 3.4;
    box(3.2, 0.7, 0.2, c, x, 3.4, r.zB + 0.1); const sg = tex(256, 64, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); g.fillStyle = '#f4efe4'; g.font = 'bold 40px sans-serif'; g.textAlign = 'center'; g.fillText(name, w / 2, 46); });
    plane(2.6, 0.55, new THREE.MeshBasicMaterial({ map: sg }), x, 3.4, r.zB + 0.21); plane(2.9, 2.9, M('#ffffff', { map: shutter }), x, 1.45, r.zB + 0.05);
    box(0.12, 3.0, 0.16, '#5a5e66', x - 1.5, 1.5, r.zB + 0.08, false); box(0.12, 3.0, 0.16, '#5a5e66', x + 1.5, 1.5, r.zB + 0.08, false); });
  // the glass lift shaft (through the ceiling) + the lift car stuck high up (movable)
  const LX = 2.2, LZ = -1.6, gl = M('#cfe6ef', { transparent: true, opacity: 0.3 });
  k.furniture('liftShaft', { pad: 0.05, occlude: false }, () => { for (const dx of [-0.9, 0.9]) for (const dz of [-0.9, 0.9]) box(0.1, 4.4, 0.1, '#5a5e66', LX + dx, 2.2, LZ + dz);
    for (const y of [0.05, 2.2]) box(1.9, 0.1, 1.9, '#5a5e66', LX, y, LZ, false); plane(1.8, 4.4, gl, LX, 2.2, LZ + 0.92); plane(1.8, 4.4, gl, LX + 0.92, 2.2, LZ, Math.PI / 2);
    box(0.9, 2.1, 0.04, '#b9bcc2', LX - 0.2, 1.05, LZ + 0.95); box(0.02, 2.1, 0.05, '#5a5e66', LX - 0.2, 1.05, LZ + 0.97, false); box(0.16, 0.24, 0.04, '#2a2c33', LX + 0.78, 1.2, LZ + 0.95); ball(0.03, '#ff5a4a', LX + 0.78, 1.25, LZ + 0.98, false); });
  k.furniture('liftCar', { movable: true, pad: 0.05, block: false, occlude: false }, () => { const y0 = 2.6;
    box(1.6, 2.3, 1.6, '#c9cdd2', LX, y0 + 1.15, LZ); plane(1.4, 1.9, new THREE.MeshBasicMaterial({ color: '#ffe9b8' }), LX, y0 + 1.15, LZ + 0.81);   // lit inside, seen through the glass
    box(1.62, 0.12, 1.62, '#5a5e66', LX, y0 + 0.06, LZ, false); for (let i = 0; i < 11; i++) { const row = i < 6 ? 0 : 1, j = row ? i - 6 : i, n = row ? 5 : 6, x = LX - 0.62 + (j + (row ? 0.5 : 0)) * (1.24 / (n - 1 + (row ? 1 : 0))), h = 0.62 + ((i * 37) % 5) * 0.05, c = ['#4a4258', '#5b4a3e', '#3e4a5b', '#584056'][i % 4];
      box(0.2, h, 0.02, c, x, y0 + 0.62 + h / 2 + row * 0.08, LZ + 0.82 - row * 0.03, false); ball(0.09, c, x, y0 + 0.62 + h + 0.1 + row * 0.08, LZ + 0.82 - row * 0.03, false); } });   // eleven people packed inside (what-if-weakest c02 "with eleven people inside"): two rows of head-and-shoulder shapes
  // the escalator going up on the left, into a dark opening in the ceiling
  k.furniture('escalator', { pad: 0.05 }, () => { const x = -4.6; const s = box(1.2, 0.2, 7.2, '#6a6e76', x, 2.2, -1.2); s.rotation.x = 0.58;
    for (const dx of [-0.65, 0.65]) { const b = box(0.12, 0.9, 7.2, '#b9bcc2', x + dx, 2.75, -1.2, false); b.rotation.x = 0.58; }
    box(1.6, 0.3, 1.0, '#6a6e76', x, 0.15, 1.9); });
  plane(1.8, 3.0, new THREE.MeshBasicMaterial({ color: '#1d1a24' }), -4.6, r.h - 0.02, -3.6, 0, Math.PI / 2);
  // planters with trees, benches, a covered kiosk, a cleaner's trolley, a bin, a sale poster stand
  for (const [x, z] of [[-1.6, -2.6], [5.4, 1.2], [-6.0, 6.4]]) k.furniture('planter' + x, { pad: 0.05 }, () => { box(1.0, 0.6, 1.0, '#8a6a4e', x, 0.3, z); cyl(0.06, 0.08, 1.6, '#4a3526', x, 1.4, z, false); ball(0.75, '#5f8a52', x, 2.4, z); ball(0.5, '#6d985c', x + 0.4, 2.7, z + 0.2, false); });
  for (const [x, z] of [[0.2, -2.6], [4.4, 3.2]]) k.furniture('bench' + x, { pad: 0.05, seat: 0.45 }, () => { box(1.8, 0.06, 0.45, '#8a6a4e', x, 0.45, z); for (const dx of [-0.8, 0.8]) box(0.06, 0.44, 0.4, '#5a5e66', x + dx, 0.22, z, false); });
  k.furniture('kiosk', { pad: 0.05 }, () => { box(1.6, 1.1, 1.0, '#c97a62', 5.2, 0.55, -3.6); box(1.8, 0.9, 1.2, '#4a5a7a', 5.2, 1.55, -3.6); box(1.9, 0.05, 1.3, '#3a4a6a', 5.2, 2.02, -3.6, false); });
  k.furniture('trolley', { pad: 0.04 }, () => { box(0.6, 0.5, 0.4, '#e0b040', -0.6, 0.35, 1.4); cyl(0.17, 0.15, 0.45, '#3f6fa0', -0.95, 0.32, 1.4); cyl(0.015, 0.015, 1.2, '#8a6a4e', -0.35, 0.9, 1.5).rotation.z = 0.2; });
  k.furniture('poster', { pad: 0.03 }, () => { box(0.7, 1.1, 0.04, '#f3efe6', 3.8, 1.0, -3.0); box(0.6, 0.5, 0.042, '#d6304a', 3.8, 1.2, -3.0, false); box(0.05, 0.4, 0.05, '#5a5e66', 3.8, 0.2, -3.0, false); });
  // night: dim security lights, green exit signs, a warm light in the lift
  for (const x of [-4.5, 0, 4.5]) { box(0.6, 0.05, 0.6, '#d9d6cf', x, r.h - 0.03, 1.5, false); }
  for (const [x, z] of [[r.xL + 0.04, 2.5], [r.xR - 0.04, -2.0]]) box(0.02, 0.18, 0.4, new THREE.MeshBasicMaterial({ color: '#3fd27a' }), x, 2.6, z, false);
  { const L = new THREE.PointLight('#ffd9a0', 3.0, 6, 1.6); L.position.set(LX, 3.2, LZ + 1.2); k.S.add(L); }
  for (const x of [-3.5, 3.5]) { const L = new THREE.PointLight('#c9d0ff', 1.2, 8, 1.6); L.position.set(x, 3.9, 1.0); k.S.add(L); }
  k.mark('liftDoor', LX - 0.2, LZ + 1.5); k.mark('underLift', LX - 0.6, LZ + 1.2); k.mark('escalator', -4.6, 2.8); k.mark('centre', 0.4, 1.0); k.mark('left', -2.0, 1.4); k.mark('right', 3.2, 1.8); k.mark('front', 0.0, 4.2);
}
