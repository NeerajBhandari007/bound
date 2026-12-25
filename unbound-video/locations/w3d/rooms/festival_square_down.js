// the festival square after the lighting rig fell: its front edge lies on the ground before the stage (see festival_square.js)
import { build as sBuild } from './festival_square.js';
export { load, camera, time } from './festival_square.js';
export const build = k => sBuild(k, { rig: 'down' });
