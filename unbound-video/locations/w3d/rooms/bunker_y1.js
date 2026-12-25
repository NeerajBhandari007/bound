// what-if-bunker: the bunker main room, about a year of tally (c03 day 365) (same approved look A; only the wall marks differ)
import { build as b } from './bunker.js';
export { camera, post, time } from './bunker.js';
export function build(k) { return b(k, { tally: 0.25 }); }
