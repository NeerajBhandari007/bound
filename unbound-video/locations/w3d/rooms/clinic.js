// what-if-smarter (2026-12-10) c03: the small clinic room where the teachers are tested in private. White and plain:
// a desk with a computer and a chair each side (the nurse behind it, the patient in front), an exam couch on the
// left wall, a cabinet, a window with blinds on the right wall, a hand-wash sink, the door in the left wall front.
import { lights } from '../kit.js';

export const camera = { pos: [0, 1.5, 4.6], at: [0.1, 1.1, -3.0], fov: 52 };
export const time = 'day';

export function build(k) {
  const { THREE, M, box, cyl, ball, plane, paint, tex } = k;
  k.room({ xL: -3.2, xR: 3.2, zB: -3.0, zF: 5.0, h: 2.7, wall: '#ffffff', wallMap: paint('#b8e2d2', '#97cdb8', [2, 1], 19),
    side: '#ffffff', sideMap: paint('#afdcca', '#8cc5ae', [3, 1], 2), floor: '#ffffff',
    floorMap: tex(256, 256, (g, w, h) => { g.fillStyle = '#2f665b'; g.fillRect(0, 0, w, h); let s = 3; for (let i = 0; i < 700; i++) { s = (s * 16807) % 2147483647; g.fillStyle = s % 2 ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.08)'; g.fillRect(s % w, (s >> 8) % h, 3, 3); } }, [4, 5]),
    ceiling: '#e6f0ea' });
  const r = k.R.room;
  // a blue stripe along the walls
  box(6.4, 0.1, 0.02, '#4f8fb5', 0, 1.0, r.zB + 0.012, false); for (const s of [-1, 1]) box(0.02, 0.1, 8.0, '#4f8fb5', s * 3.2 - s * 0.012, 1.0, 1.0, false);
  // the desk in the middle, a little right: computer, a keyboard, a tray of envelopes
  const DX = 0.7, DZ = -1.2;
  k.furniture('desk', { pad: 0.05 }, () => {
    box(1.5, 0.05, 0.75, '#e9e4d8', DX, 0.74, DZ); box(1.44, 0.66, 0.04, '#7a7468', DX, 0.4, DZ - 0.34); for (const dx of [-0.72, 0.72]) box(0.05, 0.72, 0.72, '#7a7468', DX + dx, 0.36, DZ);
    box(0.5, 0.34, 0.04, '#2a2c32', DX + 0.3, 1.1, DZ - 0.18); box(0.06, 0.14, 0.06, '#2a2c32', DX + 0.3, 0.84, DZ - 0.18, false); box(0.2, 0.02, 0.14, '#2a2c32', DX + 0.3, 0.775, DZ - 0.18, false);
    plane(0.44, 0.28, new THREE.MeshBasicMaterial({ color: '#8fd0e8' }), DX + 0.3, 1.1, DZ - 0.157);
    box(0.4, 0.02, 0.14, '#3a3d44', DX + 0.25, 0.775, DZ + 0.12, false);
    box(0.3, 0.06, 0.22, '#4f8fb5', DX - 0.45, 0.8, DZ); for (let i = 0; i < 3; i++) box(0.24, 0.01, 0.16, '#f2ead6', DX - 0.45, 0.835 + i * 0.012, DZ, false);
  });
  const chair = (id, x, z, back) => {
    k.furniture(id + '_seat', { occlude: false, seat: 0.47 }, () => { box(0.44, 0.05, 0.44, '#4f8fb5', x, 0.45, z); for (const [dx, dz] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) box(0.03, 0.45, 0.03, '#8a9096', x + dx, 0.225, z + dz, false); });
    k.furniture(id + '_chair', { lowM: 0.5, block: false }, () => box(0.44, 0.42, 0.04, '#4f8fb5', x, 0.69, z + back * 0.21));
    k.mark('seat_' + id, x, z);
  };
  chair('nurse', DX, DZ - 0.75, -1); chair('patient', DX - 0.1, DZ + 0.8, 1);
  // the exam couch on the left wall with a paper roll
  k.furniture('couch', { pad: 0.05, seat: 0.62 }, () => { box(0.75, 0.12, 1.9, '#4f7a8f', r.xL + 0.5, 0.6, -0.9); box(0.6, 0.01, 1.7, '#f6f3ea', r.xL + 0.5, 0.665, -0.9, false);
    for (const dz of [-0.8, 0.8]) box(0.6, 0.54, 0.06, '#4a5056', r.xL + 0.5, 0.27, -0.9 + dz); cyl(0.07, 0.07, 0.62, '#f6f3ea', r.xL + 0.5, 0.72, -1.82, false).rotation.z = Math.PI / 2; });
  // cabinet + sink on the back wall, a poster of a heart (no text), a clock
  k.furniture('cabinet', { pad: 0.04 }, () => { box(1.0, 1.8, 0.45, '#e6ecef', -1.6, 0.9, r.zB + 0.25); box(0.02, 1.7, 0.02, '#c9cfd3', -1.6, 0.9, r.zB + 0.48, false);
    for (const dx of [-0.08, 0.08]) box(0.03, 0.14, 0.03, '#8a9096', -1.6 + dx, 1.0, r.zB + 0.5, false); });
  k.furniture('sink', { pad: 0.04 }, () => { box(0.6, 0.85, 0.45, '#e9e4d8', 2.4, 0.425, r.zB + 0.25); box(0.5, 0.06, 0.36, '#c9cfd3', 2.4, 0.87, r.zB + 0.25, false); cyl(0.02, 0.02, 0.22, '#9aa0a6', 2.4, 1.0, r.zB + 0.1, false); });
  box(0.7, 0.9, 0.02, '#f6f3ea', 0.1, 1.75, r.zB + 0.015, false);
  { const h = ball(0.15, '#d6304a', 0.04, 1.8, r.zB + 0.03, false); h.scale.set(1, 1, 0.2); const h2 = ball(0.15, '#d6304a', 0.18, 1.8, r.zB + 0.03, false); h2.scale.set(1, 1, 0.2); const h3 = cyl(0.0, 0.19, 0.24, '#d6304a', 0.11, 1.6, r.zB + 0.03, false); h3.rotation.z = Math.PI; h3.scale.set(1, 1, 0.2); }
  cyl(0.2, 0.2, 0.04, '#f6f3ea', 1.5, 2.15, r.zB + 0.03, true).rotation.x = Math.PI / 2; box(0.02, 0.12, 0.01, '#1d1a24', 1.5, 2.19, r.zB + 0.06, false); box(0.09, 0.02, 0.01, '#1d1a24', 1.54, 2.15, r.zB + 0.06, false);
  // window with blinds on the right wall
  const sky = tex(128, 128, (g, w, h) => { g.fillStyle = '#bcd9e6'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.75)'; for (let y = 0; y < h; y += 10) g.fillRect(0, y, w, 6); });
  plane(1.4, 1.2, new THREE.MeshBasicMaterial({ map: sky }), r.xR - 0.012, 1.65, -1.6, -Math.PI / 2); box(0.04, 1.3, 1.5, '#f4efe6', r.xR - 0.01, 1.65, -1.6, false);
  plane(1.4, 1.2, new THREE.MeshBasicMaterial({ map: sky }), r.xR - 0.03, 1.65, -1.6, -Math.PI / 2);
  // ceiling light
  plane(0.6, 1.2, new THREE.MeshBasicMaterial({ color: '#fbfbf6' }), 0, r.h - 0.02, -0.6, 0, Math.PI / 2);
  k.door({ id: 'doorLeft', wall: 'left', a0: 1.2, a1: 2.2, h: 2.1, frame: '#c9cfd3', dark: '#161c24' });

  // ---- marks ----
  k.mark('nurse', DX, DZ - 0.75); k.mark('patient', DX - 0.1, DZ + 0.8); k.mark('couch', r.xL + 1.2, -0.9); k.mark('door', r.xL + 0.8, 1.7);
  k.mark('centre', -0.4, 0.6); k.mark('front', 0, 2.0); k.mark('left', -1.4, 1.0); k.mark('right', 1.8, 0.8);
  lights(k.S, { sunPos: [6, 4, -1], sunAt: [0, 0, -1], sunI: 1.35, hemi: 0.18, sky: '#eef2f2', ground: '#2a3a38' });
}

export function post(o2, W, H) {
  o2.globalCompositeOperation = 'multiply';
  const g = o2.createRadialGradient(W * 0.5, H * 0.5, W * 0.3, W * 0.5, H * 0.5, W * 0.8); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(150,155,160,1)');
  o2.fillStyle = g; o2.fillRect(0, 0, W, H); o2.globalCompositeOperation = 'source-over';
}
