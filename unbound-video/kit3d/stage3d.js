// STAGE (2026-12-15): one of our rooms, ready for 3D people and props, in the house look, drawn by the fast way (fast3d.js).
//   const st = await openRoom('bedroom_day', { without: ['chair'] });      // without: room pieces that make way for a ready-made prop
//   st.scene.add(prop) ...                                                // every prop BEFORE ready()
//   st.ready({ people: [mike], moving: [mug], views: { walk: () => {pose + camera}, ... } });   // views: one call per shot that sets its first picture
//   st.draw('walk', frameNumber, mike)                                     // after posing people and setting st.camera
// The page needs <canvas id="out" width=1920 height=1080> and engine/lib/util.js + character.js (see examples/home.html).
import { findMirrors, makeMirrors } from 'http://local/kit3d/mirror.js'; import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { makeKit } from 'http://local/w3d/kit.js';
import * as miko from 'http://local/w3d/miko.js';
import { bakeStatic, Finisher } from 'http://local/kit3d/fast3d.js';
import { wholeRoom } from 'http://local/kit3d/wholeroom.js';
import { realDoors } from 'http://local/kit3d/doors.js';
const OUT_CV = document.getElementById('out'), W = (OUT_CV && OUT_CV.width) || 1920, H = (OUT_CV && OUT_CV.height) || 1080;      // the page says how big the picture is (a half-size draft, an upright Short)

export async function openRoom(name, o = {}) {
  // 'plan/<name>' = a room written as a short list (kit3d/roomplan.js), anything else = locations/w3d/rooms/<name>.js
  const mod = await import(name.startsWith('plan/') ? `http://local/kit3d/rooms/${name.slice(5)}.js` : `http://local/w3d/rooms/${name}.js`); const ROOM = mod.default || mod; if (ROOM.load) await ROOM.load();
  const glc = document.createElement('canvas'); glc.width = W; glc.height = H;
  const renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: true, alpha: true, preserveDrawingBuffer: true, stencil: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NeutralToneMapping;
  const o2 = document.getElementById('out').getContext('2d', { willReadFrequently: true }); document.body.appendChild(glc);
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#20242c'); const k = makeKit(scene);
  const furn = k.furniture, skip = new Set(o.without || []); k.furniture = (id, ...a) => skip.has(id) ? null : furn(id, ...a);
  ROOM.build(k); k.furniture = furn; const whole = o.whole ? await wholeRoom(k, scene, name, o.camera || ROOM.camera, ROOM.recipe === 'miko') : null; window.DOORS3D = o.doors ? realDoors(k, scene) : null;      // someone goes through a door here (kit3d/doors.js)
  const camera = new THREE.PerspectiveCamera(40, W / H, 0.05, 140), st = { ROOM, whole, kit: k, scene, camera, renderer, W, H };
  /** a still camera: st.look([x, y, z], [x, y, z], degrees) */
  st.look = (pos, at, fov) => { camera.position.set(...pos); camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(...at); camera.updateMatrixWorld(); };
  st.ready = ({ people = [], moving = [], props = [], views = {}, target, tone = { tint: '#785b56', light: '#cec8bc', side: -1, night: false } }) => {
    // the same choice as render.html: a room made with the Miko room kit has its light and colours; every other room gets the house step
    const own = ROOM.recipe === 'miko', night = ROOM.time === 'night' || ROOM.time === 'any'; const HC = own ? null : miko.restyle(k, ROOM, o.view || null);
    const SOFT = Object.assign({ rough: 0.8 }, own && ROOM.softOpts || miko.soft(night)), cache = new Map();   // the episode renderer's soft look
    scene.traverse(o => { if (!o.isMesh) return; if (o.userData.ink) { o.visible = false; return; } const m = o.material; if (!m || !m.isMeshToonMaterial) return;
      if (!cache.has(m)) cache.set(m, new THREE.MeshStandardMaterial({ color: m.color, map: m.map, emissive: m.emissive, emissiveMap: m.emissiveMap, emissiveIntensity: m.emissiveIntensity, transparent: m.transparent, opacity: m.opacity, side: m.side, roughness: SOFT.rough, metalness: 0 })); o.material = cache.get(m); });
    { const pts = []; scene.traverse(o => { if (o.isPointLight && o.castShadow) pts.push(o); });      // round lamps: one soft shadow straight down (render.html)
      for (const L of pts) { L.castShadow = false; const p = L.getWorldPosition(new THREE.Vector3()), Sp = new THREE.SpotLight(L.color, L.intensity, (L.distance || 4) * 1.4, 1.1, 0.7, L.decay); Sp.position.copy(p); Sp.target.position.set(p.x, 0, p.z); Sp.castShadow = true; Sp.shadow.mapSize.set(2048, 2048); L.intensity *= 0.6; scene.add(Sp, Sp.target); } }
    scene.traverse(o => { if (o.isLight && o.castShadow) { o.shadow.radius = SOFT.rad; o.shadow.blurSamples = 25; o.shadow.bias = -0.002; o.shadow.normalBias = 0.03; } });   // no scratchy marks where a thin ledge sits close to a wall
    if (!own && ROOM.time !== 'night') scene.traverse(o => { if (o.isHemisphereLight) o.intensity = Math.max(o.intensity, 0.95); else if (o.isDirectionalLight) { if (o.castShadow) o.intensity = Math.min(o.intensity, 2.0); else o.intensity = Math.max(o.intensity, 0.25); } });
    renderer.toneMappingExposure = SOFT.expo; for (const p of people) scene.add(p.root);
    scene.traverse(o => { if (o.isLight) { o.layers.enable(1); if (o.shadow) o.shadow.camera.layers.enable(1); } });
    if (!own) { const all = [], L = []; scene.updateMatrixWorld(true); scene.traverse(o => { if (!o.isMesh || !o.visible) return; const bb = new THREE.Box3().setFromObject(o), s = bb.getSize(new THREE.Vector3()); if (s.y < 0.05 && s.x > 2 && s.z > 2 && bb.min.y > 1.9) all.push(bb); if ((o.castShadow || o.receiveShadow) && s.y < 0.3 && Math.max(s.x, s.z) < 2.5) L.push([o, bb]); });
      for (const [o, b] of L) { const c = b.getCenter(new THREE.Vector3()); if (all.some(q => q.min.y >= b.min.y && q.min.y - b.max.y < 0.2 && c.x > q.min.x && c.x < q.max.x && c.z > q.min.z && c.z < q.max.z)) o.castShadow = o.receiveShadow = false; } }      // a lamp on the ceiling throws no dark patch on the floor (with these soft shadows a thing that receives also casts)
    const glass = findMirrors(scene), live = new Set([...people.map(p => p.root), ...moving]), way = k.R.street;
    if (way) { bakeStatic(way.g, () => false); live.add(way.g); const own2 = way.g.children.slice(); for (const z of [way.P, -way.P]) { const c = new THREE.Group(); c.position.z = z; c.visible = false; own2.forEach(o => c.add(o.clone())); way.g.add(c); way.copies.push(c); } }      // a street that can pass by (outdoor.js passing)
    st.joined = bakeStatic(scene, o => live.has(o));
    let winL = null; scene.traverse(o => { if (o.isSpotLight && o.map) winL = o; });
    // the room's own wide view measures its colours, the first picture of each shot its haze centre, as an episode plate does
    const c0 = new EffectComposer(renderer); c0.setPixelRatio(1); c0.setSize(W, H); c0.addPass(new RenderPass(scene, camera));
    const ao = new GTAOPass(scene, camera, W, H); ao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.5, thickness: 1, scale: SOFT.ao, samples: 16 }); ao.blendIntensity = SOFT.ao; c0.addPass(ao);
    c0.addPass(new UnrealBloomPass(new THREE.Vector2(W / 4, H / 4), SOFT.bloom, 0.6, 0.82)); c0.addPass(new OutputPass());
    const measure = () => { camera.layers.set(0); renderer.shadowMap.autoUpdate = true; c0.render(); o2.drawImage(renderer.domElement, 0, 0); miko.houseRefocus(); miko.housePost(o2, W, H); }, focus = {};
    const names = Object.keys(views), hide = names.length ? [] : [...people.map(p => p.root), ...props].filter(x => x.visible); if (names.length) views[names[0]]();      // people stand where shot one has them
    hide.forEach(x => { x.visible = false; });      // nobody placed yet (the chapter page): the empty room is measured, as for its plate
    const c = o.camera || HC && o.view && HC || ROOM.camera; st.look(c.pos, c.at, c.fov); measure(); focus[''] = miko.houseFocus();
    for (const n of names) { views[n](); measure(); focus[n] = miko.houseFocus(); } c0.dispose(); hide.forEach(x => { x.visible = true; }); st.focus = focus;
    const MIR = glass.length ? makeMirrors(glass, { renderer, scene, W, H }) : null;      // after the room's colours are measured: they stay as approved
    const FIN = new Finisher({ renderer, scene, camera, W, H, soft: SOFT, st: miko.houseState(), target: target || miko.houseTarget(), tone, own });
    FIN.mirrors = MIR; st.finisher = FIN; st.focusOf = v => focus[v] || focus['']; st.side = () => { if (!winL) return -1; const d = winL.position.clone().sub(winL.target.position).transformDirection(camera.matrixWorldInverse); return d.x >= 0 ? 1 : -1; };
    st.draw = (view, f, who) => { let side = -1; if (winL) { const d = winL.position.clone().sub(winL.target.position).transformDirection(camera.matrixWorldInverse); side = d.x >= 0 ? 1 : -1; }
      FIN.render({ focus: focus[view] || focus[''], seed: f, side, px: who || people[0] ? (who || people[0]).unit(camera, H) : 1 }); };
    return st; };
  return st;
}
