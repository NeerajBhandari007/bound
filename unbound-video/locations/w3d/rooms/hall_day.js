// The school hall by day for an assembly (what-if-smarter c04): both trusses hanging, no prank bucket, no ladder.
import { build as hallBuild } from './hall.js';
export { camera, post } from './hall.js';
export const time = 'day';
export function build(k) { return hallBuild(k, { up: true, plain: true }); }
