// the dining room of the house on the hill: Mom's two birthdays (c04, c06), the hugs. Space in front of the table for two people.
import { plan } from 'http://local/kit3d/roomplan.js';
export default plan({ place: 'home', hemi: 0.74, size: [6.8, 7.4, 3.0], walls: 'sage', floor: 'walnut', door: 'right', window: { w: 2.0, y1: 2.5 }, put: [
  { p: 'rug', at: [-0.7, -0.9] },
  { p: 'dining_table', at: [-0.8, -1.0], id: 'table' }, { p: 'chair', around: 'table', n: 4, h: 0.9 }, { p: 'chair', at: [2.05, 0.2], h: 0.9, movable: true },
  { p: 'layer_cake', on: 'table', h: 0.34, movable: true }, { p: 'coffee_cup', on: 'table', spot: [0.6, 0.3] }, { p: 'coffee_cup', on: 'table', spot: [-0.6, -0.3] },
  { p: 'chest_of_drawers', wall: 'back', along: 0.3 }, { p: 'table_lamp', on: 'chest_of_drawers', spot: [-0.5, 0] }, { p: 'herb_pot', on: 'chest_of_drawers', spot: [0.5, 0] },
  { p: 'bookcase', wall: 'back', along: 0.75 }, { p: 'wall_art', wall: 'back', along: 0.3, y: 1.6, h: 0.8 }, { p: 'wall_art', wall: 'back', along: 0.52, y: 1.5 },
  { p: 'olive_tree', corner: 'backLeft' }, { p: 'chandelier', at: [-0.8, -1.0], y: 2.0, h: 1.0 } ] });
