// what-if-weakest c05: the burning-garage street before "Up and down the street, lights come on.": the neighbours'
// windows dark (the fire and the street lamps stay). garage_street is the same view with the lights on.
import { build as b } from './garage_street.js';
export { camera, time, post } from './garage_street.js';
export function build(k) { return b(k, { lightsOff: true }); }
