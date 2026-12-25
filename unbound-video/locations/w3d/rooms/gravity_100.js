// the gravity room: 100x, age twenty-one (see gravity_room.js)
import { build as gBuild } from './gravity_room.js';
export { camera, time, houseAuto } from './gravity_room.js';
export const build = k => gBuild(k, { num: 100, stuff: 2, own: 1 });
