// LOCKED 2026-12-11 (owner: "yes lock it"). The Miko-way bedroom in the morning (bedroom_mikoT.js with day: true). Miko room kit.
import * as miko from '../miko.js';
import { build as bBuild } from './bedroom_mikoT.js';
export { camera, look, background, recipe, post } from './bedroom_mikoT.js';
export const softOpts = miko.soft(false, 1.9, { ao: 0.8, bloom: 0.18 });
export const time = 'day';
export function build(k) { return bBuild(k, { day: true }); }
