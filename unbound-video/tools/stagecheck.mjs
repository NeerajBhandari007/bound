// node tools/stagecheck.mjs <engineDir> <timeline.json> [samplesPerSecond=10]
// Staging checker (staging plan steps 2 + 7): numbers, not eyeballing. Runs the real engine (player.js probeFrame) and
// fails on what the owner keeps finding in reviews:
//   wall       a visible person's feet are inside or behind a wall (walking through a wall); doors are the only way out
//   furniture  a visible person's feet inside a piece of furniture's footprint (3D rooms: standing in a desk)
//   floor      feet above the ground line outdoors (floating)
//   pop        someone appears or vanishes in the middle of a shot while inside the frame (not at a cut, a door, or
//              an explicit magic entrance/exit: enter/exit 'pop' | 'fade' | 'drop' | 'poof')
//   teleport   a jump of more than ~1 body height in 0.1 s
//   onspot     a walk/run pose that does not move over the ground (walking on the spot)      (vanshs22 check_slide)
//   glide      moving over the ground in a standing pose (sliding)                            (vanshs22 check_slide)
//   size       explicit scale more than 20% off the size the room depth gives (giant or tiny people)
//   crop       WARNING only (framing): someone cut by the side or top frame edge on a still frame
//   speaker    someone talking while out of frame
//   mouth      a mouth moving while the words are not theirs (narration, or someone else's line); not inside acting.reported ("Dad says ...")
//   facing     a listener standing still with their back to whoever is talking (0.5 s into the line), or a speaker
//              standing still with their back to the person they talk to (tl.lines: [speaker, start, end, addressee])
//   overlap    two people standing still with one half hidden behind the other for 0.8 s+ (owner 2026-12-07: the guard
//              stood inside the teacher), when the one behind is the subject or both stand at the same depth (2026-12-09:
//              someone behind someone else at another depth is just depth). "overlapOk": true on an actor allows it.
//   shortshot  two cuts less than 1.45 s apart (about 1.5 s; the margin absorbs frame rounding)
//   board*     at each board still time (<timeline>.boardtimes.json): boardmust (a must not true yet), boardface (head
//              too small for a face/act/cast must), boardcrop (anyone incl. extras cut by a side edge, or a head by the
//              bottom), boardtrans (a transition still running), boardcount (a counter mid-roll)
//   gap        a touch that does not touch (owner 2026-12-08: "why is there a gap between the MC and the machine, I saw
//              this while tripping too"): while a contact holds, the touching points (hand on the machine's face, the
//              tripper's foot on the faller's shin) are more than 0.1 body heights apart
//   nopos      someone on screen whose position is not a number (it hides them from every other check)
//   touch      a catch / push / shove / give with nothing to touch, or a trip nobody falls over ("contact" missing)
//   textsmall/textsafe  WARNING only: words under ~28 px type at 1080, or outside the 4% title-safe edge
//   textface   on-screen words (title, stamp, counter...) over anyone's face (labels excepted)
//   hidden     the speaker's / the shot's subject's face is 40%+ covered by furniture drawn in front (3D-room occluder
//              cut-outs, by their alpha) or by another person in front (head + torso) (kit check_framing.ts OCCL)
//   fgblock    a non-subject nearer the camera covers 25%+ of the subject's head and fills > 12% of the frame (kit FGBLOCK)
//   headroom   WARNING only (framing, owner 2026-12-09): the top of a visible subject's head within 2% of the frame top on a still frame (kit HEADROOM)
//   camshake   WARNING only: per camera shot, jitter > 1 px or accel > 2 px/frame² at 1080 (kit jitter(); clean
//              reference shots measure jitter 0.15-0.8, accel 0.3-1.5). All shots are listed in the report's "camera".
// The subject = the speaker + the camera's group (camplan's camera.why, or a manual camera's on/focus). Extras (seated
// students) are never checked as subjects but do count as people in front.
// A defect counts only when it lasts 2 samples (0.2 s) (vanshs22: persistence before it counts).
// Writes <timeline>.stagecheck.json and exits 1 when anything fails.
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL, fileURLToPath } from 'node:url';
const [eng, tlp, sps0] = process.argv.slice(2); const sps = Number(sps0 && !sps0.startsWith('--') ? sps0 : 10);
// --shots 3,7 (owner 2026-12-17): the quick check while something is being fixed: only these shots (numbers as in the report). It never closes a chapter and writes no result: the whole check does, once, at the end.
const ONLY = process.argv.includes('--shots') ? String(process.argv[process.argv.indexOf('--shots') + 1]).split(',').map(Number) : null; if (ONLY && (!ONLY.length || ONLY.some(n => !(n > 0)))) { console.error('--shots wants numbers: 3,7'); process.exit(2); }
const tl = JSON.parse(fs.readFileSync(tlp, 'utf8')); const fps = tl.fps || 30; const step = Math.max(1, Math.round(fps / sps));
const { chromium } = await import(pathToFileURL(path.join(eng, 'node_modules/playwright/index.mjs')).href);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
await p.goto(pathToFileURL(path.join(eng, 'player.html')).href); await p.waitForFunction('window.UNBOUND_READY===true');
await p.evaluate(async t => { await window.loadTimeline(t); }, tl);
const nFrames = Math.floor((tl.duration || tl.shots[tl.shots.length - 1].end) * fps);
const frames = []; for (let f = 0; f < nFrames; f += step) frames.push(f);
const samples = [];
// the camera on EVERY frame (camera smoothness, below): ~2 ms a frame
const camF = [];
for (let f0 = 0; f0 < nFrames; f0 += 600) { const r = await p.evaluate(([a, n, step]) => { const o = [], q = []; for (let f = a; f < a + n; f++) { const s = window.probeFrame(f); o.push([s.si, s.t, s.cam.cx, s.cam.cy, s.cam.zoom]); if (f % step === 0) q.push(s); } return [o, q]; }, [f0, Math.min(600, nFrames - f0), step]); camF.push(...r[0]); samples.push(...r[1]); }   // one pass for both (2026-12-15: every third frame was worked out twice)
// alpha masks of the furniture cut-outs that are drawn over people (3D rooms: room.json occluders), for 'hidden'
const occSrc = [...new Set(tl.shots.flatMap(sh => (typeof sh.set === 'object' && sh.set && sh.set.items || []).filter(it => it.type === 'image' && it.ySort != null).map(it => it.src)))];
// a cut-out's mask is worked out once and kept until its picture file changes (2026-12-15: 5-11 s of every check was decoding the same pictures)
const masks = {}, keptAt = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'build', 'masks_kept.json'); let saved = {}, newMask = false; try { saved = JSON.parse(fs.readFileSync(keptAt, 'utf8')); } catch { }
for (const src of occSrc) {
  const im = (tl.images || {})[src]; if (!im || !im.url) continue;
  let fp; try { fp = fileURLToPath(im.url); } catch { continue; } if (!fs.existsSync(fp)) continue;
  const st = fs.statSync(fp), mk = fp + '|' + st.size + '|' + Math.round(st.mtimeMs), had = saved[mk]; if (had) { masks[src] = { w: had.w, h: had.h, a: Array.from(had.a, Number) }; continue; }
  const url = 'data:image/png;base64,' + fs.readFileSync(fp).toString('base64');
  masks[src] = await p.evaluate(async (url) => { const I = new Image(); I.src = url; await I.decode();
    const k = Math.min(1, 256 / Math.max(I.naturalWidth, I.naturalHeight)), w = Math.max(1, Math.round(I.naturalWidth * k)), h = Math.max(1, Math.round(I.naturalHeight * k));
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(I, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h).data, a = []; for (let i = 3; i < d.length; i += 4) a.push(d[i] > 128 ? 1 : 0); return { w, h, a }; }, url);
  for (const k of Object.keys(saved)) if (k.startsWith(fp + '|')) delete saved[k]; saved[mk] = { w: masks[src].w, h: masks[src].h, a: masks[src].a.join('') }; newMask = true;
}
if (newMask) { fs.mkdirSync(path.dirname(keptAt), { recursive: true }); const tmp = keptAt + '.' + process.pid; fs.writeFileSync(tmp, JSON.stringify(saved)); fs.renameSync(tmp, keptAt); }
// show check (gate 2): every "see" target of the show table on screen while its word is spoken (-0.4..+1.6 s, 0.4 s+)
const mainWhy = L => { const c = {}; for (const r of L) if (!r.ok && r.why) c[r.why] = (c[r.why] || 0) + 1; return (Object.entries(c).sort((a, b) => b[1] - a[1])[0] || [''])[0]; };   // the reason that holds for most of the word, not the first moment's (2026-12-17: "pose is sit" was told for somebody who was out of the picture)
const mustRes = [], mustRaw = [];
for (const m of tl.musts || []) {
  const fr = []; for (let k = -4; k <= 16; k++) { const f = Math.round((m.t + k / 10) * fps); if (f >= 0 && f < nFrames) fr.push(f); }
  const rs = await p.evaluate(([fs_, mm]) => fs_.map(f => window.probeMust(f, mm)), [fr, m]);
  const okN = rs.filter(r => r.ok).length, area = Math.max(0, ...rs.filter(r => r.ok).map(r => r.area));
  const why = mainWhy(rs);
  mustRes.push({ ...m, okN, area, why }); mustRaw.push({ fr, rs });
}
// board-moment check (owner 2026-12-08, "optimise 1"): the board shows ONE still per line at the time in
// <timeline>.boardtimes.json (written by unbound.py from gates.board_lines). Whatever the reviewer is asked about must
// already be true AT that frame, so the paid review only judges what code cannot.
const boardRes = [];
const btp = tlp.replace(/\.json$/, '') + '.boardtimes.json';
if (fs.existsSync(btp)) {
  for (const L of JSON.parse(fs.readFileSync(btp, 'utf8'))) {
    const f = Math.max(0, Math.min(nFrames - 1, Math.floor(L.t * fps))); // the same frame cmd_board renders
    const [fr, ms] = await p.evaluate(([f, mm]) => [window.probeFrame(f), mm.map(m => window.probeMust(f, m))], [f, L.musts || []]);
    boardRes.push({ L, fr, ms });
  }
}
await b.close();

// ---- 3D EPISODES (owner 2026-12-16): the picture is drawn by the scene camera (kit3d/director.js), not by the 2D one above. Everything that depends on the camera (who is in
// the picture, whose face is covered, is the named thing really seen) is measured in the 3D page itself, 5 times a second; the rest (walls, floor, walking, mouths) stays as it is.
const IS3 = !!(tl.style && tl.style.people === '3d' && tl.style.realCamera !== false && !process.env.STAGE_2D), GRID = Math.round(fps / 5), near5 = f => Math.min(Math.floor((nFrames - 1) / GRID), Math.max(0, Math.round(f / GRID))) * GRID; let V3 = null;
if (IS3) {
  const { seen } = await import('../kit3d/camera.mjs'), ask = new Map(), want = f => { if (!ask.has(f)) ask.set(f, []); return ask.get(f); };
  for (let f = 0; f < nFrames; f += GRID) want(f); const framesOf = m => { const s = new Set(); for (let k = -4; k <= 16; k++) { const f = Math.round((m.t + k / 10) * fps); if (f >= 0 && f < nFrames) s.add(near5(f)); } return [...s]; };
  for (const m of tl.musts || []) for (const f of framesOf(m)) want(f).push(m); for (const { L } of boardRes) for (const m of L.musts || []) want(near5(Math.floor(L.t * fps))).push(m);
  const sorted = new Map([...ask].sort((a, b) => a[0] - b[0])); const atShot = f => { const t = (tl.t0 || 0) + f / fps; let i = 0; while (i + 1 < tl.shots.length && tl.shots[i + 1].start <= t + 1e-6) i++; return i; }, some = ONLY && new Set(ONLY.map(n => n - 1)); if (some) for (const m of tl.musts || []) if (ONLY.includes(atShot(Math.round(m.t * fps)) + 1)) for (const f of framesOf(m)) some.add(atShot(f));   // a word that runs over the cut: the next shot is looked at too
  V3 = await seen(path.resolve(tlp), sorted, { only: some }); const at = (f, m) => { const r = V3.seen.get(f); return r ? r.musts[sorted.get(f).indexOf(m)] : null; };
  // a moment without a scene camera (a close-up of a thing, a 2D shot) keeps the old measurement: that is the camera it is drawn with
  const put = (s, f) => { const r = V3.seen.get(near5(f)); s.v3 = null; if (!r || r.si !== s.si) return; if (!r.fixed) s.v3 = { wide: r.wide, seg: r.seg, cam: r.cam }; for (const a of s.actors) { const o = r.actors.find(o => o.id === a.id); if (!o) continue; if (o.off) { a.box = a.body = [-900, -900, -800, -800]; a.hd = null; a.hid = 0; a.face = 0; continue; } Object.assign(a, { box: o.box, body: o.box, hd: o.hd, ch: o.ch, ft: o.ft, hid: o.hid, hidBy: o.by, face: o.face }); if (a.gap && o.stay != null) a.gap = { ...a.gap, px: o.stay * 540 / 1.55, bh: o.stay / 1.55 }; /* 3D: the real distance after the arm has reached, same limit; before, the hand was measured on its way (2026-12-19: a hand on his head counted as 0.40 away) */ } };
  for (const s of samples) put(s, Math.round((s.t - (tl.t0 || 0)) * fps)); for (const B of boardRes) { const f = Math.floor(B.L.t * fps); put(B.fr, f); B.ms = B.ms.map((r, i) => at(near5(f), B.L.musts[i]) || r); }
  mustRes.forEach((M, i) => { const m = tl.musts[i], { fr, rs } = mustRaw[i], got = fr.map((f, n) => at(near5(f), m) || rs[n]) /* a word over two shots, one of them with a fixed camera: each moment by the camera it is drawn with */, ok = got.filter(r => r.ok); M.okN = ok.length; M.area = Math.max(0, ...ok.map(r => r.area)); M.why = mainWhy(got); });
}
const WALKS = { walk: [0.2, 1.8], carryWalk: [0.2, 1.8] /* a walk with something in both arms: real steps, same limits (2026-12-19) */, carryPerson: [0, 1.8] /* the same steps with a person in both arms (actions.json walk: true); standing still with him is allowed (2026-12-21) */, walkBack: [0.15, 2.5] /* stepping backwards is a walk with real steps (3D walker); it was called sliding (2026-12-16) */, sneak: [0.08, 1.0], run: [0.6, 5], tow: [0.6, 5], towed: [0.6, 5], limp: [0.05, 1.4], hop: [0, 1.4] };   // hop: one-foot hops, travelling ("hops round") or on the spot (crush c01 2026-12-13)   // limp: a slow hobbling walk (old dog, bunker c09)   // tow / towed: a run holding hands (c01 drag)
const MOVING_OK = /slideOut|fly|float|jump|fall|swim|dive|ride|drive|sit|lie|crawl|spin|dance|custom/;   // slideOut: pulled along the ground lying down; this rule is about standing people who slide (2026-12-16)
const shotOf = (si) => tl.shots[si] || {};
/* the acting key air [[t, x, height of his soles, z], ...]: is he at least as high as the top of the piece he is over? Lower = he stands in it, as before */
const onTop = (s, a, spec) => { const K = spec.air, it = ((s.stage || {}).items || []).find(i => i.id === a.furniture); if (!K || !K.length || !it || !(it.top > 0.2)) return false; let y = K[0][2]; for (let i = 0; i < K.length; i++) { if (s.lt >= K[i][0]) y = K[i][2]; if (i && s.lt > K[i - 1][0] && s.lt < K[i][0]) y = K[i - 1][2] + (K[i][2] - K[i - 1][2]) * (s.lt - K[i - 1][0]) / (K[i][0] - K[i - 1][0]); } return y >= it.top - 0.05; };
const actorSpec = (si, id) => (shotOf(si).actors || []).find(a => (a.id || a.who) === id) || {};
const inFrame = (bx, m = 0) => bx[2] > m && bx[0] < 1920 - m && bx[3] > m && bx[1] < 1080 - m;
const fullyIn = (bx, m = 4) => bx[0] > m && bx[2] < 1920 - m && bx[1] > m && bx[3] < 1080 - m;
const raw = []; // {kind, id, t, si, msg}
const add = (kind, s, a, msg) => raw.push({ kind, id: a.id, who: a.who, t: s.t, si: s.si, msg });
// ground distance in body heights between two probes of one actor
function groundBH(s0, a0, s1, a1) {
  if (a0.g && a1.g) return Math.hypot(a1.g[0] - a0.g[0], a1.g[1] - a0.g[1]); // rooms: Stage.ground is in body heights
  return Math.hypot(a1.x - a0.x, a1.y - a0.y) / Math.max(40, a1.h || 400);
}
for (let k = 0; k < samples.length; k++) {
  const s = samples[k], prev = k > 0 && samples[k - 1].si === s.si ? samples[k - 1] : null, dt = prev ? s.t - prev.t : 0;
  const next = k + 1 < samples.length && samples[k + 1].si === s.si ? samples[k + 1] : null;
  for (const a of s.actors) {
    if (a.extra) continue;
    const vis = a.op > 0.05 && inFrame(a.box, 30), spec = actorSpec(s.si, a.id);
    // running out across a side frame edge (c03 kid 2026-12-13): where the room's side wall meets the frame edge the feet
    // touch that unseen wall for a moment while the body is half out of shot; that is leaving, not walking through a wall
    const leaving = WALKS[a.pose] && (a.box[0] < 0 || a.box[2] > 1920);
    const inWindow = /^window(Hang|Fall)$/.test(String(a.pose || '')); // he hangs in an open window: the wall line is where he belongs in these two poses only (2026-12-20)
    if (vis && !leaving && !inWindow && a.z === 1 && a.region === 'wall') add('wall', s, a, `${a.who} stands in or walks through a wall (u ${a.u == null ? '?' : a.u.toFixed(2)}, w ${a.w == null ? '?' : a.w.toFixed(2)}); come and go through a door or off the open floor`);
    if (vis && a.z === 1 && a.region === 'furniture' && !/stair|^steps$|^stage$/i.test(String(a.furniture)) /* he stands ON it: a stage is a floor (a wrong alarm, 2026-12-16: Dad speaking on the festival stage) */ && !spec.under && a.seatOn !== a.furniture && !(spec.standOn === a.furniture && spec.liftM >= 0.3) /* stands ON the bed, lifted to its top: the 3D body check measures the feet (2026-12-17) */ && !onTop(s, a, spec) /* up in the air at or above the top of the piece: he sits on it or flies over it (2026-12-21) */ && !(a.seatOn && /^sit/.test(String(a.pose || ''))) /* on a chair pushed up to a table the place under the table top is his: the seat puts him there, and the 3D body check measures what really touches (2026-12-16) */) add('furniture', s, a, `${a.who} stands in or walks through the ${a.furniture} (u ${a.u.toFixed(2)}, w ${a.w.toFixed(2)}); stand beside it or walk around it`);
    if (vis && a.region === 'sky') add('floor', s, a, `${a.who}'s feet are above the ground line (floating)`);
    // sitting on nothing (owner 2026-12-08: "the brother is sitting in the air, not on the bed"): a story character in a
    // sit pose must be seated ON a piece of furniture ("seatOn", the hips on its top); extras use their class seats
    if (vis && !a.extra && /^sit/.test(String(a.pose)) && !/^sitFloor/.test(String(a.pose)) && !a.seatOn && ((tl.cast || {})[a.who] || (tl.cast || {})[a.id] || {}).rig !== 'dog')   /* a dog sits on the ground (bunker c09) */ add('air', s, a, `${a.who} sits on nothing (pose ${a.pose}): seat them ON a bed / chair / bench ("seatOn": furniture id) or stand them`);
    // a position the engine could not compute (NaN) hides a person from every other check: that is a failure itself
    if (a.op > 0.05 && (a.x == null || a.y == null || !isFinite(a.x) || !isFinite(a.y))) add('nopos', s, a, `${a.who} has no valid position (x ${a.x}, y ${a.y}): a broken mark, path or contact`);
    if (vis && a.gap && a.gap.bh > 0.1) add('gap', s, a, `${a.who} should touch ${a.gap.to} but the touching points are ${a.gap.px.toFixed(0)} px (${a.gap.bh.toFixed(2)} body heights) apart: give the beat "contact": "${a.gap.to}" (the engine closes it) or fix mine/theirs`);
    if (vis && ['catch', 'push', 'shove', 'give'].includes(String(a.pose)) && !a.hasContact) add('touch', s, a, `${a.who} is in a ${a.pose} pose touching nothing: add "contact": <who or prop> to that beat`);
    if (vis && a.pose === 'trip' && !a.hasContact && !s.actors.some(o => (o.contactTo || []).includes(a.id))) add('touch', s, a, `${a.who} trips nobody: the faller's beat needs "contact": "${a.id}"`);
    if (vis && s.stage && s.stage.kind === 'room' && spec.scale != null && a.z === 1) {
      const want = (a.want || 1) * (shotOf(s.si).actorScale || 1);
      if (Math.abs(a.scale / want - 1) > 0.2) add('size', s, a, `${a.who} is drawn at scale ${a.scale.toFixed(2)} but stands where the room gives ${want.toFixed(2)}`);
    }
    const pa = prev && prev.actors.find(q => q.id === a.id);
    const magicIn = ['pop', 'fade', 'drop'].includes(spec.enter);
    if (prev && !pa && vis && fullyIn(a.box) && !magicIn && a.region !== 'door') add('pop', s, a, `${a.who} appears out of nowhere inside the frame; walk them in through a door or a frame edge`);
    if (pa && dt > 0) {
      const bh = groundBH(prev, pa, s, a) / dt; // body heights per second
      if (bh > 6 && vis) add('teleport', s, a, `${a.who} jumps ${(bh * dt).toFixed(1)} body heights in ${dt.toFixed(2)} s`);
      const W = WALKS[a.pose];
      if (W && vis && !leaving && bh < W[0]) add('onspot', s, a, `${a.who} is in a ${a.pose} pose but moves ${bh.toFixed(2)} body heights/s: walking on the spot`);
      else if (!W && vis && bh > 0.3 && !MOVING_OK.test(a.pose) && !spec.glide && !a.snapping && !pa.snapping && pa.pose === a.pose && !WALKS[pa.pose]) add('glide', s, a, `${a.who} slides ${bh.toFixed(2)} body heights/s in a ${a.pose} pose (no walk)`);
    }
    const na = next && next.actors.find(q => q.id === a.id);
    if (next && !na && vis && fullyIn(a.box) && !['fade', 'poof', 'left', 'right'].includes(spec.exit) && a.region !== 'door') add('pop', s, a, `${a.who} vanishes inside the frame`);
  }
}
// camera checks (staging plan step 6/7): crops on a still frame, a speaker out of frame on their line, cuts too close
const camMoving = (a, b) => b && a && (a.v3 && b.v3) ? a.v3.seg !== b.v3.seg || Math.hypot(...[0, 1, 2].map(i => a.v3.cam[i] - b.v3.cam[i])) > 0.03 || Math.hypot(...[3, 4, 5].map(i => a.v3.cam[i] - b.v3.cam[i])) > 0.01 : b && a && (Math.abs(a.cam.zoom - b.cam.zoom) / a.cam.zoom > 0.006 || Math.hypot(a.cam.cx - b.cam.cx, a.cam.cy - b.cam.cy) > 3);
const cutTimes = [];
// a sample jump is a cut only as a SPIKE: a fast push-in/pull-back moves a lot every sample (a plateau), a cut moves
// once (reference/animated-shorts-kit camera grammar: fast moves read as cuts to a naive detector)
const camJump = (a, b) => a && b && (Math.abs(a.cam.zoom - b.cam.zoom) / a.cam.zoom > 0.08 || Math.hypot(a.cam.cx - b.cam.cx, a.cam.cy - b.cam.cy) * b.cam.zoom > 120);
const camDrift = (a, b) => a && b && a.si === b.si && (Math.abs(a.cam.zoom - b.cam.zoom) / a.cam.zoom > 0.03 || Math.hypot(a.cam.cx - b.cam.cx, a.cam.cy - b.cam.cy) * b.cam.zoom > 45);
for (let k = 1; k < samples.length; k++) {
  const a = samples[k - 1], b = samples[k];
  const setChange = a.si !== b.si && JSON.stringify(shotOf(a.si).set) !== JSON.stringify(shotOf(b.si).set);
  const plateau = camDrift(samples[k - 2], a) || camDrift(b, samples[k + 1]);
  if (setChange || (camJump(a, b) && !plateau)) cutTimes.push(b.t);
}
// exact cut times from the camera keys too: a 2-frame flash between samples is invisible to the 10/s sampling
{ const keyCuts = []; for (const sh of tl.shots) for (const k of ((sh.camera || {}).track || [])) if (k.cut) keyCuts.push(sh.start + k.t);
  // a sample-detected cut that is just a key cut seen one sample late is the same cut; two key cuts are always two
  const extra = cutTimes.filter(c => !keyCuts.some(k => c >= k - 0.01 && c - k < step / fps + 0.02));
  cutTimes.length = 0; cutTimes.push(...keyCuts, ...extra); cutTimes.sort((a, b) => a - b); }
if (V3) { cutTimes.length = 0; cutTimes.push(...V3.cuts); }
for (let i = 1; i < cutTimes.length; i++) if (cutTimes[i] - cutTimes[i - 1] < 1.45) raw.push({ kind: 'shortshot', id: 'camera', who: 'camera', t: cutTimes[i], si: samples.find(s => s.t >= cutTimes[i]).si, msg: `a shot of ${(cutTimes[i] - cutTimes[i - 1]).toFixed(2)} s (cut at ${cutTimes[i - 1].toFixed(2)} s, again at ${cutTimes[i].toFixed(2)} s; minimum 1.45 s)` });
for (let k = 0; k < samples.length; k++) {
  const s = samples[k], prev = samples[k - 1], next = samples[k + 1];
  const still = !camMoving(prev, s) && !camMoving(s, next);
  for (const a of s.actors) {
    if (a.extra || a.op < 0.05 || a.region === 'door' || WALKS[a.pose]) continue; // walking into or out of frame is fine
    const [l, t, r, b] = a.box, w = r - l, inW = Math.min(r, 1920) - Math.max(l, 0);
    if (still && inW > 0.15 * w && inW < 0.85 * w && b > 0 && t < 1080) add('crop', s, a, `${a.who} is cut by the ${l < 0 ? 'left' : 'right'} frame edge (${Math.round(100 * inW / w)}% inside)`);
    if (still && t < -4 && b > 60 && inW > 0.3 * w) add('crop', s, a, `${a.who}'s head is cut by the top of the frame`);
    const hx = (l + r) / 2;
    if (a.talking && (hx < 0.06 * 1920 || hx > 0.94 * 1920 || inW < 0.3 * w)) add('speaker', s, a, `${a.who} talks but is not in the frame`);
  }
}
// talk checks (owner 2026-12-07): whose words are these, and do the mouths and faces follow them
const voiceOf = {}; Object.entries(tl.cast || {}).forEach(([id, c]) => { if (c && c.voice) voiceOf[c.voice] = id; });
const W_ = (tl.words || []).map(w => ({ ...w, spk: w.who ? (voiceOf[w.who] || w.who) : null }));
const t0_ = tl.t0 || 0;
const speakerAt = (t) => { const w = W_.find(w => t >= w.s + t0_ - 0.12 && t <= w.e + t0_ + 0.12); return w ? w.spk || 'narrator' : null; };
const lineStart = (t, spk) => { let s0 = t; for (let i = W_.length - 1; i >= 0; i--) { const w = W_[i]; if (w.s + t0_ > t) continue; if (w.spk !== spk || s0 - (w.e + t0_) > 1.0) break; s0 = w.s + t0_; } return s0; };
for (const s of samples) {
  const spk = speakerAt(s.t);
  for (const a of s.actors) {
    if (a.extra || a.op < 0.05) continue;
    // reported speech (owner 2026-12-09): the narration says this person is talking ("Dad says the copper ..."), so the mouth
    // moves on the narrator's words, only inside the staged acting.reported window
    if (a.talking && a.reported && spk === 'narrator') continue;
    if (a.talking && spk !== a.id && spk !== a.who) {
      const near = W_.some(w => (w.spk === a.id || w.spk === a.who) && s.t >= w.s + t0_ - 0.2 && s.t <= w.e + t0_ + 0.2);
      if (!near) add('mouth', s, a, `${a.who}'s mouth moves but the words are ${spk ? (spk === 'narrator' ? "the narrator's" : spk + "'s") : 'silence'}`);
    }
  }
  if (!spk || spk === 'narrator') continue;
  const S = s.actors.find(a => a.id === spk || a.who === spk);
  if (!S || S.op < 0.05 || s.t - lineStart(s.t, spk) < 0.5) continue;
  for (const a of s.actors) {
    if (a === S || a.extra || a.op < 0.05 || WALKS[a.pose] || ['lie', 'sleep', 'fall', 'lieFwd', 'fallFwd'].includes(a.pose) || !inFrame(a.box, 30) || actorSpec(s.si, a.id).facingFree) continue;
    if (Math.abs(S.x - a.x) < 40 || !a.facing) continue;
    const want = S.x > a.x ? 1 : -1;
    if (a.facing !== want) add('facing', s, a, `${a.who} faces ${a.facing > 0 ? 'right' : 'left'}, away from ${S.who} who is talking`);
  }

}
for (const s of samples) {
  // (a speaker lying on their back faces up, not left or right: no facing rule; 2026-12-08, Mike pinned under the truss)
  // the speaker faces the person spoken to, during the line and for 1.5 s after (owner 2026-12-07: the teacher kept
  // facing the empty spot after the hero walked past him)
  for (const l of tl.lines || []) {
    if (s.t < l[1] + t0_ + 0.5 || s.t > l[2] + t0_ + 1.5) continue;
    const S = s.actors.find(a => a.id === l[0] || a.who === l[0]), T = s.actors.find(a => a.id === l[3] || a.who === l[3]);
    if (!S || !T || S.op < 0.05 || T.op < 0.05 || WALKS[S.pose] || ['lie', 'sleep', 'lieFwd'].includes(S.pose) || !S.facing || Math.abs(T.x - S.x) < 40 || actorSpec(s.si, S.id).facingFree) continue;
    if (S.facing !== (T.x > S.x ? 1 : -1)) add('facing', s, S, `${S.who} talks to ${T.who} but faces ${S.facing > 0 ? 'right' : 'left'}, away from them`);
  }
}
// ---- framing checks ported from reference/animated-shorts-kit (check_framing.ts OCCL / FGBLOCK / HEADROOM) ----
// who a moment is about: the speaker + the camera's group. camplan writes the group into each shot's camera.why
// ('X talks to Y', 'X comes in to Y', 'X leaves', 'X reacts', 'asked for by the shot (a,b mcu)'); a manual camera's
// on / focus (and its cuts' focus) name it directly. The establishing shot has no subject (only the speaker counts).
const camGroups = [];
for (const sh of tl.shots) {
  const c = sh.camera || {};
  if (c.planned) for (const w of c.why || []) {
    const m = /^(-?[\d.]+)s ([^:]+): (.*)$/.exec(w); if (!m || m[2].startsWith('dropped')) continue;
    const txt = m[3]; let g = [], q;
    if ((q = /^(\S+) talks to (\S+)/.exec(txt)) || (q = /^(\S+) comes in to (\S+)/.exec(txt))) g = [q[1], q[2]];
    else if ((q = /^(\S+) (comes in|leaves|reacts)/.exec(txt))) g = [q[1]];
    else if ((q = /asked for by the shot \(([^ )]+)/.exec(txt))) g = q[1].split(',');
    camGroups.push([sh.start + Number(m[1]), g]);
  } else {
    const f0 = c.on || c.focus; camGroups.push([sh.start, typeof f0 === 'string' ? [f0] : Array.isArray(f0) && typeof f0[0] === 'string' ? f0 : []]);
    for (const k of c.cuts || []) if (typeof k.focus === 'string') camGroups.push([sh.start + (k.t || 0), [k.focus]]);
  }
}
camGroups.sort((a, b) => a[0] - b[0]);
const groupAt = (t) => { let g = []; for (const [t0, g0] of camGroups) { if (t0 <= t + 1e-6) g = g0; else break; } return g; };
const isIn = (ids, a) => ids.includes(a.id) || ids.includes(a.who);
for (const s of samples) {
  // extras count too (owner 2026-12-08 root-cause review: the crowd overlapped the cast in c03/c06); two extras in a
  // crowd may overlap each other
  // owner 2026-12-09 ("overlapped one above another could be accepted, not something totally wrong"): one person
  // partly behind another is depth. It fails only when the one behind is the shot's subject (the speaker or the
  // camera's group), or both stand at the same depth (feet within 6% of the body height: one inside the other)
  if (s.v3) continue;      // 3D: who covers whose face is measured there ('hidden' below); bodies inside each other: kit3d/checktouch.mjs
  const spk = speakerAt(s.t), subj = [...groupAt(s.t), ...(spk && spk !== 'narrator' ? [spk] : [])];
  const wrong = (back, bb, fb) => isIn(subj, back) || Math.abs(bb[3] - fb[3]) < 0.06 * Math.max(1, bb[3] - bb[1]);
  const st = s.actors.filter(a => a.op > 0.5 && !WALKS[a.pose] && inFrame(a.box, 30) && !actorSpec(s.si, a.id).overlapOk && !(a.extra && a.seatOn));
  for (let i = 0; i < st.length; i++) for (let j = i + 1; j < st.length; j++) {
    if (st[i].extra && st[j].extra) continue;
    // body boxes (no hands): a hand on someone's shoulder is not one body hidden behind the other
    const A = st[i], B = st[j], Ab = A.body || A.box, Bb = B.body || B.box, ov = Math.min(Ab[2], Bb[2]) - Math.max(Ab[0], Bb[0]);
    const vov = Math.min(Ab[3], Bb[3]) - Math.max(Ab[1], Bb[1]);
    const nw = Math.min(Ab[2] - Ab[0], Bb[2] - Bb[0]);
    // someone lying is a low, wide box: measure how much of the person BEHIND is actually covered (preview2: a body
    // lying at the bully's feet counted as hiding him 100%)
    const LY = ['lie', 'sleep', 'fall', 'lieFwd', 'fallFwd'];
    if (LY.includes(A.pose) || LY.includes(B.pose)) {
      const [back, front] = Ab[3] < Bb[3] ? [A, B] : [B, A], bb = back === A ? Ab : Bb;
      if (back.extra || !isIn(subj, back)) continue;   // someone lying in front of a non-subject: depth
      const cov = Math.max(0, ov) * Math.max(0, vov) / Math.max(1, (bb[2] - bb[0]) * (bb[3] - bb[1]));
      if (cov > 0.45) add('overlap', s, back, `${back.who} is half hidden behind ${front.who} lying there (${Math.round(100 * cov)}% of the body)`);
      continue;
    }
    if (ov > 0.45 * nw && vov > 0.3 * Math.min(Ab[3] - Ab[1], Bb[3] - Bb[1])) {
      const [back, front] = Ab[3] < Bb[3] ? [A, B] : [B, A];
      if (back.extra) continue;   // a crowd extra standing behind the cast is depth, not a fault; only the cast hidden counts
      if (!wrong(back, back === A ? Ab : Bb, back === A ? Bb : Ab)) continue;
      add('overlap', s, back, `${back.who} is half hidden behind ${front.who} (${Math.round(100 * ov / nw)}% of the body)`);
    }
  }
}
// screen (1920x1080) -> world point of a layer at depth z: the inverse of player.js toScreen
const toWorld = (cam, x, y, z) => { const Zz = 1 + (cam.zoom - 1) * z, ccx = 960 + (cam.cx - 960) * z, ccy = 540 + (cam.cy - 540) * z, r = -(cam.roll || 0) * Math.PI / 180;
  const dx = x - 960, dy = y - 540; return [(dx * Math.cos(r) - dy * Math.sin(r)) / Zz + ccx, (dx * Math.sin(r) + dy * Math.cos(r)) / Zz + ccy]; };
const occOf = (si) => { const st = shotOf(si).set; return (st && typeof st === 'object' && st.items || []).filter(it => it.type === 'image' && it.ySort != null && masks[it.src]); };
const occHit = (o, cam, x, y) => { const [wx, wy] = toWorld(cam, x, y, o.z != null ? o.z : 1), M = masks[o.src];
  const u = (wx - o.x) / o.w, v = (wy - o.y) / o.h; if (u < 0 || u >= 1 || v < 0 || v >= 1) return false;
  return M.a[Math.floor(v * M.h) * M.w + Math.floor(u * M.w)] === 1; };
// drawn in front: a later layer (z), or the same layer and lower feet (player.js sorts by z, then y)
const ahead = (z, y, a) => z > a.z || (z === a.z && y > a.dy);
// a person's opaque bulk on screen: head disc + torso (arms and legs are too thin to hide a face; the kit's silhouette)
const inBody = (B, x, y) => { const [hx, hy, r] = B.hd; if ((x - hx) ** 2 + (y - hy) ** 2 < r * r) return true;
  const top = hy + 0.8 * r, bot = B.ch[1] + Math.max(0, B.ch[1] - top); return Math.abs(x - B.ch[0]) < 0.75 * r && y > top && y < bot; };
const headPts = (A) => { const [hx, hy, r] = A.hd, out = []; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const x = hx + i * r / 4, y = hy + j * r / 4; if (i * i + j * j <= 16) out.push([x, y]); } return out; };
const onScreen = ([x, y]) => x >= 0 && x < 1920 && y >= 0 && y < 1080;
for (let k = 0; k < samples.length; k++) {
  const s = samples[k], prev = samples[k - 1], next = samples[k + 1];
  if (!s.actors.length || (!s.v3 && !s.actors[0].hd)) continue; // an engine without the framing probe data
  const spk = speakerAt(s.t), subj = [...groupAt(s.t), ...(spk && spk !== 'narrator' ? [spk] : [])];
  const still = !camMoving(prev, s) && !camMoving(s, next), occ = occOf(s.si);
  for (const T of s.actors) {
    // every cast member in frame, not only the subject (c07: Zara half behind audience heads); a non-subject fails at 60%
    const isSubj = isIn(subj, T);
    if (T.op < 0.5 || T.extra || !inFrame(T.box, 30) || (!isSubj && (actorSpec(s.si, T.id).overlapOk || WALKS[T.pose]))) continue;   // walking past or out from behind a piece: an entrance, not a fault
    if (s.v3) { if (!T.hd || T.face < 0.4) continue; if (T.hid >= (isSubj ? 0.4 : 0.6)) add('hidden', s, T, `${T.who}'s face is ${Math.round(100 * T.hid)}% hidden behind ${T.hidBy.join(', ')}${T.id === spk || T.who === spk ? ' while talking' : isSubj ? ' (the shot is about them)' : ' (in frame: fully in view, or out of the shot)'}`);
      if (isSubj && still && T.hd[1] - T.hd[2] < 0.02 * 1080 && T.hd[1] > 0) add('headroom', s, T, `${T.who}'s head top is ${Math.round(T.hd[1] - T.hd[2])} px from the top of the frame (under 2%)`); continue; }
    const pts = headPts(T), vis = pts.filter(onScreen); if (vis.length < 0.4 * pts.length) continue; // off frame: crop's job
    // hidden: the speaker's / subject's head behind furniture drawn over them or another person in front
    const front = s.actors.filter(B => B !== T && B.op > 0.5 && B.hd && ahead(B.z, B.dy, T));
    const furn = occ.filter(o => ahead(o.z != null ? o.z : 1, o.ySort, T));
    const by = new Set(); let cov = 0;
    for (const [x, y] of vis) {
      const o = furn.find(o => occHit(o, s.cam, x, y)), B = o ? null : front.find(B => inBody(B, x, y));
      if (o || B) { cov++; by.add(o ? (o.src.split('/').pop().replace(/^occ_|\.png$/g, '')) : B.who); }
    }
    if (cov >= (isSubj ? 0.4 : 0.6) * vis.length) add('hidden', s, T, `${T.who}'s face is ${Math.round(100 * cov / vis.length)}% hidden behind ${[...by].join(', ')}${T.id === spk || T.who === spk ? ' while talking' : isSubj ? ' (the shot is about them)' : ' (in frame: fully in view, or out of the shot)'}`);
    // fgblock: a non-subject nearer the camera covers the subject's head and fills > 12% of the frame
    for (const B of front) {
      if (!isSubj || isIn(subj, B)) continue;
      const c = vis.filter(([x, y]) => inBody(B, x, y)).length; if (c < 0.25 * vis.length) continue;
      const [hx, hy, r] = B.hd, w = Math.max(0, Math.min(1920, hx + r) - Math.max(0, hx - r)), h = Math.max(0, Math.min(1080, B.ft[1]) - Math.max(0, hy - r));
      const area = w * h / (1920 * 1080);
      if (area > 0.12) add('fgblock', s, T, `${B.who} in the foreground covers ${T.who}'s head (${Math.round(100 * c / vis.length)}% of it; ${B.who} fills ${Math.round(100 * area)}% of the frame)`);
    }
    // headroom (warning): the top of the subject's head touches the top of the frame on a still frame
    const top = T.hd[1] - T.hd[2];
    if (isSubj && still && top < 0.02 * 1080 && top > -T.hd[2]) add('headroom', s, T, `${T.who}'s head top is ${Math.round(top)} px from the top of the frame (under 2%)`);
  }
}
// textface: on-screen words over a person's face (owner 2026-12-08 root-cause review: "TWO YEARS AGO" covered Mike's
// face). Anyone in the cast (extras too when they are the shot's subject) whose head disc is 25%+ under a text box.
for (const s of samples) {
  if (!(s.texts || []).length) continue;
  for (const T of s.actors) {
    if (T.op < 0.5 || !T.hd || (T.extra && !isIn(groupAt(s.t), T))) continue;
    const pts = headPts(T).filter(onScreen); if (pts.length < 8) continue;
    const hit = s.texts.find(x => pts.filter(([px, py]) => px >= x.box[0] && px <= x.box[2] && py >= x.box[1] && py <= x.box[3]).length >= 0.25 * pts.length);
    if (hit) add('textface', s, T, `the ${hit.type} words "${hit.text}" sit over ${T.who}'s face: move the words or the camera`);
  }
}
// readability (HyperFrames craftAudit.ts text_below_floor + layoutAudit.ts, Apache-2.0), WARNING only: on-screen words
// smaller than ~2.6% of the frame height (about 28 px type at 1080; box under 31 px) are unreadable on a phone, and
// words outside the 4% title-safe edge get cut by phone UIs.
for (const s of samples) {
  for (const x of s.texts || []) {
    if (x.age != null && (x.age < 0.6 || (x.dur && x.age > x.dur - 0.45))) continue;   // sliding in or out: not settled yet
    const h = x.box[3] - x.box[1], T = { id: 'text', who: x.type };
    if (h > 2 && h < 31) add('textsmall', s, T, `the ${x.type} words "${x.text}" are ${Math.round(h)} px tall (under ~31 px at 1080): too small on a phone`);
    if (x.box[0] < 0.04 * 1920 || x.box[2] > 0.96 * 1920 || x.box[1] < 0.04 * 1080 || x.box[3] > 0.96 * 1080)
      add('textsafe', s, T, `the ${x.type} words "${x.text}" run outside the 4% title-safe edge`);
  }
}
// camera smoothness (kit check_framing.ts jitter()): per camera shot (between cuts), the image motion of the world
// frame to frame, px at 1080 height: pan of the point under the frame centre + zoom at half the frame height.
// jitter = RMS residual of the cumulative motion against a local quadratic fit over 11 frames; accel = RMS change of the
// motion from one frame to the next. Shakes, bursts and scene transitions are deliberate and left out.
const camShots = [];
{
  const cutsAt = []; const skip = [];
  for (const sh of tl.shots) { const c = sh.camera || {};
    for (const k of c.track || []) if (k.cut) cutsAt.push(sh.start + k.t);
    for (const k of c.cuts || []) cutsAt.push(sh.start + (k.t || 0));
    for (const f of sh.fx || []) if (f.type === 'shake') skip.push([sh.start + (f.t || 0), sh.start + (f.t || 0) + (f.dur || 0.5)]);
    if (c.burst != null && c.burst !== false) { const bt = sh.start + (c.burst === true ? 0 : c.burst); skip.push([bt - 0.05, bt + (c.burstDur || 0.3) + 0.1]); }
    if (sh.transition && sh.transition !== 'cut') skip.push([sh.start, sh.start + (sh.transitionDur || 0.6)]); }
  const mot = []; // per frame pair: motion vector or null (a break)
  for (let f = 0; !V3 && f + 1 < camF.length; f++) {      // 3D: the scene camera stands or follows a smooth curve (director.js), and chapter.mjs names what is not smooth
    const [sa, ta, xa, ya, za] = camF[f], [sb, tb, xb, yb, zb] = camF[f + 1];
    const brk = sa !== sb || cutsAt.some(c => ta < c - 1e-4 && c <= tb + 1e-4) || skip.some(([a, b]) => tb > a && ta < b);
    mot.push(brk ? null : [(xa - xb) * zb, (ya - yb) * zb, 540 * (zb / za - 1)]);
  }
  // a one-frame spike with calm neighbours is a cut the keys did not name (a manual camera's jump): break there too
  const mag = v => v ? Math.hypot(...v) : 0;
  for (let i = 0; i < mot.length; i++) if (mot[i] && mag(mot[i]) > 120 && mag(mot[i - 1]) < mag(mot[i]) / 4 && mag(mot[i + 1]) < mag(mot[i]) / 4) mot[i] = null;
  const fit = (arr, i) => { const lo = Math.max(0, i - 5), hi = Math.min(arr.length, i + 6); if (hi - lo < 7) return null;
    let s0 = 0, s1 = 0, s2 = 0, s3 = 0, s4 = 0, b0 = 0, b1 = 0, b2 = 0;
    for (let k = lo; k < hi; k++) { const t = k - i, t2 = t * t; s0++; s1 += t; s2 += t2; s3 += t2 * t; s4 += t2 * t2; b0 += arr[k]; b1 += arr[k] * t; b2 += arr[k] * t2; }
    const det = m => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
    const M = [[s0, s1, s2], [s1, s2, s3], [s2, s3, s4]], B = [b0, b1, b2]; return det(M.map((r, ri) => [B[ri], r[1], r[2]])) / det(M); };
  let i = 0;
  while (i < mot.length) {
    if (!mot[i]) { i++; continue; }
    let j = i; while (j < mot.length && mot[j]) j++;
    const v = mot.slice(i, j);
    if (v.length >= 12) {
      const cum = [0, 1, 2].map(c => { let x = 0; return v.map(d => (x += d[c])); });
      let r2 = 0, nr = 0;
      for (let q = 0; q < v.length; q++) { const fs_ = cum.map(a => fit(a, q)); if (fs_.some(x => x === null)) continue; r2 += fs_.reduce((s_, x, c) => s_ + (cum[c][q] - x) ** 2, 0); nr++; }
      let a2 = 0; for (let q = 1; q < v.length; q++) a2 += v[q].reduce((s_, x, c) => s_ + (x - v[q - 1][c]) ** 2, 0);
      const r = { shot: camF[i][0] + 1, t0: camF[i][1], t1: camF[j][1], frames: v.length, speed: v.reduce((s_, d) => s_ + mag(d), 0) / v.length,
        jitter: Math.sqrt(r2 / Math.max(1, nr)), accel: Math.sqrt(a2 / (v.length - 1)) };
      r.flag = r.jitter > 1 || r.accel > 2;
      camShots.push(r);
    }
    i = j;
  }
}
// walkthrough (2026-12-08 post-mortem: a crowd extra walked straight through you in c01 L23; walkers are exempt from
// overlap, extras behind the cast are depth; 3D: kit3d/checktouch.mjs measures it on the real bodies): an extra crossing a cast member at the same depth (feet within 6% of the
// body height) reads as walking through them
for (const s of samples) {
  if (s.v3) continue;
  const cast = s.actors.filter(a => !a.extra && a.op > 0.5 && inFrame(a.box, 30));
  for (const E of s.actors.filter(a => a.extra && a.op > 0.5 && WALKS[a.pose] && inFrame(a.box, 30))) for (const C of cast) {
    const Eb = E.body || E.box, Cb = C.body || C.box, ov = Math.min(Eb[2], Cb[2]) - Math.max(Eb[0], Cb[0]);
    const h = Math.max(1, Cb[3] - Cb[1]), nw = Math.min(Eb[2] - Eb[0], Cb[2] - Cb[0]);
    if (ov > 0.35 * nw && Math.abs(Eb[3] - Cb[3]) < 0.06 * h) add('walkthru', s, C, `${E.who} (extra) walks through ${C.who}: route the walker behind or in front, or clear of them`);
  }
}
// persistence: merge runs of one (kind, actor) in consecutive samples; keep runs of 2+ samples (pops count at once)
const runs = []; const key = r => r.kind + '|' + r.id + '|' + r.si;
const byKey = {}; raw.forEach(r => (byKey[key(r)] = byKey[key(r)] || []).push(r));
const gap = step / fps * 1.5;
Object.values(byKey).forEach(list => {
  let cur = null;
  list.forEach(r => { if (cur && r.t - cur.t1 <= gap) { cur.t1 = r.t; cur.n++; } else { if (cur) runs.push(cur); cur = { kind: r.kind, who: r.who, id: r.id, shot: r.si + 1, t0: r.t, t1: r.t, n: 1, msg: r.msg }; } });
  if (cur) runs.push(cur);
});
/** 3D: WHERE TO PUT somebody whose face is covered or who stands in a piece (owner 2026-12-17: "stand beside it" cost a guess and a whole check each time).
    The nearest open floor from which the same camera sees the face past every piece and every other person, for the whole time it was covered. null = none near. */
function spotFor(id, si, t0, t1) {
  const L = samples.filter(s => s.si === si && s.t >= t0 - 0.01 && s.t <= t1 + 0.01 && s.v3 && s.stage && s.stage.proj && s.actors.some(a => a.id === id && a.u != null)); if (!L.length) return null;
  const S = L.length > 6 ? [0, 1, 2, 3, 4, 5].map(i => L[Math.round(i * (L.length - 1) / 5)]) : L, m = S[0].stage, p = m.proj, W = p.xR - p.xL, D = p.zF - p.zB, at = a => [p.xL + a.u * W, p.zB + a.w * D], HEAD = 1.35;
  const home = at(S[S.length >> 1].actors.find(a => a.id === id)), bu = 0.2 / W, bw = 0.14 / D, pieces = (m.items || []).filter(f => f.box);
  const seg = (P, Q, o) => { const dx = Q[0] - P[0], dz = Q[1] - P[1], k = Math.max(0, Math.min(1, ((o[0] - P[0]) * dx + (o[1] - P[1]) * dz) / (dx * dx + dz * dz || 1))); return [Math.hypot(P[0] + k * dx - o[0], P[1] + k * dz - o[1]), k]; };
  const clear = (q, s) => { const c = s.v3.cam, P = [c[0], c[2]]; for (let k = 0.04; k < 0.97; k += 0.03) { const x = P[0] + (q[0] - P[0]) * k, z = P[1] + (q[1] - P[1]) * k, y = c[1] + (HEAD - c[1]) * k; if (pieces.some(f => x > f.box[0] - 0.12 && x < f.box[1] + 0.12 && z > f.box[2] - 0.12 && z < f.box[3] + 0.12 && y < f.top + 0.12)) return false; }
    for (const o of s.actors) if (o.id !== id && o.op > 0.5 && o.u != null) { const [d, k] = seg(P, q, at(o)); if (d < 0.36 && k < 0.98) return false; }
    const v = [q[0] - P[0], q[1] - P[1]], n = Math.hypot(...v) * Math.hypot(c[3], c[5]) || 1; return (v[0] * c[3] + v[1] * c[5]) / n > Math.cos(Math.atan(Math.tan(c[6] * Math.PI / 360) * 16 / 9) * 0.82); };
  const free = q => { const u = (q[0] - p.xL) / W, w = (q[1] - p.zB) / D; return u > 0.05 && u < 0.95 && w > 0.04 && w < 0.98 && !(m.furniture || []).some(f => u > f.u[0] - bu && u < f.u[1] + bu && w > f.w[0] - bw && w < f.w[1] + bw) && S.every(s => s.actors.every(o => o.id === id || o.op < 0.5 || o.u == null || Math.hypot(q[0] - at(o)[0], q[1] - at(o)[1]) > 0.6)); };
  // somebody sitting goes to another seat, never to a spot on the floor: a free one first, else one a pupil of the crowd has
  const sit = S[0].actors.find(a => a.id === id).seatOn; if (sit) { const took = o => S[0].actors.find(a => a.id !== id && a.seatOn === o.id), mid = f => [(f.box[0] + f.box[1]) / 2, (f.box[2] + f.box[3]) / 2], from = pieces.find(f => f.id === sit), h0 = from ? mid(from) : home, near = f => Math.hypot(mid(f)[0] - h0[0], mid(f)[1] - h0[1]);
    const open = f => S.every(s => clear(mid(f), { ...s, actors: s.actors.filter(a => a.seatOn !== f.id) })), L2 = pieces.filter(f => f.seat && f.id !== sit && f.id.replace(/\d+$/, '') === sit.replace(/\d+$/, '') /* a chair for a chair: a sofa scene is not moved to the bed */ && !(took(f) && !took(f).extra) && near(f) < 4).sort((a, b) => (took(a) ? 3 : 0) + near(a) - (took(b) ? 3 : 0) - near(b)), f = L2.find(open); return { seat: f ? f.id : null, sit, taken: !!(f && took(f)) }; }
  for (let d = 0.15; d <= 2.2; d += 0.1) for (let k = 0; k < 24; k++) { const q = [home[0] + d * Math.cos(k * Math.PI / 12), home[1] + d * Math.sin(k * Math.PI / 12)]; if (free(q) && S.every(s => clear(q, s))) return { from: [(home[0] - p.xL) / W, (home[1] - p.zB) / D], to: [(q[0] - p.xL) / W, (q[1] - p.zB) / D], m: d }; }
  return null; }
const onMove = (id, si, t0, t1) => { const L = samples.filter(s => s.si === si && s.t >= t0 - 0.01 && s.t <= t1 + 0.01).map(s => s.actors.find(a => a.id === id)).filter(a => a && a.u != null); return { out: L.length && L.every(a => a.region === 'door' || a.u < 0.02 || a.u > 0.98 || a.w < 0.02), walk: L.length > 1 && Math.hypot(L[L.length - 1].u - L[0].u, L[L.length - 1].w - L[0].w) > 0.04 }; };
const n2 = q => `[${q[0].toFixed(2)}, ${q[1].toFixed(2)}]`, fixSpot = (who, id, shot, t0, t1) => { const mv = onMove(id, shot - 1, t0, t1); if (V3 && mv.out) return `. Fix: ${who} is still in the doorway until ${t1.toFixed(1)}s: bring them in ${(t1 - t0 + 0.2).toFixed(1)} s earlier, or cut to them later`; if (V3 && mv.walk) return `. Fix: ${who} is walking here: send the walk round it, or cut when they are past (${(t1 + 0.1).toFixed(1)}s)`; const g = V3 && spotFor(id, shot - 1, t0, t1); return g && g.sit ? (g.seat ? `. Fix: seat ${who} on ${g.seat} instead of ${g.sit}${g.taken ? ' (one of the crowd sits there: that one goes)' : ''}` : `. Fix: no other seat near that this camera sees: move what stands in front, change the camera, or leave ${who} out of this picture`) : g ? `. Fix: move ${who} from ${n2(g.from)} to ${n2(g.to)} (${g.m.toFixed(1)} m)` : V3 ? `. Fix: no open spot within 2 m that this camera sees: change the camera or move what stands in front` : ''; };
// owner 2026-12-08: warnings block like errors; a waiver needs the owner's reason (tl.waive: [{check, shot, why}])
const waive = (kind, shot) => (tl.waive || []).find(w => w.check === kind && (w.shot == null || w.shot === shot) && (w.why || '').length >= 8);
const WARN = ['textsmall', 'textsafe'];
// framing only (owner 2026-12-09: edge cuts, then "make it generic"): how the camera frames someone is never an error.
// Every framing check goes in this list: it is shown as an allowed warning, never a fail, in every episode
const FRAMING = ['crop', 'boardcrop', 'headroom'];
// notes for the draft list (owner 2026-12-09 time review: "accept what is acceptable, fail what is totally wrong"; about half
// of all fail lines in bunker c01-c06 were these, each one a fix-and-rerun loop): shown with the draft, never a fail.
// Real breakage still fails: walls, furniture, floating, facing, on the spot, mouth, touch/gap, teleport, pop, hidden, must
const NOTE = ['boardmust', 'boardface', 'boardkey', 'boardtrans', 'boardcount', 'shortshot', 'camshake', 'textsmall', 'textsafe', 'textface'];
const kept = runs.filter(r => (r.kind === 'overlap' ? r.n >= Math.round(0.8 * sps) : r.kind === 'hidden' && r.msg.includes('in frame:') ? r.n >= Math.round(0.5 * sps) : r.n >= 2) || ['pop', 'teleport', 'shortshot'].includes(r.kind)).sort((x, y) => x.t0 - y.t0);
const fails = kept.filter(r => !WARN.includes(r.kind) && !FRAMING.includes(r.kind) && !NOTE.includes(r.kind));
const warnings = kept.filter(r => WARN.includes(r.kind));
for (const r of fails) if (['hidden', 'furniture'].includes(r.kind)) r.msg += fixSpot(r.who, r.id, r.shot, r.t0, r.t1);
for (const c of camShots.filter(c => c.flag)) warnings.push({ kind: 'camshake', who: 'camera', id: 'camera', shot: c.shot, t0: c.t0, t1: c.t1, n: c.frames,
  msg: `camera not smooth: jitter ${c.jitter.toFixed(2)} px (max 1), accel ${c.accel.toFixed(2)} px/frame² (max 2); clean shots: jitter 0.15-0.8, accel 0.3-1.5` });
for (const w of warnings.splice(0)) { const wv = waive(w.kind, w.shot); if (wv) { w.msg += `  [waived: ${wv.why}]`; warnings.push(w); } else if (NOTE.includes(w.kind)) { w.msg += ' (note for the draft)'; warnings.push(w); } else fails.push(w); }
for (const r of kept.filter(r => FRAMING.includes(r.kind))) warnings.push({ ...r, msg: r.msg + ' (allowed: framing)' });
for (const r of kept.filter(r => NOTE.includes(r.kind) && !WARN.includes(r.kind))) warnings.push({ ...r, msg: r.msg + ' (note for the draft)' });
// owner-waived run fails (episode waive {gate: <kind>, where: "cXX sN", why}) show as warnings, like the others
for (const r of fails.splice(0)) { const wv = waive(r.kind, r.shot); if (wv) warnings.push({ ...r, msg: r.msg + `  [waived: ${wv.why}]` }); else fails.push(r); }
for (const m of mustRes) {
  const sh = tl.shots.findIndex((x, i) => m.t >= x.start && (i + 1 >= tl.shots.length || m.t < tl.shots[i + 1].start)) + 1;
  if (m.okN < 4) fails.push({ kind: 'must', who: m.who || m.what, id: m.target, shot: sh, t0: m.t, t1: m.t + 1.6, n: m.okN,
    msg: `"${m.word}" -> ${m.target} is not on screen while it is said (${m.okN}/21 samples; ${m.why})${V3 && m.who && / is hidden behind /.test(m.why) ? fixSpot(m.who, m.who, sh, m.t - 0.4, m.t + 1.6) : V3 && ['prop', 'item'].includes(m.kind) && /outside the picture|is hidden/.test(m.why) ? `. Fix: give it its own picture on the word: a shot at ${m.t.toFixed(1)}s with camera {"item": "${m.what}"}` : ''} [line: "${m.line}"]` });
  else if ((m.kind === 'prop' || m.kind === 'item') && m.area < 0.0012) fails.push({ kind: 'must', who: m.what, id: m.target, shot: sh, t0: m.t, t1: m.t + 1.6, n: m.okN,
    msg: `"${m.word}" -> ${m.target} is on screen but too small to read (${(m.area * 100).toFixed(2)}% of the frame): frame it closer, with camera {"item": "${m.what}"} on the word [line: "${m.line}"]` });
}
// board-moment failures (see boardRes above)
// ACT_MIN (2026-12-08 post-mortem: the c07 shove was "too small to see" in the rig wide): an action named by the line needs the doer's head at 4.5% of the frame height
const KEY_AREA = 0.006, KEY_HEAD = 0.075; // pipeline 3 card "key": the same numbers as scripts/gates/cards.py
const FACE_MIN = 0.065, BODY_MIN = 0.025, ACT_MIN = 0.045; // head diameter / frame height for a face must, and for a cast must (body actions read in a wide shot)
for (const { L, fr, ms } of boardRes) {
  const sh = fr.si + 1, S = tl.shots[fr.si] || {}, tag = `[board line ${L.n}: "${String(L.say).slice(0, 50)}"]`;
  // owner 2026-12-09: "it is not a valid rule, according to the camera anyone can be cut half due to framing": an edge
  // cut is only a warning now (shown, never a fail)
  const bf = (kind, who, msg) => { const r = { kind, who, id: who, shot: sh, t0: L.t, t1: L.t, n: 1, msg: msg + ' ' + tag }; const wv = waive(kind, sh);
    if (FRAMING.includes(kind)) { warnings.push(r); return; }
    if (NOTE.includes(kind)) { r.msg += ' (note for the draft)'; warnings.push(r); return; }
    if (wv) { r.msg += `  [waived: ${wv.why}]`; warnings.push(r); } else fails.push(r); };
  // a line can name actions in sequence ("you catch it, push it back"): only the latest one of each person that has
  // started by the board moment must hold there; earlier ones were checked at their own word by the show check
  const done = (m, i) => (L.musts || []).some((n, j) => j !== i && n.who && n.who === m.who && n.kind === m.kind && n.t > m.t && n.t <= L.t);
  (L.musts || []).forEach((m, i) => { const r = ms[i];
    if (done(m, i)) return;
    if (!r.ok) { bf('boardmust', m.who || m.what, `"${m.word}" -> ${m.target} is not true at the board moment ${L.t.toFixed(2)}s (${r.why}): time it to land by then`); return; }
    if (['face', 'cast', 'act'].includes(m.kind) && m.who) { const G = (tl.cast || {})[m.who] || {}, inG = x => G.crowd ? x.extra : (G.members || [m.who]).includes(x.who) && !x.extra;   // groups (what-if-smarter 2026-12-10)
      const a = fr.actors.filter(x => inG(x) && x.op > 0.5).sort((p, q) => ((q.hd || [0, 0, 0])[2]) - ((p.hd || [0, 0, 0])[2]))[0];
      const d = a && a.hd ? 2 * a.hd[2] / 1080 : 0, need = m.kind === 'face' ? FACE_MIN : m.kind === 'act' ? ACT_MIN : BODY_MIN;
      if (a && d < need) bf('boardface', m.who, `${m.who}'s head is ${(d * 100).toFixed(1)}% of the frame height at the board moment (need ${need * 100}% for ${m.target}): frame closer`); }
    // pipeline 3 shot card "key" (scripts/gates/cards.py; what-if-bunker c01-c03: ~15 "too small to read" board "no"s): a key
    // prop/item must be big at the board moment. A held one is judged by its holder's framing (its probe box is the hand's).
    if (m.key && (m.kind === 'prop' || m.kind === 'item')) {
      const held = /^held by /.test(r.why || '');
      if (held) { const who = r.why.slice(8), a = fr.actors.find(x => x.who === who), d = a && a.hd ? 2 * a.hd[2] / 1080 : 0;
        if (d < KEY_HEAD) bf('boardkey', m.what, `key prop "${m.word}" (${m.target}) is held by ${who}, whose head is ${(d * 100).toFixed(1)}% of the frame height: frame a medium shot or closer (>= ${KEY_HEAD * 100}%) so it reads`); }
      else if (r.area < KEY_AREA) bf('boardkey', m.what, `key ${m.kind} "${m.word}" (${m.target}) covers ${(r.area * 100).toFixed(2)}% of the frame at the board moment (a key thing needs >= ${KEY_AREA * 100}%): frame it closer`); } });
  for (const a of fr.actors) { if (a.op < 0.05) continue;
    const [l, t, r, bt] = a.box, w = r - l, inW = Math.min(r, 1920) - Math.max(l, 0);
    if (inW > 0.15 * w && inW < 0.85 * w && bt > 0 && t < 1080) bf('boardcrop', a.who, `${a.who}${a.extra ? ' (extra)' : ''} is cut by the ${l < 0 ? 'left' : 'right'} frame edge (${Math.round(100 * inW / w)}% inside): the camera frames it so (allowed)`);
    const [hx, hy, hr] = a.hd || [0, 0, 0];
    if (hr > 0 && hx > 0 && hx < 1920 && hy - hr < 1080 && hy + 0.4 * hr > 1080) bf('boardcrop', a.who, `${a.who}${a.extra ? ' (extra)' : ''}'s head is cut by the bottom edge (allowed)`); }
  if (S.transition && S.transition !== 'cut' && fr.t >= S.start && fr.t < S.start + (S.transitionDur || 0.6)) bf('boardtrans', 'camera', `the "${S.transition}" transition into shot ${sh} is still running at the board moment: use 'cut', or start the shot earlier`);
  for (const o of S.overlays || []) { if (o.type !== 'counter') continue; const ol = fr.lt - (o.t || 0), d0 = o.delay || 0, d1 = d0 + (o.dur || 1.6);
    if (ol >= d0 && ol < d1 && (o.until != null ? ol <= o.until : !(o.dur && ol > o.dur))) bf('boardcount', 'counter', `the counter is mid-roll (${o.from ?? 0} -> ${o.to}) at the board moment: settle it before ${L.t.toFixed(2)}s`); }
}
// crowd (pipeline fix 3, owner 2026-12-09: "the audience is not the same in every hall shot", "the right side is empty"):
// the middle frame of every shot; the wide shots of one room must show about the same crowd (60%+ of the fullest wide)
// and, when 6+ extras show, neither half of the frame may hold under a quarter of the other half's crowd.
if (!ONLY) { const roomOf = sh => { const it = ((sh.set || {}).items || []).find(i => i && i.plate && typeof i.src === 'string'); return it ? it.src.split('/')[1] : null; };
  const mids = tl.shots.map((sh, si) => { const ss = samples.filter(x => x.si === si); return ss.length ? { si, room: roomOf(sh), s: ss[Math.floor(ss.length / 2)] } : null; }).filter(Boolean);
  if (V3) for (let i = mids.length - 1; i >= 0; i--) { const w = samples.filter(x => x.si === mids[i].si && x.v3 && x.v3.wide); if (w.length) mids[i].s = w[w.length >> 1]; else if (mids[i].s.v3) mids.splice(i, 1); }      // 3D: only the room's own wide pictures show the whole crowd
  const per = mids.map(m => { const ex = m.s.actors.filter(a => a.extra && a.op > 0.5 && inFrame(a.box, 10)); const cx = a => (a.box[0] + a.box[2]) / 2;
    return { ...m, n: ex.length, L: ex.filter(a => cx(a) < 960).length, R: ex.filter(a => cx(a) >= 960).length, zoom: m.s.cam.zoom }; });
  if (process.env.DEBUG_CROWD) for (const p of per) console.log('crowd', p.si + 1, p.room, p.n, p.L, p.R, p.zoom.toFixed(2), p.s.actors.filter(a => a.extra).length);
  // 2026-12-14 crush: the crowd checks run after the waiver pass above, so an owner waiver never reached them; put() checks it
  const hard = (tl.pipeline || 1) >= 2, put = r => { const wv = waive(r.kind, r.shot); if (wv) warnings.push({ ...r, msg: r.msg + `  [waived: ${wv.why}]` }); else (hard ? fails : warnings).push(r); }, crowdOut = {};
  for (const room of [...new Set(per.map(p => p.room).filter(Boolean))]) {
    const rs = per.filter(p => p.room === room), zmin = Math.min(...rs.map(p => p.zoom)), wides = rs.filter(p => p.zoom <= zmin * 1.25);
    // across chapters too (the hall in c01 vs c08): every chapter leaves its fullest wide per room in build/<cid>.crowd.json
    const own = Math.max(0, ...wides.map(p => p.n)); crowdOut[room] = own;
    let full = own, fullAt = tl.chapter;
    for (const f of fs.readdirSync(path.dirname(tlp)).filter(f => f.endsWith('.crowd.json') && f !== `${tl.chapter}.crowd.json`)) {
      try { const o = JSON.parse(fs.readFileSync(path.join(path.dirname(tlp), f), 'utf8'))[room]; if (o > full) { full = o; fullAt = f.split('.')[0]; } } catch {}
    }
    if (full < 6) continue;
    for (const w of wides) {
      if (w.n < 0.6 * full) put({ kind: 'crowd', who: 'extras', id: 'extras', shot: w.si + 1, t0: w.s.t, t1: w.s.t, n: 1,
        msg: `this wide of ${room} shows ${w.n} people, the fullest wide (${fullAt}) shows ${full}: the same place keeps the same crowd (classAll / more seats)` });
      if (w.n >= 6 && !((tl.shots[w.si] || {}).crowd || {}).oneSide && Math.min(w.L, w.R) < 0.5 * Math.max(w.L, w.R)) put(   // crowd.oneSide: lined up along one fence by design (2026-12-13)
       { kind: 'crowdside', who: 'extras', id: 'extras', shot: w.si + 1, t0: w.s.t, t1: w.s.t, n: 1,
        msg: `the crowd is all on one side (${w.L} left, ${w.R} right): fill the empty half` });
    }
  }
  if (tl.chapter) fs.writeFileSync(path.join(path.dirname(tlp), `${tl.chapter}.crowd.json`), JSON.stringify(crowdOut));
}
if (ONLY) for (const A of [fails, warnings]) A.splice(0, A.length, ...A.filter(r => ONLY.includes(r.shot)));
fails.sort((x, y) => x.t0 - y.t0);
warnings.sort((x, y) => x.t0 - y.t0);
const r2 = x => Math.round(x * 100) / 100;
const noMap = [...new Set(samples.filter(s => !s.stage).map(s => s.si + 1))];
const rep = { timeline: path.basename(tlp), samples: samples.length, fails, warnings, shotsWithoutStageMap: noMap,
  camera: camShots.map(c => ({ shot: c.shot, t0: r2(c.t0), t1: r2(c.t1), frames: c.frames, speed: r2(c.speed), jitter: r2(c.jitter), accel: r2(c.accel), flag: c.flag })) };
if (!ONLY) fs.writeFileSync(tlp.replace(/\.json$/, '') + '.stagecheck.json', JSON.stringify(rep, null, 1));
const tag = tl.chapter ? tl.chapter + ': ' : '';
if (noMap.length) console.log(`  ${tag}warn  shots with no stage map (painted plate without "stage"): ${noMap.join(', ')}`);
if (camShots.length) { const md = a => [...a].sort((p, q) => p - q)[Math.floor(a.length / 2)];
  console.log(`  ${tag}camera smoothness: ${camShots.length} camera shots, median jitter ${md(camShots.map(c => c.jitter)).toFixed(2)} px (max ${Math.max(...camShots.map(c => c.jitter)).toFixed(2)}), median accel ${md(camShots.map(c => c.accel)).toFixed(2)} px/f² (max ${Math.max(...camShots.map(c => c.accel)).toFixed(2)})`); }
for (const w of warnings) console.log(`  ${tag}warn ${w.kind.padEnd(8)} shot ${w.shot} ${w.t0.toFixed(1)}-${w.t1.toFixed(1)}s  ${w.msg}`);
if (!fails.length) console.log(ONLY ? `  ${tag}QUICK CHECK clean for shots ${ONLY.join(', ')}. The chapter is NOT closed: run stagecheck without --shots once every fix is in` : `  ${tag}stagecheck PASS (${samples.length} samples)`);
for (const f of fails) console.log(`  ${tag}FAIL ${f.kind.padEnd(8)} shot ${f.shot} ${f.t0.toFixed(1)}-${f.t1.toFixed(1)}s  ${f.msg}`);
process.exit(fails.length ? 1 : 0);
