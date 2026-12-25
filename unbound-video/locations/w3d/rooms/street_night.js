// what-if-smarter (2026-12-10) c08: the street at 11:59 p.m., everyone out with their phones. Night sky, warm windows,
// the street lamps on. Camera across the road at the far pavement: the front gates (gateL / gateR at house 3).
import { build as sBuild } from './street.js';
export { post } from './street.js';
export const camera = { pos: [1.6, 1.7, 1.8], at: [1.6, 1.2, -9.0], fov: 50 };
export const time = 'night';
export function build(k) { return sBuild(k, { night: true }); }
