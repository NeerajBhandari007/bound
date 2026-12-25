// MOVES (2026-12-15): fits ready-made body animations onto our characters. A source is a glb with named joints; every
// frame is read as "which way does each limb point", so a different body size or rest pose does not matter. Feet are placed
// by leg bending (IK) from the source's foot positions scaled to our leg length, so they stay on the floor.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'; import { BVHLoader } from 'three/addons/loaders/BVHLoader.js';
import { PART } from 'http://local/kit3d/mike3d.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// stoop = degrees the library's body tips forward (chest, head) even when it just stands: taken out of every move, because our
// big head makes it look bent (owner 2026-12-15). What is left is the move's own lean (a run, sitting down).
// joint names per library; turn = degrees that bring its front to +z
export const SOURCES = {
  ual: { turn: 0, stoop: [14, 12.6], hips: 'DEF-hips', chest: 'DEF-spine.003', neck: 'DEF-neck', head: 'DEF-head', L: { sh: 'DEF-upper_arm.L', el: 'DEF-forearm.L', ha: 'DEF-hand.L', hip: 'DEF-thigh.L', kn: 'DEF-shin.L', an: 'DEF-foot.L', toe: 'DEF-toe.L' } },
  ual2: { turn: 0, stoop: [14, 12.6], hips: 'pelvis', chest: 'spine_03', neck: 'neck_01', head: 'Head', L: { sh: 'upperarm_l', el: 'lowerarm_l', ha: 'hand_l', hip: 'thigh_l', kn: 'calf_l', an: 'foot_l', toe: 'ball_l' } },
  kaykit: { turn: 0, stoop: [0, 0], hips: 'hips', chest: 'chest', neck: 'head', head: 'head', L: { sh: 'upperarm.l', el: 'lowerarm.l', ha: 'hand.l', hip: 'upperleg.l', kn: 'lowerleg.l', an: 'foot.l', toe: 'toes.l' } },
  // recorded from real people (Carnegie Mellon, free for any use): one .bvh file per move in a folder; kit3d/getmove.py fetches them
  cmu: { turn: 0, stoop: [0, 0], hips: 'Hips', chest: 'Spine1', neck: 'Neck1', head: 'Head', L: { sh: 'LeftArm', el: 'LeftForeArm', ha: 'LeftHand', hip: 'LeftUpLeg', kn: 'LeftLeg', an: 'LeftFoot', toe: 'LeftToeBase' } },
  bonedry: { turn: -90, stoop: [0, 0], hips: 'pelvis', chest: 'chest', neck: 'chest', head: 'head', L: { sh: 'upper_arm_L', el: 'forearm_L', ha: null, hip: 'thigh_L', kn: 'shin_L', an: 'foot_L', toe: null } },
};
const clean = n => n.replace(/[.\s:[\]]/g, '');   // three.js strips these from joint names

/** only = a Set of clip names: read just those */
export async function loadMoves(url, kind, only) {
  if (url.endsWith('/')) { const all = {}; for (const n of only) { const r = await fetch(url + n + '.bvh'); if (!r.ok) throw new Error(`move file ${n}.bvh is not in ${url}`); const { skeleton, clip } = new BVHLoader().parse(await r.text()), top = new THREE.Group(); top.add(skeleton.bones[0]); clip.name = n; all[n] = straighten((await readMoves({ scene: top, animations: [clip] }, kind, null))[n]); } return all; }
  return readMoves(await new GLTFLoader().loadAsync(url), kind, only); }
/** a recording starts with arms out (a T) and may face anywhere: the T goes, the first real moment faces front at the middle */
function straighten(c) { c.F = c.F.slice(3); c.dur -= 0.1; const f0 = c.F[0], z = V(0, 0, 1).applyQuaternion(f0.hq), R = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), -Math.atan2(z.x, z.z)), h = f0.hips.clone().setY(0), low = c.F.flatMap(f => [f[1].ankY, f[-1].ankY]).sort((a, b) => a - b), fl = low[Math.floor(low.length * 0.03)] /* its floor = where the feet stand */; for (const f of c.F) { for (const s of [1, -1]) f[s].ankY -= fl; f.hips.sub(h).applyQuaternion(R); for (const q of ['hq', 'cq', 'dq']) f[q].premultiply(R); for (const s of [1, -1]) { for (const v of ['up', 'fo', 'foot', 'knee']) f[s][v].applyQuaternion(R); f[s].fq.premultiply(R); } } return c; }
async function readMoves(g, kind, only) {
  const S = SOURCES[kind], node = {}; g.scene.traverse(o => { if (o.name && !node[clean(o.name)]) node[clean(o.name)] = o; });
  const get = n => n ? node[clean(n)] : null, side = s => Object.fromEntries(Object.entries(S.L).map(([k, n]) => [k, n ? get(s > 0 ? n : n.replace(/^Left/, 'Right').replace(/([._])L$/, '$1R').replace(/([._])l$/, '$1r')) : null]));
  const J = { hips: get(S.hips), chest: get(S.chest), neck: get(S.neck), head: get(S.head), 1: side(1), '-1': side(-1) };
  for (const [k, v] of Object.entries(J)) if (!v || (v.hip === null)) throw new Error('joint missing: ' + k);
  const turn = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), S.turn * Math.PI / 180), top = g.scene; top.updateMatrixWorld(true);
  const pos = o => o.getWorldPosition(V()).applyQuaternion(turn), quat = o => turn.clone().multiply(o.getWorldQuaternion(new THREE.Quaternion()));
  const un = S.stoop.map(d => new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -d * Math.PI / 180));
  const rest = { hipsQ: quat(J.hips).invert(), chestQ: quat(J.chest).invert(), headQ: quat(J.head).invert() };
  const leg = pos(J[1].hip).distanceTo(pos(J[1].kn)) + pos(J[1].kn).distanceTo(pos(J[1].an)), k = (PART.L1 + PART.L2) / leg, ankleRest = Math.min(pos(J[1].an).y, pos(J[-1].an).y);
  const footRest = {}, handRest = {};
  for (const s of [1, -1]) { footRest[s] = quat(J[s].an).invert(); handRest[s] = { q: quat(J[s].el).invert(), d: pos(J[s].el).sub(pos(J[s].sh)).normalize() }; }
  const clips = {};
  for (const a of g.animations) { if (only && !only.has(a.name)) continue;
    const mixer = new THREE.AnimationMixer(top), act = mixer.clipAction(a); act.play();
    const N = Math.max(2, Math.round(a.duration * 30)), F = [];
    for (let i = 0; i <= N; i++) {
      mixer.setTime(Math.min(a.duration - 1e-4, a.duration * i / N)); top.updateMatrixWorld(true);
      const hq = quat(J.hips).multiply(rest.hipsQ), f = { hips: pos(J.hips).multiplyScalar(k), hq, cq: un[0].clone().multiply(quat(J.chest).multiply(rest.chestQ)), dq: un[1].clone().multiply(quat(J.head).multiply(rest.headQ)) };
      for (const s of [1, -1]) { const j = J[s], sh = pos(j.sh), el = pos(j.el), ha = j.ha ? pos(j.ha) : el.clone().add(handRest[s].d.clone().applyQuaternion(quat(j.el).multiply(handRest[s].q)));
        const hip = pos(j.hip), kn = pos(j.kn), an = pos(j.an);
        f[s] = { up: el.clone().sub(sh).normalize(), fo: ha.sub(el).normalize(), foot: an.clone().sub(hip).multiplyScalar(k), ankY: (an.y - ankleRest) * k, knee: kn.sub(hip).normalize(), fq: quat(j.an).multiply(footRest[s]) }; }
      F.push(f);
    }
    act.stop(); mixer.uncacheRoot(top); clips[a.name] = { name: a.name, dur: a.duration, F };
  }
  return clips;
}

const _x = V(1, 0, 0), _m = new THREE.Matrix4();
// a limb that hangs down -y and bends round its own x: turn it to point along d, with its bend side towards `bend`
function aim(d, bend, sign) { const y = d.clone().negate(); let x = V().crossVectors(y, bend).multiplyScalar(sign); if (x.lengthSq() < 1e-5) x = _x.clone(); x.normalize(); const z = V().crossVectors(x, y).normalize(); return new THREE.Quaternion().setFromRotationMatrix(_m.makeBasis(x, y, z)); }
const lerpF = (A, B, u) => { const o = { hips: A.hips.clone().lerp(B.hips, u), hq: A.hq.clone().slerp(B.hq, u), cq: A.cq.clone().slerp(B.cq, u), dq: A.dq.clone().slerp(B.dq, u) };
  for (const s of [1, -1]) { const a = A[s], b = B[s]; o[s] = { up: arc(a.up, b.up, u), fo: arc(a.fo, b.fo, u), foot: a.foot.clone().lerp(b.foot, u), ankY: a.ankY + (b.ankY - a.ankY) * u, knee: a.knee.clone().lerp(b.knee, u).normalize(), fq: a.fq.clone().slerp(b.fq, u) }; } return o; };
export function frameAt(c, t, loop = true) { const N = c.F.length - 1; let x = t / c.dur * N; x = loop ? ((x % N) + N) % N : Math.min(N, Math.max(0, x)); const i = Math.min(N - 1, Math.floor(x)); return lerpF(c.F[i], c.F[i + 1], x - i); }
/** blend between two moments (a walk into a stop, a stop into a sit) */
export const blend = (a, b, u) => u <= 0 ? a : u >= 1 ? b : lerpF(a, b, u);

/** put a moment on the body. o: { arms: how far the arms swing out from the body (our sleeves are thicker), head: 0..1 of the source's head movement } */
export function applyMove(rig, f, o = {}) {
  const { L1, L2, ANK } = PART, full = L1 + L2, out = o.arms != null ? o.arms : 0.12;
  // lean: how much of the source's body lean to keep (its jog bends far forward; 0.5 suits us)
  if (o.lean != null) { const up = new THREE.Quaternion(); f = { ...f, cq: up.clone().slerp(f.cq, o.lean), dq: up.clone().slerp(f.dq, o.lean) }; }
  // level: how far the head is brought back to looking straight ahead (talking to someone)
  if (o.level) f = { ...f, dq: f.dq.clone().slerp(new THREE.Quaternion(), o.level) };
  // hips as high as the lower foot allows: that foot's ankle sits where the source has it
  const need = [1, -1].map(s => { const hy = V(s * 0.082, -0.02, 0).applyQuaternion(f.hq).y; return ANK + Math.max(0, f[s].ankY) - f[s].foot.y - hy; });
  const y = Math.min(...need.map((n, i) => n)); rig.hips.position.set(f.hips.x * (o.sway != null ? o.sway : 1), o.hipY != null ? o.hipY : y, o.travel ? f.hips.z * +o.travel : 0);   // travel: sitting down, standing up: the hips move back over planted feet
  rig.hips.quaternion.copy(f.hq); const hi = f.hq.clone().invert();
  rig.spine.quaternion.copy(hi.clone().multiply(f.cq)); rig.chest.quaternion.identity(); const ci = f.cq.clone().invert();
  rig.neck.quaternion.identity(); rig.head.quaternion.copy(new THREE.Quaternion().slerp(ci.clone().multiply(f.dq), o.head != null ? o.head : 0.8));
  for (const s of [1, -1]) { const a = f[s];
    const up = a.up.clone().applyQuaternion(ci); up.x += s * out; up.normalize(); const fo = a.fo.clone().applyQuaternion(ci); fo.x += s * out * 0.6; fo.normalize();
    // the elbow bends forward: the forearm leaves the upper arm on the arm's front side
    const side = fo.clone().addScaledVector(up, -fo.dot(up)), ang = Math.acos(Math.min(1, Math.max(-1, up.dot(fo)))); if (side.lengthSq() < 1e-3) side.set(0, 0, 1);
    rig['sh' + s].quaternion.copy(aim(up, side, 1)); rig['el' + s].rotation.set(-ang, 0, 0);
    // leg: from our hip joint to the source's ankle, knee on the source's knee side
    const d = a.foot.clone().applyQuaternion(hi), L = Math.min(d.length(), full - 0.002), dir = d.normalize(), kn = a.knee.clone().applyQuaternion(hi), ks = kn.addScaledVector(dir, -kn.dot(dir)); if (ks.lengthSq() < 1e-4) ks.set(0, 0, 1); ks.normalize();
    const A = Math.acos(Math.min(1, Math.max(-1, (L1 * L1 + L * L - L2 * L2) / (2 * L1 * L)))), K = Math.acos(Math.min(1, Math.max(-1, (L1 * L1 + L2 * L2 - L * L) / (2 * L1 * L2))));
    const th = dir.clone().multiplyScalar(Math.cos(A)).addScaledVector(ks, Math.sin(A)); const hq = aim(th, ks, 1);
    rig['hip' + s].quaternion.copy(hq); rig['kn' + s].rotation.set(Math.PI - K, 0, 0);
    const legQ = f.hq.clone().multiply(hq).multiply(rig['kn' + s].quaternion); rig['an' + s].quaternion.copy(legQ.invert().multiply(a.fq));
  }
}
/** an arm's direction on its way from a to b: from up to down it swings round through the front. Straight in between it would pass through nothing and flip over in one picture. */
export function arc(a, b, u) { const d = Math.max(0, -a.dot(b)), k = d * d * (3 - 2 * d), way = x => a.clone().lerp(b, x).addScaledVector(new THREE.Vector3(Math.sign(a.x + b.x) * 0.35, 0, 1), 2.4 * x * (1 - x) * k).normalize(); if (d <= 0 || u <= 0 || u >= 1) return way(u);
  // the same way round, at an even speed (2026-12-16: an arm that had far to turn, out of a hug, did most of the way in one single picture: 5 m/s)
  const n = 24, L = [0]; let p = way(0); for (let i = 1; i <= n; i++) { const q = way(i / n); L.push(L[i - 1] + p.angleTo(q)); p = q; } const want = u * L[n]; let i = 1; while (i < n && L[i] < want) i++; const even = (i - 1 + (want - L[i - 1]) / Math.max(1e-9, L[i] - L[i - 1])) / n; return way(u + (even - u) * Math.min(1, d * 4)); }
/** ground covered per second by a walk / jog at normal speed (times the body's scale): how fast the planted foot slides back under the hips */
export function groundSpeed(c) { const v = []; for (let i = 1; i < c.F.length; i++) for (const s of [1, -1]) { const a = c.F[i - 1][s], b = c.F[i][s]; if (a.ankY < 0.03 && b.ankY < 0.03) v.push((a.foot.z - b.foot.z) * (c.F.length - 1) / c.dur); } v.sort((x, y) => x - y); return v.length ? v[v.length >> 1] : 0; }
/** the hand goes to a spot in the world (a mug, a door handle): the arm bends to reach it, elbow down and out. u = 0..1 how much; call after applyMove. Returns how far short it fell (metres). */
export function reach(rig, s, point, u = 1) {
  const a = 0.25, b = 0.27, sh = rig['sh' + s], el = rig['el' + s]; rig.root.updateMatrixWorld(true);
  const d = sh.parent.worldToLocal(point.clone()).sub(sh.position), full = d.length(), L = Math.min(Math.max(full, 0.12), a + b - 0.004), dir = d.normalize();
  const A = Math.acos(Math.min(1, Math.max(-1, (a * a + L * L - b * b) / (2 * a * L)))), K = Math.acos(Math.min(1, Math.max(-1, (a * a + b * b - L * L) / (2 * a * b))));
  const out = V(s * 0.45, -1, -0.25), side = out.addScaledVector(dir, -out.dot(dir)).normalize(), up = dir.clone().multiplyScalar(Math.cos(A)).addScaledVector(side, Math.sin(A)), hand = dir.clone().multiplyScalar(L).addScaledVector(up, -a).normalize();
  const bend = hand.clone().addScaledVector(up, -hand.dot(up)); if (bend.lengthSq() < 1e-5) bend.copy(side).negate();
  sh.quaternion.slerp(aim(up, bend.normalize(), 1), u); el.quaternion.slerp(new THREE.Quaternion().setFromAxisAngle(_x, -(Math.PI - K)), u); rig.root.updateMatrixWorld(true);
  return Math.max(0, full - L) * rig.root.scale.x;
}
