// REAL MIRRORS (owner 2026-12-15: the bedroom mirror was a plain white panel). Any mirror shows the room and the people in front of it, by itself.
//   what counts: a mesh with userData.mirror (a flat glass of a room) or a ready-made piece whose file name says "mirror" (kit3d/props.js): its largest flat side.
//   A new room needs only:  plane(...).userData.mirror = true;  a number 0..1 instead of true = window glass: that much of the picture is the reflection, the rest is what lies behind it
// The method of three.js' Reflector (MIT): the room is drawn once more from the eye's place behind the glass. Written again for our own drawing steps.
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/** the glass of every mirror, in world places; call it before the still things are joined */
export function findMirrors(scene) {
  const out = []; scene.updateMatrixWorld(true);
  scene.traverse(o => { if (!o.userData.mirror) return; const T = []; const front = V(0, 0, 1).transformDirection(o.matrixWorld);
    o.traverse(m => { if (!m.isMesh || m.userData.ink || m.userData.charInk) return; const p = m.geometry.attributes.position, ix = m.geometry.index, n = ix ? ix.count : p.count, at = i => V().fromBufferAttribute(p, ix ? ix.getX(i) : i).applyMatrix4(m.matrixWorld);
      for (let i = 0; i < n; i += 3) { const a = at(i), b = at(i + 1), c = at(i + 2), N = b.clone().sub(a).cross(c.clone().sub(a)), area = N.length() / 2; if (area < 1e-6) continue; N.normalize(); if (m.matrixWorld.determinant() < 0) N.negate(); if (Math.abs(N.y) > 0.6 || N.dot(front) < 0.5) continue; T.push({ a, b, c, N, d: N.dot(a), area }); } });
    let best = null; const sides = []; for (const t of T) { let s = sides.find(s => s.N.dot(t.N) > 0.999 && Math.abs(s.N.dot(t.a) - s.d) < 0.004); if (!s) sides.push(s = { N: t.N, d: t.d, area: 0, L: [] }); s.area += t.area; s.L.push(t); if (!best || s.area > best.area) best = s; }
    if (best && best.area > (o.isMesh ? 0.004 : 0.04) /* a pane marked as a mirror counts however small: a car's mirror is 0.03 (2026-12-19: it was a grey plate) */) { if (o.userData.mirror !== true) best.k = o.userData.mirror; out.push(best); } });
  return out;
}

const VERT = 'uniform mat4 M; varying vec4 q; void main(){ q = M * vec4(position, 1.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  // glass takes a little light and gives a cool sheen, so it still reads as a mirror and not as a hole in the wall
  FRAG = 'uniform sampler2D t; uniform float k; varying vec4 q; void main(){ vec3 c = texture2DProj(t, q).rgb; gl_FragColor = vec4(mix(c * 0.8, vec3(0.55, 0.6, 0.75), 0.035), k); }';

export function makeMirrors(found, { renderer, scene, W, H }) {
  const L = found.map(s => { const pos = [], mid = new THREE.Box3().setFromPoints(s.L.flatMap(t => [t.a, t.b, t.c])).getCenter(V()); for (const t of s.L) for (const p of [t.a, t.b, t.c]) pos.push(...p.clone().sub(mid).multiplyScalar(1.012).add(mid).addScaledVector(s.N, 0.0008).toArray()); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); g.computeBoundingSphere();
    const mat = new THREE.ShaderMaterial({ uniforms: { k: { value: s.k || 1 }, t: { value: null }, M: { value: new THREE.Matrix4() } }, vertexShader: VERT, fragmentShader: FRAG, transparent: !!s.k, /* depth is written: see-through things without it are taken for smoke and drawn elsewhere (fast3d softFx) */ toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), m = new THREE.Mesh(g, mat); if (s.k) m.userData.noLine = true; else m.userData.oid = [1, 1, 1]; /* a solid mirror hides the lines of what is behind it and gets none itself (2026-12-19: the road's lines ran over the face in the car mirror) */ m.visible = false; scene.add(m); return { m, N: s.N, P: g.boundingSphere.center.clone(), rt: null }; });
  const eye = new THREE.PerspectiveCamera(), VP = new THREE.Matrix4(), fr = new THREE.Frustum(), plane = new THREE.Plane(), clip = new THREE.Vector4(), q = new THREE.Vector4(); let first = true;
  /** before the room is drawn: what each mirror in view shows. once = draws the shadows the first time */
  return { list: L, render(camera, once) {
    fr.setFromProjectionMatrix(VP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); const at = V().setFromMatrixPosition(camera.matrixWorld), see = L.filter(o => { const on = at.clone().sub(o.P).dot(o.N) > 0.02 && fr.intersectsSphere(o.m.geometry.boundingSphere); o.m.visible = false; return on; }); if (!see.length) return;
    const ink = []; scene.traverse(o => { if (o.userData.charInk && o.visible) { o.visible = false; ink.push(o); } });      // the outline shells are made for the big drawing of the people; in the small one they cover the hair
    if (first) { once(); first = false; } const auto = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
    for (const o of see) { if (!o.rt) { o.rt = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType }); o.m.material.uniforms.t.value = o.rt.texture; }
      const over = v => v.sub(o.P).reflect(o.N).add(o.P), rot = new THREE.Matrix4().extractRotation(camera.matrixWorld), to = V(0, 0, -1).applyMatrix4(rot).add(at); eye.position.copy(over(at.clone())); eye.up.set(0, 1, 0).applyMatrix4(rot).reflect(o.N); eye.lookAt(over(to)); eye.near = camera.near; eye.far = camera.far; eye.layers.set(0); eye.layers.enable(1); eye.updateMatrixWorld(); eye.projectionMatrix.copy(camera.projectionMatrix); eye.projectionMatrix.elements[8] *= -1;      // the eye behind the glass sees left and right swapped: a view cut out of one side lies on the other side for it (2026-12-17: every zoomed-in mirror was empty)
      o.m.material.uniforms.M.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
      // nothing behind the glass may stand in front of the eye: the near side of the view is laid into the glass (Lengyel)
      plane.setFromNormalAndCoplanarPoint(o.N, o.P).applyMatrix4(eye.matrixWorldInverse); clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant); const e = eye.projectionMatrix.elements; q.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); clip.multiplyScalar(2 / clip.dot(q)); e[2] = clip.x; e[6] = clip.y; e[10] = clip.z + 1 - 0.003; e[14] = clip.w; eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
      renderer.setRenderTarget(o.rt); renderer.clear(); renderer.render(scene, eye); }
    renderer.setRenderTarget(null); renderer.shadowMap.autoUpdate = auto; for (const o of see) o.m.visible = true; for (const o of ink) o.visible = true; } };
}
