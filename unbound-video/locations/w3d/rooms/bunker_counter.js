// what-if-bunker c03: close-up on the radiation counter on the shelf (same approved look A, year one).
// The dial centre + needle are their own piece (counterDial) so the needle can swing into the red (sprite 'spin').
import { build as b } from './bunker.js';
export { post, time } from './bunker.js';
// head-on to the counter's face on the right wall shelf (sx = xR - 0.24 = 2.56, face at x 2.415, centre z -0.25, y 1.22)
export const camera = { pos: [1.55, 1.24, -0.25], at: [2.56, 1.24, -0.25], fov: 27 };
export function build(k) { return b(k, { tally: 0.06, counterCU: true }); }
