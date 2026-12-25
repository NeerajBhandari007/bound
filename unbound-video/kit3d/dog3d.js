// ANY DOG (and later any other four-legged animal) IN 3D (2026-12-15): makeDog(cast settings) -> a body built from the SAME settings, sizes and pose
// names as the 2D dog (engine/lib/dog.js): coat, coat2, muzzle, ear flop|fold|up, patch, collar, tag, old, size, tailTip, paw.
// Everything below is in the 2D rig's own units (1 unit = 1 drawing dot, 66 = a person's head); the inner group brings it to body size.
//   rig.pose({ name, t, way, v, bark }): t = time, way = metres walked / body scale (the legs follow the ground), v = speed
// Test: node kit3d/castsheet.mjs build/dogs.json build/cs_dog
import * as THREE from 'three';
import { toon, INKS } from './person3d.js';
const D = Math.PI / 180, K = 0.28 / 66, LINE = '#272238', V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), sh = (c, k) => window.U.shade(c, k), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const mix = (a, b, k) => { const A = window.U.hex2rgb(a), B = window.U.hex2rgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
export const DOG_POSES = new Set(['idle', 'sit', 'walk', 'run', 'bark', 'wag', 'limp', 'scratch', 'lie']);
const HY = 64, LF = 25, LB = 37, HR = 42;      // hip height, upper and lower leg, head

export async function makeDog(c, opt = {}) {
  const low = !!opt.low, sg = low ? 14 : 28, old = !!c.old, coat = old ? mix(c.coat || '#c98d4e', '#a8a29a', 0.35) : c.coat || '#c98d4e', coat2 = old ? mix(c.coat2 || sh(coat, -0.25), '#9a948c', 0.3) : c.coat2 || sh(coat, -0.25), muz = old ? '#e4e0d8' : c.muzzle || sh(coat, 0.28), paw = c.paw || coat2;
  const root = new THREE.Group(), all = new THREE.Group(), rig = { root, dog: true, warn: [], wear() {}, dress() {} }; all.scale.setScalar(K * (c.size || 1.5)); root.add(all);
  const bone = (p, x, y, z) => { const b = new THREE.Group(); b.position.set(x, y, z); p.add(b); return b; };
  const put = (p, g, col, x = 0, y = 0, z = 0, ink = 'body') => { const m = new THREE.Mesh(g, typeof col === 'string' ? toon(col) : col); m.position.set(x, y, z); m.userData.ink = ink; p.add(m); return m; };
  const ball = (rx, ry, rz) => { const g = new THREE.SphereGeometry(1, sg, Math.round(sg * 0.7)); g.scale(rx, ry, rz); return g; };
  const stick = (r1, r2, L) => { const P = [], n = 6; for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + i / n * Math.PI / 2; P.push(new THREE.Vector2(Math.max(0.01, r2 * Math.cos(a)), -L + r2 * Math.sin(a))); } for (let i = 0; i <= n; i++) { const a = i / n * Math.PI / 2; P.push(new THREE.Vector2(Math.max(0.01, r1 * Math.cos(a)), r1 * Math.sin(a))); } return new THREE.LatheGeometry(P, Math.round(sg * 0.6)); };
  // the trunk: turned round its length, deeper at the chest, drawn in at the belly; an old dog's back sags
  const trunk = rig.hips = bone(all, 0, HY, -40), T = bone(trunk, 0, 12, 0);      // T turns the whole trunk (sitting lifts the chest)
  const PR = [[-25, 0], [-24, 9], [-19, 19], [-10, 26], [4, 29], [22, 28], [42, 27], [60, 29], [78, 32], [92, 31], [102, 25], [108, 15], [110, 0]];
  const skin = (from, to, grow, p0, pl) => { const g = new THREE.LatheGeometry(PR.filter(([z]) => z >= from && z <= to).map(([z, r]) => new THREE.Vector2(Math.max(0.01, r * grow), z)), sg, p0, pl); g.rotateX(Math.PI / 2); const q = g.attributes.position; for (let i = 0; i < q.count; i++) { const z = q.getZ(i); q.setX(i, q.getX(i) * 0.86); if (old) q.setY(i, q.getY(i) - 7 * Math.exp(-(((z - 38) / 24) ** 2))); } g.computeVertexNormals(); return g; };
  put(T, skin(-99, 200, 1), coat); if (c.patch) put(T, skin(-12, 45, 1.025, Math.PI * 0.62, Math.PI * 0.76), toon(coat2, true), 0, 0, 0, 'none');
  const chest = rig.chest = bone(T, 0, 2, 86);
  // legs: front ones hang from the chest, back ones from the hips (they stay upright when the trunk turns)
  const legs = {}; for (const s of [1, -1]) for (const f of [1, 0]) { const top = bone(all, s * 16, HY, f ? 46 : -38), kn = bone(top, 0, -LF, 0), an = bone(kn, 0, -LB, 0), w = f ? 10.5 : 11.5; put(top, stick(f ? 13 : 17, w, LF), coat); put(kn, stick(w, 9.5, LB - 6), coat); put(an, ball(11, 7, 14), paw, 0, 4, 5); legs[(f ? 'f' : 'b') + s] = { top, kn, an, f, s, z: top.position.z }; }
  const thigh = [1, -1].map(s => { const m = put(all, ball(13, 29, 28), coat, s * 19, 30, -34); m.visible = false; return m; });
  // neck, collar, head
  const neck = rig.neck = bone(all, 0, 0, 0), throat = put(neck, stick(22, 25, 40), coat), ring = bone(neck, 0, -20, 0); { const g = new THREE.TorusGeometry(25.5, 5.5, 8, sg + 4); g.rotateX(Math.PI / 2); put(ring, g, c.collar || '#d6304a', 0, 0, 0, 'fine'); put(ring, ball(7, 7, 2.6), c.tag || '#e3b341', 0, -11, 28, 'fine'); }
  const head = rig.head = bone(all, 0, 0, 0); put(head, ball(HR * 0.98, HR, HR * 0.98), coat);
  const cap = (x, y, r, col, ink = 'none') => { const g = new THREE.SphereGeometry(HR * 1.012, 20, 10, 0, Math.PI * 2, 0, r), d = V(x, y, Math.sqrt(Math.max(0.01, 1 - x * x - y * y))); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d)); return put(head, g, col, 0, 0, 0, ink); };
  if (c.patch) cap(0.42, 0.3, 0.46, coat2);
  put(head, ball(HR * 0.5, HR * 0.31, HR * 0.5), muz, 0, -HR * 0.24, HR * 0.78); put(head, ball(9.5, 7, 6), LINE, 0, -HR * 0.08, HR * 1.22, 'none'); put(head, ball(2.4, 1.6, 1), '#ffffff', -3, -HR * 0.08 + 4.4, HR * 1.22 + 4.6, 'none');
  const jaw = bone(head, 0, -HR * 0.36, HR * 0.45); put(jaw, ball(HR * 0.36, HR * 0.14, HR * 0.4), sh(muz, -0.08), 0, -HR * 0.09, HR * 0.3); const inside = put(jaw, ball(HR * 0.3, HR * 0.1, HR * 0.34), '#7a2a36', 0, -HR * 0.01, HR * 0.28, 'none'), tongue = put(jaw, ball(8, 3, 17), '#ef7f8f', 0, HR * 0.03, HR * 0.5, 'fine'); tongue.rotation.x = 0.5;
  const eyes = [1, -1].map(s => { const b = bone(head, 0, 0, 0), x = s * 0.37, y = 0.17, r = HR * 0.975, z = Math.sqrt(1 - x * x - y * y); b.position.set(x * r, y * r, z * r); b.lookAt(V(x, y, z).multiplyScalar(500)); const open = bone(b, 0, 0, 0), shut = put(b, ball(6.5, 1.4, 1.5), LINE, 0, 0, 1, 'none'); put(open, ball(5.8, 7.4, 2), LINE, 0, 0, 0.6, 'none'); put(open, ball(2, 2, 0.8), '#ffffff', 1.7, 2.7, 2.4, 'none'); shut.visible = false;
    const brow = put(b, ball(8, 2.2, 1.6), old ? '#efece6' : LINE, 0, 13, 0.4, 'none'); brow.visible = old; return { open, shut, brow, s }; });
  const ears = [1, -1].map(s => { const b = bone(head, s * HR * 0.66, HR * 0.62, -4); if (c.ear === 'up') { const g = new THREE.ConeGeometry(15, 36, sg); g.scale(1, 1, 0.5); put(b, g, coat, 0, 14, 0); const q = new THREE.ConeGeometry(8.5, 22, sg); q.scale(1, 1, 0.3); put(b, q, '#e8a0a0', 0, 11, 5.6, 'none'); b.rotation.z = -s * 0.28; }
    else if (c.ear === 'fold') { put(b, ball(13, 14, 7), coat2, 0, 4, 0); const t = put(b, ball(11, 12, 5), coat2, s * 2, 9, 9); t.rotation.x = 0.9; b.rotation.z = -s * 0.3; }
    else { const g = ball(7, 27, 15); put(b, g, coat2, s * 5, -19, 0); b.rotation.z = s * 0.16; } return { b, s }; });
  // tail: four joints, so it bends while it wags
  const tail = [], tl = (old ? 46 : 54) / 4; let p = bone(trunk, 0, 22, -16); for (let i = 0; i < 4; i++) { const b = bone(p, 0, i ? -tl : 0, 0); put(b, stick(7 - i * 0.5, 6.5 - i * 0.5, tl), i === 3 && c.tailTip ? c.tailTip : coat); tail.push(b); p = b; }
  // lines, shadows
  const M = []; root.traverse(o => { if (o.isMesh) M.push(o); }); for (const m of M) { m.userData.mike = true; m.castShadow = true; const ink = INKS[m.userData.ink]; if (ink) { const h = new THREE.Mesh(m.geometry, ink); h.userData.charInk = h.userData.mike = true; m.add(h); } } root.traverse(o => { o.layers.set(1); if (!o.isMesh) o.userData.bone = true; });
  // the names other people's hands and the stage look for
  for (const s of [1, -1]) { rig['hand' + s] = legs['f' + s].an; rig['an' + s] = legs['b' + s].an; rig['kn' + s] = legs['b' + s].kn; rig['hip' + s] = legs['b' + s].top; rig['sh' + s] = rig['ua' + s] = legs['f' + s].top; rig['el' + s] = rig['fa' + s] = legs['f' + s].kn; }
  rig.spine = T; rig.size = c.size || 1.5;

  /** the same table as the 2D dog. way: metres walked (body scale taken out), 0 = on the spot */
  rig.pose = ({ name = 'idle', t = 0, way = 0, v = 0, seed = 0, look = 0 }) => {
    const u = t + seed, sn = (hz, a) => Math.sin(u * hz * Math.PI * 2) * a, pulse = (x, a, b) => x > a && x < b ? Math.sin((x - a) / (b - a) * Math.PI) : 0;
    const P = { tail: 40, wag: 6, hz: 3, mouth: 0, head: 0, nod: 0, tongue: 0, amp: 0, bob: 0, pitch: 0, wig: 0, brow: 0, turn: look }, go = v > 0.12 && !['sit', 'lie', 'bark', 'wag', 'scratch'].includes(name), N = go && name === 'idle' ? (v > 1.6 ? 'run' : 'walk') : name;
    if (N === 'run') Object.assign(P, { amp: 40, bob: 7, tail: 12, wag: 4, tongue: 1, mouth: 0.45, head: -8 }); else if (N === 'walk') Object.assign(P, { amp: 22, bob: 2.5, tail: 38, wag: 10, hz: 2 }); else if (N === 'limp') Object.assign(P, { amp: 16, tail: 10, wag: 18, hz: 2.5, head: -6, mouth: 0.3, tongue: 1 });
    else if (N === 'bark') { const x = (u % 1.3) / 1.3, b = Math.max(pulse(x, 0, 0.2), pulse(x, 0.27, 0.47)); Object.assign(P, { mouth: b * 1.15, nod: -14 * b, tail: 50, brow: 1, head: 4 + 3 * b, pitch: -2 * b }); } else if (N === 'wag') Object.assign(P, { tail: 45, wag: 34, hz: 4, mouth: 0.4, tongue: 1, wig: 4 }); else if (N === 'sit') Object.assign(P, { tail: 12, wag: 14, hz: 2 }); else if (N === 'lie') Object.assign(P, { tail: -25, wag: 8, hz: 1 }); else if (N === 'scratch') Object.assign(P, { tail: 30, wag: 8, hz: 3 });
    if (old) { P.tail -= 18; P.head -= 6; P.wag *= 0.8; }
    const sit = N === 'sit', lie = N === 'lie', swing = P.amp * (go ? 1 : 0.0001), stride = 4 * Math.sin(Math.max(P.amp, 8) * D) * HY * K * rig.size * (N === 'run' ? 1.6 : 1), ph = way / stride * Math.PI * 2;
    // trunk
    const up = go ? Math.abs(Math.sin(ph)) * P.bob : 0, drop = lie ? -38 : 0, breathe = Math.sin(u * 2.4) * 0.5; trunk.position.set(0, (sit ? 22 : HY + drop) + up, sit ? -34 : -40); T.rotation.set(sit ? -50 * D : P.pitch * D + (N === 'run' && go ? Math.sin(ph) * 0.07 : 0), P.wig ? sn(4.5, P.wig) * D : 0, 0); T.position.y = sit ? 6 : 12; T.scale.set(1 + breathe * 0.01, 1 + breathe * 0.012, 1); thigh.forEach(m => { m.visible = sit; });
    const C = chest.position.clone().applyEuler(T.rotation).add(T.position).add(trunk.position);      // all sums in the dog's own frame: right wherever it stands
    // legs
    const set = (L, a, k) => { L.top.rotation.x = -a * D; L.kn.rotation.x = (L.f ? -k : k) * D; L.an.rotation.x = -(L.top.rotation.x + L.kn.rotation.x); };
    for (const L of Object.values(legs)) { const f = L.f, near = L.s === 1; L.top.visible = !(sit && !f); if (f) L.top.position.set(L.s * 15, sit ? C.y - 8 : HY + up + drop, sit ? C.z - 2 : L.z); else L.top.position.set(L.s * 16, HY + up + drop, L.z);
      if (sit && f) { const h = L.top.position.y - 2; L.kn.position.y = -Math.max(LF, h - LB); set(L, -2, 0); continue; } L.kn.position.y = -LF;
      if (lie) { set(L, f ? 84 : 72, f ? 6 : -10); if (!f) L.top.position.x = L.s * 22; continue; }
      const o = N === 'run' ? (f ? (near ? 0.5 : 0) : Math.PI + (near ? 0.5 : 0)) : (f ? (near ? Math.PI : 0) : (near ? 0 : Math.PI)), a = Math.sin(ph + o) * swing, k = Math.max(0, Math.cos(ph + o)) * swing * 0.9;
      if (f && near && N === 'limp') set(L, 44 + sn(1, 4), -70); else if (f && near && N === 'scratch') set(L, 112 + sn(2.2, 20), -24); else if (f) set(L, a, -k * 0.8); else set(L, a - 9, 18 + k); }
    if (!sit && !lie) { const low = Math.min(...Object.values(legs).map(L => L.top.position.y - LF * Math.cos(L.top.rotation.x) - LB * Math.cos(L.top.rotation.x + L.kn.rotation.x))); all.position.y = -(low - 2) * all.scale.y; } else all.position.y = 0;
    // neck and head
    head.position.set(0, (sit ? C.y + 52 : HY + drop + up + (lie ? 34 : 56)) + P.head, (sit ? C.z + 12 : 62)); head.rotation.set(P.nod * D, P.turn, 0); const from = head.position.clone().add(V(0, -18, -8)), to = C.clone().add(V(0, 4, -6)), d = from.clone().sub(to), n = d.length(); neck.position.copy(from); neck.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); throat.scale.y = n / 42; ring.position.y = -n * 0.62;
    jaw.rotation.x = P.mouth * 32 * D; inside.visible = P.mouth > 0.08; tongue.visible = P.tongue > 0 && P.mouth > 0.08; const blink = u % 3.7 < 0.12; for (const e of eyes) { e.open.visible = !blink; e.shut.visible = blink; e.brow.visible = old || P.brow > 0; e.brow.rotation.z = P.brow ? e.s * 0.35 : 0; }
    for (const e of ears) if (!c.ear || c.ear === 'flop') { const flap = go ? Math.sin(ph * 2) * (N === 'run' ? 0.45 : 0.14) : sn(0.3, 0.03); e.b.rotation.z = e.s * (0.16 + Math.max(0, flap)); e.b.rotation.x = -flap * 0.4 + P.nod * D * -0.6; }
    // tail: up by P.tail degrees, side to side
    const w = sn(P.hz, P.wag) * D; tail[0].parent.position.set(0, sit ? -8 : 20, sit ? -14 : -16); tail[0].rotation.set((90 + P.tail) * D, 0, 0); tail[0].rotation.z = w * 0.7; for (let i = 1; i < 4; i++) { tail[i].rotation.x = (P.tail > 0 ? 9 : 4) * D; tail[i].rotation.z = w * 0.35; }
    root.updateMatrixWorld(true); };
  rig.pose({}); return rig;
}
