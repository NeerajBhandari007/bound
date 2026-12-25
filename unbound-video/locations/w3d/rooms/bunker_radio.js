// what-if-bunker c04: close-up on the radio on the counter shelf (same approved look A, years 2-6). A cassette window
// under the dial; the two tape reels are their own pieces (radioReelL / radioReelR) so they turn (sprite 'spin'):
// "It's the click of a tape looping. Dad's old tape player makes exactly that sound."
import { build as b } from './bunker.js';
export { post, time } from './bunker.js';
// head-on to the radio face on the right wall shelf (front at x ~2.39, centre z -0.92, y 1.24)
export const camera = { pos: [1.2, 1.3, -0.98], at: [2.54, 1.3, -0.98], fov: 22 };
export function build(k) { return b(k, { tally: 0.3, radioCU: true }); }
