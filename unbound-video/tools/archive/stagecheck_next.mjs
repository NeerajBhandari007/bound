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
//   crop       someone cut by the side or top frame edge on a still frame (only the bottom may crop)
//   speaker    someone talking while out of frame
//   mouth      a mouth moving while the words are not theirs (narration, or someone else's line)
//   facing     a listener standing still with their back to whoever is talking (0.5 s into the line), or a speaker
//              standing still with their back to the person they talk to (tl.lines: [speaker, start, end, addressee])
//   overlap    two people standing still with one half hidden behind the other for 0.8 s+ (owner 2026-12-07: the guard
//              stood inside the teacher). "overlapOk": true on an actor allows it.
//   shortshot  two cuts less than 1.5 s apart
//   board*     at each board still time (<timeline>.boardtimes.json): boardmust (a must not true yet), boardface (head
//              too small for a face/act/cast must), boardcrop (anyone incl. extras cut by a side edge, or a head by the
//              bottom), boardtrans (a transition still running), boardcount (a counter mid-roll)
//   gap        a touch that does not touch (owner 2026-12-08: "why is there a gap between the MC and the machine, I saw
//              this while tripping too"): while a contact holds, the touching points (hand on the machine's face, the
//              tripper's foot on the faller's shin) are more than 0.1 body heights apart
//   nopos      someone on screen whose position is not a number (it hides them from every other check)
//   touch      a catch / push / shove / give with nothing to touch, or a trip nobody falls over ("contact" missing)
//   textface   on-screen words (title, stamp, counter...) over anyone's face (labels excepted)
//   hidden     the speaker's / the shot's subject's face is 40%+ covered by furniture drawn in front (3D-room occluder
//              cut-outs, by their alpha) or by another person in front (head + torso) (kit check_framing.ts OCCL)
//   fgblock    a non-subject nearer the camera covers 25%+ of the subject's head and fills > 12% of the frame (kit FGBLOCK)
//   headroom   WARNING only: the top of a visible subject's head within 2% of the frame top on a still frame (kit HEADROOM)
//   camshake   WARNING only: per camera shot, jitter > 1 px or accel > 2 px/frame² at 1080 (kit jitter(); clean
//              reference shots measure jitter 0.15-0.8, accel 0.3-1.5). All shots are listed in the report's "camera".
// The subject = the speaker + the camera's group (camplan's camera.why, or a manual camera's on/focus). Extras (seated
// students) are never checked as subjects but do count as people in front.
// A defect counts only when it lasts 2 samples (0.2 s) (vanshs22: persistence before it counts).
// Writes <timeline>.stagecheck.json and exits 1 when anything fails.
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL, fileURLToPath } from 'node:url';
const [eng, tlp, sps0] = process.argv.slice(2); const sps = Number(sps0 || 10);
const tl = JSON.parse(fs.readFileSync(tlp, 'utf8')); const fps = tl.fps || 30; const step = Math.max(1, Math.round(fps / sps));
const { chromium } = await import(pathToFileURL(path.join(eng, 'node_modules/playwright/index.mjs')).href);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
await p.goto(pathToFileURL(path.join(eng, 'player.html')).href); await p.waitForFunction('window.UNBOUND_READY===true');
await p.evaluate(async t => { await window.loadTimeline(t); }, tl);
const nFrames = Math.floor((tl.duration || tl.shots[tl.shots.length - 1].end) * fps);
const frames = []; for (let f = 0; f < nFrames; f += step) frames.push(f);
const samples = [];
for (let i = 0; i < frames.length; i += 200) samples.push(...await p.evaluate(fs_ => fs_.map(f => window.probeFrame(f)), frames.slice(i, i + 200)));
// the camera on EVERY frame (camera smoothness, below): ~2 ms a frame
const camF = [];
for (let f0 = 0; f0 < nFrames; f0 += 600) camF.push(...await p.evaluate(([a, n]) => { const o = []; for (let f = a; f < a + n; f++) { const s = window.probeFrame(f); o.push([s.si, s.t, s.cam.cx, s.cam.cy, s.cam.zoom]); } return o; }, [f0, Math.min(600, nFrames - f0)]));
// alpha masks of the furniture cut-outs that are drawn over people (3D rooms: room.json occluders), for 'hidden'
const occSrc = [...new Set(tl.shots.flatMap(sh => (typeof sh.set === 'object' && sh.set && sh.set.items || []).filter(it => it.type === 'image' && it.ySort != null).map(it => it.src)))];
const masks = {};
for (const src of occSrc) {
  const im = (tl.images || {})[src]; if (!im || !im.url) continue;
  let fp; try { fp = fileURLToPath(im.url); } catch { continue; } if (!fs.existsSync(fp)) continue;
  const url = 'data:image/png;base64,' + fs.readFileSync(fp).toString('base64');
  masks[src] = await p.evaluate(async (url) => { const I = new Image(); I.src = url; await I.decode();
    const k = Math.min(1, 256 / Math.max(I.naturalWidth, I.naturalHeight)), w = Math.max(1, Math.round(I.naturalWidth * k)), h = Math.max(1, Math.round(I.naturalHeight * k));
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(I, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h).data, a = []; for (let i = 3; i < d.length; i += 4) a.push(d[i] > 128 ? 1 : 0); return { w, h, a }; }, url);
}
// show check (gate 2): every "see" target of the show table on screen while its word is spoken (-0.4..+1.6 s, 0.4 s+)
const mustRes = [];
for (const m of tl.musts || []) {
  const fr = []; for (let k = -4; k <= 16; k++) { const f = Math.round((m.t + k / 10) * fps); if (f >= 0 && f < nFrames) fr.push(f); }
  const rs = await p.evaluate(([fs_, mm]) => fs_.map(f => window.probeMust(f, mm)), [fr, m]);
  const okN = rs.filter(r => r.ok).length, area = Math.max(0, ...rs.filter(r => r.ok).map(r => r.area));
  const why = (rs.find(r => !r.ok) || {}).why || '';
  mustRes.push({ ...m, okN, area, why });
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

const WALKS = { walk: [0.2, 1.8], sneak: [0.08, 1.0], run: [0.6, 5] };
const MOVING_OK = /fly|float|jump|fall|swim|dive|ride|drive|sit|lie|crawl|spin|dance|custom/;
const shotOf = (si) => tl.shots[si] || {};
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
    if (vis && a.z === 1 && a.region === 'wall') add('wall', s, a, `${a.who} stands in or walks through a wall (u ${a.u == null ? '?' : a.u.toFixed(2)}, w ${a.w == null ? '?' : a.w.toFixed(2)}); come and go through a door or off the open floor`);
    if (vis && a.z === 1 && a.region === 'furniture' && !spec.under && a.seatOn !== a.furniture) add('furniture', s, a, `${a.who} stands in or walks through the ${a.furniture} (u ${a.u.toFixed(2)}, w ${a.w.toFixed(2)}); stand beside it or walk around it`);
    if (vis && a.region === 'sky') add('floor', s, a, `${a.who}'s feet are above the ground line (floating)`);
    // sitting on nothing (owner 2026-12-08: "the brother is sitting in the air, not on the bed"): a story character in a
    // sit pose must be seated ON a piece of furniture ("seatOn", the hips on its top); extras use their class seats
    if (vis && !a.extra && /^sit/.test(String(a.pose)) && !a.seatOn) add('air', s, a, `${a.who} sits on nothing (pose ${a.pose}): seat them ON a bed / chair / bench ("seatOn": furniture id) or stand them`);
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
      if (W && vis && bh < W[0]) add('onspot', s, a, `${a.who} is in a ${a.pose} pose but moves ${bh.toFixed(2)} body heights/s: walking on the spot`);
      else if (!W && vis && bh > 0.3 && !MOVING_OK.test(a.pose) && !spec.glide && !a.snapping && !pa.snapping && pa.pose === a.pose && !WALKS[pa.pose]) add('glide', s, a, `${a.who} slides ${bh.toFixed(2)} body heights/s in a ${a.pose} pose (no walk)`);
    }
    const na = next && next.actors.find(q => q.id === a.id);
    if (next && !na && vis && fullyIn(a.box) && !['fade', 'poof', 'left', 'right'].includes(spec.exit) && a.region !== 'door') add('pop', s, a, `${a.who} vanishes inside the frame`);
  }
}
// camera checks (staging plan step 6/7): crops on a still frame, a speaker out of frame on their line, cuts too close
const camMoving = (a, b) => b && a && (Math.abs(a.cam.zoom - b.cam.zoom) / a.cam.zoom > 0.006 || Math.hypot(a.cam.cx - b.cam.cx, a.cam.cy - b.cam.cy) > 3);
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
for (let i = 1; i < cutTimes.length; i++) if (cutTimes[i] - cutTimes[i - 1] < 1.45) raw.push({ kind: 'shortshot', id: 'camera', who: 'camera', t: cutTimes[i], si: samples.find(s => s.t >= cutTimes[i]).si, msg: `a shot of ${(cutTimes[i] - cutTimes[i - 1]).toFixed(2)} s (cut at ${cutTimes[i - 1].toFixed(2)} s, again at ${cutTimes[i].toFixed(2)} s; minimum 1.5 s)` });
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
  // extras count too (owner 2026-12-08 root-cause review: the crowd overlapped the cast in c03/c06); two extras in a
  // crowd may overlap each other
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
      if (back.extra) continue;
      const cov = Math.max(0, ov) * Math.max(0, vov) / Math.max(1, (bb[2] - bb[0]) * (bb[3] - bb[1]));
      if (cov > 0.45) add('overlap', s, back, `${back.who} is half hidden behind ${front.who} lying there (${Math.round(100 * cov)}% of the body)`);
      continue;
    }
    if (ov > 0.45 * nw && vov > 0.3 * Math.min(Ab[3] - Ab[1], Bb[3] - Bb[1])) {
      const [back, front] = Ab[3] < Bb[3] ? [A, B] : [B, A];
      if (back.extra) continue;   // a crowd extra standing behind the cast is depth, not a fault; only the cast hidden counts
      add('overlap', s, back, `${back.who} is half hidden behind ${front.who} (${Math.round(100 * ov / nw)}% of the body)`);
    }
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
  if (!s.actors.length || !s.actors[0].hd) continue; // an engine without the framing probe data
  const spk = speakerAt(s.t), subj = [...groupAt(s.t), ...(spk && spk !== 'narrator' ? [spk] : [])];
  const still = !camMoving(prev, s) && !camMoving(s, next), occ = occOf(s.si);
  for (const T of s.actors) {
    // every cast member in frame, not only the subject (c07: Zara half behind audience heads); a non-subject fails at 60%
    const isSubj = isIn(subj, T);
    if (T.op < 0.5 || T.extra || !inFrame(T.box, 30) || (!isSubj && (actorSpec(s.si, T.id).overlapOk || WALKS[T.pose]))) continue;   // walking past or out from behind a piece: an entrance, not a fault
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
  for (let f = 0; f + 1 < camF.length; f++) {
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
// overlap, extras behind the cast are depth): an extra crossing a cast member at the same depth (feet within 6% of the
// body height) reads as walking through them
for (const s of samples) {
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
// owner 2026-12-08: warnings block like errors; a waiver needs the owner's reason (tl.waive: [{check, shot, why}])
const waive = (kind, shot) => (tl.waive || []).find(w => w.check === kind && (w.shot == null || w.shot === shot) && (w.why || '').length >= 8);
const WARN = [];
const kept = runs.filter(r => r.kind !== 'headroom').filter(r => (r.kind === 'overlap' ? r.n >= Math.round(0.8 * sps) : r.kind === 'hidden' && r.msg.includes('in frame:') ? r.n >= Math.round(0.5 * sps) : r.n >= 2) || ['pop', 'teleport', 'shortshot'].includes(r.kind)).sort((x, y) => x.t0 - y.t0);
const fails = kept.filter(r => !WARN.includes(r.kind));
const warnings = kept.filter(r => WARN.includes(r.kind));
for (const c of camShots.filter(c => c.flag)) warnings.push({ kind: 'camshake', who: 'camera', id: 'camera', shot: c.shot, t0: c.t0, t1: c.t1, n: c.frames,
  msg: `camera not smooth: jitter ${c.jitter.toFixed(2)} px (max 1), accel ${c.accel.toFixed(2)} px/frame² (max 2); clean shots: jitter 0.15-0.8, accel 0.3-1.5` });
for (const w of warnings.splice(0)) { const wv = waive(w.kind, w.shot); if (wv) { w.msg += `  [waived: ${wv.why}]`; warnings.push(w); } else fails.push(w); }
for (const r of runs.filter(r => r.kind === 'headroom' && r.n >= 2)) { const wv = waive('headroom', r.shot); if (wv) warnings.push({ ...r, msg: r.msg + `  [waived: ${wv.why}]` }); else fails.push(r); }
for (const m of mustRes) {
  const sh = tl.shots.findIndex((x, i) => m.t >= x.start && (i + 1 >= tl.shots.length || m.t < tl.shots[i + 1].start)) + 1;
  if (m.okN < 4) fails.push({ kind: 'must', who: m.who || m.what, id: m.target, shot: sh, t0: m.t, t1: m.t + 1.6, n: m.okN,
    msg: `"${m.word}" -> ${m.target} is not on screen while it is said (${m.okN}/21 samples; ${m.why}) [line: "${m.line}"]` });
  else if ((m.kind === 'prop' || m.kind === 'item') && m.area < 0.0012) fails.push({ kind: 'must', who: m.what, id: m.target, shot: sh, t0: m.t, t1: m.t + 1.6, n: m.okN,
    msg: `"${m.word}" -> ${m.target} is on screen but too small to read (${(m.area * 100).toFixed(2)}% of the frame): frame it closer [line: "${m.line}"]` });
}
// board-moment failures (see boardRes above)
// ACT_MIN (2026-12-08 post-mortem: the c07 shove was "too small to see" in the rig wide): an action named by the line needs the doer's head at 4.5% of the frame height
const FACE_MIN = 0.065, BODY_MIN = 0.025, ACT_MIN = 0.045; // head diameter / frame height for a face must, and for a cast must (body actions read in a wide shot)
for (const { L, fr, ms } of boardRes) {
  const sh = fr.si + 1, S = tl.shots[fr.si] || {}, tag = `[board line ${L.n}: "${String(L.say).slice(0, 50)}"]`;
  const bf = (kind, who, msg) => { const r = { kind, who, id: who, shot: sh, t0: L.t, t1: L.t, n: 1, msg: msg + ' ' + tag }; const wv = waive(kind, sh);
    if (wv) { r.msg += `  [waived: ${wv.why}]`; warnings.push(r); } else fails.push(r); };
  // a line can name actions in sequence ("you catch it, push it back"): only the latest one of each person that has
  // started by the board moment must hold there; earlier ones were checked at their own word by the show check
  const done = (m, i) => (L.musts || []).some((n, j) => j !== i && n.who && n.who === m.who && n.kind === m.kind && n.t > m.t && n.t <= L.t);
  (L.musts || []).forEach((m, i) => { const r = ms[i];
    if (done(m, i)) return;
    if (!r.ok) { bf('boardmust', m.who || m.what, `"${m.word}" -> ${m.target} is not true at the board moment ${L.t.toFixed(2)}s (${r.why}): time it to land by then`); return; }
    if (['face', 'cast', 'act'].includes(m.kind) && m.who) { const a = fr.actors.find(x => x.who === m.who && !x.extra && x.op > 0.5);
      const d = a && a.hd ? 2 * a.hd[2] / 1080 : 0, need = m.kind === 'face' ? FACE_MIN : m.kind === 'act' ? ACT_MIN : BODY_MIN;
      if (a && d < need) bf('boardface', m.who, `${m.who}'s head is ${(d * 100).toFixed(1)}% of the frame height at the board moment (need ${need * 100}% for ${m.target}): frame closer`); } });
  for (const a of fr.actors) { if (a.op < 0.05) continue;
    const [l, t, r, bt] = a.box, w = r - l, inW = Math.min(r, 1920) - Math.max(l, 0);
    if (inW > 0.15 * w && inW < 0.85 * w && bt > 0 && t < 1080) bf('boardcrop', a.who, `${a.who}${a.extra ? ' (extra)' : ''} is cut by the ${l < 0 ? 'left' : 'right'} frame edge (${Math.round(100 * inW / w)}% inside): fully in or fully out`);
    const [hx, hy, hr] = a.hd || [0, 0, 0];
    if (hr > 0 && hx > 0 && hx < 1920 && hy - hr < 1080 && hy + 0.4 * hr > 1080) bf('boardcrop', a.who, `${a.who}${a.extra ? ' (extra)' : ''}'s head is cut by the bottom edge: fully in or fully out`); }
  if (S.transition && S.transition !== 'cut' && fr.t >= S.start && fr.t < S.start + (S.transitionDur || 0.6)) bf('boardtrans', 'camera', `the "${S.transition}" transition into shot ${sh} is still running at the board moment: use 'cut', or start the shot earlier`);
  for (const o of S.overlays || []) { if (o.type !== 'counter') continue; const ol = fr.lt - (o.t || 0), d0 = o.delay || 0, d1 = d0 + (o.dur || 1.6);
    if (ol >= d0 && ol < d1 && (o.until != null ? ol <= o.until : !(o.dur && ol > o.dur))) bf('boardcount', 'counter', `the counter is mid-roll (${o.from ?? 0} -> ${o.to}) at the board moment: settle it before ${L.t.toFixed(2)}s`); }
}
fails.sort((x, y) => x.t0 - y.t0);
warnings.sort((x, y) => x.t0 - y.t0);
const r2 = x => Math.round(x * 100) / 100;
const noMap = [...new Set(samples.filter(s => !s.stage).map(s => s.si + 1))];
const rep = { timeline: path.basename(tlp), samples: samples.length, fails, warnings, shotsWithoutStageMap: noMap,
  camera: camShots.map(c => ({ shot: c.shot, t0: r2(c.t0), t1: r2(c.t1), frames: c.frames, speed: r2(c.speed), jitter: r2(c.jitter), accel: r2(c.accel), flag: c.flag })) };
fs.writeFileSync(tlp.replace(/\.json$/, '') + '.stagecheck.json', JSON.stringify(rep, null, 1));
const tag = tl.chapter ? tl.chapter + ': ' : '';
if (noMap.length) console.log(`  ${tag}warn  shots with no stage map (painted plate without "stage"): ${noMap.join(', ')}`);
if (camShots.length) { const md = a => [...a].sort((p, q) => p - q)[Math.floor(a.length / 2)];
  console.log(`  ${tag}camera smoothness: ${camShots.length} camera shots, median jitter ${md(camShots.map(c => c.jitter)).toFixed(2)} px (max ${Math.max(...camShots.map(c => c.jitter)).toFixed(2)}), median accel ${md(camShots.map(c => c.accel)).toFixed(2)} px/f² (max ${Math.max(...camShots.map(c => c.accel)).toFixed(2)})`); }
for (const w of warnings) console.log(`  ${tag}warn ${w.kind.padEnd(8)} shot ${w.shot} ${w.t0.toFixed(1)}-${w.t1.toFixed(1)}s  ${w.msg}`);
if (!fails.length) console.log(`  ${tag}stagecheck PASS (${samples.length} samples)`);
for (const f of fails) console.log(`  ${tag}FAIL ${f.kind.padEnd(8)} shot ${f.shot} ${f.t0.toFixed(1)}-${f.t1.toFixed(1)}s  ${f.msg}`);
process.exit(fails.length ? 1 : 0);
