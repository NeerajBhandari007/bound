// what-if-smarter (2026-12-10) c04/c05: the school library. Tall bookshelves along the back and left walls, two long
// reading tables in the middle (empty), and ONE small desk alone by the window on the right wall (libDesk), a chair
// and a stack of worksheets on it: where Mike is moved to. Door in the left wall, front. Quiet, daylight.
import { lights } from '../kit.js';

export const camera = { pos: [0, 1.55, 5.4], at: [0.3, 1.05, -4.5], fov: 50 };
export const time = 'day';

export function build(k) {
  const { THREE, M, box, cyl, plane, paint, planks, tex } = k;
  k.room({ xL: -4.4, xR: 4.4, zB: -5.2, zF: 6.0, h: 3.1, wall: '#ffffff', wallMap: paint('#dfe3d6', '#c3c9b6', [2, 1], 17),
    side: '#ffffff', sideMap: paint('#dbe0d2', '#bfc6b2', [4, 1], 5), floor: '#ffffff',
    floorMap: tex(256, 256, (g, w, h) => { g.fillStyle = '#7e5f8a'; g.fillRect(0, 0, w, h); let s = 9; for (let i = 0; i < 900; i++) { s = (s * 16807) % 2147483647; g.fillStyle = s % 2 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.05)'; g.fillRect(s % w, (s >> 8) % h, 3, 3); } }, [6, 8]),
    ceiling: '#efede4' });
  const r = k.R.room;
  const BOOK = ['#9a5a4a', '#5f7a62', '#c9a45c', '#6f7f99', '#d8cfbf', '#7a5a7a', '#b5553e', '#3f6f8f', '#e0b04a'];
  // a run of shelves: along x on the back wall (axis 'x') or along z on the left wall (axis 'z')
  const shelves = (id, axis, a0, a1) => k.furniture(id, { pad: 0.04 }, () => {
    const L = a1 - a0, m = (a0 + a1) / 2, D = 0.36, H = 2.3, wood = '#8a6a4e';
    const at = (u, y, du, dh, dd, c, line = true) => axis === 'x' ? box(du, dh, dd, c, u, y, r.zB + D / 2 + 0.02, line) : box(dd, dh, du, c, r.xL + D / 2 + 0.02, y, u, line);
    at(m, H / 2, L, H, 0.03, '#6e5440');
    for (let i = 0; i <= Math.round(L / 1.0); i++) at(a0 + i * L / Math.round(L / 1.0), H / 2, 0.05, H, D, wood);
    for (let j = 0; j < 5; j++) { const y = 0.05 + j * 0.52; at(m, y, L, 0.04, D, wood);
      let u = a0 + 0.06, n = j * 3; while (u < a1 - 0.12) { const t = 0.06 + ((n * 7) % 4) * 0.015, hh = 0.3 + ((n * 5) % 4) * 0.035; at(u + t / 2, y + 0.02 + hh / 2, t, hh, D - 0.08, BOOK[n % BOOK.length], false); u += t + 0.008; n++; } }
  });
  shelves('shelvesBack', 'x', -4.3, 2.0); shelves('shelvesLeft', 'z', -5.0, -0.6);
  // windows on the right wall
  const sky = tex(256, 160, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#7fb6de'); gr.addColorStop(1, '#d4e6ee'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#6d8f5f'; [[40, 150, 50], [150, 160, 70], [240, 150, 40]].forEach(([x, y, rr]) => { g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); }); });
  for (const z of [-3.6, -0.6]) { box(0.04, 1.5, 1.9, '#f4efe6', r.xR - 0.02, 1.75, z, false); plane(1.75, 1.35, new THREE.MeshBasicMaterial({ map: sky }), r.xR - 0.05, 1.75, z, -Math.PI / 2);
    box(0.06, 1.4, 0.05, '#f4efe6', r.xR - 0.06, 1.75, z, false); }
  // two long reading tables, nobody at them (block: people walk round)
  const longTable = (id, x, z) => k.furniture(id, { pad: 0.05 }, () => { box(2.6, 0.06, 1.0, '#b88a5c', x, 0.74, z); for (const dx of [-1.2, 1.2]) for (const dz of [-0.4, 0.4]) box(0.06, 0.72, 0.06, '#6e5440', x + dx, 0.36, z + dz, false);
    for (const dx of [-0.8, 0, 0.8]) for (const s of [-1, 1]) { box(0.4, 0.04, 0.4, '#7a8a6a', x + dx, 0.46, z + s * 0.72); box(0.4, 0.4, 0.04, '#7a8a6a', x + dx, 0.68, z + s * 0.92, false);
      for (const lx of [-0.17, 0.17]) for (const lz of [0.55, 0.89]) box(0.03, 0.46, 0.03, '#5f6b78', x + dx + lx, 0.23, z + s * lz, false); } });
  longTable('readTable1', -1.6, -2.4); longTable('readTable2', -1.6, 0.4);
  // THE desk alone by the window (c04 "a desk in the library, with worksheets")
  const DX = 2.95, DZ = -1.6;
  k.furniture('libDesk', { pad: 0.04 }, () => {
    box(1.1, 0.05, 0.6, '#c39a6b', DX, 0.72, DZ); for (const [dx, dz] of [[-0.5, -0.25], [0.5, -0.25], [-0.5, 0.25], [0.5, 0.25]]) box(0.04, 0.7, 0.04, '#6b7078', DX + dx, 0.35, DZ + dz, false);
    for (let i = 0; i < 4; i++) box(0.3, 0.008, 0.4, i % 2 ? '#f6f3ea' : '#fffdf6', DX - 0.25 + i * 0.012, 0.75 + i * 0.008, DZ - 0.02 + i * 0.01, false);   // worksheets
    box(0.3, 0.008, 0.4, '#fffdf6', DX + 0.22, 0.75, DZ + 0.02, false); cyl(0.012, 0.012, 0.16, '#2f6fb5', DX + 0.22, 0.765, DZ + 0.1, false).rotation.z = Math.PI / 2;
  });
  k.furniture('libDesk_seat', { occlude: false, seat: 0.46 }, () => { box(0.42, 0.04, 0.42, '#6f8aa3', DX, 0.44, DZ + 0.55); for (const [dx, dz] of [[-0.18, 0.37], [0.18, 0.37]]) box(0.03, 0.44, 0.03, '#6b7078', DX + dx, 0.22, DZ + dz, false); });
  k.furniture('libDesk_chair', { lowM: 0.5, block: false }, () => { box(0.42, 0.24, 0.04, '#6f8aa3', DX, 0.64, DZ + 0.76); for (const dx of [-0.18, 0.18]) box(0.03, 0.66, 0.03, '#6b7078', DX + dx, 0.33, DZ + 0.73, false); });
  // a librarian's returns trolley + a plant, a poster of a book (no text)
  k.furniture('trolley', { pad: 0.04 }, () => { box(0.9, 0.04, 0.4, '#5f6b78', 1.6, 0.35, -4.3); box(0.9, 0.04, 0.4, '#5f6b78', 1.6, 0.8, -4.3); for (const dx of [-0.42, 0.42]) box(0.03, 0.85, 0.36, '#5f6b78', 1.6 + dx, 0.425, -4.3, false);
    for (let i = 0; i < 7; i++) box(0.07, 0.28, 0.24, BOOK[(i * 2) % BOOK.length], 1.25 + i * 0.1, 0.96, -4.3, false); });
  cyl(0.18, 0.14, 0.34, '#b5553e', 3.9, 0.17, -4.6); cyl(0.04, 0.04, 0.4, '#4a7a3a', 3.9, 0.5, -4.6, false); k.ball(0.32, '#4a8a40', 3.9, 0.85, -4.6);
  box(0.8, 1.0, 0.02, '#3f6f8f', 3.0, 2.0, r.zB + 0.02, false); box(0.5, 0.6, 0.01, '#e9e3d6', 3.0, 2.0, r.zB + 0.035, false);
  // ceiling lights
  for (const x of [-2, 2]) for (const z of [-3, 1]) plane(0.5, 1.2, new THREE.MeshBasicMaterial({ color: '#fbf8ef' }), x, r.h - 0.02, z, 0, Math.PI / 2);
  k.door({ id: 'doorLeft', wall: 'left', a0: 1.0, a1: 2.2, h: 2.2, frame: '#8a6a4e', dark: '#20232c' });

  // ---- marks ----
  k.mark('libDesk', DX, DZ + 0.55); k.mark('seat_libDesk', DX, DZ + 0.55); k.mark('byDesk', DX - 1.0, DZ + 0.8); k.mark('window', DX, -3.3);
  k.mark('shelves', -0.5, -4.2); k.mark('centre', 0.5, -0.8); k.mark('front', 0.4, 2.2); k.mark('door', r.xL + 0.9, 1.6);
  k.mark('left', -1.6, 1.8); k.mark('right', 1.6, 0.8);
  lights(k.S, { sunPos: [7, 5, -1], sunAt: [0, 0, -1], sunI: 1.0, hemi: 0.8, sky: '#eef0ea', ground: '#6a5a72' });
}

export function post(o2, W, H) {
  o2.globalCompositeOperation = 'multiply';
  const g = o2.createRadialGradient(W * 0.5, H * 0.5, W * 0.3, W * 0.5, H * 0.5, W * 0.8); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(150,145,155,1)');
  o2.fillStyle = g; o2.fillRect(0, 0, W, H); o2.globalCompositeOperation = 'source-over';
}
