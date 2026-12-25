// what-if-bunker: the bunker main room, day one: before Dad writes the rules, no tally yet (same approved look A; only the wall marks differ)
import { build as b } from './bunker.js';
export { camera, post, time } from './bunker.js';
export function build(k) { return b(k, { rules: false, tally: 0 }); }
