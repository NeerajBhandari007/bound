// The Miko room kit (owner 2026-12-11: "why are we changing one room after another, aren't we making it generic").
// Every room built the Miko way uses these blocks, so a new room only says WHAT it is (kind of place, size, where the
// windows and lamps are, day or night, its furniture) and gets the locked recipe (references/locked-decisions.md):
//   1 one main light falling off into shade: sun through REAL window holes (walls built around the hole, outside
//     blockers + a roof shape the shaft), or a lamp at night; weak sky light, no flat fill   -> shell(), light(), lamp()
//   2 muted colours of Miko's same kind of place: home warm, school cool sage, bedroom mauve  -> PLACES
//   3 haze: a soft veil centred where the main light is on screen (worked out from the camera), dusky edges -> post()
//   4 lived-in + 6 same ids/marks stay in the room file; 5 the angled view is the room's camera.
// Room files: import * as miko from '../miko.js'; build() calls miko.shell / miko.light (+ miko.lamp at night);
// export const softOpts = miko.soft(night, expo); export const post = miko.post; export const recipe = 'miko'.
// Reference rooms: kitchen_mikoT, classroom_mikoT, bedroom_mikoT (+ _day), kitchen_night_mikoT.
import { lights } from './kit.js';

// 2 colours per kind of place (from the locked rooms). day/night: sky light colours + the night haze tint.
const HOME_DAY = { sky: '#dfe7f0', ground: '#7a6a58', fill: '#e8e2d8' };
const BLUE_NIGHT = { moon: '#8aa4f0', sky: '#3e4a8c', ground: '#1c1a2c', fill: '#3e4a8c', veil: 0.16,
  haze: [[0.35, '120,110,170', 0.06], [1, '40,50,110', 0.04]], edge: '60,66,120' };
const tiles = (cols) => (k, rep) => k.tex(256, 256, (g, w, hh) => { const n = 4, s = w / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = cols[(i * 3 + j * 5) % cols.length]; g.fillRect(i * s, j * s, s, s); }
  g.strokeStyle = 'rgba(90,60,52,0.45)'; g.lineWidth = 3; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, hh); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke(); } }, rep);
const planks = (cols) => (k, rep) => k.planks(cols, rep);
export const PLACES = {
  home: { wall: ['#e2c8ad', '#cdae95'], side: ['#dcc0a5', '#c6a78f'], ceil: '#ece4d8', floor: tiles(['#b98068', '#ad7663', '#c08a70', '#b07a66']),
    day: HOME_DAY, night: BLUE_NIGHT },
  school: { wall: ['#ccd0b8', '#b4b9a0'], side: ['#c6cbb3', '#aeb49b'], ceil: '#e8e6e2', floor: planks(['#9aa0ae', '#9399a8', '#a1a7b4', '#8f95a3']),
    day: HOME_DAY, night: BLUE_NIGHT },
  bedroom: { wall: ['#efe4d2', '#ddd0bc'], side: ['#e9ddca', '#d6c8b2'], ceil: '#ece6dc', floor: planks(['#a7846a', '#9c7a61', '#b08c70']),
    day: { sky: '#eee8e4', ground: '#7a6a58', fill: '#e8e2d8' },
    night: { moon: '#9fb0e8', sky: '#6a5f96', ground: '#2a2230', fill: '#5a4f86', veil: 0.22,
      haze: [[0.45, '160,110,150', 0.08], [1, '60,50,100', 0.03]], edge: '90,75,120' } },
  // bathroom / washroom (2026-12-13, crush c01 + c05): dusty mauve walls, mint and cream check floor (Miko's kitchen floor)
  bathroom: { wall: ['#eef0ec', '#dcdedb'], side: ['#e8eae6', '#d6d8d4'], ceil: '#eeeeea', floor: tiles(['#a9c9b8', '#e4e0d2']),
    day: HOME_DAY, night: BLUE_NIGHT },
};

// floors any room can pick (shell({ floor })): home kitchens tile, living rooms + bedrooms wood, schools grey-blue boards
const FLOORS = { tiles: PLACES.home.floor, wood: PLACES.bedroom.floor, grey: PLACES.school.floor, check: PLACES.bathroom.floor };

// what post() needs, set by shell()/light()/lamp() while the room builds (one room per page)
let ST = {};

/** soft-light settings for a Miko room: night rooms glow a little more. expo = the room's brightness. */
export const soft = (night, expo, o = {}) => Object.assign({ ao: night ? 0.9 : 0.22, bloom: night ? 0.22 : 0.05, rad: 14, keepLights: true, expo: expo != null ? expo : night ? 1.5 : 1.4 }, o);
// night rooms default to 1.5 (owner 2026-12-12 night kitchen: "slightly less dark, not too much"); a room passes its own only with a reason

/** 1 the room shell with real window holes. o: { place, night, camera, size: {xL,xR,zB,zF,h},
 *  windows: [{ wall: 'left'|'right'|'back', a0, a1, y0, y1 }] (a = z on side walls, x on the back wall),
 *  front (wall behind the camera, default true), floor ('tiles' | 'wood' | 'grey' | 'check': else the place's own), floorRep, ceilGlow, seeds: {wall:[rep,seed], side:[rep,seed]} }
 *  Back wall = wall colour; side + front walls = side colour. Returns the room box. */
export function shell(k, o) {
  const { M, plane, box, paint } = k, P = PLACES[o.place || 'home'], night = !!o.night;
  const { xL, xR, zB, zF, h } = o.size, W = xR - xL, D = zF - zB, cz = (zB + zF) / 2, cx = (xL + xR) / 2;
  const sd = Object.assign({ wall: [[2, 1], 17], side: [[3, 1], 5] }, o.seeds || {});
  const wallM = M('#ffffff', { map: paint(P.wall[0], P.wall[1], sd.wall[0], sd.wall[1]) });
  const sideM = M('#ffffff', { map: paint(P.side[0], P.side[1], sd.side[0], sd.side[1]) });
  const wins = o.windows || [];
  ST = { camera: o.camera, night, place: P, wins: [], lamps: [], size: o.size };
  // one wall: full planes between the windows + below/above each; black blockers just outside cast the shaft's shape
  const WALL = {
    left: { lo: zB, hi: zF, m: sideM, seg: (a0, a1, y0, y1) => plane(a1 - a0, y1 - y0, sideM, xL, (y0 + y1) / 2, (a0 + a1) / 2, Math.PI / 2),
      blk: (a0, a1, y0, y1) => box(0.1, y1 - y0, a1 - a0, '#000000', xL - 0.07, (y0 + y1) / 2, (a0 + a1) / 2, false), at: (a, y) => [xL, y, a] },
    right: { lo: zB, hi: zF, m: sideM, seg: (a0, a1, y0, y1) => plane(a1 - a0, y1 - y0, sideM, xR, (y0 + y1) / 2, (a0 + a1) / 2, -Math.PI / 2),
      blk: (a0, a1, y0, y1) => box(0.1, y1 - y0, a1 - a0, '#000000', xR + 0.07, (y0 + y1) / 2, (a0 + a1) / 2, false), at: (a, y) => [xR, y, a] },
    back: { lo: xL, hi: xR, m: wallM, seg: (a0, a1, y0, y1) => plane(a1 - a0, y1 - y0, wallM, (a0 + a1) / 2, (y0 + y1) / 2, zB),
      blk: (a0, a1, y0, y1) => box(a1 - a0, y1 - y0, 0.1, '#000000', (a0 + a1) / 2, (y0 + y1) / 2, zB - 0.07, false), at: (a, y) => [a, y, zB] },
  };
  for (const name of ['back', 'left', 'right']) {
    const w = WALL[name], ws = wins.filter(v => v.wall === name).sort((a, b) => a.a0 - b.a0);
    if (!ws.length) { if (name === 'back') plane(W, h, wallM, cx, h / 2, zB); else w.seg(w.lo, w.hi, 0, h); continue; }
    const cuts = [w.lo, ...ws.flatMap(v => [v.a0, v.a1]), w.hi];
    for (let i = 0; i < cuts.length; i += 2) { const a0 = cuts[i], a1 = cuts[i + 1]; if (a1 - a0 < 1e-6) continue;
      w.seg(a0, a1, 0, h); w.blk(a0 - (i === 0 ? 1 : 0), a1 + (i === cuts.length - 2 ? 1 : 0), -0.1, h + 0.5); }
    for (const v of ws) { w.seg(v.a0, v.a1, 0, v.y0); w.seg(v.a0, v.a1, v.y1, h); w.blk(v.a0, v.a1, -0.1, v.y0); w.blk(v.a0, v.a1, v.y1, h + 0.5);
      ST.wins.push(w.at((v.a0 + v.a1) / 2, (v.y0 + v.y1) / 2)); }
  }
  // roof: the sun only comes in by the windows (reaches past the walls that have none)
  const sideWin = wins.some(v => v.wall !== 'back'), backWin = wins.some(v => v.wall === 'back');
  box(W + (sideWin ? 0.4 : 2), 0.1, D + (backWin ? 0.4 : 2), '#000000', cx, h + 0.07, cz, false);
  if (o.front !== false) plane(W, h, sideM, cx, h / 2, zF, Math.PI);   // behind the camera: bounce light, never seen
  const fr = o.floorRep || [Math.max(1, Math.round(W / 1.4)), Math.max(1, Math.round(D / 1.4))];
  plane(W, D, M('#ffffff', { map: (FLOORS[o.floor] || P.floor)(k, fr) }), cx, 0, cz, 0, -Math.PI / 2);
  const cg = o.ceilGlow != null ? o.ceilGlow : night ? 0.04 : 0.12;
  plane(W, D, M(P.ceil, { emissive: P.ceil, emissiveIntensity: cg }), cx, h, cz, 0, Math.PI / 2);
  k.R.room = { xL, xR, zB, h };
  return Object.assign({ W, D, cz, cx, wallM, sideM }, o.size);
}

/** A plain window look for new rooms: sky picture outside, frame, sill with three plant pots.
 *  Rooms with their own (blinds, curtains) skip this. win = one entry of shell()'s windows. */
export function dressWindow(k, win, o = {}) {
  const { THREE, box, cyl, ball, plane, tex } = k, { xL, xR, zB } = ST.size, night = ST.night;
  const { a0, a1, y0, y1 } = win, len = a1 - a0, am = (a0 + a1) / 2, ym = (y0 + y1) / 2, fr = o.frame || '#efe4d6';
  const sky = tex(256, 192, (g, w, hh) => { const gr = g.createLinearGradient(0, 0, 0, hh); if (night) { gr.addColorStop(0, '#1a1840'); gr.addColorStop(1, '#3c3a72'); } else { gr.addColorStop(0, '#f4d9b8'); gr.addColorStop(1, '#fbeedd'); } g.fillStyle = gr; g.fillRect(0, 0, w, hh);
    if (night) { g.fillStyle = '#f3ecd0'; g.beginPath(); g.arc(200, 40, 12, 0, 7); g.fill(); }
    g.fillStyle = night ? '#1c1a3a' : '#c9a98f'; [[30, 150, 60], [120, 170, 70], [220, 155, 55]].forEach(([x, y, rr]) => { g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); }); });
  // in = metres into the room from the wall; t = size across the wall; a = along the wall
  const side = win.wall !== 'back', s = win.wall === 'right' ? -1 : 1, wx = win.wall === 'right' ? xR : xL;
  const B = (t, hh, l, inn, y, a, sh) => side ? box(t, hh, l, fr, wx + s * inn, y, a, sh) : box(l, hh, t, fr, a, y, zB + inn, sh);
  const skyM = new THREE.MeshBasicMaterial({ map: sky });
  if (side) plane(len + 0.6, y1 - y0 + 0.6, skyM, wx - s * 0.6, ym, am, s * Math.PI / 2); else plane(len + 0.6, y1 - y0 + 0.6, skyM, am, ym, zB - 0.6);
  B(0.08, 0.06, len + 0.1, 0.03, y0, am, false); B(0.08, 0.06, len + 0.1, 0.03, y1, am, false);
  B(0.08, y1 - y0, 0.06, 0.03, ym, a0, false); B(0.08, y1 - y0, 0.06, 0.03, ym, a1, false); if (!o.open) B(0.08, y1 - y0, 0.04, 0.03, ym, am, false);   // open = pushed up, nothing in the way of a climber (2026-12-19)
  B(0.22, 0.04, len + 0.2, 0.1, y0 - 0.02, am, false);
  if (o.plants !== false) for (const [a, c] of [[a0 + 0.3, '#c9785a'], [am + 0.05, '#d8c3a0'], [a1 - 0.25, '#c9785a']]) {
    const p = (inn, y) => side ? [wx + s * inn, y, a] : [a, y, zB + inn];
    cyl(0.07, 0.055, 0.12, c, ...p(0.12, y0 + 0.06)); ball(0.1, '#7f9a6e', ...p(0.12, y0 + 0.2)); }
}

// 4 lived-in (owner 2026-12-11 "fix it in the skill"): the small things every Miko room is full of. A room should have
// plenty (plants, books, pictures, mugs, cushions, a rug); these make them one line each.
/** A potted plant on the floor (y = 0) or on a surface (y). size 1 = knee high. */
export function plant(k, x, z, o = {}) { const s = o.size || 1, y = o.y || 0, pot = o.pot || '#c9785a';
  k.cyl(0.18 * s, 0.14 * s, 0.36 * s, pot, x, y + 0.18 * s, z);
  for (let i = 0; i < 6; i++) { const l = k.ball(0.2 * s, i % 2 ? '#6d8a62' : '#7f9a6e', x + Math.sin(i * 1.1) * 0.14 * s, y + (0.55 + (i % 3) * 0.18) * s, z + Math.cos(i * 1.1) * 0.12 * s); l.scale.set(0.7, 1.25, 0.7); } }
/** A row of n books standing on a shelf top at height y, along x from x0 (back wall shelves). */
export function books(k, x0, y, z, n, o = {}) { const cols = ['#c97a62', '#8fa6c4', '#d9b86a', '#9fb49a', '#b0647a', '#efe8dc', '#7f8fb0'], s = o.seed || 0;
  for (let i = 0; i < n; i++) { if ((i + s) % 5 === 4) continue; const hh = 0.22 + ((i * 5 + s) % 3) * 0.04; k.box(0.1, hh, 0.24, cols[(i + s) % 7], x0 + i * 0.12, y + hh / 2, z, false); } }
/** A framed picture (soft landscape) on a wall: wall 'back' | 'left' | 'right', a = x (back) or z (sides). */
export function picture(k, wall, a, y, o = {}) { const { xL, xR, zB } = ST.size, w = o.w || 0.6, h = o.h || 0.45, fr = o.frame || '#6e5a62';
  const art = k.M('#ffffff', { map: k.tex(64, 48, (g) => { g.fillStyle = o.sky || '#e8c8a8'; g.fillRect(0, 0, 64, 48); g.fillStyle = o.hill || '#9fb49a'; g.beginPath(); g.moveTo(0, 48); g.lineTo(24, 20); g.lineTo(44, 40); g.lineTo(64, 26); g.lineTo(64, 48); g.fill(); }) });
  if (wall === 'back') { k.box(w + 0.1, h + 0.1, 0.03, fr, a, y, zB + 0.02, false); k.plane(w, h, art, a, y, zB + 0.04); }
  else { const s = wall === 'left' ? 1 : -1, x = wall === 'left' ? xL : xR; k.box(0.03, h + 0.1, w + 0.1, fr, x + s * 0.02, y, a, false); k.plane(w, h, art, x + s * 0.04, y, a, s * Math.PI / 2); } }
/** A mug on a surface (y = the surface top). */
/** terrace: a row of joined houses along x, the Miko street (o6fc2Li-plM_60-85_02..14, checked 2026-12-11): deep red
 *  brick with a few cream / pink rendered fronts, low dark slate roofs with chimneys, white window frames, coloured doors,
 *  black railings in front. Any street or outdoor place uses it; the row runs on as far as asked (down the road into the haze).
 *  o: { x0, n, w (house width), z (front face), face (+1 front looks to +z, -1 to -z), lit (window colour), seed,
 *       furn (i => furniture id for the house, or null), rail (true: railings 1.6 m in front),
 *       ry (turn the whole row about the first house, radians: Math.PI / 2 = the row runs away up -z, fronts facing +x),
 *       ground ((x, z) => the ground height in front of that house: a hill. Each house steps to its own height and stands on
 *       a brick plinth that runs down into the slope, as Miko's / real hill terraces) }
 *  Owner 2026-12-12 ("compare with Miko"): hill streets were hand-built as blank boxes because this only did flat rows;
 *  every row of houses in any place, flat or hill, any direction, comes from here (room3d warns on hand-built houses). */
export function terrace(k, o) {
  const { THREE, box, plane, tex } = k, w = o.w || 4.6, H = 5.4, D = 3.2, f = o.face || 1, z = 0, seed = o.seed || 0, ry = o.ry || 0;
  const brick = tex(128, 128, (g, W, Hh) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, Hh); g.fillStyle = 'rgba(40,20,30,0.22)'; for (let y = 0; y < Hh; y += 8) { g.fillRect(0, y, W, 1.5); for (let x = (y / 8 % 2) * 8; x < W; x += 16) g.fillRect(x, y, 1.5, 8); } }, [3, 3]);
  const reds = ['#9a4436', '#a44d3b', '#8c3f35', '#ad5a44', '#94483e'], rend = ['#e6cfae', '#dfb3ac', '#cfd2b8'], doors = ['#2f4f45', '#6e2a2e', '#2a3f6a', '#1f1f26', '#7a5a2a'];
  const lit = o.lit || '#cfd4e2', out = [];
  for (let i = 0; i < o.n; i++) {
    const q = (i * 7 + seed * 3) % 11, x = 0, c = q === 4 ? rend[i % 3] : q === 9 ? rend[(i + 1) % 3] : reds[(i + seed) % reds.length];
    // the whole house is one solid piece on the stage map (nobody walks through it)
    // each house is built at its own origin (front face centre on the ground) and then put in place: along the row, turned, at its ground
    const wx = o.x0 + i * w * Math.cos(ry), wz = o.z - i * w * Math.sin(ry), gy = o.ground ? o.ground(wx, wz) : 0;
    const g = k.furniture((o.furn && o.furn(i)) || (o.id || 'terrace') + i, { occlude: false }, () => {
    if (o.ground) box(w - 0.02, 3.0, D, k.M(c === rend[0] || c === rend[1] || c === rend[2] ? '#8c4a3e' : c, { map: brick }), x, -1.5, z - f * D / 2, false);   // the plinth into the slope
    box(w - 0.02, H, D, k.M(c, { map: q === 4 || q === 9 ? null : brick }), x, H / 2, z - f * D / 2);
    // the roof: two low slate slopes (rise 1.1 m), a ridge, a chimney on every other party wall
    const th = Math.atan2(1.1, D / 2), L = Math.hypot(1.1, D / 2) + 0.25, roof = k.M(i % 3 === 1 ? '#6a6f78' : '#9a4e3c');
    for (const s of [1, -1]) { const m = box(w + 0.01, 0.12, L, roof, x, H + 0.55, z - f * D / 2 + s * f * D / 4, false); m.rotation.x = s * f * th; }
    if (i % 2 === 0) { box(0.7, 1.1, 0.5, k.M(c, { map: brick }), x - w / 2, H + 1.2, z - f * D / 2, false); box(0.8, 0.1, 0.6, '#3e3640', x - w / 2, H + 1.78, z - f * D / 2, false);
      for (const dx of [-0.18, 0.18]) k.cyl(0.07, 0.07, 0.3, '#b0563e', x - w / 2 + dx, H + 1.95, z - f * D / 2, false); }
    // windows (white frames, a glazing bar) and the door with its step
    const zf = z + f * 0.012, win = (wx, wy, ww, wh) => { plane(ww, wh, new THREE.MeshBasicMaterial({ color: lit }), wx, wy, zf, f < 0 ? Math.PI : 0);
      for (const [bw, bh, bx, by] of [[ww + 0.14, 0.08, wx, wy - wh / 2], [ww + 0.14, 0.08, wx, wy + wh / 2], [0.08, wh, wx - ww / 2, wy], [0.08, wh, wx + ww / 2, wy], [0.05, wh, wx, wy], [ww, 0.05, wx, wy + wh * 0.1]]) box(bw, bh, 0.06, '#f1ece4', bx, by, z + f * 0.03, false);
      box(ww + 0.24, 0.1, 0.16, '#e8e1d6', wx, wy - wh / 2 - 0.06, z + f * 0.08, false); };
    const dl = (i + seed) % 2 ? 1 : -1;
    win(x - dl * 0.95, 1.55, 1.3, 1.3); win(x - dl * 0.95, 3.85, 1.1, 1.15); win(x + dl * 1.2, 3.85, 0.9, 1.15);
    plane(0.95, 2.1, k.M(doors[(i + seed) % doors.length]), x + dl * 1.2, 1.07, zf, f < 0 ? Math.PI : 0); box(1.15, 0.1, 0.1, '#f1ece4', x + dl * 1.2, 2.17, z + f * 0.05, false);
    box(1.2, 0.14, 0.4, '#b9b2aa', x + dl * 1.2, 0.07, z + f * 0.2, false);
    if (o.rail) { const rz = z + f * 1.6; box(w, 0.05, 0.05, '#1e1c22', x, 1.0, rz, false); box(w, 0.05, 0.05, '#1e1c22', x, 0.25, rz, false);
      for (let b = -w / 2 + 0.12; b < w / 2; b += 0.24) if (Math.abs(x + b - (x + dl * 1.2)) > 0.55) k.cyl(0.018, 0.018, 1.0, '#1e1c22', x + b, 0.55, rz, false); }
    });
    g.position.set(wx, gy, wz); g.rotation.y = ry; g.updateMatrixWorld(true);
    { const F = k.R.furniture[k.R.furniture.length - 1], bb = new THREE.Box3().setFromObject(g, true); F.box = [bb.min.x, bb.max.x, bb.min.z, bb.max.z]; F.top = bb.max.y; }
    out.push({ x: wx, z: wz, y: gy, c });
  }
  return out;
}

/** cityBlock: one tall city building (4-5 storeys, shop front below, its own pattern of lit windows, a snowy or plain roof edge):
 *  what stands round a town square or a main street (terrace = the low brick rows; this = the tall ones). One solid piece on the
 *  stage map. o: { x, z (its middle), w, h, ry (0 = the front looks to +z), i (number: colour + windows), id, snow (default true), dark (no lit shop) } */
export function cityBlock(k, o) {
  const { THREE, M, tex } = k, w = o.w || 7.8, h = o.h || 11, i = o.i || 0, D = 5, rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647, glow = c => new THREE.MeshBasicMaterial({ color: c });
  const col = ['#c4503a', '#f2e2b8', '#e8b440', '#4f8fd0', '#e07838', '#6aa458'][i % 6];
  const front = tex(256, 320, (g, W, H) => { const r = rnd(11 + i * 7); g.fillStyle = col; g.fillRect(0, 0, W, H); for (let y = 0; y < 5; y++) for (let x = 0; x < 4; x++) { const on = r() < 0.55; g.fillStyle = 'rgba(20,16,34,0.5)'; g.fillRect(18 + x * 60, 18 + y * 58, 40, 42); g.fillStyle = on ? (r() < 0.7 ? '#ffd58a' : '#ffe9bd') : '#3c4468'; g.fillRect(21 + x * 60, 21 + y * 58, 34, 36); g.fillStyle = 'rgba(20,16,34,0.45)'; g.fillRect(37 + x * 60, 21 + y * 58, 3, 36); } g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, H - 6, W, 6); });
  return k.furniture((o.id || 'block') + i, { occlude: false, pad: 0 }, () => { const g = new THREE.Group(), put = (geo, m, x, y, z) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); g.add(q); };
    put(new THREE.BoxGeometry(w, h, D), M(col), 0, h / 2, 0); put(new THREE.PlaneGeometry(w, h - 3.3), new THREE.MeshBasicMaterial({ map: front, color: '#ffffff' }), 0, h / 2 + 1.55, D / 2 + 0.02);
    put(new THREE.BoxGeometry(w + 0.4, 0.4, D + 0.4), M(o.snow === false ? '#6a6f78' : '#e9ecf6'), 0, h + 0.1, 0); put(new THREE.BoxGeometry(w * 0.86, 0.5, 1.2), M(['#b84a4a', '#3f7d6b', '#d09a3c'][i % 3]), 0, 2.9, D / 2 + 0.4);
    put(new THREE.PlaneGeometry(w * 0.8, 2.1), glow(o.dark ? '#3c4468' : '#ffd9a0'), 0, 1.45, D / 2 + 0.04); g.position.set(o.x, 0, o.z); g.rotation.y = o.ry || 0; k.add(g, false); });
}

/** car: the Miko small car (A2qgnQC-ZQA_f2, checked 2026-12-12): one smooth rounded body (rounded bonnet and boot, sloped
 *  windscreen, a curved roof), big glass side windows split by a pillar, round headlamps, light hubcaps, a crisp outline.
 *  Owner 2026-12-12 "compare with Miko": our cars were stacked boxes. Every car in every place comes from here.
 *  At (x, y, z) facing +x; o: { len (default 3.8) }. Returns the meshes (to turn as one piece). */
export function car(k, x, y, z, c, o = {}) {
  const { THREE, box, cyl } = k, L = o.len || 3.8, s = L / 3.8, Wd = 1.5, out = [];
  const P = (pts) => { const sh = new THREE.Shape(); sh.moveTo(pts[0][0] * s, pts[0][1]); for (const p of pts.slice(1)) p.length === 2 ? sh.lineTo(p[0] * s, p[1]) : sh.quadraticCurveTo(p[0] * s, p[1], p[2] * s, p[3]); return sh; };
  const solid = (sh, depth, col, bevel, ink) => { const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 10 });
    g.translate(0, 0, -depth / 2); g.computeBoundingBox(); const bb = g.boundingBox, cx = (bb.min.x + bb.max.x) / 2, cy = (bb.min.y + bb.max.y) / 2; g.translate(-cx, -cy, 0);
    const m = new THREE.Mesh(g, typeof col === 'string' ? k.M(col) : col); m.position.set(x + cx, y + cy, z); k.add(m, false);
    if (ink) { const e = 0.024, sz = [bb.max.x - bb.min.x, bb.max.y - bb.min.y, bb.max.z - bb.min.z], h = new THREE.Mesh(g, k.INK); h.userData.ink = true; h.scale.set(1 + e / sz[0], 1 + e / sz[1], 1 + e / sz[2]); m.add(h); }
    out.push(m); return m; };
  // the body: one side profile (x along the car, y up) pushed out to the car's width with rounded edges
  solid(P([[-1.72, 0.3], [1.72, 0.3], [1.93, 0.3, 1.93, 0.52], [1.93, 0.7], [1.9, 0.9, 1.55, 0.93], [0.78, 0.98], [0.5, 1.02, 0.12, 1.5], [-0.2, 1.6, -1.0, 1.58],
    [-1.35, 1.56, -1.6, 1.02], [-1.93, 0.95, -1.93, 0.7], [-1.93, 0.52], [-1.93, 0.3, -1.72, 0.3]]), Wd, c, 0.09, true);
  // glass: windscreen, side windows and rear window as one pane set just outside the body, under the roof
  const glass = k.M('#a9c3d6'), gs = solid(P([[0.8, 1.0], [0.2, 1.43], [-0.95, 1.45], [-1.5, 1.0], [0.8, 1.0]]), Wd + 0.02, glass, 0.1, false);   // bevel 0.1 > the body's 0.09: the glass sits just proud of the body
  gs.castShadow = false;
  // the pillar between the side windows, the sill under them, round headlamps, tail lamps, bumpers, hubcaps
  out.push(box(0.12 * s, 0.52, Wd + 0.22, c, x - 0.34 * s, y + 1.25, z, false));
  for (const sz of [-1, 1]) { const hl = cyl(0.12, 0.12, 0.06, '#fff3c8', x + 1.99 * s, y + 0.72, z + sz * 0.52, true, 20); hl.rotation.z = Math.PI / 2; out.push(hl);
    out.push(box(0.05, 0.16, 0.28, '#c8322e', x - 2.0 * s, y + 0.78, z + sz * 0.55, false));
    out.push(box(0.16, 0.04, 0.03, '#e2e2e6', x + 0.15 * s, y + 0.88, z + sz * (Wd / 2 + 0.105), false));   // door handle
    out.push(box(0.025, 0.55, 0.02, '#2a2630', x + 0.5 * s, y + 0.66, z + sz * (Wd / 2 + 0.1), false));   // door seam
    const mi = k.ball(0.09, c, x + 0.7 * s, y + 1.08, z + sz * (Wd / 2 + 0.17), true); mi.scale.set(1, 0.8, 0.6); out.push(mi); }
  out.push(box(0.12, 0.16, Wd + 0.1, '#d9d9dd', x + 2.01 * s, y + 0.4, z, true), box(0.12, 0.16, Wd + 0.1, '#d9d9dd', x - 2.01 * s, y + 0.4, z, true));
  for (const dx of [-1.25 * s, 1.25 * s]) for (const dz of [-0.78, 0.78]) { const w = cyl(0.33, 0.33, 0.24, '#3a3943', x + dx, y + 0.33, z + dz, true); w.rotation.x = Math.PI / 2; out.push(w);   // tyre: dark grey, not black (draft 1 2026-12-13: black tyres read as blobs close up)
    const h = cyl(0.16, 0.16, 0.26, '#d4d0da', x + dx, y + 0.33, z + dz, false); h.rotation.x = Math.PI / 2; out.push(h); }
  return out;
}

export function mug(k, x, y, z, colour) { k.cyl(0.045, 0.04, 0.1, colour || '#e9e1d6', x, y + 0.05, z); }

/** A warm lamp (night's main light, or a small glow by day). pos = the light; o: { i, dist, decay, shadow, radius,
 *  bulb: [x,y,z] | false, bulbR, main (the haze centres on it at night), colour } */
export function lamp(k, pos, o = {}) {
  const { THREE } = k, L = new THREE.PointLight(o.colour || '#ffc98e', o.i != null ? o.i : 5, o.dist || 4, o.decay || 1.6);
  L.position.set(...pos); k.S.add(L);
  // the shadow comes from a soft spot light pointing down from the lamp: a round lamp's own soft shadow drew swirl rings
  // on the ceiling, walls and table (2026-12-12). The round light keeps the glow, the spot gives the pool under the table.
  if (o.shadow) { const Sp = new THREE.SpotLight(o.colour || '#ffc98e', L.intensity, (o.dist || 4) * 1.4, 1.1, 0.7, o.decay || 1.6);
    Sp.position.set(...pos); Sp.target.position.set(pos[0], 0, pos[2]); Sp.castShadow = true; Sp.shadow.mapSize.set(2048, 2048); Sp.shadow.bias = -0.0005;
    if (o.radius) Sp.shadow.radius = o.radius; L.intensity *= 0.6; k.S.add(Sp, Sp.target); }
  if (o.bulb !== false) k.ball(o.bulbR || 0.08, new THREE.MeshBasicMaterial({ color: '#fff0d0' }), ...(o.bulb || [pos[0], pos[1] + 0.1, pos[2]]), false);
  if (o.main) ST.lamps.push(pos);
  return L;
}

/** A warm pendant lamp over a table (owner 2026-12-11: the people's corner gets a warm glow, like kitchen_mikoT):
 *  shade + cord + bulb + light, hung from the ceiling at (x, z). At night it is the main light (shadows, haze on it). */
export function pendant(k, x, z, o = {}) { const h = ST.size.h, night = ST.night;
  k.cyl(0.16, 0.26, 0.18, o.shade || '#d9a36a', x, h - 0.4, z, false);   // the shade casts no shadow: its own bulb under it drew swirl rings on the ceiling + walls (2026-12-12)
  k.cyl(0.01, 0.01, 0.3, '#3a2e30', x, h - 0.15, z, false);
  return lamp(k, [x, h - 0.6, z], night ? { i: o.i || 5.0, dist: 3.6, decay: 1.8, shadow: true, main: true } : { i: o.i || 1.4, dist: 4.5, decay: 1.6 }); }

/** 1 the one main light: low sun (day) or moon (night) through the windows, a weak sky light, almost no fill.
 *  o: { sunPos, sunAt, sunI, hemi } (defaults: low from outside the first window) */
export function light(k, o = {}) {
  const P = ST.place, night = ST.night, c = night ? P.night : P.day, sz = ST.size;
  let { sunPos, sunAt } = o;
  if (!sunPos && ST.wins.length) { const [wx, wy, wz] = ST.wins[0], out = wx <= sz.xL + 1e-6 ? [-1, 0] : wx >= sz.xR - 1e-6 ? [1, 0] : [0, -1];
    sunPos = [wx + out[0] * 6 + (out[1] ? 1 : 0), wy + 1.8, wz + out[1] * 5.2 + (out[0] ? 4 : 0)];   // low: the shaft crosses the room onto the back (big surfaces facing the camera, like kitchen_mikoT)
    sunAt = [(sz.xL + sz.xR) / 2 - out[0] * 0.5, 0, out[1] ? (sz.zB + sz.zF) / 2 + 0.5 : sz.zB + 1.2]; }   // side window: aim near the back wall (kitchen_mikoT), so the light lands where the camera looks
  const L = lights(k.S, Object.assign({ sunPos, sunAt, sun: night ? c.moon : '#ffe9cc', sunI: night ? 2.2 : 8, hemi: night ? 0.4 : 0.55,
    sky: c.sky, ground: c.ground, fill: c.fill, fillI: night ? 0.05 : 0.06 }, { sunPos, sunAt }, pick(o, ['sunI', 'hemi'])));
  const big = Math.max(sz.xR - sz.xL, sz.zF - sz.zB) >= 8.5, e = big ? 9 : 7;
  Object.assign(L[1].shadow.camera, { left: -e, right: e, top: e, bottom: -e, far: big ? 40 : 30 }); if (big) L[1].shadow.mapSize.set(4096, 4096); L[1].shadow.camera.updateProjectionMatrix();
  return L;
}
const pick = (o, ks) => Object.fromEntries(ks.filter(x => o[x] != null).map(x => [x, o[x]]));

// where a 3D point lands on the plate (0..1), from the room camera
function onScreen(cam, p, aspect = 16 / 9) {
  const [px, py, pz] = cam.pos; let f = cam.at.map((v, i) => v - cam.pos[i]); const n = Math.hypot(...f); f = f.map(v => v / n);
  let r = [-f[2], 0, f[0]]; const rn = Math.hypot(...r); r = r.map(v => v / rn);
  const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  const d = [p[0] - px, p[1] - py, p[2] - pz], dot = (a) => a[0] * d[0] + a[1] * d[1] + a[2] * d[2], z = dot(f), t = Math.tan(cam.fov * Math.PI / 360);
  return [0.5 + dot(r) / z / t / aspect / 2, 0.5 - dot(u) / z / t / 2];
}

/** 3 haze: a soft veil centred on the main light (night: the main lamp; day: the windows), then dusky edges.
 *  Rooms: export const post = miko.post; */
export function post(o2, W, H) {
  const night = ST.night, src = night && ST.lamps.length ? ST.lamps : ST.wins;
  let fx = 0.5, fy = 0.42;
  if (src.length && ST.camera) { const pts = src.map(p => onScreen(ST.camera, p, W / H)); fx = pts.reduce((s, p) => s + p[0], 0) / pts.length; fy = pts.reduce((s, p) => s + p[1], 0) / pts.length; }
  veil(o2, W, H, fx, fy); soften(o2, W, H);
}
function veil(o2, W, H, fx, fy) {
  const night = ST.night, P = ST.place;
  fx = Math.min(0.95, Math.max(0.05, fx)); fy = Math.min(0.8, Math.max(0.2, fy));
  o2.globalCompositeOperation = 'screen';
  let g = o2.createRadialGradient(W * fx, H * fy, 0, W * fx, H * fy, W * (night ? 0.6 : 0.75));
  if (night) { g.addColorStop(0, `rgba(255,190,130,${P.night.veil})`); for (const [at, c, a] of P.night.haze) g.addColorStop(at, `rgba(${c},${a})`); }
  else { g.addColorStop(0, 'rgba(255,214,170,0.32)'); g.addColorStop(0.5, 'rgba(230,190,170,0.13)'); g.addColorStop(1, 'rgba(200,170,180,0.04)'); }
  o2.fillStyle = g; o2.fillRect(0, 0, W, H);
  o2.globalCompositeOperation = 'multiply';
  const ex = fx < 0.5 ? 0.45 : 0.55, ey = night ? 0.5 : 0.45;
  g = o2.createRadialGradient(W * ex, H * ey, W * (night ? 0.3 : 0.32), W * 0.5, H * 0.5, W * 0.78); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, `rgba(${night ? P.night.edge : '150,120,140'},1)`);
  o2.fillStyle = g; o2.fillRect(0, 0, W, H); o2.globalCompositeOperation = 'source-over';
}
// soft highlights (owner 2026-12-11): sunlit things stay bright but never burn to white (a white blob behind people
// in a blurred close-up pulls the eye); Miko's brightest spots are cream, not white
function soften(o2, W, H) {
  const im = o2.getImageData(0, 0, W, H), d = im.data, knee = 200, keep = 0.45;
  for (let i = 0; i < d.length; i += 4) for (let c = 0; c < 3; c++) { const v = d[i + c]; if (v > knee) d[i + c] = knee + (v - knee) * keep; }
  o2.putImageData(im, 0, 0);
}

// ================================================================ HOUSE STYLE (owner 2026-12-11)
// "make a skill which handles everything": ANY room, old or new, of any kind of place (a bakery, a street, a spaceship,
// a place nobody drew before) gets our look automatically, with nothing tuned per room. render.html runs it on every
// room not built with the kit above (recipe 'house'). Three steps, all place-free:
//   restyle()  light: one main light falling off into shade (strong sun / moon, weak sky light, no flat fill; lamps kept)
//   housePost() haze centred on the brightest part of the picture + dusky edges, then grade()
//   grade()    colour: the picture's brightness spread, colour amount and the colour cast of its shadows / middle /
//              lights are moved onto OUR numbers (house_style.js, measured from the owner-approved rooms by
//              tools/house_style.py). The room keeps its own colours (a red bus stays red), only softer and in our light.
import { TARGET } from './house_style.js';

/** the house step, called after the room's build(). mod = the room module (time, camera); view = 'left' | 'right' for the
 *  angled (Miko three-quarter) view of the room, else the room's own straight view. Returns the camera to render with.
 *  Owner 2026-12-11 (kitchen / classroom sheet): a grade alone is not the look. Every room, any place, also gets
 *    - pastel colours: every painted surface lighter and softer (big surfaces most), blacks stay black   -> pastel()
 *    - night = the blue night: blue sky light + moonlight, the warm lamp only where people are            -> below
 *    - the night lamp over where people sit (table > desk > sofa > bed), not over a counter                -> lampOver()
 *    - a window in a side wall with the sun / moon falling in as a shaft (rooms of a building, not 'any')  -> window()
 *    - the angled view (view left / right): the camera from one side looking across the room, as Miko's wides */
// outdoors by day: Miko's street frames (o6fc2Li-plM_60-85_09..14, measured 2026-12-11) have deeper darks and brighter
// lights than our rooms, and a neutral-pink cast (no beige-yellow). Owner: "the street is still not like Miko".
const OUT_DAY = { L: [0.30, 0.53, 0.65, 0.81, 0.95], C: [0.095, 0.16], ab: [[0.0, -0.015], [0.01, 0.02], [0.008, 0.035]] };
// outdoors at night: Miko's night streets (ONoCwX6iIcg_200-225_10/13/16, DrbKUPpOrlU_60-85_20/23, measured 2026-12-11) are
// lighter than our night rooms and lavender-blue all through, with warm lit windows (ours came out dark navy).
const OUT_NIGHT = { L: [0.22, 0.31, 0.37, 0.46, 0.80], C: null, ab: [[0.018, -0.055], [0.019, -0.055], [0.022, -0.03]] };
const MIKO_SHADE = { sky: '#cfe0f5', ground: '#b8a890' };   /* TOI TEST: clear sky fill, warm ground bounce */   // day sky light: mauve from above, violet bounce (Miko shadows)
const HAZE = { day: '#dfe6ee', night: '#2c2858', any: '#4e4860' };   // depth haze colour: far things fade into pink-violet (Miko)
export function restyle(k, mod, view) {
  const night = mod.time === 'night' || mod.time === 'any';   // 'any' = windowless lamp-lit rooms
  const R0 = k.R.room, indoor = !!R0 && R0.h <= 4.5 && R0.zF != null && mod.houseAuto !== false, outDay = !indoor && !night;
  pastel(k, outDay);
  let sun = null;
  k.S.traverse(o => { if (o.isDirectionalLight && o.castShadow && (!sun || o.intensity > sun.intensity)) sun = o; });
  k.S.traverse(o => {
    if (o.isHemisphereLight) { o.intensity = night ? (mod.time === 'night' ? 0.5 : 0.3) : 2.1; if (night && mod.time === 'night') { o.color.set(BLUE_NIGHT.sky); o.groundColor.set(BLUE_NIGHT.ground); } else if (!night) { o.color.set(MIKO_SHADE.sky); o.groundColor.set(MIKO_SHADE.ground); } else if (mod.time === 'any') { o.color.lerp(new k.THREE.Color(MIKO_SHADE.sky), 0.5); o.groundColor.lerp(new k.THREE.Color(MIKO_SHADE.ground), 0.5); } }   // shadows go mauve-violet (Miko)
    else if (o.isDirectionalLight) { if (o === sun) { o.intensity = night ? Math.max(o.intensity * 1.5, 0.8) : 2.7; o.shadow.radius = 14; if (mod.time === 'night') o.color.set(BLUE_NIGHT.moon); else if (!night) o.color.set(outDay ? '#fff8ec' : '#fff0dc'); } else o.intensity = Math.min(o.intensity, 0.06); }
    else if (o.isPointLight || o.isSpotLight) { if (night) o.intensity *= 1.5; }
  });
  // the old kit ceiling glows (emissive 0.45): down to the room kit's ceiling glow, else it is the brightest thing in the room
  if (R0) k.S.traverse(o => { if (o.isMesh && o.geometry && o.geometry.type === 'PlaneGeometry' && Math.abs(o.position.y - R0.h) < 0.02 && Math.abs(o.rotation.x - Math.PI / 2) < 0.01 && o.material && o.material.emissiveIntensity > 0.12) o.material.emissiveIntensity = night ? 0.04 : 0.12; });
  let camera = mod.camera;
  ST = { camera, night, any: mod.time === 'any', place: { night: BLUE_NIGHT }, out: !indoor && !night, outN: !indoor && mod.time === 'night', wins: [], lamps: [], size: R0, house: true, G: null, F: null, keep: false, deep: k.S.userData.deep || 0 };
  // a lamp that must keep its colour (userData.keep: traffic light, buckle light): no film curve on it, and grade() leaves its strong colour alone (2026-12-19)
  k.S.traverse(o => { if (o.isMesh && o.userData.keep && o.material && o.material.isMeshBasicMaterial) { o.material.toneMapped = false; ST.keep = true; } });
  if (indoor) {
    if (view === 'left' || view === 'right') camera = angled(mod.camera, R0, view === 'right' ? 1 : -1);
    ST.camera = camera;
    if (mod.time === 'day' || mod.time === 'night' || mod.time === 'dusk') {
      let win = sideWindows(k, R0)[0];
      if (!win) win = addWindow(k, R0, camera, mod.time === 'night');
      if (win) shaft(k, win, mod.time === 'night', sun);
    }
    if (night) lampOver(k, R0);
    // mirror / glass on a side wall (owner 2026-12-12 sample sheet: the bedroom mirror glowed white at night): a plain
    // unlit panel with no picture on it reflects the room, so at night it goes as dark as the room around it
    if (night) k.S.traverse(o => { if (!o.isMesh || o.userData.solid || o.userData.hall || o.userData.ink || !o.material || !o.material.isMeshBasicMaterial || o.material.map || !o.geometry || o.geometry.type !== 'PlaneGeometry') return;
      const p = new k.THREE.Vector3(); o.getWorldPosition(p); const pr = o.geometry.parameters, area = (pr.width || 0) * (pr.height || 0);
      if (area > 0.3 && (Math.abs(p.x - R0.xL) < 0.2 || Math.abs(p.x - R0.xR) < 0.2)) { o.material = o.material.clone(); o.material.color.set("#343a52"); } });   // a dark blue-grey sheen, as the night room it reflects
    dress(k, R0);
    // dusky ceiling (Miko: the light comes in low through the windows, the ceiling sits in shade) and cream bulbs, not white (owner 2026-12-11 gym)
    k.S.traverse(o => { if (!o.isMesh || !o.material || o.userData.ink) return; const m = o.material;
      if (o.geometry && o.geometry.type === 'PlaneGeometry' && Math.abs(o.position.y - R0.h) < 0.05 && m.color && !m.userData?.dusk) { m.color.multiplyScalar(0.62); m.userData = Object.assign(m.userData || {}, { dusk: true }); }
      else if (m.isMeshBasicMaterial && m.color && o.position.y > R0.h - 0.6 && m.color.r + m.color.g + m.color.b > 2.7) m.color.set('#f2dcb8'); });
    // ceiling fixtures cast no sun shadow (owner 2026-12-11 gym: round dark blobs on the floor from the ceiling lamps)
    k.S.traverse(o => { if (!o.isMesh || o.userData.ink) return; const bb = new k.THREE.Box3().setFromObject(o); if (bb.min.y > 2.3 && bb.max.y >= R0.h - 0.3 && bb.max.y <= R0.h + 0.05) o.castShadow = false; });
  } else { if (R0 && mod.enclosed !== true) openSky(k, R0, mod.time === 'night', mod.groundY); if (view === 'left' || view === 'right') camera = alongView(mod.camera, view === 'right' ? 1 : -1); }   // outdoors: open sky, look down the street
  ST.camera = camera;
  // depth haze: the far part of the place fades into pink-violet (none near the camera, about a third at the far end of a street)
  const dist = Math.hypot(...camera.pos.map((v, i) => v - camera.at[i])), near = indoor ? dist * 0.9 : Math.max(dist * 0.9, 14);   // outdoors the haze starts past the near houses (test 2026-12-11: at 10 m the far side was gone)
  if (new URLSearchParams(location.search).get('fog') !== '0') k.S.fog = new k.THREE.Fog(HAZE[mod.time === 'night' ? 'night' : mod.time === 'any' ? 'any' : 'day'], near, near + (indoor ? 28 : 60));
  if (k.S.userData.skyLight) k.S.userData.skyLight(k.S, sun);      // the far haze and, in the evening, the light take the colours of that sky
  return camera;
}

// outdoors there is no box: the walls and ceiling the place was built in (sky painted on them) go, and a sky all round
// plus ground to the horizon come in, so no corner or edge shows (owner 2026-12-11: "clear mark of boundary in the sky").
// Sky colours from Miko's street (o6fc2Li-plM_60-85_13): pale pink-grey near the top, the haze colour at the horizon.
// gy: where the ground to the horizon lies (default just under the floor). A place up in the air (a bridge deck, a rooftop)
// exports groundY = the height of the land below it, so the drop shows (owner 2026-12-12 "build everything": the motorway bridge)
function openSky(k, R, night, gy) {
  const { THREE } = k, W = R.xR - R.xL, D = R.zF - R.zB, hide = [];
  k.S.traverse(o => { if (!o.isMesh || !o.geometry || o.geometry.type !== 'PlaneGeometry') return; const p = o.geometry.parameters, P = o.position;
    const big = (a, b) => a > 0.7 * b;
    if (((Math.abs(P.z - R.zB) < 0.05 || R.zF != null && Math.abs(P.z - R.zF) < 0.05) /* the one behind the first camera too (2026-12-18: it stood there as a painted wall) */ && big(p.width, W)) || ((Math.abs(P.x - R.xL) < 0.05 || Math.abs(P.x - R.xR) < 0.05) && big(p.width, D)) || (Math.abs(P.y - R.h) < 0.05 && big(p.width, W))) hide.push(o); });
  hide.forEach(o => o.visible = false);
  const hz = night ? HAZE.night : HAZE.day, top = night ? '#141634' : '#8fbbe8', mid = night ? '#232650' : '#d6e6f4';
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, top); gr.addColorStop(0.38, mid); gr.addColorStop(0.5, hz); gr.addColorStop(1, hz); g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  if (night) { g.fillStyle = 'rgba(255,250,235,0.8)'; let q = 7; for (let i = 0; i < 160; i++) { q = (q * 16807) % 2147483647; const x = q % 1024; q = (q * 16807) % 2147483647; g.fillRect(x, q % 200, 1.5, 1.5); } }
  else { g.fillStyle = 'rgba(255,248,244,0.55)'; g.filter = 'blur(6px)'; let q = 11; for (let i = 0; i < 9; i++) { q = (q * 16807) % 2147483647; const x = q % 1024; q = (q * 16807) % 2147483647; const y = 90 + q % 110;
      for (const [dx, dy, r] of [[0, 0, 26], [28, 4, 20], [-26, 6, 18], [12, -12, 18]]) { g.beginPath(); g.arc(x + dx, y + dy, r, 0, 7); g.fill(); } } g.filter = 'none'; }
  // a place from kit3d/outdoor.js brings its own painted sky (kit3d/sky.js): clouds, stars, the hour, a far skyline on the horizon (owner 2026-12-17)
  const own = k.S.userData.sky && k.S.userData.sky(); if (own) g.canvas.width = 1;
  // the sky is the scene background (drawn behind everything at any distance; the camera only sees 80 m, so a sky
  // object out there was cut off and the dark default showed, test 2026-12-11). Top of the picture = straight up,
  // middle = the horizon, below it = the haze colour, where the ground fades in.
  const tx = new THREE.CanvasTexture(own ? own.canvas : c); tx.colorSpace = THREE.SRGBColorSpace; tx.mapping = THREE.EquirectangularReflectionMapping; k.S.background = tx;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), new THREE.MeshStandardMaterial({ color: own ? own.foot : night ? '#2a2836' : '#a89a9c', roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.set((R.xL + R.xR) / 2, gy != null ? gy : -0.03, (R.zB + R.zF) / 2); ground.receiveShadow = true; ground.userData.backdrop = true; if (own) ground.userData.noLine = true; k.S.add(ground);
}

// outdoors, the angled view looks down the street: the camera ends up looking 50 degrees along the road (either way), a little wider
function alongView(c, s) {
  // it stands nearer the road first (a third of the way toward what the straight view looks at), as Miko's street shots
  // stand at the kerb (test 4, 2026-12-11: from far back it was mostly empty pavement)
  c = { pos: [c.pos[0] + (c.at[0] - c.pos[0]) * 0.35, c.pos[1], c.pos[2] + (c.at[2] - c.pos[2]) * 0.35], at: c.at, fov: c.fov };
  const dx = c.at[0] - c.pos[0], dz = c.at[2] - c.pos[2], a = s * 50 * Math.PI / 180 - Math.atan2(dx, -dz), ca = Math.cos(a), sa = Math.sin(a);
  return { pos: c.pos.slice(), at: [c.pos[0] + dx * ca - dz * sa, c.at[1], c.pos[2] + dx * sa + dz * ca], fov: c.fov + 6 };
}

// lived-in: bare stretches of wall get small things (pictures, posters, a notice board), as Miko's rooms are full of them.
// A stretch is bare when nothing tall stands against it, no door or window is there, and nothing already hangs there.
function dress(k, R) {
  const { THREE } = k, hung = [], b = new THREE.Box3();
  k.S.traverse(o => { if (!o.isMesh || !o.geometry) return; b.setFromObject(o); if (b.max.y < 1.2 || b.min.y > 2.6) return; const sx = b.max.x - b.min.x, sz = b.max.z - b.min.z; if (sx * sz > 4 || Math.max(sx, sz) > 3) return;
    if (b.min.x - R.xL < 0.25) hung.push(['left', b.min.z, b.max.z]); if (R.xR - b.max.x < 0.25) hung.push(['right', b.min.z, b.max.z]); if (b.min.z - R.zB < 0.25) hung.push(['back', b.min.x, b.max.x]); });
  const cols = [['#e8c8a8', '#9fb49a'], ['#c9d6e6', '#8fa6c4'], ['#efd9b0', '#c97a62'], ['#d9c2d6', '#7f8fb0']];
  let n = 0;
  for (const wall of ['back', 'left', 'right']) {
    const lo = wall === 'back' ? R.xL + 0.6 : R.zB + 0.6, hi = wall === 'back' ? R.xR - 0.6 : Math.min(R.zF, ST.camera.pos[2]) - 1.4, busy = [];
    for (const d of k.R.doors) if (d.wall === wall) busy.push([d.a0 - 0.3, d.a1 + 0.3]);
    for (const f of k.R.furniture) { const [x0, x1, z0, z1] = f.box; if (f.top < 1.4) continue;
      if (wall === 'back' && z0 - R.zB < 0.9) busy.push([x0 - 0.2, x1 + 0.2]); if (wall === 'left' && x0 - R.xL < 0.9) busy.push([z0 - 0.2, z1 + 0.2]); if (wall === 'right' && R.xR - x1 < 0.9) busy.push([z0 - 0.2, z1 + 0.2]); }
    for (const [w, a0, a1] of hung) if (w === wall) busy.push([a0 - 0.4, a1 + 0.4]);
    busy.sort((p, q) => p[0] - q[0]); let a = lo, placed = 0;
    for (const [b0, b1] of [...busy, [hi, hi]]) { while (Math.min(b0, hi) - a >= 1.2 && placed < 2) { const c = cols[n++ % cols.length], big = n % 3 === 0;
        picture(k, wall, a + 0.6, 1.65, { w: big ? 0.7 : 0.5, h: big ? 0.5 : 0.65, sky: c[0], hill: c[1] }); a += 1.8; placed++; }
      a = Math.max(a, b1); if (a >= hi) break; }
  }
}

// the angled view: the camera moves a quarter of the room's width to one side (and a little up) and looks back across
// the room, as kitchen_mikoT (owner-approved) and Miko's room wides. s = +1 from the right, -1 from the left.
// 2026-12-12 (owner: "first look in miko all angles"): Miko's angled wides (bedroom, courtroom, booth, agent office)
// TURN the camera 30-40 degrees so the back wall clearly slants and one side wall fills that side, from higher up looking
// down a little. The old view only slid sideways (looked almost straight). Now: a third of the width to one side,
// 0.45 m higher, turned ANGLE_YAW degrees across the room, tilted down a touch, a little wider.
const ANGLE_YAW = 32;
function angled(c, R, s) {
  const W = R.xR - R.xL, cx = (R.xL + R.xR) / 2, x = Math.max(R.xL + 0.6, Math.min(R.xR - 0.6, cx + s * 0.33 * W));
  const dz = c.at[2] - c.pos[2], t = Math.tan(ANGLE_YAW * Math.PI / 180);
  return { pos: [x, c.pos[1] + 0.45, c.pos[2]], at: [x - s * t * Math.abs(dz), c.at[1] - 0.65, c.pos[2] + dz], fov: c.fov + 4 };
}

// windows already in a side wall: picture planes (sky) on the left / right wall (never a doorway's hallway, userData.solid)
// an open doorway to the outside marked userData.window counts too: it lets the day in as a window does (hero tent 2026-12-12: a tent got a glass window added)
function sideWindows(k, R) {
  const out = []; k.S.traverse(o => { if (!o.isMesh || (o.userData.solid && !o.userData.window) || o.userData.hall || !o.material || !o.material.isMeshBasicMaterial || !o.material.map || !o.geometry || o.geometry.type !== 'PlaneGeometry') return;
    const p = o.geometry.parameters, wall = Math.abs(o.position.x - R.xL) < 0.12 ? 'left' : Math.abs(o.position.x - R.xR) < 0.12 ? 'right' : null;
    if (wall && p.width > 0.5 && p.height > 0.5 && o.position.y > 0.6) out.push({ wall, a0: o.position.z - p.width / 2, a1: o.position.z + p.width / 2, y0: o.position.y - p.height / 2, y1: o.position.y + p.height / 2 }); });
  return out.sort((a, b) => (b.a1 - b.a0) - (a.a1 - a.a0));
}

// a new window in the side wall away from the camera's side, in the longest free stretch (no door, no tall furniture
// against it), toward the back of the room. Returns the window, or null when no wall has room for one.
function addWindow(k, R, cam, night) {
  const camSide = cam.pos[0] - (R.xL + R.xR) / 2, walls = Math.abs(camSide) > 0.3 ? [camSide > 0 ? 'left' : 'right'] : ['left', 'right'];
  let best = null;
  for (const wall of walls) {
    const x = wall === 'left' ? R.xL : R.xR, lo = R.zB + 0.4, hi = Math.min(R.zF, cam.pos[2]) - 1.6, busy = [];
    for (const d of k.R.doors) if (d.wall === wall) busy.push([d.a0 - 0.25, d.a1 + 0.25]);
    for (const f of k.R.furniture) { const [x0, x1, z0, z1] = f.box; if (f.top > 0.95 && (wall === 'left' ? x0 < x + 0.9 : x1 > x - 0.9)) busy.push([z0 - 0.15, z1 + 0.15]); }
    busy.sort((a, b) => a[0] - b[0]); let z = lo;
    for (const [b0, b1] of [...busy, [hi, hi]]) { const g0 = z, g1 = Math.min(b0, hi); if (g1 - g0 >= 1.3 && (!best || g1 - g0 > best.g1 - best.g0)) best = { wall, g0, g1 }; z = Math.max(z, b1); if (z >= hi) break; }
  }
  if (!best) return null;
  const len = Math.min(1.8, best.g1 - best.g0 - 0.2), am = best.g0 + 0.1 + len / 2, win = { wall: best.wall, a0: am - len / 2, a1: am + len / 2, y0: 1.0, y1: Math.min(R.h - 0.35, 2.25) };
  const { THREE, box, plane, tex } = k, s = win.wall === 'left' ? 1 : -1, wx = win.wall === 'left' ? R.xL : R.xR, ym = (win.y0 + win.y1) / 2, hh = win.y1 - win.y0, fr = '#efe4d6';
  const sky = tex(256, 192, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); if (night) { gr.addColorStop(0, '#1a1840'); gr.addColorStop(1, '#3c3a72'); } else { gr.addColorStop(0, '#f4d9b8'); gr.addColorStop(1, '#fbeedd'); } g.fillStyle = gr; g.fillRect(0, 0, w, h);
    if (night) { g.fillStyle = '#f3ecd0'; g.beginPath(); g.arc(200, 40, 12, 0, 7); g.fill(); }
    g.fillStyle = night ? '#1c1a3a' : '#c9a98f'; [[30, 150, 60], [120, 170, 70], [220, 155, 55]].forEach(([x, y, rr]) => { g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); }); });
  plane(len, hh, new THREE.MeshBasicMaterial({ map: sky }), wx + s * 0.012, ym, am, s * Math.PI / 2);
  for (const [t, h_, l, y, a] of [[0.08, 0.06, len + 0.1, win.y0, am], [0.08, 0.06, len + 0.1, win.y1, am], [0.08, hh, 0.06, ym, win.a0], [0.08, hh, 0.06, ym, win.a1], [0.08, hh, 0.04, ym, am], [0.08, 0.04, len, ym, am]]) box(t, h_, l, fr, wx + s * 0.03, y, a, false);
  box(0.2, 0.04, len + 0.2, fr, wx + s * 0.1, win.y0 - 0.02, am, false);   // sill
  return win;
}

// the sun (day) or moon (night) falling in through a side window: a spot light outside, shaped like the window panes,
// low and from the front so the bright patch crosses the floor toward the back of the room (kitchen_mikoT). The room's
// own sun steps back to a weak fill so this is the one main light.
function shaft(k, win, night, sun) {
  const { THREE } = k, s = win.wall === 'left' ? -1 : 1, R = ST.size, wx = win.wall === 'left' ? R.xL : R.xR, am = (win.a0 + win.a1) / 2, ym = (win.y0 + win.y1) / 2;
  const cookie = new THREE.CanvasTexture((() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256);
    g.filter = 'blur(6px)'; g.fillStyle = '#fff'; g.fillRect(40, 40, 176, 176); g.filter = 'none'; g.fillStyle = '#000'; g.fillRect(124, 30, 8, 196); g.fillRect(30, 124, 196, 8); return c; })());
  const pos = [wx + s * 5, ym + 2.4, am + 2.2], dist = Math.hypot(5, 2.4, 2.2), size = Math.max(win.a1 - win.a0, win.y1 - win.y0);
  const L = new THREE.SpotLight(night ? BLUE_NIGHT.moon : '#ffd6a0', night ? 1.6 : 7, 0, Math.atan((size * 0.62) / dist), 0.2, 0);
  L.position.set(...pos); L.target.position.set(wx - s * 0.6, ym - 0.2, am - 0.3); L.map = cookie; L.castShadow = true; L.shadow.mapSize.set(2048, 2048); L.shadow.radius = 10; L.shadow.bias = -0.0005;
  k.S.add(L); k.S.add(L.target);
  L.shadow.radius = 18;
  if (sun && !night) { sun.intensity = 0; sun.castShadow = false; }   // indoors the sun only comes in through the window (owner 2026-12-11: the gym light "doesn't make sense", the sun shone through solid walls and left a blob on the floor) (classroom 2026-12-12: even a weak shadowless sun painted the whole wall facing the window a different colour; the window beam is the sun)
  ST.wins.push([wx, ym, am]);
}

// the warm lamp at night hangs where people are: over the table (else desk, sofa, bed). A lamp already within a metre of
// it becomes the main light; else a pendant is hung there and the other lamps go down to a small glow.
function lampOver(k, R) {
  const order = [/table/i, /desk/i, /sofa|couch/i, /bed/i];
  let f = null; for (const re of order) { f = k.R.furniture.find(q => re.test(q.id) && !/teacher/i.test(q.id)); if (f) break; }
  if (!f) return;
  const cx = (f.box[0] + f.box[1]) / 2, cz = (f.box[2] + f.box[3]) / 2, pts = [];
  k.S.traverse(o => { if (o.isPointLight) pts.push(o); });
  const near = pts.find(o => Math.hypot(o.position.x - cx, o.position.z - cz) < 1.0);
  if (near) { Object.assign(near, { intensity: Math.max(near.intensity, 5), distance: 3.6, decay: 1.8 }); near.castShadow = true; ST.lamps.push(near.position.toArray()); return; }
  for (const o of pts) { o.intensity *= 0.3; o.castShadow = false; o.distance = Math.min(o.distance || 2.5, 2.5); }   // the other lamps: a small local glow, the blue night around them
  ST.night = true; pendant(k, cx, cz);
}

// pastel colours: every lit surface's colour (or its painted texture) lighter and softer; walls, floor and ceiling the
// most, furniture a little less (so things still stand out), near-blacks stay dark (tyres, a blackboard)
// outDay (owner 2026-12-12 "compare with Miko": our day streets came out pale brown, Miko's keep green grass and trees,
// red brick, coloured cars; measured C90 29-35 vs ours 23-26, green 0-3% vs 0-21%): outdoors by day colours are softened
// less and keep their own hue (no pink nudge, so grass stays green)
function pastel(k, outDay) { return;
  const done = new Set(), push = (L, a, b, w) => { const C = Math.hypot(a, b), lift = Math.min(1, Math.max(0, (L - 0.22) / 0.2));
    const L2 = L + (0.86 - L) * (outDay ? 0.1 : 0.2) * w * lift, f = 1 - (outDay ? 0.12 : w >= 1 ? 0.4 : 0.2) * w;
    if (outDay) return toRgb(L2, a * f, b * f);   // big surfaces (floor, walls) muted more: Miko's colour sits in the people and props, not a bright orange floor (owner 2026-12-11 gym)   // Miko keeps colours rich (check 2026-12-11): small softening only
    return toRgb(L2, a * f + 0.008 * w, b * f - 0.002 * w); };
  k.S.traverse(o => { if (!o.isMesh || o.userData.ink || !o.material || o.material.isMeshBasicMaterial || done.has(o.material)) return; const m = o.material; done.add(m);
    let w = 0.6; if (o.geometry && o.geometry.type === 'PlaneGeometry') { const p = o.geometry.parameters; if (p.width * p.height > 6) w = 1; }   // walls, floor, ceiling (a blackboard keeps its green)
    if (m.map && m.map.image && m.map.image.getContext && !done.has(m.map)) { done.add(m.map); const c = m.map.image, g = c.getContext('2d'), im = g.getImageData(0, 0, c.width, c.height), d = im.data;
      for (let i = 0; i < d.length; i += 4) { const r = push(...toLab(d[i], d[i + 1], d[i + 2]), w); d[i] = r[0]; d[i + 1] = r[1]; d[i + 2] = r[2]; } g.putImageData(im, 0, 0); m.map.needsUpdate = true; }
    if (m.color) { const c = m.color.clone().convertLinearToSRGB(), r = push(...toLab(c.r * 255, c.g * 255, c.b * 255), w); m.color.setRGB(r[0] / 255, r[1] / 255, r[2] / 255, k.THREE.SRGBColorSpace); } });
}

const lin = (c) => c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
const gam = (c) => c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
function toLab(r, g, b) { r = lin(r / 255); g = lin(g / 255); b = lin(b / 255);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s, 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s]; }
function toRgb(L, a, b) { const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960771 * l - 0.7034186147 * m + 1.7076147010 * s].map(v => 255 * gam(Math.min(1, Math.max(0, v)))); }

// the same numbers tools/house_style.py measures, from the neutral frame of the picture
function measure(d, W, H) {
  const Ls = [], Cs = [], px = [];
  for (let y = Math.round(H * 0.1); y < H * 0.9; y += 6) for (let x = Math.round(W * 0.1); x < W * 0.9; x += 6) { const i = (y * W + x) * 4, p = toLab(d[i], d[i + 1], d[i + 2]); Ls.push(p[0]); Cs.push(Math.hypot(p[1], p[2])); px.push(p); }
  const pc = (A, q) => { const s = A.slice().sort((a, b) => a - b); return s[Math.floor(q / 100 * (s.length - 1))]; };
  const L = [5, 25, 50, 75, 95].map(q => pc(Ls, q)), ab = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (const p of px) { const k = p[0] < L[1] ? 0 : p[0] > L[3] ? 2 : 1; ab[k][0] += p[1]; ab[k][1] += p[2]; ab[k][2]++; }
  return { L, C: [pc(Cs, 50), pc(Cs, 90)], ab: ab.map(v => [v[0] / Math.max(1, v[2]), v[1] / Math.max(1, v[2])]) };
}

/** colour step: move the picture onto our numbers. The mapping is worked out once per room (first picture) and reused
 *  for every other picture of it (plates without a movable piece, sprites) so they all match. s = strength. */
/** a place whose own blacks fill much of the picture (a car's black trim) says how dark they stay: scene userData.deep = OKLab lightness. Without it the house grade lifts the darkest 5% to the day level, whatever the lights (2026-12-19, the car at dawn) */
export const deepen = (T, deep) => deep ? { ...T, L: [deep, ...T.L.slice(1)] } : T;
export function grade(o2, W, H, s = 0.85) {
  const T = deepen(ST.outN ? Object.assign({}, OUT_NIGHT, { C: TARGET.night.C }) : ST.night ? TARGET.night : ST.out ? OUT_DAY : TARGET.day, ST.deep), im = o2.getImageData(0, 0, W, H), d = im.data;
  if (!ST.G) { const M = measure(d, W, H), cs = Math.min(1.35, Math.max(0.4, T.C[0] / Math.max(1e-4, M.C[0])));   // never adds colour (pastel stays pastel)
    // the cast moves toward ours but at most 0.015 per channel, and colour is cut to no less than 75%: the place keeps its own
    // colours (space stays blue, lit night windows stay warm), only nudged into our light (2026-12-11 test: an uncapped
    // cast turned space brown)
    const cap = (v) => Math.max(-0.015, Math.min(0.015, v));
    ST.G = { M, cs: Math.pow(Math.max(0.9, cs), s), dab: M.ab.map((v, i) => [cap((T.ab[i][0] - v[0] * cs) * s), cap((T.ab[i][1] - v[1] * cs) * s)]) }; }
  // speed (2026-12-12, owner "why is it taking so long"): the colour of a pixel depends only on its own r,g,b, so each
  // distinct colour is worked out once per room and reused: the same picture, bit for bit, 10-20x faster (a room has
  // ~0.1-1 M colours in 13 M pixels). The table is reset whenever the room's mapping (ST.G) is made.
  if (!ST.GC || ST.GCfor !== ST.G) { ST.GC = new Int32Array(1 << 24); ST.GCfor = ST.G; }
  const GC = ST.GC, q8 = new Uint8ClampedArray(3);
  const { M, cs, dab } = ST.G, sL = M.L, tL = T.L;
  // a bright place (snow, a white room: its middle brighter than our 75%) stays bright and near-neutral (crush 2026-12-14,
  // owner sheet: the snowy field read pink - the snow was pulled down into the shadow band and got the violet shadow cast)
  // outdoors only (2026-12-15: it also took the warm colour out of the approved school corridor)
  const bright = ST.out && sL[2] > tL[3], vB = bright ? 0.3 : 1;
  const mapL = (x) => { let i = 0; while (i < 3 && x > sL[i + 1]) i++; const t = (x - sL[i]) / Math.max(1e-4, sL[i + 1] - sL[i]); let y = tL[i] + t * (tL[i + 1] - tL[i]); if (bright) y = Math.max(y, x - 0.06); return Math.min(1, Math.max(0, x + (y - x) * s)); };
  const sm = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
  for (let i = 0; i < d.length; i += 4) { const key = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2], hit = GC[key]; if (hit) { d[i] = (hit >> 16) & 255; d[i + 1] = (hit >> 8) & 255; d[i + 2] = hit & 255; continue; }
    let [L, a, b] = toLab(d[i], d[i + 1], d[i + 2]);
    const wH = sm(sL[2], sL[3] + 0.05, L), wS = 1 - sm(sL[1] - 0.05, sL[2], L), wM = Math.max(0, 1 - wH - wS);
    const wB = sm(0.1, 0.28, L);   // near-blacks keep no cast (black tyres stayed black, 2026-12-11 sheet)
    const vS = vB * (ST.any ? 0.6 : ST.night ? 0 : 1) * (ST.out && a < -0.012 ? 0.25 : 1);   // outdoors by day greens keep their green (no violet on grass / trees)   // lamp-lit rooms: some violet, a bit less than 0.4 (owner 2026-12-11: "tone it down a bit", not remove; full violet = blue stains)   // Miko: shadows lean mauve-violet, lights lean warm amber (check 2026-12-11)
    if (bright && Math.hypot(a, b) < 0.07) { const k2 = 1 - 0.75 * sm(sL[1], sL[2], L); a *= k2; b *= k2; }   // bright place: its near-neutral surfaces (snow) lose the light's tint
    const Cx = Math.hypot(a, b), Cm = ST.out ? 0.085 : 0.055, kC = Cx > Cm ? (Cm + (Cx - Cm) * 0.4) / Cx : 1; a *= kC; b *= kC;   // strongest colours capped near Miko's (their p90 ~0.065, our gym 0.079)
    const rgb = toRgb(mapL(L), a * cs + (dab[0][0] * wS + dab[1][0] * wM + dab[2][0] * wH) * wB * vB + (0.012 * wS + 0.004 * wH) * vS, b * cs + (dab[0][1] * wS + dab[1][1] * wM + dab[2][1] * wH) * wB * vB + (-0.026 * wS + 0.016 * wH) * vS);
    // lights keep their glow (lit windows, lamps, screens: the brightest few % of the picture), 2026-12-11 night street test
    let wG = sm(sL[4], sL[4] + 0.12, L) * (ST.night ? 1 : 0.5);
    if (ST.keep) wG = Math.max(wG, sm(0.15, 0.19, Cx));   // only the pure colour of a lamp is this strong
    q8[0] = rgb[0] + (d[i] - rgb[0]) * wG; q8[1] = rgb[1] + (d[i + 1] - rgb[1]) * wG; q8[2] = rgb[2] + (d[i + 2] - rgb[2]) * wG;
    d[i] = q8[0]; d[i + 1] = q8[1]; d[i + 2] = q8[2]; GC[key] = (1 << 24) | (q8[0] << 16) | (q8[1] << 8) | q8[2]; }
  o2.putImageData(im, 0, 0);
}

/** haze + edges + colour for a house-style room (render.html calls it in place of a room's own post). The haze centres
 *  on the brightest part of the picture (the window, the lamp, the sunny side of the street), found once per room. */
// animated 3D shots (2026-12-14 action test): forget the haze centre so the next housePost finds it for the new shot.
// Rooms never call it; plates are unchanged.
export function houseRefocus() { if (ST) ST.F = null; }
export function houseFocus(f) { const was = ST && ST.F; if (ST && f !== undefined) ST.F = f; return was; }
export function housePost(o2, W, H) {
  if (!ST.F) { const gw = 48, gh = 27, c = document.createElement('canvas'); c.width = gw; c.height = gh; const g = c.getContext('2d'); g.filter = 'blur(2px)'; g.drawImage(o2.canvas, 0, 0, gw, gh);
    const q = g.getImageData(0, 0, gw, gh).data; let best = -1, bx = 0.5, by = 0.42;
    for (let y = 3; y < gh - 3; y++) for (let x = 3; x < gw - 3; x++) { const i = (y * gw + x) * 4, v = q[i] * 0.2126 + q[i + 1] * 0.7152 + q[i + 2] * 0.0722; if (v > best) { best = v; bx = (x + 0.5) / gw; by = (y + 0.5) / gh; } }
    ST.F = [bx, by]; }
  const TQ = new URLSearchParams(location.search);   // test switches: haze=0 no glow veil, soft=0 no highlight softening
  if (TQ.get('haze') !== '0') veil(o2, W, H, ST.F[0], ST.F[1]);
  grade(o2, W, H);
  // light haze after the grade (owner 2026-12-12 canteen, Miko school frames: the air near the windows / far end glows pale;
  // the grade pulled the earlier veil back to flat). Pale lavender, soft, from where the light comes in. hz2=0 turns it off.
  if (TQ.get('haze') !== '0' && TQ.get('hz2') !== '0') { const a = +(TQ.get('hz2') || (ST.night ? 0.06 : 0.14)), fx = Math.min(0.9, Math.max(0.1, ST.F[0])), fy = Math.min(0.7, Math.max(0.25, ST.F[1]));
    const g = o2.createRadialGradient(W * fx, H * fy, 0, W * fx, H * fy, W * 0.7); g.addColorStop(0, `rgba(240,226,236,${a})`); g.addColorStop(0.55, `rgba(225,210,228,${a * 0.45})`); g.addColorStop(1, 'rgba(210,200,225,0)');
    o2.globalCompositeOperation = 'screen'; o2.fillStyle = g; o2.fillRect(0, 0, W, H); o2.globalCompositeOperation = 'source-over'; }
  if (TQ.get('soft') !== '0') soften(o2, W, H);
}
