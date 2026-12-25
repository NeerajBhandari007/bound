// what-if-weakest c01: the same gym after "Then Mr Doyle finds the barbell. The steel is bent where your hand was."
// The barbell on the rack kinks at the middle grip (movable: Doyle picks it up).
import { build as b } from './gym_pe.js';
export { camera, time, post } from './gym_pe.js';
export function build(k) { return b(k, { bentBar: true }); }
