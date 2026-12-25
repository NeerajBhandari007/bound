// A WHOLE ROOM (owner 2026-12-15 "build rooms properly"): our rooms were made for one camera, so the wall behind it was missing or bare. This closes any room
// and furnishes what that camera never saw, so the scene camera (director.js) may look every way. Nothing is written per room: it measures the walls, finds the
// free stretches outside the room's own (approved) picture, and fills them with pieces that belong to the kind of place. The approved picture stays as it is.
import * as THREE from 'three';
import { loadProp } from 'http://local/kit3d/props.js';
import * as miko from 'http://local/w3d/miko.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
// what may stand (floor) and hang (wall) in a kind of place; heights in metres. A piece the library does not have is skipped.
// [piece, height, what stands on it, its height]. Every entry is used once, so a room never gets three wardrobes; a row of lockers is listed three times.
const L3 = [['lockers', 1.8], ['lockers', 1.8], ['lockers', 1.8]], SHELF = ['chest_of_drawers', 0.85, 'bookshelf', 0.42], LAMP = ['bedside_table', 0.55, 'table_lamp', 0.45], FILL = [
  [/gravity|basement|mansion_front/, { floor: [], wall: [] }],      // built whole by hand: no home furniture in a steel room or a cellar
  [/class|lab|school|art|library|corridor|exam/, { floor: [...L3, SHELF, ['houseplant', 1.2], ['chest_of_drawers', 0.85, 'globe', 0.32], ['waste_basket', 0.35], ...L3], wall: [['noticeboard', 0.9], ['class_board', 1.0], ['wall_art', 0.6]] }],
  [/gym|hall|toilet/, { floor: [...L3, ['waste_basket', 0.35], ...L3], wall: [['noticeboard', 0.9]] }],
  [/ward|clinic|hospital/, { floor: [['waiting_chair', 0.81], ['waiting_chair', 0.81], ['waiting_chair', 0.81], ['clinical_bin', 0.75], ['crash_cart', 1.06], ['houseplant', 1.3], ['wheelchair', 1.08]], wall: [['noticeboard', 0.8], ['medicine_cabinet', 0.8], ['hand_sanitiser', 0.5], ['wall_art', 0.6]] }],
  [/cafe|bakery|canteen/, { floor: [['drinks_fridge', 1.9], ['olive_tree', 1.8], ['back_bar_shelf', 2.1], ['houseplant', 1.3], ['waste_basket', 0.35]], wall: [['menu_board', 0.9], ['wall_art', 0.7], ['wall_art', 0.6]] }],
  [/bath/, { floor: [['laundry_basket', 0.5], ['chest_of_drawers', 0.8], ['houseplant', 0.8]], wall: [['towel_rail', 0.44], ['wall_art', 0.5]] }],
  [/bed/, { floor: [['wardrobe', 1.95], SHELF, ['houseplant', 1.2], ['laundry_basket', 0.5], LAMP, ['backpack', 0.46], ['dressing_mirror', 1.6]], wall: [['wall_art', 0.7], ['wall_art', 0.55], ['wall_art', 0.6]] }],
  [/./, { floor: [SHELF, ['houseplant', 1.2], LAMP, ['olive_tree', 1.8]], wall: [['wall_art', 0.7], ['wall_art', 0.55], ['wall_art', 0.6]] }]];
const lib = new Map(), get = async (p, h) => { const k = p + h; if (!lib.has(k)) lib.set(k, loadProp(`http://local/assets/library/props3d/${p}.glb`, { h }).catch(() => null)); return lib.get(k); };

/** call after ROOM.build and before the look is put on. cam = the room's own camera { pos, at, fov } */
export async function wholeRoom(k, scene, name, cam, own) {
  const r = k.R.room; if (!r || r.h > 4.5) return { added: [] };      // outdoors, or a hall far too big to stand in a corner of
  const facts = await (await fetch('http://local/assets/library/props3d/facts.json')).json(), kind = FILL.find(([re]) => re.test(name))[1]; scene.updateMatrixWorld(true);
  const meshes = []; scene.traverse(o => { if (o.isMesh && o.visible && !o.userData.ink && !o.userData.sky && !o.userData.beam && !(o.material && o.material.colorWrite === false)) meshes.push(o); });
  const ray = (o, d, far = 30) => new THREE.Raycaster(o, d, 0.01, far).intersectObjects(meshes, false).filter(h => h.face && (h.object.material.side !== THREE.FrontSide || h.face.normal.clone().transformDirection(h.object.matrixWorld).dot(d) < 0))[0], cx = (r.xL + r.xR) / 2, W = r.xR - r.xL;
  // how far the room goes behind its camera: the wall there, or where the floor ends
  let zF = r.zF; if (zF == null) { const h = ray(V(cx, r.h * 0.8, cam.pos[2] - 0.3), V(0, 0, 1)); if (h) zF = h.point.z; else { zF = cam.pos[2]; for (let z = zF; z < zF + 6; z += 0.1) if (ray(V(cx, 0.5, z), V(0, -1, 0))) zF = z; else break; } } r.zF = zF;
  const added = [], skin = (d, o) => { const h = ray(o, d); return h && h.object.material; }, mid = Math.min(zF - 0.6, cam.pos[2] - 0.4);
  const put = (w, h, m, x, y, z, ry, rx = 0) => { const p = k.plane(w, h, m, x, y, z, ry, rx); added.push('wall'); return p; };
  if (!ray(V(cx, r.h * 0.8, zF - 0.5), V(0, 0, 1), 1.2)) put(W, r.h, skin(V(-1, 0, 0), V(r.xL + 0.5, r.h * 0.85, mid)) || k.M('#cdbcc4'), cx, r.h / 2, zF, Math.PI);
  if (!ray(V(cx, r.h - 0.5, zF - 0.4), V(0, 1, 0), 1.2)) put(W, zF - r.zB, skin(V(0, 1, 0), V(cx, r.h - 0.5, r.zB + 0.5)) || k.M('#c4b0b6'), cx, r.h, (zF + r.zB) / 2, 0, Math.PI / 2);
  scene.updateMatrixWorld(true);
  // what the room's own camera sees must not change
  const C = new THREE.PerspectiveCamera(cam.fov, 16 / 9, 0.05, 100); C.position.set(...cam.pos); C.lookAt(...cam.at); C.updateMatrixWorld(); C.updateProjectionMatrix(); const fr = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(C.projectionMatrix, C.matrixWorldInverse));
  const here = []; for (const o of meshes) { const b = new THREE.Box3().setFromObject(o), s = b.getSize(V()); if (s.y > 0.06 && !(s.x > W * 0.8 && s.y > r.h * 0.7) && !(s.z > 2.4 && s.x < 0.12) && b.min.y < r.h - 0.3 && s.x < W * 0.9) here.push(b); }
  for (const d of k.R.doors || []) { const b = new THREE.Box3(); if (d.wall === 'back') b.set(V(d.a0 - 0.1, 0, r.zB), V(d.a1 + 0.1, 2.2, r.zB + 1)); else b.set(V(d.wall === 'left' ? r.xL : r.xR - 1, 0, d.a0 - 0.1), V(d.wall === 'left' ? r.xL + 1 : r.xR, 2.2, d.a1 + 0.1)); here.push(b); }
  const free = b => b.min.x > r.xL - 0.03 && b.max.x < r.xR + 0.03 && b.min.z > r.zB && b.max.z < zF + 0.03 && !fr.intersectsBox(b) && !here.some(h => h.intersectsBox(b));
  let seed = 7; for (const c of name) seed = (seed * 31 + c.charCodeAt(0)) % 9973; const rnd = () => (seed = (seed * 137 + 71) % 9973) / 9973;
  const WALLS = [{ n: 'front', len: W, at: (a, d) => [r.xL + a, zF - d], ry: Math.PI }, { n: 'left', len: zF - r.zB, at: (a, d) => [r.xL + d, r.zB + a], ry: Math.PI / 2 }, { n: 'right', len: zF - r.zB, at: (a, d) => [r.xR - d, r.zB + a], ry: -Math.PI / 2 }], news = [];
  const stand = (g, p, w, a, y, gap) => { const t = ((facts[p] || {}).turn || 0) * Math.PI / 180, sz = g.userData.size, side = Math.abs(Math.sin(t)) > 0.7, wd = side ? sz.z : sz.x, dp = side ? sz.x : sz.z, [x, z] = w.at(a + wd / 2, dp / 2 + gap), flat = w.n === 'front', b = new THREE.Box3(V(x - (flat ? wd : dp) / 2, y + 0.01, z - (flat ? dp : wd) / 2), V(x + (flat ? wd : dp) / 2, y + sz.y, z + (flat ? dp : wd) / 2));
    if (a + wd > w.len - 0.1 || !free(b)) return 0; const o = g.clone(); o.position.set(x, y, z); o.rotation.y = w.ry + t; k.add(o, false); o.updateMatrixWorld(true); here.push(b); news.push(o); added.push(p); return wd; };
  const hang = [...kind.wall], has = new RegExp((k.R.furniture || []).map(f => (f.id || '').replace(/[^a-z]/gi, '')).filter(x => x.length > 3).join('|') || '^$', 'i'), floor = kind.floor.filter(([p]) => !has.test(p) || p === 'houseplant');      // no second one of what the room already has
  for (const w of WALLS) { let n = Math.floor(rnd() * (floor.length || 1)), a = 0.15, last = 0;
    while (a < w.len - 0.3) { let wd = 0; for (let i = 0; i < floor.length && !wd; i++) { const [p, h] = floor[(n + i) % floor.length], g = await get(p, Math.min(h, r.h - 0.3)); if (!g) continue; wd = stand(g, p, w, a, 0, 0.05); if (wd) { const [e] = floor.splice((n + i) % floor.length, 1); n += i; last = a + wd; if (e[2]) { const u = await get(e[2], e[3]), o = news[news.length - 1]; if (u) { const c = u.clone(); c.position.copy(o.position).setY(g.userData.size.y); c.rotation.y = w.ry + ((facts[e[2]] || {}).turn || 0) * Math.PI / 180; k.add(c, false); news.push(c); added.push(e[2]); } } } } a += wd ? wd + (floor[0] && floor[n % floor.length][0] === 'lockers' ? 0.02 : 0.5 + rnd() * 1.1) : 0.15; }
    let m = 0; for (a = 0.4; m < 2 && a < w.len - 0.5; a += 0.2) { if (!hang.length) break; const [p, h] = hang[0], g = await get(p, h); if (!g) { hang.shift(); continue; } const wd = stand(g, p, w, a, Math.min(1.4, r.h - h - 0.3), 0.015); if (wd) { hang.shift(); m++; a += wd + 0.9 + rnd(); } } }
  if (own && news.length) miko.housePastel({ THREE, S: { traverse: fn => news.forEach(o => o.traverse(fn)) } });      // the same small pastel step as every ready-made piece of ours
  return { added, zF }; }
