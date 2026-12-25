// the basement in the later years: the crates pushed aside, the way to the steel door free (see mansion_basement.js)
import { build as bBuild } from './mansion_basement.js';
export { load, camera, time, houseAuto, enclosed } from './mansion_basement.js';
export const build = k => bBuild(k, { clear: true });
