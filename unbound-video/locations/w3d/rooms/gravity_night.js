// the gravity room: after the festival, Dad steps into the prints (see gravity_room.js)
import { build as gBuild } from './gravity_room.js';
export { camera, time, houseAuto } from './gravity_room.js';
export const build = k => gBuild(k, { num: 1, stuff: 2, own: 1 });
