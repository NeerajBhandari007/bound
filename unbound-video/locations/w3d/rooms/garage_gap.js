// what-if-crush-secret-villain (2026-12-20): inside the ruin by daylight: every floor fell, except over the blue car.
import { outdoor } from 'http://local/kit3d/outdoor.js';
import { carOutside } from 'http://local/kit3d/premiumcar.js';
import { rubble, seeded } from 'http://local/kit3d/storybits.js';
import { CAR, PRINT, prints, cracks } from './_garage.js';
export const { camera, time, load, build } = outdoor({ time: 'day', camera: { pos: [3.8, 1.75, 7.6], at: [-0.3, 1.0, -1.6], fov: 54 }, size: [44, 44], zB: -22, ground: 'pave', city: true, use: ['premium_car', 'premium_car_shell'],
  buildings: [{ at: [0, 20], w: 40, h: 9, d: 5, ry: 180, cols: 13, door: true }, { at: [-16, -18], w: 14, h: 12, d: 4, style: 'plain', wall: '#8d86a6' }, { at: [14, -18], w: 14, h: 10, d: 4 }],
  marks: { prints: [PRINT[0], PRINT[1] + 0.75], mike: [1.7, 1.5], roof: [-0.7, 0.2], front: [0, 3.6] },
  extra: (k, { glow, glb }) => { const { box, M } = k, r = seeded(27);
    k.furniture('garageFloor', { block: false, occlude: false, pad: 0 }, () => { k.plane(15, 13.5, M('#ffffff', { map: k.paint('#b1acb0', '#9c97a0', [3, 3], 8) }), 0, 0.012, -0.8, 0, -Math.PI / 2).userData.noLine = true; for (const x of [-3.2, 3.2]) k.plane(0.1, 4.6, glow('#e9dfb0'), x, 0.016, -1.4, 0, -Math.PI / 2).userData.noLine = true; });
    carOutside(k, { glow, glb, id: 'blueCar', at: CAR, ry: 90 });
    // the broken floors: big plates that lean on each other left, right and behind, one that ends right over the car
    k.furniture('slabs', { occlude: false, block: false, pad: 0 }, () => { const slab = (x, y, z, w, d, rx, ry, rz) => { const g = box(w, 0.42, d, M('#ffffff', { map: k.paint('#aaa5ab', '#8f8a94', [2, 2], 6 + Math.round(w)) }), x, y, z), on = (m, X, Y, Z) => { m.removeFromParent(); g.add(m); m.position.set(X, Y, Z); return m; }; g.rotation.set(rx, ry, rz); on(box(w + 0.02, 0.12, 0.06, '#e3b93f', 0, 0, 0, false), 0, 0, d / 2 + 0.01); for (let i = 0; i < 4; i++) on(k.cyl(0.02, 0.02, 0.5, '#7a5a4c', 0, 0, 0, false, 6), (r() - 0.5) * w, 0, d / 2 + 0.2).rotation.x = Math.PI / 2 + (r() - 0.5) * 0.8; };
      slab(-5.9, 1.5, -2.2, 5.6, 7.5, 0.03, 0.06, 0.62); slab(6.2, 1.6, -2.6, 5.8, 7.8, -0.04, -0.08, -0.6); slab(-0.2, 3.5, -5.4, 11, 4.6, 0.42, 0.02, 0.03); slab(0.4, 4.7, -6.8, 10, 5, 0.26, -0.06, -0.07); slab(-7, 3.4, -5, 6, 6, 0.1, 0.3, 0.35); slab(7.4, 3.6, -5.4, 6, 6, 0.12, -0.3, -0.35);
      for (const [x, h, t] of [[-3.9, 3.2, 0.05], [4.1, 3.0, -0.06]]) { box(0.65, h, 0.65, '#938d93', x, h / 2, -4.3).rotation.z = t; box(0.69, 0.25, 0.69, '#e3b93f', x, 1.0, -4.3, false); } });
    k.furniture('heapLeft', { occlude: false, pad: 0 }, () => rubble(k, -5.6, 0.2, { n: 64, r: 2.2, h: 1.3, seed: 3 })); k.furniture('heapRight', { occlude: false, pad: 0 }, () => rubble(k, 6.0, 0, { n: 64, r: 2.3, h: 1.4, seed: 5 }));
    k.furniture('heapBack', { occlude: false, pad: 0 }, () => rubble(k, 0, -6.4, { n: 110, r: 5.4, h: 2.4, flat: 0.5, s: 1.3, seed: 7 })); k.furniture('crumbs', { block: false, occlude: false, pad: 0 }, () => rubble(k, 0, 1, { n: 30, r: 5, h: 0.05, s: 0.3, rods: false, seed: 15 }));
    prints(k); cracks(k); } });
