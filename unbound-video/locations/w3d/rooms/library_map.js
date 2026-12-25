// what-if-weakest (owner 2026-12-12) c04: the school library with Nia's town map: a big map of the town on an easel
// at the end of the first reading table, forty one red pins in a rough circle, string lines, sticky notes, a printed
// photo or two. Livelier than the empty library: bags, laptops, book piles and pencil cases on the tables, a globe,
// a reading-corner beanbag, posters. Marks: map (in front of the easel), mapSide, table seats.
import { build as libBuild } from './library.js';
export { post } from './library.js';
import { bags } from './_weakest_util.js';
export const camera = { pos: [0, 1.55, 5.4], at: [0.3, 1.05, -4.5], fov: 50 };
export const time = 'day';
export function build(k) {
  libBuild(k);
  const { THREE, box, cyl, ball, plane, tex } = k, r = k.R.room;
  const EX = 0.55, EZ = -2.5;
  const map = tex(1024, 720, (g, w, h) => {
    g.fillStyle = '#efe6d2'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#b9d4c2'; g.beginPath(); g.moveTo(0, 560); g.bezierCurveTo(240, 520, 420, 640, 620, 600); g.bezierCurveTo(800, 560, 900, 660, 1024, 640); g.lineTo(1024, 720); g.lineTo(0, 720); g.fill();   // the river
    g.fillStyle = '#cfe0b8'; [[120, 120, 110], [820, 160, 90], [700, 440, 70]].forEach(([x, y, rr]) => { g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); });   // parks
    g.strokeStyle = '#ffffff'; g.lineCap = 'round'; g.lineWidth = 16; [[0, 300, 1024, 260], [430, 0, 520, 720], [0, 80, 700, 700], [200, 0, 980, 520]].forEach(([a, b, c, d]) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); });
    g.lineWidth = 6; for (let i = 0; i < 18; i++) { g.beginPath(); g.moveTo((i * 137) % w, (i * 71) % h); g.lineTo((i * 137 + 160) % w, (i * 71 + 90) % h); g.stroke(); }
    g.fillStyle = '#d9cbb0'; for (let i = 0; i < 60; i++) g.fillRect((i * 173) % (w - 40), (i * 97) % (h - 200) + 20, 26, 18);
    g.strokeStyle = 'rgba(200,40,50,0.55)'; g.lineWidth = 3; g.setLineDash([10, 8]); g.beginPath(); g.ellipse(470, 330, 230, 170, -0.15, 0, 7); g.stroke(); g.setLineDash([]);   // Nia's circle
    g.fillStyle = '#fff3a0'; [[60, 40], [880, 60], [840, 560]].forEach(([x, y]) => { g.save(); g.translate(x, y); g.rotate(0.08); g.fillRect(0, 0, 110, 90); g.restore(); });
    g.fillStyle = '#3a3548'; g.fillRect(30, 600, 150, 100); g.fillStyle = '#5a5470'; g.fillRect(40, 610, 130, 80);   // a blurry printed photo
  });
  k.furniture('mapEasel', { pad: 0.05 }, () => {
    for (const dx of [-0.6, 0.6]) { const l = box(0.05, 2.0, 0.05, '#8a6a4e', EX + dx, 1.0, EZ); l.rotation.z = -dx * 0.12; }
    const bk = box(0.05, 1.9, 0.05, '#8a6a4e', EX, 0.95, EZ - 0.45); bk.rotation.x = 0.25;
    box(1.6, 0.05, 0.12, '#8a6a4e', EX, 0.78, EZ + 0.04);
    box(1.6, 1.15, 0.04, '#b98d5f', EX, 1.4, EZ + 0.02); plane(1.5, 1.06, k.M('#ffffff', { map, read: true }), EX, 1.4, EZ + 0.045);
    // the pins: 41 red heads in a rough ring round the middle of the map
    for (let i = 0; i < 41; i++) { const a = i * 2.39996, rr = 0.24 + ((i * 37) % 10) / 100; const pin = new THREE.Mesh(new THREE.CircleGeometry(0.02, 12), new THREE.MeshBasicMaterial({ color: '#e0283c' })); pin.position.set(EX - 0.04 + Math.cos(a) * rr * 1.3, 1.43 + Math.sin(a) * rr * 0.75, EZ + 0.052); k.add(pin, false); }   // unlit so the 41 red heads read red at any light
  });
  // lived-in tables: bags, laptops, book piles, pencil cases, a lamp
  for (const [x, z, s] of [[-2.4, -2.4, 0], [-0.9, -2.4, 1], [-2.2, 0.4, 2], [-1.0, 0.4, 3]]) {
    box(0.34, 0.02, 0.24, '#2a2c33', x, 0.78, z - 0.1, false); box(0.34, 0.22, 0.02, '#2a2c33', x, 0.88, z - 0.22, false);
    for (let i = 0; i < 3; i++) box(0.22, 0.04, 0.3, ['#c97a62', '#8fa6c4', '#d9b86a', '#9fb49a'][(i + s) % 4], x + 0.4, 0.79 + i * 0.04, z + 0.15, false);
    box(0.2, 0.05, 0.07, ['#e86a8a', '#7fb6de', '#9fd39a', '#e0b040'][s], x - 0.3, 0.795, z + 0.25, false);
  }
  bags(k, -3.1, -1.3, 4, 0.5, 0, 2);
  k.furniture('globe', { pad: 0.04 }, () => { cyl(0.12, 0.16, 0.06, '#6e5440', -3.6, 0.03, 2.6); cyl(0.02, 0.02, 0.9, '#6e5440', -3.6, 0.48, 2.6); ball(0.22, '#7fb6de', -3.6, 1.05, 2.6); ball(0.12, '#9fb49a', -3.55, 1.12, 2.75, false); });
  // a returns trolley with books on the open right side of the floor
  k.furniture('bookTrolley', { pad: 0.04 }, () => { const TX = 2.3, TZ = 0.6; for (const y of [0.25, 0.65]) box(0.9, 0.04, 0.45, '#8a6a4e', TX, y, TZ);
    for (const dx of [-0.42, 0.42]) for (const dz of [-0.2, 0.2]) box(0.04, 0.7, 0.04, '#6e5440', TX + dx, 0.38, TZ + dz);
    for (let i = 0; i < 9; i++) for (const y of [0.27, 0.67]) box(0.06, 0.22 + (i % 3) * 0.03, 0.3, ['#c97a62', '#8fa6c4', '#d9b86a', '#9fb49a', '#7a5a7a'][(i + (y > 0.5 ? 2 : 0)) % 5], TX - 0.36 + i * 0.09, y + 0.13, TZ, false);
    for (const dx of [-0.38, 0.38]) cyl(0.04, 0.04, 0.03, '#26272d', TX + dx, 0.04, TZ + 0.2, false); });
  k.furniture('beanbag', { pad: 0.04, seat: 0.4 }, () => { const b = ball(0.45, '#c97a62', 3.0, 0.32, 2.6); b.scale.set(1, 0.7, 1); });
  for (const [z, c] of [[1.5, '#e8c8a8'], [3.0, '#c9d6e6']]) { box(0.02, 0.7, 0.5, c, r.xR - 0.02, 1.7, z, false); box(0.022, 0.3, 0.36, '#c97a62', r.xR - 0.03, 1.75, z, false); }
  k.mark('map', EX - 0.2, EZ + 0.9); k.mark('mapLeft', EX - 1.1, EZ + 0.6); k.mark('mapRight', EX + 1.0, EZ + 0.7);
}
