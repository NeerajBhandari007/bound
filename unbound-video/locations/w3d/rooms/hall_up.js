// The school hall BEFORE the collapse (same room as hall.js, both trusses still hanging, the prank bucket up top).
import { build as hallBuild } from './hall.js';
export { camera, time, post } from './hall.js';
export function build(k) { return hallBuild(k, { up: true }); }
