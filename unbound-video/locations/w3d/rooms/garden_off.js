// design check (what-if-bunker c08): the garden with the hatch open and every window + the street lamp dark (blackout)
import { build as b } from './garden.js';
export { camera, post, time } from './garden.js';
export function build(k) { return b(k, { hatchOpen: true, lightsOff: true }); }
