// what-if-drunk-crush-taxi (2026-12-19): Mike and Gus's small brick building at night: a front door that opens on a lit hall, the bell with two names, Mike's car at the curb (people sit in it).
import { outdoor } from 'http://local/kit3d/outdoor.js';
import { premiumCar, carOutside } from 'http://local/kit3d/premiumcar.js';
import { trafficLight, houseFront, smallWindow } from 'http://local/kit3d/streetbits.js';
export const { camera, time, load, build } = outdoor({ time: 'night', camera: { pos: [4.4, 1.75, 9.4], at: [-0.5, 1.75, -4], fov: 50 }, size: [64, 52],
  strips: [{ kind: 'pave', x: [-32, 32], z: [-0.4, 2.2] }, { kind: 'road', x: [-32, 32], z: [2.2, 9.6] }, { kind: 'path', x: [0.5, 2.3], z: [-4, -0.4] }],
  buildings: [{ at: [-17.5, -5], w: 13, h: 8, d: 7, wall: '#8d86a6', style: 'plain', cols: 5, door: true }, { at: [18, -5], w: 14, h: 9, d: 7, wall: '#a8706a', cols: 5, door: true }, { at: [0, 17], w: 34, h: 9, d: 6, ry: 180, cols: 12 }],
  put: [{ p: 'street_light', h: 5, many: [[-9, 1.4], [7.2, 1.4]] }, { p: 'round_bush', many: [[-1.7, -3.2], [3.9, -3.2, 60], [-3.6, -3.2, 100]] }, { p: 'birch_tree', h: 5, at: [8.6, -2.8] }, { p: 'metal_bin', h: 0.95, at: [6.2, -3.1] }, { p: 'bicycle', at: [-5.6, -3.4], ry: 90 }],
  use: ['premium_car_shell'], marks: { left: [0.6, -1.6], right: [2.0, -1.6], path: [1.4, -0.4], curb: [0.2, 1.4], carDoor: [-1.0, 1.3], front: [1.2, 3] },
  extra: (k, { glow, glb, text }) => { houseFront(k, { glow, text, x: 1.4, z: -4, w: [7.2, 5.2], light: ['building10', 'top'] }); premiumCar(k, { glow, glb, night: true, bodyId: 'mikeCar', at: [-3.6, 4.1], ry: 90, doors: ['FR'] }); } });
