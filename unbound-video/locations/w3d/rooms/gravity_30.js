// the gravity room: 30x, age sixteen (see gravity_room.js)
import { build as gBuild } from './gravity_room.js';
export { camera, time, houseAuto } from './gravity_room.js';
export const build = k => gBuild(k, { num: 30, stuff: 1, own: 0.25 });
