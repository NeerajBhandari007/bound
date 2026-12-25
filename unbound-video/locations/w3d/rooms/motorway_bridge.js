// what-if-weakest (owner 2026-12-12) c02: "Three in the morning, a lorry hanging off the motorway bridge, and you drag it
// back up by its bumper. Forty tonnes. The driver never sees more than a hood." Night. On the bridge deck (the floor),
// the crash barrier along its far edge torn open, a lorry through the gap: its back wheels still on the deck, the cab
// tipped down over the drop. Far below, the motorway runs away from the bridge, lit by orange lamps, a few cars' lights.
// The bridge has orange lamps, a stopped car with its hazards on, cones, bits of barrier. groundY: the land 9 m below.
import { lights } from '../kit.js';
import { car, turn } from './_weakest_util.js';
export const camera = { pos: [-6.5, 1.7, 5.5], at: [1.2, 0.0, -4.5], fov: 54 };
export const time = 'night';
export const groundY = -9;
export function build(k, o = {}) {
  const { THREE, M, box, cyl, plane, tex } = k, EDGE = -3.6, DROP = -9;
  const asphalt = tex(256, 256, (g, w, h) => { g.fillStyle = '#4c4b52'; g.fillRect(0, 0, w, h); let s = 5; for (let i = 0; i < 1500; i++) { s = (s * 16807) % 2147483647; g.fillStyle = s % 2 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.06)'; g.fillRect(s % w, (s >> 8) % h, 2, 2); } }, [14, 3]);
  k.room({ xL: -40, xR: 40, zB: EDGE, zF: 14, h: 16, wall: '#20264a', side: '#20264a', floor: '#ffffff', floorMap: asphalt, ceiling: '#20264a' });
  // lane lines along the deck, the hard-shoulder line, a pavement strip by the barrier
  for (let x = -40; x < 40; x += 4) plane(2.0, 0.14, new THREE.MeshBasicMaterial({ color: '#efe6c8' }), x, 0.01, 2.2, 0, -Math.PI / 2);
  plane(80, 0.14, new THREE.MeshBasicMaterial({ color: '#e2c24a' }), 0, 0.01, EDGE + 1.4, 0, -Math.PI / 2);
  box(80, 0.18, 1.0, '#8a8680', 0, 0.09, EDGE + 0.5, false);
  // the deck's edge and its underside (seen over the drop)
  box(80, 1.2, 0.5, '#9a958c', 0, -0.6, EDGE - 0.25, false);
  // crash barrier: posts + two rails, torn open between x -0.4 and 3.4, the torn ends bent out over the drop
  const rail = '#b9bcc2', B0 = -0.4, B1 = 3.4;
  for (let x = -40; x < 40; x += 2) if (x < B0 - 0.5 || x > B1 + 0.5) box(0.12, 0.9, 0.12, '#7a7d84', x, 0.63, EDGE + 0.15, false);
  for (const [a, b] of [[-40, B0], [B1, 40]]) for (const y of [0.75, 1.0]) box(b - a, 0.22, 0.06, rail, (a + b) / 2, y, EDGE + 0.1, false);
  for (const [x, s] of [[B0, 1], [B1, -1]]) { const t = box(1.4, 0.22, 0.06, rail, x + s * 0.5, 0.8, EDGE - 0.45, false); t.rotation.y = s * 0.9; t.rotation.z = -s * 0.2; }
  // THE LORRY (movable): box body + cab, built along z, then tipped about the deck edge so the cab hangs over the drop
  k.furniture('lorry', { movable: true, pad: 0.05, cutByScene: true }, () => {
    const LX = 1.5, ms = [];
    ms.push(box(2.5, 2.7, 6.4, '#e9e4d8', LX, 1.95, -3.4), box(2.52, 0.22, 6.45, '#c0453f', LX, 0.6, -3.4, false));
    for (let i = 0; i < 5; i++) ms.push(box(2.54, 0.05, 0.05, '#c9c2b4', LX, 0.9 + i * 0.5, -0.19, false));   // the back doors' bars
    ms.push(box(2.0, 0.4, 0.2, '#2a2a30', LX, 0.45, -0.15, false), box(2.3, 0.14, 0.12, '#f08a3c', LX, 0.32, -0.12));   // the rear bumper (what Mike pulls)
    ms.push(box(2.5, 2.4, 2.0, '#2f6fb5', LX, 1.6, -7.7), box(2.3, 1.0, 0.06, '#9fb6c8', LX, 2.2, -8.72, false), box(2.5, 0.4, 0.3, '#2a2a30', LX, 0.55, -8.75));
    // cab side windows; the driver (UK: right-hand seat, the +x side) is a dark shape behind his window (c02 "The driver
    // never sees more than a hood": he is in the cab)
    const sideWin = (drv) => tex(256, 192, (g, w, h) => { g.fillStyle = '#6f8aa0'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.2)'; g.beginPath(); g.moveTo(150, 0); g.lineTo(190, 0); g.lineTo(120, h); g.lineTo(80, h); g.fill();
      if (drv) { g.fillStyle = '#26303a'; g.beginPath(); g.arc(110, 82, 30, 0, 7); g.fill(); g.fillRect(64, 112, 96, 80); } });
    for (const s of [-1, 1]) ms.push(plane(1.2, 0.9, new THREE.MeshBasicMaterial({ map: sideWin(s > 0) }), LX + s * 1.26, 2.15, -7.9, s > 0 ? Math.PI / 2 : -Math.PI / 2));
    for (const z of [-1.0, -2.2, -6.0, -7.8]) for (const dx of [-1.2, 1.2]) { const w = cyl(0.5, 0.5, 0.3, '#3a3943', LX + dx, 0.5, z, true); w.rotation.z = Math.PI / 2; ms.push(w);   // grey tyre + hub (black read as blobs)
      const hb = cyl(0.24, 0.24, 0.32, '#b9b6c2', LX + dx, 0.5, z, false); hb.rotation.z = Math.PI / 2; ms.push(hb); }
    if (o.lorryBack) turn(k, ms, [LX, 0, EDGE], [0, Math.PI / 2, 0], [0, 0, 1.8]);   // dragged back up: level on the deck along the barrier, bumper on the right
    else turn(k, ms, [LX, 0, EDGE], [-0.42, 0.12, 0.05], [0, -0.5, 0]);   // back axle resting on the deck, the rear bumper at chest height (Mike grabs it)
  });
  // far below: the motorway running away from the bridge, verges, lamps, cars' lights
  const mw = tex(128, 512, (g, w, h) => { g.fillStyle = '#3a3a44'; g.fillRect(0, 0, w, h); g.fillStyle = '#d8d2b8'; for (let y = 0; y < h; y += 24) { g.fillRect(w * 0.33, y, 3, 12); g.fillRect(w * 0.66, y, 3, 12); } g.fillStyle = '#6a6a74'; g.fillRect(w * 0.49, 0, 4, h); });
  plane(26, 160, M('#ffffff', { map: mw }), 2, DROP + 0.02, EDGE - 80, 0, -Math.PI / 2);
  for (const s of [-1, 1]) plane(30, 160, M('#2c3a34'), 2 + s * 28, DROP + 0.03, EDGE - 80, 0, -Math.PI / 2);
  for (let z = EDGE - 10; z > EDGE - 150; z -= 18) for (const s of [-1, 1]) { cyl(0.1, 0.12, 8, '#3a3d44', 2 + s * 13.5, DROP + 4, z, false); k.ball(0.35, new THREE.MeshBasicMaterial({ color: '#ffb35a' }), 2 + s * 12.6, DROP + 8, z, false);
    const L = new THREE.PointLight('#ffb35a', 3.0, 16, 1.6); L.position.set(2 + s * 12.6, DROP + 7.6, z); k.S.add(L); }
  for (const [x, z, c] of [[-2.5, -30, '#fff3c0'], [6.5, -55, '#ff5a4a'], [-6.5, -80, '#fff3c0'], [2.5, -105, '#ff5a4a'], [-2.5, -130, '#fff3c0']]) { k.box(1.8, 0.8, 4.2, '#2a2c33', x, DROP + 0.5, z, false); for (const dx of [-0.6, 0.6]) k.box(0.3, 0.2, 0.06, new THREE.MeshBasicMaterial({ color: c }), x + dx, DROP + 0.6, z + 2.1, false); }
  for (let i = 0; i < 40; i++) { const q = (i * 7919) % 211; k.ball(0.8 + (q % 5) * 0.3, '#1e2a26', -26 + (q % 60), DROP + 0.6, EDGE - 12 - (i * 3.7) % 120, false); }   // dark trees on the embankments
  // on the bridge: orange lamps, a stopped car with hazards, cones, a dropped barrier piece, broken glass
  for (const x of [-12, 0.2, 12]) { cyl(0.07, 0.09, 6.5, '#3a3d44', x, 3.25, EDGE + 0.45); box(0.1, 0.08, 1.2, '#3a3d44', x, 6.45, EDGE + 1.0); k.box(0.45, 0.14, 0.3, new THREE.MeshBasicMaterial({ color: '#ffcf8a' }), x, 6.38, EDGE + 1.55, false);
    const L = new THREE.PointLight('#ffb870', 5.0, 14, 1.5); L.position.set(x, 6.1, EDGE + 1.6); k.S.add(L); }
  k.furniture('stoppedCar', { pad: 0.05 }, () => { const SX = 8.5, SZ = 1.4; car(k, SX, 0, SZ, '#8a2531'); for (const dx of [-1.92, 1.92]) for (const dz of [-0.75, 0.75]) k.box(0.08, 0.14, 0.22, new THREE.MeshBasicMaterial({ color: '#ffb02a' }), SX + dx, 0.95, SZ + dz, false); });   // in view, hazards on
  for (const [x, z] of [[-3.0, -1.5], [-4.2, -0.6], [5.2, -1.2]]) { k.cyl(0.03, 0.17, 0.5, '#f08a3c', x, 0.25, z); k.box(0.36, 0.04, 0.36, '#2a2a30', x, 0.02, z, false); }
  k.furniture('railBit', { occlude: false, pad: 0.03 }, () => { const p = box(1.8, 0.22, 0.06, rail, 4.6, 0.12, -1.6, false); p.rotation.set(-Math.PI / 2 + 0.1, 0.5, 0); });
  for (let i = 0; i < 20; i++) { const q = (i * 104729) % 89; plane(0.07, 0.05, new THREE.MeshBasicMaterial({ color: '#cfe6ef' }), 0.3 + (q % 29) / 8, 0.012, EDGE + 1.2 + (q % 11) / 6, q, -Math.PI / 2); }
  k.mark('bumper', 1.5, -0.1); k.mark('bumperLeft', 0.4, 0.4); k.mark('deck', -2.0, 1.5); k.mark('centre', -1.0, 2.6); k.mark('front', -2.5, 4.2); k.mark('left', -5.0, 2.0); k.mark('right', 4.5, 1.5);
  lights(k.S, { sunPos: [-8, 12, 8], sunAt: [1, 0, -4], sun: '#8aa4f0', sunI: 0.5, hemi: 0.4, sky: '#3e4a8c', ground: '#1c1a2c', fill: '#3e4a8c', fillI: 0.06 });
}
