// what-if-drunk-crush-taxi (2026-12-19): the street outside the party, 3:07 at night. A lit loud house, the curb Ruby sits on, Mike's car driving up.
import { outdoor } from 'http://local/kit3d/outdoor.js';
import { premiumCar, carOutside } from 'http://local/kit3d/premiumcar.js';
import { trafficLight, houseFront, smallWindow } from 'http://local/kit3d/streetbits.js';
export const { camera, time, load, build } = outdoor({ time: 'night', camera: { pos: [4.6, 1.75, 10.2], at: [-0.3, 1.5, -4], fov: 50 }, size: [64, 52],
  strips: [{ kind: 'pave', x: [-32, 32], z: [-0.6, 2] }, { kind: 'road', x: [-32, 32], z: [2, 9.4] }, { kind: 'path', x: [0.3, 1.9], z: [-7, -0.6] }],
  buildings: [{ id: 'partyHouse', at: [0, -7], w: 13, h: 6.6, d: 7, wall: '#a8706a', door: '#7a3f3a', doorW: 1.3, cols: 5, floors: 2, lit: 0.95 }, { at: [-17, -8], w: 12, h: 6.4, d: 7, wall: '#8d86a6', style: 'plain', cols: 4, door: true }, { at: [17, -8], w: 12, h: 7, d: 7, wall: '#b88a6a', cols: 4, door: true }, { at: [0, 17], w: 26, h: 7, d: 6, ry: 180, cols: 9 }],
  put: [{ p: 'street_light', h: 5, many: [[-6.4, 1.2], [8.6, 1.2]] }, { p: 'round_bush', many: [[-4.4, -5.9], [-2.6, -5.9, 60], [3.9, -5.9, 110]] }, { p: 'shade_tree', h: 6, at: [-9.2, -4] }, { p: 'birch_tree', h: 5, at: [8.4, -4.4] }, { p: 'metal_bin', h: 0.95, at: [5.6, -0.2] }],
  use: ['premium_car', 'premium_car_shell'], marks: { curb: [-0.9, 1.5], left: [-2.2, 0.7], right: [0.4, 0.7], path: [1.1, -2], front: [-0.4, 2.9], carDoor: [-4.1, 2.4] },
  extra: (k, { glow, glb }) => { carOutside(k, { glow, glb, at: [-6.2, 5.0], ry: 90, size: 1.48, movable: true });
    k.furniture('curb_seat', { occlude: false, seat: 0.3, pad: 0 }, () => k.box(2.6, 0.3, 0.46, '#b7b0aa', -0.9, 0.15, 1.72, false));      // the high edge of the pavement
    const C = ['#ff7ab0', '#7fd4ff', '#ffd75a', '#9dff9a', '#c79bff']; k.furniture('partyLights', { occlude: false, block: false }, () => { for (let i = 0; i < 27; i++) { const u = i / 26, x = -6.2 + 12.4 * u, y = 3.35 - 0.28 * Math.abs(Math.sin(u * Math.PI * 4)); k.box(0.018, 0.018, 0.2, '#3a3440', x, y + 0.06, -6.9, false); /* its hook in the wall */ const b = k.ball(0.075, glow(C[i % 5]), x, y, -6.82); if (b) { b.castShadow = false; b.userData.keep = true; } } });
    for (const [c, x] of [['#ff8ac0', -3.4], ['#7fb8ff', 3.2]]) { const l = new k.THREE.PointLight(c, 9, 8, 1.5); l.position.set(x, 2.4, -5.4); k.S.add(l); } } });
