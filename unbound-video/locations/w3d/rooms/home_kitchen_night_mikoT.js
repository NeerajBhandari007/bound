// LOCKED 2026-12-11 (owner: "yes lock it", darker + bluer): Mike and Dad's kitchen at night the Miko way, as home_kitchen_night.js (TV on, no note). Miko room kit.
import * as miko from '../miko.js';
import { build as kBuild } from './kitchen_mikoT.js';
export { camera, look, background, recipe, post } from './kitchen_mikoT.js';
export const time = 'night';
export const softOpts = miko.soft(true);   // night default (miko.soft)
export function build(k) { return kBuild(k, { night: true, tv: true, noNote: true, movChair: true }); }
