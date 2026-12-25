// Room kit: everything a 3D-room background needs, shared by every room in rooms/*.js.
// A room module builds its scene with these helpers and REGISTERS what matters for staging:
//   kit.room(...)       the shell (floor, back wall, side walls): defines the stage floor
//   kit.door(...)       an opening people come and go through (back or side wall)
//   kit.furniture(...)  a group that stands on the floor: it blocks floor space (nobody stands in it) and,
//                       if it is tall enough to hide someone, it is cut out as an occluder sprite drawn
//                       in front of anyone standing behind it
//   kit.mark(...)       a named floor spot for blocking ("board", "teacherDesk", ...)
// tools/room3d.mjs renders the plate + occluders and exports all of this as the room's stage map (room.json).
// Look rules (owner): Miko-like muted real-world colours, only objects that belong in the place, light that fits
// the story's time, crisp dark ink outlines (like the characters'), soft painted shading, no glow/haze. No readable text anywhere.
// NEW rooms (owner 2026-12-11, locked): export const look = 'soft' (render.html: smooth light, no room ink, soft shadows,
// darker corners, gentle glow) with PASTEL colours: lilac, mint, butter yellow, soft blue, pink brick; light grey pavement.
import * as THREE from 'three';

export function makeKit(S) {
  const grad = (() => { const c = document.createElement('canvas'); c.width = 4; c.height = 1; const g = c.getContext('2d');
    // toon steps: the low steps must be dark enough; lifted shadows read as fog (owner 2026-12-07)
    ['#5a5a5a', '#999999', '#d4d4d4', '#ffffff'].forEach((col, i) => { g.fillStyle = col; g.fillRect(i, 0, 1, 1); });
    const t = new THREE.CanvasTexture(c); t.minFilter = t.magFilter = THREE.LinearFilter; return t; })();
  // read: true (owner 2026-12-13, Nia's map washed white by the window beam): a surface the story READS (map, sign, notice,
  // screen picture) keeps its own colours under any light - the window beam or a lamp never bleaches it (like the map pins)
  const M = (color, extra = {}) => { if (extra.read) { const { read, ...rest } = extra; return new THREE.MeshBasicMaterial(Object.assign({ color: color === '#ffffff' ? '#e9e2e6' : color }, rest)); }
    return new THREE.MeshToonMaterial(Object.assign({ color, gradientMap: grad }, extra)); };
  const tex = (w, h, draw, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } t.anisotropy = 8; return t; };
  // ink (owner 2026-12-07): dark crisp outlines on things standing in the room (furniture, like the 2D characters'),
  // but the old thin soft line on the shell and on what hangs on it (wall strips, board frame, windows, ceiling lights):
  // strong black lines there "don't make sense"
  const INK = new THREE.MeshBasicMaterial({ color: '#1d1a24', side: THREE.BackSide });
  const INK_SOFT = new THREE.MeshBasicMaterial({ color: '#2a2633', side: THREE.BackSide, transparent: true, opacity: 0.75 });
  let parent = S; // add() puts meshes here (a furniture group while one is being built)
  function add(m, line = true) {
    m.castShadow = m.receiveShadow = true;
    if (line && m.geometry.parameters) { const strong = parent !== S, p = m.geometry.parameters, e = strong ? 0.022 : 0.014, o = new THREE.Mesh(m.geometry, strong ? INK : INK_SOFT); o.userData.ink = true;
      if (p.width) o.scale.set((p.width + e) / p.width, (p.height + e) / p.height, (p.depth + e) / (p.depth || 1)); else o.scale.setScalar(strong ? 1.045 : 1.03); m.add(o); }
    parent.add(m); return m;
  }
  const mat = (c) => (typeof c === 'string' ? M(c) : c);
  const box = (w, h, d, c, x, y, z, line = true) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c)); m.position.set(x, y, z); return add(m, line); };
  const cyl = (rt, rb, h, c, x, y, z, line = true, seg = 24) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(c)); m.position.set(x, y, z); return add(m, line); };
  const ball = (rad, c, x, y, z, line = true) => { const m = new THREE.Mesh(new THREE.SphereGeometry(rad, 18, 12), mat(c)); m.position.set(x, y, z); return add(m, line); };
  const plane = (w, h, material, x, y, z, ry = 0, rx = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); m.receiveShadow = true; parent.add(m); return m; };
  // subtle painted blotches so flat walls don't look like plastic (seeded: the same every render)
  const paint = (base, var1, rep, seed = 11) => tex(256, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); let s = seed;
    for (let i = 0; i < 260; i++) { s = (s * 16807) % 2147483647; const x = s % w; s = (s * 16807) % 2147483647; const y = s % h; s = (s * 16807) % 2147483647;
      // faint: strong blotches read as smoke / fog on the walls (owner 2026-12-07)
      g.fillStyle = var1; g.globalAlpha = 0.015 + (s % 100) / 5000; g.beginPath(); g.arc(x, y, 10 + (s % 30), 0, 7); g.fill(); } g.globalAlpha = 1; }, rep);
  const planks = (cols, rep) => tex(512, 512, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = cols[i % cols.length]; g.fillRect(0, i * 64, w, 64);
    g.fillStyle = 'rgba(40,28,22,0.5)'; g.fillRect(0, i * 64, w, 3); g.fillRect(((i * 197) % w), i * 64, 3, 64); } }, rep);

  // ---- staging registry ----
  const R = { room: null, doors: [], furniture: [], marks: {}, personM: 1.55 };

  /** The shell: back wall at z = zB, side walls at x = xL / xR, ceiling h. The floor runs toward the camera. */
  function room(o) {
    const { xL = -4.6, xR = 4.6, zB = -3.6, zF = 4, h = 3.0, wall = '#ffffff', wallMap, side = wall, sideMap, floor = '#ffffff', floorMap, ceiling = '#9c968c' } = o;
    const W = xR - xL, D = zF - zB, cx = (xL + xR) / 2, cz = (zB + zF) / 2;
    plane(W, h, M(wall, wallMap ? { map: wallMap } : {}), cx, h / 2, zB);
    plane(D, h, M(side, sideMap ? { map: sideMap } : {}), xL, h / 2, cz, Math.PI / 2);
    plane(D, h, M(side, sideMap ? { map: sideMap } : {}), xR, h / 2, cz, -Math.PI / 2);
    plane(W, D, M(ceiling, { emissive: ceiling, emissiveIntensity: 0.45 }), cx, h, cz, 0, Math.PI / 2);
    plane(W, D, M(floor, floorMap ? { map: floorMap } : {}), cx, 0, cz, 0, -Math.PI / 2);
    R.room = { xL, xR, zB, zF, h };
  }
  /** A doorway: wall 'back' (a0..a1 = x range) or 'left' / 'right' (a0..a1 = z range); h = opening height.
   *  Drawn CLOSED like Miko's doors (owner 2026-12-12 "yes do it in builder"): a door leaf with a handle, in front of a lit
   *  hallway. The leaf is tagged doorLeaf: render.html also shoots the room with every leaf hidden (plate_doors_open.jpg),
   *  which a scene uses automatically when someone walks in or out through a door. open: true = no leaf (an archway). */
  // what an open door shows (owner 2026-12-12, after Miko's dusky corridor: "why is the open door white"): a hallway
  // DARKER than the room, lit by the room's own light (so it takes the room's colours, day or night), with a small warm
  // light far down it. Never white.
  const hall = (wd, h) => M('#ffffff', { map: tex(128, 256, (g, w, hh) => { const gr = g.createLinearGradient(0, 0, 0, hh * 0.8);
    gr.addColorStop(0, '#3e3442'); gr.addColorStop(1, '#5c4a52'); g.fillStyle = gr; g.fillRect(0, 0, w, hh * 0.8);
    g.fillStyle = '#3a2e32'; g.fillRect(0, hh * 0.8, w, hh * 0.2); g.fillStyle = 'rgba(20,14,24,0.45)'; g.fillRect(0, 0, w * 0.14, hh); g.fillRect(w * 0.86, 0, w * 0.14, hh); }) });
  const hallGlow = () => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: tex(128, 256, (g, w, hh) => {
    // far end of the hallway (owner 2026-12-12: no floating round blob): a small soft-edged warm opening + a faint spill on the hall floor
    g.filter = 'blur(5px)'; g.fillStyle = 'rgba(255,200,140,0.42)'; g.fillRect(w * 0.40, hh * 0.40, w * 0.20, hh * 0.40);
    g.fillStyle = 'rgba(255,190,130,0.22)'; g.beginPath(); g.moveTo(w * 0.40, hh * 0.80); g.lineTo(w * 0.60, hh * 0.80); g.lineTo(w * 0.80, hh); g.lineTo(w * 0.20, hh); g.closePath(); g.fill();
    g.filter = 'none'; }) });
  function door(o) {
    const { id, wall = 'left', a0, a1, h = 2.1, frame = "#d8d2c6", leaf = "#9a7466", open = false, double = false } = o; const r = R.room, m = (a0 + a1) / 2, wd = a1 - a0;
    // the opening sits in front of anything fixed to the wall (lower panels, rails, skirting), so wall trim never runs across a doorway (classroom 2026-12-12)
    const T = 0.07, F = 0.06;
    if (wall === 'back') {
      plane(wd, h, hall(wd, h), m, h / 2, r.zB + T).userData.solid = true; plane(wd, h, hallGlow(), m, h / 2, r.zB + T + 0.003).userData.hall = true;
      box(0.08, h + 0.08, 0.08, frame, a0 - 0.04, (h + 0.08) / 2, r.zB + F); box(0.08, h + 0.08, 0.08, frame, a1 + 0.04, (h + 0.08) / 2, r.zB + F); box(wd + 0.16, 0.08, 0.08, frame, m, h + 0.04, r.zB + F);
    } else {
      const x = wall === 'left' ? r.xL : r.xR, s = wall === 'left' ? 1 : -1;
      plane(wd, h, hall(wd, h), x + s * T, h / 2, m, s * Math.PI / 2).userData.solid = true; plane(wd, h, hallGlow(), x + s * (T + 0.003), h / 2, m, s * Math.PI / 2).userData.hall = true;
      box(0.08, h + 0.08, 0.08, frame, x + s * F, (h + 0.08) / 2, a0 - 0.04); box(0.08, h + 0.08, 0.08, frame, x + s * F, (h + 0.08) / 2, a1 + 0.04); box(0.08, 0.08, wd + 0.16, frame, x + s * F, h + 0.04, m);
    }
    if (!open && double) {   // two leaves that meet in the middle, each with a push bar and a small pane (2026-12-17, the cafeteria doors); kit3d/doors.js turns both
      const hm = M('#d9cfc2'), lm = mat(leaf), gm = M('#cfd8e6'), bk = wall === 'back', s = wall === 'right' ? -1 : 1, at = bk ? r.zB : wall === 'left' ? r.xL : r.xR, B = (t, hh, l, mt, inn, y, a, sh) => bk ? box(l, hh, t, mt, a, y, at + inn, sh) : box(t, hh, l, mt, at + s * inn, y, a, sh);
      for (const e of [-1, 1]) { const c = m + e * wd / 4, L = B(0.03, h, wd / 2 - 0.012, lm, 0.075, h / 2, c); L.userData.doorLeaf = true; L.attach(B(0.035, 0.035, wd / 2 - 0.26, hm, 0.112, 1.02, c, false)); L.attach(B(0.036, 0.5, 0.22, gm, 0.075, 1.5, c, false)); }
    } else if (!open) {   // the closed door: a leaf filling the opening + a handle on the side away from the hinge
      const lw = wd, lh = h, hm = M('#d9cfc2'), lm = mat(leaf);
      if (wall === 'back') { const L = box(lw, lh, 0.03, lm, m, lh / 2, r.zB + 0.075); L.userData.doorLeaf = true;
        const H = box(0.12, 0.03, 0.04, hm, a1 - 0.14, 1.0, r.zB + 0.105, false); L.attach(H); }
      else { const x = wall === 'left' ? r.xL : r.xR, s = wall === 'left' ? 1 : -1;
        const L = box(0.03, lh, lw, lm, x + s * 0.075, lh / 2, m); L.userData.doorLeaf = true;
        const H = box(0.04, 0.03, 0.12, hm, x + s * 0.105, 1.0, a1 - 0.14, false); L.attach(H); }
    }
    R.doors.push({ id: id || (wall === 'back' ? 'door' : wall === 'left' ? 'doorLeft' : 'doorRight'), wall, a0, a1, h, double });
  }
  /** Furniture: build(kit) adds meshes; they go into one group. It blocks its floor footprint (+ pad metres)
   *  unless block: false (a rug); it is cut out as an occluder unless occlude: false (or it is lower than lowM).
   *  settle: true drops it onto whatever is under it after the whole place is built (ground on a slope, a step, a
   *  table): give loose things (bins, bags, balls, boxes) settle and a rough height a little ABOVE their surface (it drops
   *  down, or lifts out if sunk), never a worked-out one. */
  // the height people sit at, measured on the piece itself (2026-12-17: chairs, beds and sofas of the new rooms had none, so a student sat on the floor beside the chair): the first thing straight below, over the middle of the seat
  const SITTABLE = /chair|stool|sofa|couch|beanbag|_seat|bench|(^|_)bed(_?\d*|_[a-z]+)$/i, NOT_SEAT = /wheelchair|flower|panel|table|locker|door|side/i;
  function seatOf(id, g, bb) { if (!SITTABLE.test(id) || NOT_SEAT.test(id)) return undefined; const x = (bb.min.x + bb.max.x) / 2, z = (bb.min.z + bb.max.z) / 2, r = new THREE.Raycaster(); let got = null;
    for (const [i, j] of [[0, 0], [0.08, 0], [-0.08, 0], [0, 0.08], [0, -0.08]]) { r.set(new THREE.Vector3(x + i, bb.max.y + 0.5, z + j), new THREE.Vector3(0, -1, 0)); const h = r.intersectObject(g, true)[0]; if (h && h.point.y > 0.2 && h.point.y < 0.8 && (got == null || h.point.y < got)) got = h.point.y; }
    return got != null ? +got.toFixed(3) : /_seat|bench/i.test(id) ? +bb.max.y.toFixed(3) : undefined; }
  function furniture(id, opts, build) {
    if (typeof opts === 'function') { build = opts; opts = {}; }
    const g = new THREE.Group(); g.name = id; S.add(g); const prev = parent; parent = g; build(); parent = prev;
    g.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(g, true);
    R.furniture.push({ id, group: g, box: [bb.min.x, bb.max.x, bb.min.z, bb.max.z], top: bb.max.y, seat: opts.seat != null ? opts.seat : seatOf(id, g, bb), movable: !!opts.movable, block: opts.block !== false,
      occlude: opts.occlude !== false && bb.max.y > (opts.lowM || 0.25), pad: opts.pad != null ? opts.pad : 0.05, settle: !!opts.settle, cutByScene: !!opts.cutByScene });
    return g;
  }
  /** Real 3D motion of a movable piece (2026-12-16): what a hinge, a rope or a joint does, which the flat sprite moves cannot.
   *  moves = { fall: (tl, p) => {...}, ... } (tl = seconds since it started, p = the prop of the shot), rest() puts it back as built, grip(x) = where a hand holds it now (an actor's gripOn: { of: id, t, until, hands }).
   *  In a shot: { type: 'sprite', of: id, anim: 'fall' }. kit3d/things.js runs it; room.json lists the names ("motions"), so the show gate knows them. */
  const motion = (id, moves, rest, grip) => { (R.motion = R.motion || {})[id] = { moves, rest, grip }; };
  /** A named floor spot in metres (x, z). */
  const mark = (name, x, z) => { R.marks[name] = [x, z]; };

  return { THREE, S, M, tex, INK, add, box, cyl, ball, plane, paint, planks, room, door, furniture, motion, mark, R, grad };
}

/** Shared lights: 'day' (soft sky + sun through windows), 'night' (cool fill + warm lamps). Returns the lights. */
export function lights(S, o = {}) {
  const L = [];
  const hemi = new THREE.HemisphereLight(o.sky || '#dfe8f5', o.ground || '#6b5a4a', o.hemi != null ? o.hemi : 1.15); S.add(hemi); L.push(hemi);
  const sun = new THREE.DirectionalLight(o.sun || '#fff1d8', o.sunI != null ? o.sunI : 0.9); sun.position.set(...(o.sunPos || [5, 6, 2])); sun.target.position.set(...(o.sunAt || [-1, 0, -2]));
  S.add(sun.target); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, far: 40 }); sun.shadow.bias = -0.0008; S.add(sun); L.push(sun);
  const fill = new THREE.DirectionalLight(o.fill || '#d8d0e8', o.fillI != null ? o.fillI : 0.35); fill.position.set(-3, 4, 6); S.add(fill); L.push(fill);
  return L;
}
