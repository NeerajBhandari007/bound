// what-if-weakest c08: Hill Road bottom (coach stopped at the line) with Mum's car (movable) pulled in at the bottom.
import { build as b } from './hill_road.js';
export { camera, time } from './hill_road.js';
export function build(k) { return b(k, { coachZ: -3.5, mumCar: true }); }
