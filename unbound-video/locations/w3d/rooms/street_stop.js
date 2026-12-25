// what-if-smarter (2026-12-10): Mike's street in the morning = the bunker street with a bus shelter on the near pavement.
import { build as sBuild } from './street.js';
export { camera, time, post } from './street.js';
export function build(k) { return sBuild(k, { busStop: true }); }
