// Ivy's hospital room: one bed, the very comfortable chair beside it
import { plan } from 'http://local/kit3d/roomplan.js';
export default plan({ place: 'hospital', size: [5, 5.8, 2.7], door: 'right', put: [
  { p: 'hospital_bed', wall: 'back', along: 0.42, rail: 'right' }, { p: 'bed_head_panel', wall: 'back', along: 0.42, y: 1.35 },
  { p: 'vital_monitor', by: 'hospital_bed', side: 'left' }, { p: 'soft_chair', by: 'hospital_bed', side: 'right', gap: 0.35 },
  { p: 'iv_stand', wall: 'back', along: 0.06 }, { p: 'bedside_locker', wall: 'left', along: 0.85 }, { p: 'houseplant', on: 'bedside_locker', h: 0.4 },
  { p: 'medicine_cabinet', wall: 'back', along: 0.82, y: 1.4 }, { p: 'hand_sanitiser', wall: 'right', along: 0.45, y: 1.2 },
  { p: 'waiting_chair', wall: 'right', along: 0.7 }, { p: 'overbed_table', at: [-1.6, 1.1] }, { p: 'water_bottle', on: 'overbed_table' } ] });
