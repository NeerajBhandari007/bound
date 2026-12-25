// a teenager's bedroom
import { plan } from 'http://local/kit3d/roomplan.js';
export default plan({ place: 'bedroom', size: [5.6, 6.8, 2.6], door: 'right', put: [
  { p: 'rug', at: [0.2, 0.2] },
  { p: 'bed', wall: 'back', along: 0.45 },
  { p: 'bedside_table', by: 'bed', side: 'left' },
  { p: 'table_lamp', on: 'bedside_table', h: 0.4 },
  { p: 'wardrobe', corner: 'backLeft' },
  { p: 'wall_art', wall: 'back', along: 0.45, y: 1.45 },
  { p: 'office_desk', wall: 'right', along: 0.55 },
  { p: 'office_chair', front: 'office_desk', gap: -0.1 },
  { p: 'laptop', on: 'office_desk' }, { p: 'headphones', on: 'office_desk', spot: [0.7, 0] },
  { p: 'chest_of_drawers', wall: 'left', along: 0.75 },
  { p: 'houseplant', on: 'chest_of_drawers', h: 0.4 },
  { p: 'backpack', by: 'office_desk' } ] });
