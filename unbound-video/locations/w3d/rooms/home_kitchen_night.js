// what-if-smarter (2026-12-10): the same kitchen at night (one lamp, blue window), the TV on, no note on the table.
import { build as kBuild } from './kitchen.js';
export { post } from './kitchen.js';
// camera turned a little right (2026-12-10 c01 staging): the table + both chairs in frame, the fridge still in
export const camera = { pos: [0.75, 1.5, 4.7], at: [0.55, 1.1, -3.0], fov: 54 };
export const time = 'night';
export function build(k) { return kBuild(k, { night: true, tv: true, noNote: true, movChair: true }); }
