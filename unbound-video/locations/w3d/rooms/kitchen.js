// The family kitchen. Day: morning light through the back window (the lunchbox note). Night (kitchen_night.js):
// 2 a.m., one warm lamp over the counter, blue window (Mum and the pickle jar). Counter + cupboards along the back
// wall, fridge on the left, a small table with two chairs front right. Open floor in the middle.
import { lights } from '../kit.js';

export const camera = { pos: [0, 1.5, 4.6], at: [0, 1.1, -3.0], fov: 52 };
export const time = 'day';

export function build(k, o = {}) {
  const night = !!o.night;
  const { THREE, box, cyl, ball, plane, paint, planks, tex } = k;
  k.room({ xL: -3.4, xR: 3.4, zB: -3.2, zF: 5.0, h: 2.7, wall: '#ffffff', wallMap: paint('#e3cfa6', '#c9b084', [2, 1], 31),
    side: '#ffffff', sideMap: paint('#dcc7a0', '#c2aa80', [3, 1], 9), floor: '#ffffff', floorMap: planks(['#b98a5e', '#a97b52', '#c29466'], [3, 5]),
    ceiling: '#efe8da' });
  const r = k.R.room;
  // back window over the sink
  const sky = tex(256, 160, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h);
    if (night) { gr.addColorStop(0, '#0f1a33'); gr.addColorStop(1, '#22345a'); } else { gr.addColorStop(0, '#78b2dc'); gr.addColorStop(1, '#cfe4ee'); }
    g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = night ? '#16243f' : '#6d8f5f'; [[40, 150, 50], [140, 160, 60], [230, 150, 45]].forEach(([x, y, rr]) => { g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); });
    if (night) { g.fillStyle = '#f3ecd0'; g.beginPath(); g.arc(200, 40, 12, 0, 7); g.fill(); } });
  plane(1.6, 1.0, new THREE.MeshBasicMaterial({ map: sky }), 0.3, 1.75, r.zB + 0.01);
  box(1.7, 0.06, 0.08, '#f4efe6', 0.3, 2.27, r.zB + 0.04, false); box(1.7, 0.06, 0.08, '#f4efe6', 0.3, 1.23, r.zB + 0.04, false); box(0.06, 1.05, 0.08, '#f4efe6', 0.3, 1.75, r.zB + 0.04, false);
  // tiles behind the counter
  plane(6.8, 0.55, k.M('#ffffff', { map: tex(128, 32, (g, w, h) => { g.fillStyle = '#e8eef0'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(80,100,110,0.3)'; g.lineWidth = 2; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 16, 0); g.lineTo(i * 16, h); g.stroke(); } g.beginPath(); g.moveTo(0, 16); g.lineTo(w, 16); g.stroke(); }, [6, 1]) }), 0, 1.2, r.zB + 0.008);
  // counter run with cupboards, sink, kettle, wall cupboards
  k.furniture('counter', { pad: 0.05 }, () => {
    box(5.0, 0.88, 0.62, '#5f8a7a', 0.4, 0.44, r.zB + 0.33); box(5.1, 0.05, 0.68, '#e9e1d0', 0.4, 0.905, r.zB + 0.35);
    for (let i = 0; i < 6; i++) box(0.02, 0.7, 0.02, '#3f6355', -1.65 + i * 0.82, 0.45, r.zB + 0.65, false);
    box(0.7, 0.04, 0.4, '#b9bec4', 0.3, 0.93, r.zB + 0.33, false);                                    // sink
    cyl(0.09, 0.1, 0.2, '#c9563c', -1.3, 1.03, r.zB + 0.3); cyl(0.07, 0.07, 0.14, '#3f6fa0', 1.6, 1.0, r.zB + 0.3);   // kettle, tin
  });
  for (const x of [-1.6, -0.75, 1.35, 2.2]) box(0.8, 0.62, 0.34, '#6d9888', x, 2.15, r.zB + 0.18);
  // o.tv (what-if-smarter 2026-12-10): a small TV on the right end of the counter, screen on (the news). Off by default.
  if (o.tv) k.furniture('tv', { pad: 0.02, block: false }, () => {
    box(0.62, 0.42, 0.12, '#24262c', 2.3, 1.16, r.zB + 0.3); box(0.18, 0.04, 0.16, '#24262c', 2.3, 0.94, r.zB + 0.3); box(0.06, 0.06, 0.06, '#24262c', 2.3, 0.97, r.zB + 0.3, false);
    plane(0.54, 0.34, new THREE.MeshBasicMaterial({ map: tex(128, 80, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#3f7fc4'); gr.addColorStop(1, '#2a4f86'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = '#f3efe6'; g.beginPath(); g.arc(64, 40, 14, 0, 7); g.fill(); g.fillRect(46, 52, 36, 28); g.fillStyle = '#d6304a'; g.fillRect(0, 62, w, 12); g.fillStyle = '#f3efe6'; g.fillRect(6, 65, 60, 6); }) }), 2.3, 1.16, r.zB + 0.362);
  });
  // fridge on the left
  k.furniture('fridge', { pad: 0.05 }, () => { box(0.8, 1.9, 0.7, '#eef0f2', r.xL + 0.45, 0.95, -2.2); box(0.04, 0.4, 0.04, '#9aa0a8', r.xL + 0.84, 1.25, -1.95, false);
    box(0.82, 0.02, 0.02, '#c9ccd1', r.xL + 0.45, 1.3, -1.85, false);
    [['#e2b04a', 1.55], ['#7aa65a', 1.1], ['#f3efe4', 0.8]].forEach(([c, y]) => box(0.02, 0.14, 0.12, c, r.xL + 0.86, y, -2.25, false)); });   // magnets + notes
  // small table + two chairs front right
  k.furniture('table', { pad: 0.05 }, () => {
    cyl(0.55, 0.55, 0.05, '#c9a272', 1.9, 0.74, 1.4); cyl(0.06, 0.1, 0.72, '#7a5a3e', 1.9, 0.36, 1.4);
    if (!night && !o.noLunchbox) box(0.3, 0.1, 0.2, '#4f8fc9', 1.8, 0.8, 1.35);                                         // the lunchbox
    else if (!o.noNote) box(0.28, 0.01, 0.2, '#f3efe4', 2.1, 0.775, 1.55);   // a note (v5: no pickle jar on the table)
  });
  for (const [x, z] of [[1.05, 1.5], [2.75, 1.3]]) k.furniture('chair' + x, Object.assign({ pad: 0.03, seat: 0.485 }, o.movChair && x === 1.05 ? { movable: true } : {}), () => { box(0.42, 0.05, 0.42, '#a97b52', x, 0.46, z); box(0.42, 0.5, 0.05, '#a97b52', x + (x < 1.9 ? -0.19 : 0.19) * 0, 0.73, z - 0.19); for (const dx of [-0.18, 0.18]) for (const dz of [-0.18, 0.18]) box(0.04, 0.45, 0.04, '#7a5a3e', x + dx, 0.22, z + dz); });
  // door to the hall on the right wall
  k.door({ id: 'doorRight', wall: 'right', a0: -2.4, a1: -1.3, h: 2.1, frame: '#f4efe6', dark: night ? '#0b0d14' : '#3a3230' });
  // the back door on the left wall (v5, c06: "the key won't turn"): closed leaf, a frosted pane, the key in its lock
  if (night) { const bz0 = -1.72, bz1 = -0.72, bh = 2.05, bm = (bz0 + bz1) / 2;
    k.door({ id: 'backDoor', wall: 'left', a0: bz0, a1: bz1, h: bh, frame: '#f4efe6', dark: '#0b0d14' });
    box(0.05, bh - 0.02, bz1 - bz0 - 0.02, '#3f6355', r.xL + 0.04, bh / 2, bm);
    plane(0.55, 0.7, new THREE.MeshBasicMaterial({ color: '#1c2b4c' }), r.xL + 0.075, 1.5, bm, Math.PI / 2);
    box(0.05, 0.12, 0.08, '#b9bec4', r.xL + 0.08, 1.0, bz1 - 0.15, false); box(0.04, 0.07, 0.03, '#d8b04a', r.xL + 0.1, 1.0, bz1 - 0.27, false);
    k.mark('backDoor', r.xL + 0.8, bm + 0.1); }
  // lamp over the counter (the only light at night)
  cyl(0.18, 0.28, 0.2, '#e2b04a', -0.6, 2.35, -1.6); cyl(0.01, 0.01, 0.3, '#3a3230', -0.6, 2.55, -1.6, false);
  if (night) { const lamp = new THREE.PointLight('#ffcf8a', 2.6, 7, 1.4); lamp.position.set(-0.6, 2.1, -1.6); lamp.castShadow = true; k.S.add(lamp);
    ball(0.1, new THREE.MeshBasicMaterial({ color: '#fff1c8' }), -0.6, 2.24, -1.6, false); }

  // ---- marks ----
  k.mark('counter', 0.3, r.zB + 1.1); k.mark('counterLeft', -1.3, r.zB + 1.1); k.mark('fridge', r.xL + 1.3, -1.6);
  k.mark('centre', 0, -0.2); k.mark('left', -1.3, 0.4); k.mark('right', 1.0, -0.2); k.mark('front', -0.2, 1.8);
  k.mark('tableLeft', 1.05, 1.5); k.mark('tableRight', 2.75, 1.3); k.mark('frontLeft', -1.6, 1.9);

  if (night) lights(k.S, { sunPos: [0.3, 3, -6], sunAt: [0, 0, 2], sun: '#8aa6d8', sunI: 0.35, hemi: 0.45, sky: '#3a4a72', ground: '#2a2230', fill: '#4a5a8a', fillI: 0.2 });
  else lights(k.S, { sunPos: [0.3, 4, -7], sunAt: [0, 0, 2], sunI: 1.25, hemi: 0.42, sky: '#f2ecdf', ground: '#8a6a4e' });
}

export function post(o2, W, H) {
  o2.globalCompositeOperation = 'multiply';
  const g = o2.createRadialGradient(W * 0.5, H * 0.5, W * 0.3, W * 0.5, H * 0.5, W * 0.8); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(150,140,150,1)');
  o2.fillStyle = g; o2.fillRect(0, 0, W, H); o2.globalCompositeOperation = 'source-over';
}
