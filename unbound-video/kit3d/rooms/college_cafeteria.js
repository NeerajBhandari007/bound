// the college cafeteria: warm and full, tables in rows, serving counter at the back, one big window (what-if-scariest-girl 2026-12-17)
import { plan } from 'http://local/kit3d/roomplan.js';
export default plan({ place: 'cafe', size: [9.6, 9.6, 3.1], door: { id: 'door', wall: 'right', w: 1.7, double: true }, window: { w: 4.0, y0: 0.7, y1: 2.5 }, put: [
  { p: 'back_bar_shelf', wall: 'back', along: 0.28 }, { p: 'service_counter', front: 'back_bar_shelf', gap: 0.75 },
  { p: 'pos_terminal', on: 'service_counter', spot: [0.6, 0] }, { p: 'espresso_machine', on: 'service_counter', spot: [-0.4, 0] },
  { p: 'drinks_fridge', wall: 'back', along: 0.66 }, { p: 'menu_board', wall: 'back', along: 0.48, y: 1.7 }, { p: 'wall_art', wall: 'back', along: 0.85, y: 1.6 },
  { p: 'dining_table', rows: [2, 3] }, { p: 'school_chair', around: 'dining_table', n: 4 },
  { p: 'coffee_cup', on: 'dining_table', spot: [0.45, 0.1] }, { p: 'herb_pot', on: 'dining_table' },
  { p: 'waste_basket', wall: 'right', along: 0.75 }, { p: 'noticeboard', wall: 'right', along: 0.3, y: 1.4, h: 0.8 }, { p: 'houseplant', wall: 'right', along: 0.15, h: 1.3 } ],
  extra: (k, { R }) => { // the name taped on the back of his own chair
    k.furniture('mikePaper', { pad: 0, block: false, occlude: false }, () => { const t = k.tex(384, 256, (g, w, h) => { g.fillStyle = '#fbf8ee'; g.fillRect(0, 0, w, h); g.fillStyle = '#1d1a26'; g.font = '900 130px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MIKE', w / 2, h / 2 + 8); g.fillStyle = '#e9d98a'; g.fillRect(w / 2 - 50, 0, 100, 30); }); const m = k.plane(0.3, 0.2, new k.THREE.MeshLambertMaterial({ map: t }), 0, 0.69, 2.955); m.castShadow = false; });
    k.furniture('window', { block: false, occlude: false }, () => { const m = k.plane(4.0, 1.8, new k.THREE.MeshBasicMaterial({ transparent: true, opacity: 0.02, depthWrite: false }), R.xL + 0.012, 1.6, R.zB + 2, Math.PI / 2); m.userData.mirror = 0.86; m.castShadow = false; }); } });      // the big window gives back who stands before it: the girl in the glass is her real reflection
