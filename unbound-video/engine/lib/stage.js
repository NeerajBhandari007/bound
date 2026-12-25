// Stage maps (staging plan step 2): where people can stand in every set, and how they get in and out.
// A room is a one-point perspective box (kelano86 room.tsx). A point in it is (u, v, w):
//   u: 0..1 across the back wall (0 = left wall, 1 = right wall)
//   v: 0..1 down the back wall (0 = ceiling line, 1 = floor line)
//   w: depth, 0 = on the back wall, 1 = the near edge of the drawn floor (K); equal steps in w are equal steps in depth
// Blocking is written in (u, w), never in pixels: stand(map, u, w) gives the feet point AND the depth-correct scale.
// Doors are holes in a wall: someone standing beyond a door is drawn clipped to the door opening (player.js),
// so entrances come through doors, never through walls. Outdoor sets are a floor band with open sides.
// Loaded in the browser (player.html, before sets.js) and in node (tools/stagemap.mjs, tools/stagecheck.mjs).
(function (G) {
  const lerp = (a, b, t) => a + (b - a) * t;
  const K = 3.2;              // the near edge of the drawn floor is K times the back wall's spread (sets.js E.room)
  const BODY_U = 0.03;        // half a body width, in u (depth-independent because scale follows the spread)
  const UNIT = 0.604;         // actor scale on the back wall line (s = 1) for a 630 px tall back wall
  const FEET_MAX_Y = 1080;    // feet below this are off the bottom of a neutral frame

  // ---- room geometry (shared with sets.js E.room, so the map is exactly the drawing) ----
  function roomGeom(o) {
    o = o || {};
    const bx0 = o.bx0 != null ? o.bx0 : 300, bx1 = o.bx1 != null ? o.bx1 : 1620, by0 = o.by0 != null ? o.by0 : 90, by1 = o.by1 != null ? o.by1 : 720;
    return { bx0, bx1, by0, by1, vp: [(bx0 + bx1) / 2, o.vpY || (by0 + by1) * 0.55], K };
  }
  const spread = (g, w) => 1 / lerp(1, 1 / g.K, w);
  // a point of the room in world coordinates
  function P(g, u, v, w) { const s = spread(g, w); return [g.vp[0] + (lerp(g.bx0, g.bx1, u) - g.vp[0]) * s, g.vp[1] + (lerp(g.by0, g.by1, v) - g.vp[1]) * s]; }
  // a floor point (x, y) back to (u, w); null above the horizon
  function uwOf(g, x, y) {
    const s = (y - g.vp[1]) / (g.by1 - g.vp[1]); if (s <= 0.05) return null;
    return { u: ((x - g.vp[0]) / s + g.vp[0] - g.bx0) / (g.bx1 - g.bx0), w: (1 - 1 / s) / (1 - 1 / g.K), s };
  }

  // ---- marks every room has (u, w); presets add their own in Sets.PRESETS[name].marks ----
  const ROOM_MARKS = {
    backLeft: [0.25, 0.22], back: [0.5, 0.22], backRight: [0.75, 0.22],
    left: [0.22, 0.48], centre: [0.5, 0.48], right: [0.78, 0.48],
    frontLeft: [0.25, 0.66], front: [0.5, 0.66], frontRight: [0.75, 0.66],
  };

  function presetOf(spec) {
    if (typeof spec === 'string') spec = { preset: spec };
    const S = G.Sets || {}; const pre = (S.PRESETS || {})[spec && spec.preset] || {};
    let items = (spec && spec.items) || pre.items || [];
    if (spec && spec.remove) items = items.filter(it => !spec.remove.includes(it.type) && !spec.remove.includes(it.id));
    if (spec && spec.add) items = items.concat(spec.add);
    return { spec: spec || {}, pre, items };
  }

  // ---- the map of a set spec (same input as Sets.buildSet) ----
  // ---- 3D rooms (locations/w3d via tools/room3d.mjs): a perspective projection of a metric floor ----
  // u = (x - xL) / (xR - xL), w = (z - zB) / (zF - zB): the same (u, w) meaning as painted rooms, so marks, doors,
  // blocking and the camera planner work unchanged. Furniture footprints are blocked floor.
  const BODY_PX = 440;       // drawn body height at scale 1 (world px)
  function prj(P, x, y, z) { const h = P.map(R => R[0] * x + R[1] * y + R[2] * z + R[3]); return [h[0] / h[2], h[1] / h[2]]; }
  function inv3(m) { const [a, b, c, d, e, f, g, h, i] = m, A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g, det = a * A + b * B + c * C;
    return [A / det, -(b * i - c * h) / det, (b * f - c * e) / det, B / det, (a * i - c * g) / det, -(a * f - c * d) / det, C / det, -(a * h - b * g) / det, (a * e - b * d) / det]; }
  function of3d(R3, spec) {
    const F = R3.floor, P = R3.P, toU = x => (x - F.xL) / (F.xR - F.xL), toW = z => (z - F.zB) / (F.zF - F.zB);
    const pr = { P, xL: F.xL, xR: F.xR, zB: F.zB, zF: F.zF, personM: R3.personM || 1.55,
      Hinv: inv3([P[0][0], P[0][2], P[0][3], P[1][0], P[1][2], P[1][3], P[2][0], P[2][2], P[2][3]]) };
    const map = { kind: 'room', proj: pr, room3d: R3.room, doors: [], marks: {}, furniture: [], exits: { front: true },
      plateRect: R3.plate && R3.plate.rect };   // [x0, y0, x1, y1] world px: what the plate can ever show (item checks)
    const M = (u, w) => [F.xL + u * (F.xR - F.xL), F.zB + w * (F.zF - F.zB)];
    const stp = 0.6 / (F.xR - F.xL); // 0.6 m in u
    (R3.doors || []).forEach(d => {
      if (d.wall === 'back') { const um = toU((d.a0 + d.a1) / 2);
        map.doors.push({ id: d.id, wall: 'back', poly: [prj(P, d.a0, d.h, F.zB), prj(P, d.a1, d.h, F.zB), prj(P, d.a1, 0, F.zB), prj(P, d.a0, 0, F.zB)], u: [toU(d.a0), toU(d.a1)],
          inside: [um, toW(F.zB + 0.45)], outside: [um, toW(F.zB - 0.9)] });
      } else { const e = d.wall === 'right', x = e ? F.xR : F.xL, wm = toW((d.a0 + d.a1) / 2);
        map.doors.push({ id: d.id, wall: d.wall, poly: [prj(P, x, d.h, d.a0), prj(P, x, d.h, d.a1), prj(P, x, 0, d.a1), prj(P, x, 0, d.a0)], w: [toW(d.a0), toW(d.a1)],
          inside: [e ? 1 - stp : stp, wm], outside: [e ? 1 + 1.6 * stp : -1.6 * stp, wm] });
      }
    });
    (R3.furniture || []).forEach(f => { if (f.block === false) return; const p = f.pad || 0;
      map.furniture.push({ id: f.id, u: [toU(f.box[0] - p), toU(f.box[1] + p)], w: [toW(f.box[2] - p), toW(f.box[3] + p)] }); });
    map.occluders = R3.occluders || [];
    map.items = (R3.furniture || []).map(f => ({ id: f.id, box: f.box, top: f.top || 0.8, seat: f.seat || null }));   // every piece, for the show check (stagecheck 'must')
    const free = (u, w) => !inFurniture(map, u, w);
    Object.entries(ROOM_MARKS).forEach(([k, v]) => { if (free(v[0], v[1])) map.marks[k] = v; });
    Object.entries(R3.marks || {}).forEach(([k, v]) => { map.marks[k] = [toU(v[0]), toW(v[1])]; });
    Object.assign(map.marks, spec.marks || {});
    map.doors.forEach(d => { map.marks[d.id] = d.inside; });
    // depth from which a side wall's foot is off a neutral frame (a walker can leave by the frame side there)
    const sideW = (side) => { for (let w = 0; w <= 1.0001; w += 0.01) { const x = prj(P, side ? F.xR : F.xL, 0, M(0, w)[1])[0]; if (side ? x > 2120 : x < -200) return w; } return 1; };
    map.exits.left = sideW(0); map.exits.right = sideW(1);
    map.floor = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, w]) => prj(P, ...[M(u, w)[0], 0, M(u, w)[1]]));
    map.personM = pr.personM;
    return map;
  }
  // footprint test with half a body of clearance (u in footprint units, w in depth units)
  function inFurniture(map, u, w) {
    const pr = map.proj; if (!pr || !map.furniture) return null;
    const bu = 0.18 / (pr.xR - pr.xL), bw = 0.12 / (pr.zF - pr.zB);
    return map.furniture.find(f => u > f.u[0] - bu && u < f.u[1] + bu && w > f.w[0] - bw && w < f.w[1] + bw) || null;
  }

  function of(spec0) {
    if (spec0 && typeof spec0 === 'object' && spec0.room3d) return of3d(spec0.room3d, spec0);
    const { spec, pre, items } = presetOf(spec0);
    const custom = spec.stage || pre.stage;
    const room = items.find(it => it.type === 'room');
    if (room) {
      const g = roomGeom(room);
      const unit = UNIT * (g.by1 - g.by0) / 630;
      const doors = [];
      items.forEach((it, i) => {
        if (it.type === 'door') { // on the back wall: x = left edge, w, h
          const w = it.w || 190, h = it.h || 400, x = it.x, y = g.by1 - h; const um = (x + w / 2 - g.bx0) / (g.bx1 - g.bx0);
          doors.push({ id: it.id || 'door' + (doors.length ? doors.length + 1 : ''), wall: 'back', open: !!it.open,
            poly: [[x, y], [x + w, y], [x + w, g.by1], [x, g.by1]], u: [(x - g.bx0) / (g.bx1 - g.bx0), (x + w - g.bx0) / (g.bx1 - g.bx0)],
            inside: [um, 0.07], outside: [um, -0.15] });
        }
        if (it.type === 'sideDoor') { // in a side wall: side 'left' | 'right', depth w0..w1, height h (back-wall px)
          const e = it.side === 'right' ? 1 : 0, w0 = it.w0 != null ? it.w0 : 0.08, w1 = it.w1 != null ? it.w1 : 0.3;
          const vt = 1 - (it.h || 350) / (g.by1 - g.by0), wm = (w0 + w1) / 2;
          doors.push({ id: it.id || (e ? 'doorRight' : 'doorLeft'), wall: e ? 'right' : 'left', open: it.open !== false,
            poly: [P(g, e, vt, w0), P(g, e, vt, w1), P(g, e, 1, w1), P(g, e, 1, w0)], w: [w0, w1],
            inside: [e ? 1 - 0.07 : 0.07, wm], outside: [e ? 1.16 : -0.16, wm] });
        }
      });
      const marks = Object.assign({}, ROOM_MARKS, pre.marks || {}, spec.marks || {});
      doors.forEach(d => { marks[d.id] = d.inside; });
      // depth from which the side wall's foot is off a neutral frame (a walker can leave by the frame side there)
      const sideW = (side) => { const gx = side ? g.bx1 : g.bx0; const need = side ? (1920 + 200 - g.vp[0]) / (gx - g.vp[0]) : (g.vp[0] + 200) / (g.vp[0] - gx); return need <= 1 ? 0 : (1 - 1 / need) / (1 - 1 / g.K); };
      return { kind: 'room', g, unit, doors, marks, exits: { front: true, left: sideW(0), right: sideW(1) },
        floor: [P(g, 0, 1, 0), P(g, 1, 1, 0), P(g, 1, 1, 1), P(g, 0, 1, 1)] };
    }
    // outdoors: the ground line is the far edge of the floor; the sides and the front are open
    const ground = items.filter(it => ['ground', 'road', 'water'].includes(it.type)).map(it => it.type === 'road' ? (it.y || 820) - 60 : (it.y || (it.type === 'water' ? 760 : 780)));
    if (custom || ground.length) {
      const c = custom || {};
      const y0 = c.floor ? c.floor[0] : Math.max.apply(null, ground);
      return { kind: c.kind || 'open', y0, y1: c.floor ? c.floor[1] : 1700, x0: c.x ? c.x[0] : -1e9, x1: c.x ? c.x[1] : 1e9,
        doors: [], marks: Object.assign({}, c.marks || {}), exits: { left: !c.walls || !c.walls.includes('left'), right: !c.walls || !c.walls.includes('right'), front: true, back: !!c.back } };
    }
    return null; // a painted plate without a stage map: nothing to check against (stagecheck warns)
  }

  // feet point + scale of (u, w) in a room map; for open maps u, w are read as x, y
  function stand(map, u, w) {
    if (!map || map.kind !== 'room') return { x: u, y: w, scale: depthScaleOpen(w) };
    if (map.proj) { const pr = map.proj, x = pr.xL + u * (pr.xR - pr.xL), z = pr.zB + w * (pr.zF - pr.zB);
      const f = prj(pr.P, x, 0, z), t = prj(pr.P, x, pr.personM, z); return { x: f[0], y: f[1], scale: Math.max(0.05, (f[1] - t[1]) / BODY_PX) }; }
    const p = P(map.g, u, 1, w); return { x: p[0], y: p[1], scale: spread(map.g, w) * map.unit };
  }
  function depthScaleOpen(y) { return Math.min(2.2, Math.max(0.35, 1 + (y - 900) * 0.0019)); } // the old rule (player.js)
  // a floor point (x, y) in world px -> (u, w) of any room map (painted or 3D); null above the horizon
  function floorUW(map, x, y) {
    if (!map.proj) return uwOf(map.g, x, y);
    const pr = map.proj, H = pr.Hinv, X = H[0] * x + H[1] * y + H[2], Z = H[3] * x + H[4] * y + H[5], Wh = H[6] * x + H[7] * y + H[8];
    if (Wh === 0) return null; const xm = X / Wh, zm = Z / Wh;
    const back = prj(pr.P, (pr.xL + pr.xR) / 2, 0, -1e4)[1]; if (y <= back + 2) return null; // above the horizon
    return { u: (xm - pr.xL) / (pr.xR - pr.xL), w: (zm - pr.zB) / (pr.zF - pr.zB) };
  }
  function scaleAt(map, y) {
    if (!map || map.kind !== 'room') return depthScaleOpen(y);
    if (map.proj) { const q = floorUW(map, 960, y); return q ? stand(map, q.u, q.w).scale : 0.2; }
    const s = (y - map.g.vp[1]) / (map.g.by1 - map.g.vp[1]); return Math.max(0.2, s * map.unit);
  }
  function pointInPoly(p, poly) {
    let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; }
    return c;
  }
  // where a feet point is: region 'floor' | 'door' (beyond a door, seen through it) | 'wall' (inside or behind a wall) | 'sky'
  function where(map, x, y) {
    if (!map) return { region: 'unknown' };
    if (map.kind !== 'room') {
      if (y < map.y0 - 6) return { region: 'sky' };
      if (x < map.x0 || x > map.x1) return { region: 'wall' };
      return { region: 'floor' };
    }
    const q = floorUW(map, x, y); if (!q) return { region: 'wall', u: null, w: null };
    const { u, w } = q, m = map.proj ? 0.2 / (map.proj.xR - map.proj.xL) : BODY_U;
    for (const d of map.doors) {
      if (d.wall === 'back' && w < 0.02 && u > d.u[0] + m * 0.5 && u < d.u[1] - m * 0.5) return { region: w < 0 ? 'door' : 'floor', u, w, door: d.id };
      if (d.wall !== 'back' && w > d.w[0] + 0.02 && w < d.w[1] - 0.02 && (d.wall === 'left' ? u < m : u > 1 - m)) return { region: (d.wall === 'left' ? u < 0 : u > 1) ? 'door' : 'floor', u, w, door: d.id };
    }
    // a door that is a movable piece of the room (its frame is named ...DoorFrame) is a way through its side wall too (2026-12-21, the cafe)
    if (map.proj && (u < m || u > 1 - m)) for (const it of map.items || []) { const p = map.proj; if (!/DoorFrame$/.test(it.id) || (u < m) !== (it.box[0] < (p.xL + p.xR) / 2)) continue; const z = p.zB + w * (p.zF - p.zB); if (z > it.box[2] + 0.15 && z < it.box[3] - 0.15) return { region: u < 0 || u > 1 ? 'door' : 'floor', u, w, door: it.id }; }
    if (u < m || u > 1 - m || w < 0.015) return { region: 'wall', u, w };
    const fu = inFurniture(map, u, w); if (fu) return { region: 'furniture', u, w, furniture: fu.id };
    return { region: 'floor', u, w };
  }
  // a place: a mark name, [u, w], or {mark, du, dw} (relative to a mark)
  function place(map, p) {
    if (p == null) return null;
    if (typeof p === 'string') { const m = map && map.marks[p]; return m ? stand(map, m[0], m[1]) : null; }
    if (Array.isArray(p)) return stand(map, p[0], p[1]);
    if (p.mark) { const m = map && map.marks[p.mark]; return m ? stand(map, m[0] + (p.du || 0), m[1] + (p.dw || 0)) : null; }
    return null;
  }

  // a ground position in body heights (distances between two of them are walking distances)
  function ground(map, u, w) {
    if (!map || map.kind !== 'room') return null;
    if (map.proj) { const pr = map.proj; return [(pr.xL + u * (pr.xR - pr.xL)) / pr.personM, (pr.zB + w * (pr.zF - pr.zB)) / pr.personM]; }
    const g = map.g, bh = BODY_PX * map.unit; return [u * (g.bx1 - g.bx0) / bh, w * 1660 * (1 - 1 / g.K) / bh];
  }

  G.Stage = { of, stand, where, place, scaleAt, roomGeom, P, uwOf, floorUW, spread, pointInPoly, inFurniture, ground, BODY_U, BODY_PX, FEET_MAX_Y };
})(typeof window !== 'undefined' ? window : globalThis);
