// the gravity room: 80x, age twenty (see gravity_room.js)
import { build as gBuild } from './gravity_room.js';
export { camera, time, houseAuto } from './gravity_room.js';
export const build = k => gBuild(k, { num: 80, stuff: 2, own: 0.75 });
