// the festival square while the held rig bends and sags (see festival_square.js)
import { build as sBuild } from './festival_square.js';
export { load, camera, time } from './festival_square.js';
export const build = k => sBuild(k, { rig: 'bent' });
