// Mike and Dad's kitchen by day the Miko way, as home_kitchen.js (the news TV on the counter; owner 2026-12-11 lock note).
import { build as kBuild } from './kitchen_mikoT.js';
export { camera, look, background, recipe, time, softOpts, post } from './kitchen_mikoT.js';
export function build(k) { return kBuild(k, { tv: true }); }
