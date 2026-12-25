// Your bedroom at night (testing the power): bed on the left with the shoebox under it, desk + lamp under the window
// at the back, a tall mirror on the right wall, posters (no readable text). Open floor in the middle.
import { lights } from '../kit.js';

export const camera = { pos: [0, 1.45, 4.2], at: [0, 1.05, -3.0], fov: 52 };
export const time = 'night';

export function build(k, o = {}) {
  const day = !!o.day;   // bedroom_day.js (owner 2026-12-09: "Monday morning outside is still dark")
  const { THREE, box, cyl, ball, plane, paint, planks, tex } = k;
  k.room({ xL: -3.0, xR: 3.0, zB: -2.8, zF: 4.6, h: 2.6, wall: '#ffffff', wallMap: paint('#8fa6c4', '#6f86a6', [2, 1], 17),
    side: '#ffffff', sideMap: paint('#89a0be', '#6a809f', [3, 1], 5), floor: '#ffffff', floorMap: planks(['#9c7652', '#8d6946', '#a98058'], [3, 4]),
    ceiling: '#c9cfdb' });
  const r = k.R.room;
  // window at the back: night sky, moon
  const sky = tex(256, 160, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h);
    if (day) { gr.addColorStop(0, '#78b2dc'); gr.addColorStop(1, '#cfe4ee'); } else { gr.addColorStop(0, '#0d1630'); gr.addColorStop(1, '#25386a'); }
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    if (!day) { g.fillStyle = '#f3ecd0'; g.beginPath(); g.arc(190, 45, 14, 0, 7); g.fill(); g.fillStyle = '#fff'; [[30, 30], [80, 60], [120, 25], [230, 90]].forEach(([x, y]) => g.fillRect(x, y, 2, 2)); }
    g.fillStyle = day ? '#6d8f5f' : '#121c38'; [[30, 160, 60], [150, 170, 70], [250, 160, 50]].forEach(([x, y, rr]) => { g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); }); });
  plane(1.5, 1.0, new THREE.MeshBasicMaterial({ map: sky }), 0.6, 1.65, r.zB + 0.01);
  box(1.6, 0.06, 0.08, '#e9e3d6', 0.6, 2.17, r.zB + 0.04, false); box(1.6, 0.06, 0.08, '#e9e3d6', 0.6, 1.13, r.zB + 0.04, false); box(0.06, 1.05, 0.08, '#e9e3d6', 0.6, 1.65, r.zB + 0.04, false);
  // posters (shapes only)
  box(0.7, 0.9, 0.02, '#e2b04a', -1.3, 1.75, r.zB + 0.02, false); ball(0.18, '#c9563c', -1.3, 1.85, r.zB + 0.04, false);
  plane(0.6, 0.8, k.M('#4f8a5a'), r.xL + 0.01, 1.7, 0.6, Math.PI / 2);
  // bed on the left wall, duvet, pillow; the shoebox under it
  k.furniture('bed', { pad: 0.05, seat: 0.58 }, () => {
    box(1.0, 0.35, 2.0, '#7a5a3e', r.xL + 0.55, 0.18, -1.2); box(0.96, 0.18, 1.9, '#e9e3d6', r.xL + 0.55, 0.44, -1.2);
    box(0.98, 0.12, 1.4, '#c9563c', r.xL + 0.55, 0.56, -0.95); box(0.6, 0.12, 0.35, '#f3efe4', r.xL + 0.55, 0.58, -1.95);
    box(1.0, 0.7, 0.06, '#7a5a3e', r.xL + 0.55, 0.5, -2.2);
    box(0.36, 0.14, 0.24, '#d8c39a', r.xL + 0.95, 0.07, -0.6);                                          // shoebox
  });
  // desk under the window with a lamp and books
  k.furniture('desk', { pad: 0.05 }, () => {
    box(1.4, 0.05, 0.6, '#c9a272', 0.6, 0.74, r.zB + 0.35); for (const dx of [-0.65, 0.65]) box(0.05, 0.72, 0.55, '#a07a52', 0.6 + dx, 0.36, r.zB + 0.35);
    cyl(0.12, 0.16, 0.18, '#e2b04a', 1.1, 0.855, r.zB + 0.3);   // lamp stands on the desk top (0.765) box(0.3, 0.12, 0.2, '#4f8fc9', 0.3, 0.82, r.zB + 0.3);
  });
  // desk chair on four legs (gate 3 structure check: it floated); a seat for seatOn ("chair", top 0.485)
  k.furniture('chair', { pad: 0.02, seat: 0.485 }, () => {
    box(0.45, 0.05, 0.45, '#3f6fa0', 0.6, 0.46, r.zB + 0.95); box(0.45, 0.45, 0.05, '#3f6fa0', 0.6, 0.7, r.zB + 0.73);   // backrest on the desk side: the chair is turned to face the room
    for (const [dx, dz] of [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]]) box(0.04, 0.435, 0.04, '#2b2f3a', 0.6 + dx, 0.2175, r.zB + 0.95 + dz);
  });
  // tall mirror on the right wall
  k.furniture('mirror', { pad: 0.04, block: false }, () => { box(0.06, 1.6, 0.7, '#7a5a3e', r.xR - 0.05, 1.0, -0.6);
    plane(0.6, 1.5, new THREE.MeshBasicMaterial({ color: '#b9cbe0' }), r.xR - 0.09, 1.0, -0.6, -Math.PI / 2).userData.mirror = true; });
  k.door({ id: 'doorRight', wall: 'right', a0: -2.5, a1: -1.5, h: 2.05, frame: '#e9e3d6', dark: '#0b0d14' });
  // desk lamp light
  if (!day) { const lamp = new THREE.PointLight('#ffcf8a', 2.2, 6, 1.4); lamp.position.set(1.1, 1.3, r.zB + 0.5); lamp.castShadow = true; k.S.add(lamp); }

  // ---- marks ----
  k.mark('bedSide', r.xL + 1.35, -0.6); k.mark('desk', 0.6, r.zB + 1.2); k.mark('mirror', r.xR - 0.75, -0.6);
  k.mark('centre', 0, 0.2); k.mark('left', -1.2, 0.8); k.mark('right', 1.2, 0.6); k.mark('front', 0, 1.6); k.mark('frontRight', 1.5, 1.7);

  if (day) lights(k.S, { sunPos: [0.6, 4, -7], sunAt: [0, 0, 2], sunI: 1.25, hemi: 0.42, sky: '#f2ecdf', ground: '#8a6a4e' });   // morning sun through the window, as the day kitchen
  else lights(k.S, { sunPos: [0.6, 3, -6], sunAt: [0, 0, 2], sun: '#8aa6d8', sunI: 0.45, hemi: 0.55, sky: '#4a5a86', ground: '#2a2230', fill: '#5a6a9a', fillI: 0.25 });
}

export function post(o2, W, H) {
  o2.globalCompositeOperation = 'multiply';
  const g = o2.createRadialGradient(W * 0.5, H * 0.5, W * 0.3, W * 0.5, H * 0.5, W * 0.8); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(140,135,155,1)');
  o2.fillStyle = g; o2.fillRect(0, 0, W, H); o2.globalCompositeOperation = 'source-over';
}
