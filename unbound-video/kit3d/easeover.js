// NOBODY JUMPS (2026-12-16, the owner: movement must be smooth). Half-way through a change of pose the builder goes over from the old pose's rules (which way
// he lies, where the floor is, what the hands hold) to the new one's, in ONE frame: a whole body or an arm jumped. The shot is measured once, without drawing;
// where a body part is suddenly somewhere else (not just fast: the frame before and the frame after are both calm) the difference is laid on top and fades out.
// Method: "inertialization" (David Bollo, Gears of War, GDC 2018). What did not jump (a hand on the steel, a planted foot) stays exactly where it was.
import * as THREE from 'three';
import { reach } from 'http://local/kit3d/moves.js';
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), smooth = u => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); };
const ENDS = ['head', 'hand1', 'hand-1', 'an1', 'an-1'], SEE = ['hips', ...ENDS], LIM = { hips: 0.045, head: 0.045, hand1: 0.12, 'hand-1': 0.12, an1: 0.1, 'an-1': 0.1 };      // metres for one frame, over what the movement itself does
const LOW = ['hips', 'head', 'el1', 'el-1', 'hand1', 'hand-1'];      // what may not sink into the ground while somebody lying or getting up is eased over
const chains = new WeakMap(); function chain(g) { if (!chains.has(g)) { const S = new Set([g.root]); for (const k of ENDS) for (let o = g[k]; o && o !== g.root.parent; o = o.parent) S.add(o); chains.set(g, [...S]); } return chains.get(g); }
const shot1 = q => { const g = q.R.rig; return { seen: g.root.visible, w: SEE.map(k => g[k].getWorldPosition(V())), q: chain(g).map(o => o.quaternion.clone()), p: g.root.position.clone(), h: g.hips.position.clone(), air: flying(q) }; };
/** on a planned flight (acting `air`, 2026-12-22): the path is already one smooth curve; easing its launch as a jump held the stone man back for 8 frames, then he caught up in one (NOT SMOOTH 11.6 m/s) */
const flying = q => { const K = q.a.air; return !!(K && K.length > 1 && q.t >= K[0][0] - 0.1 && q.t <= K[K.length - 1][0] + 0.1); };
/** how he was already moving (the calmer of the frames before and after): the blend goes on at that speed. Without it a runner stood still for one frame (2026-12-16) */
const go = (z, a, b, y, k) => [z && z.seen ? a[k].clone().sub(z[k]) : null, y && y.seen ? y[k].clone().sub(b[k]) : null].filter(Boolean).sort((m, n) => m.length() - n.length())[0] || V();
const turn = (...two) => two.filter(Boolean).map(([m, n]) => m.clone().invert().multiply(n)).sort((m, n) => Math.abs(n.w) - Math.abs(m.w))[0] || Q();
export function makeEase({ pose, stepTo }) {
  const done = new Map();
  /** every sudden move in the shot: who -> [{ f, n, off, still }] */
  async function measure(si, f0, f1) { const T = new Map(), out = new Map(); for (let f = f0; f <= f1; f++) { const { on } = await pose(f, si); for (const q of on) { if (q.a.extra || q.R.rig.dog) continue; if (!T.has(q.A.id)) T.set(q.A.id, new Map()); T.get(q.A.id).set(f, shot1(q)); } }
    for (const [id, M] of T) { const L = [], P = new Map(); for (let f = f0 + 1; f <= f1; f++) { const a = M.get(f - 1), b = M.get(f), z = M.get(f - 2), y = M.get(f + 1); if (!a || !b || !a.seen || !b.seen || a.air || b.air) continue;
        const pop = SEE.map((k, i) => { const d = b.w[i].clone().sub(a.w[i]), v = [z && z.seen ? a.w[i].clone().sub(z.w[i]) : null, y && y.seen ? y.w[i].clone().sub(b.w[i]) : null].filter(Boolean); if (!v.length) return 0; return Math.min(...v.map(x => d.distanceTo(x)), d.distanceTo(v.reduce((s, x) => s.add(x), V()).divideScalar(v.length))); });
        if (SEE.some((k, i) => pop[i] > LIM[k])) P.set(f, pop); }
      for (const [f, pop] of P) { const a = M.get(f - 1), b = M.get(f), z = P.has(f - 1) ? null : M.get(f - 2), y = P.has(f + 1) ? null : M.get(f + 1), big = Math.max(...pop);      // a neighbour that jumps too says nothing about his speed
        L.push({ f, n: Math.round(Math.min(13, 7 + big * 12)), big, q: a.q.map((x, i) => b.q[i].clone().invert().multiply(x).multiply(turn(z && z.seen ? [z.q[i], x] : null, y && y.seen ? [b.q[i], y.q[i]] : null))), p: a.p.clone().add(go(z, a, b, y, 'p')).sub(b.p), h: a.h.clone().add(go(z, a, b, y, 'h')).sub(b.h), still: ENDS.filter(k => pop[SEE.indexOf(k)] < 0.025) }); }
      if (L.length) out.set(id, L); } return out; }
  const of = (si, f0, f1) => { if (!done.has(si)) done.set(si, measure(si, f0, f1)); return done.get(si); };
  function lay(on, f, E) { for (const q of on) { const L = (E.get(q.A.id) || []).filter(e => f >= e.f && f < e.f + e.n); if (!L.length) continue; const g = q.R.rig, C = chain(g), S = q.R.state.S, up0 = LOW.map(k => g[k].getWorldPosition(V()).y), keep = ENDS.filter(k => k !== 'head' && L.every(e => e.still.includes(k))).map(k => [k, g[k].getWorldPosition(V())]);
      for (const e of [...L].reverse()) { /* the newest first: a turn is only undone in the opposite order (2026-12-22: three jumps in a row threw a man who got up off the ground sideways for one frame) */ const w = 1 - smooth((f - e.f + 1) / (e.n + 1)); C.forEach((o, i) => o.quaternion.multiply(Q().slerp(e.q[i], w))); g.root.position.addScaledVector(e.p, w); g.hips.position.addScaledVector(e.h, w); }
      g.root.updateMatrixWorld(true);
      /* half-way between two ways of lying an elbow went 14 cm under the ground and the hand lay there without its arm (2026-12-22): the body is lifted by as much as its lowest part is missing, never higher than that part was before */
      const gr = q.R.state.pos.y, sunk = Math.max(0, ...LOW.map((k, i) => Math.min(up0[i], gr + 0.08) - g[k].getWorldPosition(V()).y)); if (sunk > 0.005) { g.root.position.y += sunk; g.root.updateMatrixWorld(true); }
      for (const [k, to] of keep) { const s = k.endsWith('-1') ? -1 : 1; if (k.startsWith('hand')) reach(g, s, to, 1); else stepTo(g, s, to); }
      const h = g.head.getWorldPosition(V()), d = h.clone().sub(q.R.head); q.R.head.copy(h); if (q.R.mouthAt !== q.R.head) q.R.mouthAt.add(d); } }
  return { of, lay, done };
}
