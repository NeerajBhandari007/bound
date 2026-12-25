// the living room of the house on the hill: Dad comes home in gloves (c02), things break in his hands (c04)
import { plan } from 'http://local/kit3d/roomplan.js';
export default plan({ place: 'home', size: [7, 7.4, 3.0], walls: 'mauve', floor: 'wood', door: 'right', window: { w: 2.0, y1: 2.5 }, put: [
  { p: 'rug', at: [-0.8, 0.2] }, { p: 'lounge_sofa', at: [-1.0, -1.1], id: 'sofa', turn: 0 },
  { p: 'bookcase', wall: 'back', along: 0.1 }, { p: 'bookcase', wall: 'back', along: 0.45 }, { p: 'chest_of_drawers', wall: 'back', along: 0.8 }, { p: 'table_lamp', on: 'chest_of_drawers', spot: [0.4, 0] }, { p: 'globe', on: 'chest_of_drawers', spot: [-0.4, 0] },
  { p: 'wall_art', wall: 'back', along: 0.8, y: 1.6, h: 0.8 }, { p: 'bedside_table', by: 'sofa', side: 'right' }, { p: 'mug', on: 'bedside_table' }, { p: 'houseplant', wall: 'left', along: 0.75 } ] });
