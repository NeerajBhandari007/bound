// what-if-crush-secret-villain (2026-12-20): the street before the cafe, Monday. The cafe wall has the hole of the stone man, across from it the car he landed on, the long black car of the League waits at the curb.
// 2026-12-22 (owner: "the wall should literally break and we see him go through, bounce on the car ... rubble and an uneven shape"):
// front('boom') = the moment it happens: the front wall breaks outward for real (breakfx shatter, anim 'break'), the car roof caves in
// under him (anim 'crush'), its glass bursts (anim 'burst'); the default room is the same pieces where they came to rest.
import * as THREE from 'three';
import { dress } from 'http://local/kit3d/dress.js';
import { outdoor } from 'http://local/kit3d/outdoor.js';
import { carOutside } from 'http://local/kit3d/premiumcar.js';
import { bendy } from 'http://local/kit3d/storybits.js';
import { shatter, openWall, scatter, morph } from 'http://local/kit3d/breakfx.js';
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
// the car roof pressed in under him: a point of the car in its own space; u = how far (0..1)
const crush = (v, u = 1) => { const x = v.x, y = v.y, z = v.z, top = Math.max(0, y - 0.62), dip = Math.exp(-((z / 0.95) ** 2)); let Y = y - top * (0.45 + 0.4 * dip) - 0.1 * dip * Math.min(1, y), X = x * (1 + 0.14 * dip * Math.min(1, y / 0.6)); Y += 0.03 * Math.sin(z * 9 + x * 7) * Math.min(1, y); v.set(x + (X - x) * u, y + (Y - y) * u, z); };
export function front(state) { const boom = state === 'boom'; return outdoor({ time: 'day', camera: { pos: [5.2, 1.9, 11.5], at: [-0.8, 1.7, -4], fov: 52 }, size: [64, 52], ground: 'pave', city: true,
  strips: [{ kind: 'road', x: [-32, 32], z: [1.4, 8.6] }],
  buildings: [{ id: 'cafeHouse', at: [-1, -4], w: 13, h: 7.4, d: 7, wall: '#b5705a', floors: 2, cols: 5, door: '#7a5566', doorCol: 3, sign: 'CAFE', signBg: '#3f7a68' }, { at: [-15.5, -4], w: 13, h: 10, d: 7, wall: '#a39ab6', style: 'plain', cols: 5, door: true }, { at: [14, -4], w: 14, h: 9, d: 7, wall: '#c08a6c', cols: 5, door: true }, { at: [0, 18], w: 36, h: 10, d: 6, ry: 180, cols: 12, door: true }],
  put: [{ p: 'street_light', h: 5, many: [[-8.6, 0.6], [7.4, 0.6]] }, { p: 'shade_tree', h: 5.4, at: [9.8, -1.6] }, { p: 'street_bin', at: [5.2, -3.2] }, { p: 'bistro_table', at: [3.9, -2.1] }, { p: 'bistro_chair', many: [[3.15, -2.1, 90], [4.65, -2.1, -90]] }, { p: 'bicycle', at: [-8.0, -3.1], ry: 70 }, { p: 'park_bench', at: [-11, -2.9] }, { p: 'birch_tree', h: 5.6, at: [-13.6, -0.4] }, { p: 'street_mailbox', at: [8.4, -2.9] }, { p: 'old_hatchback', at: [-11.5, 2.7], ry: 90 }],
  use: ['premium_car', 'premium_car_shell', 'compact_car'], marks: { hole: [-3.6, -2.2], door: [1.6, -2.4], curb: [-0.4, 0.5], carDoor: [2.1, 0.7], across: [-4.2, 9.8], front: [0, 5] },
  extra: (k, { glow, glb }) => {
    { const d = dress(k), G = ['#3f7a68', '#f6ead8']; for (const x of [-6.2, -1.0, 4.2]) d.awning({ at: [x, 3.2, -3.92], w: 2.3, cols: G }); for (const x of [-6.2, -0.9, 5.0]) d.planter({ at: [x, -3.6], w: 1.5, seed: 9 + Math.round(x) }); d.easel({ at: [2.95, -3.1], ry: 15 }); d.awning({ at: [11.4, 3.0, -3.92], w: 2.2, cols: ['#e0a040', '#f6ead8'] }); d.awning({ at: [16.6, 3.0, -3.92], w: 2.2, cols: ['#e0a040', '#f6ead8'] }); d.planter({ at: [11.4, -3.6], w: 1.4 }); d.planter({ at: [-13.2, -3.6], w: 1.6, cols: ['#f4c84a', '#f6ead8'] }); }
    // the front wall where he came out: a real hole through the brick, rough at its edge, rubble on the pavement
    { const X = -3.6, hw = 1.4, top = 3.2, Z = -4, th = 0.3, man = (u, v) => { const x = Math.abs(u - 0.5); return v < 0.95 && (x < 0.22 + 0.06 * (v > 0.32) || (v > 0.5 && v < 0.86 && x < 0.47 - (v - 0.5) * 0.35) || (v < 0.34 && x < 0.38 && x > 0.08)); };
      openWall(k, { z: Z, x0: X - hw, x1: X + hw, y0: 0, y1: top, deep: th, inside: (g, W, H) => { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#2a2026'); gr.addColorStop(1, '#4a3a36'); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(255,214,150,0.35)'; g.beginPath(); g.ellipse(W * 0.3, H * 0.12, W * 0.12, H * 0.05, 0, 0, 6.283); g.fill(); g.fillStyle = '#1e171c'; for (const [x, w] of [[0.1, 0.25], [0.55, 0.3]]) { g.fillRect(W * x, H * 0.62, W * w, H * 0.04); g.fillRect(W * (x + w * 0.45), H * 0.66, W * 0.03, H * 0.34); } } });
      const bricks = (g, W, H) => { g.fillStyle = '#b5705a'; g.fillRect(0, 0, W, H); const px = W / (2 * hw), row = 0.14 * px, len = 0.33 * px; g.fillStyle = 'rgba(50,25,35,0.16)'; for (let y = H; y > 0; y -= row) { g.fillRect(0, y, W, 1.5); for (let x = ((H - y) / row % 2) * len / 2; x < W; x += len) g.fillRect(x, y - row, 1.5, row); } g.fillStyle = '#a79c96'; g.fillRect(0, H - 0.5 * px, W, 0.5 * px); };
      shatter(k, 'frontWall', { size: [2 * hw, top, th], at: [X, 0, Z - th], paint: bricks, inner: '#9a5a48', n: 80, seed: 37, hit: [0.5, 0.5], radius: 1.6, blast: man, way: [0, 1.6, 9], spread: 2.6, spin: 10, inside: 0.35, dur: 3, broken: !boom });
    }
    carOutside(k, { glow, glb, id: 'blackCar', at: [4.1, 2.8], ry: 90, movable: true, doors: ['BL'] });
    const body = k.R.furniture.find(f => f.id === 'blackCar').group; body.traverse(m => { if (!m.isMesh || !m.material.color || m.material.transparent) return; const h = {}; m.material.color.getHSL(h); if (h.l > 0.12 && h.s > 0.25 && h.l < 0.75 && m.material.type !== 'MeshBasicMaterial') { m.material = m.material.clone(); m.material.color.set('#26252e'); } });
    if (!boom) k.furniture('crushedCar', { pad: 0.05 }, () => { const o = glb('compact_car'); k.add(o, false); bendy(k, o)(v => crush(v)); o.position.set(-4.4, 0, 7.2); o.rotation.y = Math.PI / 2; });
    else { let car; k.furniture('crushedCar', { pad: 0.05, movable: true }, () => { car = glb('compact_car'); k.add(car, false); car.position.set(-4.4, 0, 7.2); car.rotation.y = Math.PI / 2; }); morph(k, 'crushedCar', car, (v, u) => crush(v, u)); }
    // its windows burst when he lands: the glass lies round the car afterwards
    { const r = seeded(41), items = []; for (let i = 0; i < 36; i++) { const s0 = new THREE.Shape([new THREE.Vector2(-0.05, 0), new THREE.Vector2(0.05, 0), new THREE.Vector2((r() - 0.5) * 0.08, 0.07 + r() * 0.08)]), side = i % 2 ? 1 : -1, x = -4.4 + (r() - 0.5) * 2.4;
        items.push({ make: () => { const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s0, { depth: 0.01, bevelEnabled: false }), k.M(i % 3 ? '#cfe9ee' : '#aacdd6')); m.castShadow = true; return m; }, at: [x, 1.0 + r() * 0.3, 7.2 + side * 0.75], v: [(x + 4.4) * 1.5 + (r() - 0.5), 1 + r() * 2.5, side * (1.5 + r() * 2.5)], spin: 14 }); }
      scatter(k, 'carGlass', { items, dur: 2.5, seed: 43, broken: !boom, solid: [{ half: [1.9, 0.5, 0.8], at: [-4.4, 0.5, 7.2] }] }); }
  } }); }
export const { camera, time, load, build } = front('after');
