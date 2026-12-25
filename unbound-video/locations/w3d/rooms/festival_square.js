// what-if-trained-secret-10-years (2026-12-15) c01 + c05: the city square at night during the winter festival. A stage at the
// back (Ardent pays for it), two towers with a cross beam, and the lighting rig: a steel frame 8 m x 3.2 m that hangs from
// two cables over the front of the stage. Market stalls left and right, strings of warm bulbs, street lamps, a snow-dusted
// fir tree, tall city blocks with lit windows on all four sides (the camera may look anywhere).
// build(k, { rig }): 'up' hanging (default) | 'down' fallen: its back edge lies on the stage, its front edge on the ground
// before it | 'held' the front edge at the height of a raised hand | 'bent' held and sagging towards the ground.
import { lights } from '../kit.js';
import { cityBlock } from '../miko.js';
import { loadProp } from 'http://local/kit3d/props.js';
export const camera = { pos: [3.4, 1.55, 8.4], at: [-0.5, 1.9, -4.0], fov: 54 };
export const time = 'night';
export const STAGE = { x0: -5, x1: 5, zF: -3, zB: -8.5, h: 1.05 };
export const RIG = { w: 8, d: 3.2, hinge: { up: [5.5, -4.7, 0], down: [1.2, -3.0, 0.335], held: [1.2, -3.0, -0.18], bent: [1.2, -3.0, -0.18], knee: [1.2, -3.0, -0.03] }, gap: [0.82, 0.08] };      // back edge [y, z, turn about x]
let STALL = null;
export async function load() { STALL = STALL || await loadProp('http://local/assets/library/props3d/market_stall.glb', { h: 2.7 }).catch(() => null); }
const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export function build(k, o = {}) {
  const { THREE, M, box, cyl, ball, plane, tex } = k, state = o.rig || 'up', glow = c => new THREE.MeshBasicMaterial({ color: c });
  const bar = (a, b, r, c, line = false) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), m = cyl(r, r, d.length(), c, 0, 0, 0, line, 8); m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m; };
  // ---- ground: grey stone slabs; sky with stars ----
  const slabs = tex(512, 512, (g, w) => { const r = rnd(5); g.fillStyle = '#6f6c7c'; g.fillRect(0, 0, w, w); for (let y = 0; y < 8; y++) for (let x = -1; x < 5; x++) { const v = 100 + r() * 22; g.fillStyle = `rgb(${v + 6},${v + 2},${v + 18})`; g.fillRect(x * 128 + (y % 2) * 64 + 2, y * 64 + 2, 124, 60); } }, [14, 14]);
  const sky = tex(1024, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h), r = rnd(9); gr.addColorStop(0, '#0d1433'); gr.addColorStop(0.7, '#232a58'); gr.addColorStop(1, '#4a3f6e'); g.fillStyle = gr; g.fillRect(0, 0, w, h); for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(255,250,235,${0.25 + r() * 0.6})`; const s = 1 + r() * 1.6; g.fillRect(r() * w, r() * h * 0.7, s, s); } });
  k.room({ xL: -26, xR: 26, zB: -26, zF: 26, h: 24, wall: '#ffffff', wallMap: sky, side: '#ffffff', sideMap: sky, floor: '#ffffff', floorMap: slabs, ceiling: '#0d1433' });
  plane(52, 24, M('#ffffff', { map: sky }), 0, 12, 26, Math.PI);
  // ---- tall city blocks on all four sides (the shared piece), each with its own lit windows ----
  let n = 0; const block = (x, z, h, ry) => cityBlock(k, { x, z, w: 7.8, h, ry, i: n++ });
  for (let x = -20; x <= 20; x += 8) { block(x, -20, 10 + (n * 37 % 5), 0); block(x, 20, 9 + (n * 53 % 5), Math.PI); } for (let z = -12; z <= 12; z += 8) { block(-21, z, 9 + (n * 41 % 5), Math.PI / 2); block(21, z, 10 + (n * 29 % 5), -Math.PI / 2); }
  // ---- the stage: deck, skirt, steps on the right, the festival board behind, a lectern ----
  const S = STAGE, sw = S.x1 - S.x0, sd = S.zF - S.zB, sz = (S.zF + S.zB) / 2;
  k.furniture('stage', { pad: 0.02, occlude: false }, () => { box(sw, S.h - 0.1, sd, '#2b2740', 0, (S.h - 0.1) / 2, sz); box(sw + 0.1, 0.1, sd + 0.1, '#7b5b4a', 0, S.h - 0.05, sz); for (let i = 0; i < 20; i++) ball(0.045, glow('#ffd890'), S.x0 + 0.25 + i * 0.5, S.h - 0.18, S.zF + 0.07, false); });
  k.furniture('steps', { pad: 0.02, occlude: false }, () => { for (let i = 0; i < 4; i++) box(0.34, S.h * (4 - i) / 5, 1.4, '#5d4a52', S.x1 + 0.22 + i * 0.34, S.h * (4 - i) / 10, S.zF - 0.9); });
  const bd = tex(1024, 400, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#27407c'); gr.addColorStop(1, '#4f6fb4'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = rnd(21); g.strokeStyle = 'rgba(255,255,255,0.75)'; for (let i = 0; i < 16; i++) { const x = r() * w, y = r() * h, s = 10 + r() * 22; g.lineWidth = 3; for (let a = 0; a < 3; a++) { g.beginPath(); g.moveTo(x - Math.cos(a * 1.047) * s, y - Math.sin(a * 1.047) * s); g.lineTo(x + Math.cos(a * 1.047) * s, y + Math.sin(a * 1.047) * s); g.stroke(); } }
    g.textAlign = 'center'; g.fillStyle = '#fff6df'; g.font = '900 120px Arial'; g.fillText('WINTER FESTIVAL', w / 2, 205, 940); g.font = '700 54px Arial'; g.fillStyle = '#ffd890'; g.fillText('A R D E N T', w / 2, 300); });
  for (const x of [-3.9, 3.9]) box(0.14, S.h + 3.7, 0.14, '#4a4858', x, (S.h + 3.7) / 2, S.zB + 0.38);      // the two posts the board stands on
  box(8.6, 3.5, 0.12, '#2b2740', 0, S.h + 2.0, S.zB + 0.5); plane(8.4, 3.3, M('#ffffff', { map: bd, read: true }), 0, S.h + 2.0, S.zB + 0.57);
  k.furniture('lectern', { pad: 0.03 }, () => { box(0.55, 1.0, 0.42, '#6d4b3d', -1.7, S.h + 0.5, S.zF - 1.6); box(0.68, 0.06, 0.52, '#8a6250', -1.7, S.h + 1.03, S.zF - 1.6); bar([-1.7, S.h + 1.05, S.zF - 1.68], [-1.7, S.h + 1.3, S.zF - 1.52], 0.012, '#2a2a33'); ball(0.035, '#2a2a33', -1.7, S.h + 1.31, S.zF - 1.51, false); });
  for (const x of [-4.25, 4.25]) k.furniture('speaker' + (x < 0 ? 'L' : 'R'), { pad: 0.02 }, () => { for (let i = 0; i < 2; i++) { box(0.8, 0.95, 0.7, '#25232f', x, S.h + 0.48 + i * 0.97, S.zF - 2.3); for (const [dy, r] of [[-0.16, 0.26], [0.27, 0.12]]) { const c = cyl(r, r, 0.03, '#4a4858', x, S.h + 0.48 + dy + i * 0.97, S.zF - 1.94, false); c.rotation.x = Math.PI / 2; } } });
  // ---- the two towers with the beam the rig hangs from ----
  const truss = (P, c, r = 0.035) => { for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1]; for (let j = 0; j < 4; j++) { bar(a[j], b[j], r, c, true); bar(b[j], b[(j + 1) % 4], r * 0.6, c); bar(a[j], b[(j + 1) % 4], r * 0.6, c); } } for (let j = 0; j < 4; j++) bar(P[0][j], P[0][(j + 1) % 4], r * 0.6, c); };
  const ring = (f, q = 0.15) => [[-q, -q], [q, -q], [q, q], [-q, q]].map(([u, v]) => f(u, v)), STEEL = '#aab0c0';
  for (const x of [-5.6, 5.6]) k.furniture('tower' + (x < 0 ? 'L' : 'R'), { pad: 0.02, occlude: false }, () => { truss([0, 1, 2, 3, 4, 5, 6, 7].map(i => ring((u, v) => [x + u, 0.05 + i * 1.05, -3.2 + v], 0.17)), STEEL); box(0.9, 0.08, 0.9, '#5d6070', x, 0.04, -3.2); });
  truss(Array.from({ length: 12 }, (_, i) => ring((u, v) => [-5.6 + i * 11.2 / 11, 7.4 + u, -3.2 + v], 0.17)), STEEL);
  // ---- THE RIG: one frame that turns about its back edge, hangs on two cables, and can fall, be held, bend and be set down ----
  // S = how it is now: y, z, a (the hinge), sag (the ends hang down round the hand in the middle), roll (crooked), torn = seconds since each cable tore (null = whole)
  const rest = () => { const [y, z, a] = RIG.hinge[state]; return { y, z, a, sag: { up: 0, down: 0.06, held: 0.12, bent: 0.5 }[state], roll: 0, torn: state === 'up' ? [null, null] : [99, 99], off: state !== 'up' }; };
  const C = '#7d8498', DARK = '#4b5164', E = 0.24 /* half a beam: heavy steel (owner 2026-12-16: "bulkier and heavier") */, NB = 10, lamps = [], rope = []; let S3 = rest(), rigG = null, drawTrap = null; const kids = [];
  const dead = glow('#5a5568'), Z = new THREE.Vector3(0, 0, 1), tq = new THREE.Quaternion();
  k.furniture('rig', { movable: true, block: state === 'down', occlude: false, pad: 0 }, () => {
    const long = z => truss(Array.from({ length: NB + 1 }, (_, i) => ring((u, v) => [-4 + i * 8 / NB, 0.285 + u, z + v], E)), C, 0.075), cross = x => truss(Array.from({ length: 5 }, (_, i) => ring((u, v) => [x + u, 0.285 + v, E + i * (RIG.d - 2 * E) / 4], 0.19)), C, 0.058);
    long(E); long(RIG.d - E); for (const x of [-3.76, -1.45, 1.45, 3.76]) cross(x);
    // solid steel inside the beams, and thick bolted blocks where they meet
    for (const z of [E, RIG.d - E]) { for (let i = 0; i < NB; i++) box(8 / NB + 0.01, 0.3, 0.16, DARK, -4 + (i + 0.5) * 8 / NB, 0.285, z); for (const x of [-3.76, -1.45, 1.45, 3.76]) { box(0.62, 0.64, 0.62, C, x, 0.285, z, 0.03); for (const u of [-0.2, 0.2]) for (const v of [-0.2, 0.2]) cyl(0.045, 0.045, 0.05, DARK, x + u, 0.62, z + v, false, 6); } }
    for (let i = 0; i < 8; i++) { const c = cyl(0.21, 0.15, 0.36, '#2a2834', [-2.7, -3.1, -0.9, -2.2, 0.9, 2.2, 2.7, 3.1][i], -0.1, i % 2 ? RIG.d - E : E, true, 16), lit = glow(['#ffe2a0', '#9fd0ff', '#ffb0c4'][i % 3]), l = cyl(0.175, 0.175, 0.02, lit, 0, 0, 0, false, 14); rigG = c.parent; c.add(l); l.position.set(0, -0.185, 0); l.rotation.set(0, 0, 0); lamps.push({ c, l, lit, i }); }
    rigG.children.forEach(m => kids.push({ m, p: m.position.clone(), q: m.quaternion.clone() })); trap(); pose(); });
  // the gap an arm is caught in: a cross brace torn half off the front beam. It hangs down on a hinge and ends in two bars flat on the ground; they stay there while the frame is held up
  function trap() { const g = new THREE.Group(); rigG.add(g); const R = 0.055, put = (a, b, r) => { const m = bar(a, b, r, C, true); g.add(m); return m; }, [gx, gz] = RIG.gap, Y = new THREE.Vector3(0, 1, 0);
    for (const d of [-0.12, 0.12]) put([gx + d, 0.07, gz - 0.5], [gx + d, 0.07, gz + 0.16], R); put([gx - 0.2, 0.07, gz - 0.5], [gx + 0.2, 0.07, gz - 0.5], R); put([gx - 0.2, 0.34, gz - 0.02], [gx + 0.2, 0.34, gz - 0.02], R * 0.8); for (const d of [-0.17, 0.17]) put([gx + d, 0.06, gz - 0.02], [gx + d, 0.35, gz - 0.02], R * 0.7);
    const up = put([0, 0, 0], [0, 1, 0], R), lo = put([0, 0, 0], [0, 1, 0], R), L = 0.95, span = (m, a, b) => { const d = b.clone().sub(a), l = Math.max(0.01, d.length()); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(Y, d.normalize()); m.scale.set(1, l, 1); };
    drawTrap = () => { g.visible = S3.off && S3.y < 1.6; if (!g.visible) return; rigG.updateMatrixWorld(true); const inv = rigG.matrixWorld.clone().invert(); g.matrixAutoUpdate = true; inv.decompose(g.position, g.quaternion, g.scale);
      const A = new THREE.Vector3(gx + 0.5, 0.1, RIG.d - E).applyMatrix4(rigG.matrixWorld), B = new THREE.Vector3(gx, 0.07, gz - 0.5), D = A.distanceTo(B), h = Math.sqrt(Math.max(0, L * L - D * D / 4)), K = A.clone().add(B).multiplyScalar(0.5).add(new THREE.Vector3(0.5, 0, -1).normalize().multiplyScalar(Math.min(h, 0.8))); K.y = Math.max(K.y, 0.1); span(up, A, K); span(lo, K, B); }; }
  function pose() { const s = S3, D = RIG.d; rigG.rotation.set(s.a, 0, 0); rigG.quaternion.premultiply(tq.setFromAxisAngle(Z, s.roll)); rigG.position.set(0, s.y, s.z);
    for (const { m, p, q } of kids) { const e = Math.min(1, Math.abs(p.x) / 4), f = s.sag * Math.max(0, p.z) / D; m.position.set(p.x, p.y - f * e ** 1.5, p.z); m.quaternion.copy(q).premultiply(tq.setFromAxisAngle(Z, -Math.sign(p.x) * Math.atan(f * 1.5 * Math.sqrt(e) / 4))); }
    for (const { c, l, lit, i } of lamps) { c.rotation.set(s.off ? (i % 3 - 1) * 0.5 : -0.25 - s.a, 0, s.off ? (i % 2 ? 0.5 : -0.4) : 0); l.material = s.off && i % 3 ? dead : lit; }
    rigG.updateMatrixWorld(true); if (drawTrap) drawTrap(); for (const r of rope) r(); }
  // each cable = two strands from the beam to the back and the front of the frame; torn: the upper half whips and dangles from the beam, the lower half drops onto the steel
  ['cableL', 'cableR'].forEach((id, q) => { const x = q ? 3.4 : -3.4; k.furniture(id, { movable: true, block: false, occlude: false, pad: 0 }, () => { const up = [], lo = [], N = 5; for (let s = 0; s < 2; s++) for (let i = 0; i < N; i++) for (const L of [up, lo]) { const m = cyl(0.045, 0.045, 1, '#3a3848', x, 7, -3.2, false, 8); L.push({ m, s, i }); }
      const Y = new THREE.Vector3(0, 1, 0), span = (m, a, b) => { const d = b.clone().sub(a), L = Math.max(0.001, d.length()); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(Y, d.normalize()); m.scale.set(1, L, 1); };
      const draw = () => { const A = new THREE.Vector3(x, 7.25, -3.2), T = S3.torn[q]; for (let s = 0; s < 2; s++) { const B = new THREE.Vector3(x, 0.58, s ? RIG.d - E : E).applyMatrix4(rigG.matrixWorld), half = 1.0, P = [A.clone()], Q = [B.clone()];
          if (T == null) { for (let i = 1; i <= N; i++) { P.push(A.clone().lerp(B, i / N / 2)); Q.push(B.clone().lerp(A, i / N / 2)); } }
          else { const whip = Math.exp(-T * 1.1), dir = s ? 1 : -1; for (let i = 1; i <= N; i++) { const a = dir * (0.12 + whip * 1.5 * Math.cos(T * 7 - i * 0.7)) * (0.4 + i / N), b = (q ? 1 : -1) * whip * 1.1 * Math.sin(T * 6 - i * 0.8); P.push(P[i - 1].clone().add(new THREE.Vector3(Math.sin(b), -Math.cos(a), Math.sin(a) * Math.cos(b)).normalize().multiplyScalar(half / N)));
              const down = Math.min(1, T * 2.2), w = new THREE.Vector3((q ? -1 : 1) * 0.5 * down, 1 - 1.25 * down * Math.min(1, i / 2), dir * (0.6 - 0.2 * i) * (0.4 + down)).normalize().multiplyScalar(half / N); Q.push(Q[i - 1].clone().add(w)); } }
          for (const { m, i } of up.filter(e => e.s === s)) span(m, P[i], P[i + 1]); for (const { m, i } of lo.filter(e => e.s === s)) span(m, Q[i], Q[i + 1]); } }; rope.push(draw); draw(); }); });
  const loose = () => { S3.torn = S3.torn.map(v => v == null ? 99 : v); S3.off = true; }, mix = (A, B, u) => { for (const c of ['y', 'z', 'a', 'sag']) S3[c] = A[c] + (B[c] - A[c]) * u; }, at = s => { const [y, z, a] = RIG.hinge[s]; return { y, z, a, sag: { up: 0, down: 0.06, held: 0.12, bent: 0.5, knee: 0.5 }[s] }; }, ease = u => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); }, go = fn => (t, p) => { fn(t, p || {}); pose(); };
  const tear = q => go(t => { S3.torn[q] = t; if (S3.torn[1 - q] == null) { const u = 1 - Math.exp(-t * 5) * Math.cos(t * 9); S3.roll = (q ? -1 : 1) * 0.15 * u; S3.y = RIG.hinge.up[0] - 0.35 * u; } });
  k.motion('rig', {
    sway: go((t, p) => { const w = p.amp || 1; S3.a += w * 0.055 * Math.sin(t * 1.5); S3.z += w * 0.14 * Math.sin(t * 1.5 - 0.5); S3.roll += w * 0.02 * Math.sin(t * 1.1 + 1); }),
    // it falls as a real thing does (4.3 m in 0.94 s); to: 'down' (it hits the ground, a short hard bounce) | 'held' (stopped dead by the hand, the ends whip down and spring)
    fall: go((t, p) => { const to = p.to || 'down', T = 0.94, A = at('up'), B = at(to), u = Math.min(1, t / T), v = t - T; mix(A, B, u * u); S3.a = A.a + (B.a - A.a) * u ** 3; S3.torn = [t + 0.6, t + 0.25]; S3.off = t > 0.15; S3.roll = 0.15 * (1 - u) * u * 2;
      if (v > 0) { const k2 = Math.exp(-v * 5); if (to === 'down') S3.a -= 0.05 * k2 * Math.abs(Math.sin(v * 14)); else S3.sag += 0.4 * k2 * Math.cos(v * 17); } }),
    lift: go((t, p) => { loose(); mix(at('down'), at('held'), ease(t / (p.dur || 1.3))); }),
    bend: go((t, p) => { loose(); const d = p.dur || 1.6, u = ease(t / d); mix(at('held'), at('bent'), u); S3.sag += 0.03 * Math.sin(t * 23) * Math.max(0, 1 - t / d); }),
    sink: go((t, p) => { loose(); mix(at('bent'), at('knee'), ease(t / (p.dur || 1.0))); }),      // the one who holds it goes down on a knee
    setDown: go((t, p) => { loose(); mix(at(p.from || 'bent'), at('down'), ease(t / (p.dur || 2.6))); }),
  }, () => { S3 = rest(); pose(); }, x => new THREE.Vector3(Math.max(-3.8, Math.min(3.8, x)), 0.015 - S3.sag * ((RIG.d - E) / RIG.d) * Math.min(1, Math.abs(x) / 4) ** 1.5, RIG.d - E).applyMatrix4(rigG.matrixWorld));      // where a hand holds it: under the front bar, at his own place along it
  k.motion('cableL', { snap: tear(0) }, () => {}); k.motion('cableR', { snap: tear(1) }, () => {});
  // ---- stalls, a fir tree, lamps, strings of bulbs, snow heaps ----
  const stall = (x, z, ry, i) => k.furniture('stall' + i, { pad: 0.05 }, () => { if (STALL) { const s = STALL.clone(); s.position.set(x, 0, z); s.rotation.y = ry; k.add(s, false); } else { box(2.2, 1, 1, '#7b5b4a', x, 0.5, z); box(2.6, 0.2, 1.6, '#b84a4a', x, 2.4, z); } });
  [[-10, -5, 0.9], [-11, 0, 1.45], [-11, 5, 1.6], [-9.5, 10, 2.2], [10, -5, -0.9], [11, 0, -1.45], [11, 5, -1.6], [9.5, 10, -2.2], [-3.5, 13.5, Math.PI], [3.5, 13.5, Math.PI]].forEach(([x, z, r], i) => stall(x, z, r, i));
  k.furniture('tree', { pad: 0.1 }, () => { cyl(0.2, 0.26, 1, '#5a4030', 8.2, 0.5, -10, false); for (let i = 0; i < 4; i++) cyl(0.02, 2.1 - i * 0.45, 1.9, i % 2 ? '#3f6b58' : '#376050', 8.2, 1.8 + i * 1.15, -10, false, 12); for (let i = 0; i < 40; i++) { const a = i * 2.4, h = i / 40; ball(0.07, glow(['#ffd27a', '#ff9d8a', '#a8d4ff'][i % 3]), 8.2 + Math.cos(a) * (2.0 - h * 1.75), 1.2 + h * 4.6, -10 + Math.sin(a) * (2.0 - h * 1.75), false); } ball(0.2, glow('#ffe9a0'), 8.2, 6.4, -10, false); });
  const POST = [[-7.5, 1.5], [7.5, 1.5], [-7.5, 9], [7.5, 9]]; POST.forEach(([x, z], i) => k.furniture('lamp' + i, { pad: 0.04, occlude: false }, () => { cyl(0.05, 0.08, 4.2, '#34323f', x, 2.1, z, true, 10); ball(0.2, glow('#ffe1a8'), x, 4.3, z, false); }));
  const string = (a, b) => { const N = 16, p = i => { const t = i / N; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * 0.7, a[2] + (b[2] - a[2]) * t]; }; for (let i = 0; i < N; i++) { bar(p(i), p(i + 1), 0.008, '#2a2834'); if (i) ball(0.055, glow(i % 2 ? '#ffd27a' : '#ffe9bd'), p(i)[0], p(i)[1] - 0.06, p(i)[2], false); } };
  string([-7.5, 4.2, 1.5], [7.5, 4.2, 1.5]); string([-7.5, 4.2, 9], [7.5, 4.2, 9]); string([-7.5, 4.2, 1.5], [-7.5, 4.2, 9]); string([7.5, 4.2, 1.5], [7.5, 4.2, 9]); string([-5.6, 6.4, -3.2], [-7.5, 4.2, 1.5]); string([5.6, 6.4, -3.2], [7.5, 4.2, 1.5]);
  for (const [x, z, s] of [[-6.6, -3.4, 0.5], [6.9, -2.2, 0.55], [-7.9, 1.9, 0.35], [7.9, 9.5, 0.45], [-8.2, 8.4, 0.5]]) { const b = ball(s, '#dfe5f6', x, 0.02, z, false); b.scale.y = 0.45; }
  // ---- marks ----
  k.mark('lift', 0, 0.45); k.mark('under', 0.55, -0.6); k.mark('frontL', -2.2, 0.9); k.mark('frontR', 2.2, 0.9); k.mark('front', 0, 1.6); k.mark('mid', 0, 4); k.mark('back', -1.5, 8.5); k.mark('backR', 2, 8); k.mark('halfway', -3.6, 1.6); k.mark('steps', S.x1 + 1.9, S.zF - 0.9); k.mark('left', -5, 3); k.mark('right', 5, 3); k.mark('crowdL', -4, 5.5); k.mark('crowdR', 4, 5.5);
  // ---- light: cool night, warm from the stage and the stalls ----
  lights(k.S, { sunPos: [5, 11, 9], sunAt: [0, 0, -2], sun: '#ffd9ae', sunI: 0.9, hemi: 0.6, sky: '#5a68a8', ground: '#3a3048', fill: '#8794d8', fillI: 0.3 });
  for (const [x, y, z, c, i, d] of [[0, 3.8, -5, '#ffd9a0', 16, 11], [-7, 3.6, 2, '#ffc98a', 9, 9], [7, 3.6, 2, '#ffc98a', 9, 9], [0, 4, 8, '#ffcf98', 8, 11]]) { const L = new THREE.PointLight(c, i, d, 1.6); L.position.set(x, y, z); k.S.add(L); }
}
