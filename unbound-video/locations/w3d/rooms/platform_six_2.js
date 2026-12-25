// what-if-crush-secret-villain (2026-12-21): platform six again, seen from further back. Ox stands and slides at the open end of the hall (z 14 to 15.3), which lies behind the first camera: a spot there could not be checked and nobody could walk past it.
// Beyond the open end: the night town from the shared kit3d/city.js, a signal on red, lamps along the track.
import { station } from './platform_six.js';
const yard = (k, glow) => { const { THREE, box, cyl } = k; k.furniture('trackYard', { block: false, occlude: false, pad: 0 }, () => {
  for (const x of [-6.6, -5.2]) box(0.09, 0.08, 14, '#8b8fa0', x, 0.03, 32.5, false); for (let z = 26; z < 39; z += 0.9) box(2.1, 0.05, 0.24, '#3a3346', -5.9, 0.0, z, false);
  cyl(0.07, 0.09, 4.4, '#4d5366', -3.4, 2.2, 28.5); box(0.46, 1.15, 0.24, '#23222c', -3.4, 4.2, 28.4); for (const [y, c] of [[4.45, '#ff4a3c'], [3.98, '#24402f']]) { const b = cyl(0.14, 0.14, 0.05, glow(c), -3.4, y, 28.26, false); b.rotation.x = Math.PI / 2; }
  for (const [x, z] of [[1.5, 29], [7.2, 33], [-9.5, 34]]) { cyl(0.06, 0.08, 4.6, '#4d5366', x, 2.3, z); box(0.5, 0.2, 0.5, glow('#ffe0a0'), x, 4.65, z, false); }
  for (let x = 0; x < 9; x += 1.5) { box(0.09, 1.1, 0.09, '#5d6070', x, 0.55, 26.4, false); box(1.5, 0.07, 0.06, '#5d6070', x + 0.75, 1.05, 26.4, false); box(1.5, 0.07, 0.06, '#5d6070', x + 0.75, 0.6, 26.4, false); }
  const L = new THREE.PointLight('#ff6a50', 6, 9, 1.6); L.position.set(-3.2, 4.2, 27.6); k.S.add(L); });
  for (const f of k.R.furniture) if (f.id === 'city' || f.id === 'trackYard') f.group.traverse(m => { if (m.isMesh) m.userData.noLine = true; });      // the floor and walls of the hall have no outline, so they do not cover the outlines of what lies behind them
};
export const { camera, time, load, build } = station({ pos: [2.8, 2.3, 21.5], at: [-0.6, 1.7, -4], fov: 54 }, { yard, city: { gap: 14, skip: ['left', 'right', 'back'] } });
