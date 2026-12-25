// what-if-scariest-girl (2026-12-17): the city road of the taxi chase, dawn. The airport sign first, the bus station further on.
import { outdoor } from 'http://local/kit3d/outdoor.js';
export const { camera, time, load, build } = outdoor({ time: 'dusk', camera: { pos: [-2.6, 1.8, 12], at: [1.4, 2.4, -8], fov: 54 }, size: [60, 80], zB: -56, ground: 'pave',
  strips: [{ kind: 'road', x: [-4, 4], z: [-56, 24] }],
  buildings: [{ id: 'busStation', at: [8.2, -9], w: 15, h: 5.2, d: 8, ry: -90, style: 'glass', wall: '#8fa0b4', floors: 1, cols: 6, door: true, glassDoor: true, sign: 'BUS STATION', signBg: '#2d4f86' },
    { at: [-8.4, 4], w: 12, h: 11, d: 7, ry: 90, door: true, cols: 4 }, { at: [-8.4, -9.4], w: 12.5, h: 14, d: 7, ry: 90, wall: '#8d86a6', style: 'plain', cols: 4, door: true }, { at: [-8.4, -23], w: 13, h: 10, d: 7, ry: 90, wall: '#b88a6a', cols: 4, door: true }, { at: [-8.4, -38], w: 14, h: 15, d: 7, ry: 90, wall: '#7f93aa', style: 'plain', cols: 5 },
    { at: [8.4, 7], w: 12, h: 12, d: 7, ry: -90, wall: '#9a6a72', cols: 4, door: true }, { at: [8.4, -25.5], w: 14, h: 13, d: 7, ry: -90, cols: 5, door: true }, { at: [8.4, -41], w: 14, h: 11, d: 7, ry: -90, wall: '#a39ab6', style: 'plain', cols: 5 }],
  put: [{ id: 'taxi', p: 'taxi', at: [1.9, 4], ry: 180, movable: true }, { id: 'tapeCar', p: 'tape_car', at: [1.9, 9], ry: 180, movable: true }, { p: 'bus_shelter', at: [6.0, -5.4], ry: -90 }, { p: 'traffic_light', many: [[4.8, -17.4], [-4.8, -17.4]] }, { p: 'street_light', h: 6, many: [[-4.9, 8, 90], [4.9, 2, -90], [-4.9, -6, 90], [4.9, -14.4, -90], [-4.9, -22, 90], [4.9, -30, -90]] },
    { p: 'street_bin', many: [[5.2, -1.0], [-5.2, 1.2]] }, { p: 'birch_tree', h: 5, many: [[-6.2, 3.6], [6.6, 6.0, 40], [-6.2, -13]] }, { p: 'compact_car', many: [[-3.0, -11.5, 180], [-3.0, -27]] }, { p: 'park_bench', at: [-6.4, -2.6], ry: 90 }],
  signs: [{ id: 'airportSign', movable: true /* camera.clear can take it away */, at: [5.6, -0.2], y: 4.4, w: 3.4, h: 1.3, text: 'AIRPORT', sub: 'next right', icon: 'plane', bg: '#1f6e4c', lit: true }],
  marks: { road: [1.8, 4], roadFar: [1.8, -14], left: [-2, 3], right: [2, 3], kerb: [5.2, 4.4], front: [0, 8] } });
