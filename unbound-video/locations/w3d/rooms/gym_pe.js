// what-if-weakest (owner 2026-12-12 "build everything, make it look livelier, not empty") c01 + c10: PE in the school
// sports hall. The gym (gym.js) plus: a weights corner front right (a flat bench under an upright rack, the barbell on
// the rack: "holding Jace's barbell up ... It slipped off the rack, onto his throat ... put the bar back on the rack"),
// a free-standing pull-up bar back left over a mat ("Pull-up test. You jump, you hang, and you pull"), a plate tree and
// a dumbbell rack by the lockers, PE bags, bottles and jumpers along the bleachers, a scoreboard and a whiteboard.
// barbell is movable (its own 3D sprite: on the rack, down on Jace, held up in one hand).
import { build as gymBuild } from './gym.js';
import { bags } from './_weakest_util.js';
export { post } from './gym.js';
export const camera = { pos: [0, 1.6, 6.0], at: [0, 1.2, -6.0], fov: 50 };
export const time = 'day';

export function build(k, o = {}) {
  gymBuild(k);
  const { THREE, box, cyl, ball, plane, tex } = k, r = k.R.room;
  const steel = '#8f97a0', black = '#26272d', BX = 2.9, BZ = 2.0;
  // ---- weights corner: flat bench along z (head toward the back), rack uprights at the head end ----
  k.furniture('weightBench', { pad: 0.05, seat: 0.45 }, () => {
    box(0.32, 0.1, 1.25, '#2f3f5e', BX, 0.45, BZ + 0.3); box(0.3, 0.06, 1.2, '#22355e', BX, 0.52, BZ + 0.3, false);
    for (const dz of [-0.2, 0.85]) { box(0.06, 0.4, 0.06, steel, BX, 0.2, BZ + dz); box(0.5, 0.05, 0.08, steel, BX, 0.03, BZ + dz); }
    for (const dx of [-0.55, 0.55]) { box(0.07, 1.25, 0.07, black, BX + dx, 0.625, BZ - 0.32); box(0.16, 0.06, 0.12, steel, BX + dx, 1.0, BZ - 0.28);   // uprights + the J-hooks
      box(0.08, 0.06, 0.6, black, BX + dx, 0.03, BZ - 0.32); }
    box(1.18, 0.06, 0.06, black, BX, 0.1, BZ - 0.32, false);
  });
  // THE barbell on the hooks (movable): long bar along x, two big red plates a side (80 kg)
  k.furniture('barbell', { movable: true, pad: 0.02, block: false }, () => {
    // o.bentBar (c01 "The steel is bent where your hand was"): the bar kinks at the middle grip, each half tilted by a;
    // it still rests on the J-hooks (x +-0.55), so the kink rides up
    const a = o.bentBar ? 0.3 : 0,   // 0.3 (draft 1 2026-12-13: 0.12 could not be seen)
    yc = 1.06 + 0.55 * Math.sin(a), at = (s, d) => [BX + s * d * Math.cos(a), yc - d * Math.sin(a)];
    for (const s of [-1, 1]) { const [hx, hy] = at(s, 0.525), half = cyl(0.018, 0.018, 1.07, steel, hx, hy, BZ - 0.28); half.rotation.z = -Math.PI / 2 - s * a;
      for (const [dx, rr, c] of [[0.72, 0.22, '#c0453f'], [0.8, 0.22, '#c0453f'], [0.87, 0.15, '#2f6fb5']]) { const [px, py] = at(s, dx), p = cyl(rr, rr, 0.05, c, px, py, BZ - 0.28); p.rotation.z = -Math.PI / 2 - s * a; }
      const [qx, qy] = at(s, 0.93), col = cyl(0.04, 0.04, 0.05, steel, qx, qy, BZ - 0.28, false); col.rotation.z = -Math.PI / 2 - s * a; }
    if (a) { const kink = ball(0.024, steel, BX, yc, BZ - 0.28, false); kink.scale.set(1.3, 0.8, 1); }   // the squashed grip
  });
  // plate tree + dumbbell rack by the lockers, a kettlebell row
  k.furniture('plateTree', { pad: 0.04 }, () => { cyl(0.03, 0.03, 1.1, black, r.xR - 0.5, 0.55, 0.7); box(0.5, 0.05, 0.5, black, r.xR - 0.5, 0.03, 0.7);
    [[0.3, 0.2, '#c0453f'], [0.5, 0.2, '#c0453f'], [0.7, 0.15, '#2f6fb5'], [0.88, 0.12, '#e0b040']].forEach(([y, rr, c]) => { const p = cyl(rr, rr, 0.05, c, r.xR - 0.5, y, 0.7 + 0.05); p.rotation.x = Math.PI / 2; }); });
  k.furniture('dumbbells', { pad: 0.04 }, () => { const x = r.xR - 0.45; box(0.4, 0.05, 1.3, black, x, 0.55, 1.9); box(0.4, 0.05, 1.3, black, x, 0.25, 1.9);
    for (const dz of [-0.6, 0.6]) box(0.05, 0.58, 0.05, black, x, 0.29, 1.9 + dz);
    for (let i = 0; i < 5; i++) for (const y of [0.33, 0.63]) { const z = 1.4 + i * 0.25, c = ['#5f6b78', '#c0453f', '#2f6fb5', '#e0b040', '#5a9a6a'][i];
      const h = cyl(0.015, 0.015, 0.24, steel, x, y, z, false); h.rotation.z = Math.PI / 2; for (const s of [-1, 1]) { const e = cyl(0.05, 0.05, 0.06, c, x + s * 0.12, y, z); e.rotation.z = Math.PI / 2; } } });
  for (let i = 0; i < 4; i++) { const x = 1.7 + i * 0.32; ball(0.11, ['#2f6fb5', '#c0453f', '#e0b040', '#5a9a6a'][i], x, 0.11, 3.25); const hnd = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.015, 6, 14, Math.PI), k.M(black)); hnd.position.set(x, 0.2, 3.25); k.add(hnd, false); }
  // rubber floor tiles under the weights corner
  plane(2.6, 3.0, k.M('#3a3b42'), BX, 0.004, BZ + 0.6, 0, -Math.PI / 2);
  // ---- pull-up bar back left, over a blue mat ----
  const PX = -1.7, PZ = -3.0;
  k.furniture('pullupBar', { pad: 0.05, occlude: false }, () => {
    const fr = o.newBar ? '#2f6fb5' : black;   // o.newBar (c10 'A brand new pull-up bar'): fresh blue frame, bright bar, a shop tag
    for (const dx of [-0.75, 0.75]) { box(0.08, 2.45, 0.08, fr, PX + dx, 1.225, PZ); box(0.08, 0.06, 1.1, fr, PX + dx, 0.03, PZ); }
    const bar = cyl(0.022, 0.022, 1.6, o.newBar ? '#e8edf2' : steel, PX, 2.4, PZ); bar.rotation.z = Math.PI / 2;
    if (o.newBar) { box(0.006, 0.12, 0.006, '#f3efe6', PX + 0.45, 2.33, PZ, false); box(0.1, 0.14, 0.01, '#f3efe6', PX + 0.45, 2.2, PZ, false); box(0.1, 0.03, 0.012, '#c0453f', PX + 0.45, 2.24, PZ, false); }   // the tag on its string
    for (const dx of [-0.75, 0.75]) { const st = cyl(0.025, 0.025, 1.95, fr, PX + dx, 0.9, PZ - 0.375, false); st.rotation.x = 0.395; box(0.08, 0.04, 0.12, fr, PX + dx, 0.02, PZ - 0.75, false); }   // back braces from the upright down to a foot on the floor
  });
  plane(1.8, 1.4, k.M('#3f6fa0'), PX, 0.012, PZ + 0.4, 0, -Math.PI / 2); box(1.8, 0.05, 1.4, '#3f6fa0', PX, 0.03, PZ + 0.4, false);
  // a chalk bucket and a clipboard on a stand by the bar (Mr Doyle's test sheet)
  cyl(0.12, 0.1, 0.22, '#f3efe6', PX + 1.1, 0.11, PZ + 0.2); box(0.3, 0.4, 0.02, '#8a6a4e', PX - 1.15, 1.2, PZ + 0.1, false); box(0.24, 0.3, 0.01, '#f3efe6', PX - 1.15, 1.18, PZ + 0.115, false); cyl(0.015, 0.015, 1.1, black, PX - 1.15, 0.55, PZ + 0.1, false);
  // ---- lived-in: PE bags, jumpers and bottles along the bleachers; a scoreboard; a whiteboard with a timetable grid ----
  bags(k, r.xL + 1.3, 3.3, 6, 0, 0.42, 1); bags(k, -1.6, 6.2, 5, -0.45, 0, 4);
  for (let i = 0; i < 5; i++) box(0.4, 0.08, 0.3, ['#d9d2c4', '#2f3f5e', '#c5603e', '#8a8580', '#5f7a62'][i], i % 2 ? r.xL + 0.25 : r.xL + 0.72, i % 2 ? 0.92 : 0.52, 3.4 + i * 0.55, false);   // folded jumpers on the two bleacher steps (tops 0.48 / 0.88)
  for (let i = 0; i < 6; i++) cyl(0.035, 0.035, 0.22, ['#7fb6de', '#e86a8a', '#9fd39a', '#f4efe6'][i % 4], r.xL + 0.45, 0.96, 3.3 + i * 0.5, false);
  const sb = tex(256, 128, (g, w, h) => { g.fillStyle = '#1d1f26'; g.fillRect(0, 0, w, h); g.fillStyle = '#ff6a3a'; g.font = 'bold 52px monospace'; g.fillText('00', 28, 84); g.fillText('00', 160, 84); g.fillStyle = '#f4efe6'; g.font = 'bold 22px sans-serif'; g.fillText('HOME', 26, 28); g.fillText('AWAY', 160, 28); });
  // scoreboard high on the left wall near the back (the back wall's centre is the hoop): seen from the default view
  box(0.08, 0.75, 1.5, '#2a2c33', r.xL + 0.06, 3.0, -4.6, false); plane(1.4, 0.65, new THREE.MeshBasicMaterial({ map: sb }), r.xL + 0.11, 3.0, -4.6, Math.PI / 2);
  // in view: bags under the front bench and by the back wall, jumpers and bottles left on the bench
  bags(k, -2.5, 0.75, 4, 0.45, 0, 2); bags(k, -4.3, -6.5, 4, 0.5, 0, 5);
  for (const [dx, c] of [[-0.6, '#c5603e'], [0.1, '#2f3f5e'], [0.55, '#d9d2c4']]) box(0.42, 0.07, 0.3, c, -1.8 + dx, 0.515, 0.6, false);
  for (const [dx, c] of [[-0.25, '#7fb6de'], [0.85, '#e86a8a']]) cyl(0.035, 0.035, 0.22, c, -1.8 + dx, 0.59, 0.55, false);
  box(0.03, 0.9, 1.5, '#f3efe6', r.xL + 0.03, 1.7, -0.6, false); for (let i = 0; i < 5; i++) box(0.01, 0.02, 1.3, '#8fa6c4', r.xL + 0.05, 1.4 + i * 0.13, -0.6, false);
  // ---- marks ----
  k.mark('weights', BX - 0.9, BZ + 0.6); k.mark('benchSide', BX - 0.6, BZ + 0.2); k.mark('benchFoot', BX, BZ + 1.4); k.mark('seat_weightBench', BX, BZ + 0.3);
  k.mark('pullup', PX, PZ + 0.25); k.mark('pullupFront', PX, PZ + 1.2); k.mark('line1', -0.6, -1.2); k.mark('line2', 0.2, -1.2); k.mark('line3', 1.0, -1.2);
}
