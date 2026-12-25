// TEST view of kitchen_mikoT.js (owner 2026-12-11 kitchen test): closer, angled across the counter, like Miko's kitchen shot.
import { build as kBuild } from './kitchen_mikoT.js';
export { time, look, softOpts, background, recipe, post } from './kitchen_mikoT.js';
export const camera = { pos: [1.3, 1.55, 1.9], at: [-1.2, 1.05, -2.6], fov: 46 };
export function build(k, o = {}) { return kBuild(k, Object.assign({ camera }, o)); }
