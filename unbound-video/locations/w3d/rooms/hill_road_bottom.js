// what-if-weakest c07: Hill Road with the coach near the bottom, a few metres from Mike (the stop: "The coach stops at the white line").
import { build as b } from './hill_road.js';
export { camera, time } from './hill_road.js';
export function build(k) { return b(k, { coachZ: -3.5 }); }
