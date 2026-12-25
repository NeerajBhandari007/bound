// the gravity room: Dad and Mike with the tray between them (see gravity_room.js)
import { build as gBuild } from './gravity_room.js';
export { camera, time, houseAuto } from './gravity_room.js';
export const build = k => gBuild(k, { num: 1, stuff: 2, own: 1, eggs: 'tray' });
