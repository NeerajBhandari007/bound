// a family bathroom
import { plan } from 'http://local/kit3d/roomplan.js';
export default plan({ place: 'bathroom', size: [4.4, 5.6, 2.6], door: 'right', window: { mid: -1.4, w: 1.1, y0: 1.25 }, put: [
  { p: 'vanity', wall: 'back', along: 0.55 },
  { p: 'mirror_cabinet', wall: 'back', along: 0.56, y: 1.3 },
  { p: 'toilet', by: 'vanity', side: 'right', gap: 0.25 },
  { p: 'shower', corner: 'backLeft' },
  { p: 'bath', wall: 'left', along: 0.75 },
  { p: 'towel_rail', wall: 'right', along: 0.75, y: 1.1 },
  { p: 'laundry_basket', wall: 'right', along: 0.6 } ] });
