// Your bedroom in the morning (same room as bedroom.js): blue sky and trees in the window, desk lamp off, sun in.
import { build as bBuild } from './bedroom.js';
export { camera, post } from './bedroom.js';
export const time = 'day';
export function build(k) { return bBuild(k, { day: true }); }
