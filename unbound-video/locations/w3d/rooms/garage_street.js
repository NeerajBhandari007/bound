// what-if-weakest (owner 2026-12-12) c05: "Three doors down, a garage is on fire, and somebody is banging on the inside
// of the door ... You tear the door off its rails like cardboard ... walk out of the smoke." Night, our street (terrace,
// street.js look) seen from the pavement: a brick garage beside the houses, its metal up-and-over door (movable: torn
// off), orange fire light in the gaps round it and in the window, smoke out of the roof, sparks. Neighbours' lights on,
// a wheelie bin, a car on the drive next door, a cat on a wall. Marks: garageDoor (in front of it), pavement, road.
import { build as sBuild } from './street.js';
import { car } from './_weakest_util.js';
export { post } from './street.js';
export const camera = { pos: [-0.4, 1.6, 7.0], at: [1.6, 1.5, -9.0], fov: 52 };   // clear of the parked van on the left
export const time = 'night';
export function build(k, o = {}) {
  sBuild(k, { night: true, windowsOff: !!o.lightsOff });   // o.lightsOff (garage_street_dark): house windows dark before "lights come on"
  const { THREE, M, box, cyl, plane, tex } = k, GX = 1.4, GZ = -8.2, GW = 3.0, GH = 2.6;
  // the garage: brick box with a low pitched roof, set forward of the terrace
  k.furniture('garage', { pad: 0.05 }, () => {
    box(GW + 0.4, GH, 5.0, '#9a4436', GX, GH / 2, GZ - 2.5); const rf = box(GW + 0.7, 0.14, 5.4, '#4c4250', GX, GH + 0.25, GZ - 2.5, false); rf.rotation.z = 0.06;
    box(GW + 0.5, 0.25, 0.12, '#e8e1d6', GX, GH - 0.05, GZ + 0.02, false);
    // the glow round the door and through a small side window: fire inside
    plane(GW, 0.08, new THREE.MeshBasicMaterial({ color: '#ffb02a' }), GX, 0.05, GZ + 0.03); plane(0.06, GH - 0.4, new THREE.MeshBasicMaterial({ color: '#ff8a2a' }), GX - GW / 2 + 0.03, GH / 2 - 0.1, GZ + 0.03); plane(0.06, GH - 0.4, new THREE.MeshBasicMaterial({ color: '#ff8a2a' }), GX + GW / 2 - 0.03, GH / 2 - 0.1, GZ + 0.03);
    plane(0.7, 0.5, new THREE.MeshBasicMaterial({ color: '#ffa63a' }), GX + GW / 2 + 0.21, 1.6, GZ - 1.5, Math.PI / 2);
    for (const s of [-1, 1]) box(0.06, GH - 0.3, 0.1, '#5a5e66', GX + s * (GW / 2 - 0.02), (GH - 0.3) / 2, GZ + 0.06, false);   // the door rails
  });
  k.furniture('garageDoor', { movable: true, pad: 0.03, block: false }, () => {
    box(GW - 0.1, GH - 0.35, 0.05, '#c9cdd2', GX, (GH - 0.35) / 2 + 0.06, GZ + 0.08);
    for (let i = 1; i < 8; i++) box(GW - 0.14, 0.03, 0.02, '#a9adb4', GX, 0.06 + i * 0.28, GZ + 0.115, false);
    box(0.3, 0.06, 0.04, '#5a5e66', GX, 0.9, GZ + 0.12, false); for (const [x, y] of [[-0.6, 1.2], [0.4, 0.7], [0.9, 1.5]]) cyl(0.09, 0.09, 0.02, '#9aa0a8', GX + x, y, GZ + 0.115, false).rotation.x = Math.PI / 2;   // dents from the banging
  });
  // smoke out of the roof and over the door, sparks, a warm flicker on the street
  const smoke = tex(256, 256, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(70,62,78,0.85)'); gr.addColorStop(1, 'rgba(70,62,78,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  for (const [dx, y, s] of [[-0.6, 3.4, 2.6], [0.6, 4.3, 3.2], [-0.2, 5.4, 3.8], [1.2, 6.4, 4.2], [0.3, 2.9, 1.8]]) { const p = plane(s, s, new THREE.MeshBasicMaterial({ map: smoke, transparent: true, depthWrite: false }), GX + dx, y, GZ - 1.2); p.renderOrder = 2; }
  for (let i = 0; i < 24; i++) { const q = (i * 7919) % 97; k.ball(0.025, new THREE.MeshBasicMaterial({ color: q % 2 ? '#ffd46a' : '#ff8a2a' }), GX - 1 + (q % 21) / 10, 2.8 + (q % 17) / 5, GZ - 0.6 - (q % 7) / 5, false); }
  for (const [y, i] of [[1.2, 7], [3.5, 5]]) { const L = new THREE.PointLight('#ff8a3a', i, 10, 1.6); L.position.set(GX, y, GZ + 0.8); k.S.add(L); }
  // drive, wheelie bins, the neighbour's car, a garden wall with a cat
  plane(GW + 0.4, 3.0, M('#6a6670'), GX, 0.008, GZ + 1.5, 0, -Math.PI / 2);
  for (const [x, c] of [[GX - 2.2, '#2f4f45'], [GX - 2.75, '#3f4a6a']]) k.furniture('bin' + c.slice(1), { pad: 0.03 }, () => { box(0.55, 1.0, 0.65, c, x, 0.5, GZ + 0.7); box(0.6, 0.06, 0.7, c, x, 1.03, GZ + 0.7, false); });
  k.furniture('driveCar', { pad: 0.05 }, () => car(k, GX + 4.2, 0, GZ + 1.6, '#c9c2b4'));
  box(0.4, 0.22, 0.14, '#3a3540', GX - 3.4, 0.66, GZ + 2.7, false); k.ball(0.09, '#3a3540', GX - 3.25, 0.82, GZ + 2.7, false);
  k.mark('garageDoor', GX, GZ + 1.3); k.mark('garageLeft', GX - 1.2, GZ + 1.8); k.mark('pavement', GX - 1.0, -4.2); k.mark('road', 0.2, -1.6); k.mark('front', -1.2, 2.6); k.mark('centre', 0.4, -2.6);
}
