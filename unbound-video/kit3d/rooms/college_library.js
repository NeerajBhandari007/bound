// the college library: shelves round the walls, reading tables with lamps, the beanbag corner
import { plan } from 'http://local/kit3d/roomplan.js';
export default plan({ place: 'school', size: [8.6, 8.6, 3.1], door: { wall: 'right', mid: 3.4 }, window: { w: 3.2, y0: 0.9, y1: 2.5, mid: 0.6 }, floor: 'wood', band: false, walls: 'cream', put: [
  { p: 'bookcase', wall: 'back', n: 6, h: 2.2 }, { p: 'library_shelf', wall: 'left', along: 0.0, h: 1.9 },
  { p: 'book_stacks', at: [-2.0, -1.15], h: 1.8 }, { p: 'reading_table', at: [1.75, -0.75], h: 1.1 }, { p: 'school_chair', at: [1.1, -0.05], turn: 180 }, { p: 'school_chair', at: [2.3, -0.05], turn: 180 },
  { p: 'beanbag', at: [-1.2, 1.35], turn: 25 }, { p: 'floor_lamp', at: [-2.15, 1.1] }, { p: 'rug', at: [-1.1, 1.5], h: 0.02 }, { p: 'book_stack', at: [-2.15, 1.75] },
  { p: 'houseplant', wall: 'left', along: 0.98, h: 1.3 }, { p: 'library_shelf', wall: 'right', along: 0.55, h: 1.7 }, { p: 'library_shelf', wall: 'right', along: 0.75, h: 1.7 }, { p: 'noticeboard', wall: 'right', along: 0.35, y: 1.5, h: 0.7 }, { p: 'globe', on: 'library_shelf2' } ] });
