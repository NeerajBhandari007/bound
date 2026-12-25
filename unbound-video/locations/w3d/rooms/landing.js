// what-if-smarter (2026-12-10) c08: the landing at home, night. Dad's bedroom door in the back wall, right of centre:
// shut, a line of warm light under it (his light is on), the door leaf is movable (bedroomDoor: it can swing shut,
// "he shuts the door"). The stairs on the left: a flight rising along the left wall toward the back (to the loft),
// a banister; a step is a seat (c08 "you fall asleep on the stairs": seat_stairs). A small window at the right end,
// blue night, a radiator, a framed photo. One dim landing light.
import { lights } from '../kit.js';

export const camera = { pos: [-0.2, 1.5, 4.6], at: [0.1, 1.15, -2.8], fov: 52 };
export const time = 'night';

export function build(k, o = {}) {
  const { THREE, M, box, cyl, ball, plane, paint, planks, tex } = k;
  k.room({ xL: -3.0, xR: 3.0, zB: -2.6, zF: 5.0, h: 2.6, wall: '#ffffff', wallMap: paint('#cdbcd6', '#b4a2c0', [2, 1], 13),
    side: '#ffffff', sideMap: paint('#c6b4d0', '#ac9aba', [3, 1], 4), floor: '#ffffff',
    floorMap: tex(256, 256, (g, w, h) => { g.fillStyle = '#5a4a6a'; g.fillRect(0, 0, w, h); let s = 7; for (let i = 0; i < 800; i++) { s = (s * 16807) % 2147483647; g.fillStyle = s % 2 ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.05)'; g.fillRect(s % w, (s >> 8) % h, 3, 3); } }, [4, 5]),
    ceiling: '#7a7488' });
  const r = k.R.room;
  box(6.0, 0.1, 0.03, '#efe8dc', 0, 0.05, r.zB + 0.015, false); for (const s of [-1, 1]) box(0.03, 0.1, 7.6, '#efe8dc', s * 3.0 - s * 0.015, 0.05, 1.2, false);   // skirting
  // ---- Dad's door (back wall, x 0.5 .. 1.4) ----
  const DX0 = 0.5, DX1 = 1.4, DH = 2.05, DM = (DX0 + DX1) / 2;
  for (const x of [DX0 - 0.05, DX1 + 0.05]) box(0.08, DH + 0.08, 0.06, '#efe8dc', x, (DH + 0.08) / 2, r.zB + 0.03); box(DX1 - DX0 + 0.18, 0.08, 0.06, '#efe8dc', DM, DH + 0.04, r.zB + 0.03);
  plane(DX1 - DX0, DH, new THREE.MeshBasicMaterial({ color: '#141018' }), DM, DH / 2, r.zB + 0.005);   // the dark gap behind the leaf
  // the line of light under the door + its glow on the carpet
  if (!o.lightOff) { plane(DX1 - DX0 - 0.04, 0.025, new THREE.MeshBasicMaterial({ color: '#ffd98a' }), DM, 0.0125, r.zB + 0.05);
    const glow = tex(128, 64, (g, w, h) => { const gr = g.createRadialGradient(w / 2, 0, 2, w / 2, 0, w / 2); gr.addColorStop(0, 'rgba(255,214,130,0.85)'); gr.addColorStop(1, 'rgba(255,214,130,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
    plane(1.4, 0.7, new THREE.MeshBasicMaterial({ map: glow, transparent: true, depthWrite: false }), DM, 0.006, r.zB + 0.35, 0, -Math.PI / 2);
    const l = new THREE.PointLight('#ffcf8a', 0.35, 1.2, 1.8); l.position.set(DM, 0.04, r.zB + 0.25); k.S.add(l); }
  k.furniture('bedroomDoor', { movable: true, occlude: false, block: false }, () => {   // the leaf, shut, raised a crack off the floor
    box(DX1 - DX0 - 0.02, DH - 0.03, 0.04, '#e9e2d4', DM, (DH - 0.03) / 2 + 0.025, r.zB + 0.04);
    for (const [y, hh] of [[1.45, 0.7], [0.6, 0.7]]) box(DX1 - DX0 - 0.24, hh, 0.012, '#ddd5c5', DM, y, r.zB + 0.066, false);
    ball(0.035, '#c9a050', DX1 - 0.12, 1.0, r.zB + 0.08, false);
  });
  // ---- the stairs on the left: rising toward the back along the left wall, a banister on the open side ----
  const SX0 = r.xL, SX1 = r.xL + 0.95, N = 9, RISE = 0.24, RUN = 0.3, SZ0 = 2.2;   // the bottom step at z SZ0, climbing toward -z
  k.furniture('stairs', { pad: 0.04, seat: RISE * 2 }, () => {
    for (let i = 0; i < N; i++) { const y = RISE * (i + 1), z = SZ0 - i * RUN;
      box(SX1 - SX0, y, RUN, i % 2 ? '#6a5a7a' : '#64547a', (SX0 + SX1) / 2, y / 2, z);
      box(SX1 - SX0, 0.03, RUN + 0.02, '#4a3e58', (SX0 + SX1) / 2, y + 0.015, z, false); }
    // stair carpet runner
    for (let i = 0; i < N; i++) box(0.55, 0.012, RUN, '#8a3a4a', (SX0 + SX1) / 2, RISE * (i + 1) + 0.036, SZ0 - i * RUN, false);
    // banister: posts + a sloping rail, at the waist of OUR people (chin at 0.85 m): at a real 0.9 m it ran across their faces (2026-12-16)
    const RAIL = 0.6;
    for (let i = 0; i < N; i += 2) { const y = RISE * (i + 1); box(0.05, RAIL, 0.05, '#efe8dc', SX1 + 0.03, y + RAIL / 2, SZ0 - i * RUN); }
    // (final list 2026-12-10: no newel post: from the camera it stood under the sitter and read as Mike sitting on a post)
    const len = Math.hypot(N * RUN, N * RISE), rail = box(0.07, 0.06, len, '#d9cdb8', SX1 + 0.03, RISE + RAIL + (N - 1) * RISE / 2, SZ0 - (N - 1) * RUN / 2);
    rail.rotation.x = Math.atan2(N * RISE, N * RUN);
  });
  // ---- the right end: a small window (night), a radiator, a framed photo, a laundry hamper ----
  const night = tex(128, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0f1a33'); gr.addColorStop(1, '#22345a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#f3ecd0'; g.beginPath(); g.arc(90, 30, 9, 0, 7); g.fill(); });
  plane(0.9, 1.0, new THREE.MeshBasicMaterial({ map: night }), r.xR - 0.012, 1.55, -0.8, -Math.PI / 2); box(0.04, 1.08, 0.98, '#efe8dc', r.xR - 0.01, 1.55, -0.8, false);
  box(0.06, 1.0, 0.98, '#141018', r.xR - 0.005, 1.55, -0.8, false);
  plane(0.9, 1.0, new THREE.MeshBasicMaterial({ map: night }), r.xR - 0.04, 1.55, -0.8, -Math.PI / 2);
  k.furniture('radiator', { pad: 0.03 }, () => { for (let i = 0; i < 9; i++) box(0.08, 0.6, 0.06, '#e9e2d4', r.xR - 0.06, 0.4, 0.3 + i * 0.1); box(0.1, 0.06, 0.9, '#d9d2c4', r.xR - 0.06, 0.07, 0.7, false); });
  box(0.5, 0.4, 0.03, '#7a573c', -0.6, 1.6, r.zB + 0.02, false); plane(0.4, 0.3, new THREE.MeshBasicMaterial({ color: '#8fb0c8' }), -0.6, 1.6, r.zB + 0.04);
  { const p = ball(0.06, '#e0a97e', -0.66, 1.6, r.zB + 0.045, false); p.scale.set(1, 1, 0.2); const p2 = ball(0.05, '#f0c8a0', -0.52, 1.58, r.zB + 0.045, false); p2.scale.set(1, 1, 0.2); }
  // the landing light: a dim shade on the ceiling
  cyl(0.18, 0.24, 0.12, '#d9cdb8', 0.1, r.h - 0.08, 0.6); const L = new THREE.PointLight('#ffe1b0', 6.0, 6, 2.0); L.position.set(0.1, r.h - 0.25, 0.6); k.S.add(L);

  // ---- marks ----
  k.mark('door', DM, r.zB + 0.75); k.mark('doorFront', DM, r.zB + 1.4); k.mark('seat_stairs', (SX0 + SX1) / 2, SZ0 - RUN); k.mark('seat_stairsIn', SX0 + 0.3, SZ0 - RUN);   // on the step, against the wall (c08: clear of the banister post)
  k.mark('stairsFoot', SX1 + 0.6, SZ0 + 0.4); k.mark('centre', 0.2, 0.8); k.mark('front', 0.2, 2.2); k.mark('right', 1.8, 0.6); k.mark('window', r.xR - 0.8, -0.8);
  lights(k.S, { sunPos: [4, 3, -2], sunAt: [0, 0, 0], sun: '#8aa6d8', sunI: 0.4, hemi: 0.25, sky: '#3a4a72', ground: '#2a2230', fill: '#4a5a8a', fillI: 0.2 });
}

export function post(o2, W, H) {
  o2.globalCompositeOperation = 'multiply';
  const g = o2.createRadialGradient(W * 0.5, H * 0.5, W * 0.3, W * 0.5, H * 0.5, W * 0.8); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(120,115,140,1)');
  o2.fillStyle = g; o2.fillRect(0, 0, W, H); o2.globalCompositeOperation = 'source-over';
}
