// what-if-weakest (owner 2026-12-12) c05: "Inside, a boy is crouched by a car, coughing. And above him, the burning roof
// starts to come down. You get under it. A whole roof, on fire, on your shoulders. Beams cracking. Sparks falling into
// your hood." Inside the burning garage at night: an old car, shelves of paint tins and boxes, a workbench, a bike on
// the wall, the open doorway behind the camera side (street light), the roof boards and beams burning; the roof section
// over the car is movable ('roof': it comes down onto Mike's shoulders). Orange fire light is the one main light.
export const camera = { pos: [-0.5, 1.5, 4.1], at: [0.3, 1.2, -3.0], fov: 58 };   // inside, clear of the doorway jamb
export const time = 'night';
import { car } from './_weakest_util.js';
export function build(k) {
  const { THREE, M, box, cyl, plane, paint, tex } = k;
  k.room({ xL: -1.9, xR: 2.3, zB: -3.4, zF: 4.4, h: 2.6, wall: '#ffffff', wallMap: paint('#8a5a4c', '#6e463c', [3, 1], 9), side: '#ffffff', sideMap: paint('#86574a', '#6a4438', [4, 1], 3), floor: '#6a6670', ceiling: '#3a2c2c' });
  const r = k.R.room;
  k.furniture('car', { pad: 0.05 }, () => { const ms = car(k, 0, 0, 0, '#5a7a8a', { len: 3.6 }); for (const m of ms) { const p = m.position; m.position.set(0.5 + p.z, p.y, -0.6 - p.x); m.rotation.y += Math.PI / 2; } });
  k.furniture('shelves', { pad: 0.04 }, () => { const x = r.xL + 0.25; for (const y of [0.4, 0.95, 1.5, 2.0]) box(0.4, 0.04, 2.2, '#7a5a3e', x, y, -1.6);
    for (const dz of [-0.7, 0.7]) box(0.04, 2.1, 0.04, '#5a4430', x + 0.18, 1.05, -1.6 + dz, false);
    for (let i = 0; i < 12; i++) { const y = [0.42, 0.97, 1.52, 2.02][i % 4], z = -2.5 + (i * 0.17) % 1.8; if (i % 3) cyl(0.08, 0.08, 0.16, ['#c0453f', '#2f6fb5', '#e0b040', '#f3efe6'][i % 4], x, y + 0.08, z); else box(0.3, 0.22, 0.3, '#b98d5f', x, y + 0.11, z); } });
  k.furniture('workbench', { pad: 0.04 }, () => { box(1.6, 0.08, 0.6, '#8a6a4e', 0.6, 0.9, r.zB + 0.35); for (const dx of [-0.7, 0.7]) box(0.08, 0.86, 0.5, '#6e5440', 0.6 + dx, 0.43, r.zB + 0.35);
    box(1.6, 0.7, 0.03, '#6e5440', 0.6, 1.5, r.zB + 0.02, false); for (let i = 0; i < 6; i++) box(0.04, 0.24, 0.04, '#9aa0a8', 0.0 + i * 0.25, 1.5, r.zB + 0.05, false); });
  k.furniture('bike', { pad: 0.03, occlude: false }, () => { for (const dz of [-0.45, 0.45]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.025, 6, 24), M('#26272d')); w.position.set(r.xR - 0.1, 1.5, 0.6 + dz); w.rotation.y = Math.PI / 2; k.add(w, false); } box(0.03, 0.05, 0.9, '#c0453f', r.xR - 0.1, 1.6, 0.6, false);
    for (const dz of [-0.45, 0.45]) box(0.14, 0.04, 0.04, '#5a5e66', r.xR - 0.07, 1.82, 0.6 + dz, false); });   // wall hooks
  // the roof: beams across + boards, burning; the section over the car comes down (movable)
  for (const z of [-3.0, -1.8, 0.6, 1.8]) { const b = box(4.2, 0.16, 0.16, '#4a3226', 0.2, r.h - 0.1, z, false); b.rotation.z = z === 0.6 ? 0.06 : 0; }
  k.furniture('roof', { movable: true, pad: 0.02, block: false, occlude: false }, () => { const b = box(3.6, 0.18, 0.18, '#3a2418', 0.3, r.h - 0.35, -0.6); b.rotation.z = -0.12;
    box(3.2, 0.06, 1.0, '#5a3a2a', 0.3, r.h - 0.2, -0.6); for (let i = 0; i < 8; i++) k.ball(0.06 + (i % 3) * 0.03, new THREE.MeshBasicMaterial({ color: i % 2 ? '#ffb02a' : '#ff6a2a' }), -1.0 + i * 0.36, r.h - 0.26, -0.6 + ((i * 3) % 5 - 2) * 0.15, false); });
  const fire = tex(256, 256, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h * 0.7, 6, w / 2, h * 0.6, w / 2); gr.addColorStop(0, 'rgba(255,230,140,1)'); gr.addColorStop(0.4, 'rgba(255,140,40,0.85)'); gr.addColorStop(1, 'rgba(255,90,30,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  // flat cartoon flames (Miko draws fire as flat tongues, not a glow): orange tongues with a yellow core, licking up the
  // back wall and along the roof boards; the soft glow stays behind them
  const tongues = (seed) => tex(256, 256, (g, w, h) => { let q = seed; const rnd = () => ((q = (q * 16807) % 2147483647) % 1000) / 1000;
    for (const [col, sc] of [['#e8572a', 1], ['#f59a35', 0.72], ['#ffd76a', 0.42]]) { g.fillStyle = col;
      for (let i = 0; i < 5; i++) { const cx = w * (0.14 + i * 0.18 + (rnd() - 0.5) * 0.06), bw = w * 0.13 * (0.8 + rnd() * 0.5) * (sc < 1 ? sc + 0.2 : 1), th = h * (0.5 + rnd() * 0.45) * sc, lean = (rnd() - 0.5) * w * 0.12;
        g.beginPath(); g.moveTo(cx - bw, h); g.bezierCurveTo(cx - bw, h - th * 0.45, cx + lean - bw * 0.2, h - th * 0.75, cx + lean, h - th); g.bezierCurveTo(cx + lean + bw * 0.2, h - th * 0.75, cx + bw, h - th * 0.45, cx + bw, h); g.fill(); } } });
  for (const [x, y, z, sw, sh, ry, seed] of [[-1.0, 0.75, r.zB + 0.06, 1.6, 1.5, 0, 3], [1.5, 0.6, r.zB + 0.06, 1.3, 1.2, 0, 7], [r.xL + 0.06, 1.6, -1.4, 1.4, 1.0, Math.PI / 2, 11], [0.3, 2.25, -2.2, 2.6, 0.7, 0, 5], [0.9, 2.25, -0.6, 2.2, 0.6, 0, 13]]) {
    const p = plane(sw, sh, new THREE.MeshBasicMaterial({ map: tongues(seed), transparent: true, depthWrite: false }), x, y, z, ry); p.renderOrder = 3; }
  for (const [x, z, s] of [[-1.2, -2.6, 1.6], [1.6, -2.8, 1.4], [r.xL + 0.3, -0.8, 1.2]]) { const p = plane(s, s, new THREE.MeshBasicMaterial({ map: fire, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }), x, r.h - 0.6, z); p.renderOrder = 2; }
  const smoke = tex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(60,52,64,0.7)'); gr.addColorStop(1, 'rgba(60,52,64,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  for (let i = 0; i < 7; i++) { const p = plane(2.2, 1.0, new THREE.MeshBasicMaterial({ map: smoke, transparent: true, depthWrite: false }), -1.2 + i * 0.6, r.h - 0.5 - (i % 2) * 0.2, -2.4 + (i % 3) * 1.1); p.renderOrder = 2; }
  for (let i = 0; i < 30; i++) { const q = (i * 7919) % 101; k.ball(0.018, new THREE.MeshBasicMaterial({ color: q % 2 ? '#ffd46a' : '#ff8a2a' }), -1.4 + (q % 37) / 10, 0.3 + (q % 23) / 10, -2.8 + (q % 31) / 10, false); }
  for (const [x, y, z, i] of [[-1.0, 2.2, -2.4, 6], [1.4, 2.2, -2.2, 5], [0.3, 2.3, 0.0, 3]]) { const L = new THREE.PointLight('#ff8a3a', i, 6, 1.6); L.position.set(x, y, z); if (i === 6) { L.castShadow = true; L.shadow.mapSize.set(1024, 1024); } k.S.add(L); }
  k.door({ id: 'garageDoorway', wall: 'left', a0: 2.0, a1: 4.2, h: 2.2, open: true });
  k.mark('byCar', -0.8, 0.9); k.mark('crouch', -0.4, 1.4); k.mark('underRoof', -0.9, 0.0); k.mark('doorway', -1.2, 3.4); k.mark('centre', -0.3, 2.2); k.mark('front', -0.6, 3.6);
}
