// Ivy's room: tidy and dark, one bed, a desk, books, the bag by the door
import { plan } from 'http://local/kit3d/roomplan.js';
export const spec = { place: 'bedroom', size: [4.8, 6, 2.7], door: 'right', walls: 'mauve', put: [
  { p: 'bed', wall: 'back', along: 0.2 }, { p: 'bedside_locker', by: 'bed', side: 'right' }, { p: 'table_lamp', on: 'bedside_locker' },
  { p: 'wardrobe', wall: 'back', along: 0.88 }, { p: 'wall_art', wall: 'back', along: 0.2, y: 1.7 },
  { p: 'office_desk', wall: 'left', along: 0.8 }, { p: 'office_chair', front: 'office_desk' }, { p: 'laptop', on: 'office_desk' }, { p: 'book_stack', on: 'office_desk', spot: [0.5, 0] }, { p: 'mug', on: 'office_desk', spot: [-0.45, 0.1] },
  { id: 'ivyBag', p: 'kit_bag', wall: 'right', along: 0.48, movable: true }, { p: 'floor_lamp', wall: 'left', along: 0.55 }, { p: 'rug', at: [0.1, 0.6], h: 0.02 } ],
  // the wall calendar: this week's Friday ringed in red
  extra: (k, { R }) => k.furniture('wallCalendar', { block: false, occlude: false }, () => { const t = k.tex(512, 640, (g, w, h) => { g.fillStyle = '#f7f3ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#6a4a8c'; g.fillRect(0, 0, w, 150); g.fillStyle = '#fff'; g.font = '700 84px sans-serif'; g.textAlign = 'center'; g.fillText('MARCH', w / 2, 106); g.fillStyle = '#4a3c5c'; g.font = '700 32px sans-serif'; 'MTWTFSS'.split('').forEach((d, i) => g.fillText(d, 52 + i * 68, 200));
      for (let d = 1; d <= 31; d++) { const c = (d + 5) % 7, r = Math.floor((d + 5) / 7), x = 52 + c * 68, y = 262 + r * 68; g.fillStyle = c > 4 ? '#b09ab8' : '#4a3c5c'; g.font = '700 40px sans-serif'; g.fillText(d, x, y); if (d < 18) { g.strokeStyle = '#8d8399'; g.lineWidth = 5; g.beginPath(); g.moveTo(x - 20, y + 4); g.lineTo(x + 20, y - 30); g.stroke(); }
        if (d === 20) { g.strokeStyle = '#e0202c'; g.lineWidth = 11; g.beginPath(); g.ellipse(x, y - 14, 41, 33, -0.2, 0.3, 6.9); g.stroke(); } } });
    const z = R.zB + 0.03, x = -0.02, y = 1.72; k.box(0.48, 0.6, 0.02, '#efe8da', x, y, z, false); k.plane(0.47, 0.59, new k.THREE.MeshLambertMaterial({ map: t }), x, y, z + 0.0115); k.box(0.5, 0.03, 0.035, '#3b2f4a', x, y + 0.3, z, false); }) };
export default plan(spec);
