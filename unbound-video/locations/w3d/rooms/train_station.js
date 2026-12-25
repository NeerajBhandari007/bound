// what-if-drunk-crush-taxi (2026-12-19): two years ago, day. The train station; Mike's blue car has stopped in the line of taxis, right beside the TAXI sign.
import { outdoor } from 'http://local/kit3d/outdoor.js';
import { premiumCar, carOutside } from 'http://local/kit3d/premiumcar.js';
import { trafficLight, houseFront, smallWindow } from 'http://local/kit3d/streetbits.js';
export const { camera, time, load, build } = outdoor({ time: 'day', camera: { pos: [4.9, 2.0, 10.4], at: [-0.2, 1.8, -4], fov: 52 }, size: [72, 54], ground: 'pave',
  strips: [{ kind: 'road', x: [-36, 36], z: [0.6, 8] }],
  buildings: [{ id: 'station', at: [-2, -7], w: 20, h: 7.4, d: 7, wall: '#c2876a', trim: '#efe6d6', cols: 7, floors: 2, door: true, glassDoor: true, doorW: 3, sign: 'TRAIN STATION', signBg: '#2d4f86' }, { at: [-21, -9], w: 14, h: 10, d: 7, wall: '#a39ab6', style: 'plain', cols: 5 }, { at: [0, 17], w: 34, h: 9, d: 6, ry: 180, cols: 12 }],
  put: [{ id: 'train', p: 'train_car', h: 4.2, at: [18.4, -9.5], ry: 90 }, { id: 'taxiAhead', p: 'taxi', h: 2.1, at: [8.9, 2.6], ry: 90 }, { id: 'taxiBehind', p: 'taxi', h: 2.1, at: [-8.9, 2.6], ry: 90 }, { p: 'street_light', h: 5, many: [[-6.4, -0.4], [7.4, -0.4]] }, { p: 'park_bench', many: [[-7.6, -5.9], [3.4, -5.9]] }, { p: 'flower_bed', many: [[-4.9, -5.9], [1.0, -5.9]] }, { p: 'street_bin', at: [5.2, -5.9] }, { p: 'shade_tree', h: 5.6, at: [11.4, -5.6] }],
  signs: [{ id: 'taxiSign', at: [3.7, -0.3], y: 2.75, w: 1.5, h: 0.75, text: 'TAXI', sub: 'line starts here', bg: '#ffd21a', fg: '#2a2230', frame: '#2a2230', posts: 1 }],
  use: ['premium_car_shell'], marks: { door: [-2, -5.6], kerb: [-0.9, -0.3], kerbBack: [-1.9, -0.2], mom: [-2.4, -3.2], sign: [2.7, 0.0], front: [0, 4.6] },
  extra: (k, { glow, glb }) => premiumCar(k, { glow, glb, bodyId: 'mikeCar', at: [0, 2.6], ry: 90, doors: ['BR'] }) });
