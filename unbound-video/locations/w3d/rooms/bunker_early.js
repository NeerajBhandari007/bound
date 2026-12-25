// what-if-bunker: the bunker main room, the first weeks: the rules up, a few rows of tally (c02 routine, c03 day 40) (same approved look A; only the wall marks differ)
import { build as b } from './bunker.js';
export { camera, post, time } from './bunker.js';
export function build(k) { return b(k, { tally: 0.06 }); }
