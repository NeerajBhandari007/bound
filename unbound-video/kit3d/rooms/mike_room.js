// Mike and Gus's room: two beds, the couch before the TV, a mirror, two students' mess
import { plan } from 'http://local/kit3d/roomplan.js';
export const spec = { place: 'bedroom', size: [6.4, 7.2, 2.7], door: 'right', put: [
  { id: 'bed_mike', p: 'bed', wall: 'back', along: 0.18 }, { id: 'bed_gus', p: 'bed', wall: 'back', along: 0.78 }, { p: 'bedside_table', by: 'bed_mike', side: 'right' },
  { p: 'alarm_clock', on: 'bedside_table' }, { p: 'wall_art', wall: 'back', along: 0.18, y: 1.7 }, { p: 'bookshelf', wall: 'back', along: 0.48 },
  { p: 'dressing_mirror', wall: 'right', along: 0.45 }, { p: 'laundry_basket', wall: 'right', along: 0.62 },
  { p: 'lounge_sofa', at: [0.3, 1.8], turn: -90 }, { p: 'rug', at: [-1.1, 1.8] }, { p: 'chest_of_drawers', wall: 'left', along: 0.66 }, { p: 'television', on: 'chest_of_drawers' },
  { p: 'backpack', at: [2.3, 1.4] }, { p: 'headphones', on: 'bedside_table', spot: [0.15, 0.1] } ] };
export default plan(spec);
