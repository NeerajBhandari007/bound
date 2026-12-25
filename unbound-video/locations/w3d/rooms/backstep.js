// The back step at 2 a.m. (c06, Mum's stutter story). Outside the family house: the house wall on the left with the
// open back door (warm kitchen light spilling out), a low stone step in front of it to sit on, a small patio, then the
// back garden on the right: lawn, a wooden fence, a tree and a hedge, the night sky and moon above.
// Draft for the owner (2026-12-08): a new 3D set, built because the script says "sit on the back step".
import { lights } from '../kit.js';

export const camera = { pos: [0.2, 1.45, 4.6], at: [0, 1.0, -3.0], fov: 52 };
export const time = 'night';

export function build(k) {
  const { THREE, box, cyl, ball, plane, paint, tex } = k;
  // shell: the "back wall" is the far fence + sky, the "ceiling" is the sky, the floor is lawn
  const sky = tex(512, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0c1630'); gr.addColorStop(1, '#25385f');
    g.fillStyle = gr; g.fillRect(0, 0, w, h); let s = 7;
    for (let i = 0; i < 70; i++) { s = (s * 16807) % 2147483647; const x = s % w; s = (s * 16807) % 2147483647; const y = s % (h * 0.6);
      g.fillStyle = 'rgba(240,236,210,' + (0.35 + (s % 50) / 100) + ')'; g.fillRect(x, y, 2, 2); }
    g.fillStyle = '#f3ecd0'; g.beginPath(); g.arc(w * 0.78, h * 0.22, 16, 0, 7); g.fill();
    g.fillStyle = 'rgba(243,236,208,0.12)'; g.beginPath(); g.arc(w * 0.78, h * 0.22, 34, 0, 7); g.fill();
    // far rooftops + trees beyond the fence
    g.fillStyle = '#141d35'; g.fillRect(0, h * 0.62, w * 0.3, h); g.beginPath(); g.moveTo(0, h * 0.62); g.lineTo(w * 0.15, h * 0.5); g.lineTo(w * 0.3, h * 0.62); g.fill();
    g.fillStyle = '#121a2e'; [[w * 0.45, h * 0.66, 50], [w * 0.6, h * 0.62, 60], [w * 0.92, h * 0.64, 55]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); });
    g.fillRect(0, h * 0.7, w, h); });
  const grass = tex(256, 256, (g, w, h) => { g.fillStyle = '#3d5a3c'; g.fillRect(0, 0, w, h); let s = 3;
    for (let i = 0; i < 900; i++) { s = (s * 16807) % 2147483647; const x = s % w; s = (s * 16807) % 2147483647; const y = s % h;
      g.fillStyle = (s % 3) ? 'rgba(30,50,32,0.5)' : 'rgba(90,120,80,0.4)'; g.fillRect(x, y, 2, 5); } }, [4, 4]);
  k.room({ xL: -3.4, xR: 3.4, zB: -3.0, zF: 5.0, h: 3.6, wall: '#ffffff', wallMap: sky, side: '#22304f', floor: '#ffffff', floorMap: grass, ceiling: '#0e1830' });
  const r = k.R.room;
  // right side: the fence runs along it (planks), hedge on top
  const fence = tex(256, 128, (g, w, h) => { g.fillStyle = '#4a3a2c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#56432f' : '#4e3d2b'; g.fillRect(i * 16, 0, 15, h); g.fillStyle = '#2e241b'; g.fillRect(i * 16 + 15, 0, 1, h); } }, [4, 1]);
  plane(8.0, 1.5, k.M('#ffffff', { map: fence }), r.xR - 0.01, 0.75, 1.0, -Math.PI / 2);
  // far fence along the back
  plane(6.8, 1.4, k.M('#ffffff', { map: tex(256, 128, (g, w, h) => { g.fillStyle = '#4a3a2c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#56432f' : '#4e3d2b'; g.fillRect(i * 16, 0, 15, h); g.fillStyle = '#2e241b'; g.fillRect(i * 16 + 15, 0, 1, h); } }, [4, 1]) }), 0, 0.7, r.zB + 0.02);
  // the house: a brick block on the left, its face toward the garden at z = -1.6
  const brick = tex(256, 256, (g, w, h) => { g.fillStyle = '#8a4f3c'; g.fillRect(0, 0, w, h); g.fillStyle = '#6e3c2e';
    for (let row = 0; row < 16; row++) { g.fillRect(0, row * 16, w, 2); for (let c = 0; c < 8; c++) g.fillRect(((c * 32) + (row % 2) * 16) % w, row * 16, 2, 16); } }, [3, 2]);
  const HZ = -1.6, HX1 = 0.5;   // house front face, right edge
  k.furniture('house', { occlude: false }, () => box(HX1 - r.xL, 3.6, HZ - r.zB, k.M('#ffffff', { map: brick }), (r.xL + HX1) / 2, 1.8, (r.zB + HZ) / 2));   // solid: nobody walks through it
  // the open back door: warm kitchen light inside, the door leaf swung open against the wall
  const DX = -1.4, DW = 0.95, DH = 2.05;
  plane(DW, DH, new THREE.MeshBasicMaterial({ color: '#f2c77a' }), DX, DH / 2, HZ + 0.006);
  box(0.08, DH + 0.08, 0.08, '#e9e1d0', DX - DW / 2 - 0.04, (DH + 0.08) / 2, HZ + 0.03); box(0.08, DH + 0.08, 0.08, '#e9e1d0', DX + DW / 2 + 0.04, (DH + 0.08) / 2, HZ + 0.03);
  box(DW + 0.16, 0.08, 0.08, '#e9e1d0', DX, DH + 0.04, HZ + 0.03);
  box(0.05, DH - 0.02, DW - 0.05, '#3f6355', DX - DW / 2 - 0.06, DH / 2, HZ + DW / 2);                          // leaf, open
  box(0.03, 0.06, 0.04, '#d8b04a', DX - DW / 2 - 0.02, 1.0, HZ + DW - 0.15, false);                            // the key in its lock
  // kitchen window to the left of the door, lit
  plane(0.9, 0.8, new THREE.MeshBasicMaterial({ color: '#e8b866' }), -2.8, 1.55, HZ + 0.006);
  box(0.96, 0.05, 0.06, '#e9e1d0', -2.8, 1.97, HZ + 0.03, false); box(0.96, 0.05, 0.06, '#e9e1d0', -2.8, 1.13, HZ + 0.03, false); box(0.05, 0.85, 0.06, '#e9e1d0', -2.8, 1.55, HZ + 0.03, false);
  // patio slabs in front of the house
  plane(HX1 - r.xL + 0.2, 1.3, k.M('#ffffff', { map: tex(128, 64, (g, w, h) => { g.fillStyle = '#7d7a72'; g.fillRect(0, 0, w, h); g.fillStyle = '#5d5a53'; for (let i = 0; i <= 4; i++) g.fillRect(i * 32, 0, 2, h); g.fillRect(0, 32, w, 2); }, [3, 1]) }), (r.xL + HX1) / 2, 0.004, HZ + 0.65, 0, -Math.PI / 2);
  // THE BACK STEP: one wide low stone step under the door, room for two
  k.furniture('step', { pad: 0.02, seat: 0.24, lowM: 0.3 }, () => { box(2.2, 0.24, 0.55, '#a9a49a', DX + 0.15, 0.12, HZ + 0.275); box(2.24, 0.03, 0.58, '#bdb8ad', DX + 0.15, 0.245, HZ + 0.28, false); });
  // garden: a tree, a hedge, a washing line pole, a flower pot by the step
  k.furniture('tree', { pad: 0.1 }, () => { cyl(0.12, 0.16, 2.0, '#3d2c20', 2.3, 1.0, -2.2); ball(0.9, '#21402c', 2.3, 2.4, -2.2); ball(0.65, '#274a32', 1.8, 2.1, -2.0); ball(0.6, '#1d3a28', 2.8, 2.15, -1.9); });
  k.furniture('hedge', { pad: 0.05 }, () => { box(0.6, 1.0, 3.0, '#1f3a26', r.xR - 0.35, 0.5, 0.4); });
  k.furniture('pot', { pad: 0.02 }, () => { cyl(0.16, 0.12, 0.28, '#b0603a', 0.1, 0.14, HZ + 0.35); ball(0.18, '#3f6a3a', 0.1, 0.38, HZ + 0.35); });
  // warm spill from the door, moonlight
  const spill = new THREE.PointLight('#ffcf8a', 3.0, 6, 1.4); spill.position.set(DX, 1.6, HZ + 0.6); spill.castShadow = true; k.S.add(spill);

  // ---- marks ----
  k.mark('stepLeft', DX - 0.45, HZ + 0.9); k.mark('stepRight', DX + 0.75, HZ + 0.9); k.mark('door', DX, HZ + 0.4);
  k.mark('lawn', 1.2, 0.0); k.mark('centre', 0, 0.3); k.mark('front', -0.4, 1.4);

  lights(k.S, { sunPos: [4, 6, -6], sunAt: [0, 0, 1], sun: '#8aa6d8', sunI: 0.45, hemi: 0.5, sky: '#3a4a72', ground: '#1e2a24', fill: '#4a5a8a', fillI: 0.25 });
}

export function post(o2, W, H) {
  o2.globalCompositeOperation = 'multiply';
  const g = o2.createRadialGradient(W * 0.4, H * 0.55, W * 0.25, W * 0.5, H * 0.5, W * 0.8); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(130,130,160,1)');
  o2.fillStyle = g; o2.fillRect(0, 0, W, H); o2.globalCompositeOperation = 'source-over';
}
