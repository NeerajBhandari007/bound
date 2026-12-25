// what-if-weakest (owner 2026-12-12) c02: "A car on its side, and a man pinned under the door. You get your hands under
// the roof, and you lift." The night street (street.js, night) with a car lying on its side in the road, roof toward the
// camera, skid marks behind it, glass on the tarmac, a hubcap, a dropped bag, steam from the bonnet. The car is movable
// (its own 3D sprite) so it can be lifted. Camera a little further back than street_night, low and wide.
import { build as sBuild } from './street.js';
import { car, turn } from './_weakest_util.js';
export { post } from './street.js';
export const camera = { pos: [1.2, 1.5, 6.2], at: [1.6, 1.0, -9.0], fov: 52 };
export const time = 'night';
export function build(k) {
  sBuild(k, { night: true });
  const { THREE, box, cyl, plane } = k, CX = 1.6, CZ = -2.7;
  k.furniture('crashCar', { movable: true, pad: 0.05 }, () => {
    const ms = car(k, CX, 0, 0, '#3f6fb5');
    const G = turn(k, ms, [CX, 0, 0], [Math.PI / 2 - 0.5, 0, -0.08], [0, 0.7, CZ]);   // on its side, leaning back: the roof to the camera AND the near side (windows, doors, wheels) shows, so it reads as a car (2026-12-12: flat on its side it read as two blue boxes)
    const G2 = turn(k, [G], [CX, 0.7, CZ], [0, -0.6, 0]);   // swung so the front end (lights, grille, windscreen) reads
    // resting ON the road (draft 1 2026-12-13: raised 0.7 m it hung in the air before anyone lifted it)
    G2.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(G2); G2.position.y -= bb.min.y; G2.updateMatrixWorld(true);
  });
  // skid marks, broken glass, a hubcap, a bag
  for (const dz of [-0.6, 0.6]) { const s = plane(7.5, 0.22, new THREE.MeshBasicMaterial({ color: '#2c2b32', transparent: true, opacity: 0.6 }), CX - 5.0, 0.012, CZ - 0.6 + dz, 0, -Math.PI / 2); s.rotation.z = 0.12; }
  for (let i = 0; i < 26; i++) { const q = (i * 7919) % 97; plane(0.06 + (q % 5) / 60, 0.05, new THREE.MeshBasicMaterial({ color: '#cfe6ef' }), CX - 0.8 + (q % 23) / 9, 0.014, CZ + 1.0 + ((q * 3) % 13) / 9, q, -Math.PI / 2); }
  const hub = cyl(0.17, 0.17, 0.03, '#b9bcc2', CX + 2.4, 0.016, CZ + 1.4); hub.rotation.z = 0.1;
  box(0.36, 0.3, 0.18, '#7a5a7a', CX - 2.3, 0.15, CZ + 1.6);
  k.mark('carRoof', CX + 0.2, CZ + 2.1); k.mark('carEnd', CX + 2.6, CZ + 1.2); k.mark('underDoor', CX - 0.6, CZ - 1.2); k.mark('clear', CX - 2.8, CZ + 2.2);
}
