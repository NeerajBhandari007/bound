// LOCKED 2026-12-13: owner approved on crush sheet 3. Change only with a yes.
// The school field under snow, a grey winter afternoon (what-if-crush-feels-everything c03: "Last lesson, you're out on
// the snowy field for PE ... You pick up a handful of snow"). Snow on the grass, footprints, a football goal, the
// school building behind (brick, lit windows, the library window on the ground floor), a green fence, bare trees with
// snow, a few cones and a PE bag. Falling snow is fx:snow on top.
import { lights } from '../kit.js';

export const camera = { pos: [0.0, 1.65, 8.5], at: [0.6, 1.5, -10.0], fov: 56 };
export const time = 'day';

export function build(k) {
  const { THREE, M, box, cyl, ball, plane, tex } = k;
  const snow = tex(256, 256, (g, w, h) => { g.fillStyle = '#eef0f4'; g.fillRect(0, 0, w, h); let s = 7;
    for (let i = 0; i < 1400; i++) { s = (s * 16807) % 2147483647; g.fillStyle = i % 3 ? 'rgba(170,180,205,0.10)' : 'rgba(255,255,255,0.5)'; g.fillRect(s % w, (s >> 9) % h, 3, 2); } }, [14, 8]);
  k.room({ xL: -40, xR: 40, zB: -26, zF: 14, h: 18, wall: '#d4d8e2', side: '#d4d8e2', floor: '#ffffff', floorMap: snow, ceiling: '#d4d8e2' });
  // footprints near the camera
  for (let i = 0; i < 14; i++) plane(0.1, 0.2, M('#d6dbe6'), -0.4 + (i % 2) * 0.25 + i * 0.08, 0.006, 6.5 - i * 0.55, 0, -Math.PI / 2);

  // ---- the school building behind: brick, two floors of windows, the library on the ground floor, a snowy roof ----
  const BZ = -15;
  k.furniture('school', { occlude: false }, () => {
    box(34, 7.2, 8, '#b5664e', 0, 3.6, BZ - 4, false); box(34.6, 0.5, 8.6, '#f3f4f8', 0, 7.45, BZ - 4, false);
    box(34.4, 0.3, 0.5, '#8a8f99', 0, 3.6, BZ, false);
    for (let i = 0; i < 11; i++) for (let j = 0; j < 2; j++) { const x = -15 + i * 3.0, y = 1.9 + j * 3.4;
      plane(1.9, 1.5, new THREE.MeshBasicMaterial({ color: j === 0 && i >= 6 && i <= 8 ? '#f6dca0' : '#e8e4cf' }), x, y, BZ + 0.01);
      box(2.05, 0.1, 0.12, '#e8e2d4', x, y - 0.8, BZ + 0.05, false); box(2.0, 0.08, 0.14, '#f3f4f8', x, y - 0.72, BZ + 0.08, false); }
    box(2.4, 2.6, 0.2, '#3f5f7f', -9.5, 1.3, BZ + 0.05, false); box(2.6, 0.2, 0.6, '#f3f4f8', -9.5, 2.75, BZ + 0.3, false);   // the doors + a snowy canopy
  });
  // ---- the fence between the field and the building ----
  const FZ = -10.5, mesh = tex(128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#2f5a3a'; g.lineWidth = 3; for (let x = 0; x <= w; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y <= h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } }, [40, 1]);
  plane(80, 1.8, new THREE.MeshBasicMaterial({ map: mesh, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide }), 0, 0.9, FZ);
  for (let x = -40; x <= 40; x += 2.5) { box(0.08, 1.9, 0.08, '#2f5a3a', x, 0.95, FZ, false); box(0.14, 0.06, 0.14, '#f3f4f8', x, 1.92, FZ, false); }
  k.furniture('fence', { pad: 0.1, occlude: false }, () => box(80, 0.05, 0.05, '#2f5a3a', 0, 1.85, FZ, false));
  // ---- a football goal on the right, snow along its bar; a few cones and a PE bag ----
  k.furniture('goal', { pad: 0.05, occlude: false }, () => { const X = 7.5, Z = -5.5;
    for (const dx of [-2.4, 2.4]) box(0.1, 2.2, 0.1, '#f4f4f4', X + dx, 1.1, Z); box(4.9, 0.1, 0.1, '#f4f4f4', X, 2.2, Z); box(4.9, 0.06, 0.14, '#ffffff', X, 2.27, Z, false);
    const net = tex(64, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(230,230,235,0.8)'; g.lineWidth = 2; for (let i = 0; i <= w; i += 8) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } }, [6, 3]);
    plane(4.8, 2.2, new THREE.MeshBasicMaterial({ map: net, transparent: true, side: THREE.DoubleSide }), X, 1.1, Z - 1.0); });
  for (const [x, z] of [[-3.2, -1.5], [-1.8, -2.4], [-0.4, -1.5], [1.0, -2.4]]) cyl(0.03, 0.15, 0.3, '#e86a2a', x, 0.15, z, false);
  k.furniture('peBag', { pad: 0.03 }, () => { box(0.7, 0.3, 0.35, '#2f4f8f', -4.6, 0.15, 2.4); for (let i = 0; i < 3; i++) ball(0.12, ['#e86a2a', '#f4efe6', '#e0b040'][i], -4.1 + i * 0.26, 0.12, 2.9, false); });
  // ---- bare trees with snow on the branches, a snowy bush line ----
  for (const [x, z, s] of [[-14, -8, 1], [-8, -9, 0.8], [13, -8.5, 1.1], [19, -7, 0.9], [-20, -4, 1.2]]) k.furniture('tree' + x, { occlude: false }, () => {
    cyl(0.18 * s, 0.26 * s, 3.6 * s, '#4a3a34', x, 1.8 * s, z, false);
    for (let i = 0; i < 6; i++) { const a = i * 1.05, br = cyl(0.05 * s, 0.08 * s, 1.6 * s, '#4a3a34', x + Math.cos(a) * 0.5 * s, (3.2 + (i % 3) * 0.4) * s, z + Math.sin(a) * 0.3, false); br.rotation.z = Math.cos(a) * 0.7; br.rotation.x = Math.sin(a) * 0.4;
      ball(0.22 * s, '#f6f7fa', x + Math.cos(a) * 0.95 * s, (3.75 + (i % 3) * 0.4) * s, z + Math.sin(a) * 0.5, false); } });
  k.furniture('drifts', { occlude: false }, () => { for (let i = 0; i < 12; i++) ball(0.9, i % 2 ? '#eef0f4' : '#e2e6ee', -22 + i * 4, 0.35, FZ - 0.9, false); });
  // ---- marks ----
  k.mark('centre', 0.3, 0.0); k.mark('left', -2.5, 1.0); k.mark('right', 3.0, 1.0); k.mark('front', 0.3, 3.5);
  k.mark('goal', 7.5, -4.0); k.mark('cones', -1.1, -0.8); k.mark('bag', -4.0, 3.0); k.mark('fence', 1.0, -9.6);
  lights(k.S, { sunPos: [6, 14, 8], sunAt: [0, 0, -4], sun: '#f2f0f6', sunI: 1.0, hemi: 1.25, sky: '#e8ecf4', ground: '#c9cfdc', fillI: 0.45 });
}
