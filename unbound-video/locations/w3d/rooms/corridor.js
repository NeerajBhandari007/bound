// School corridor, morning. Seen down its length: lockers along both walls, a classroom door in each wall, windows
// high on the back wall, notice boards (no readable text). Open floor down the middle, where people walk and stand.
import { lights } from '../kit.js';

export const camera = { pos: [0, 1.5, 5.2], at: [0, 1.15, -6.0], fov: 50 };
export const time = 'day';

export function build(k) {
  const { THREE, M, box, cyl, ball, plane, paint, planks, tex } = k;
  k.room({ xL: -3.0, xR: 3.0, zB: -7.5, zF: 6.0, h: 3.0, wall: '#ffffff', wallMap: paint('#e6e0cf', '#c8bfa6', [2, 1], 41),
    side: '#ffffff', sideMap: paint('#e2dbc8', '#c4ba9f', [4, 1], 13), floor: '#ffffff',
    floorMap: tex(256, 256, (g, w, h) => { const c = ['#c9c2b0', '#b9b2a0']; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = c[(i + j) % 2]; g.fillRect(i * 64, j * 64, 64, 64); } g.strokeStyle = 'rgba(60,50,40,0.25)'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); } }, [6, 14]),
    ceiling: '#e8e4da' });
  const r = k.R.room;
  // back wall: a wide window band showing the yard
  const yard = tex(512, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#a3c6de'); gr.addColorStop(1, '#d5e5e8'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#6d8f5f'; [[60, 200, 70], [200, 190, 90], [360, 205, 80], [480, 195, 60]].forEach(([x, y, rr]) => { g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); }); });
  plane(4.4, 1.2, new THREE.MeshBasicMaterial({ map: yard }), 0, 2.1, r.zB + 0.01);
  box(4.6, 0.07, 0.08, '#e9e3d6', 0, 2.72, r.zB + 0.04); box(4.6, 0.07, 0.08, '#e9e3d6', 0, 1.48, r.zB + 0.04);
  for (const x of [-2.2, -0.73, 0.73, 2.2]) box(0.07, 1.25, 0.08, '#e9e3d6', x, 2.1, r.zB + 0.04);
  // a lower wall stripe along both sides
  for (const s of [-1, 1]) box(0.03, 0.12, 13.4, '#4f7a8f', s * 3.0 - s * 0.016, 1.0, -0.75, false);

  // ---- lockers along both walls (furniture: block the strip by the wall; tall, so they occlude) ----
  const cols = ['#4f7a8f', '#5a8799'];
  const lockerRun = (id, s, z0, z1) => k.furniture(id, { pad: 0.04 }, () => {
    const x = s * (3.0 - 0.22), n = Math.round((z1 - z0) / 0.42);
    for (let i = 0; i < n; i++) { const z = z0 + (i + 0.5) * (z1 - z0) / n;
      box(0.42, 1.8, 0.4, cols[i % 2], x, 0.9, z);
      box(0.02, 0.22, 0.26, '#3c5e6e', x - s * 0.215, 1.55, z, false);               // vents
      box(0.02, 0.05, 0.05, '#c9c9c9', x - s * 0.215, 1.05, z + 0.12, false); }        // handle
    box(0.46, 0.05, z1 - z0, '#3c5e6e', x, 1.83, (z0 + z1) / 2, false);
  });
  lockerRun('lockersL1', -1, -7.3, -3.4); lockerRun('lockersL2', -1, -1.6, 2.6);
  lockerRun('lockersR1', 1, -7.3, -5.0); lockerRun('lockersR2', 1, -3.2, 2.6);
  // classroom doors in the gaps
  k.door({ id: 'doorLeft', wall: 'left', a0: -3.2, a1: -1.9, h: 2.2, frame: '#8a6a4e', dark: '#20232c' });
  k.door({ id: 'doorRight', wall: 'right', a0: -4.8, a1: -3.5, h: 2.2, frame: '#8a6a4e', dark: '#20232c' });
  // notice boards above the lockers (plain papers)
  for (const [s, z] of [[-1, 0.5], [1, -1.0]]) { box(0.03, 0.6, 1.2, '#b98d5f', s * 2.98, 2.35, z, false);
    [[-0.3, 0.06, '#f3efe4'], [0.05, -0.08, '#e9dcb8'], [0.35, 0.08, '#dfe7ea']].forEach(([dz, dy, c]) => box(0.01, 0.3, 0.24, c, s * 2.96, 2.35 + dy, z + dz, false)); }
  // ceiling lights down the corridor
  for (let z = -6.5; z < 5; z += 2.4) { box(0.5, 0.05, 1.2, '#d9d6cf', 0, r.h - 0.03, z, true); plane(0.42, 1.1, new THREE.MeshBasicMaterial({ color: '#fbf8ef' }), 0, r.h - 0.06, z, 0, Math.PI / 2); }
  // a bin by the right lockers
  cyl(0.18, 0.15, 0.5, '#5f6b78', 2.55, 0.25, -2.6);

  // ---- marks ----
  k.mark('back', 0, -5.2); k.mark('farLeft', -1.9, -4.6); k.mark('farRight', 1.9, -4.2);
  k.mark('centre', 0, -1.0); k.mark('lockerLeft', -2.15, 0.2); k.mark('lockerRight', 2.15, -0.4);
  k.mark('left', -1.2, -0.6); k.mark('right', 1.2, -0.8); k.mark('front', 0, 1.6);
  k.mark('frontLeft', -1.7, 2.0); k.mark('frontRight', 1.8, 1.6);
  k.mark('midLeft', -1.6, -2.4); k.mark('midRight', 1.7, -2.0);

  lights(k.S, { sunPos: [0, 5, -9], sunAt: [0, 0, 2], sunI: 0.7, hemi: 1.15, sky: '#e6edf5', ground: '#8a7f6a' });
}

export function post(o2, W, H) {
  o2.globalCompositeOperation = 'multiply';
  const g = o2.createRadialGradient(W * 0.5, H * 0.5, W * 0.3, W * 0.5, H * 0.5, W * 0.8); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(150,140,150,1)');
  o2.fillStyle = g; o2.fillRect(0, 0, W, H); o2.globalCompositeOperation = 'source-over';
}
