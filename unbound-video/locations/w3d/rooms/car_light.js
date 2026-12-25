// what-if-smarter c05: inside Dad's car, from behind the front seats, out through the windscreen at the red light.
import { makeBuild } from './car.js';
export { time, post } from './car.js';
export const camera = { pos: [0.1, 1.32, -0.7], at: [-1.3, 2.2, 7.5], fov: 46 };
export const build = makeBuild({ light: 'red' });
