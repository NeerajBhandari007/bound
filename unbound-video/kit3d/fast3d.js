// FAST 3D (2026-12-15): the same picture as scene_style.html, finished on the graphics chip instead of the processor.
//   bakeStatic(scene, isDynamic)  joins the room's hundreds of still pieces into a few meshes (same colours, same lines)
//   Finisher                      room light + corner shade + glow -> house colours -> room lines -> grain -> the characters
//                                 (2D cast filter) -> the player's picture finish. Same numbers as miko.js housePost(),
//                                 Character.mikoLook and engine/player.js; only WHERE it is worked out changed.
import * as THREE from 'three';
import { keepShadow, frameBox } from 'http://local/kit3d/onlychanged.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

let nid = 1;
export const newId = () => { const h = ((nid++ * 2654435761) >>> 8) & 0xffffff; return [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255]; };
export const WHITE_ID = [1, 1, 1];      // a thing that gets no lines (dust)
const _v = new THREE.Vector3();
const isDecal = o => !o.userData.solid && o.geometry && o.geometry.type === 'PlaneGeometry' && (o.getWorldScale(_v), o.geometry.parameters.width * o.geometry.parameters.height * _v.x * _v.y < 6);
const softFx = o => o.isMesh && o.material && o.material.transparent && o.material.depthWrite === false;

/** join every still, solid piece. isDynamic(o) = true for anything that moves, appears or is animated (with its children). */
export function bakeStatic(scene, isDynamic) {
  scene.updateMatrixWorld(true);
  const groups = new Map(), merged = new Set(); let before = 0;
  (function walk(o, dyn) {
    if (!o.visible) return; dyn = dyn || isDynamic(o);
    if (o.isMesh) { before++;
      const m = o.material, g = o.geometry;
      const ok = !dyn && !o.isInstancedMesh && !o.isSkinnedMesh && !Array.isArray(m) && !m.transparent && !m.vertexColors && !m.polygonOffset && !m.alphaTest && !o.userData.beam && !o.userData.sky && !o.userData.ink && !o.userData.charInk
        && (m.isMeshStandardMaterial || m.isMeshBasicMaterial) && !Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile') && g.attributes.position && g.attributes.normal;
      if (ok) {
        const key = [m.type, m.map ? m.map.uuid : '-', m.emissive ? m.emissive.getHex() + '*' + m.emissiveIntensity : '-', m.emissiveMap ? m.emissiveMap.uuid : '-', m.roughness, m.metalness, m.side, m.fog, m.flatShading, m.toneMapped, o.castShadow, o.receiveShadow, o.renderOrder, o.layers.mask, isDecal(o), !!o.userData.noLine].join('|');
        if (!groups.has(key)) groups.set(key, []); groups.get(key).push(o); merged.add(o);
      }
    }
    for (const c of o.children) walk(c, dyn);
  })(scene, false);
  const out = [];
  for (const list of groups.values()) {
    const geos = list.map(o => {
      const s = o.geometry, g = new THREE.BufferGeometry(), n = s.attributes.position.count;
      g.setAttribute('position', s.attributes.position.clone()); g.setAttribute('normal', s.attributes.normal.clone());
      g.setAttribute('uv', s.attributes.uv ? s.attributes.uv.clone() : new THREE.BufferAttribute(new Float32Array(n * 2), 2));
      const c = o.material.color, col = new Float32Array(n * 3), id = new Float32Array(n * 3), q = newId();
      for (let i = 0; i < n; i++) { col.set([c.r, c.g, c.b], i * 3); id.set(q, i * 3); }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('oid', new THREE.BufferAttribute(id, 3));
      const ix = s.index ? Array.from(s.index.array) : Array.from({ length: n }, (_, i) => i);
      if (o.matrixWorld.determinant() < 0) for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 2]; ix[i + 2] = t; }
      g.setIndex(ix); g.applyMatrix4(o.matrixWorld); return g; });
    const a = list[0], mat = a.material.clone(); mat.color.set(0xffffff); mat.vertexColors = true;
    const m = new THREE.Mesh(mergeGeometries(geos, false), mat); geos.forEach(g => g.dispose());
    m.castShadow = a.castShadow; m.receiveShadow = a.receiveShadow; m.renderOrder = a.renderOrder; m.layers.mask = a.layers.mask;
    m.userData.baked = true; m.userData.noLine = isDecal(a) || !!a.userData.noLine; m.matrixAutoUpdate = false; out.push(m);
  }
  // the originals leave the scene (one that still carries a live child only stops drawing)
  const live = new Map();
  (function f(o, dyn) { dyn = dyn || isDynamic(o); let l = dyn || !o.isMesh && !o.isGroup && o.type !== 'Object3D'; if (o.isMesh && o.visible && !merged.has(o)) l = true; /* a hidden part of a thing that moves or switches is kept (the green lamp was thrown away, 2026-12-19) */ for (const c of o.children) if (f(c, dyn)) l = true; live.set(o, l); return l; })(scene);
  (function cut(o) { for (const c of o.children.slice()) { if (!live.get(c) && c.userData.bone) continue; /* an empty joint of a body is still needed: the hand point */ if (!live.get(c)) o.remove(c); else { if (merged.has(c)) c.layers.disableAll(); cut(c); } } })(scene);
  out.forEach(m => scene.add(m)); scene.updateMatrixWorld(true);
  let after = 0; scene.traverse(o => { if (o.isMesh) after++; });
  return { before, merged: merged.size, into: out.length, after };
}

// ------------------------------------------------------------------------------------------------ shaders
const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const pass = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader, depthTest: false, depthWrite: false, blending: THREE.NoBlending, toneMapped: false });

// miko.housePost: haze, dusky edges, house colours, pale haze, soft highlights; then the room lines and the grain
const HOUSE = `uniform sampler2D t, tE; uniform vec2 size, F; uniform float seed; uniform vec4 crop;
  uniform vec4 vc[4]; uniform float va[4]; uniform float vr; uniform vec3 edge; uniform vec3 ec; uniform float hz;
  uniform float sL[5], tL[5]; uniform float own, cs, S, any, night, outD, keepC, bright, grainK, lineK; uniform vec2 dab[3]; varying vec2 vUv;
  vec4 grad(float x){ if (x <= va[0]) return vc[0]; for (int i = 1; i < 4; i++) if (x <= va[i]) return mix(vc[i-1], vc[i], (x - va[i-1]) / max(1e-5, va[i] - va[i-1])); return vc[3]; }
  vec3 screenA(vec3 b, vec4 s){ return mix(b, b + s.rgb - b * s.rgb, s.a); }
  float lin1(float c){ return c <= 0.04045 ? c / 12.92 : pow((c + 0.055) / 1.055, 2.4); }
  float gam1(float c){ return c <= 0.0031308 ? 12.92 * c : 1.055 * pow(c, 1.0 / 2.4) - 0.055; }
  float cb(float x){ return sign(x) * pow(abs(x), 1.0 / 3.0); }
  vec3 toLab(vec3 c){ float r = lin1(c.r), g = lin1(c.g), b = lin1(c.b);
    float l = cb(0.4122214708*r + 0.5363325363*g + 0.0514459929*b), m = cb(0.2119034982*r + 0.6806995451*g + 0.1073969566*b), s = cb(0.0883024619*r + 0.2817188376*g + 0.6299787005*b);
    return vec3(0.2104542553*l + 0.7936177850*m - 0.0040720468*s, 1.9779984951*l - 2.4285922050*m + 0.4505937099*s, 0.0259040371*l + 0.7827717662*m - 0.8086757660*s); }
  vec3 toRgb(float L, float a, float b){ float l = L + 0.3963377774*a + 0.2158037573*b, m = L - 0.1055613458*a - 0.0638541728*b, s = L - 0.0894841775*a - 1.2914855480*b; l = l*l*l; m = m*m*m; s = s*s*s;
    vec3 v = clamp(vec3(4.0767416621*l - 3.3077115913*m + 0.2309699292*s, -1.2684380046*l + 2.6097574011*m - 0.3413193965*s, -0.0041960771*l - 0.7034186147*m + 1.7076147010*s), 0.0, 1.0);
    return vec3(gam1(v.r), gam1(v.g), gam1(v.b)); }
  float sm(float a, float b, float x){ float q = clamp((x - a) / (b - a), 0.0, 1.0); return q * q * (3.0 - 2.0 * q); }
  float mapL(float x){ int i = x > sL[3] ? 3 : x > sL[2] ? 2 : x > sL[1] ? 1 : 0; float a0 = sL[i], a1 = sL[i+1], b0 = tL[i], b1 = tL[i+1];
    float y = b0 + (x - a0) / max(1e-4, a1 - a0) * (b1 - b0); if (bright > 0.5) y = max(y, x - 0.06); return clamp(x + (y - x) * S, 0.0, 1.0); }
  vec3 gradeC(vec3 d){ vec3 q = toLab(d); float L = q.x, a = q.y, b = q.z;
    float wH = sm(sL[2], sL[3] + 0.05, L), wS = 1.0 - sm(sL[1] - 0.05, sL[2], L), wM = max(0.0, 1.0 - wH - wS), wB = sm(0.1, 0.28, L), vB = bright > 0.5 ? 0.3 : 1.0;
    float vS = vB * (any > 0.5 ? 0.6 : night > 0.5 ? 0.0 : 1.0) * (outD > 0.5 && a < -0.012 ? 0.25 : 1.0);
    if (bright > 0.5 && length(vec2(a, b)) < 0.07) { float k2 = 1.0 - 0.75 * sm(sL[1], sL[2], L); a *= k2; b *= k2; }
    float Cx = length(vec2(a, b)), Cm = 0.3, kC = Cx > Cm ? (Cm + (Cx - Cm) * 0.4) / Cx : 1.0; a *= kC; b *= kC;
    vec3 rgb = toRgb(mapL(L), a * cs + (dab[0].x*wS + dab[1].x*wM + dab[2].x*wH) * wB * vB + (0.0*wS + 0.004*wH) * vS, b * cs + (dab[0].y*wS + dab[1].y*wM + dab[2].y*wH) * wB * vB + (-0.008*wS + 0.016*wH) * vS);
    float wG = sm(sL[4], sL[4] + 0.12, L) * (night > 0.5 ? 1.0 : 0.5); if (keepC > 0.5) wG = max(wG, sm(0.15, 0.19, Cx)); return mix(rgb, d, wG); }
  float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  void main(){ vec2 g = vec2(vUv.x, 1.0 - vUv.y), gp = g * size, p = (crop.xy + g * crop.zw) * size; vec3 c = clamp(texture2D(t, vUv).rgb, 0.0, 1.0);
    vec2 f = vec2(clamp(F.x, 0.05, 0.95), clamp(F.y, 0.2, 0.8)) * size;
    c = screenA(c, grad(clamp(length(p - f) / (size.x * vr), 0.0, 1.0)));
    { // the canvas gradient between two circles
      vec2 c0 = ec.xy * size, dc = size * 0.5 - c0, q = p - c0; float r0 = ec.z * size.x, dr = 0.78 * size.x - r0;
      float A = dot(dc, dc) - dr * dr, B = dot(q, dc) + r0 * dr, C = dot(q, q) - r0 * r0, D = sqrt(max(0.0, B * B - A * C)), t1 = (B + D) / A, t2 = (B - D) / A, tt = max(t1, t2);
      if (r0 + tt * dr < 0.0) tt = min(t1, t2); c *= mix(vec3(1.0), mix(edge, vec3(1.0), 0.9), clamp(tt, 0.0, 1.0)); }
    if (own < 0.5) { c = gradeC(c);
    { vec2 h = vec2(clamp(F.x, 0.1, 0.9), clamp(F.y, 0.25, 0.7)) * size; float r = length(p - h) / (size.x * 0.7);
      vec4 a = vec4(vec3(240.0, 226.0, 236.0) / 255.0, hz), b = vec4(vec3(225.0, 210.0, 228.0) / 255.0, hz * 0.45), e = vec4(vec3(210.0, 200.0, 225.0) / 255.0, 0.0);
      c = screenA(c, r < 0.55 ? mix(a, b, r / 0.55) : mix(b, e, clamp((r - 0.55) / 0.45, 0.0, 1.0))); } }   // own = a room made with the Miko room kit: it has its colours already
    const float K = 200.0 / 255.0; c = mix(c, K + (c - K) * 0.45, step(K, c));
    float e = texture2D(tE, vUv).r * 0.5 * lineK; c *= 1.0 - e * vec3(1.0, 0.95, 0.85);
    c += (hash(floor(gp) + seed * vec2(17.13, 9.71)) - 0.5) * 256.0 * 0.035 / 255.0 * grainK;
    gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0); }`;
const EDGE = `uniform sampler2D tN, tI; uniform vec2 px; varying vec2 vUv; vec3 N(vec2 u){ return texture2D(tN, u).xyz * 2.0 - 1.0; }
  void main(){ vec3 n0 = N(vUv); vec4 i0 = texture2D(tI, vUv); float e = 0.0; if (i0.r > 0.995 && i0.g > 0.995 && i0.b > 0.995) { gl_FragColor = vec4(0.0); return; }
    for (int i = 0; i < 12; i++) { float a = float(i) * 0.5236; vec2 o = vec2(cos(a), sin(a)) * px; e += max(step(0.004, distance(texture2D(tI, vUv + o), i0)), smoothstep(0.25, 0.45, 1.0 - dot(n0, N(vUv + o)))); }
    gl_FragColor = vec4(clamp(e / 12.0 * 2.2, 0.0, 1.0), 0.0, 0.0, 1.0); }`;
// characters: shrink the big drawing, in picture colours (sRGB), colour still multiplied by coverage
const SHRINK = `uniform sampler2D t; uniform vec2 px; varying vec2 vUv;
  vec4 S(vec2 o){ vec4 c = texture2D(t, vUv + o * px); if (c.a < 0.002) return vec4(0.0); vec3 k = clamp(c.rgb / c.a, 0.0, 1.0); k = mix(k * 12.92, 1.055 * pow(k, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, k)); return vec4(k * c.a, c.a); }
  void main(){ vec4 c = vec4(0.0); for (int y = 0; y < SS; y++) for (int x = 0; x < SS; x++) c += S(vec2(float(x), float(y)) - float(SS - 1) * 0.5); gl_FragColor = c / float(SS * SS); }`;
// "here, but not where the shifted copy is"
const OUTSIDE = `uniform sampler2D t; uniform vec2 off; uniform float ch; varying vec2 vUv; float A(vec2 u){ vec4 c = texture2D(t, u); return ch < 0.5 ? c.a : c.r; }
  void main(){ gl_FragColor = vec4(A(vUv) * (1.0 - A(vUv - off)), 0.0, 0.0, 1.0); }`;
const ERODE = `uniform sampler2D t; uniform vec2 d; uniform float r, ch; varying vec2 vUv;
  void main(){ float m = 1.0; for (int i = -12; i <= 12; i++) { if (abs(float(i)) > r) continue; vec4 c = texture2D(t, vUv + d * float(i)); m = min(m, ch < 0.5 ? c.a : c.r); } gl_FragColor = vec4(m, 0.0, 0.0, 1.0); }`;
const BLUR = `uniform sampler2D t; uniform vec2 d; uniform float s, zero; varying vec2 vUv;
  vec4 T(vec2 u){ if (zero > 0.5 && (u.x < 0.0 || u.y < 0.0 || u.x > 1.0 || u.y > 1.0)) return vec4(0.0); return texture2D(t, u); }
  void main(){ float R = max(1.0, ceil(s * 3.0)), st = max(1.0, R / 18.0), w = 0.0; vec4 c = vec4(0.0);
    for (int i = -18; i <= 18; i++) { float x = float(i) * st; if (abs(x) > R + 0.01) continue; float g = exp(-x * x / (2.0 * s * s)); c += T(vUv + d * x) * g; w += g; } gl_FragColor = c / w; }`;
const CAST = `uniform sampler2D tR, tM, tS, tL2, tL1; uniform mat3 cm; uniform vec3 wl, shadeC, pale; varying vec2 vUv;
  void main(){ vec3 room = texture2D(tR, vUv).rgb; vec4 m = texture2D(tM, vUv); vec4 o = vec4(0.0);
    if (m.a > 0.002) { vec3 k = clamp(cm * (m.rgb / m.a) + wl, 0.0, 1.0); o = vec4(k * m.a, m.a);
      float s = texture2D(tS, vUv).r * m.a * 0.5; o = vec4(shadeC, 1.0) * s + o * (1.0 - s);
      float l = texture2D(tL2, vUv).r * texture2D(tL1, vUv).r * 0.35; o = vec4(pale, 1.0) * l + o * (1.0 - l); }
    gl_FragColor = vec4(o.rgb + room * (1.0 - o.a), 1.0); }`;
// CLOSE-UP BLUR (the Miko rule in engine/player.js): what stands behind the people of the shot goes soft, they and all in front stay sharp
const CUT = `uniform sampler2D t, tD, tP; uniform float far, near, at, ppl; varying vec2 vUv;
  void main(){ float d = texture2D(tD, vUv).r, z = near * far / (far - d * (far - near)); float m = max(smoothstep(at, at + 0.25, z), ppl * texture2D(tP, vUv).a); /* a background person is soft all over, whatever is behind them (2026-12-17: half a face was sharp) */ gl_FragColor = vec4(texture2D(t, vUv).rgb * m, m); }`;
const SOFTEN = `uniform sampler2D t, tS, tC; varying vec2 vUv; void main(){ vec3 c = texture2D(t, vUv).rgb; vec4 s = texture2D(tS, vUv); float m = texture2D(tC, vUv).a; gl_FragColor = vec4(mix(c, s.rgb / max(s.a, 0.01), m), 1.0); }`;
const LAY = `uniform sampler2D t, tM; varying vec2 vUv; void main(){ vec4 m = texture2D(tM, vUv); gl_FragColor = vec4(m.rgb + texture2D(t, vUv).rgb * (1.0 - m.a), 1.0); }`;
const HI = `uniform sampler2D t; uniform vec2 px; varying vec2 vUv; vec3 h(vec2 o){ return clamp(texture2D(t, vUv + o * px).rgb * 2.2 - 1.25, 0.0, 1.0); }
  void main(){ gl_FragColor = vec4((h(vec2(-1.0,-1.0)) + h(vec2(1.0,-1.0)) + h(vec2(-1.0,1.0)) + h(vec2(1.0,1.0))) * 0.25, 1.0); }`;
// engine/player.js MIKO LOOK: glow, violet soft light, cooler colour, dark edges, contrast; impact frame / flash; speed lines on top
const FINISH = `uniform sampler2D t, tG, tO; uniform float imp, flash, over; varying vec2 vUv;
  float lum(vec3 c){ return dot(c, vec3(0.3, 0.59, 0.11)); }
  vec3 setLum(vec3 c, float l){ c += l - lum(c); float n = min(c.r, min(c.g, c.b)), x = max(c.r, max(c.g, c.b)); l = lum(c); if (n < 0.0) c = l + (c - l) * l / (l - n); if (x > 1.0) c = l + (c - l) * (1.0 - l) / (x - l); return c; }
  vec3 soft(vec3 b, vec3 s){ vec3 D = mix(((16.0 * b - 12.0) * b + 4.0) * b, sqrt(b), step(0.25, b)); return mix(b - (1.0 - 2.0 * s) * b * (1.0 - b), b + (2.0 * s - 1.0) * (D - b), step(0.5, s)); }
  void main(){ vec3 c = texture2D(t, vUv).rgb, g = texture2D(tG, vUv).rgb * 0.12; c = c + g - c * g;
    float sw = 1.0 - smoothstep(0.04, 0.3, lum(c));   /* TOI TEST: violet only in the deepest shadows, no dark edges */
    c = mix(c, soft(c, vec3(94.0, 74.0, 158.0) / 255.0), 0.0 * sw);
    c = clamp((c - 0.5) * 1.04 + 0.5, 0.0, 1.0); const float s = 1.3;
    c = clamp(vec3(dot(c, vec3(0.213 + 0.787*s, 0.715 - 0.715*s, 0.072 - 0.072*s)), dot(c, vec3(0.213 - 0.213*s, 0.715 + 0.285*s, 0.072 - 0.072*s)), dot(c, vec3(0.213 - 0.213*s, 0.715 - 0.715*s, 0.072 + 0.928*s))), 0.0, 1.0);
    if (imp > 0.5) { float l = dot(c, vec3(0.299, 0.587, 0.114)); bool b = (l > 110.0 / 255.0) != (imp > 1.5); c = b ? vec3(251.0, 242.0, 228.0) / 255.0 : vec3(36.0, 29.0, 56.0) / 255.0; }
    c = mix(c, vec3(251.0, 242.0, 228.0) / 255.0, flash);
    if (over > 0.5) { vec4 o = texture2D(tO, vUv); c = o.rgb + c * (1.0 - o.a); }
    gl_FragColor = vec4(c, 1.0); }`;

// the 2D cast filter's own numbers, read out of Character.mikoLook so there is one source
function castNumbers(tone, side, px) {
  const s = window.Character.mikoLook('', Object.assign({}, tone, { side }), px, 'q'), hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  const off = [...s.matchAll(/<feOffset[^>]*dx="([^"]+)" dy="([^"]+)"/g)].map(m => [+m[1], +m[2]]), sd = [...s.matchAll(/stdDeviation="([^"]+)"/g)].map(m => +m[1]), fl = [...s.matchAll(/flood-color="([^"]+)"/g)].map(m => hex(m[1]));
  return { m: s.match(/values="([^"]+)"/)[1].trim().split(/\s+/).map(Number), shadeOff: off[0], rimOff: off[1], shadeBlur: sd[0], rimBlur: sd[1], erode: +s.match(/radius="([^"]+)"/)[1], shadeC: fl[0], pale: fl[1] };
}

export class Finisher {
  /** o: { renderer, scene, camera, W, H, soft (miko.soft), st (the house state), target (house_style TARGET set), tone, ss, msaa, aoScale } */
  constructor(o) {
    Object.assign(this, { ss: 3, msaa: 0, aoScale: 0.5 }, o); const { W, H, renderer, scene, camera } = this; this.kept = keepShadow(renderer);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.qs = new THREE.Scene(); this.qs.add(this.quad); this.oc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const rt = (w, h, x) => new THREE.WebGLRenderTarget(Math.ceil(w), Math.ceil(h), Object.assign({ depthBuffer: false }, x));
    // one drawing gives the room's surface directions + piece numbers + depth: used by the corner shade AND the lines
    this.rtG = new THREE.WebGLRenderTarget(W, H, { count: 2, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: new THREE.DepthTexture(W, H, THREE.UnsignedIntType) });
    this.gmat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, uniforms: { uId: { value: new THREE.Vector3() }, uAttr: { value: 0 }, uDbl: { value: 0 } },
      vertexShader: 'in vec3 oid; uniform vec3 uId; uniform float uAttr; out vec3 vN; flat out vec3 vI; void main(){ vN = normalMatrix * normal; vI = uAttr > 0.5 ? oid : uId; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'layout(location = 0) out vec4 oN; layout(location = 1) out vec4 oI; uniform float uDbl; in vec3 vN; flat in vec3 vI; void main(){ if (uDbl < 0.5 && !gl_FrontFacing) discard; vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0); oN = vec4(n * 0.5 + 0.5, 1.0); oI = vec4(vI, 1.0); }' });
    this.comp = new EffectComposer(renderer); this.comp.setPixelRatio(1); this.comp.setSize(W, H); this.comp.addPass(new RenderPass(scene, camera));
    if (this.aoScale > 0) {
      this.ao = new GTAOPass(scene, camera, W, H); this.ao.setGBuffer(this.rtG.depthTexture, this.rtG.textures[0]); this.ao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.5, thickness: 1, scale: this.soft.ao, samples: 16 }); this.ao.blendIntensity = this.soft.ao;
      this.comp.addPass(this.ao); this.ao.setSize(Math.round(W * this.aoScale), Math.round(H * this.aoScale)); }
    this.comp.addPass(new UnrealBloomPass(new THREE.Vector2(W / 4, H / 4), this.soft.bloom, 0.6, 0.82)); this.comp.addPass(new OutputPass());
    const R = THREE.RedFormat; this.rtE = rt(W, H, { format: R }); this.rtA = rt(W, H); this.rtB = rt(W, H); this.rtS = rt(W, H);
    this.rtM = new THREE.WebGLRenderTarget(W * this.ss, H * this.ss, { colorSpace: THREE.SRGBColorSpace, samples: this.msaa, stencilBuffer: true, minFilter: THREE.LinearFilter, generateMipmaps: false });
    this.lv = [1, 2, 4].map(d => [rt(W / d, H / d, { format: R }), rt(W / d, H / d, { format: R })]); this.rim = [0, 1, 2].map(() => rt(W, H, { format: R })); this.gl = [rt(W / 4, H / 4), rt(W / 4, H / 4)];
    const u = v => ({ value: v }), V2 = (x = 0, y = 0) => new THREE.Vector2(x, y), V3 = () => new THREE.Vector3();
    this.p = {
      edge: pass({ tN: u(this.rtG.textures[0]), tI: u(this.rtG.textures[1]), px: u(V2(1 / W, 1 / H)) }, EDGE),
      house: pass(this.houseUniforms(), HOUSE),
      shrink: pass({ t: u(this.rtM.texture), px: u(V2(1 / (W * this.ss), 1 / (H * this.ss))) }, SHRINK.replaceAll('SS', String(Math.ceil(this.ss)))),
      out: pass({ t: u(null), off: u(V2()), ch: u(0) }, OUTSIDE), erode: pass({ t: u(null), d: u(V2()), r: u(1), ch: u(0) }, ERODE), blur: pass({ t: u(null), d: u(V2()), s: u(1), zero: u(0) }, BLUR),
      cast: pass({ tR: u(this.rtA.texture), tM: u(this.rtS.texture), tS: u(null), tL2: u(null), tL1: u(null), cm: u(new THREE.Matrix3()), wl: u(V3()), shadeC: u(V3()), pale: u(V3()) }, CAST),
      cut: pass({ tP: u(null), ppl: u(0), t: u(this.rtA.texture), tD: u(this.rtG.depthTexture), near: u(0.05), far: u(140), at: u(1) }, CUT), soften: pass({ t: u(this.rtA.texture), tS: u(null), tC: u(null) }, SOFTEN), lay: pass({ t: u(this.rtA.texture), tM: u(this.rtS.texture) }, LAY),
      hi: pass({ t: u(this.rtB.texture), px: u(V2(1 / W, 1 / H)) }, HI), finish: pass({ t: u(this.rtB.texture), tG: u(null), tO: u(null), imp: u(0), flash: u(0), over: u(0) }, FINISH) };
    this.depthOnly = new THREE.MeshBasicMaterial({ colorWrite: false }); this.index();
  }
  /** call again if things are added to the scene: who gets lines, who hides in which drawing */
  index() {
    this.noG = []; this.fx = []; const gm = this.gmat;
    this.scene.traverse(o => { if (!o.isMesh) return; const ud = o.userData;
      if (ud.ink || ud.charInk || ud.beam || ud.sky || softFx(o) || ud.noLine || (!ud.baked && isDecal(o))) this.noG.push(o);
      if (ud.beam || ud.sky || softFx(o)) this.fx.push(o);
      if (!ud.baked && !ud.oid) ud.oid = newId(); const dbl = [].concat(o.material)[0].side === THREE.DoubleSide ? 1 : 0;
      o.onBeforeRender = (r, s, c, g, m) => { if (m !== gm) return; const U = gm.uniforms; U.uAttr.value = ud.baked ? 1 : 0; if (ud.oid) U.uId.value.fromArray(ud.oid); U.uDbl.value = dbl; gm.uniformsNeedUpdate = true; }; });
  }
  houseUniforms() {
    const st = this.st, n = st.night, P = st.place, T = this.target, G = st.G, u = v => ({ value: v }), c4 = (r, g, b, a) => new THREE.Vector4(r / 255, g / 255, b / 255, a);
    const stops = n ? [[0, c4(255, 190, 130, P.night.veil)], ...P.night.haze.map(([at, c, a]) => [at, c4(...c.split(',').map(Number), a)])] : [[0, c4(255, 214, 170, 0.32)], [0.5, c4(230, 190, 170, 0.13)], [1, c4(200, 170, 180, 0.04)]];
    while (stops.length < 4) stops.push(stops[stops.length - 1]); const e = (n ? P.night.edge : '150,120,140').split(',').map(Number);
    return { t: u(null), tE: u(this.rtE ? this.rtE.texture : null), size: u(new THREE.Vector2(this.W, this.H)), F: u(new THREE.Vector2(0.5, 0.42)), seed: u(0), crop: u(new THREE.Vector4(0, 0, 1, 1)), vc: u(stops.map(s => s[1])), va: u(stops.map(s => s[0])), vr: u(n ? 0.6 : 0.75),
      edge: u(new THREE.Vector3(e[0] / 255, e[1] / 255, e[2] / 255)), ec: u(new THREE.Vector3()), hz: u(n ? 0.06 : 0.14), sL: u(G.M.L.slice()), tL: u(T.L.slice()), cs: u(G.cs), S: u(0.85), own: u(this.own ? 1 : 0), any: u(st.any ? 1 : 0), night: u(n ? 1 : 0), keepC: u(st.keep ? 1 : 0), outD: u(st.out ? 1 : 0),
      bright: u(st.out && G.M.L[2] > T.L[3] ? 1 : 0), grainK: u(0), lineK: u(0), dab: u(G.dab.map(d => new THREE.Vector2(d[0], d[1]))) };
  }
  q(mat, target) { this.quad.material = mat; this.renderer.setRenderTarget(target); this.renderer.render(this.qs, this.oc); }
  blur(src, pair, sigma, d, zero) { const b = this.p.blur, U = b.uniforms; U.s.value = Math.max(0.3, sigma / d); U.zero.value = zero ? 1 : 0;
    U.t.value = src; U.d.value.set(d / this.W, 0); this.q(b, pair[1]); U.t.value = pair[1].texture; U.d.value.set(0, d / this.H); this.q(b, pair[0]); return pair[0].texture; }
  /** f: { focus: [x, y], seed, side, px (one 2D unit on screen), imp, flash, over (texture or null) } */
  render(f) {
    const { renderer: r, scene, camera, W, H } = this, tick = this.tick || (() => {}); scene.updateMatrixWorld(); const auto = scene.matrixWorldAutoUpdate; scene.matrixWorldAutoUpdate = false;
    const tm = r.toneMapping, bg = scene.background, fog = scene.fog, hide = l => { const h = l.filter(o => o.visible); h.forEach(o => { o.visible = false; }); return () => h.forEach(o => { o.visible = true; }); };
    if (this.mirrors) { r.toneMapping = tm; this.mirrors.render(camera, () => { camera.layers.set(0); r.shadowMap.autoUpdate = true; this.comp.renderToScreen = false; this.comp.render(0); }); tick('mirrors'); }
    // 1 surfaces + lines
    r.shadowMap.autoUpdate = false; camera.layers.set(0); let back = hide(this.noG); scene.background = null; scene.fog = null; r.toneMapping = THREE.NoToneMapping; r.setClearColor(0x000000, 0);
    scene.overrideMaterial = this.gmat; r.setRenderTarget(this.rtG); r.clear(); r.render(scene, camera); scene.overrideMaterial = null; back(); scene.background = bg; scene.fog = fog; this.q(this.p.edge, this.rtE); r.toneMapping = tm; tick('surfaces+lines');
    // 2 the lit room, then its house colours
    r.shadowMap.autoUpdate = true; this.comp.renderToScreen = false; this.comp.render(0); r.shadowMap.autoUpdate = false; tick('room light');
    const h = this.p.house.uniforms, fx = Math.min(0.95, Math.max(0.05, f.focus[0])), n = this.st.night; h.t.value = this.comp.readBuffer.texture; h.tE.value = this.rtE.texture; h.F.value.set(f.focus[0], f.focus[1]); h.seed.value = f.seed % 997; if (f.crop) h.crop.value.fromArray(f.crop); else h.crop.value.set(0, 0, 1, 1); h.ec.value.set(fx < 0.5 ? 0.45 : 0.55, n ? 0.5 : 0.45, n ? 0.3 : 0.32); this.q(this.p.house, this.rtA); tick('room colours');
    // 3 the characters, drawn big, hidden where the room stands in front
    const people = only => { back = hide(this.fx); r.toneMapping = THREE.NoToneMapping; scene.background = null; r.setClearColor(0x000000, 0); const fb = this.wholeCast ? true : frameBox(scene, camera, W, H); for (const t of [this.rtM, this.rtS]) { t.scissorTest = false; r.setRenderTarget(t); r.clear(); } if (fb !== true) [[this.rtM, this.ss], [this.rtS, 1]].forEach(([t, k]) => { t.scissorTest = true; const q = fb || [0, 0, 0, 0]; t.scissor.set(q[0] * k, q[1] * k, q[2] * k, q[3] * k); }); r.setRenderTarget(this.rtM); r.autoClear = false; scene.overrideMaterial = this.depthOnly; r.render(scene, camera); scene.overrideMaterial = null;
      camera.layers.set(1); const un = only ? only() : null; r.render(scene, camera); if (un) un(); camera.layers.set(0); r.autoClear = true; back(); scene.background = bg; this.q(this.p.shrink, this.rtS); };
    const swap = list => () => { const was = list.filter(o => o.visible); was.forEach(o => { o.visible = false; }); return () => was.forEach(o => { o.visible = true; }); }, B = f.blur && f.blur.sigma > 0.4 ? f.blur : null, off = B && B.who && B.who.length ? B.who : null;
    let roomT = this.rtA.texture;
    if (B) { if (!this.rtC) { this.rtC = new THREE.WebGLRenderTarget(W, H, { depthBuffer: false, type: THREE.HalfFloatType }); const q = () => new THREE.WebGLRenderTarget(W / 2, H / 2, { depthBuffer: false, type: THREE.HalfFloatType }); this.cb = [q(), q()]; this.rtR = this.rtA.clone(); }
      let src = this.rtA.texture; if (off) { people(swap(B.sharp)); this.p.lay.uniforms.t.value = src; this.q(this.p.lay, this.rtR); src = this.rtR.texture; }      // background people behind them go soft too
      const c = this.p.cut.uniforms; c.t.value = src; c.near.value = camera.near; c.far.value = camera.far; c.at.value = B.at; c.ppl.value = off ? 1 : 0; c.tP.value = this.p.lay.uniforms.tM.value; this.q(this.p.cut, this.rtC); const soft = this.blur(this.rtC.texture, this.cb, B.sigma, 2);
      const k = this.p.soften.uniforms; k.t.value = src; k.tS.value = soft; k.tC.value = this.rtC.texture; this.q(this.p.soften, this.rtB); roomT = this.rtB.texture; if (!this.rtD) this.rtD = this.rtB.clone(); }
    people(off ? swap(off) : null); tick('characters');
    // 4 the 2D cast filter
    const N = Object.assign(castNumbers(this.tone, f.side, f.px), { m: [1.1181, -0.1073, -0.0108, 0, 0, -0.0319, 1.0427, -0.0108, 0, 0, -0.0319, -0.1073, 1.1392, 0, 0, 0, 0, 0, 1, 0] }),  /* VIVID (owner 2026-12-23): characters keep their own clean colours: no violet tint, full brightness, +15% colour */ o = this.p.out.uniforms, e = this.p.erode.uniforms, l = N.shadeBlur < 4 ? 0 : N.shadeBlur < 14 ? 1 : 2;
    o.t.value = this.rtS.texture; o.ch.value = 0; o.off.value.set(N.shadeOff[0] / W, -N.shadeOff[1] / H); this.q(this.p.out, this.lv[l][0]); const tS = this.blur(this.lv[l][0].texture, this.lv[l], N.shadeBlur, 1 << l);
    e.r.value = Math.round(N.erode); e.ch.value = 0; e.t.value = this.rtS.texture; e.d.value.set(1 / W, 0); this.q(this.p.erode, this.rim[1]); e.ch.value = 1; e.t.value = this.rim[1].texture; e.d.value.set(0, 1 / H); this.q(this.p.erode, this.rim[0]);
    o.t.value = this.rim[0].texture; o.ch.value = 1; o.off.value.set(N.rimOff[0] / W, -N.rimOff[1] / H); this.q(this.p.out, this.rim[1]); const tL = this.blur(this.rim[1].texture, [this.rim[1], this.rim[2]], N.rimBlur, 1);
    const c = this.p.cast.uniforms, m = N.m; c.tS.value = tS; c.tL2.value = tL; c.tL1.value = this.rim[0].texture; c.cm.value.set(m[0], m[1], m[2], m[5], m[6], m[7], m[10], m[11], m[12]); c.wl.value.set(m[4], m[9], m[14]); c.shadeC.value.fromArray(N.shadeC); c.pale.value.fromArray(N.pale); c.tR.value = roomT; const last = B ? this.rtD : this.rtB; this.q(this.p.cast, last); this.p.hi.uniforms.t.value = this.p.finish.uniforms.t.value = last.texture; tick('2D cast filter');
    // 5 the player's finish
    this.q(this.p.hi, this.gl[0]); const g = this.p.finish.uniforms; g.tG.value = this.blur(this.gl[0].texture, this.gl, 18, 4, true); g.imp.value = f.imp || 0; g.flash.value = f.flash || 0; g.over.value = f.over ? 1 : 0; g.tO.value = f.over || null; this.q(this.p.finish, null); tick('finish');
    r.toneMapping = tm; scene.matrixWorldAutoUpdate = auto; r.shadowMap.autoUpdate = true;
  }
}
