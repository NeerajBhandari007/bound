// what-if-scariest-girl (2026-12-17): the road in front of the dorm, six in the morning. The taxi waits here, Gus's taped car stands behind it.
import { outdoor } from 'http://local/kit3d/outdoor.js';
export const { camera, time, load, build } = outdoor({ time: 'dusk', camera: { pos: [5.4, 1.7, 9.6], at: [-1.2, 1.4, -4], fov: 54 }, size: [64, 48],
  strips: [{ kind: 'road', x: [-32, 32], z: [-1.2, 5.2] }, { kind: 'pave', x: [-32, 32], z: [-3.4, -1.2] }, { kind: 'pave', x: [-32, 32], z: [5.2, 7.4] }, { kind: 'path', x: [-3.6, -1.2], z: [-9.5, -3.4] }],
  buildings: [{ id: 'dorm', at: [-2.4, -9.5], w: 18, h: 10, d: 7, wall: '#c99a78', door: true, sign: 'DORM B', cols: 7 }, { id: 'hallSide', at: [16, -9], w: 14, h: 8, d: 7, cols: 5 }, { id: 'hallSide2', at: [-21, -9], w: 13, h: 8.5, d: 7, cols: 5, wall: '#a8706a' }],
  put: [{ id: 'taxi', p: 'taxi', at: [2.6, 0.4], ry: -90, movable: true }, { id: 'tapeCar', p: 'tape_car', at: [8.2, 0.4], ry: -90, movable: true }, { p: 'compact_car', at: [22, 0.4], ry: -90 },
    { p: 'street_light', h: 5, many: [[-8.6, -2.2], [7.4, -2.2], [20, -2.2]] }, { p: 'shade_tree', h: 6, many: [[6.8, -6.4], [-12.4, -6.2, 80]] }, { p: 'round_bush', many: [[1.4, -8.2], [4.0, -8.3, 60], [-6.6, -8.2, 100]] }, { p: 'park_bench', at: [-6.2, -4.2] }, { p: 'street_bin', at: [-4.4, -3.9] }, { p: 'flower_bed', many: [[-0.4, -4.2], [0.8, -4.2]] }, { p: 'bike_rack', at: [10.6, -5.0] }, { p: 'bicycle', at: [10.3, -4.9], over: true }],
  marks: { door: [-2.4, -7.4], kerb: [0.2, -2.2], road: [-1.4, 2.6], left: [-3.0, 2.4], right: [0.6, 2.6], front: [0, 6.2] } });
