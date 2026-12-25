// BREAK FX (2026-12-22, owner: "the wall should literally break and we see him go through"): things that really break, for any room.
// A piece is cut into Voronoi chunks (three-pinata, MIT, fixed seed) and the chunks that the blast hits fly with real physics
// (Rapier deterministic, Apache-2.0: the same numbers on every computer). It is worked out ONCE when the room is built and then
// played back from the time alone, so every frame is right by itself and two renders give the same picture.
//   shatter(k, id, o)   a wall, a pane or a slab breaks; shot prop {type: 'sprite', of: id, anim: 'break', t}
//                       o: { size: [w, h, d], at: [x, y, z] (middle of the back face, metres), ry (degrees), paint(c, w, h) or color,
//                            inner: colour of the broken faces, n: pieces, seed, hit: [u, v] (0..1 across and up the face),
//                            blast(u, v) -> true for a piece that flies (u, v of its middle), way: [x, y, z] m/s, spread, spin,
//                            floor: y of the ground, dur: s worked out, keepOut: true = pieces that leave the room are hidden after 'out' s }
//   scatter(k, id, o)   loose things (cakes, glass bits, crumbs) thrown by a blast: o.items [{ make: () => Object3D, at: [x,y,z], v: [x,y,z], spin, stick: y }]
//                       a 'stick' height stops a thing there (a cake that stays on the ceiling)
//   morph(k, id, obj, fn)  a ready-made piece bends in time (a car roof caved in): anim 'crush', fn(v, u) moves a point for u 0..1
import * as THREE from 'three';
import { DestructibleMesh, FractureOptions } from 'http://local/kit3d/vendor/pinata/three-pinata.es.js';
import RAPIER from 'http://local/kit3d/vendor/rapier/rapier.mjs';
await RAPIER.init();

const HZ = 60, seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647, ease = u => 1 - Math.pow(1 - Math.min(1, Math.max(0, u)), 3);

/** one run of the physics: bodies = [{ obj, pos, quat, hull (Float32Array of local points) | ball r, v, w }], returns play(t) */
function simulate(bodies, o) {
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 }); world.timestep = 1 / HZ;
  world.createCollider(RAPIER.ColliderDesc.cuboid(80, 0.5, 80).setTranslation(0, (o.floor || 0) - 0.5, 0).setFriction(0.9).setRestitution(0.15));
  for (const b of o.solid || []) world.createCollider(RAPIER.ColliderDesc.cuboid(...b.half).setTranslation(...b.at));      // a wall or a car roof the pieces bounce off
  const R = bodies.map(b => { const d = RAPIER.RigidBodyDesc.dynamic().setTranslation(b.pos.x, b.pos.y, b.pos.z).setRotation({ x: b.quat.x, y: b.quat.y, z: b.quat.z, w: b.quat.w }).setLinvel(...b.v).setAngvel({ x: b.w[0], y: b.w[1], z: b.w[2] }).setLinearDamping(0.05).setAngularDamping(0.3).setCanSleep(true), rb = world.createRigidBody(d);
    const c = (b.hull && RAPIER.ColliderDesc.convexHull(b.hull)) || RAPIER.ColliderDesc.ball(b.r || 0.05); c.setDensity(b.density || 1.6).setFriction(0.8).setRestitution(b.bounce != null ? b.bounce : 0.2); world.createCollider(c, rb); return rb; });
  const n = Math.ceil((o.dur || 2.5) * HZ) + 1, T = bodies.map(() => new Float32Array(n * 7));
  for (let s = 0; s < n; s++) { R.forEach((rb, i) => { const p = rb.translation(), q = rb.rotation(), b = bodies[i]; if (b.stick != null && p.y >= b.stick - (b.r || 0.05)) { rb.setTranslation({ x: p.x, y: b.stick - (b.r || 0.05), z: p.z }, true); rb.setBodyType(RAPIER.RigidBodyType.Fixed, true); } T[i].set([p.x, p.y, p.z, q.x, q.y, q.z, q.w], s * 7); }); world.step(); }
  world.free();
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
  return t => bodies.forEach((b, i) => { const A = T[i]; if (t < 0) { b.obj.position.copy(b.pos); b.obj.quaternion.copy(b.quat); b.obj.visible = !b.late; return; }
    const x = Math.min(n - 1.001, t * HZ), s = Math.floor(x), f = x - s, a = s * 7, c = a + 7; b.obj.visible = true;
    b.obj.position.set(A[a] + (A[c] - A[a]) * f, A[a + 1] + (A[c + 1] - A[a + 1]) * f, A[a + 2] + (A[c + 2] - A[a + 2]) * f);
    qa.set(A[a + 3], A[a + 4], A[a + 5], A[a + 6]); qb.set(A[c + 3], A[c + 4], A[c + 5], A[c + 6]); b.obj.quaternion.copy(qa.slerp(qb, f));
    if (b.out && t > b.out) b.obj.visible = false; });
}

export function shatter(k, id, o) {
  const [w, h, d] = o.size, r = seeded(o.seed || 11), ry = (o.ry || 0) * Math.PI / 180, at = new THREE.Vector3(...o.at), rot = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry);
  const face = o.paint ? (() => { const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); o.paint(c.getContext('2d'), c.width, c.height); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return k.M('#ffffff', { map: t }); })() : k.M(o.color || '#f0ceaa');
  const inner = k.M(o.inner || '#b8a593'), geo = new THREE.BoxGeometry(w, h, d); geo.translate(0, h / 2, d / 2);      // the back face lies on the wall, the bottom on the floor
  const src = new DestructibleMesh(geo, face, inner), hit = new THREE.Vector3(((o.hit || [0.5, 0.5])[0] - 0.5) * w, (o.hit || [0.5, 0.5])[1] * h, d);
  const parts = src.fracture(new FractureOptions({ fractureMethod: 'voronoi', fragmentCount: o.n || 48, seed: o.seed || 11, voronoiOptions: { mode: '2.5D', impactPoint: hit, impactRadius: o.radius || Math.max(w, h) * 0.35, projectionAxis: 'z' } }));
  const bodies = [], G = new THREE.Group(), way = o.way || [0, 0.5, -6];
  for (const p of parts) { const g = p.geometry; g.computeBoundingBox(); const c0 = g.boundingBox.getCenter(new THREE.Vector3()); g.translate(-c0.x, -c0.y, -c0.z); const c = c0.add(p.position) /* where pinata cut it: its own position plus the middle of its shape */, m = new THREE.Mesh(g, p.material); m.castShadow = m.receiveShadow = true; G.add(m);
    const pos = c.clone().applyQuaternion(rot).add(at); m.position.copy(pos); m.quaternion.copy(rot); const u = c.x / w + 0.5, v = c.y / h;
    if (!(o.blast ? o.blast(u, v) : Math.hypot(u - 0.5, v - 0.5) < 0.35)) continue;      // this piece stays in the wall
    const P = g.attributes.position, hull = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) hull.set([P.getX(i), P.getY(i), P.getZ(i)], i * 3);
    const sp = o.spread || 2.2, V = new THREE.Vector3(...way).multiplyScalar(0.7 + 0.6 * r()).add(new THREE.Vector3((r() - 0.5) * sp, r() * sp * 0.6, (r() - 0.5) * sp * 0.5)); V.addScaledVector(new THREE.Vector3(u - 0.5, v - 0.5, 0).applyQuaternion(rot), sp);      // away from the middle of the blast
    if (o.vel) V.set(...o.vel(u, v, r));      /* own speed per piece, world m/s (2026-12-22, the shoe store: the top of a falling front goes out fastest, so it comes down like a wall, not like a bomb) */
    if (o.inside && r() < o.inside) V.set((r() - 0.5) * 1.2, r() * 1.2, 0.6 + r() * 1.4).applyQuaternion(rot);      // some fall back into the room: rubble on both sides
    const s = o.spin || 6; bodies.push({ obj: m, pos, quat: rot.clone(), hull, v: [V.x, V.y, V.z], w: [(r() - 0.5) * s, (r() - 0.5) * s, (r() - 0.5) * s], out: o.keepOut });
  }
  const whole = new THREE.Mesh(geo, face); whole.position.copy(at); whole.quaternion.copy(rot); whole.castShadow = whole.receiveShadow = true;      // until it breaks: one whole piece, no cracks drawn on it
  k.furniture(id, { occlude: false, block: false, pad: 0, movable: true }, () => { k.add(G, false); k.add(whole, false); });
  const run = simulate(bodies, { floor: o.floor || 0, dur: o.dur || 2.5, solid: o.solid }), play = t => { whole.visible = t <= 0 && !o.noWhole /* noWhole: the room shows its own detailed front until the break (2026-12-22) */; G.visible = t > 0; run(t); };      /* the player gives 0 until the break starts (things.js piece): at 0 it is still whole, or its cracks showed before the hit (2026-12-22) */
  const t0 = o.t0 || 0;      // a 'broken' room shows the end: o.broken = true
  k.motion(id, { break: t => play(t - t0), stayBroken: () => play(99) /* a later shot of the same place shows the pieces at rest (2026-12-22) */ }, () => play(o.broken ? 99 : -1)); play(o.broken ? 99 : -1);
  return { G, pieces: bodies.length, all: parts.length };
}

/** a real opening in a back wall (a room wall lying in the plane z): every flat wall part there (the paint, the band) is rebuilt
 *  round the opening [x0, x1] x [y0, y1], and a street is set up 'far' metres behind it, with ground between, so somebody really goes through.
 *  o.deep = wall thickness (m): also a SOLID block whose front face lies in z (a house in a street) is cut, that deep; small things on its
 *  front inside the opening (a window, its frame) go with the broken part; o.inside = paint(g, W, H) of the room seen through it (no street) */
export function openWall(k, o) {
  const hit = [], thick = []; k.S.updateMatrixWorld(true); k.S.traverse(m => { if (!m.isMesh || m.userData.opened) return; const b = new THREE.Box3().setFromObject(m); const over = !(b.max.x <= o.x0 || b.min.x >= o.x1 || b.max.y <= o.y0 || b.min.y >= o.y1);
    if (o.deep && over && b.max.z - b.min.z > 0.3 && Math.abs(b.max.z - o.z) < 0.06) { thick.push([m, b]); return; }
    if (o.deep && over && b.max.z - b.min.z <= 0.3 && Math.abs((b.min.z + b.max.z) / 2 - o.z) <= 0.2 && b.max.x - b.min.x < 1.5 && b.max.y - b.min.y < 1.5) { m.visible = false; m.userData.opened = true; return; }
    if (b.max.z - b.min.z > 0.3 || Math.abs((b.min.z + b.max.z) / 2 - o.z) > 0.2) return; if (b.max.x <= o.x0 || b.min.x >= o.x1 || b.max.y <= o.y0 || b.min.y >= o.y1) return; if (b.max.x - b.min.x < 1.5 && b.max.y - b.min.y < 1.5) return; hit.push([m, b]); });
  for (const [m, b] of hit) { const z = (b.min.z + b.max.z) / 2, t = Math.max(0.01, b.max.z - b.min.z), part = (a0, a1, c0, c1) => { if (a1 - a0 < 0.005 || c1 - c0 < 0.005) return; const q = new THREE.Mesh(new THREE.BoxGeometry(a1 - a0, c1 - c0, t), m.material); q.position.set((a0 + a1) / 2, (c0 + c1) / 2, z); q.receiveShadow = m.receiveShadow; q.castShadow = m.castShadow; q.userData = { ...m.userData, opened: true }; k.add(q, false); };
    part(b.min.x, o.x0, b.min.y, b.max.y); part(o.x1, b.max.x, b.min.y, b.max.y); part(o.x0, o.x1, b.min.y, Math.min(b.max.y, o.y0)); part(o.x0, o.x1, Math.max(b.min.y, o.y1), b.max.y); m.visible = false; m.userData.opened = true; }
  for (const [m, b] of thick) { const zf = o.z - o.deep, W = b.max.x - b.min.x, H = b.max.y - b.min.y, mk = (a0, a1, c0, c1, z0, z1) => { if (a1 - a0 < 0.005 || c1 - c0 < 0.005 || z1 - z0 < 0.005) return; let mat = m.material;
      if (mat.map) { const M0 = mat.map, t = M0.clone(); mat = mat.clone(); t.repeat.set(M0.repeat.x * (a1 - a0) / W, M0.repeat.y * (c1 - c0) / H); t.offset.set(M0.offset.x + M0.repeat.x * (a0 - b.min.x) / W, M0.offset.y + M0.repeat.y * (c0 - b.min.y) / H); t.needsUpdate = true; mat.map = t; }      // the bricks stay the size and in the rows they had
      const q = new THREE.Mesh(new THREE.BoxGeometry(a1 - a0, c1 - c0, z1 - z0), mat); q.position.copy(m.parent.worldToLocal(new THREE.Vector3((a0 + a1) / 2, (c0 + c1) / 2, (z0 + z1) / 2))); q.receiveShadow = m.receiveShadow; q.castShadow = m.castShadow; q.userData = { ...m.userData, opened: true }; m.parent.add(q); };      // in the block's own group: it stays one solid piece of furniture
    mk(b.min.x, b.max.x, b.min.y, b.max.y, b.min.z, zf); mk(b.min.x, o.x0, b.min.y, b.max.y, zf, b.max.z); mk(o.x1, b.max.x, b.min.y, b.max.y, zf, b.max.z); mk(o.x0, o.x1, b.min.y, Math.min(b.max.y, o.y0), zf, b.max.z); mk(o.x0, o.x1, Math.max(b.min.y, o.y1), b.max.y, zf, b.max.z); m.visible = false; m.userData.opened = true; }
  if (o.inside) { const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * (o.y1 - o.y0) / (o.x1 - o.x0)); o.inside(c.getContext('2d'), c.width, c.height); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
    const p = new THREE.Mesh(new THREE.PlaneGeometry(o.x1 - o.x0, o.y1 - o.y0), new THREE.MeshBasicMaterial({ map: tx })); p.position.set((o.x0 + o.x1) / 2, (o.y0 + o.y1) / 2, o.z - (o.deep || 0.2) + 0.005); p.userData.noLine = true; p.userData.keep = true; k.add(p, false); return; }      // the room behind: dim, seen through the hole
  const far = o.far || 6, w = (o.x1 - o.x0) + 2 * far, cx = (o.x0 + o.x1) / 2, c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d');
  (o.paint || ((g, W, H) => { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#8cc3ea'); gr.addColorStop(1, '#dcebea'); g.fillStyle = gr; g.fillRect(0, 0, W, H); ['#b5705a', '#a39ab6', '#c08a6c', '#9a8fb0', '#b5705a'].forEach((q, i) => { const x = i * 215 - 20; g.fillStyle = q; g.fillRect(x, 30 + (i * 37) % 70, 205, H); g.fillStyle = '#d6e4ea'; for (let a = 0; a < 3; a++) for (let b = 0; b < 4; b++) g.fillRect(x + 20 + a * 62, 70 + (i * 37) % 70 + b * 88, 36, 54); }); g.fillStyle = '#c9c1b6'; g.fillRect(0, H * 0.78, W, H * 0.06); g.fillStyle = '#5c5a62'; g.fillRect(0, H * 0.84, W, H * 0.16); }))(g, c.width, c.height);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; const back = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 2), new THREE.MeshBasicMaterial({ map: tx })); back.position.set(cx, w / 4 - w / 2 * 0.16, o.z - far); back.userData.noLine = true; back.userData.keep = true; k.add(back, false);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(w, far), k.M(o.ground || '#8e8a90')); ground.rotation.x = -Math.PI / 2; ground.position.set(cx, -0.005, o.z - far / 2); ground.receiveShadow = true; ground.userData.noLine = true; k.add(ground, false);
  const lid = new THREE.Mesh(new THREE.PlaneGeometry(o.x1 - o.x0 + 0.4, 0.6), k.M('#7a6a62')); lid.position.set(cx, o.y1 + 0.3, o.z - 0.12); k.add(lid, false);      // the thickness of the wall seen from below the top of the hole
}

export function scatter(k, id, o) {
  const G = new THREE.Group(), bodies = [], r = seeded(o.seed || 5);
  for (const it of o.items) { const m = it.make(); G.add(m); const pos = new THREE.Vector3(...it.at), q = new THREE.Quaternion(); m.position.copy(pos); const s = it.spin != null ? it.spin : 8;
    m.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(m), rad = Math.max(0.02, bb.getSize(new THREE.Vector3()).length() / 3);
    bodies.push({ obj: m, pos, quat: q, r: rad, v: it.v, w: [(r() - 0.5) * s, (r() - 0.5) * s, (r() - 0.5) * s], stick: it.stick, bounce: it.bounce, late: it.late }); }
  k.furniture(id, { occlude: false, block: false, pad: 0, movable: true }, () => { k.add(G, false); });
  const play = simulate(bodies, { floor: o.floor || 0, dur: o.dur || 2.5, solid: o.solid });
  k.motion(id, { burst: t => play(t) }, () => play(o.broken ? 99 : -1)); play(o.broken ? 99 : -1);
  return G;
}

/** fn(v, u): v a point in the piece's own space, u 0..1 how far the bend has gone; anim 'crush' over p.dur (default 0.25 s) */
export function morph(k, id, obj, fn, o = {}) {
  obj.updateMatrixWorld(true); const back = obj.matrixWorld.clone().invert(), L = [], v = new THREE.Vector3();
  obj.traverse(m => { if (!m.isMesh || !m.geometry.attributes.position) return; const g = m.geometry = m.geometry.clone(), A = g.attributes.position, to = back.clone().multiply(m.matrixWorld), base = new Float32Array(A.count * 3); for (let i = 0; i < A.count; i++) v.fromBufferAttribute(A, i).applyMatrix4(to).toArray(base, i * 3); L.push({ g, A, base, inv: to.clone().invert() }); m.frustumCulled = false; });
  let last = -1; const set = u => { if (u === last) return; last = u; for (const { g, A, base, inv } of L) { for (let i = 0; i < A.count; i++) { v.fromArray(base, i * 3); fn(v, u); v.applyMatrix4(inv); A.setXYZ(i, v.x, v.y, v.z); } A.needsUpdate = true; g.computeVertexNormals(); } };
  k.motion(id, { crush: (t, p) => set(ease(t / ((p && p.dur) || 0.25))) }, () => set(o.broken ? 1 : 0)); set(o.broken ? 1 : 0);
}
