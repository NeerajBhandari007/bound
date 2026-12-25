// the festival square while the front edge of the fallen rig is held up at hand height (see festival_square.js)
import { build as sBuild } from './festival_square.js';
export { load, camera, time } from './festival_square.js';
export const build = k => sBuild(k, { rig: 'held' });
