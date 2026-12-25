// what-if-smarter (2026-12-10): Mike and Dad's kitchen = the family kitchen with a small TV on the counter (the news),
// no lunchbox on the table (the crossword is a 2D prop on it).
import { build as kBuild } from './kitchen.js';
export { time, post } from './kitchen.js';
// camera turned a little right (2026-12-10 c01 staging): the table + both chairs in frame, the fridge still in
export const camera = { pos: [0.75, 1.5, 4.7], at: [0.55, 1.1, -3.0], fov: 54 };
export function build(k) { return kBuild(k, { tv: true, noLunchbox: true, noNote: true }); }
