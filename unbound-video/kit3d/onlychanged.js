// ONLY WHAT CHANGED (2026-12-15): the same picture, less drawing. Nothing here may alter a single pixel.
//   keepShadow(renderer)          the soft shadow of a light is drawn again only around the things that moved, turned, came or went since the last picture
//   frameBox(scene, camera, ...)  the part of the picture where layer-1 things (people, what they hold) stand, so the big drawing of them skips the empty rest
import * as THREE from 'three';
const C = new THREE.Vector4(), shownUp = (o, f) => { if (!o.visible) return; f(o); for (const c of o.children) shownUp(c, f); };
/** a thing's own box, measured again when its shape changed */
function boxOf(o) { const g = o.geometry, p = g.attributes.position; if (!p) return null; const v = (p.version || 0) + '|' + p.count + '|' + (p.uuid || ''), u = g.userData; if (u._bv !== v || u._bp !== p) { g.computeBoundingBox(); u._bv = v; u._bp = p; } return g.boundingBox; }
const odd = o => o.isSkinnedMesh || o.isInstancedMesh || (o.morphTargetInfluences && o.morphTargetInfluences.length) || o.isLine || o.isPoints || o.isSprite;
/** the box of a thing through a matrix onto a w x h picture; null = cannot be told (behind the eye) */
function spread(box, M, w, h, R) { for (let i = 0; i < 8; i++) { C.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z, 1).applyMatrix4(M); if (!(C.w > 1e-4)) return false; const x = C.x / C.w * w, y = C.y / C.w * h; if (x < R[0]) R[0] = x; if (y < R[1]) R[1] = y; if (x > R[2]) R[2] = x; if (y > R[3]) R[3] = y; } return true; }
const M4 = new THREE.Matrix4(), none = () => [Infinity, Infinity, -Infinity, -Infinity], same = (a, b) => { for (let i = 0; i < 16; i++) if (a[i] !== b[i]) return false; return true; };

export function keepShadow(renderer, log = {}) {
  const map = renderer.shadowMap, draw = map.render, gl = renderer.getContext(); if (map._kept) return map._kept; const mem = new WeakMap(); log.full = log.part = log.none = 0; map._kept = log;
  map.render = function (lights, scene, camera) {
    if (map.enabled === false || (map.autoUpdate === false && map.needsUpdate === false) || !lights.length) return;
    if (map.type !== THREE.VSMShadowMap || log.off) return draw.call(map, lights, scene, camera);
    // who throws a shadow now, where, in which shape
    const now = new Map(); let strange = false; shownUp(scene, o => { if (!(o.isMesh || o.isLine || o.isPoints) || !(o.castShadow || o.receiveShadow) || !o.layers.test(camera.layers)) return; if (odd(o)) { strange = true; return; } const b = boxOf(o); if (b) now.set(o, b); });
    for (const L of lights) { const S = L.shadow, was = mem.get(L), size = S.mapSize.x; let R = none(), all = strange || !was || was.map !== S.map || !S.map || S.isPointLightShadow || S.autoUpdate === false || was.rad !== S.radius || was.n !== S.blurSamples;
      if (!all) { S.updateMatrices(L); all = !same(was.M, S.matrix.elements); }
      if (!all) { for (const [o, b] of now) { const w = was.who.get(o), m = o.matrixWorld.elements, mat = [].concat(o.material).map(q => q.uuid + q.visible + q.side + q.alphaTest).join(); if (w && w.v === o.geometry.userData._bv && w.g === o.geometry && w.mat === mat && same(w.m, m)) continue; M4.multiplyMatrices(S.matrix, o.matrixWorld); if (!spread(b, M4, size, size, R)) { all = true; break; } if (w) grow(R, w.r); }
        if (!all) for (const [o, w] of was.who) if (!now.has(o)) grow(R, w.r); }
      const e = Math.ceil(S.radius) + 3; let x0 = Math.floor(R[0] - e), y0 = Math.floor(R[1] - e), x1 = Math.ceil(R[2] + e), y1 = Math.ceil(R[3] + e); x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(size, x1); y1 = Math.min(size, y1); const w = x1 - x0, h = y1 - y0;
      if (!all && w * h > size * size * 0.75 && w > 0 && h > 0) all = true;
      if (all) { draw.call(map, [L], scene, camera); log.full++; }
      else if (!(w > 0 && h > 0)) { log.none++; }
      else { // a second sheet: draw and blur only this part there, then copy the finished part over
        const keep = S.map, q = was.sheet || (was.sheet = new THREE.WebGLRenderTarget(size, size)), a = new THREE.Vector4(Math.max(0, x0 - e), Math.max(0, y0 - e), 0, 0); a.z = Math.min(size, x1 + e) - a.x; a.w = Math.min(size, y1 + e) - a.y; const cur = renderer.getRenderTarget(), face = renderer.getActiveCubeFace(), mip = renderer.getActiveMipmapLevel();
        for (const t of [q, S.mapPass]) { t.scissor.copy(a); t.scissorTest = true; } S.map = q; draw.call(map, [L], scene, camera); S.map = keep; S.mapPass.scissorTest = false;
        const P = renderer.properties, st = renderer.state; st.setScissorTest(false); st.bindFramebuffer(gl.DRAW_FRAMEBUFFER, P.get(keep).__webglFramebuffer); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, P.get(q).__webglFramebuffer); gl.blitFramebuffer(x0, y0, x1, y1, x0, y0, x1, y1, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, P.get(keep).__webglFramebuffer);
        renderer.setRenderTarget(null); renderer.setRenderTarget(cur, face, mip); log.part++; log.area = (log.area || 0) + w * h / size / size; }
      const who = new Map(); for (const [o, b] of now) { const w0 = was && was.who.get(o), m = o.matrixWorld.elements, mat = [].concat(o.material).map(q => q.uuid + q.visible + q.side + q.alphaTest).join(); if (!all && w0 && w0.v === o.geometry.userData._bv && w0.g === o.geometry && w0.mat === mat && same(w0.m, m)) { who.set(o, w0); continue; } const r = none(); M4.multiplyMatrices(S.matrix, o.matrixWorld); if (!spread(b, M4, size, size, r)) { r[0] = r[1] = 0; r[2] = r[3] = size; } who.set(o, { v: o.geometry.userData._bv, g: o.geometry, mat, m: Float64Array.from(m), r }); }
      mem.set(L, { who, map: S.map, M: Float64Array.from(S.matrix.elements), rad: S.radius, n: S.blurSamples, sheet: was && was.sheet }); }
    map.needsUpdate = false; };
  return log; }
const grow = (R, r) => { if (r[0] < R[0]) R[0] = r[0]; if (r[1] < R[1]) R[1] = r[1]; if (r[2] > R[2]) R[2] = r[2]; if (r[3] > R[3]) R[3] = r[3]; };

/** -> [x, y, w, h] of a W x H picture (from the bottom left), null = nobody, true = the whole picture. layer 1 = people and what they hold; the outline is at most 3 cm outside them */
const VP = new THREE.Matrix4(), B = new THREE.Box3();
export function frameBox(scene, camera, W, H) { VP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); const R = none(); let all = false;
  shownUp(scene, o => { if (all || !(o.isMesh || o.isLine || o.isPoints || o.isSprite) || !(o.layers.mask & 2)) return; if (odd(o)) { all = true; return; } const b = boxOf(o); if (!b) return; B.copy(b).applyMatrix4(o.matrixWorld).expandByScalar(0.03); const r = none(); if (!spread(B, VP, 1, 1, r)) all = true; else grow(R, r); });
  if (all) return true; const x0 = Math.max(0, Math.floor((R[0] + 1) / 2 * W) - 2), y0 = Math.max(0, Math.floor((R[1] + 1) / 2 * H) - 2), x1 = Math.min(W, Math.ceil((R[2] + 1) / 2 * W) + 2), y1 = Math.min(H, Math.ceil((R[3] + 1) / 2 * H) + 2); return x1 > x0 && y1 > y0 ? [x0, y0, x1 - x0, y1 - y0] : null; }
