// what-if-scariest-girl (2026-12-17): the path through the campus. Main hall at the end, dorm on the left, library on the right,
// lawns, trees, benches, bikes, the hedge the guy jumps into. One list for day, dusk and night.
import { outdoor } from 'http://local/kit3d/outdoor.js';
export const campus = time => outdoor({ time, camera: { pos: [3.4, 1.65, 9.2], at: [-0.9, 1.9, -6], fov: 52 },
  strips: [{ kind: 'path', x: [-1.7, 1.7], z: [-13.2, 18] }, { kind: 'path', x: [-12, 12], z: [-4.6, -2.4] }],
  buildings: [{ id: 'mainHall', at: [0, -14], w: 20, h: 9, d: 8, door: true, sign: 'MAIN HALL', cols: 7 }, { id: 'dorm', at: [-13, -3], w: 16, h: 10, d: 7, ry: 90, wall: '#c99a78', door: true, sign: 'DORM B', cols: 6 }, { id: 'library', at: [13, -3], w: 16, h: 7.5, d: 7, ry: -90, wall: '#a8706a', door: true, sign: 'LIBRARY', cols: 5 }],
  put: [{ p: 'shade_tree', h: 6.2, many: [[-6.4, -8.6], [7.2, -8.2, 70], [-7.6, 3.6, 140], [8.6, 5.2, 30]] }, { p: 'birch_tree', h: 5.2, many: [[4.4, -10.8], [-4.2, -11.2, 60]] },
    { p: 'street_light', h: 4.2, many: [[-2.3, -6.4, 90], [2.3, 1.2, -90], [-2.3, 6.6, 90]] }, { p: 'park_bench', many: [[-2.9, -0.4, 90], [2.9, -6.2, -90]] }, { p: 'street_bin', many: [[-2.7, 1.2]] },
    { id: 'bush', walkIn: true, p: 'round_bush', at: [-3.4, 3.0] }, { p: 'round_bush', h: 0.8, many: [[6.2, -9.6], [-8.9, -8.0, 80], [4.9, 6.4, 40]] }, { p: 'flower_bed', many: [[3.2, -1.2], [4.3, -1.2], [-3.2, -5.8], [3.2, 3.3]] }, { p: 'bike_rack', at: [7.4, -1.4] }, { p: 'bicycle', many: [[7.0, -1.2, 0], [7.9, -1.5, 8]], over: true }],
  signs: [{ id: 'campusSign', at: [3.4, -4.95], y: 1.35, w: 1.5, h: 0.8, text: 'CAMPUS MAP', bg: '#3d5a6e', posts: 2 }],
  marks: { path: [0, 0], pathFar: [0, -7], pathNear: [0.2, 4.2], lawnL: [-4.4, 0.8], lawnR: [4.6, 0.8], bushSide: [-2.2, 3.2], left: [-1.0, 1.4], right: [1.0, 1.2], front: [0.4, 5.2] } });
