// what-if-smarter (2026-12-10) c10: the bakery from the high street. A corner shop: the shopfront faces the camera
// (green frame, striped awning, a sign with a loaf on it), a BIG window you see in through (the counter inside, lit
// warm: shopCounter; Dad behind it), the glass door on the right; the building ends at a corner on the right and the
// pavement runs on round it (the queue "goes round the corner": marks queue1..queue9). Near the camera: the kerb and
// the road edge (c10 "you sit down on the kerb"). Daylight.
import { lights } from '../kit.js';

export const camera = { pos: [-0.6, 1.5, 8.4], at: [0.3, 1.45, -3.0], fov: 54 };
export const time = 'day';

export function build(k) {
  const { THREE, M, box, cyl, ball, plane, tex } = k;
  const sky = tex(512, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#6a5aa8'); gr.addColorStop(0.45, '#e58aa0'); gr.addColorStop(0.8, '#f8b878'); gr.addColorStop(1, '#ffe0a8'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.75)'; [[90, 50, 30], [126, 44, 24], [330, 40, 36], [372, 34, 26]].forEach(([x, y, rr]) => { g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); }); });
  const slabs = tex(128, 128, (g, w, h) => { g.fillStyle = '#c9cbcc'; g.fillRect(0, 0, w, h); g.fillStyle = '#aeb2b6'; for (let i = 0; i <= 2; i++) { g.fillRect(i * 64, 0, 2, h); g.fillRect(0, i * 64, w, 2); } }, [20, 18]);
  k.room({ xL: -12, xR: 14, zB: -16, zF: 11, h: 12, wall: '#ffffff', wallMap: sky, side: '#ffffff', sideMap: sky, floor: '#ffffff', floorMap: slabs, ceiling: '#6a5aa8' });
  const r = k.R.room;
  const FZ = -2.4;                       // the shopfront line
  const KZ = 3.4;                        // the kerb (road from here to the camera)
  // ---- road + kerb at the front ----
  const asphalt = tex(256, 256, (g, w, h) => { g.fillStyle = '#3b4252'; g.fillRect(0, 0, w, h); let s = 5; for (let i = 0; i < 1600; i++) { s = (s * 16807) % 2147483647; g.fillStyle = s % 2 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.06)'; g.fillRect(s % w, (s >> 8) % h, 2, 2); } }, [10, 4]);
  plane(r.xR - r.xL, 11 - KZ, M('#ffffff', { map: asphalt }), (r.xL + r.xR) / 2, 0.02, (KZ + 11) / 2, 0, -Math.PI / 2);
  box(r.xR - r.xL, 0.14, 0.22, '#e4e2dc', (r.xL + r.xR) / 2, 0.07, KZ, false);
  plane(r.xR - r.xL, 0.1, new THREE.MeshBasicMaterial({ color: '#e2c24a' }), (r.xL + r.xR) / 2, 0.03, KZ + 0.4, 0, -Math.PI / 2);
  // ---- the buildings: the bakery (x -3.2 .. 3.6) between neighbours on the left; the corner at x 3.6 ----
  const brick = tex(128, 128, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,0.16)'; for (let y = 0; y < h; y += 8) { g.fillRect(0, y, w, 1); for (let x = (y / 8 % 2) * 8; x < w; x += 16) g.fillRect(x, y, 1, 8); } }, [3, 3]);
  const BX0 = -3.2, BX1 = 3.6, BH = 6.4;
  // the upper floors + the side wall round the corner (solid furniture: nobody walks into them)
  k.furniture('bakeryUpper', { occlude: false, block: false }, () => {
    box(BX1 - BX0, BH - 2.9, 0.3, M('#e7a98c', { map: brick }), (BX0 + BX1) / 2, 2.9 + (BH - 2.9) / 2, FZ - 0.15);
    for (const x of [-1.8, 0.2, 2.2]) { plane(0.9, 1.1, new THREE.MeshBasicMaterial({ color: '#3f5361' }), x, 4.6, FZ + 0.01); box(1.0, 0.07, 0.1, '#ece6da', x, 3.99, FZ + 0.05, false); }
  });
  // the side wall and the roof are their own pieces: inside one box with the front wall they made the whole shop floor
  // "inside furniture", and Dad behind the counter was pushed out onto the pavement (owner 2026-12-11)
  k.furniture('bakerySide', { occlude: false }, () => box(0.3, BH, 9.0, M('#e7a98c', { map: brick }), BX1 + 0.15, BH / 2, FZ - 4.5));   // the side wall down the side street (the corner)
  k.furniture('bakeryRoof', { occlude: false, block: false }, () => box(BX1 - BX0 + 0.3, 0.2, 9.3, '#6a6470', (BX0 + BX1) / 2 + 0.15, BH + 0.1, FZ - 4.6));
  for (const [x0, x1, c] of [[-11.5, -7.4, '#7fb0b8'], [-7.4, BX0, '#b39cd0']]) k.furniture('neighbour' + Math.round(x0), { occlude: false }, () => {
    box(x1 - x0, BH, 0.3, M(c, { map: brick }), (x0 + x1) / 2, BH / 2, FZ - 0.15);
    plane(x1 - x0 - 1.0, 1.6, new THREE.MeshBasicMaterial({ color: '#27333c' }), (x0 + x1) / 2, 1.5, FZ + 0.01);
    plane(x1 - x0 - 0.6, 0.5, new THREE.MeshBasicMaterial({ color: c === '#7fb0b8' ? '#3f6fa0' : '#7a3a5a' }), (x0 + x1) / 2, 2.6, FZ + 0.01);
    for (const x of [x0 + 1.0, x1 - 1.0]) plane(0.9, 1.1, new THREE.MeshBasicMaterial({ color: '#3f5361' }), x, 4.6, FZ + 0.01); });
  // the shop inside, seen through the window: a back wall, warm light, the counter with bread + the till
  plane(BX1 - BX0, 2.9, M('#f2dcb8'), (BX0 + BX1) / 2, 1.45, FZ - 3.0);
  for (const s of [BX0, BX1]) plane(3.0, 2.9, M('#eed6ae'), s + (s === BX0 ? 0.01 : -0.01), 1.45, FZ - 1.5, s === BX0 ? Math.PI / 2 : -Math.PI / 2);
  plane(BX1 - BX0, 3.0, M('#e9dfcc'), (BX0 + BX1) / 2, 2.9, FZ - 1.5, 0, Math.PI / 2);
  for (const x of [-2.4, -0.2, 2.0]) box(0.05, 1.9, 0.3, '#9a6a42', x, 0.95, FZ - 2.8, false);
  for (let j = 0; j < 3; j++) { box(4.4, 0.04, 0.3, '#9a6a42', -0.2, 0.9 + j * 0.45, FZ - 2.8, false); for (let i = 0; i < 9; i++) { const m = ball(0.12, ['#c98a45', '#b8773a', '#dba25e'][(i + j) % 3], -2.0 + i * 0.45, 1.0 + j * 0.45, FZ - 2.8, false); m.scale.set(1.4, 0.65, 0.85); } }
  k.furniture('shopCounter', { pad: 0.05, occlude: true }, () => { box(4.0, 0.72, 0.7, '#c98a55', -0.4, 0.36, FZ - 1.7); box(4.1, 0.05, 0.76, '#f2e8d4', -0.4, 0.745, FZ - 1.7);   // lowered 0.95 -> 0.72 (owner 2026-12-11: Dad must show at the counter, not only his head)
    box(0.45, 0.18, 0.36, '#3a3d44', 1.2, 0.86, FZ - 1.7); box(0.36, 0.24, 0.04, '#2a2c32', 1.2, 1.07, FZ - 1.8);
    for (let i = 0; i < 4; i++) { const m = ball(0.12, '#c98a45', -1.8 + i * 0.4, 0.83, FZ - 1.7, false); m.scale.set(1.4, 0.65, 0.85); } });
  const warm = new THREE.PointLight('#ffd9a0', 1.6, 6, 1.4); warm.position.set(-0.4, 2.4, FZ - 1.2); k.S.add(warm);
  // ---- the shopfront: green frame, the big window (x BX0+0.2 .. 1.7), the glass door (2.0 .. 3.1) ----
  const green = '#2f5f4a', WX0 = BX0 + 0.25, WX1 = 1.75, DX0 = 2.05, DX1 = 3.2;
  // owner 2026-12-11: Dad at the counter must be seen THROUGH the window (the glass is skipped in the cut-out masks:
  // locations/w3d/render.html), the riser and the bars still in front of him
  k.furniture('shopWindow', { occlude: true, block: true, pad: 0.02 }, () => {
    box(WX1 - WX0, 0.6, 0.2, green, (WX0 + WX1) / 2, 0.3, FZ);                                  // stall riser under the window
    const glass = M('#dff1f7', { transparent: true, opacity: 0.18 }); plane(WX1 - WX0, 1.95, glass, (WX0 + WX1) / 2, 1.6, FZ + 0.02);
    for (const x of [WX0, (WX0 + WX1) / 2, WX1]) box(0.09, 2.0, 0.1, green, x, 1.6, FZ + 0.03, false);
    box(WX1 - WX0 + 0.1, 0.09, 0.1, green, (WX0 + WX1) / 2, 2.6, FZ + 0.03, false); box(WX1 - WX0 + 0.1, 0.09, 0.12, green, (WX0 + WX1) / 2, 0.62, FZ + 0.04, false);
  });
  k.furniture('shopDoor', { occlude: false, block: false }, () => {
    const glass = M('#dff1f7', { transparent: true, opacity: 0.25 }); plane(DX1 - DX0 - 0.14, 2.2, glass, (DX0 + DX1) / 2, 1.15, FZ + 0.02);
    for (const x of [DX0, DX1]) box(0.09, 2.36, 0.1, green, x, 1.18, FZ + 0.03, false); box(DX1 - DX0, 0.1, 0.1, green, (DX0 + DX1) / 2, 2.31, FZ + 0.03, false);
    box(DX1 - DX0 - 0.1, 0.14, 0.06, green, (DX0 + DX1) / 2, 0.08, FZ + 0.03, false); box(0.04, 0.3, 0.04, '#c9a050', DX1 - 0.07, 1.1, FZ + 0.1, false);
  });
  box(BX1 - BX0, 0.3, 0.14, green, (BX0 + BX1) / 2, 2.75, FZ + 0.05, false);   // the fascia under the sign
  // the sign: a loaf + BAKERY
  const sign = tex(512, 96, (g, w, h) => { g.fillStyle = '#2f5f4a'; g.fillRect(0, 0, w, h); g.fillStyle = '#f2e3c0'; g.font = 'bold 58px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('BAKERY', w / 2 + 30, h / 2 + 3);
    g.fillStyle = '#dba25e'; g.beginPath(); g.ellipse(86, h / 2, 46, 22, 0, 0, 7); g.fill(); g.strokeStyle = '#8a5a2a'; g.lineWidth = 4; for (const x of [66, 86, 106]) { g.beginPath(); g.moveTo(x - 8, h / 2 - 12); g.lineTo(x + 8, h / 2 + 12); g.stroke(); } });
  plane(BX1 - BX0 - 0.4, 0.62, new THREE.MeshBasicMaterial({ map: sign }), (BX0 + BX1) / 2, 3.35, FZ + 0.02);
  // striped awning over the window
  const stripes = tex(128, 32, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f3efe6' : '#3f7d5a'; g.fillRect(i * 16, 0, 16, h); } }, [6, 1]);
  { const a = plane(WX1 - WX0 + 0.3, 1.0, M('#ffffff', { map: stripes }), (WX0 + WX1) / 2, 2.62, FZ + 0.42, 0, -0.95); a.castShadow = true; }
  // across the side street (right): a row of shops facing the camera, so the corner has somewhere to go
  [['#8fc4ae', 6.4], ['#f0cf86', 9.6], ['#8aa8d6', 12.8]].forEach(([c, x], i) => k.furniture('farShop' + i, { occlude: false }, () => {
    box(3.2, 5.2, 2.0, M(c, { map: brick }), x, 2.6, -10.0); plane(2.2, 1.5, new THREE.MeshBasicMaterial({ color: '#27333c' }), x, 1.4, -8.99);
    plane(2.8, 0.45, new THREE.MeshBasicMaterial({ color: ['#3f6fa0', '#7a3a5a', '#3f7d5a'][i] }), x, 2.5, -8.99);
    for (const dx of [-0.8, 0.8]) plane(0.8, 1.0, new THREE.MeshBasicMaterial({ color: '#3f5361' }), x + dx, 4.0, -8.99); }));
  // A-board on the pavement + a bin + a bench by the corner
  k.furniture('aBoard', { pad: 0.04 }, () => { const b1 = box(0.6, 0.9, 0.04, '#2f3b33', -2.4, 0.45, FZ + 1.25); b1.rotation.x = 0.18; const b2 = box(0.6, 0.9, 0.04, '#2f3b33', -2.4, 0.45, FZ + 1.55); b2.rotation.x = -0.18;
    ball(0.1, '#dba25e', -2.4, 0.6, FZ + 1.6, false).scale.set(1.4, 0.65, 0.3); });
  k.furniture('bin', { pad: 0.04 }, () => { cyl(0.24, 0.2, 0.8, '#3a3d44', 4.7, 0.4, KZ - 0.6); });
  // a street lamp
  k.furniture('lamp', { pad: 0.04 }, () => { cyl(0.06, 0.08, 4.6, '#3a3d44', -5.0, 2.3, KZ - 0.4); box(0.36, 0.14, 0.26, '#2d3036', -5.0, 4.6, KZ - 0.8); box(0.1, 0.08, 0.5, '#3a3d44', -5.0, 4.62, KZ - 0.6, false); });

  // ---- marks ----
  k.mark('kerb', 0.2, KZ - 0.35); k.mark('kerbLeft', -1.8, KZ - 0.35); k.mark('door', (DX0 + DX1) / 2, FZ + 0.8); k.mark('window', (WX0 + WX1) / 2, FZ + 1.0);
  k.mark('behindCounter', -0.4, FZ - 2.3); k.mark('pavement', -0.6, FZ + 2.2); k.mark('centre', 0.4, FZ + 2.6); k.mark('front', -0.4, KZ - 1.0);
  // the queue: from the door along the front, then round the corner down the side street
  [[2.6, FZ + 0.9], [3.4, FZ + 1.4], [4.2, FZ + 1.4], [4.5, FZ + 0.5], [4.5, FZ - 0.4], [4.5, FZ - 1.3], [4.5, FZ - 2.2], [4.5, FZ - 3.1], [4.5, FZ - 4.0]].forEach(([x, z], i) => k.mark('queue' + (i + 1), x, z));
  k.mark('corner', 4.4, FZ + 1.2);
  // c10: Mike, then Dad, sit on the kerb (a seat the kerb's height, so nobody sits on nothing)
  k.furniture('kerbSeat', { pad: 0, block: false, occlude: false, seat: 0.16 }, () => box(4.0, 0.16, 0.26, '#e4e2dc', -0.8, 0.08, KZ, false));
  k.mark('kerbSitL', -1.4, KZ + 0.12); k.mark('kerbSitR', -0.5, KZ + 0.12);
  lights(k.S, { sunPos: [-12, 4, 7], sunAt: [1, 0, -2], sun: '#ffb877', sunI: 2.6, hemi: 0.42, sky: '#a898e0', ground: '#4a3a5e', fillI: 0.1 });
}

export function post(o2, W, H) {
  o2.globalCompositeOperation = 'multiply';
  const g = o2.createRadialGradient(W * 0.5, H * 0.55, W * 0.3, W * 0.5, H * 0.5, W * 0.85); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(190,190,200,1)');
  o2.fillStyle = g; o2.fillRect(0, 0, W, H); o2.globalCompositeOperation = 'source-over';
}
