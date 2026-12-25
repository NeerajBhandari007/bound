// what-if-weakest c10: the same gym on the last Monday: "Monday. PE. A brand new pull-up bar." (fresh frame, bright
// bar, a shop tag on a string). The barbell is straight again (a new one on the rack).
import { build as b } from './gym_pe.js';
export { camera, time, post } from './gym_pe.js';
export function build(k) { return b(k, { newBar: true }); }
