// what-if-bunker c01 (owner 2026-12-09 draft: "it's day time, why does it get dark"): the street after the blackout:
// the sky stays bright, only the traffic light, street lamps and windows are dark. Same layout as street.js.
import { build as b } from './street.js';
export { camera, post, time } from './street.js';
export function build(k) { return b(k, { lightsOff: true }); }
