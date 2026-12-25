// The school gym: sprung wooden floor with court lines, a basketball hoop on the back wall, wall bars on the left,
// a bench with the grip meter, and a row of lockers along the right wall (the back corner is where Mike corners you).
import { lights } from '../kit.js';

export const camera = { pos: [0, 1.6, 6.0], at: [0, 1.2, -6.0], fov: 50 };
export const time = 'day';

export function build(k) {
  const { THREE, box, cyl, ball, plane, paint, planks, tex } = k;
  k.room({ xL: -5.0, xR: 5.0, zB: -7.0, zF: 7.0, h: 4.2, wall: '#ffffff', wallMap: tex(256, 256, (g, w, h) => { g.fillStyle = '#d9cdb4'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(90,70,50,0.18)'; g.lineWidth = 2; for (let j = 0; j < 16; j++) { g.beginPath(); g.moveTo(0, j * 16); g.lineTo(w, j * 16); g.stroke(); for (let i = 0; i < 8; i++) { const x = i * 32 + (j % 2) * 16; g.beginPath(); g.moveTo(x, j * 16); g.lineTo(x, j * 16 + 16); g.stroke(); } } }, [4, 2]),
    side: '#ffffff', sideMap: paint('#d4c7ac', '#b8a888', [4, 1], 3), floor: '#ffffff',
    floorMap: tex(512, 512, (g, w, h) => { for (let i = 0; i < 16; i++) { g.fillStyle = ['#d8a868', '#cf9e5e', '#dcae70'][i % 3]; g.fillRect(0, i * 32, w, 32); g.fillStyle = 'rgba(90,60,30,0.25)'; g.fillRect(0, i * 32, w, 2); } }, [3, 4]),
    ceiling: '#cfd2d6' });
  const r = k.R.room;
  // court lines on the floor
  const line = (w, d, x, z) => plane(w, d, new THREE.MeshBasicMaterial({ color: '#f4efe6' }), x, 0.005, z, 0, -Math.PI / 2);
  line(8.0, 0.06, 0, -1.0); line(0.06, 6.0, -4.0, -4.0); line(0.06, 6.0, 4.0, -4.0); line(3.2, 0.06, 0, -4.6); line(0.06, 2.4, -1.6, -5.8); line(0.06, 2.4, 1.6, -5.8);
  // a blue stripe band low on the walls
  box(10, 0.5, 0.02, '#3f6fa0', 0, 0.25, r.zB + 0.01, false);
  // basketball hoop on the back wall
  box(1.6, 1.0, 0.05, '#f4efe6', 0, 3.1, r.zB + 0.4); box(0.6, 0.45, 0.06, '#c9563c', 0, 2.9, r.zB + 0.43, false); box(0.06, 0.06, 0.4, '#5f6b78', 0, 3.3, r.zB + 0.2);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.02, 8, 24), k.M('#e06a2a')); rim.rotation.x = Math.PI / 2; rim.position.set(0, 2.75, r.zB + 0.7); k.S.add(rim);
  // high windows on the back wall
  const sky = tex(256, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#6fa8d6'); gr.addColorStop(1, '#bcd9e6'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  for (const x of [-3.4, 3.4]) { box(2.1, 0.9, 0.02, '#e9e3d6', x, 3.5, r.zB + 0.01, false); plane(2.0, 0.8, new THREE.MeshBasicMaterial({ map: sky }), x, 3.5, r.zB + 0.03); }
  // wall bars on the left wall
  k.furniture('wallbars', { pad: 0.05 }, () => { for (const z of [-4.5, -3.3]) { box(0.08, 2.6, 0.08, '#b98a5e', r.xL + 0.12, 1.3, z - 0.5); box(0.08, 2.6, 0.08, '#b98a5e', r.xL + 0.12, 1.3, z + 0.5);
    for (let i = 0; i < 9; i++) cyl(0.025, 0.025, 1.0, '#c99a66', r.xL + 0.12, 0.25 + i * 0.28, z).rotation.x = Math.PI / 2; } });
  // lockers along the right wall
  k.furniture('lockers', { pad: 0.04 }, () => { const x = r.xR - 0.22; for (let i = 0; i < 9; i++) { const z = -5.6 + i * 0.42; box(0.42, 1.8, 0.4, ['#8a3b3b', '#9a4545'][i % 2], x, 0.9, z); box(0.02, 0.22, 0.26, '#5e2a2a', x - 0.215, 1.55, z, false); } });
  // bench with the grip meter
  k.furniture('bench', { pad: 0.04, seat: 0.48 }, () => { box(2.0, 0.06, 0.35, '#b98a5e', -1.8, 0.45, 0.6); for (const dx of [-0.85, 0.85]) box(0.06, 0.43, 0.3, '#6f6f78', -1.8 + dx, 0.22, 0.6);
    cyl(0.08, 0.08, 0.04, '#c9ccd1', -1.3, 0.5, 0.6); box(0.05, 0.18, 0.05, '#3f6fa0', -1.3, 0.6, 0.6); });   // the grip meter
  // ball rack
  k.furniture('balls', { pad: 0.04 }, () => { box(1.0, 0.06, 0.4, '#6f6f78', 3.0, 0.5, -6.3); for (const dx of [-0.45, 0.45]) box(0.05, 0.47, 0.35, '#5a5a62', 3.0 + dx, 0.235, -6.3);   /* rack legs (it floated) */ for (let i = 0; i < 4; i++) ball(0.12, '#e06a2a', 2.62 + i * 0.25, 0.65, -6.3); });
  // lived-in, the Miko way (owner 2026-12-11: "this doesn't look miko style", an empty gym): stacked mats, cones, a climbing
  // rope, pennant bunting, school banners, a trophy cabinet, spectator benches, hoops. All along the walls: the court stays clear.
  k.furniture('mats', { pad: 0.05 }, () => { ['#3f6fa0', '#c9563c', '#3f6fa0', '#e0b040'].forEach((c, i) => box(1.5, 0.12, 0.8, c, -3.7 + (i % 2) * 0.05, 0.06 + i * 0.12, -6.35)); });
  k.furniture('cones', { pad: 0.03, occlude: false }, () => { for (let i = 0; i < 5; i++) cyl(0.02, 0.13, 0.3, '#e86a2a', -1.6 + i * 0.8, 0.15, -6.55); });
  k.furniture('rope', { pad: 0.05, occlude: false }, () => { cyl(0.03, 0.03, 3.4, '#c9a46a', -3.0, r.h - 1.7, -2.4); box(0.3, 0.06, 0.3, '#5f6b78', -3.0, r.h - 0.03, -2.4); });
  for (let i = 0; i < 18; i++) { const x = -4.6 + i * 0.54, c = ['#c9563c', '#3f6fa0', '#e0b040', '#5a9a6a'][i % 4];
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.32, 3), k.M(c)); f.rotation.set(Math.PI, 0, 0); f.position.set(x, 3.86 - Math.sin(i / 17 * Math.PI) * 0.18, r.zB + 0.06); k.S.add(f); }
  box(9.6, 0.015, 0.015, '#4a4040', 0, 4.03, r.zB + 0.06, false);
  for (const [x, c] of [[-1.7, '#3f6fa0'], [1.7, '#c9563c']]) { box(0.75, 1.3, 0.03, c, x, 2.75, r.zB + 0.03); box(0.45, 0.45, 0.035, '#f4efe6', x, 2.85, r.zB + 0.04, false); box(0.8, 0.04, 0.04, '#6a5040', x, 3.42, r.zB + 0.05, false); }
  k.furniture('trophies', { pad: 0.04 }, () => { const x = r.xR - 0.25; box(0.45, 1.7, 1.4, '#8a6a4e', x, 0.85, -0.9); box(0.02, 1.4, 1.2, '#cfe0e6', x - 0.23, 0.95, -0.9, false);
    for (const y of [0.75, 1.25]) { box(0.4, 0.03, 1.3, '#6a5040', x, y, -0.9, false); for (const dz of [-0.4, 0, 0.4]) { cyl(0.05, 0.07, 0.18, dz ? '#c9a24a' : '#d8d2c4', x, y + 0.11, -0.9 + dz); ball(0.06, '#e0b84a', x, y + 0.26, -0.9 + dz, false); } } });
  k.furniture('bleachers', { pad: 0.05, seat: 0.45 }, () => { for (const [h, dx] of [[0.45, 0], [0.85, -0.45]]) { box(0.45, 0.06, 3.0, '#b98a5e', r.xL + 0.7 + dx, h, 4.6); box(0.42, h - 0.03, 2.9, '#6f6f78', r.xL + 0.7 + dx, (h - 0.03) / 2, 4.6); } });
  k.furniture('hoops', { pad: 0.04, occlude: false }, () => { ['#e86a2a', '#5a9a6a', '#e0b040'].forEach((c, i) => { const t = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.025, 6, 28), k.M(c)); t.position.set(1.4 + i * 0.12, 0.42, r.zB + 0.12 + i * 0.03); t.rotation.x = -0.12; k.add(t); }); });
  // ceiling lights
  for (const x of [-2.5, 2.5]) for (let z = -5; z < 5; z += 3.3) { cyl(0.35, 0.45, 0.2, '#5f6b78', x, r.h - 0.12, z); ball(0.2, new THREE.MeshBasicMaterial({ color: '#fbf8ef' }), x, r.h - 0.22, z, false); }
  k.door({ id: 'doorLeft', wall: 'left', a0: 0.6, a1: 2.0, h: 2.3, frame: '#8a6a4e', dark: '#20232c' });

  // ---- marks ----
  k.mark('back', 0, -5.0); k.mark('lockerCorner', r.xR - 1.0, -4.6); k.mark('lockerFront', r.xR - 1.1, -3.4); k.mark('bench', -1.8, 1.3);
  k.mark('centre', 0, -1.6); k.mark('left', -1.6, -0.6); k.mark('right', 1.6, -0.8); k.mark('front', 0, 2.2);
  k.mark('frontLeft', -2.0, 2.6); k.mark('frontRight', 2.0, 2.4); k.mark('wallbars', r.xL + 1.0, -3.9);

  lights(k.S, { sunPos: [0, 7, -9], sunAt: [0, 0, 2], sunI: 1.0, hemi: 0.6, sky: '#eef0f2', ground: '#8a6a4e' });
}

export function post(o2, W, H) {
  o2.globalCompositeOperation = 'multiply';
  const g = o2.createRadialGradient(W * 0.5, H * 0.5, W * 0.3, W * 0.5, H * 0.5, W * 0.8); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(150,140,150,1)');
  o2.fillStyle = g; o2.fillRect(0, 0, W, H); o2.globalCompositeOperation = 'source-over';
}
