// what-if-weakest c07: Hill Road bottom seen side-on (camera on the left pavement looking across at the coach's flank),
// so Mike can stand in profile with his hands on the coach front ("You get in front", "It crumples", "You slap").
import { build as b } from './hill_road.js';
export { time } from './hill_road.js';
export const camera = { pos: [-5.0, 1.3, 4.4], at: [1.6, 1.25, -0.6], fov: 60 };
export function build(k) { b(k, { coachZ: -3.5 }); k.mark('coachFront', 0.8, 1.55); k.mark('coachFrontL', 0.2, 1.6); }
