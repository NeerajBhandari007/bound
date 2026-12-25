// the hospital waiting room: a row of plastic chairs
import { plan } from 'http://local/kit3d/roomplan.js';
export default plan({ place: 'hospital', size: [6, 5.8, 2.7], door: 'right', put: [
  { p: 'waiting_chair', wall: 'back', n: 4 }, { p: 'noticeboard', wall: 'back', along: 0.3, y: 1.5, h: 0.7 }, { p: 'wall_art', wall: 'back', along: 0.72, y: 1.5 },
  { p: 'drinks_fridge', wall: 'left', along: 0.85 }, { p: 'waste_basket', by: 'drinks_fridge' },
  { p: 'bistro_table', at: [0.2, 0.3], h: 0.5 }, { p: 'book_stack', on: 'bistro_table' }, { p: 'hand_sanitiser', wall: 'right', along: 0.45, y: 1.2 },
  { p: 'houseplant', wall: 'right', along: 0.62, h: 1.2 }, { p: 'wheelchair', wall: 'right', along: 0.85 } ] });
