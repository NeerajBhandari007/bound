// the gravity room: 50x, age seventeen, his own prints start (see gravity_room.js)
import { build as gBuild } from './gravity_room.js';
export { camera, time, houseAuto } from './gravity_room.js';
export const build = k => gBuild(k, { num: 50, stuff: 2, own: 0.55 });
