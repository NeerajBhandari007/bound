// the sleep lab: a row of beds with curtains between them, the sleep guy's desk
import { plan } from 'http://local/kit3d/roomplan.js';
export const spec = { place: 'hospital', size: [8.8, 7, 2.8], door: 'right', put: [
  { p: 'hospital_bed', wall: 'back', along: 0.16 }, { p: 'hospital_bed', wall: 'back', along: 0.5 }, { p: 'hospital_bed', wall: 'back', along: 0.84 },
  { p: 'bedside_locker', by: 'hospital_bed1', side: 'right' }, { p: 'bedside_locker', by: 'hospital_bed2', side: 'right' }, { p: 'bed_head_panel', wall: 'back', along: 0.5, y: 1.35 },
  { p: 'privacy_curtain', at: [-1.75, -1.2], turn: 90 }, { p: 'privacy_curtain', at: [1.75, -1.2], turn: 90 },
  { p: 'table_lamp', on: 'bedside_locker1' }, { p: 'alarm_clock', on: 'bedside_locker2' },
  { p: 'office_desk', wall: 'left', along: 0.85 }, { p: 'laptop', on: 'office_desk' }, { p: 'office_chair', front: 'office_desk' },
  { p: 'coffee_cup', on: 'office_desk', spot: [0.4, 0] }, { p: 'book_stack', on: 'office_desk', spot: [-0.5, 0] },
  { p: 'crash_cart', wall: 'right', along: 0.62 }, { p: 'medicine_cabinet', wall: 'right', along: 0.45, y: 1.3 } ] };
export default plan(spec);
