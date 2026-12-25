// Unbound player: turns a timeline (JSON) + a frame number into a picture.
// window.loadTimeline(tl) once, then window.renderFrame(frameIndex) per frame.
// The picture depends ONLY on the frame number (deterministic; no clocks, no randomness).
(function () {
  const INK = '#1d1612';
  const f1 = (n) => Math.round(n * 100) / 100;
  let TL = null, W = 1920, H = 1080, RW = 1920, RH = 1080, KR = 1;
  const worldEl = document.getElementById('world');
  const overEl = document.getElementById('overlay');
  const fadeEl = document.getElementById('fade');
  const stage = document.getElementById('stage');
  const assetsEl = document.getElementById('assets');

  const DEFS = `<defs>
    <filter id="glowBig" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="26"/></filter>
    <filter id="glowSmall" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="8" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <filter id="fgBlur" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="7"/></filter>
    <filter id="farBlur" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="2.2"/></filter>
    <filter id="whip" x="-20%" y="-5%" width="140%" height="110%"><feGaussianBlur stdDeviation="60 0"/></filter>
    <filter id="silhouette"><feColorMatrix type="matrix" values="0 0 0 0 0.07  0 0 0 0 0.06  0 0 0 0 0.08  0 0 0 1 0"/></filter>
    <radialGradient id="vig" cx="50%" cy="50%" r="75%"><stop offset="55%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity="1"/></radialGradient>
  </defs>`;

  // ---------- framing presets (zoom + where to centre on the focus actor) ----------
  const FRAMES = {
    ews: { zoom: 0.9, anchor: 'mid', k: 0.3 }, ws: { zoom: 1.0, anchor: 'mid', k: 0.45 }, fs: { zoom: 1.2, anchor: 'body', k: 0.8 },
    ms: { zoom: 1.5, anchor: 'chest', k: 1 }, mcu: { zoom: 2.0, anchor: 'neck', k: 1 }, cu: { zoom: 2.7, anchor: 'head', k: 1 }, ecu: { zoom: 3.8, anchor: 'eyes', k: 1 },
    two: { zoom: 1.35, anchor: 'pair', k: 1 }, ots: { zoom: 1.7, anchor: 'ots', k: 1 }, insert: { zoom: 2.3, anchor: 'mid', k: 1 },
  };
  const MOVES = { // relative motion over the shot (Zelva-style: the camera is always moving)
    push: { z: [0.94, 1.07] }, pull: { z: [1.08, 0.95] }, static: {}, drift: { x: [-40, 40], z: [1, 1.03] },
    panL: { x: [180, -180] }, panR: { x: [-180, 180] }, tiltUp: { y: [140, -100] }, tiltDown: { y: [-120, 120] },
    crane: { y: [180, -40], z: [0.95, 1.05] }, orbitL: { x: [260, -260], z: [1.04, 1.04] }, orbitR: { x: [-260, 260], z: [1.04, 1.04] },
    crashZoom: { z: [0.8, 1.25], ease: 'in' }, slowPush: { z: [0.97, 1.03] }, dollyIn: { z: [0.85, 1.12], y: [30, 0] },
    burst: { z: [1, 1.5], dur: 0.3, ease: 'out' }, burstOut: { z: [1.5, 1], dur: 0.32, ease: 'out' },
  };
  // measured grammar: moves are ease-out glides that settle into a creep; these are the glide moves
  ['push', 'pull', 'drift', 'panL', 'panR', 'tiltUp', 'tiltDown', 'crane', 'dollyIn'].forEach(k => { MOVES[k].glide = true; });
  MOVES.push.z = [0.88, 1.1]; MOVES.pull.z = [1.14, 0.95]; MOVES.panL.x = [240, -240]; MOVES.panR.x = [-240, 240]; MOVES.drift.x = [-90, 90]; MOVES.slowPush.z = [0.95, 1.06];
  const AUTO_MOVES = ['push', 'drift', 'pull', 'panR', 'push', 'crane', 'panL', 'dollyIn', 'slowPush'];

  // FULL 3D (2026-12-15): kit3d/chapter.js sets window.BODIES3D. The player still decides who stands where, the camera, the
  // talking and every overlay; the bodies, the room and the light are drawn by the 3D stage. Without it nothing here changes.
  const D3 = () => window.BODIES3D || null;
  const drawBody = (a, t, ctx) => (D3() ? D3().body(a, t, ctx, actorPos) : Character.drawActor(a, t, ctx));
  function actorPos(a, lt) {
    let x = a.x != null ? a.x : 960, y = a.y != null ? a.y : 880;
    if (a.path && a.path.length) { // keyframed walk path: interpolate between the two keys around lt
      const P = a.path, yy = (k) => (k.y != null ? k.y : y);
      if (lt <= (P[0].t || 0)) return [P[0].x, yy(P[0])];
      for (let i = 1; i < P.length; i++) { const p0 = P[i - 1], p1 = P[i];
        if (lt < (p1.t || 0)) { const seg = U.e(p1.ease || 'inOut', U.prog(lt, p0.t || 0, (p1.t || 0) - (p0.t || 0))); return [U.lerp(p0.x, p1.x, seg), U.lerp(yy(p0), yy(p1), seg)]; } }
      const L = P[P.length - 1]; return [L.x, yy(L)]; }
    const m = a.move || {}; const p = U.prog(lt, m.start || 0, m.dur != null ? m.dur : 1.2);
    if (Array.isArray(x)) x = U.lerp(x[0], x[1], U.e(m.ease || 'inOut', p));
    if (Array.isArray(y)) y = U.lerp(y[0], y[1], U.e(m.ease || 'inOut', p));
    return [x, y];
  }
  // scale from depth: in a room it comes from the stage map (lib/stage.js), so size always matches the floor
  function depthScale(y) { return TL._stage ? Stage.scaleAt(TL._stage, y) : U.clamp(1 + (y - 900) * 0.0019, 0.35, 2.2); }
  // marks: an actor (or a path key) may say mark: 'door' | [u, w] | {mark, du, dw} instead of x, y (lib/stage.js)
  // seatOn (gate 3, owner 2026-12-08: "the brother sits in the air"): a sitter is placed by the piece they sit on.
  // Feet go on the floor just in front of the seat's front edge, centred (or at seatU 0..1 along a bench/bed), so the
  // hips land on the seat top. Furniture boxes are [x0, x1, z0, z1] in metres (room.json).
  // seatSide: 'front' (default: the edge facing the camera), 'right' / 'left' (the long side of a bed or bench)
  // owner 2026-12-08 ("why is the brother still not sitting on top of the bed"): the actor's anchor x is the HIP, so the
  // anchor goes over a point ON the seat (seatIn m in from the edge), the hips are raised to the seat's real height
  // (seat in room.json, metres -> actor.seatPx), and the sitter is drawn in front of that piece's cut-out.
  function seatSpot(a, M) {
    if (!a.seatOn || !M || !M.proj || !M.items) return null;
    const f = M.items.find(it => it.id === a.seatOn); if (!f) return null;
    const pr = M.proj, b = f.box, su = a.seatU != null ? a.seatU : 0.5;
    const inset = a.seatIn != null ? a.seatIn : 0.15, side = a.seatSide || 'front';
    let xm = b[0] + (b[1] - b[0]) * su, zf = Math.max(b[2], b[3]) - inset;
    if (side === 'back') zf = Math.min(b[2], b[3]) + inset;   // the far bench of a table: behind it, the table hides the legs
    if (side === 'right' || side === 'left') { zf = b[2] + (b[3] - b[2]) * su; xm = side === 'right' ? b[1] - inset : b[0] + inset; }
    const q = Stage.stand(M, (xm - pr.xL) / (pr.xR - pr.xL), (zf - pr.zB) / (pr.zF - pr.zB)); if (!q) return null;
    const hs = f.seat || 0.46, oc = (M.occluders || []).find(o => o.id === f.id);
    return { x: q.x, y: q.y, seatPx: hs * Stage.BODY_PX / (pr.personM || 1.55), ySort: oc && side !== 'back' ? Math.max(q.y, oc.ySort + 1) : null };
  }
  // a prop "on" a seated person (2026-12-13, crush c01: the pencil case beside Mike on his bed drew at NaN): the builder's
    // pin_props has no x for a sitter (seatOn is placed here, in resolveMarks), so it is pinned now by the same rule,
  // dx/dy counted from the seat (the hips), not the floor
  function pinSeated(shot, p, lt) {
    if (p.on == null || p.x != null) return p;
    const a0 = (shot.actors || []).find(a => a.id === p.on); if (!a0) return p;
    const a = resolveMarks(Object.assign({}, a0)); if (a.x == null && !(Array.isArray(a.path) && a.path.length)) return p;   // a walker (path, no x) is pinned too (crush c06 2026-12-14: Nia's heart drew at NaN)
    const [x, y] = actorPos(a, lt); if (!isFinite(x) || !isFinite(y)) return p;
    const k = typeof a.scale === 'number' ? a.scale : depthScale(y);
    const f = (Array.isArray(a.facings) && a.facings.length ? a.facings[a.facings.length - 1].facing : a.facing) || 'right';
    return Object.assign({}, p, { x: x + (p.dx != null ? p.dx : (f === 'right' ? 150 : -150)) * k, y: y + ((p.dy != null ? p.dy : -240) - (a.seatPx || 0)) * k, ySort: p.ySort != null ? p.ySort : y + 2 });
  }
  function resolveMarks(a) {
    const M = TL._stage; if (!M) return a;
    // seatFrom (2026-12-13, draft 1: Jace "sat up" in the air past the bench): lying on a piece, then sitting up on it:
    // from seatFrom on they sit exactly where any sitter on that piece sits (seatSpot)
    // the spot on the piece's edge nearest where they lie (c05 2026-12-13: a bed's middle-front was off the picture, Mike
    // vanished on sitting up); still far from them -> they sit up where they are
    if (a.seatFrom != null) { const p0 = (a.path && a.path[0]) || { x: a.x, y: a.y };
      if (a.seatU == null && p0 && p0.x != null) { let best = null;
        for (let k = 0; k <= 10; k++) { const sp = seatSpot(Object.assign({}, a, { seatU: k / 10 }), M); if (!sp) continue;
          const d = Math.hypot(sp.x - p0.x, sp.y - p0.y); if (!best || d < best.d) best = { d, sp }; }
        a._sitSpot = best && best.d < 0.6 * Stage.BODY_PX * (typeof a.scale === 'number' ? a.scale : depthScale(p0.y)) ? best.sp
          : (best ? Object.assign({}, best.sp, { x: p0.x, y: p0.y }) : null);
      } else a._sitSpot = seatSpot(a, M); }
    if (a.seatOn && a.x == null && M.proj && M.items) {
      const q = seatSpot(a, M);
      if (q) { a.x = q.x; if (a.y == null) a.y = q.y; a.seat = true; a.seatPx = q.seatPx; if (q.ySort != null && a.ySort == null) a.ySort = q.ySort; }
    }
    // lying on a piece (a bed): the builder already placed the feet so the body lies along it; just draw them in front of its cut-out
    if (a.seatOn && a.x != null && M.proj && M.items && ['lie', 'sleep', 'lieFwd'].includes((a.poses && a.poses[0] && a.poses[0].pose) || a.pose)) {
      const oc = (M.occluders || []).find(o => o.id === a.seatOn); if (oc && a.ySort == null) a.ySort = Math.max(a.y || 0, oc.ySort + 1); }
    // liftM (2026-12-08, c07: Hale up a ladder, two kids crouched on the lighting rig): stands that many metres above the floor
    if (a.liftM != null && M.proj) a.lift = a.liftM * Stage.BODY_PX / (M.proj.personM || 1.55);
    if (a.mark != null && a.x == null) { const q = Stage.place(M, a.mark); if (q) { a.x = q.x; if (a.y == null) a.y = q.y; } }
    if (a.path && a.path.some(k => k.mark != null)) a.path = a.path.map(k => { if (k.mark == null) return k; const q = Stage.place(M, k.mark); return q ? Object.assign({}, k, { x: q.x, y: q.y }) : k; });
    return a;
  }

  // CONTACT (owner 2026-12-08: "why is there a gap between the MC and the machine, I saw this while tripping too"):
  // a beat that touches something ("contact": who / prop) moves the mover so the touching points really meet:
  // the faller's trailing foot on the tripper's foot, the catcher's hands on the machine's face. Points per pose:
  const CONTACT_PTS = { fallFwd: ['legF', 'footF'], trip: ['footF', 'legF'],   // fallFwd: the front leg is the one still on the floor, trailing (rot 52)
    catch: ['handF', 'edge'], push: ['handF', 'edge'], shove: ['handF', 'edge'],
    lean: ['handF', 'edge'], give: ['handF', 'edge'],   /* a hand-over reaches the receiver at the giver's hand height (their own hand hangs low unless 'theirs' says so: 2026-12-13, a 0.15 body-height gap the side shift could never close) */ reach: ['handF', 'edge'], cupFace: ['handF', 'mouth'], patHead: ['handF', 'headTop'] /* on the crown, not the side of the body (2026-12-19) */, hold: ['handF', 'edge'], kick: ['footF', 'edge'], /* 3D action move (2026-12-15) */ hug: ['chest', 'edge'] };
  const poseOf = (a, t) => { const P = a.poses; if (!P || !P.length) return a.pose || 'idle'; let p = P[0].pose; P.forEach(k => { if ((k.t || 0) <= t) p = k.pose; }); return typeof p === 'string' ? p : 'custom'; };
  const contactsOf = (a) => Array.isArray(a.contacts) ? a.contacts : a.contact ? [typeof a.contact === 'string' ? { to: a.contact, t: a.contactT || 0 } : a.contact] : [];
  // the world point "which" of a drawn actor; "edge" = the side of their body facing x0 at height y0
  function actorPt(A, which, x0, y0) {
    if (which === 'edge') { const h = Math.abs(A.feet[1] - A.headTop[1]), side = Math.sign(x0 - A.chest[0]) || 1; return [A.chest[0] + side * h * 0.13, y0 != null ? y0 : A.chest[1]]; }
    // legB / legF: the point of that shin (knee -> foot) at height y0, so a trip catches the faller's shin or ankle
    if (which === 'legB' || which === 'legF') { const k = A[which === 'legB' ? 'kneeB' : 'kneeF'], f = A[which === 'legB' ? 'footB' : 'footF']; if (!k || !f) return A.feet;
      const u = y0 == null ? 1 : U.clamp((y0 - k[1]) / ((f[1] - k[1]) || 1), 0, 1); return [U.lerp(k[0], f[0], u), U.lerp(k[1], f[1], u)]; }
    return A[which] || A.feet;
  }
  // a prop's surface facing x0, at height y0 (a room sprite: its edge after the full tip; others: a 60 px radius)
  function propPt(p, x0, y0) {
    if (p.type === 'sprite' && p.rect) { const [rx, ry, rw, rh] = p.rect, liftTip = p.anim === 'lift' && p.tipTo,
      // a car lifted by one end turns about its far bottom corner (props.js 'lift' + tipTo): the hands go on the raised end
      // where it ends up, not where it stood (owner 2026-12-13: "lifting the car without his hands touching it")
      cx = liftTip ? ((p.pivot ? p.pivot === 'left' : p.tipTo < 0) ? rx : rx + rw) : p._px, cy = liftTip ? ry + rh : p._py,
      deg = p.anim === 'tip' ? (p.tipTo || 24) : liftTip ? p.tipTo : 0, r = deg * Math.PI / 180;
      const ex = x0 < (liftTip ? rx + rw / 2 : cx + rw / 2) ? rx : rx + rw, R = (x, y) => [cx + (x - cx) * Math.cos(r) - (y - cy) * Math.sin(r), cy + (x - cx) * Math.sin(r) + (y - cy) * Math.cos(r)];
      const t0 = R(ex, ry), t1 = R(ex, cy), k = U.clamp((y0 - t0[1]) / ((t1[1] - t0[1]) || 1), 0, 1); return [U.lerp(t0[0], t1[0], k), U.lerp(t0[1], t1[1], k)]; }
    const x = Array.isArray(p.x) ? p.x[1] : p.x, y = Array.isArray(p.y) ? p.y[1] : p.y, rr = 60 * (p.scale || 1);
    return [x + Math.sign(x0 - x) * rr, y0 != null ? y0 : y]; }
  // offset (dx, dy) that brings the mover's point onto the target's, solved at the contact moment and held after it
  function contactOffset(shot, a0, lt, prep) {
    let off = null;
    contactsOf(a0).forEach(c => {
      const T0 = (shot.actors || []).find(o => (o.id || o.who) === c.to);
      const P0 = !T0 && (shot.props || []).find(p => p.id === c.to || p.of === c.to || p.type === c.to);
      if (!T0 && !P0) return;
      // the moment of touch: a tipping prop touches when it has tipped over (its t + 0.5 s)
      let tref = (+c.t || 0) + (typeof c.at === 'number' ? c.at : (a0.poseTime || 0.36) + 0.06);   // touch once the pose has settled (its 0.36 s blend) if (P0 && P0.anim === 'tip' && typeof c.at !== 'number') tref = Math.max(tref, (P0.t || 0) + 0.5);
      // a car lifted by one end is touched where its raised end ends up: once the lift is done (owner 2026-12-13, c01:
      // the hands were placed before the car moved and were left in the air)
      if (P0 && P0.anim === 'lift' && P0.tipTo && typeof c.at !== 'number') tref = Math.max(tref, (P0.t || 0) + (P0.dur || 0.8));
      if (D3() && typeof c.at !== 'number' && T0 && !contactsOf(T0).length && [...(T0.poses || []), ...(T0.faces || [])].some(k => Math.abs((k.t || 0) - (+c.t || 0)) < 0.06 && (k.t || 0) > 0)) tref = (+c.t || 0) + 0.06;      // 3D: the hand lands when the other one reacts
      if (lt < tref - (D3() ? 0.95 : 0.35)) return;
      const pm = poseOf(a0, tref), pts = CONTACT_PTS[pm] || ['handF', 'edge'], mine = c.mine || pts[0];
      if (c.far || (D3() && D3().far && D3().far(pm))) { if (T0) off = { dx: 0, dy: 0, snapping: false, c, tref, stay: tref + 0.8, until: -1, mine, theirs: 'edge', tp: null, to: c.to }; return; }      // 3D: a blast or a throw is sent from where he stands
      let dx = 0, dy = 0, A, tp, T;
      if (T0) { T = prep(T0, tref, null); if (!T) return; T.out = drawBody(T.a, (T.a.tOffset || 0) + tref, T.ctx); }
      for (let it = 0; it < 3; it++) {   // depth first (same floor line as the target), then across; twice for the scale change
        A = prep(a0, tref, { dx, dy }); if (!A) return; const am = drawBody(A.a, (A.a.tOffset || 0) + tref, A.ctx).anchors;
        const th = c.theirs || pts[1], fixed = T && th !== 'edge' && !/^leg/.test(th);
        const tp0 = fixed ? actorPt(T.out.anchors, th, 0, null) : null;
        const mp = actorPt(am, mine, tp0 ? tp0[0] : 0, tp0 ? tp0[1] : null);
        if (T) { tp = tp0 || actorPt(T.out.anchors, th, mp[0], mp[1]);
          if (c.depth !== false) dy = T.a._y + (c.dw || 0) - (A.a._y - dy); }
        else { tp = propPt(P0, mp[0], mp[1]); if (c.depth !== false && P0.type === 'sprite') dy = P0._py + (c.dw || 0) - (A.a._y - dy); }
        dx += tp[0] - mp[0];
      }
      // real bodies (3D) reach with their own arms: they only step closer when they are out of reach; two who touch each other meet half-way
      if (D3() && T && (/^hand/.test(mine) || (D3().gap && D3().gap(pm)) || pm === 'hug' || pm === 'kiss')) { const B = prep(a0, tref, { dx: 0, dy: 0 }), th = c.theirs || pts[1], m = contactsOf(T0).some(q => q.to === (a0.id || a0.who)) ? 0.5 : 1;
        const gap = (D3().gap && D3().gap(pm) ? D3().gap(pm) : ['hug', 'carry', 'kiss'].includes(pm) ? 0.42 : pm === 'give' || /^hand/.test(th) ? 0.95 : th === 'hair' ? 0.72 /* an arm's length: at 0.64 her face was in his (2026-12-20) */ : 0.64) * Stage.BODY_PX / 1.55 * depthScale(T.a._y), d = B.a._x - T.a._x;
        dx = -Math.sign(d) * Math.max(0, Math.abs(d) - gap) * m; dy = c.depth !== false ? (T.a._y + (c.dw || 0) - B.a._y) * m : 0; }
      else if (c.gap && T) { const B = prep(a0, tref, { dx: 0, dy: 0 }), d = B.a._x - T.a._x; dx = -Math.sign(d) * Math.max(0, Math.abs(d) - c.gap * Stage.BODY_PX / 1.55 * depthScale(T.a._y)); dy = c.depth !== false ? T.a._y + (c.dw || 0) - B.a._y : 0; }      // the plan of a 3D action, measured by the staging check: the same distance as in the picture
      else if (D3() && P0 && tp && /^hand/.test(mine)) { const B = prep(a0, tref, { dx: 0, dy: 0 }), d = B.a._x - tp[0], gap = 0.5 * Stage.BODY_PX / 1.55 * depthScale(B.a._y); dx = -Math.sign(d) * Math.max(0, Math.abs(d) - gap); }
      if (T && TL.style && TL.style.people === '3d' && /^(driver|passenger|back)_seat$/.test(a0.seatOn || '')) { dx = 0; dy = 0; }      // nobody in a car leaves the seat to touch: only the body leans (the same rule as kit3d/people.js; 2026-12-19: the plan put Ruby in the driver's seat)
      // held while the touch and its fall-out last (fallen, lying); when the mover takes another pose (gets up) it is let go
      // over 0.6 s (getting up), so nobody stays shifted into the person they touched (stagecheck overlap)
      const AFTER = new Set([pm, 'fallFwd', 'lieFwd', 'lie', 'fall'].filter(Boolean)), GRIP = /^collar/, same = k => GRIP.test(pm || '') && GRIP.test(k.pose || '') /* the fist stays in his collar while the other hand does something else (2026-12-17) */, nxt = (a0.poses || []).find(q => (q.t || 0) > tref && !AFTER.has(q.pose) && !same(q));
      const kOut = nxt && c.hold !== true ? 1 - U.e('inOut', U.prog(lt, nxt.t || 0, 0.6)) : 1, releasing = !!nxt && lt >= (nxt.t || 0) && lt < (nxt.t || 0) + 0.6;
      const prev = off || { dx: 0, dy: 0 }, far3 = D3() && T ? Math.hypot(dx - prev.dx, (dy - prev.dy) * 2.5) / (Stage.BODY_PX / 1.55 * depthScale(T.a._y)) : 0, slow3 = D3() && D3().pace ? D3().pace(pm) : 0.3, lead = D3() ? Math.max(slow3, Math.min(0.9, far3 / (slow3 > 0.3 ? 0.8 : 1.1))) : 0.3;      // 3D: the step closer takes the time a step takes, and his feet make it (people.js stepIn)
      const k = (D3() ? U.e('inOut', U.prog(lt, tref - lead, lead)) : U.e('out', U.prog(lt, tref - 0.3, 0.3))) * kOut;
      off = { ...(D3() && far3 > 0.12 ? { step: { u: U.prog(lt, tref - lead, lead), k, dx: dx - prev.dx, dy: dy - prev.dy } } : {}), dx: U.lerp(prev.dx, dx, k), dy: U.lerp(prev.dy, dy, k), snapping: lt < tref || releasing, c, tref, stay: Math.min(c.for != null ? tref + c.for : 1e9, ...[a0, T0].filter(Boolean).map(o => ((o.poses || []).find(k => (k.t || 0) > tref && !same(k)) || { t: 1e9 }).t - 0.05)), until: Math.min(tref + (c.for != null ? c.for : 0.8), ...[a0, T0].filter(Boolean).map(o => ((o.poses || []).find(k => (k.t || 0) > tref && !same(k)) || { t: 1e9 }).t - 0.05)), mine, theirs: c.theirs || pts[1], tp: T ? null : tp, to: c.to };
    });
    return off;
  }

  function buildActors(shot, lt, tAbs) {
    const res = [];
    // one actor at time lt, before drawing (null = not on screen); off = a contact offset to apply
    const prep = (a0, lt, off) => {
      const a = resolveMarks(Object.assign({}, a0));
      // timed hand props (acting.holds: [{t, until, prop}]): the one in hand at lt is drawn as the hold (a hand-off = two keys)
      if (Array.isArray(a.holds) && a.holds.length) { const hk = a.holds.filter(k => (k.t || 0) <= lt && (k.until == null || lt < k.until)).pop(); if (hk) a.hold = hk.prop; }
      if (a.from != null && lt < a.from) return null; if (a.until != null && lt > a.until) return null;
      let [x, y] = actorPos(a, lt);
      // timed turns (blocks): facings = [{t, facing}]; a walker always faces the way they walk (never walks backwards)
      if (Array.isArray(a.facings) && a.facings.length) {
        let k0 = a.facings[0]; a.facings.forEach(k => { if ((k.t || 0) <= lt) k0 = k; });
        a.facing = k0.facing; a.turnT = k0 !== a.facings[0] || (k0.t || 0) > 0 ? (k0.t || 0) : null;
        const [x2] = actorPos(a, lt + 0.05); if (Math.abs(x2 - x) > 0.6) a.facing = x2 > x ? 'right' : 'left';
      }
      // facing auto from motion
      if (a.facing === 'auto' || a.facing == null) { const [x2] = actorPos(a, lt + 0.05); a.facing = Math.abs(x2 - x) > 0.01 ? (x2 > x ? 'right' : 'left') : (a0.facing === 'auto' || a0.facing == null ? (a0.faceEnd || (x > 960 ? 'left' : 'right')) : a0.facing); }
      if (off) { x += off.dx; y += off.dy; }   // a contact moves the body after its facing is settled
      // entrances / exits
      let op = a.opacity != null ? a.opacity : 1, extraY = 0, sMul = 1;
      const en = a.enter; const et = a.from || 0;
      if (en === 'fade') op *= U.prog(lt, et, 0.4);
      if (en === 'pop') sMul *= U.e('back', U.prog(lt, et, 0.35));
      if (en === 'drop') extraY -= (1 - U.e('out', U.prog(lt, et, 0.45))) * 900;
      if (en === 'left') x -= (1 - U.e('out', U.prog(lt, et, 0.6))) * 1300;
      if (en === 'right') x += (1 - U.e('out', U.prog(lt, et, 0.6))) * 1300;
      if (a.exit && a.exitAt != null) { const p = U.prog(lt, a.exitAt, 0.5); if (a.exit === 'fade') op *= 1 - p; if (a.exit === 'left') x -= U.e('in', p) * 1400; if (a.exit === 'right') x += U.e('in', p) * 1400; if (a.exit === 'poof') sMul *= 1 - U.e('in', p); }
      if (op <= 0.001 || sMul <= 0.001) return null;
      if (a._sitSpot && lt >= a.seatFrom) { x = a._sitSpot.x; y = a._sitSpot.y; a.seat = true; a.seatPx = a._sitSpot.seatPx; a.lift = 0; if (a._sitSpot.ySort != null) a.ySort = a._sitSpot.ySort; }
      // liftUntil (2026-12-13): someone lying raised on a bed comes down to the floor as they get up and walk off
      if (a.liftUntil != null) { if (a._lift0 == null) a._lift0 = a.lift || 0; a.lift = a._lift0 * (1 - U.prog(lt, a.liftUntil, 0.4)); }
      a._x = x; a._y = y + extraY; a.opacity = op < 1 ? op : null;
      a.scale = (a.scale != null ? a.scale : depthScale(y) * (shot.actorScale || 1)) * sMul * (a.size || 1);   // size: a little kid 0.8 (2026-12-08)
      // glow keyed or constant
      if (a.glowFrom != null && lt < a.glowFrom) a.glow = null;
      const ctx = { tg: (a.tOffset || 0) + tAbs, cast: TL.cast || {}, rim: TL._rim, lightSide: TL._lightSide, onTwos: TL.style && TL.style.onTwos && TL.style.look !== 'miko', miko: !!(TL.style && TL.style.look === 'miko'), glowColor: a.glow };   // Miko look moves on ones (owner 2026-12-12)
      return { a, ctx };
    };
    (shot.actors || []).concat(window.Crowd ? Crowd.expand(shot, TL._si) : []).forEach((a0, idx) => {
      const off = contactsOf(a0).length ? contactOffset(shot, a0, lt, prep) : null;
      const P = prep(a0, lt, off); if (!P) return;
      const { a, ctx } = P;
      if (off) a._contact = off;
      const out = drawBody(a, (a.tOffset || 0) + lt, ctx);
      // the gap actually drawn between the two touching points (stagecheck "gap")
      if (off && lt >= off.tref) { const mp = actorPt(out.anchors, off.mine, 0, null); a._contactMine = mp; }
      // someone beyond a doorway is seen only through the door opening (entrances come through doors, not walls)
      let svg = out.svg; const pos = TL._stage && (a.z == null || a.z === 1) ? Stage.where(TL._stage, a._x, a._y) : null;
      if (pos && pos.region === 'door') { const d = TL._stage.doors.find(q => q.id === pos.door); const cid = 'dc' + idx + '_' + TL._si;
        if (d) svg = `<clipPath id="${cid}"><path d="M${d.poly.map(q => f1(q[0]) + ' ' + f1(q[1])).join(' L')} Z"/></clipPath><g clip-path="url(#${cid})">${svg}</g>`; }
      // Miko look: room-lit characters with thin plum-navy lines (engine/lib/character.js mikoLook, owner 2026-12-12)
      const tone = TL.style && TL.style.look === 'miko' && shot.set && typeof shot.set === 'object' && shot.set.charTone;
      if (tone && !a.silhouette) svg = Character.mikoLook(svg, tone, a.scale || 1, TL._si + '_' + idx);
      res.push({ id: a.id || a.who, z: a.z != null ? a.z : 1, y: a.ySort != null ? a.ySort : a._y, svg, anchors: out.anchors, actor: a, pos });
    });
    // the gap left between the touching points while they should touch (stagecheck "gap"), in body heights
    res.forEach(r => { const o = r.actor._contact; if (!o || lt < o.tref || lt > o.until || (o.c.gap && !D3())) return;
      const T = res.find(q => q.id === o.to), fixed = T && o.theirs !== 'edge' && !/^leg/.test(o.theirs);
      const tp0 = fixed ? actorPt(T.anchors, o.theirs, 0, null) : null, mp = actorPt(r.anchors, o.mine, tp0 ? tp0[0] : 0, tp0 ? tp0[1] : null);
      const tp = tp0 || (T ? actorPt(T.anchors, o.theirs, mp[0], mp[1]) : o.tp); if (!tp) return;
      const h = Math.abs(r.anchors.feet[1] - r.anchors.headTop[1]) || 1; r.actor._gap = { px: Math.hypot(tp[0] - mp[0], tp[1] - mp[1]), bh: Math.hypot(tp[0] - mp[0], tp[1] - mp[1]) / h, to: o.to }; });
    return res;
  }

  // cuts inside a shot (Zelva grammar: the camera cuts when something happens: a reaction, a named object, an entrance).
  // camera.cuts = [{t, frame, focus, with, move, zoom}] (scripts/autodirect.py writes them from the narration and acting;
  // hand-written ones work the same). focus: actor id | [x, y] | {item: 'toilet'} (a set element, found by type or id).
  function cutIn(c0, lt, dur) {
    const cuts = c0.cuts; if (!Array.isArray(cuts) || !cuts.length) return null;
    let k = -1; for (let i = 0; i < cuts.length; i++) if (lt >= (cuts[i].t || 0)) k = i;
    if (k < 0) return { c: c0, lt, dur: cuts[0].t };
    const t0 = cuts[k].t || 0, t1 = k + 1 < cuts.length ? cuts[k + 1].t : dur;
    const c = Object.assign({}, c0, cuts[k], { _k: k + 1 }); delete c.cuts; if (!cuts[k].move) delete c.move;
    ['zoom', 'x', 'y', 'start', 'burst', 'roll'].forEach(p => { if (!(p in cuts[k])) delete c[p]; });
    return { c, lt: lt - t0, dur: t1 - t0 };
  }
  // a set element's centre in world coordinates (for insert shots of objects the narration names)
  function itemPoint(shot, key) {
    let spec = shot.set; if (typeof spec === 'string') spec = { preset: spec };
    const pre = (window.Sets && Sets.PRESETS[spec && spec.preset]) || {};
    const items = (spec.items || pre.items || []).concat(spec.add || []);
    const it = items.find(i => i.id === key) || items.find(i => i.type === key); if (!it) return null;
    const h = it.h || 220, x = it.x != null ? it.x + (it.w && it.type !== 'image' ? it.w / 2 : 0) : 960;
    const y = it.y != null ? (WALL.has(it.type) ? it.y + h / 2 : it.y - h * 0.4) : 640;
    return [x, y];
  }
  const WALL = new Set(['window', 'frame', 'poster', 'clock', 'shelf', 'tv', 'blackboard', 'monitor']);

  function camera(shot, lt, dur, actors) {
    let c = shot.camera || {};
    const ci = cutIn(c, lt, dur); if (ci) { c = ci.c; lt = ci.lt; dur = ci.dur; }
    if (c.focus && c.focus.item) { const p = itemPoint(shot, c.focus.item); c = Object.assign({}, c, { focus: p || 'none' }); }
    if (c.focus && c.focus.prop != null) { const pr0 = (shot.props || [])[c.focus.prop] || (shot.props || []).find(q => q.id === c.focus.prop), pr = pr0 && pinSeated(shot, pr0, lt); const px = pr && (Array.isArray(pr.x) ? pr.x[1] : pr.x), py = pr && (Array.isArray(pr.y) ? pr.y[1] : pr.y); c = Object.assign({}, c, { focus: pr ? [px != null ? px : 960, py != null ? py : 700] : 'none' }); }
    // a planned camera (scripts/camplan.py): keys {t, cx, cy, zoom}, linear between keys (zoom in log space);
    // two keys at one time are a cut. No moves, no handheld; shakes from fx still apply.
    if (Array.isArray(c.track) && c.track.length) {
      const K = c.track; let i = 0; while (i + 1 < K.length && K[i + 1].t <= lt) i++;
      const a = K[i], b = K[Math.min(i + 1, K.length - 1)], q = b.t > a.t ? U.clamp((lt - a.t) / (b.t - a.t)) : 0;
      let cx = U.lerp(a.cx, b.cx, q), cy = U.lerp(a.cy, b.cy, q), zoom = Math.exp(U.lerp(Math.log(a.zoom), Math.log(b.zoom), q)), roll = 0;
      if (H > W) zoom *= (c.verticalZoom || 0.82);
      const tA = lt + (shot.start || 0); let shake = 0;
      (shot.fx || []).forEach(f => { if (f.type === 'shake') { const p = U.prog(lt, f.t || 0, f.dur || 0.5); if (p > 0 && p < 1) shake = Math.max(shake, (f.amount || 1) * (1 - p) * (1 - p)); } });
      if (shake) { const s3 = U.shake3(tA, 'strong', 11); cx += s3.x * 30 * shake; cy += s3.y * 24 * shake; roll += s3.roll * 1.6 * shake; }
      return { cx, cy, zoom, roll };
    }
    const vertical = H > W;
    const fr = FRAMES[c.frame || (actors.length ? 'ws' : 'ws')] || FRAMES.ws;
    let focus = null;
    const find = (id) => actors.find(a => a.id === id);
    if (c.focus) focus = typeof c.focus === 'string' ? find(c.focus) : null;
    if (!focus && actors.length && c.focus !== 'none') focus = actors[0];
    let cx = 960, cy = 540;
    if (Array.isArray(c.focus) && typeof c.focus[0] === 'number') { cx = c.focus[0]; cy = c.focus[1]; }
    else if (focus) {
      const A = focus.anchors;
      const pick = { head: A.head, eyes: [A.head[0], A.head[1] - 6], neck: [A.head[0], (A.head[1] * 0.6 + A.chest[1] * 0.4) + 30], chest: [A.chest[0], A.chest[1] - 30], body: [A.chest[0], (A.chest[1] + A.feet[1]) / 2 - 60], mid: [A.chest[0], 560] };
      let p = pick[fr.anchor] || pick.mid;
      if (fr.anchor === 'pair' && actors.length > 1) { const b = (typeof c.with === 'string' && find(c.with)) || actors[1]; p = [(A.chest[0] + b.anchors.chest[0]) / 2, (A.head[1] + b.anchors.head[1]) / 2 + 120]; }
      if (fr.anchor === 'ots' && actors.length > 1) { const b = (typeof c.with === 'string' && find(c.with)) || actors[1]; p = [U.lerp(A.head[0], b.anchors.head[0], 0.65), b.anchors.head[1] + 60]; }
      cx = U.lerp(960, p[0], fr.k); cy = U.lerp(540, p[1], fr.k);
    }
    let zoom = (c.zoom != null && !Array.isArray(c.zoom)) ? c.zoom : fr.zoom;
    if (vertical) zoom *= (c.verticalZoom || 0.82);
    let mvName = c.move || (TL.style && TL.style.defaultMove) || 'auto';
    if (mvName === 'auto') mvName = AUTO_MOVES[U.hash('mv' + (TL._si || 0) + (TL.chapter || '') + (c._k ? ':' + c._k : '')) % AUTO_MOVES.length];
    const mv = MOVES[mvName] || MOVES.push;
    // clean framing (owner, test-voices): nobody is cut in half at the frame edge. Every other main actor is either fully
    // in the frame or fully out of it; the camera slides the least it can, with
    // room for the camera move, and the focus actor's head stays in the middle 70%. Opt out per cut with clean: false.
    if (focus && !Array.isArray(c.focus) && c.frame !== 'ews' && c.clean !== false) {
      const hw = (W / 2) / ((H / 1080) * zoom * (mv.z ? Math.max(mv.z[0], mv.z[1]) : 1));
      const room = 30 + (mv.x ? Math.max(Math.abs(mv.x[0]), Math.abs(mv.x[1])) / Math.max(1, zoom * 0.8) : 0) + hw * 0.06;
      // steady body box (feet x +- 0.42 x height covers a pointing arm), so gestures never make the camera twitch
      const box = a => { const A = a.anchors, h = Math.abs(A.feet[1] - A.headTop[1]); return [A.feet[0] - h * 0.42, A.feet[0] + h * 0.42]; };
      const others = actors.filter(a => a !== focus && !(a.actor && a.actor.extra)).map(box);
      const fx = focus.anchors.head[0];
      const wide = (c.frame || 'ws') === 'ws';  // wide: the focus may still be walking in from off screen
      const ok = x => (wide || Math.abs(fx - x) <= hw * 0.7) && others.every(([l, r]) => x >= r + room + hw || x <= l - room - hw || (x >= r + room - hw && x <= l - room + hw));
      if (!ok(cx)) {
        const cands = [];
        others.forEach(([l, r]) => { cands.push(r + room + hw, l - room - hw, r + room - hw, l - room + hw); });
        const best = cands.filter(ok).sort((p, q) => Math.abs(p - cx) - Math.abs(q - cx))[0];
        if (best != null) cx = best;
      }
    }
    // glide = an ease-out burst (fast start, decaying over ~1.4 s), then a slow creep so the frame is never frozen
    const glide = mv.glide && c.dur == null && c.ease == null && (TL.style || {}).glide !== false;
    const gDur = glide ? Math.min(dur, mv.gdur || 1.4) : (c.dur || mv.dur || dur);
    const p = U.e(c.ease || (glide ? 'out' : (mv.ease || 'inOut')), U.prog(lt, c.start || 0, gDur));
    const intensity = c.intensity != null ? c.intensity : 1;
    if (mv.z) zoom *= 1 + (U.lerp(mv.z[0], mv.z[1], p) - 1) * intensity;
    const creep = c.creep != null ? c.creep : (mvName === 'static' ? 0 : ((TL.style || {}).creep != null ? TL.style.creep : 0.045));
    if (glide && creep) zoom *= 1 + creep * Math.max(0, lt - (c.start || 0) - gDur) * (mv.z && mv.z[1] < mv.z[0] ? -1 : 1);
    // burst: a fast punch-in (x1.5 in 0.3 s) at camera.burst seconds into the shot (true = on the cut)
    if (c.burst != null && c.burst !== false) { const bt = c.burst === true ? 0 : c.burst; zoom *= 1 + (c.burstAmount || 0.5) * U.e('out', U.prog(lt, bt, c.burstDur || 0.3)); }
    if (mv.x) cx += U.lerp(mv.x[0], mv.x[1], p) * intensity / Math.max(1, zoom * 0.8);
    if (mv.y) cy += U.lerp(mv.y[0], mv.y[1], p) * intensity / Math.max(1, zoom * 0.8);
    if (Array.isArray(c.zoom)) zoom = U.lerp(c.zoom[0], c.zoom[1], p);
    if (Array.isArray(c.x)) cx = U.lerp(c.x[0], c.x[1], p);
    if (Array.isArray(c.y)) cy = U.lerp(c.y[0], c.y[1], p);
    let roll = Array.isArray(c.roll) ? U.lerp(c.roll[0], c.roll[1], p) : (c.roll || 0);
    // handheld breathing (subtle, constant) + shakes
    const hh = c.handheld != null ? c.handheld : ((TL.style && TL.style.handheld) != null ? TL.style.handheld : 0.4);
    const tA = lt + (shot.start || 0);
    { const h3 = U.shake3(tA, 'mild', 1.6); cx += h3.x * 16 * hh; cy += h3.y * 10 * hh; roll += h3.roll * 0.55 * hh; }   // HyperFrames handheld profile
    let shake = c.shake || 0;
    (shot.fx || []).forEach(f => { if (f.type === 'shake') { const q = U.prog(lt, f.t || 0, f.dur || 0.5); if (q > 0 && q < 1) shake = Math.max(shake, (f.amount || 1) * (1 - q) * (1 - q)); } });
    if (shake) { const s3 = U.shake3(tA, 'strong', 11); cx += s3.x * 30 * shake; cy += s3.y * 24 * shake; roll += s3.roll * 1.6 * shake; }
    return { cx, cy, zoom, roll };
  }

  function camTransform(cam, z) {
    const base = H / 1080;
    const Zz = Math.max(0.2, 1 + (cam.zoom - 1) * z);
    const ccx = 960 + (cam.cx - 960) * z, ccy = 540 + (cam.cy - 540) * z;
    return `translate(${f1(W / 2)} ${f1(H / 2)}) rotate(${f1(cam.roll)}) scale(${f1(base * Zz * 10000) / 10000}) translate(${f1(-ccx)} ${f1(-ccy)})`;
  }
  function toScreen(cam, p, z = 1) {
    const base = H / 1080; const Zz = 1 + (cam.zoom - 1) * z;
    const ccx = 960 + (cam.cx - 960) * z, ccy = 540 + (cam.cy - 540) * z;
    let x = (p[0] - ccx) * base * Zz, y = (p[1] - ccy) * base * Zz;
    const r = cam.roll * Math.PI / 180; const xr = x * Math.cos(r) - y * Math.sin(r), yr = x * Math.sin(r) + y * Math.cos(r);
    return [(xr + W / 2) * KR, (yr + H / 2) * KR];
  }

  function findShot(t) {
    const shots = TL.shots; let lo = 0, hi = shots.length - 1, ans = 0;
    while (lo <= hi) { const m = (lo + hi) >> 1; if (shots[m].start <= t) { ans = m; lo = m + 1; } else hi = m - 1; }
    return ans;
  }

  window.loadTimeline = function (tl) {
    TL = tl; W = tl.width || 1920; H = tl.height || 1080;
    window.__P3 = !!tl.p3;   // pipeline 3 chapter (stills: talking mouths caught open, lib/character.js visemeAt)
    stage.style.width = W + 'px'; stage.style.height = H + 'px';
    worldEl.setAttribute('width', W); worldEl.setAttribute('height', H); worldEl.setAttribute('viewBox', `0 0 ${W} ${H}`);
    KR = (H > W ? 1920 : 1080) / H; RW = Math.round(W * KR); RH = Math.round(H * KR);
    overEl.setAttribute('width', W); overEl.setAttribute('height', H); overEl.setAttribute('viewBox', `0 0 ${RW} ${RH}`);
    TL.shots.sort((a, b) => a.start - b.start);
    const st = TL.style || {};
    worldEl.style.filter = st.cssFilter != null ? st.cssFilter : 'contrast(1.04) saturate(1.06) sepia(0.06)';
    // pictures: defined once in a hidden <svg>, drawn with <use> every frame (decoded once, not per frame)
    const imgs = TL.images || {}; const keys = Object.keys(imgs);
    if (!keys.length) return true;
    const NS = 'http://www.w3.org/2000/svg';
    const defs = document.createElementNS(NS, 'defs'); assetsEl.innerHTML = ''; assetsEl.appendChild(defs);
    const waits = keys.map((k, i) => {
      const im = imgs[k]; const id = 'img' + i; Sets.IMAGES[k] = { id, w: im.w, h: im.h };
      const el = document.createElementNS(NS, 'image');
      const loaded = new Promise(res => { el.addEventListener('load', res, { once: true }); el.addEventListener('error', () => { console.error('image failed to load: ' + im.url); res(); }, { once: true }); });
      el.setAttribute('id', id); el.setAttribute('width', im.w); el.setAttribute('height', im.h); el.setAttribute('preserveAspectRatio', 'none'); el.setAttribute('decoding', 'sync');
      el.setAttribute('href', im.url); defs.appendChild(el);
      const pre = new Image(); pre.src = im.url; // also warm the decoded-image cache
      return Promise.all([loaded, pre.decode().catch(() => { })]);
    });
    return Promise.all(waits).then(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))).then(() => true);
  };

  // keep the camera inside a picture plate so its edge never shows
  function clampToPlate(cam, B) {
    const hw = (W / H) * 540 * 1.02, hh = 540 * 1.02; const z = B.z;
    let Zz = 1 + (cam.zoom - 1) * z;
    const need = Math.max((2 * hw) / (B.x1 - B.x0), (2 * hh) / (B.y1 - B.y0));
    if (Zz < need) { Zz = need; cam.zoom = 1 + (Zz - 1) / Math.max(z, 0.05); }
    let ccx = 960 + (cam.cx - 960) * z, ccy = 540 + (cam.cy - 540) * z;
    ccx = U.clamp(ccx, B.x0 + hw / Zz, B.x1 - hw / Zz); ccy = U.clamp(ccy, B.y0 + hh / Zz, B.y1 - hh / Zz);
    cam.cx = 960 + (ccx - 960) / Math.max(z, 0.05); cam.cy = 540 + (ccy - 540) / Math.max(z, 0.05);
    return cam;
  }

  // draw one shot's world (set, actors, light, depth, grade) at absolute time t -> svg string + what overlays need
  function drawWorld(si, t) {
    const shot = TL.shots[si];
    const dur = (shot.end != null ? shot.end : (TL.shots[si + 1] ? TL.shots[si + 1].start : shot.start + 3)) - shot.start;
    const lt = t - shot.start;
    TL._si = si;
    const set = Sets.buildSet(shot.set || 'void', t, 's' + si);
    TL._rim = shot.rim || set.rim; TL._lightSide = shot.lightSide || 1; TL._stage = set.stage;
    const actors = buildActors(shot, lt, t);
    const cam = camera(shot, lt, dur, actors);
    if (set.bounds && (shot.camera || {}).clamp !== false) clampToPlate(cam, set.bounds);
    // 3D scene camera (kit3d/director.js): what belongs to a person is drawn where that camera sees them
    if (D3() && D3().place) D3().place(actors, t, si, (sx, sy) => { cam.roll = 0; return [cam.cx + (sx - W / 2) / (H / 1080 * cam.zoom), cam.cy + (sy - H / 2) / (H / 1080 * cam.zoom)]; });
    // collect drawables
    const items = [];
    set.layers.forEach(L => items.push({ z: L.z, bz: L.bz, y: L.y != null ? L.y : -1e9, svg: L.svg, kind: 'set' }));
    actors.forEach(a => items.push({ z: a.z, y: a.y, svg: a.svg, kind: 'actor', id: a.id }));
    // rope (2026-12-08 c04 tug of war, design pending owner yes): a rope between two people's front hands, sagging a little;
    // at its t (the "at" word) it snaps in the middle: each half whips back and hangs from its holder's hand, frayed at the end
    (shot.props || []).filter(p => p.type === 'rope').forEach(p => {
      const A = actors.find(x => x.id === p.from), B = actors.find(x => x.id === p.to); if (!A || !B) return;
      const a = A.anchors.handF, b = B.anchors.handF, snapped = lt >= (p.t != null ? p.t : 1e9), k = snapped ? U.e('out', U.prog(lt, p.t, 0.35)) : 0;
      const col = p.color || '#c9a46a', ink = '#1d1a24', w = p.width || 11;
      const seg = (x0, y0, x1, y1, sag) => { const mx = (x0 + x1) / 2, my = (y0 + y1) / 2 + sag;
        return `<path d="M${f1(x0)} ${f1(y0)} Q${f1(mx)} ${f1(my)} ${f1(x1)} ${f1(y1)}" fill="none" stroke="${ink}" stroke-width="${w + 6}" stroke-linecap="round"/>` +
          `<path d="M${f1(x0)} ${f1(y0)} Q${f1(mx)} ${f1(my)} ${f1(x1)} ${f1(y1)}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>` +
          `<path d="M${f1(x0)} ${f1(y0)} Q${f1(mx)} ${f1(my)} ${f1(x1)} ${f1(y1)}" fill="none" stroke="${U.shade(col, -0.3)}" stroke-width="2.5" stroke-dasharray="7 9"/>`; };
      const fray = (x, y, dir) => [-0.5, 0, 0.5].map(q => `<path d="M${f1(x)} ${f1(y)} l${f1(dir * 14)} ${f1(q * 16)}" stroke="${col}" stroke-width="4" stroke-linecap="round"/>`).join('');
      let svg = '';
      if (!snapped) svg = seg(a[0], a[1], b[0], b[1], 18 + Math.sin(lt * 7) * 3);
      else { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, L = Math.abs(b[0] - a[0]) / 2;
        [[a, Math.sign(mx - a[0]) || 1], [b, Math.sign(mx - b[0]) || -1]].forEach(([h, d]) => {
          const ex = U.lerp(h[0] + d * L, h[0] + d * Math.min(L * 0.25, 60), k), ey = U.lerp(my, h[1] + Math.min(L * 0.45, 110), k);
          svg += seg(h[0], h[1], ex, ey, 10 * (1 - k)) + fray(ex, ey, d); }); }
      items.push({ z: Math.min(A.z, B.z), y: Math.max(A.y, B.y) + 2, svg, kind: D3() ? 'fx' : 'prop' });
    });
    // dent (2026-12-08 c05 "they fold like a drink can", design pending owner yes): crumpled metal on the furniture behind
    // someone thrown into it (p.on): dark folds and creases, pressed in over 0.15 s at its t, drawn just behind them
    (shot.props || []).filter(p => p.type === 'dent').forEach(p => {
      const A = actors.find(x => x.id === p.on); if (!A || lt < (p.t || 0)) return;
      const k = U.e('out', U.prog(lt, p.t || 0, 0.15)), c = A.anchors.chest, h = Math.max(Math.abs(A.anchors.feet[1] - A.anchors.headTop[1]), 300 * (A.actor.scale || 1));
      // placed from the floor under them: dx / dy in standing body heights (a thrown kid lies at the foot of the lockers)
      const cx = c[0] + (p.dx || 0) * h, cy = A.anchors.feet[1] - (p.dy != null ? p.dy : 0.55) * h, R = h * 0.42 * (p.size || 1) * (0.6 + 0.4 * k);
      const rr = U.rng('dent' + (p.seed || 1)); let pts = ''; for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, r = R * (0.65 + rr() * 0.4); pts += (i ? 'L' : 'M') + f1(cx + Math.cos(a) * r) + ' ' + f1(cy + Math.sin(a) * r * 1.25); }
      let svg = `<path d="${pts}Z" fill="#000" opacity="0.28"/><path d="${pts}Z" fill="none" stroke="#000" stroke-width="3" opacity="0.45"/>`;
      for (let i = 0; i < 9; i++) { const a = rr() * Math.PI * 2, r0 = R * 0.1, r1 = R * (0.6 + rr() * 0.35);
        svg += `<path d="M${f1(cx + Math.cos(a) * r0)} ${f1(cy + Math.sin(a) * r0)} L${f1(cx + Math.cos(a) * r1)} ${f1(cy + Math.sin(a) * r1 * 1.25)}" stroke="${i % 3 ? '#000' : '#fff'}" stroke-width="${i % 3 ? 3.5 : 2.5}" opacity="${i % 3 ? 0.5 : 0.35}" stroke-linecap="round"/>`; }
      items.push({ z: A.z, y: A.y - 1, svg, kind: D3() ? 'fx' : 'prop' });
    });
    (shot.props || []).filter(p => p.type !== 'rope' && p.type !== 'dent').map(p => pinSeated(shot, p, lt)).forEach(p => { if (D3()) { D3().prop(p, lt, si); return; } const svg = Props.world(p, lt); if (svg) items.push({ z: p.z != null ? p.z : 1, y: p.ySort != null ? p.ySort : (Array.isArray(p.y) ? p.y[1] : p.y) + 1, svg, kind: 'prop' }); });
    // fx in world space
    (shot.fx || []).forEach(f => {
      if (f.type === 'shake' || f.type === 'freeze' || f.type === 'flash' || f.type === 'glitch' || f.type === 'tint') return;
      if (D3() && D3().fx3 && D3().fx3(f.type)) return;      // the real 3D effect is drawn in the scene: the flat drawing hung beside it as a pale oval (2026-12-16)
      const o = Object.assign({}, f);
      // a person effect (stars, sweat, zzz...) with no person and no place goes on the person the camera is on
      // (2026-12-11: c09 dizzy had neither, drew at NaN and was never seen)
      if (!o.on && o.x == null && ['zzz', 'sweat', 'anger', 'dizzy', 'hearts', 'aura', 'handGlow'].includes(o.type)) o.on = ((shot.camera || {}).on || [])[0];
      if (o.on) { const a = actors.find(x => x.id === o.on); if (a) { const at = o.type === 'dizzy' && !['head', 'headTop', 'chest', 'feet', 'hand'].includes(o.at) ? 'headTop' : (o.at || 'head'); const p = at === 'headTop' ? a.anchors.headTop : at === 'chest' ? a.anchors.chest : at === 'feet' ? a.anchors.feet : at === 'hand' ? a.anchors.handF : a.anchors.head; o.x = p[0] + (o.dx || 0); o.y = p[1] + (o.dy || (at === 'head' ? -150 : 0)); if (o.type === 'aura') { o.x = a.anchors.chest[0]; o.y = a.anchors.chest[1] - 20; } if (o.type === 'handGlow') { o.dim = a.anchors.armsBack ? 0.25 : 1;   /* hands hidden behind the back: only a faint glow leaks past */ o.x = a.anchors.handF[0]; o.y = a.anchors.handF[1]; o.x2 = a.anchors.handB[0]; o.y2 = a.anchors.handB[1]; o.s = a.anchors.scale || 1; } if (o.type === 'ripple' && !f.y) { o.y = a.anchors.feet[1]; } } }
      const svg = Props.fx(o, lt, {}); if (svg) items.push({ z: o.z != null ? o.z : 1, y: o.front ? 1e9 : 1e8, svg, kind: 'fx' });
    });
    // bubbles (world space, always on top of their layer)
    (shot.bubbles || []).forEach(b => { const a = actors.find(x => x.id === b.on); if (!a) return; const az = a.z != null ? a.z : 1, Zb = Math.max(0.2, 1 + (cam.zoom - 1) * az), vcx = 960 + (cam.cx - 960) * az, vcy = 540 + (cam.cy - 540) * az;
      const svg = Overlays.bubble(b, lt - (b.t || 0), a.anchors, { cast: TL.cast || {}, rim: TL._rim, view: { x0: vcx - 960 / Zb, x1: vcx + 960 / Zb, y0: vcy - 540 / Zb, y1: vcy + 540 / Zb } }); if (svg) items.push({ z: a.z, order: 50, y: 2e9, svg, kind: 'bubble' }); });
    // ---- light & depth (see lib/light.js) ----
    const ST = TL.style || {}; const camC = shot.camera || {};
    const toS = (x, y, z) => { const q = toScreen(cam, [x, y], z); return [q[0] / KR, q[1] / KR]; };
    const scaleAt = (z) => (H / 1080) * (1 + (cam.zoom - 1) * z);
    const veilAmt = shot.veil != null ? shot.veil : (set.veil != null ? set.veil : (ST.veil != null ? ST.veil : Light.VEIL[set.time] || 0.3));
    const sl = set.lights.map(([x, y, r, z]) => { const q = toS(x, y, z); return [q[0], q[1], r * scaleAt(z)]; });
    if (veilAmt > 0 && sl.length) items.push({ z: 0.99, y: -1e9, kind: 'screen', svg: Light.veil('v' + si, sl, veilAmt) });
    const wantDust = shot.dust != null ? shot.dust : (set.dust != null ? set.dust : (ST.dust != null ? ST.dust : !['day', 'noon'].includes(set.time)));
    if (wantDust && sl.length) items.push({ z: 1.02, y: -1e9, kind: 'screen', svg: Light.dust(sl, t, ST.dustAmount) });
    if (!set.room && !['space', 'night'].includes(set.time) && (shot.haze != null ? shot.haze : ST.haze) !== false) {
      const hz = (Sets.SKY[set.time] || Sets.SKY.day)[2];
      items.push({ z: 0.449, y: 1e9, kind: 'screen', svg: `<rect x="0" y="0" width="${W}" height="${H}" fill="${hz}" opacity="${shot.hazeAmount || 0.2}"/>` });
    }
    items.sort((a, b) => (a.order != null ? a.order : a.z) - (b.order != null ? b.order : b.z) || a.y - b.y);

    const fgBlur = (TL.style && TL.style.dof) !== false;
    let world = DEFS + `<rect x="0" y="0" width="${W}" height="${H}" fill="#000"/>`;
    // transition: whip offset
    let wrapOpen = '', wrapClose = '';
    const tr = shot.transition || 'cut';
    const tp = U.prog(lt, 0, shot.transitionDur || (tr === 'whip' ? 0.28 : 0.4));
    if (tr === 'whip' && tp < 1) { const dir = shot.whipDir === 'right' ? -1 : 1; wrapOpen = `<g transform="translate(${f1(dir * (1 - U.e('out', tp)) * W * 0.7)} 0)" filter="url(#whip)">`; wrapClose = '</g>'; }
    if (tr === 'zoom' && tp < 1) { const s = 1 + (1 - U.e('out', tp)) * 0.5; wrapOpen = `<g transform="translate(${W / 2} ${H / 2}) scale(${f1(s)}) translate(${-W / 2} ${-H / 2})">`; wrapClose = '</g>'; }
    world += wrapOpen;
    // depth of field: far layers blur more on closer shots; camera.dof multiplies (animate [a,b] for a rack focus)
    const dofMul = Array.isArray(camC.dof) ? U.lerp(camC.dof[0], camC.dof[1], U.e('inOut', U.prog(lt, camC.dofStart || 0, camC.dofDur || 0.6))) : (camC.dof != null ? camC.dof : 1);
    let dofDefs = ''; const dofIds = {};
    // blur is applied in SCREEN space, clipped to the frame, once per run of layers that share a strength (fast)
    const blurId = (sg) => { if (!dofIds[sg]) { dofIds[sg] = 'dof' + String(sg).replace('.', '_'); dofDefs += `<filter id="${dofIds[sg]}" filterUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><feGaussianBlur stdDeviation="${sg}"/></filter>`; } return dofIds[sg]; };
    // MIKO LOOK (owner 2026-12-11, locked: "liked the miko like test"; style.look = 'miko', set for every new episode):
    // close-up background blur. In a 3D room, when the camera is close on a person (their head >= 140 px tall in a 1080
    // frame, full blur at 180), the room picture, the cut-outs and anyone standing BEHIND that person blur; the person and
    // everything in front of them stay sharp. Wide shots never blur (owner: "it will not blur at random places right").
    const MIKO = ST.look === 'miko';
    let cuK = 0, cuY = 1e9;
    if (MIKO && set.stage && ST.closeBlur !== false && actors.length) {
      const headD = (a) => { const A = a.anchors; if (!A || !A.head || !A.headTop) return 0; const d = A.headR || Math.hypot(A.head[0] - A.headTop[0], A.head[1] - A.headTop[1]);      /* headR: 3D, the same from every side */
        return 2 * Math.max(0.6 * d, d - 14 * (A.scale || 1)) * (1 + (cam.zoom - 1) * (a.z != null ? a.z : 1)); };
      // only when the camera is on a PERSON (camera.on): a shot aimed at a thing (the bell over the door) never blurs
      const on = (camC.on || [])[0], foc = on != null ? actors.find(a => a.id === on) : null;
      // owner 2026-12-11 ("you said there will be no random blur so why here"): named characters are NEVER blurred, only the
      // room and background extras; and nothing standing in front of a sharp person blurs (a blurred counter over a sharp
      // Dad made him look see-through). So the blur line is the FARTHEST named person in the shot.
      const named = actors.filter(a => (!(a.actor && a.actor.extra) || (a.actor && ((a.actor.talk || []).length || (a.actor.reported || []).length))) && (a.actor ? a.actor.opacity == null || a.actor.opacity > 0.3 : true));
      // someone holding on to the room (hanging from the bar, leaning on the counter, straining at a wall): the room is the
      // thing they touch, so it stays sharp (owner 2026-12-13: "the pull-up bar he is touching and pulling up, why is it blurred")
      const HOLDS_ROOM = new Set(['hang', 'climb', 'lean', 'push', 'strain', 'catch', 'reach', 'lookUpHigh']);
      const touchesRoom = named.some(a => a.actor && HOLDS_ROOM.has(poseOf(a.actor, lt)));
      // owner 2026-12-13 (library wide shot, heads ~100 px: "blur all over, wrong"): only a real close shot blurs - from a 140 px head, full at 180
      if (foc && !touchesRoom) { cuK = U.clamp((headD(foc) - (ST.closeBlurFrom || 140)) / 40, 0, 1); cuY = Math.min(foc.y, ...named.map(a => a.y)); }
    }
    // sharp: every named character, the people the camera is on, and anyone who talks or is talked about in this shot
    // (an extra with a line, a customer the narration says speaks)
    const speaks = (a) => { const A = a.actor || {}; return (Array.isArray(A.talk) && A.talk.length > 0) || (Array.isArray(A.reported) && A.reported.length > 0); };
    // ...and anyone the line mentions ("Mike walks past the kids": kid1..kid4 stay sharp; show what is said)
    const lineTx = ' ' + String(shot.at || '').toLowerCase().replace(/[^a-z]+/g, ' ') + ' ';
    const named_in_line = (a) => { const w = String((a.actor && a.actor.who) || a.id || '').toLowerCase().replace(/[^a-z]+/g, ''); return w.length > 2 && w !== 'extra' && (lineTx.includes(' ' + w + ' ') || lineTx.includes(' ' + w + 's ') || lineTx.includes(' ' + w + 'es ')); };
    // a line about the group itself ("The queue at the canteen", "the whole class laughs"): nobody blurs
    const groupLine = /\b(queue|crowd|people|everyone|everybody|class|students|kids|children|audience|line of|they all)\b/.test(lineTx);
    const cuSharp = new Set(actors.filter(a => groupLine || !(a.actor && a.actor.extra) || speaks(a) || named_in_line(a)).map(a => a.id).concat(camC.on || []));
    window.__cuBlurred = cuK > 0 ? actors.filter(a => !cuSharp.has(a.id) && a.y < cuY - 4).map(a => a.id) : [];
    const sigmaOf = (it) => {
      if (cuK > 0 && it.kind !== 'screen' && it.y < cuY - 4 && !(it.kind === 'actor' && cuSharp.has(it.id))) return Math.round(8 * cuK * (H / 1080));
      if (it.kind !== 'set' || !fgBlur) return 0;
      if (it.z > 1.05) return Math.round(7 * (H / 1080));
      const sg = Math.round(Light.dofSigma(cam.zoom, it.bz != null ? it.bz : it.z, dofMul) * (H / 1080)); return sg >= 1 ? sg : 0;
    };
    if (D3()) { const sv = k => items.filter(i => i.kind === k).map(i => `<g transform="${camTransform(cam, i.z)}">${i.svg}</g>`).join('');
      return { world: '', css: '', shot, si, lt, dur, cam, actors, tr: shot.transition || 'cut', tp: U.prog(lt, 0, shot.transitionDur || 0.4), d3: { time: set.time, stage: set.stage, cuK, cuY, blurred: window.__cuBlurred, defs: DEFS, over: sv('fx') + sv('bubble') } }; }
    let body = '', run = -1;
    items.forEach(it => {
      if (it.kind === 'screen') { if (run > 0) body += '</g>'; run = -1; body += it.svg; return; }
      const sg = sigmaOf(it);
      if (sg !== run) { if (run > 0) body += '</g>'; if (sg > 0) body += `<g filter="url(#${blurId(sg)})">`; run = sg; }
      body += `<g transform="${camTransform(cam, it.z)}">${it.svg}</g>`;
    });
    if (run > 0) body += '</g>';
    // MIKO LOOK glow: the bright parts bleed a soft light into their surroundings (screen blend of a blurred bright pass)
    if (MIKO && ST.glow !== false) {
      const gs = f1(18 * (H / 1080));
      dofDefs += `<filter id="mikoGlow" filterUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}" color-interpolation-filters="sRGB">` +
        `<feComponentTransfer in="SourceGraphic" result="hi"><feFuncR type="linear" slope="2.2" intercept="-1.25"/><feFuncG type="linear" slope="2.2" intercept="-1.25"/><feFuncB type="linear" slope="2.2" intercept="-1.25"/></feComponentTransfer>` +
        `<feGaussianBlur in="hi" stdDeviation="${gs}" result="bl"/><feComponentTransfer in="bl" result="bl2"><feFuncR type="linear" slope="0.45"/><feFuncG type="linear" slope="0.45"/><feFuncB type="linear" slope="0.45"/></feComponentTransfer>` +
        `<feBlend in="SourceGraphic" in2="bl2" mode="screen"/></filter>`;
      body = `<g filter="url(#mikoGlow)">${body}</g>`;
    }
    world += body;
    // dark blurred foreground at a frame edge (shot.foreground: kind | 'none'; default: about 1 shot in 3)
    let fgKind = shot.foreground !== undefined ? shot.foreground : (ST.autoForeground === false ? null : Light.autoForeground(si, camC.frame || 'ws', !!set.room));
    if (fgKind && fgKind !== 'none') world += `<g filter="url(#${blurId(Math.round(9 * H / 1080))})">` + Light.foreground(typeof fgKind === 'string' ? fgKind : fgKind.kind, W, H, (fgKind.side || (U.hash('fs' + si) % 2 ? 1 : -1)), cam, fgKind.color) + '</g>';
    world += wrapClose;
    if (dofDefs) world += `<defs>${dofDefs}</defs>`;
    // grade + practical light tint
    const grade = shot.grade !== undefined ? shot.grade : set.grade;
    if (grade) world += `<rect x="0" y="0" width="${W}" height="${H}" fill="${grade[0]}" opacity="${grade[1]}" style="mix-blend-mode:multiply"/>`;
    (shot.fx || []).forEach(f => {
      if (f.type === 'freeze' && lt >= (f.t || 0) && (f.until == null || lt <= f.until)) world += `<rect x="0" y="0" width="${W}" height="${H}" fill="${f.color || '#5fd3ff'}" opacity="0.22" style="mix-blend-mode:color"/>`;
      if (f.type === 'tint' && lt >= (f.t || 0) && (f.until == null || lt <= f.until)) world += `<rect x="0" y="0" width="${W}" height="${H}" fill="${f.color || '#ff3a3a'}" opacity="${f.amount || 0.25}" style="mix-blend-mode:${f.blend || 'multiply'}"/>`;
    });
    // MIKO LOOK grade (owner 2026-12-11, locked): violet in the shadows, a soft glow on bright parts, darker frame edges.
    // Stronger at night; a shot can set "mood": 0..2 (1 = normal; sad or tense lines can go up to 1.5).
    if (MIKO && ST.grade !== false) {
      const mood = (shot.mood != null ? shot.mood : 1) * (['night', 'dusk'].includes(set.time) ? 1.35 : 1);
      world += `<rect x="0" y="0" width="${W}" height="${H}" fill="#5e4a9e" opacity="${f1(0.30 * mood * 100) / 100}" style="mix-blend-mode:soft-light"/>`;
      // cooler like Miko (owner 2026-12-12: "miko colours are cooler, not only characters, surroundings too"): the whole
      // picture leans lilac-violet, orange sun turns cream-pink; rooms and characters together, no room rebuild
      if (ST.cool !== false) world += `<rect x="0" y="0" width="${W}" height="${H}" fill="#8f86c9" opacity="${f1((ST.cool != null ? ST.cool : 0.16) * 100) / 100}" style="mix-blend-mode:color"/>` +
        `<rect x="0" y="0" width="${W}" height="${H}" fill="#e9e4fb" opacity="0.10" style="mix-blend-mode:multiply"/>`;
    }
    const vig = (TL.style && TL.style.vignette) != null ? TL.style.vignette : 0.4;
    if (vig) world += `<rect x="0" y="0" width="${W}" height="${H}" fill="url(#vig)" opacity="${MIKO ? Math.min(0.9, vig + 0.2) : vig}"/>`;
    let css = (TL.style && TL.style.cssFilter != null) ? TL.style.cssFilter : (MIKO ? 'contrast(1.04) saturate(1.04)' : 'contrast(1.04) saturate(1.06) sepia(0.06)');   // Miko look: no warm sepia
    (shot.fx || []).forEach(f => { if (f.type === 'freeze' && lt >= (f.t || 0) && (f.until == null || lt <= f.until)) css += ' grayscale(0.75)'; });
    return { world, css, shot, si, lt, dur, cam, actors, tr, tp };
  }

  window.renderFrame = function (frame) {
    const fps = TL.fps || 30;
    const t = (TL.t0 || 0) + frame / fps;
    const si = D3() && D3().shot != null ? D3().shot : findShot(t);
    // scene transitions that show both shots (the outgoing shot keeps playing underneath; see lib/transitions.js)
    const s0 = TL.shots[si], tr0 = s0.transition || 'cut';
    const TD = !D3() && window.Transitions && si > 0 && Transitions.KINDS[tr0] ? Transitions.KINDS[tr0] : null;
    const tDur = TD ? (s0.transitionDur || TD.dur) : 0;
    const P = TD && t - s0.start < tDur ? drawWorld(si - 1, t) : null; // outgoing first: per-shot globals end on the current shot
    const D = drawWorld(si, t);
    const { shot, lt, dur, cam, actors, tr, tp } = D;
    const worldHtml = P ? Transitions.compose(tr, P.world, D.world, lt / tDur, W, H, shot) : D.world;

    // ---------- screen overlays ----------
    const anchorsScreen = {};
    actors.forEach(a => { const A = a.anchors; anchorsScreen[a.id] = { head: toScreen(cam, A.head, a.z), headTop: toScreen(cam, A.headTop, a.z), chest: toScreen(cam, A.chest, a.z) }; });
    let ov = '';
    (shot.overlays || []).forEach(o0 => {
      let o = o0;
      if (H > W && (o0.x != null || o0.y != null)) { o = Object.assign({}, o0); if (o.x != null) o.x = o.x / 1920 * RW; if (o.y != null) o.y = o.y / 1080 * RH * 0.8 + RH * 0.08; if (o.type === 'list') o.x = Math.min(o.x, 60); }
      ov += Overlays.overlay(o, lt - (o.t || 0), RW, RH, { anchorsScreen });
    });
    const capMode = shot.captions != null ? shot.captions : (TL.captions || 'off');
    if (capMode === 'auto' && TL.words) ov += Overlays.captions(t, TL.words, RW, RH, TL.captionStyle || {});
    if (TL.watermark) ov += `<text x="${RW - 40}" y="${RH - 34}" text-anchor="end" font-family="var(--ub-display)" font-size="${H > W ? 34 : 28}" fill="#fff" opacity="0.55">${U.esc(TL.watermark)}</text>`;
    // transitions on top
    let fadeOp = 0, fadeCol = '#000';
    if (tr === 'fade' && tp < 1) fadeOp = 1 - U.e('inOut', tp);
    if (tr === 'flash' && tp < 1) { fadeOp = 1 - U.e('out', tp); fadeCol = '#fff'; }
    if (tr === 'iris' && tp < 1) { const r = U.e('inOut', tp) * Math.hypot(RW, RH) * 0.6; ov += `<path d="M0 0 H${RW} V${RH} H0 Z M${RW / 2 - r} ${RH / 2} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0 Z" fill="#000" fill-rule="evenodd"/>`; }
    if (shot.out === 'fade') { const q = U.prog(lt, dur - (shot.outDur || 0.45), shot.outDur || 0.45); fadeOp = Math.max(fadeOp, U.e('inOut', q)); }
    if (shot.out === 'iris') { const q = U.prog(lt, dur - 0.5, 0.5); if (q > 0) { const r = (1 - U.e('inOut', q)) * Math.hypot(RW, RH) * 0.6; ov += `<path d="M0 0 H${RW} V${RH} H0 Z M${RW / 2 - r} ${RH / 2} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0 Z" fill="#000" fill-rule="evenodd"/>`; } }
    (shot.fx || []).forEach(f => { if (f.type === 'flash') { const q = U.prog(lt, f.t || 0, f.dur || 0.3); if (q > 0 && q < 1) { fadeOp = Math.max(fadeOp, (1 - q) * (f.amount != null ? f.amount : 1)); fadeCol = f.color || '#fff'; } } });
    if (D3()) return { D, t, si, ov, fadeCol, fadeOp };
    // HyperFrames static dedup (frameCapture.ts armStaticDedup, Apache-2.0): a frame that draws exactly what the last
    // one drew (title cards, black, a held still) skips the DOM write; render.mjs then reuses the last screenshot.
    const sig = worldHtml.length + ':' + ov.length + ':' + U.hash(worldHtml + '|' + D.css + '|' + ov + '|' + fadeCol + fadeOp);
    const same = sig === window.__lastSig;
    if (!same) {
      worldEl.innerHTML = worldHtml; worldEl.style.filter = D.css;
      overEl.innerHTML = ov;
      fadeEl.style.background = fadeCol; fadeEl.style.opacity = fadeOp;
      window.__lastSig = sig;
    }
    return { shot: si, t: Math.round(t * 1000) / 1000, same };
  };

  // numbers for tools/stagecheck.mjs (no drawing): every actor's feet, scale, pose, stage region and screen box at a frame
  window.probeFrame = function (frame) {
    const fps = TL.fps || 30, t = (TL.t0 || 0) + frame / fps, si = findShot(t);
    const D = drawWorld(si, t), sh = TL.shots[si];
    // body = head + feet only: an arm reaching onto someone's shoulder is not the body being hidden (stagecheck overlap)
    const box = (a, body) => { const A = a.anchors, pts = (body ? [A.headTop, A.feet, A.head] : [A.headTop, A.feet, A.handF, A.handB, A.head]).filter(Boolean).map(p => toScreen(D.cam, p, a.z));
      const xs = pts.map(p => p[0] / KR), ys = pts.map(p => p[1] / KR), pad = 55 * (A.scale || 1) * (1 + (D.cam.zoom - 1) * a.z);
      return [Math.min(...xs) - pad, Math.min(...ys), Math.max(...xs) + pad, Math.max(...ys)]; };
    const poseAt = (a) => { const P = a.poses; if (!P || !P.length) return a.pose || 'idle'; let p = P[0].pose; P.forEach(k => { if ((k.t || 0) <= D.lt) p = k.pose; }); return typeof p === 'string' ? p : 'custom'; };
    // screen head disc [x, y, r] (the head-top anchor sits ~14 px x scale above the skull), chest and feet (stagecheck
    // hidden / fgblock / headroom; data only)
    const sc = (a, p) => { const q = toScreen(D.cam, p, a.z); return [q[0] / KR, q[1] / KR]; };
    const headDisc = (a) => { const A = a.anchors, hc = sc(a, A.head), d = Math.hypot(A.head[0] - A.headTop[0], A.head[1] - A.headTop[1]), r = Math.max(0.6 * d, d - 14 * (A.scale || 1));
      const e = sc(a, [A.head[0], A.head[1] - r]); return [hc[0], hc[1], Math.hypot(e[0] - hc[0], e[1] - hc[1])]; };
    // on-screen words (titles, stamps, counters...) as screen boxes, 1920x1080 (stagecheck 'textface', owner 2026-12-08:
    // "TWO YEARS AGO" sat on Mike's face). Name labels point at a head on purpose and are left out.
    const texts = [];
    { const visO = o => { const ol = D.lt - (o.t || 0); return ol >= 0 && (o.until != null ? ol <= o.until : !(o.dur && ol > o.dur)); };
      const list = (sh.overlays || []).filter(o => o.type !== 'label' && visO(o));
      if (list.length) {
        let m = document.getElementById('__ovmeasure');
        if (!m) { m = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); m.id = '__ovmeasure'; m.setAttribute('width', RW); m.setAttribute('height', RH);
          m.style.cssText = 'position:absolute;left:0;top:0;visibility:hidden;pointer-events:none'; document.body.appendChild(m); }
        const mr = m.getBoundingClientRect();
        for (const o of list) { m.innerHTML = Overlays.overlay(o, D.lt - (o.t || 0), RW, RH, { anchorsScreen: {} });
          const opac = (el) => { let v = 1; for (let e = el; e && e !== m; e = e.parentNode) { const a = e.getAttribute && e.getAttribute('opacity'); if (a != null) v *= Number(a); } return v; };
          for (const el of m.querySelectorAll('text')) { const r = el.getBoundingClientRect(); if (r.width > 4 && r.height > 4 && (el.textContent || '').trim() && opac(el) >= 0.3)
            texts.push({ type: o.type, age: D.lt - (o.t || 0), dur: o.dur || null, text: (el.textContent || '').trim().slice(0, 30), box: [(r.left - mr.left) / KR, (r.top - mr.top) / KR, (r.right - mr.left) / KR, (r.bottom - mr.top) / KR] }); } }
        m.innerHTML = ''; } }
    return { t: Math.round(t * 1000) / 1000, si, lt: Math.round(D.lt * 1000) / 1000, texts, cam: { cx: D.cam.cx, cy: D.cam.cy, zoom: D.cam.zoom, roll: D.cam.roll || 0 },
      stage: TL._stage || null,
      actors: D.actors.map(a => ({ id: a.id, who: a.actor.who, x: a.actor._x, y: a.actor._y, scale: a.anchors.scale, pose: poseAt(a.actor), facing: a.anchors.facing,
        op: a.actor.opacity == null ? 1 : a.actor.opacity, extra: !!a.actor.extra, seatOn: a.actor.seatOn || null, gap: a.actor._gap || null, hasContact: contactsOf(a.actor).length > 0, contactTo: contactsOf(a.actor).map(c => c.to), snapping: !!(a.actor._contact && a.actor._contact.snapping), z: a.z, region: a.pos ? a.pos.region : null, u: a.pos ? a.pos.u : null, w: a.pos ? a.pos.w : null, door: a.pos ? a.pos.door || null : null, furniture: a.pos ? a.pos.furniture || null : null,
        g: TL._stage && a.pos && a.pos.u != null ? Stage.ground(TL._stage, a.pos.u, a.pos.w) : null, want: TL._stage ? Stage.scaleAt(TL._stage, a.actor._y) : null,
        box: box(a), body: box(a, true), h: a.anchors.feet[1] - a.anchors.headTop[1], hd: headDisc(a), ch: sc(a, a.anchors.chest), ft: sc(a, a.anchors.feet), dy: a.y, talking: Array.isArray(a.actor.talk) && a.actor.talk.some(w => D.lt >= w[0] && D.lt <= w[1]),
        // owner 2026-12-09: "Dad says ..." / "You ask Dad ...": the narration tells us they are talking, so their mouth moves (staged as acting.reported)
        reported: Array.isArray(a.actor.reported) && a.actor.reported.some(w => D.lt >= w[0] - 0.2 && D.lt <= w[1] + 0.2) })) };
  };

  // show check (gate 2/4, owner 2026-12-08: "the voice says it but it doesn't happen in the video"): is each thing the
  // line names on screen at this frame? must = {kind: cast|act|face|prop|fx|item|set|overlay|bubble, who, what}
  // -> {ok, area (share of the frame it covers, 0-1), why}
  window.probeMust = function (frame, m) {
    const fps = TL.fps || 30, t = (TL.t0 || 0) + frame / fps, si = findShot(t), D = drawWorld(si, t), sh = TL.shots[si], lt = D.lt;
    const onScreen = (bx) => { const x0 = Math.max(0, bx[0]), x1 = Math.min(1920, bx[2]), y0 = Math.max(0, bx[1]), y1 = Math.min(1080, bx[3]);
      const a = Math.max(0, x1 - x0) * Math.max(0, y1 - y0), full = Math.max(1, (bx[2] - bx[0]) * (bx[3] - bx[1])); return { inside: a / full, area: a / (1920 * 1080) }; };
    const actorBox = (a) => { const A = a.anchors, pts = [A.headTop, A.feet, A.handF, A.handB].filter(Boolean).map(p => toScreen(D.cam, p, a.z)).map(q => [q[0] / KR, q[1] / KR]);
      return [Math.min(...pts.map(q => q[0])), Math.min(...pts.map(q => q[1])), Math.max(...pts.map(q => q[0])), Math.max(...pts.map(q => q[1]))]; };
    // a group in the cast (what-if-smarter 2026-12-10): {members: [...]} = any member on screen (an act prefers the member
    // doing it); {crowd: true} = the shot's crowd extras
    const actor = (who, m) => { const G = (TL.cast || {})[who] || {}, vis = a => a.actor.opacity == null || a.actor.opacity > 0.5;
      const all = D.actors.filter(a => vis(a) && (G.crowd ? a.actor.extra : (G.members || [who]).includes(a.actor.who) && !a.actor.extra));
      if (m && m.kind === 'act' && all.length > 1) { const want = String(m.what).split('|'), poseNow = (A) => { let p = A.actor.pose || 'idle'; (A.actor.poses || []).forEach(k => { if ((k.t || 0) <= lt) p = k.pose; }); return String(p); };
        const hit = all.find(A => want.some(w => poseNow(A) === w || poseNow(A).startsWith(w))); if (hit) return hit; }
      return all[0]; };
    const at = (list, key) => { let v = null; (list || []).forEach(k => { if ((k.t || 0) <= lt) v = k[key]; }); return v; };
    const res = (ok, area, why) => ({ ok: !!ok, area: area || 0, why: why || '' });
    if (m.kind === 'set') { const nm = (TL._stage && TL._stage.room3d) || (typeof sh.set === 'string' ? sh.set : (sh.set && (sh.set.room || sh.set.preset)) || '');
      return res(String(nm).replace(/^@/, '') === m.what.replace(/^@/, ''), 1, 'the place is ' + nm); }
    // look:<who>.<key>=<value> - what they are wearing / covered in (gate 3: the reindeer jumper, spaghetti on the shirt)
    if (m.kind === 'look') { const a = actor(m.who); if (!a) return res(false, 0, m.who + ' is not in the shot');
      const o = onScreen(actorBox(a)); const [k, v] = String(m.what).split('='); const L = Object.assign({}, (TL.cast || {})[a.actor.who] || {}, a.actor.look || {});
      const LL = Array.isArray(L.looks) ? L.looks : (L.looks && typeof L.looks === 'object' ? Object.keys(L.looks) : []);   // looks as a list or a {name: ...} map
      return res(o.inside >= 0.6 && (String(L[k]) === v || (k === 'look' && Array.isArray(L.looks) && LL.includes(v))), o.area, `${m.who} ${k} is ${Array.isArray(L.looks) ? LL.join('+') : L[k]}`); }
    if (m.kind === 'cast' || m.kind === 'act' || m.kind === 'face') {
      const a = actor(m.who, m);
      // a person drawn in a memory / thought bubble counts as shown for cast:<who> (crush c01 2026-12-14: "And Nia is the girl" over Mike's memory of her)
      if (!a && m.kind === 'cast' && (sh.bubbles || []).some(b => (b.props || []).some(pr => pr.type === 'person' && pr.who === m.who) && lt >= (b.t || 0) && lt <= (b.t || 0) + (b.dur || 3))) return res(true, 0.02, 'in a memory bubble');
      if (!a) return res(false, 0, m.who + ' is not in the shot');
      const o = onScreen(actorBox(a)); if (o.inside < 0.6) return res(false, o.area, m.who + ' is mostly off the frame');
      if (m.kind === 'cast') return res(true, o.area);
      if (m.kind === 'act') { const P = a.actor.poses; let p = a.actor.pose || 'idle'; (P || []).forEach(k => { if ((k.t || 0) <= lt) p = k.pose; });
        const want = m.what.split('|'); return res(want.some(w => String(p) === w || String(p).startsWith(w)), o.area, `${m.who} pose is ${p}`); }
      const f = at(a.actor.faces, 'face') || a.actor.face || a.actor.expr || 'neutral'; return res(m.what.split('|').includes(f), o.area, `${m.who} face is ${f}`);
    }
    if (m.kind === 'prop') {
      for (const a of D.actors) { const h = [a.actor.hold, a.actor.holdBack].concat((a.actor.holds || []).filter(k => (k.t || 0) <= lt && (k.until == null || lt < k.until)).map(k => k.prop));
        if (h.some(x => x && (typeof x === 'string' ? x : x.type) === m.what)) { const A = a.anchors, q = toScreen(D.cam, A.handF || A.chest, a.z); const x = q[0] / KR, y = q[1] / KR, r = 60 * (A.scale || 1) * D.cam.zoom;
          const o = onScreen([x - r, y - r, x + r, y + r]); if (o.inside > 0.6) return res(true, o.area, 'held by ' + a.actor.who); } }
      // a dent is seen while the person thrown into the furniture is (it is drawn behind them)
      for (const p of sh.props || []) { if (p.type !== 'dent' || m.what !== 'dent' || lt < (p.t || 0)) continue;
        const A = D.actors.find(x => x.id === p.on); if (!A) continue; const q = toScreen(D.cam, A.anchors.chest, A.z), r = 90 * D.cam.zoom;
        const o = onScreen([q[0] / KR - r, q[1] / KR - r, q[0] / KR + r, q[1] / KR + r]); if (o.inside > 0.5) return res(true, o.area, 'the dent'); }
      // a rope is seen while both its holders' hands are (drawn between them; it is there before and after its snap time)
      for (const p of sh.props || []) { if (p.type !== 'rope' || m.what !== 'rope') continue;
        const A = D.actors.find(x => x.id === p.from), B = D.actors.find(x => x.id === p.to); if (!A || !B) continue;
        const q0 = toScreen(D.cam, A.anchors.handF, A.z), q1 = toScreen(D.cam, B.anchors.handF, B.z);
        const o = onScreen([Math.min(q0[0], q1[0]) / KR, Math.min(q0[1], q1[1]) / KR - 20, Math.max(q0[0], q1[0]) / KR, Math.max(q0[1], q1[1]) / KR + 20]);
        if (o.inside > 0.5) return res(true, o.area, 'the rope'); }
      for (const p0 of sh.props || []) { if (p0.type !== m.what || lt < (p0.t || 0) || (p0.until != null && lt > p0.until)) continue;
        const p = pinSeated(sh, p0, lt); if (p.x == null) continue;
        const x = U.anim(p.x, U.prog(lt - (p.t || 0), 0, p.dur || 1), p.ease), y = U.anim(p.y, U.prog(lt - (p.t || 0), 0, p.dur || 1), p.ease), r = 45 * (p.scale || 1);
        const q0 = toScreen(D.cam, [x - r, y - r], p.z != null ? p.z : 1), q1 = toScreen(D.cam, [x + r, y + r], p.z != null ? p.z : 1);
        const o = onScreen([q0[0] / KR, q0[1] / KR, q1[0] / KR, q1[1] / KR]); if (o.inside > 0.6) return res(true, o.area); }
      // an icon shown in a thought bubble (unbound icons_to_thought, 2026-12-13) is on screen while the bubble is
      if ((sh.bubbles || []).some(b => (b.props || []).some(pr => pr.type === m.what) && lt >= (b.t || 0) && lt <= (b.t || 0) + (b.dur || 3))) return res(true, 0.02, 'in a thought bubble');
      return res(false, 0, `no ${m.what} on screen`);
    }
    if (m.kind === 'anim') return res((sh.props || []).some(p => (p.type === m.who || (p.type === 'sprite' && p.of === m.who)) && p.anim === m.what && lt >= (p.t || 0) && lt <= (p.t || 0) + Math.max(1, p.dur || 1)), 0.05, `no ${m.who} doing ${m.what}`);
    // an effect that stays (a blackout that goes and stays dark, anything with "until") is on screen until it ends (2026-12-09)
    if (m.kind === 'fx') return res((sh.fx || []).some(f => { const t0 = f.t || 0, stays = f.type === 'blackout' && (f.mode === 'out' || ((f.mode || 'flicker') === 'flicker' && (f.end || 'dark') === 'dark'));
      const t1 = f.until != null ? f.until : stays ? Infinity : t0 + (f.dur || 1.2); return f.type === m.what && lt >= t0 && lt <= t1; }), 0.05, 'fx');
    // the same visibility rule the engine draws with (lib/overlays.js overlay()): from o.t, until o.until, else o.dur
    if (m.kind === 'overlay') { const vis = o => { const ol = lt - (o.t || 0); return ol >= 0 && (o.until != null ? ol <= o.until : !(o.dur && ol > o.dur)); };
      return res((sh.overlays || []).some(o => o.type === m.what && vis(o)) || (TL.overlays || []).some(o => o.type === m.what && lt >= (o.t || 0) && (o.until == null || lt <= o.until)), 0.05, 'overlay'); }
    if (m.kind === 'bubble') return res((sh.bubbles || []).some(b => (b.kind === 'memory' || b.kind === 'thought') && lt >= (b.t || 0) && lt <= (b.t || 0) + (b.dur || 3) &&
      (!m.what || JSON.stringify(b).includes(m.what))), 0.05, 'bubble');
    if (m.kind === 'item') {
      const map = TL._stage; const it = map && map.items && map.items.find(i => i.id === m.what); if (!it) return res(false, 0, `no "${m.what}" in this room`);
      const [x0, x1, z0, z1] = it.box, pts = []; for (const x of [x0, x1]) for (const z of [z0, z1]) for (const y of [0, it.top]) pts.push(projM(map, x, y, z));
      // only the part of the piece inside the plate can ever be seen (2026-12-09: the street truck runs off the plate's
      // left edge, so no framing showed more than half of its 3D box): clip to the plate before measuring
      const R = (TL._stage && TL._stage.plateRect) || null;
      const cl = R ? pts.map(p => [Math.min(Math.max(p[0], R[0]), R[2]), Math.min(Math.max(p[1], R[1]), R[3])]) : pts;
      const sc = cl.map(p => toScreen(D.cam, p, 1)).map(q => [q[0] / KR, q[1] / KR]);
      const o = onScreen([Math.min(...sc.map(q => q[0])), Math.min(...sc.map(q => q[1])), Math.max(...sc.map(q => q[0])), Math.max(...sc.map(q => q[1]))]);
      return res(o.inside > 0.5, o.area, `${m.what} ${Math.round(o.inside * 100)}% in frame`);
    }
    return res(false, 0, 'unknown kind ' + m.kind);
  };
  function projM(map, x, y, z) { const P = map.proj.P, h = P.map(R => R[0] * x + R[1] * y + R[2] * z + R[3]); return [h[0] / h[2], h[1] / h[2]]; }

  window.UNBOUND_READY = true;
})();
