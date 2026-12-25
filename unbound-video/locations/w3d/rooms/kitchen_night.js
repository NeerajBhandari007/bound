// The family kitchen at 2 a.m. (same room as kitchen.js): one warm lamp, blue window, the pickle jar on the table.
import { build as kBuild } from './kitchen.js';
export { camera, post } from './kitchen.js';
export const time = 'night';
export function build(k) { return kBuild(k, { night: true }); }
