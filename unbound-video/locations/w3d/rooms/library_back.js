// what-if-scariest-girl (2026-12-17): behind the library. Its brick back wall with the service door, bins, bikes, a bench, bushes, a low wall, the dorm beyond.
import { outdoor } from 'http://local/kit3d/outdoor.js';
export const { camera, time, load, build } = outdoor({ time: 'day', camera: { pos: [3.6, 1.6, 6.6], at: [-0.5, 1.5, -5], fov: 52 },
  strips: [{ kind: 'pave', x: [-8, 8], z: [-4.2, 2.2] }, { kind: 'path', x: [-1.4, 1.4], z: [2.2, 18] }],
  buildings: [{ id: 'libraryWall', at: [0, -4.2], w: 17, h: 7.4, d: 8, wall: '#a8706a', cols: 6, floors: 2, door: '#5b6e64', doorCol: 4, doorW: 1.5 }, { id: 'dormSide', at: [-15, -2], w: 14, h: 10, d: 7, ry: 60, wall: '#c99a78', cols: 5 }],
  put: [{ p: 'park_bench', at: [-1.6, -3.3] }, { p: 'street_bin', at: [-3.2, -3.4] }, { p: 'crate', at: [5.6, -3.4] }, { p: 'cargo_crate', at: [6.9, -3.2], h: 0.9 }, { p: 'bike_rack', at: [-5.7, -3.2] }, { p: 'bicycle', many: [[-6.1, -3.0], [-5.2, -3.3, 10]], over: true },
    { p: 'round_bush', many: [[-8.6, 0.4], [8.7, -1.4, 60], [8.4, 3.6, 120]] }, { p: 'shade_tree', h: 6, many: [[-9.4, 4.2], [10.4, 1.0, 80]] }, { p: 'birch_tree', h: 5.4, many: [[9.8, -8.5]] }, { p: 'street_light', h: 4.2, at: [-4.3, 2.9], ry: 90 }, { p: 'flower_bed', many: [[2.4, 2.9], [3.5, 2.9]] }],
  marks: { wall: [-0.4, -2.2], left: [-1.0, -0.6], right: [1.0, -0.7], bench: [-1.6, -2.4], front: [0.3, 2.4] } });
