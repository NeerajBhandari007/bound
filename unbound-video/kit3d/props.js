// PROPS (2026-12-15): any ready-made glb (Polyfork, Sculta, ...) becomes a kit piece: its colours are gathered into a few flat
// paints, each its own piece, so the house look (miko.restyle pastel + light) and the room lines treat it like our own boxes.
// Add it to the scene BEFORE miko.restyle().   const p = await loadProp(url, { h: 0.8 }); k.S.add(p);
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const srgb = c => c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
/** o: { h: height in metres (default: as made), tol: how different two colours must be to stay apart, recolour: { '#from': '#to' } is not needed so far } */
export async function loadProp(url, o = {}) {
  const g = await new GLTFLoader().loadAsync(url), tol = o.tol || 0.16, out = new THREE.Group(), paints = []; g.scene.updateMatrixWorld(true);
  const pix = new Map(), pixels = map => { if (!map || !map.image) return null; if (!pix.has(map)) { const c = document.createElement('canvas'), i = map.image; c.width = i.width; c.height = i.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0); pix.set(map, x.getImageData(0, 0, c.width, c.height)); } return pix.get(map); }, lin = v => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  g.scene.traverse(m => { if (!m.isMesh) return; const s = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); s.applyMatrix4(m.matrixWorld);
    const P = s.attributes.position, N = s.attributes.normal, C = s.attributes.color, base = m.material.color || new THREE.Color(1, 1, 1), im = pixels(m.material.map), U = s.attributes.uv, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    for (let i = 0; i < P.count; i += 3) { const col = [0, 0, 0]; for (let j = 0; j < 3; j++) { col[0] += (C ? C.getX(i + j) : 1) * base.r / 3; col[1] += (C ? C.getY(i + j) : 1) * base.g / 3; col[2] += (C ? C.getZ(i + j) : 1) * base.b / 3; }
      if (im && U) { const wrap = v => ((v % 1) + 1) % 1, x = Math.min(im.width - 1, Math.floor(wrap((U.getX(i) + U.getX(i + 1) + U.getX(i + 2)) / 3) * im.width)), y = Math.min(im.height - 1, Math.floor(wrap((U.getY(i) + U.getY(i + 1) + U.getY(i + 2)) / 3) * im.height)), o = (y * im.width + x) * 4; for (let n = 0; n < 3; n++) col[n] *= lin(im.data[o + n] / 255); }
      const q = col.map(srgb); a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1); c.fromBufferAttribute(P, i + 2); const area = b.sub(a).cross(c.sub(a)).length() + 1e-9;
      const op = m.material.transparent ? Math.max(0.18, m.material.opacity) : 1;      // glass stays see-through
      let t = null, best = tol; for (const p of paints) { if (Math.abs(p.op - op) > 0.05) continue; const d = Math.hypot(p.c[0] - q[0], p.c[1] - q[1], p.c[2] - q[2]); if (d < best) { best = d; t = p; } }
      if (!t) { t = { c: q, op, w: 0, pos: [], nor: [] }; paints.push(t); }
      t.c = t.c.map((v, n) => (v * t.w + q[n] * area) / (t.w + area)); t.w += area;
      for (let j = 0; j < 3; j++) { t.pos.push(P.getX(i + j), P.getY(i + j), P.getZ(i + j)); t.nor.push(N.getX(i + j), N.getY(i + j), N.getZ(i + j)); } } });
  for (const t of paints) { const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(t.pos, 3)); s.setAttribute('normal', new THREE.Float32BufferAttribute(t.nor, 3)); s.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(t.pos.length / 3 * 2), 2));
    const m = new THREE.Mesh(s, new THREE.MeshToonMaterial({ color: new THREE.Color().setRGB(t.c[0], t.c[1], t.c[2], THREE.SRGBColorSpace), ...(t.op < 0.95 ? { transparent: true, opacity: t.op, depthWrite: false } : {}) })); m.castShadow = t.op >= 0.95; m.receiveShadow = true; out.add(m); }
  const bb = new THREE.Box3().setFromObject(out), size = bb.getSize(new THREE.Vector3()), k = o.h ? o.h / size.y : 1;   // stands on y = 0, centred
  for (const m of out.children) { m.geometry.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2); m.geometry.scale(k, k, k); }
  const h = new THREE.Group(); h.add(out); h.userData.size = size.multiplyScalar(k); h.userData.paints = paints.length; if (/mirror/i.test(url)) h.userData.mirror = true; /* its glass really reflects (mirror.js) */ return h;
}
