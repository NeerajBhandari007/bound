// what-if-smarter (2026-12-10) c10/c11: inside the bakery the unchanged open on the high street. Warm and small:
// bread shelves on the back wall, the counter across the back (a glass case of cakes, the till at its right end), the
// shop window + the glass shop door in the left wall (a bell over the door: the doorBell prop), and the back table
// with chairs in the right corner (c11: Mike's worksheets, the four unchanged kids). Daylight from the window.
import { lights } from '../kit.js';

export const camera = { pos: [0, 1.55, 5.0], at: [0.2, 1.1, -3.8], fov: 52 };
export const time = 'day';
export const look = 'soft';   // LOCKED 2026-12-11 (owner: "lighten the back wall then lock it"): inside the bakery, soft light + pastel: fresh mint walls (back wall with its own soft glow), light honey-wood table + chairs, pastel street in the window
export const softOpts = { ao: 0.7, bloom: 0.08, rad: 18 };

export function build(k) {
  const { THREE, M, box, cyl, ball, plane, paint, planks, tex } = k;
  const backWall = paint('#c2ffe0', '#b2fad3', [2, 1], 29);
  k.room({ xL: -4.0, xR: 4.0, zB: -4.2, zF: 5.2, h: 3.0, wall: '#ffffff', wallMap: backWall,
    side: '#ffffff', sideMap: paint('#b4f3d2', '#a4ebc6', [3, 1], 3), floor: '#ffffff',
    floorMap: tex(256, 256, (g, w, h) => { const c = ['#f6f0e6', '#e9bcc4']; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = c[(i + j) % 2]; g.fillRect(i * 32, j * 32, 32, 32); } }, [5, 6]),
    ceiling: '#fbf7f0' });
  const r = k.R.room;
  // owner 2026-12-11 "lighten the back wall": the window light runs along it, so it sat in shade (deep mint); a soft
  // glow of its own brings it up to the side wall's fresh mint
  k.S.traverse(o => { if (o.isMesh && o.material && o.material.map === backWall) { o.material.emissive = new THREE.Color('#ffffff'); o.material.emissiveMap = backWall; o.material.emissiveIntensity = 0.32; } });
  // lower wall: green tongue-and-groove panelling
  for (const [x, z, w, ry] of [[0, r.zB + 0.012, 8.0, 0], [r.xR - 0.012, 0.5, 9.4, -Math.PI / 2]]) plane(w, 1.0, M('#ffffff', { map: tex(128, 64, (g, W, H) => { g.fillStyle = '#5f8a6a'; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(0,0,0,0.16)'; for (let i = 0; i < W; i += 8) g.fillRect(i, 0, 1, H); }, [8, 1]) }), x, 0.5, z, ry);
  // ---- bread shelves on the back wall: loaves, baguettes, rolls in baskets ----
  const loaf = (x, y, z, c) => { const m = ball(0.13, c, x, y + 0.07, z, false); m.scale.set(1.4, 0.65, 0.85); };
  k.furniture('breadShelves', { pad: 0.04 }, () => {
    const wood = '#c99d70', z = r.zB + 0.24;
    box(5.2, 2.2, 0.03, '#d8b48c', -0.6, 1.1, r.zB + 0.03); for (const x of [-3.2, -0.6, 2.0]) box(0.05, 2.2, 0.44, wood, x, 1.1, z);
    for (const y of [0.9, 1.35, 1.8, 2.2]) { box(5.2, 0.04, 0.44, wood, -0.6, y, z);
      if (y < 2.2) for (let i = 0; i < 12; i++) loaf(-3.0 + i * 0.42, y + 0.02, z + ((i % 2) ? 0.05 : -0.05), ['#c98a45', '#b8773a', '#dba25e', '#a5652f'][(i + Math.round(y * 10)) % 4]); }
    for (let i = 0; i < 6; i++) { const b = cyl(0.035, 0.035, 0.7, '#d49a54', -2.6 + i * 0.12, 2.6, z, false); b.rotation.z = 0.22; }   // baguettes standing in a basket
    box(0.9, 0.3, 0.38, '#b3854f', -2.3, 2.37, z);
  });
  // ---- the counter: a glass case of cakes + the till at the right end ----
  const CZ = -2.35;
  k.furniture('shopCounter', { pad: 0.05 }, () => {
    box(4.8, 0.78, 0.75, '#f3d79a', -0.5, 0.39, CZ); box(4.9, 0.05, 0.82, '#f2e8d4', -0.5, 0.805, CZ);
    for (let i = 0; i < 6; i++) box(0.04, 0.66, 0.02, '#e2bf7e', -2.7 + i * 0.88, 0.39, CZ + 0.38, false);
    const glass = M('#dff1f7', { transparent: true, opacity: 0.32 }); const gc = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.34, 0.6), glass); gc.position.set(-1.4, 1.0, CZ); k.add(gc, true);
    for (let i = 0; i < 5; i++) { cyl(0.12, 0.12, 0.1, ['#f2d1d8', '#7a4a32', '#f6e7b0', '#e9a3b3', '#c98a55'][i], -2.25 + i * 0.42, 0.89, CZ, false); ball(0.03, '#d6304a', -2.25 + i * 0.42, 0.96, CZ, false); }
  });
  k.furniture('till', { pad: 0.02, block: false }, () => {
    box(0.5, 0.18, 0.4, '#3a3d44', 1.35, 0.92, CZ); box(0.46, 0.06, 0.34, '#2a2c32', 1.35, 1.03, CZ - 0.02, false);
    const s = box(0.4, 0.26, 0.04, '#2a2c32', 1.35, 1.19, CZ - 0.12); s.rotation.x = -0.35; plane(0.34, 0.2, new THREE.MeshBasicMaterial({ color: '#6fd39a' }), 1.35, 1.195, CZ - 0.095, 0, -0.35);
    box(0.06, 0.13, 0.06, '#3a3d44', 1.35, 1.07, CZ - 0.12, false);
  });
  // bread in a basket on the counter end
  box(0.5, 0.12, 0.35, '#b3854f', 0.55, 0.89, CZ); for (let i = 0; i < 3; i++) loaf(0.4 + i * 0.15, 0.91, CZ, '#c98a55');
  // ---- the left wall: the big shop window (the high street outside) + the glass shop door near the front ----
  const street = tex(512, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#cfe2fb'); gr.addColorStop(1, '#f4f8fd'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    [['#f2c4b0', 0, 120], ['#f5dfa0', 130, 110], ['#d9c4ea', 250, 130], ['#bfe3d2', 390, 122]].forEach(([c, x, ww]) => { g.fillStyle = c; g.fillRect(x, 40, ww, 170); g.fillStyle = '#eaf4fb'; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) g.fillRect(x + 18 + i * 52, 70 + j * 60, 32, 36); });
    g.fillStyle = '#e4e2dc'; g.fillRect(0, 210, w, 46); });
  const WZ0 = -3.7, WZ1 = -1.5;
  plane(WZ1 - WZ0, 1.7, new THREE.MeshBasicMaterial({ map: street }), r.xL + 0.012, 1.55, (WZ0 + WZ1) / 2, Math.PI / 2);
  k.furniture('shopWindow', { occlude: false, block: false }, () => {
    for (const z of [WZ0, (WZ0 + WZ1) / 2, WZ1]) box(0.1, 1.8, 0.08, '#2f5f4a', r.xL + 0.05, 1.55, z, false);
    box(0.1, 0.08, WZ1 - WZ0 + 0.08, '#2f5f4a', r.xL + 0.05, 0.66, (WZ0 + WZ1) / 2, false); box(0.1, 0.08, WZ1 - WZ0 + 0.08, '#2f5f4a', r.xL + 0.05, 2.44, (WZ0 + WZ1) / 2, false);
    box(0.45, 0.04, WZ1 - WZ0, '#9a6a42', r.xL + 0.23, 0.68, (WZ0 + WZ1) / 2);   // window sill display shelf
    for (let i = 0; i < 4; i++) loaf(r.xL + 0.23, 0.7, WZ0 + 0.3 + i * 0.52, ['#c98a45', '#dba25e', '#b8773a'][i % 3]);
  });
  const DZ0 = -1.05, DZ1 = 0.05;
  k.door({ id: 'shopDoorway', wall: 'left', a0: DZ0, a1: DZ1, h: 2.2, frame: '#2f5f4a', dark: '#cfe2fb' });
  k.furniture('shopDoor', { occlude: false, block: false }, () => {   // the glass door, standing open into the shop a little
    const pane = M('#dff1f7', { transparent: true, opacity: 0.4 }); plane(DZ1 - DZ0 - 0.12, 1.9, pane, r.xL + 0.04, 1.08, (DZ0 + DZ1) / 2, Math.PI / 2);
    box(0.06, 2.12, 0.07, '#2f5f4a', r.xL + 0.05, 1.06, DZ0 + 0.06, false); box(0.06, 2.12, 0.07, '#2f5f4a', r.xL + 0.05, 1.06, DZ1 - 0.06, false); box(0.06, 0.1, DZ1 - DZ0, '#2f5f4a', r.xL + 0.05, 0.1, (DZ0 + DZ1) / 2, false);
    box(0.04, 0.25, 0.04, '#c9a050', r.xL + 0.075, 1.05, DZ1 - 0.11, false);
    box(0.12, 0.04, 0.04, '#c9a050', r.xL + 0.08, 2.35, DZ0 + 0.55, false);   // the bracket the bell hangs from (bell = prop doorBell)
  });
  // ---- the back table in the right corner, four chairs ----
  const TX = 2.7, TZ = -0.6;
  k.furniture('backTable', { pad: 0.05 }, () => { box(1.3, 0.05, 0.9, '#dcae7a', TX, 0.74, TZ); for (const dx of [-0.58, 0.58]) for (const dz of [-0.38, 0.38]) box(0.05, 0.72, 0.05, '#c08f5e', TX + dx, 0.36, TZ + dz, false);
    box(0.24, 0.01, 0.32, '#fffdf6', TX - 0.3, 0.77, TZ + 0.1, false); box(0.24, 0.01, 0.32, '#f6f3ea', TX + 0.25, 0.77, TZ - 0.05, false); });
  const chair = (id, x, z, back) => {
    k.furniture(id + '_seat', { occlude: false, seat: 0.46 }, () => { box(0.4, 0.04, 0.4, '#d6a676', x, 0.44, z); for (const [dx, dz] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) box(0.03, 0.44, 0.03, '#b98a5c', x + dx, 0.22, z + dz, false); });
    k.furniture(id + '_chair', { lowM: 0.5, block: false }, () => box(back[0] ? 0.04 : 0.4, 0.42, back[0] ? 0.4 : 0.04, '#d6a676', x + back[0] * 0.19, 0.67, z + back[1] * 0.19));
    k.mark('seat_' + id, x, z);
  };
  chair('backL', TX - 0.95, TZ, [-1, 0]); chair('backR', TX + 0.95, TZ, [1, 0]); chair('backB', TX, TZ - 0.7, [0, -1]); chair('backF', TX, TZ + 0.75, [0, 1]);
  // a menu board over the counter (pictures, no text) + warm pendant lights
  box(2.0, 0.7, 0.04, '#2f3b33', -0.6, 2.62, r.zB + 0.05, false);
  [['#c98a55', -1.2], ['#e9a3b3', -0.6], ['#dba25e', 0]].forEach(([c, x]) => { const m = ball(0.12, c, x, 2.62, r.zB + 0.09, false); m.scale.set(1.3, 0.7, 0.3); });
  for (const x of [-2.0, 0.4, 2.7]) { cyl(0.005, 0.005, 0.6, '#3a3230', x, 2.7, x === 2.7 ? TZ : CZ + 0.2, false); cyl(0.1, 0.2, 0.16, '#2f5f4a', x, 2.36, x === 2.7 ? TZ : CZ + 0.2);
    const l = new THREE.PointLight('#ffd9a0', 0.7, 5, 1.6); l.position.set(x, 2.2, x === 2.7 ? TZ : CZ + 0.2); k.S.add(l); }

  // ---- marks ----
  k.mark('behindCounter', -0.5, CZ - 0.75); k.mark('till', 1.35, CZ - 0.75); k.mark('counterFront', -0.4, CZ + 0.95); k.mark('tillFront', 1.3, CZ + 0.95);
  k.mark('door', r.xL + 0.7, (DZ0 + DZ1) / 2); k.mark('inside', -1.6, 1.4); k.mark('window', r.xL + 0.9, -1.6); k.mark('backTable', TX - 0.2, TZ + 1.3);
  k.mark('centre', 0, 0.6); k.mark('front', 0.2, 2.4); k.mark('left', -1.6, 0.2); k.mark('right', 1.4, 1.2);
  lights(k.S, { sunPos: [-8, 4, -1], sunAt: [2, 0, -1], sun: '#fff0d4', sunI: 1.2, hemi: 1.05, sky: '#fff6ea', ground: '#b9a08a', fillI: 0.3 });
}

export function post(o2, W, H) {
  o2.globalCompositeOperation = 'multiply';
  const g = o2.createRadialGradient(W * 0.5, H * 0.5, W * 0.3, W * 0.5, H * 0.5, W * 0.8); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(215,202,196,1)');
  o2.fillStyle = g; o2.fillRect(0, 0, W, H); o2.globalCompositeOperation = 'source-over';
}
