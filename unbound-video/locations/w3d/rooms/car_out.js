// what-if-drunk-crush-taxi (2026-12-19): the empty night street the car drives along, seen from the side: bakery, laundromat, pharmacy, school.
import { outdoor } from 'http://local/kit3d/outdoor.js';
import { premiumCar, carOutside } from 'http://local/kit3d/premiumcar.js';
import { trafficLight, houseFront, smallWindow } from 'http://local/kit3d/streetbits.js';
export const { camera, time, load, build } = outdoor({ time: 'night', camera: { pos: [-4, 3.0, 14.5], at: [-4, 2.0, -4], fov: 50 }, size: [88, 50], ground: 'pave',
  strips: [{ kind: 'road', x: [-44, 44], z: [-0.6, 7.4] }],
  buildings: [{ id: 'laundromat', at: [7, -4.2], w: 11, h: 6, d: 7, wall: '#8d86a6', style: 'plain', cols: 4, floors: 2, door: true, glassDoor: true, sign: 'LAUNDROMAT', signBg: '#2f5f8a' }, { id: 'pharmacy', at: [19, -4.2], w: 11, h: 7, d: 7, wall: '#b88a6a', cols: 4, floors: 2, door: true, glassDoor: true, sign: 'PHARMACY', signBg: '#2f7a55' }, { id: 'school', at: [-22, -5], w: 18, h: 7.4, d: 8, wall: '#a8706a', cols: 7, floors: 2, door: true, sign: 'SCHOOL', signBg: '#3d4a5e' }, { at: [33, -4.4], w: 14, h: 10, d: 7, wall: '#7f93aa', style: 'plain', cols: 5 }, { at: [0, 19], w: 60, h: 9, d: 5, ry: 180, cols: 20 }],
  put: [{ id: 'bakery', p: 'bakery_shop', h: 6.2, at: [-5.4, -7.6] }, { p: 'street_light', h: 5.6, many: [[-12, -1.5], [1, -1.5], [13, -1.5], [26, -1.5], [-31, -1.5]] }, { p: 'birch_tree', h: 5, many: [[-10.8, -2.6], [25.2, -2.6, 50]] }, { p: 'street_bin', many: [[2.2, -2.2], [14.4, -2.2]] }, { p: 'park_bench', at: [-14.2, -2.4] }],
  use: ['premium_car', 'premium_car_shell'], marks: { front: [-4, 8] },
  extra: (k, { glow, glb, text }) => { k.furniture('bakerySign', { occlude: false, block: false }, () => text('BAKERY', 10.3, 1.12, -5.4, 4.5, -5.29, '#f3e3c6', '#8a2f33')); carOutside(k, { glow, glb, at: [-12, 2.2], ry: 90, size: 1.48, movable: true }); } });
