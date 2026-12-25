// LOCKED 2026-12-13 (owner: "yes lock them and build sheet 2", review/designs/sheet1_places.jpg in what-if-crush-feels-everything)
// The school hall on concert night (what-if-crush-feels-everything c06-c07): same room as hall.js, both trusses
// hanging, no prank bucket, no ladder, an upright piano at stage left (Mr Doyle plays), the mic at the front.
import { build as hallBuild } from './hall.js';
export { camera, time, post } from './hall.js';
export function build(k) { return hallBuild(k, { up: true, plain: true, piano: true }); }
