// what-if-drunk-crush-taxi (2026-12-19): the corner with the red light. Mike's car (people sit in it) waits, Walt stands under the lamp, a truck can shoot across right in front of it.
import { outdoor } from 'http://local/kit3d/outdoor.js';
import { premiumCar, carOutside } from 'http://local/kit3d/premiumcar.js';
import { trafficLight, houseFront, smallWindow } from 'http://local/kit3d/streetbits.js';
export const corner = time => outdoor({ time, camera: { pos: [-5.6, 2.3, 11.5], at: [1.0, 1.3, -1], fov: 46 }, size: [72, 72], zB: -42, ground: 'pave',
  strips: [{ kind: 'road', x: [-6, 2.4], z: [-42, 3.7] }, { kind: 'road', x: [-36, 36], z: [3.7, 11.1] }, { kind: 'road', x: [-6, 2.4], z: [11.1, 30] }],
  buildings: [{ at: [-10.4, -6], w: 16, h: 11, d: 7, ry: 90, cols: 5, door: true }, { at: [-10.4, -23], w: 14, h: 14, d: 7, ry: 90, wall: '#8d86a6', style: 'plain', cols: 4 }, { at: [8.2, -6.4], w: 15, h: 12, d: 7, ry: -90, wall: '#9a6a72', cols: 5, door: true }, { at: [8.2, -23], w: 15, h: 10, d: 7, ry: -90, wall: '#a39ab6', style: 'plain', cols: 5 },
    { at: [-14, 14.6], w: 13, h: 10, d: 7, ry: 180, cols: 5 }, { at: [13, 14.6], w: 18, h: 12, d: 7, ry: 180, wall: '#8d86a6', style: 'plain', cols: 6 }, { at: [0, -41], w: 22, h: 13, d: 1, wall: '#7f93aa', style: 'plain', cols: 7 }],
  put: [{ p: 'street_light', h: 6, many: [[4.1, -0.9, -90], [-7.2, -4, 90], [3.4, -14, -90], [-7.2, -17, 90]] }, { p: 'birch_tree', h: 5, at: [5.6, -6.2] }, { p: 'street_bin', at: [5.9, 0.6] }, { p: 'park_bench', at: [6.6, -2.6], ry: -90 }, { p: 'compact_car', many: [[-4.3, -11], [-4.3, -20]] }, { id: 'truck', p: 'box_truck', h: 4.2, at: [-27, 5.45], ry: 90, movable: true, over: true, tail: true }],
  use: ['premium_car_shell'], marks: { driver: [0.56, 0], passenger: [-0.56, 0], backLeft: [0.27, -1.2], backRight: [-0.27, -1.2], backMiddle: [0, -1.1], kerb: [3.1, -1.1], lamp: [3.7, -0.4], window: [1.85, -0.9], front: [0, 5] },
  extra: (k, { glow, glb }) => { premiumCar(k, { glow, glb, night: time !== 'day', bodyId: 'mikeCar', doors: ['BL', 'FR'] }); trafficLight(k, { glow, at: [3.2, 3.1] }); } });
export const { camera, time, load, build } = corner('night');
