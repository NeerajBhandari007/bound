// what-if-scariest-girl (2026-12-17): the hospital's front at dawn: the big white lit sign, glass doors under a canopy, an ambulance.
import { outdoor } from 'http://local/kit3d/outdoor.js';
export const { camera, time, load, build } = outdoor({ time: 'dusk', camera: { pos: [5.2, 1.6, 9.4], at: [-0.6, 2.7, -6], fov: 54 }, size: [64, 48],
  strips: [{ kind: 'road', x: [-32, 32], z: [1.6, 7.6] }, { kind: 'pave', x: [-32, 32], z: [-9, 1.6] }, { kind: 'pave', x: [-32, 32], z: [7.6, 10] }],
  buildings: [{ id: 'hospital', at: [0, -9], w: 26, h: 13, d: 9, style: 'plain', wall: '#dfe4ea', trim: '#b9c6d6', cols: 9, floors: 4, door: true, glassDoor: true, doorW: 3.4, canopy: '#5b8fc0' }, { id: 'hospitalWing', at: [21, -7], w: 14, h: 9, d: 8, style: 'plain', wall: '#cfd7e2', trim: '#b9c6d6', cols: 5 }],
  put: [{ id: 'ambulance', p: 'ambulance', at: [-8.0, -3.2], ry: 60 }, { id: 'taxi', p: 'taxi', at: [1.6, 3.0], ry: -90, movable: true }, { p: 'street_light', h: 5, many: [[-4.8, 0.7], [8.8, 0.7], [-15, 0.7]] }, { p: 'park_bench', many: [[-4.6, -7.0], [5.6, -7.0]] }, { p: 'flower_bed', many: [[2.9, -6.6], [-2.9, -6.6], [3.0, -5.2], [-3.0, -5.2]] },
    { p: 'shade_tree', h: 5.6, many: [[11.6, -3.4]] }, { p: 'round_bush', many: [[8.4, -7.2], [10.3, -7.0, 70], [-11.6, -7.4, 30]] }, { p: 'street_bin', at: [7.2, -7.1] }, { p: 'wheelchair', at: [2.6, -7.9], ry: -20 }],
  signs: [{ id: 'hospitalSign', at: [4.6, -1.6], y: 3.3, w: 4.4, h: 1.5, text: 'HOSPITAL', sub: 'Main entrance', bg: '#f4f7fb', fg: '#2a5f9e', frame: '#2a5f9e', lit: true }],
  marks: { door: [0, -6.8], sign: [3.6, -0.2], kerb: [0.4, 0.6], left: [-1.4, -1.8], right: [1.0, -1.6], front: [0, 0.4] } });
