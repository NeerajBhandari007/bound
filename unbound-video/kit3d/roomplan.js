// ROOM PLAN (2026-12-15): a room as a short list of what stands where, in words. Code works out every position, so nobody
// writes coordinates and nothing overlaps (the idea of Holodeck / InteriorAgent, without Unity, Blender or a paid key).
//   // kit3d/rooms/ward.js  ->  openRoom('plan/ward')
//   import { plan } from 'http://local/kit3d/roomplan.js';
//   export default plan({ place: 'hospital', size: [7, 8, 2.8], door: 'right', put: [
//     { p: 'hospital_bed', wall: 'back', n: 3 },                  // three along the back wall, evenly spread, facing the room
//     { p: 'bedside_locker', by: 'hospital_bed', side: 'left' },  // one beside EVERY bed (by: 'hospital_bed2' = only the second)
//     { p: 'mug', on: 'bedside_locker2' },                        // on top
//     { p: 'picture', wall: 'left', y: 1.5 },                     // y = hung on the wall at that height
//     { p: 'chair', front: 'desk' }, { p: 'plant', corner: 'backLeft' }, { p: 'desk', rows: [2, 3] }, { p: 'table', at: [0.2, -0.5] } ] });
// p = a glb in assets/library/props3d. Other keys: id, n (how many), along 0..1 (where on the wall), gap (metres), h (height in
// metres), turn (extra degrees), face ('table1': turned towards it), seat (metres), off: [side, forward] (a small shift),
// movable: true (it can slide, fall, be lifted in a scene: prop { type: 'sprite', of: 'school_chair3', anim: 'fall' }, show table anim:school_chair3.fall).
// Every room gets one window by itself (the wall across from the camera): { wall, mid, w } moves it, false = none.
// place = the kind of place: it picks Miko's wall, floor and light colours by itself (home, cafe, school, office, hospital, bedroom,
// bathroom; see KIND). walls / sides / floor / band only to change one of them on purpose.
// extra: (k, { R }) => {...} = a hand-built piece of this room only (a lift, lights that slide by); furniture, motion and mark as in kit.js.
// hemi = the sky light of this room only, a little under its KIND's (home 0.95) when room3d says FAIL fog (shadows lifted).
// time: 'night' = moon outside, lamps inside; lamp off by day = time 'day' with low hemi and sunI (2026-12-17: a moon stood in the window at seven in the morning); moonI: 0 = no moonlight (a small lit room whose window is in the back wall: the moon shone through that wall, 2026-12-19); lights: [[x, z]] = ceiling lights at night instead of a hanging lamp; lightsOut: true = people sleep here: the ceiling is dark, only the table lamps and the moon glow.
// A night version of a room = its file exports `spec`, <room>_night.js is plan({ ...spec, time: 'night' }).
// A piece that cannot fit stops the build and says which. Left / right = as you see the piece from its front.
import { loadProp } from 'http://local/kit3d/props.js';
import * as miko from 'http://local/w3d/miko.js';
const PAINT = { cream: ['#e2c8ad', '#cdae95'], sage: ['#ccd0b8', '#b4b9a0'], mauve: ['#c9b0bd', '#b398a8'], mint: ['#b8e2d2', '#97cdb8'], blue: ['#a9bdd6', '#8ea5c2'], peach: ['#ecc7b0', '#d8ae96'], white: ['#e6e2e0', '#d2cccc'], brick: ['#c98f7c', '#b57a68'], yellow: ['#ecd9a0', '#d8c184'] };
const FLOOR = { walnut: ['planks', ['#947d74', '#8a736b', '#9d867c']], wood: ['planks', ['#a7846a', '#9c7a61', '#b08c70']], grey: ['planks', ['#9aa0ae', '#9399a8', '#a1a7b4', '#8f95a3']], tiles: ['tiles', ['#b98068', '#ad7663', '#c08a70', '#b07a66']], check: ['tiles', ['#a9c9b8', '#e4e0d2']], pale: ['tiles', ['#d6dad8', '#cdd2d1']], concrete: ['paint', ['#a9a4a8', '#938d93']], carpet: ['paint', ['#7f8fa6', '#6f7f98']] };
// Miko's colours per kind of place (owner 2026-12-15 "switch to miko colours"). from = the locked room kit's own place (miko.js PLACES);
// cafe after references/look/miko/kgfxD_67BAg_f2.jpg (peach walls, green lower band), office / hospital after frames/kgfxD_67BAg_sb0118.jpg (pale grey-lilac, bright, even).
// panels = flat ceiling lights instead of hanging lamps; band = the lower part of the walls in a second colour; hemi = sky light, sunI = window sun, expo = brightness
const KIND = { home: { from: 'home', hemi: 0.95, expo: 1.45 }, 
  // bedroom after v06SBX6wFBg_f3 (dusty pink, light), school after byLdL4lMY4U_f1 (grey-green walls, green lower band, blue-grey floor); bathroom: no Miko frame, the bedroom's light
  bedroom: { from: 'bedroom', day: { sky: '#f2dcd8', ground: '#7a5a50', fill: '#d8bcb8' }, wall: ['#efe4d2', '#ddd0bc'], side: ['#e9ddca', '#d6c8b2'], ceil: '#ece6dc', hemi: 1.4, expo: 1.55, ceilGlow: 0.2 },
  bathroom: { from: 'bathroom', day: { sky: '#f0e0de', ground: '#706060', fill: '#d8c4c4' }, wall: ['#eef0ec', '#dcdedb'], side: ['#e8eae6', '#d6d8d4'], ceil: '#eeeeea', hemi: 1.4, expo: 1.55, ceilGlow: 0.25 },
  school: { from: 'school', day: { sky: '#e2e2dc', ground: '#66666a', fill: '#c4c6c8' }, panels: true, wall: ['#ccd3ba', '#b5bea2'], side: ['#c6cdb4', '#aeb79c'], band: '#8fa98c', hemi: 1.3, expo: 1.5, ceilGlow: 0.2 },
  cafe: { from: 'home', day: { sky: '#f2dfca', ground: '#7a5c4c', fill: '#d8bca8' }, wall: ['#f0ceaa', '#e0ba95'], side: ['#eac6a2', '#d8b08e'], ceil: '#efe4d4', floor: 'walnut', band: '#86a072', hemi: 1.5, expo: 1.6, ceilGlow: 0.2 },
  office: { from: 'school', wall: ['#e6e0d2', '#d6cfbf'], side: ['#e0d9cb', '#cfc8b8'], ceil: '#e2ded6', floor: 'grey', band: '#9a9cb4', panels: true, hemi: 1.5, sunI: 5, sun: '#ffe8d0', expo: 1.55, ceilGlow: 0.3 },
  hospital: { from: 'school', wall: ['#dfe2e0', '#cdd2d0'], side: ['#d8dcda', '#c6cccb'], ceil: '#d8d8dc', floor: 'pale', band: '#a3bdb8', panels: true, hemi: 1.5, sunI: 5, sun: '#ffe8d0', expo: 1.55, ceilGlow: 0.3 } };
const RY = { back: 0, left: Math.PI / 2, right: -Math.PI / 2, front: Math.PI };
let FACTS = {}; const GLB = new Map();

/** `rail: 'left' | 'right'` on a hospital bed (2026-12-17): the rail on that side of the room is folded down, or nobody can sit on the edge (legs went through it) */
function railDown(T, o, side, top) { o.updateMatrixWorld(true); const B = new T.Box3().setFromObject(o), s = side === 'right' ? 1 : -1, v = new T.Vector3(), c = new T.Vector3();
  o.traverse(m => { if (!m.isMesh) return; const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(), P = g.attributes.position, keep = []; for (let i = 0; i < P.count; i += 3) { c.set(0, 0, 0); for (let j = 0; j < 3; j++) c.add(v.fromBufferAttribute(P, i + j).applyMatrix4(m.matrixWorld)); c.multiplyScalar(1 / 3); if (!((s > 0 ? B.max.x - c.x : c.x - B.min.x) < 0.14 && c.y > top + 0.02 && c.z > B.min.z + 0.2 && c.z < B.max.z - 0.09)) keep.push(i, i + 1, i + 2); }
    if (keep.length < P.count) { g.setIndex(keep); m.geometry = g.toNonIndexed(); } }); }
export function plan(S) {
  const [W, D, H] = S.size || [6.4, 7.6, 2.7], zB = -3, R = { xL: -W / 2, xR: W / 2, zB, zF: zB + D, h: H }, put = S.put || [];
  const side = S.view === 'left' ? -1 : S.view === 'straight' ? 0 : 1;      // the Miko three-quarter view unless asked for straight
  const camera = S.camera || { pos: [side * W * 0.26, 1.65, R.zF - 0.5], at: [-side * W * 0.05, 0.95, zB + 0.2], fov: 54 };
  const kind = KIND[S.place || 'home'], night = S.time === 'night', any = S.time === 'any'; if (!kind) throw new Error('room plan: no place "' + S.place + '" (' + Object.keys(KIND).join(', ') + ')');
  const wins = S.window === false || any ? [] : [].concat(S.window || {}).map(v => { const am = v.mid != null ? v.mid : zB + 2, len = v.w || 1.8; return { wall: v.wall || (camera.pos[0] >= 0 ? 'left' : 'right'), a0: am - len / 2, a1: am + len / 2, y0: v.y0 || 1.0, y1: v.y1 || Math.min(H - 0.35, 2.25), plants: v.plants, open: v.open }; });
  async function load() {
    FACTS = await (await fetch('http://local/assets/library/props3d/facts.json')).json();
    for (const it of put) { const f = FACTS[it.p] || {}, h = it.h || f.h, key = it.p + '|' + (h || ''); it.key = key; if (!GLB.has(key)) GLB.set(key, loadProp(`http://local/assets/library/props3d/${it.p}.glb`, h ? { h } : {})); }
    for (const [k, v] of GLB) GLB.set(k, await v);
  }
  function build(k) {
    const { THREE, M } = k, base = miko.PLACES[kind.from], C = PAINT[S.walls] || kind.wall || base.wall, C2 = PAINT[S.sides || S.walls] || kind.side || base.side, fl = S.floor || kind.floor, [fk, cols] = FLOOR[fl] || [];
    const tiles = () => k.tex(256, 256, (g, w) => { const n = 4, s = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = cols[cols.length === 2 ? (i + j) % 2 : (i * 3 + j * 5) % cols.length]; g.fillRect(i * s, j * s, s, s); } g.strokeStyle = 'rgba(70,60,70,0.3)'; g.lineWidth = 2; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, w); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke(); } }, [Math.round(W / 1.6), Math.round(D / 1.6)]);
    // the locked Miko shell: walls with real window holes, its window light and its haze; only the colours are handed in
    miko.PLACES.plan = { ...base, day: kind.day || base.day, wall: C, side: C2, ceil: S.ceiling || kind.ceil || base.ceil, floor: !fl ? base.floor : () => fk === 'tiles' ? tiles() : fk === 'planks' ? k.planks(cols, [Math.round(W / 2), Math.round(D / 2)]) : k.paint(cols[0], cols[1], [3, 4], 9) };
    miko.shell(k, { place: 'plan', night, camera, size: R, windows: wins, ceilGlow: night ? undefined : kind.ceilGlow }); k.R.room.zF = R.zF;
    k.box(W + 1.6, 0.3, D + 1.6, '#000000', 0, H + 0.3, zB + D / 2, false);      // a wider roof: no sliver of sun along the ceiling edge
    k.box(W + 2, H + 1, 0.1, '#000000', 0, H / 2, R.zF + 0.1, false);      // nor in through the wall behind the camera
    // an outer wall with a hole for each window: one even shadow caster, so the soft shadow lets no speck through in the corners
    const unseen = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });      // casts its shadow, is never drawn
    for (const sd of ['left', 'right']) { const x = sd === 'left' ? R.xL - 0.45 : R.xR + 0.45, b = (y0, y1, a0, a1) => { if (a1 - a0 > 0.01) k.box(0.1, y1 - y0, a1 - a0, unseen, x, (y0 + y1) / 2, (a0 + a1) / 2, false).userData.sky = true; }; let a = zB - 1;
      for (const v of wins.filter(v => v.wall === sd).sort((p, q) => p.a0 - q.a0)) { b(-0.1, H + 0.45, a, v.a0 - 0.05); b(-0.1, v.y0 - 0.05, v.a0 - 0.05, v.a1 + 0.4); b(v.y1 + 0.3, H + 0.45, v.a0 - 0.05, v.a1 + 0.4); a = v.a1 + 0.4; } b(-0.1, H + 0.45, a, R.zF + 1); }
    const taken = [], placed = {}, bad = [], count = {};      // taken = { id, x0, x1, y0, y1, z0, z1 }
    const hits = (b, on, m = 0.02) => taken.find(t => t.id !== on && b.x0 < t.x1 - m && b.x1 > t.x0 + m && b.y0 < t.y1 - m && b.y1 > t.y0 + m && b.z0 < t.z1 - m && b.z1 > t.z0 + m), inside = b => b.x0 > R.xL - 0.02 && b.x1 < R.xR + 0.02 && b.z0 > R.zB - 0.02 && b.z1 < R.zF + 0.02;
    for (const d of [].concat(S.door || [])) { const o = typeof d === 'string' ? { wall: d } : d, w = o.w || 0.95, wall = o.wall, mid = o.mid != null ? o.mid : wall === 'back' ? R.xR - 0.9 : R.zB + 0.9, h = o.h || 2.05;
      k.door({ id: o.id, wall, a0: mid - w / 2, a1: mid + w / 2, h, leaf: o.leaf, open: o.open, double: o.double });      // nothing stands within 0.8 m of a door
      taken.push({ id: 'the door', y0: 0, y1: h, ...(wall === 'back' ? { x0: mid - w / 2 - 0.1, x1: mid + w / 2 + 0.1, z0: R.zB, z1: R.zB + 0.8 } : { z0: mid - w / 2 - 0.1, z1: mid + w / 2 + 0.1, ...(wall === 'left' ? { x0: R.xL, x1: R.xL + 0.8 } : { x0: R.xR - 0.8, x1: R.xR }) }) }); }
    // the window: the house light comes in through it, so it gets its spot before any furniture (window: false = none). Same drawing as miko.js addWindow
    for (const v of wins) { miko.dressWindow(k, v, { plants: v.plants === true, open: v.open }); if (v.wall !== 'back') { const l = v.wall === 'left'; k.plane(v.a1 - v.a0 + 5, 3, new THREE.MeshBasicMaterial({ color: night ? '#2b2956' : '#f8e4cb' }), (l ? R.xL - 0.65 : R.xR + 0.65), 1.6, (v.a0 + v.a1) / 2, l ? Math.PI / 2 : -Math.PI / 2); }      // sky all the way when seen from the side
      const b = v.wall === 'back', l = v.wall === 'left', a0 = v.a0 - 0.1, a1 = v.a1 + 0.1;
      taken.push({ id: 'the window', y0: v.y0 - 0.05, y1: v.y1 + 0.05, ...(b ? { x0: a0, x1: a1, z0: R.zB, z1: R.zB + 0.25 } : { x0: l ? R.xL : R.xR - 0.25, x1: l ? R.xL + 0.25 : R.xR, z0: a0, z1: a1 }) }); }
    const band = S.band != null ? S.band : S.walls ? null : kind.band;      // the lower wall colour, left out where a door stands
    if (band) for (const wl of ['back', 'left', 'right']) { const bk = wl === 'back', bh = Math.min(0.92, ...wins.filter(v => v.wall === wl).map(v => v.y0 - 0.1)), mt = M(band); let a = bk ? R.xL : R.zB;
      for (const d of [...k.R.doors.filter(d => d.wall === wl).sort((p, q) => p.a0 - q.a0), { a0: bk ? R.xR : R.zF, a1: 0 }]) { const l = d.a0 - a, m = (a + d.a0) / 2; if (l > 0.02) { if (bk) k.plane(l, bh, mt, m, bh / 2, R.zB + 0.006); else k.plane(l, bh, mt, wl === 'left' ? R.xL + 0.006 : R.xR - 0.006, bh / 2, m, wl === 'left' ? Math.PI / 2 : -Math.PI / 2); } a = d.a1; } }
    const s1 = Math.sin, c1 = Math.cos;
    function place(it, x, y, z, ry, why) {      // the shape goes down; returns false when something is in the way
      const f = FACTS[it.p] || {}, src = GLB.get(it.key), sz = src.userData.size, t = (f.turn || 0) * Math.PI / 180, a = ry + (it.turn || 0) * Math.PI / 180;
      const turned = a + t, ex = (Math.abs(c1(turned)) * sz.x + Math.abs(s1(turned)) * sz.z) / 2, ez = (Math.abs(s1(turned)) * sz.x + Math.abs(c1(turned)) * sz.z) / 2;
      const b = { x0: x - ex, x1: x + ex, y0: y, y1: y + sz.y, z0: z - ez, z1: z + ez }, rug = sz.y < 0.04 && !it.y;
      const who = !inside(b) ? { id: 'the wall' } : rug || it.loose ? null : hits(b, it.under); if (who) return who.id;
      const n = count[it.p] = (count[it.p] || 0) + 1, id = it.id ? (it.of > 1 ? it.id + n : it.id) : it.p + n;
      const o = src.clone(); o.position.set(x, y, z); o.rotation.y = turned;
      const seat = it.seat != null ? it.seat : f.seat != null ? f.seat * (sz.y / (f.size ? f.size[1] : sz.y)) : undefined;
      if (it.rail && seat) railDown(k.THREE, o, it.rail, y + seat);
      k.furniture(id, { pad: 0.04, seat, movable: !!it.movable, block: y < 0.5 && !rug && !it.walkIn /* a shower: somebody can stand in it (2026-12-17) */, occlude: !rug }, () => k.add(o, false));
      if (!rug) taken.push({ id, ...b }); placed[id] = { x, y, z, ry: a, sz: { w: sz.x, h: sz.y, d: sz.z, ...(Math.abs(s1(t)) > 0.7 ? { w: sz.z, d: sz.x } : {}) }, p: it.p, id };
      if (y < 0.3 && !rug) { const d = placed[id].sz.d / 2 + 0.45; k.mark(id, x + s1(a) * d, z + c1(a) * d); }      // a standing spot in front of every piece
      return true;
    }
    const dims = it => { const sz = GLB.get(it.key).userData.size, t = Math.abs(s1(((FACTS[it.p] || {}).turn || 0) * Math.PI / 180)) > 0.7; return t ? { w: sz.z, h: sz.y, d: sz.x } : { w: sz.x, h: sz.y, d: sz.z }; };
    const find = n => { const all = Object.values(placed).filter(q => q.id === n || q.p === n); if (!all.length) bad.push(`"${n}" is not in the room yet (put it higher in the list)`); return all; };
    const tries = (it, list, what) => { let why = null; for (const a of list) { const r = place(it, ...a); if (r === true) return; why = why || r; } bad.push(`${it.p} does not fit ${what} (${why} is in the way)`); };
    const steps = (mid, reach, st = 0.06) => { const l = [mid]; for (let d = st; d <= reach; d += st) l.push(mid + d, mid - d); return l; };
    for (const it of put) { const d = dims(it), gap = it.gap != null ? it.gap : 0.06, y = it.y || 0, n = it.n || 1; it.of = n;
      const [os, of] = it.off || [0, 0];
      if (it.wall) { const back = it.wall === 'back' || it.wall === 'front', lo = back ? R.xL : R.zB, hi = back ? R.xR : Math.min(R.zF, camera.pos[2] - 0.8), ry = RY[it.wall], inn = d.d / 2 + (it.y ? 0.012 : 0.04) + of;
        for (let i = 0; i < n; i++) { const mid = (it.along != null && n === 1 ? lo + d.w / 2 + it.along * (hi - lo - d.w) : lo + (i + 0.5) / n * (hi - lo)) + os;
          tries(it, steps(mid, (hi - lo) / (n > 1 ? 2 * n : 1)).map(a => back ? [a, y, it.wall === 'back' ? R.zB + inn : R.zF - inn, ry] : [it.wall === 'left' ? R.xL + inn : R.xR - inn, y, a, ry]), 'on the ' + it.wall + ' wall'); } }
      else if (it.corner) { const L = /left/i.test(it.corner), B = /back/i.test(it.corner); tries(it, steps(0, 1.2).filter(v => v >= 0).flatMap(v => [[v, 0], [0, v]]).map(([u, v]) => [L ? R.xL + d.w / 2 + 0.08 + u : R.xR - d.w / 2 - 0.08 - u, y, B ? R.zB + d.d / 2 + 0.08 + v : R.zF - d.d / 2 - 0.08 - v, 0]), 'in the corner'); }
      else if (it.by) for (const q of find(it.by)) { const s = it.side === 'left' ? -1 : 1, r = [c1(q.ry), -s1(q.ry)], f = [s1(q.ry), c1(q.ry)], away = (q.sz.w + d.w) / 2 + gap, level = it.level === 'middle' ? 0 : -(q.sz.d - d.d) / 2;      // its back lines up with the other's back
          tries(it, (it.side ? [s] : [1, -1]).flatMap(u => steps(0, 0.3).filter(v => v >= 0).map(v => [q.x + r[0] * u * (away + v + os) + f[0] * (level + of), y, q.z + r[1] * u * (away + v + os) + f[1] * (level + of), q.ry])), 'beside ' + q.id); }
      else if (it.front) for (const q of find(it.front)) { const f = [s1(q.ry), c1(q.ry)], r = [c1(q.ry), -s1(q.ry)], m = (q.sz.d + d.d) / 2 + gap; tries({ ...it, loose: gap < 0 }, steps(0, 0.4).filter(v => v >= 0).map(v => [q.x + f[0] * (m + v) + r[0] * os, y, q.z + f[1] * (m + v) + r[1] * os, it.same ? q.ry : q.ry + Math.PI]), 'in front of ' + q.id); }
      else if (it.around) for (const q of find(it.around)) for (let i = 0; i < n; i++) { const a = q.ry + (i / n) * 2 * Math.PI + (it.start || 0) * Math.PI / 180, rad = Math.abs(s1(a - q.ry)) * q.sz.w / 2 + Math.abs(c1(a - q.ry)) * q.sz.d / 2 + d.d / 2 + (it.gap != null ? it.gap : -0.12); tries({ ...it, loose: true }, [[q.x + s1(a) * rad, y, q.z + c1(a) * rad, a + Math.PI]], 'around ' + q.id); }
      else if (it.on) for (const q of find(it.on)) { const u = it.spot || [0, 0], r = [c1(q.ry), -s1(q.ry)], f = [s1(q.ry), c1(q.ry)], px = v => q.x + r[0] * (u[0] + v) * q.sz.w / 2 + f[0] * u[1] * q.sz.d / 2, pz = v => q.z + r[1] * (u[0] + v) * q.sz.w / 2 + f[1] * u[1] * q.sz.d / 2, g = k.R.furniture.find(v => v.id === q.id).group;
          tries({ ...it, under: q.id }, steps(0, 0.8, 0.1).filter(v => Math.abs(u[0] + v) < 0.9).map(v => { const h = new THREE.Raycaster(new THREE.Vector3(px(v), q.y + q.sz.h + 1, pz(v)), new THREE.Vector3(0, -1, 0)).intersectObject(g, true)[0]; return h && [px(v), h.point.y + 0.002, pz(v), q.ry]; }).filter(Boolean), 'on ' + q.id); }
      else if (it.rows) { const [r, c] = it.rows, sx = it.space ? it.space[0] : d.w + 0.75, sz = it.space ? it.space[1] : d.d + 0.95, [cx, cz] = it.at || [0, (R.zB + R.zF) / 2 - 0.6]; it.of = r * c;
        for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) tries(it, [[cx + (j - (c - 1) / 2) * sx, y, cz + (i - (r - 1) / 2) * sz, it.facing ? RY[it.facing] : Math.PI]], `in rows (row ${i + 1})`); }
      else if (it.at) tries(it, steps(0, 0.3).map(v => [it.at[0] + v, y, it.at[1], it.facing ? RY[it.facing] + Math.PI : 0]), 'at ' + it.at);
      else bad.push(`${it.p}: say where (wall, corner, by, front, around, on, rows or at)`); }
    for (const [x, z] of S.lights || (kind.panels ? [[-W / 4, -0.8], [W / 4, -0.8]] : [])) { k.box(1.2, 0.05, 0.35, new THREE.MeshBasicMaterial({ color: S.lightsOut ? '#4a4866' : '#f4eee6' }), x, H - 0.03, z); }
    k.mark('centre', 0, 0.2); window.PLAN = { pieces: Object.keys(placed).length, bad }; if (bad.length) throw new Error('room plan: ' + bad.join(' | '));
    if (S.extra) S.extra(k, { R, glb: p => GLB.get(p + '|' + ((FACTS[p] || {}).h || '')) });      // a piece only this room has, built by hand with the kit
    const g = Object.entries(S.marks || {}); for (const [n, [x, z]] of g) k.mark(n, x, z);
    // ready-made furniture takes the same small pastel step as in every other room of ours; walls and floor are Miko's colours already
    miko.housePastel({ THREE, S: { traverse: fn => k.R.furniture.forEach(f => f.group.traverse(fn)) } });      // in one go: copies of a piece share their paint
    const L = miko.light(k, night ? { hemi: S.nightHemi || (S.lightsOut ? 1.15 : 1.0), sunI: S.moonI } : { hemi: (S.hemi || kind.hemi || 0.55) * (wins.length ? 1 : 1.25) * 1.45, sunI: wins.length ? S.sunI ?? kind.sunI : 0 }); if (!night && kind.sun) L[1].color.set(kind.sun);
    Object.assign(L[1].shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, far: 45 }); L[1].shadow.mapSize.set(2048, 2048); L[1].shadow.camera.updateProjectionMatrix();      // the whole room inside the sun's shadow: no stray patch in the front corners
    // lamps: where people sit (up to three tables, desks, beds), only at night or without a window; panel rooms glow from their panels
    const seats = Object.values(placed).filter(q => /table|desk|sofa|bed$/.test(q.p) && q.sz.h > 0.3).slice(0, 3).map(q => [q.x, night ? Math.max(q.z, R.zB + 2) : q.z]).filter((a, i, l) => !night || l.findIndex(b => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1.6) === i) /* a night lamp hangs 2 m off the back wall (nearer it burns the wall white), never two side by side */, panels = S.lights || [[-W / 4, -0.8], [W / 4, -0.8]];
    if (S.lightsOut) { for (const q of Object.values(placed)) if (/lamp/.test(q.p)) miko.lamp(k, [q.x, (q.y || 0) + q.sz.h + 0.12, q.z + 0.12], { i: 2.2, dist: 3.4, decay: 1.6, bulb: false, main: true }); }
    else if ((kind.panels || (night && S.lights)) && !S.lamps) { if (night) for (const [x, z] of panels) miko.lamp(k, [x, H - 0.35, z], { i: S.lampI || 5, dist: 6, decay: 1.5, colour: S.lampCol || '#f2e2d0', bulb: false, main: true, shadow: true }); }
    else for (const [x, z] of S.lamps || (night || any ? (seats.length ? seats : [[0, 0]]) : [])) miko.pendant(k, x, z);
  }
  return { camera, time: S.time || 'day', recipe: 'miko', softOpts: miko.soft(night, night ? undefined : kind.expo), post: miko.post, load, build };
}
