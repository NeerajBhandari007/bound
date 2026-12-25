// what-if-bunker: the bunker main room, about year 3: tally 0.35 of the wall (c04-c06) (same approved look A; only the wall marks differ)
import { build as b } from './bunker.js';
export { camera, post, time } from './bunker.js';
export function build(k) { return b(k, { tally: 0.35 }); }
