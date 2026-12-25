// what-if-smarter c01 (owner 2026-12-10: "make it 3d"): the midnight insert, "every brain on the planet gets one point
// sharper". Deep space: a starry sky all round, the Earth (lit from the right, blue seas + green land + cloud wisps,
// a thin glow rim) and a small moon behind. The globe rests on the (starry, unseen) floor so the structure check holds.
import { lights } from '../kit.js';
export const camera = { pos: [0, 1.75, 5.2], at: [0, 1.65, -3.0], fov: 50 };
export const time = 'night';
export function post(S) {}
export function build(k) {
  const { THREE, tex, plane } = k;
  const stars = (seed) => tex(4096, 2048, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#070a24'); gr.addColorStop(0.5, '#0c1238'); gr.addColorStop(1, '#070a24'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    let s = seed; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 2600; i++) { const x = R() * w, y = R() * h, r = R() < 0.9 ? 0.8 + R() * 0.9 : 1.8 + R() * 1.6; g.globalAlpha = 0.45 + R() * 0.55;
      g.fillStyle = R() < 0.8 ? '#eef0ff' : (R() < 0.5 ? '#ffe9b0' : '#b9d4ff'); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    const neb = (x, y, r, c) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c); q.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = 1; g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); };
    neb(w * 0.62, h * 0.36, 420, 'rgba(127,107,214,0.22)'); neb(w * 0.40, h * 0.62, 360, 'rgba(79,159,214,0.18)'); g.globalAlpha = 1; });
  // the sky: one big star dome round the camera (no walls, no floor line); it reaches below y = 0 so it is anchored
  k.R.room = { xL: -14, xR: 14, zB: -14, h: 14 };
  k.furniture('sky', { occlude: false, block: false }, () => {
    const d = new THREE.Mesh(new THREE.SphereGeometry(30, 64, 32), new THREE.MeshBasicMaterial({ map: stars(7), side: THREE.BackSide })); d.position.set(0, 1.5, 0); k.add(d, false); d.castShadow = d.receiveShadow = false; });
  // the Earth
  const earth = tex(1024, 512, (g, w, h) => { g.fillStyle = '#2f8ae6'; g.fillRect(0, 0, w, h);
    const land = (pts, c) => { g.fillStyle = c; g.lineJoin = 'round'; g.lineWidth = 34; g.strokeStyle = c; g.beginPath(); const n = pts.length, m = (i) => pts[(i + n) % n]; g.moveTo((m(0)[0] + m(1)[0]) / 2 * w, (m(0)[1] + m(1)[1]) / 2 * h); for (let i = 1; i <= n; i++) g.quadraticCurveTo(m(i)[0] * w, m(i)[1] * h, (m(i)[0] + m(i + 1)[0]) / 2 * w, (m(i)[1] + m(i + 1)[1]) / 2 * h); g.closePath(); g.fill(); g.stroke(); };
    const G = '#5cc062', D = '#46a854', S = '#d9bd72';
    land([[.10,.18],[.22,.14],[.30,.22],[.27,.36],[.22,.42],[.18,.52],[.14,.44],[.09,.30]], G);         // north america
    land([[.21,.55],[.27,.56],[.30,.66],[.26,.82],[.23,.86],[.21,.72]], D);                               // south america
    land([[.46,.16],[.56,.12],[.70,.14],[.84,.20],[.86,.32],[.74,.40],[.62,.36],[.52,.30],[.46,.26]], G); // eurasia
    land([[.47,.38],[.56,.38],[.60,.50],[.57,.66],[.52,.72],[.49,.58],[.45,.48]], S);                     // africa
    land([[.78,.64],[.88,.62],[.90,.72],[.82,.76]], S);                                                   // australia
    g.fillStyle = '#f2f5f8'; g.fillRect(0, 0, w, h * 0.06); g.fillRect(0, h * 0.94, w, h * 0.06);        // ice caps
    g.fillStyle = 'rgba(255,255,255,0.7)'; let s = 5; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 26; i++) { g.beginPath(); g.ellipse(R() * w, h * 0.1 + R() * h * 0.8, 24 + R() * 40, 5 + R() * 6, (R() - 0.5) * 0.4, 0, 7); g.fill(); } });
  const ER = 1.7, EX = 0, EZ = -1.5;
  k.furniture('earth', { occlude: false, block: false }, () => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(ER, 64, 40), k.M('#ffffff', { map: earth })); m.position.set(EX, ER, EZ); m.rotation.set(0.35, -1.2, 0.1); k.add(m);
    const glow = new THREE.Mesh(new THREE.SphereGeometry(ER * 1.06, 48, 32), new THREE.MeshBasicMaterial({ color: '#7fc4ff', transparent: true, opacity: 0.18, side: THREE.BackSide }));
    glow.position.copy(m.position); k.add(glow, false); glow.castShadow = glow.receiveShadow = false; });
  // a small moon, back left, also resting on the floor plane
  const MR = 0.42; k.furniture('moon', { occlude: false, block: false }, () => {
    const moon = tex(256, 128, (g, w, h) => { g.fillStyle = '#e8e4da'; g.fillRect(0, 0, w, h); g.fillStyle = '#c4beb1'; [[40,40,14],[120,70,20],[190,30,10],[220,90,16],[80,100,9]].forEach(([x,y,r]) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }); });
    const m = new THREE.Mesh(new THREE.SphereGeometry(MR, 32, 20), k.M('#ffffff', { map: moon })); m.position.set(-3.4, MR, -5.5); k.add(m); m.receiveShadow = false; });
  lights(k.S, { hemi: 0.75, sky: '#9fb0ff', ground: '#1a1f40', sun: '#fff4e0', sunI: 1.9, sunPos: [6, 3, 3], sunAt: [0, 1.4, -1.5], fillI: 0.12 });
}
