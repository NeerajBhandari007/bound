// what-if-smarter c05: the same view as car_light, the light gone green.
import { makeBuild } from './car.js';
export { time, post } from './car.js';
export { camera } from './car_light.js';
export const build = makeBuild({ light: 'green' });
