// what-if-drunk-crush-taxi (2026-12-19): Mike and Gus's bathroom at night. The small window in the back wall is the one Mike gets stuck in.
import { plan } from 'http://local/kit3d/roomplan.js';
export const spec = { place: 'bathroom', time: 'night', band: '#4d7379', moonI: 0, nightHemi: 0.8, lampI: 14.5, lampCol: '#ffd9a6', lights: [[-0.2, 0.2]], size: [3.8, 4.2, 2.6], door: 'right', window: { wall: 'back', mid: 0, w: 0.86, y0: 1.45, y1: 2.11, open: true }, put: [
  { p: 'vanity', wall: 'left', along: 0.4 }, { p: 'mirror_cabinet', wall: 'left', along: 0.4, y: 1.3 }, { p: 'toilet', wall: 'back', along: 0.14 }, { p: 'bath', wall: 'right', along: 0.3 }, { p: 'towel_rail', wall: 'left', along: 0.8, y: 1.1 }, { p: 'houseplant', wall: 'back', along: 0.82, h: 0.7 }, { p: 'rug', at: [0.0, 0.35], h: 0.012 } ] };
export default plan(spec);
