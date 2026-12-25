// a hospital ward: three beds along the back wall
import { plan } from 'http://local/kit3d/roomplan.js';
export default plan({ place: 'hospital', size: [7.6, 8, 2.8], door: 'right', lights: [[-1.8, -0.8], [1.8, -0.8]], put: [
  { p: 'hospital_bed', wall: 'back', n: 3 },
  { p: 'bedside_locker', by: 'hospital_bed', side: 'left' },
  { p: 'bed_head_panel', wall: 'back', n: 3, y: 1.35 },
  { p: 'iv_stand', by: 'hospital_bed2', side: 'right' },
  { p: 'vital_monitor', by: 'hospital_bed1', side: 'right' },
  { p: 'mug', on: 'bedside_locker2' },
  { p: 'houseplant', on: 'bedside_locker3', h: 0.35 },
  { p: 'scrub_sink', wall: 'left', along: 0.6 },
  { p: 'medicine_cabinet', wall: 'left', along: 0.9, y: 1.2 },
  { p: 'clinical_bin', by: 'scrub_sink' },
  { p: 'hand_sanitiser', wall: 'right', along: 0.35, y: 1.2 },
  { p: 'waiting_chair', wall: 'right', n: 2 },
  { p: 'crash_cart', wall: 'right', along: 0.75 },
  { p: 'wheelchair', at: [1.9, 0.6], turn: -40 } ] });
