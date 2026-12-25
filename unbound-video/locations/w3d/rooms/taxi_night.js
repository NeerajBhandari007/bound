// what-if-drunk-crush-taxi (2026-12-18): INSIDE Mike's own premium car (owner: not an actual taxi) (no sign on it, owner 2026-12-18), at night on a city street.
// Seen from the front through the open windscreen; the car points to the camera (+z). American: the driver sits on the right side of the picture. The car itself: kit3d/premiumcar.js.
import { outdoor } from 'http://local/kit3d/outdoor.js';
import { premiumCar, carOutside } from 'http://local/kit3d/premiumcar.js';
export function taxi(time, o = {}) {
  return outdoor({ time, duskHemi: 0.2, deep: time === 'dusk' ? 0.26 : 0, camera: o.camera || { pos: [0, 1.62, 2.75], at: [0, 1.36, -0.4], fov: 48 }, size: [56, 72], zB: -44, ground: 'pave', passing: 57.8, city: o.city,
    strips: [{ kind: 'road', x: [-6, 2.4], z: o.city ? [-101.8, 85.8] : [-44, 28] }],
    buildings: [{ at: [-10.4, 6], w: 12, h: 11, d: 7, ry: 90, door: true, cols: 4 }, { at: [-10.4, -8], w: 13, h: 14, d: 7, ry: 90, wall: '#8d86a6', style: 'plain', cols: 4, door: true, sign: 'LAUNDROMAT', signBg: '#2f5f8a' },
      { at: [-10.4, -23], w: 14, h: 10, d: 7, ry: 90, wall: '#b88a6a', cols: 4, door: true, sign: 'PHARMACY', signBg: '#2f7a55' }, { at: [6.8, 7], w: 12, h: 12, d: 7, ry: -90, wall: '#9a6a72', cols: 4, door: true },
      { at: [-10.4, 20], w: 13, h: 12, d: 7, ry: 90, cols: 4, door: true }, { at: [6.8, 21], w: 13, h: 10, d: 7, ry: -90, wall: '#8d86a6', style: 'plain', cols: 4, door: true },      // the street behind the first camera
      { at: [6.8, -7], w: 13, h: 10, d: 7, ry: -90, cols: 5, door: true, sign: 'BAKERY', signBg: '#a3483c' }, { at: [6.8, -22], w: 14, h: 13, d: 7, ry: -90, wall: '#a39ab6', style: 'plain', cols: 5 }],
    put: [{ p: 'street_light', h: 6, many: [[-6.9, 2, 90], [3.3, -4, -90], [-6.9, -12, 90], [3.3, -18, -90]] }, { p: 'birch_tree', h: 5, many: [[-8, -2.4], [4.6, -11, 40]] }, { p: 'compact_car', many: [[-4.6, -12, 0], [-4.6, -22, 0]] }, { p: 'street_bin', at: [4.4, -1.6] }],
    use: o.outside ? ['premium_car', 'premium_car_shell'] : ['premium_car_shell'],
    marks: { ...(o.marks || {}), driver: [0.56, 0], passenger: [-0.56, 0], backLeft: [0.27, -1.2], backRight: [-0.27, -1.2], backMiddle: [0, -1.1], kerb: [3.2, 1.5], front: [0, 3.2] },
    extra: (k, { glow, glb }) => { const seen = new Set(); if (o.paint) k.S.traverse(m => seen.add(m)); o.outside ? carOutside(k, { glow, glb, at: [0, 0] }) : premiumCar(k, { glow, glb, night: time !== 'day' });
      if (o.paint) k.S.traverse(m => { if (seen.has(m) || !m.isMesh || !m.material.color || m.material.transparent) return; const h = {}; m.material.color.getHSL(h); if (h.h > 0.5 && h.h < 0.72 && h.s > 0.25 && h.l > 0.12 && h.l < 0.75) { m.material = m.material.clone(); m.material.color.set(o.paint); } }); } });      // paint: another colour for the blue body
}
export const { camera, time, load, build } = taxi('night');
