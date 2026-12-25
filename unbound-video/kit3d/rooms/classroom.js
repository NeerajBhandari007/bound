// a classroom: the board at the front, desks in rows facing it
import { plan } from 'http://local/kit3d/roomplan.js';
export default plan({ place: 'school', size: [8, 8.6, 3], door: 'right', put: [
  { p: 'class_board', wall: 'back', y: 1.05, h: 1.4 },
  { p: 'teacher_desk', wall: 'back', along: 0.12, off: [0, 0.7] },
  { p: 'globe', on: 'teacher_desk', spot: [0.6, 0] },
  { p: 'office_desk', rows: [2, 3], at: [0, 0.9], space: [2.1, 1.7], facing: 'back' },
  { p: 'school_chair', front: 'office_desk', gap: -0.3 },
  { p: 'book_stack', on: 'office_desk2', spot: [0.4, 0] },
  { p: 'laptop', on: 'office_desk5' },
  { p: 'lockers', wall: 'right', along: 0.55 }, { p: 'lockers', by: 'lockers1', side: 'left', gap: 0 },
  { p: 'waste_basket', corner: 'backRight' } ] });
