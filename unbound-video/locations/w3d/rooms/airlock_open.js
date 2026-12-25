// what-if-bunker c08: the airlock with the outer hatch open (white daylight pours down the ladder)
import { build as b } from './airlock.js';
export { camera, post } from './airlock.js';
export const time = 'day';   // hatch open: daylight pours down the ladder (2026-12-09)
export function build(k) { return b(k, { hatchOpen: true }); }
