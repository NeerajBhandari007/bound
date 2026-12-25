// the lecture hall, statistics: the board, the teacher's desk, rows of desks facing it
import { plan } from 'http://local/kit3d/roomplan.js';
export default plan({ place: 'school', size: [9.6, 10.4, 3.3], door: 'right', window: { w: 4.2, y0: 0.9, y1: 2.6, mid: 0.4 }, put: [
  { p: 'class_board', wall: 'back', along: 0.38, y: 1.05, h: 1.5 }, { p: 'whiteboard', wall: 'back', along: 0.86, y: 0, h: 1.9 }, { p: 'teacher_desk', at: [-3.2, -2.1] }, { p: 'globe', on: 'teacher_desk', spot: [0.6, 0] },
  { p: 'office_desk', rows: [3, 4], at: [-0.1, 1.45], space: [2.05, 1.65], facing: 'back' }, { p: 'school_chair', front: 'office_desk', gap: 0.12 },
  { p: 'laptop', on: 'office_desk2' }, { p: 'laptop', on: 'office_desk7' }, { p: 'book_stack', on: 'office_desk4', spot: [0.3, 0] }, { p: 'book_stack', on: 'office_desk6', spot: [-0.3, 0] }, { p: 'coffee_cup', on: 'office_desk3', spot: [0.4, 0] },
  { p: 'bookcase', wall: 'right', along: 0.42 }, { p: 'noticeboard', wall: 'right', along: 0.6, y: 1.4, h: 0.9 }, { p: 'waste_basket', corner: 'backRight' }, { p: 'houseplant', wall: 'left', along: 0.02, h: 1.3 } ] });
