// The bunker's main room (what-if-bunker). Script c02: "Two bunks, shelves of tins, a crackling radio, and walls covered
// in copper sheets that shine orange under the lamp. Past a thick inner door there's the airlock."
// Layout: bunk beds on the left wall; along the back wall the storeroom doorway (curtain), the rules over the tally
// marks (Dad's chair under them), the intercom, the thick inner door (to the airlock), the two suit hooks. Shelves of tins on the right wall
// with the radio and the counter on the counter shelf, a small table + two stools front right, one caged lamp.
// The storeroom (the third room) is buildStore() below, reached through the curtained doorway on the back wall (left).
// Look options (design pass 2026-12-09; owner chose A, "keep a"):  A riveted copper + steel   B older, darker, concrete
// C home-built (wood + copper).  o.tally: 0..1 how full the tally wall is; o.rules: the three rules written (c02 on).
import { lights } from '../kit.js';

export const camera = { pos: [0, 1.45, 4.1], at: [0, 1.05, -3.0], fov: 52 };
export const time = 'any';   // windowless, lamp-lit at every hour: continuity accepts any "when" (2026-12-09)

const PAL = {
  A: { cu: '#c4692f', cu2: '#9a4c1f', cuHi: '#e48a48', seam: '#6e3214', floor: ['#5d5f63', '#55575b', '#63656a'], ceil: '#6b5a4c',
       metal: '#6f747b', metal2: '#4d5157', bunk: '#6f747b', blanket: ['#5a6e4a', '#7a3b3b'], shelf: '#6f747b', chair: '#6b4a3a', table: '#6f747b', rug: null, rivets: true },
  B: { cu: '#8a4a26', cu2: '#6e3a1e', cuHi: '#a85e34', seam: '#2f5546', floor: ['#5e5a55', '#56524d', '#66625c'], ceil: '#5e5a56',
       metal: '#5f646a', metal2: '#43474c', bunk: '#5f646a', blanket: ['#4f5a44', '#5a4a3e'], shelf: '#5f646a', chair: '#4f4038', table: '#5f646a', rug: null, rivets: true, ribs: true, patina: true },
  C: { cu: '#cf7537', cu2: '#b25e28', cuHi: '#eb9656', seam: '#7a3a18', floor: ['#8d6a4a', '#7f5f42', '#9a7552'], ceil: '#7a6450',
       metal: '#6f747b', metal2: '#4d5157', bunk: '#8a6440', blanket: ['#3f6a8a', '#a8473b'], shelf: '#8a6440', chair: '#7a4a32', table: '#9a7552', rug: '#7a4a3a', rivets: false, wood: true },
};

// the bunker's shared surfaces (main room + storeroom): copper sheet walls and the floor
function skins(k, v) {
  const P = PAL[v], { tex } = k;
  // copper sheet walls: panels with seams (and rivets), a few bright streaks so they read as metal that shines
  const copper = (seed, rep) => tex(512, 256, (g, w, h) => {
    g.fillStyle = P.cu; g.fillRect(0, 0, w, h); let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const pw = 128, ph = 128;
    for (let x = 0; x < w; x += pw) for (let y = 0; y < h; y += ph) {
      const t = v === 'C' ? rnd() : rnd() * 0.4;   // C: odd sheets of different shades (home-built)
      g.fillStyle = t > 0.6 ? P.cu2 : t > 0.3 ? P.cu : P.cu; g.fillRect(x, y, pw, ph);
      const gr = g.createLinearGradient(x, y, x + pw, y + ph); gr.addColorStop(0, 'rgba(255,190,120,0)'); gr.addColorStop(0.45, 'rgba(255,190,120,0.22)'); gr.addColorStop(0.55, 'rgba(255,190,120,0)');
      g.fillStyle = gr; g.fillRect(x, y, pw, ph);
      g.strokeStyle = P.seam; g.lineWidth = 3; g.strokeRect(x + 1.5, y + 1.5, pw - 3, ph - 3);
      if (P.rivets) { g.fillStyle = P.seam; for (let i = 8; i < pw; i += 24) for (const yy of [6, ph - 6]) { g.beginPath(); g.arc(x + i, y + yy, 2.2, 0, 7); g.fill(); } }
      if (P.patina) { g.strokeStyle = 'rgba(70,140,115,0.6)'; g.lineWidth = 2; g.strokeRect(x + 4, y + 4, pw - 8, ph - 8); }
    } }, rep);
  const floorTex = P.wood ? k.planks(P.floor, [3, 5]) : tex(256, 256, (g, w, h) => { g.fillStyle = P.floor[0]; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(30,30,34,0.45)'; g.lineWidth = 3; for (let i = 0; i <= 2; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 128); g.lineTo(w, i * 128); g.stroke(); }
    if (v === 'A') { g.fillStyle = 'rgba(255,255,255,0.06)'; for (let x = 10; x < w; x += 20) for (let y = 10; y < h; y += 20) g.fillRect(x + ((y / 20) % 2) * 6, y, 8, 3); } }, [3, 5]);
  return { copper, floorTex };
}

export function build(k, o = {}) {
  const v = o.look || 'A', P = PAL[v], tally = o.tally != null ? o.tally : 0.6, rules = o.rules !== false;
  const { THREE, box, cyl, ball, plane, tex } = k;
  const { copper, floorTex } = skins(k, v);
  k.room({ xL: -2.8, xR: 2.8, zB: -2.6, zF: 4.4, h: 2.4, wall: '#ffffff', wallMap: copper(7, [2.5, 1]), side: '#ffffff', sideMap: copper(19, [3.5, 1]),
    floor: '#ffffff', floorMap: floorTex, ceiling: P.ceil });
  const r = k.R.room;
  // ceiling pipes + a vent (B: steel ribs every metre, an older shelter)
  cyl(0.05, 0.05, 6.8, P.metal2, -1.6, 2.3, 0.6, true).rotation.x = Math.PI / 2;
  cyl(0.035, 0.035, 6.8, P.metal, -1.42, 2.31, 0.6, true).rotation.x = Math.PI / 2;
  box(0.5, 0.25, 0.04, P.metal2, 1.38, 2.18, r.zB + 0.02, false); for (let i = 0; i < 4; i++) box(0.44, 0.02, 0.05, '#2a2d31', 1.38, 2.1 + i * 0.05, r.zB + 0.03, false);   // vent over the inner door
  if (P.ribs) for (const z of [-1.6, -0.4]) { box(0.08, 2.4, 0.12, P.metal2, r.xL + 0.04, 1.2, z, false); box(0.08, 2.4, 0.12, P.metal2, r.xR - 0.04, 1.2, z, false); box(5.6, 0.1, 0.12, P.metal2, 0, 2.35, z, false); }

  // ---- back wall: the rules (three scribbled lines, no readable text) + the tally marks ----
  // (2026-12-09 back-wall re-layout for the storeroom doorway: the rules sit on top, the tally fills the wall under them)
  const wallTex = tex(384, 384, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#141216'; g.lineCap = 'round';
    if (rules) { g.lineWidth = 8; for (let i = 0; i < 3; i++) { const y = 28 + i * 40; g.beginPath(); g.arc(18, y, 6, 0, 7); g.fillStyle = '#141216'; g.fill();
      g.beginPath(); g.moveTo(36, y); let x = 36; let s = 3 + i * 7; while (x < 250 + i * 30) { s = (s * 16807) % 2147483647; x += 9 + (s % 8); g.lineTo(x, y + ((s % 9) - 4)); } g.stroke(); } }
    // tally: groups of four strokes and a slash, filling from the top left, row by row
    g.lineWidth = 3; const total = Math.round(tally * 600); let n = 0;
    for (let row = 0; row < 9 && n < total; row++) for (let col = 0; col < 17 && n < total; col++) { const x0 = 10 + col * 22, y0 = 150 + row * 25;
      for (let i = 0; i < 4 && n < total; i++, n++) { g.beginPath(); g.moveTo(x0 + i * 4, y0); g.lineTo(x0 + i * 4, y0 + 17); g.stroke(); }
      if (n < total) { g.beginPath(); g.moveTo(x0 - 2, y0 + 14); g.lineTo(x0 + 15, y0 + 3); g.stroke(); n++; } } });
  plane(1.55, 1.55, new THREE.MeshBasicMaterial({ map: wallTex, transparent: true }), -0.17, 1.42, r.zB + 0.012);

  // ---- bunk beds on the left wall (two bunks; the lower one is a seat) ----
  const bunkX = r.xL + 0.5, bz0 = -2.5, bz1 = -0.55, bzm = (bz0 + bz1) / 2, bl = bz1 - bz0;
  k.furniture('bunk', { pad: 0.05, seat: 0.46 }, () => {
    for (const z of [bz0 + 0.03, bz1 - 0.03]) for (const x of [bunkX - 0.42, bunkX + 0.42]) box(0.06, 1.9, 0.06, P.bunk, x, 0.95, z);
    for (const y of [0.36, 1.36]) { box(0.9, 0.08, bl, P.bunk, bunkX, y, bzm); box(0.84, 0.12, bl - 0.08, '#d9d2c2', bunkX, y + 0.1, bzm);
      box(0.86, 0.08, bl * 0.65, y < 1 ? P.blanket[0] : P.blanket[1], bunkX, y + 0.18, bzm + bl * 0.15); box(0.5, 0.1, 0.3, '#efe9dc', bunkX, y + 0.2, bz0 + 0.25); }
    box(0.9, 0.06, 0.06, P.bunk, bunkX, 1.88, bz1 - 0.03); box(0.06, 0.24, bl, P.bunk, bunkX + 0.42, 1.55, bzm);   // top rail
    for (let i = 0; i < 4; i++) box(0.04, 0.04, 0.34, P.metal2, bunkX + 0.47, 0.55 + i * 0.3, bz1 - 0.25);          // bunk ladder rungs
    box(0.04, 1.5, 0.04, P.metal2, bunkX + 0.47, 0.95, bz1 - 0.08); box(0.04, 1.5, 0.04, P.metal2, bunkX + 0.47, 0.95, bz1 - 0.42);
  });

  // ---- shelves of tins on the right wall; the radio + the radiation counter on the counter shelf ----
  const sx = r.xR - 0.24, sz0 = -1.45, sz1 = 0.55, szm = (sz0 + sz1) / 2;
  k.furniture('shelves', { pad: 0.05 }, () => {
    for (const z of [sz0, sz1]) box(0.4, 2.0, 0.05, P.shelf, sx, 1.0, z);
    for (const y of [0.15, 0.62, 1.09, 1.56, 2.0]) box(0.4, 0.04, sz1 - sz0, P.shelf, sx, y, szm);
    const tins = ['#b8bcc2', '#c9563c', '#d8b04a', '#4f8a5a', '#b8bcc2'];
    for (const [yi, y] of [0.17, 0.64, 1.58].entries()) for (let i = 0; i < 9; i++) { const z = sz0 + 0.14 + i * 0.22;
      if (y === 1.58 && i > 6) continue; cyl(0.07, 0.07, 0.16, tins[(i + yi * 2) % tins.length], sx - 0.02, y + 0.1, z); }
    // counter shelf (1.09): the radio (speaker grille, dial, tape slot) and the radiation counter (dial with a needle)
    box(0.3, 0.26, 0.5, '#5a4636', sx - 0.02, 1.24, sz0 + 0.4); box(0.02, 0.18, 0.22, '#2a2420', sx - 0.18, 1.24, sz0 + 0.28, false);
    if (!o.radioCU) { cyl(0.05, 0.05, 0.02, '#e2c46a', sx - 0.18, 1.27, sz0 + 0.56, false).rotation.z = Math.PI / 2; box(0.015, 0.03, 0.12, '#1a1614', sx - 0.18, 1.17, sz0 + 0.55, false); }
    else {   // c04 close-up: the tuning dial moves up, a cassette window under it (Dad's old tape player is inside the radio)
      cyl(0.03, 0.03, 0.02, '#e2c46a', sx - 0.18, 1.33, sz0 + 0.6, false).rotation.z = Math.PI / 2;
      for (let i = 0; i < 6; i++) box(0.012, 0.008, 0.18, '#5a4636', sx - 0.186, 1.17 + i * 0.026, sz0 + 0.28, false);   // speaker grille slots
      box(0.012, 0.1, 0.2, '#e9e2cf', sx - 0.172, 1.19, sz0 + 0.53, false); box(0.012, 0.075, 0.17, '#1d1a1e', sx - 0.18, 1.19, sz0 + 0.53, false);   // cassette label + dark window
    }
    cyl(0.006, 0.006, 0.4, '#2a2d31', sx, 1.55, sz0 + 0.6, false);                                                       // aerial
  });
  // the radiation counter (c03): its own piece so it can rattle (movable). Face: a dial with ticks and a red zone on the
  // right, a red lamp, a speaker grille. The needle rests low left (-60 deg). o.counterCU (the close-up variant): the white
  // dial centre + needle are a separate piece, counterDial, that turns about its own centre (sprite 'spin') into the red.
  const kz = sz0 + 1.2, ky = 1.22, fx = sx - 0.145, dy = ky, dR = 0.068;
  const face = tex(384, 288, (g, w, h) => { const px = w / 0.3, X = w / 2, Y = h / 2, R = dR * px;
    g.fillStyle = '#d8b04a'; g.fillRect(0, 0, w, h); g.fillStyle = '#f6f1e2'; g.beginPath(); g.arc(X, Y, R, 0, Math.PI * 2); g.fill();
    g.lineWidth = 5; g.strokeStyle = '#141216'; g.stroke();
    const ang = (d) => (d - 90) * Math.PI / 180;   // 0 deg = straight up, + = clockwise
    g.strokeStyle = '#d6304a'; g.lineWidth = R * 0.2; g.beginPath(); g.arc(X, Y, R * 0.86, ang(24), ang(62)); g.stroke();
    g.strokeStyle = '#141216'; g.lineWidth = 3; for (let i = 0; i < 7; i++) { const a = ang(-60 + i * 20); g.beginPath(); g.moveTo(X + Math.cos(a) * R * 0.76, Y + Math.sin(a) * R * 0.76); g.lineTo(X + Math.cos(a) * R * 0.96, Y + Math.sin(a) * R * 0.96); g.stroke(); }
    g.fillStyle = '#7a2a26'; g.beginPath(); g.arc(X - 0.1 * px, h - 0.035 * px, 0.014 * px, 0, Math.PI * 2); g.fill(); g.lineWidth = 3; g.stroke();
    g.fillStyle = '#3a3842'; g.fillRect(X + 0.07 * px, h - 0.05 * px, 0.06 * px, 0.035 * px); g.strokeStyle = '#6a6874'; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(X + 0.08 * px + i * 0.013 * px, h - 0.045 * px); g.lineTo(X + 0.08 * px + i * 0.013 * px, h - 0.02 * px); g.stroke(); }
    g.fillStyle = '#5a4a2a'; g.font = `bold ${Math.round(0.022 * px)}px sans-serif`; g.textAlign = 'center'; g.fillText('RADIATION', X, 0.034 * px); });
  const needle = (x) => { const L = dR * 0.78, a = -60 * Math.PI / 180, n = box(0.006, L, 0.012, '#141216', x, dy + Math.cos(a) * L / 2, kz + Math.sin(a) * L / 2, false); n.rotation.x = a;
    ball(0.011, '#141216', x, dy, kz, false); };
  k.furniture('counter', { pad: 0.02, block: false, occlude: false, movable: true }, () => {
    box(0.2, 0.22, 0.3, '#d8b04a', sx - 0.04, ky, kz); plane(0.3, 0.22, new THREE.MeshLambertMaterial({ map: face }), fx - 0.001, ky, kz, -Math.PI / 2);
    cyl(0.012, 0.012, 0.12, '#2a2d31', sx - 0.06, ky - 0.08, kz + 0.2, false).rotation.x = Math.PI / 2;   // probe lead
    if (!o.counterCU) needle(fx - 0.006); });
  if (o.counterCU) k.furniture('counterDial', { pad: 0, block: false, occlude: false, movable: true }, () => {
    // a flat disc (a textured plane: a raised cylinder threw a jagged shadow on the face); inside the ticks (0.76 R)
    const disc = tex(128, 128, (g, w) => { g.fillStyle = '#f6f1e2'; g.beginPath(); g.arc(w / 2, w / 2, w / 2, 0, Math.PI * 2); g.fill(); });
    // a real circle (2026-12-09: a square plane's see-through corners came out as a black square in the cut sprite)
    const dm = plane(dR * 1.4, dR * 1.4, new THREE.MeshBasicMaterial({ map: disc, color: '#fff7b4' }), fx - 0.003, dy, kz, -Math.PI / 2);
    dm.geometry.dispose(); dm.geometry = new THREE.CircleGeometry(dR * 0.7, 64); needle(fx - 0.006); });

  // c04 radio close-up: the two tape reels behind the window are their own pieces so they turn (sprite 'spin')
  if (o.radioCU) for (const [id, dz] of [['radioReelL', -0.045], ['radioReelR', 0.045]]) k.furniture(id, { pad: 0, block: false, occlude: false, movable: true }, () => {
    const rt = tex(128, 128, (g, w) => { const X = w / 2; g.fillStyle = '#f3efe6'; g.beginPath(); g.arc(X, X, X - 2, 0, Math.PI * 2); g.fill();
      g.lineWidth = 6; g.strokeStyle = '#141216'; g.stroke(); g.fillStyle = '#3a3842';
      for (let i = 0; i < 3; i++) { g.save(); g.translate(X, X); g.rotate(i * Math.PI * 2 / 3); g.fillRect(-7, -X * 0.78, 14, X * 0.4); g.restore(); }
      g.beginPath(); g.arc(X, X, X * 0.16, 0, Math.PI * 2); g.fill(); });
    const m = plane(0.06, 0.06, new THREE.MeshBasicMaterial({ map: rt }), sx - 0.188, 1.19, sz0 + 0.53 + dz, -Math.PI / 2);
    m.geometry.dispose(); m.geometry = new THREE.CircleGeometry(0.03, 48); });

  // ---- back wall right: the intercom, the thick inner door, two suit hooks (Dad's suit, the old spare) ----
  for (const x of [2.1, 2.5]) { box(0.05, 0.05, 0.12, P.metal2, x, 2.0, r.zB + 0.06, false); }
  // the suits hang as their own pieces (they are taken down in c03 / c06); their look is the separate suit design
  for (const [id, x, col] of [['suitDad', 2.1, '#e2b33a'], ['suitSpare', 2.5, '#a89a5a']]) k.furniture(id, { pad: 0.02, block: false, occlude: false, movable: true }, () => {
    // a whole hanging suit, like the one Dad wears (2026-12-09 board: two flat yellow panels did not read as a suit):
    // hood with the dark face opening + green lights, body with the zip, arms with black gloves, legs with black boots, on a peg
    const z = r.zB + 0.13, ink = '#2b2622';
    ball(0.15, col, x, 1.98, z);                                                                 // the hood
    cyl(0.085, 0.085, 0.02, '#4a3f35', x, 1.97, z + 0.14).rotation.x = Math.PI / 2;           // the empty face opening
    box(0.07, 0.025, 0.03, '#3ee06a', x, 2.11, z + 0.09);                                       // the little green lights
    box(0.34, 0.5, 0.16, col, x, 1.62, z); box(0.025, 0.44, 0.01, ink, x, 1.62, z + 0.085);   // body + zip
    for (const sx of [-1, 1]) {
      box(0.09, 0.46, 0.1, col, x + sx * 0.2, 1.61, z); box(0.09, 0.09, 0.1, ink, x + sx * 0.2, 1.34, z);   // arm + glove
      box(0.13, 0.48, 0.12, col, x + sx * 0.085, 1.13, z); box(0.14, 0.11, 0.14, ink, x + sx * 0.085, 0.84, z + 0.01);   // leg + boot
    } });
  const dx0 = 0.9, dx1 = 1.85, dh = 1.95, dm = (dx0 + dx1) / 2;
  k.door({ id: 'innerDoor', wall: 'back', a0: dx0, a1: dx1, h: dh, frame: P.metal2, dark: '#1a1c20' });
  k.furniture('innerDoorLeaf', { pad: 0, block: false, occlude: false, movable: true }, () => {   // the closed leaf (hidden = the door stands open)
    box(dx1 - dx0 - 0.02, dh - 0.02, 0.12, P.metal, dm, dh / 2, r.zB + 0.07);
    for (const y of [0.25, dh - 0.25]) for (const x of [dx0 + 0.1, dx1 - 0.1]) ball(0.025, P.metal2, x, y, r.zB + 0.14, false);
    box(0.06, 0.32, 0.06, '#2a2d31', dx1 - 0.16, 1.0, r.zB + 0.16); box(0.14, 0.05, 0.05, '#2a2d31', dx1 - 0.2, 1.15, r.zB + 0.18);   // lever handle
    box(0.24, 0.16, 0.02, '#2a2d31', dm, 1.55, r.zB + 0.135, false); });                                                   // small window, dark
  box(0.16, 0.24, 0.05, '#3a3d42', 0.72, 1.4, r.zB + 0.03); box(0.1, 0.08, 0.02, '#1a1c20', 0.72, 1.46, r.zB + 0.06, false); ball(0.015, '#c9563c', 0.72, 1.32, r.zB + 0.07, false);   // intercom

  // ---- the third room (owner 2026-12-09: "three small rooms"): the storeroom doorway on the back wall, left, between
  //      the bunks and the rules (side walls are too foreshortened to read a doorway), a canvas curtain pulled half aside on a rail ----
  const qa0 = -1.8, qa1 = -1.02, qh = 1.95, qm = (qa0 + qa1) / 2;
  k.door({ id: 'storeDoor', wall: 'back', a0: qa0, a1: qa1, h: qh, frame: P.metal2, dark: '#22180f' });
  cyl(0.015, 0.015, qa1 - qa0 + 0.2, P.metal2, qm, qh + 0.02, r.zB + 0.1, false).rotation.z = Math.PI / 2;
  k.furniture('storeCurtain', { pad: 0, block: false, occlude: false }, () => { box(0.3, qh - 0.05, 0.04, '#6e6250', qa1 - 0.16, qh / 2 + 0.01, r.zB + 0.1);
    for (const dz of [0.06, 0.16, 0.26]) box(0.012, qh - 0.1, 0.045, '#564b3c', qa1 - dz, qh / 2 + 0.01, r.zB + 0.1, false); });

  // ---- Dad's chair (back wall, under the rules, facing the room; it must not hide the lower bunk) ----
  const cx = 0.0, cz = -1.95;
  k.furniture('chair', { pad: 0.03, seat: 0.46 }, () => {
    box(0.7, 0.16, 0.62, P.chair, cx, 0.38, cz); box(0.7, 0.62, 0.14, P.chair, cx, 0.75, cz - 0.3); for (const s of [-1, 1]) box(0.12, 0.3, 0.62, P.chair, cx + s * 0.32, 0.55, cz);
    for (const [ddx, ddz] of [[-0.3, -0.26], [0.3, -0.26], [-0.3, 0.26], [0.3, 0.26]]) box(0.05, 0.3, 0.05, '#2a2420', cx + ddx, 0.15, cz + ddz); });
  // ---- small table + two stools front right ----
  const tx = 1.35, tz = 0.85;
  k.furniture('table', { pad: 0.05 }, () => { box(0.9, 0.04, 0.6, P.table, tx, 0.72, tz); for (const [ddx, ddz] of [[-0.4, -0.25], [0.4, -0.25], [-0.4, 0.25], [0.4, 0.25]]) box(0.04, 0.7, 0.04, P.metal2, tx + ddx, 0.35, tz + ddz);
    cyl(0.04, 0.035, 0.1, '#efe9dc', tx - 0.2, 0.79, tz); cyl(0.07, 0.07, 0.12, '#c9563c', tx + 0.2, 0.8, tz - 0.1); });
  for (const [id, x] of [['stoolL', tx - 0.75], ['stoolR', tx + 0.75]]) k.furniture(id, { pad: 0.03, seat: 0.45 }, () => { cyl(0.18, 0.18, 0.05, P.table, x, 0.45, tz + 0.05);
    for (const a of [0, 2.1, 4.2]) box(0.035, 0.43, 0.035, P.metal2, x + Math.cos(a) * 0.12, 0.215, tz + 0.05 + Math.sin(a) * 0.12); });
  if (P.rug) plane(1.6, 1.1, k.M(P.rug), 0, 0.005, 0.4, 0, -Math.PI / 2);

  // ---- the lamp: one caged bulb over the middle, the only light ----
  cyl(0.008, 0.008, 0.25, '#2a2d31', 0, 2.27, -0.6, false); cyl(0.07, 0.09, 0.06, P.metal2, 0, 2.13, -0.6);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; box(0.01, 0.16, 0.01, '#2a2d31', Math.cos(a) * 0.08, 2.02, -0.6 + Math.sin(a) * 0.08, false); }
  ball(0.06, new THREE.MeshBasicMaterial({ color: '#fff1c8' }), 0, 2.03, -0.6, false);
  if (o.lamp !== false) { const lamp = new THREE.PointLight('#ffb870', v === 'B' ? 7 : 19, 10, 1.0); lamp.position.set(0, 1.9, -0.6); lamp.castShadow = true; k.S.add(lamp); }

  // ---- marks ----
  k.mark('bunkSide', r.xL + 1.3, -1.4); k.mark('rulesWall', -0.6, r.zB + 0.9); k.mark('suitHooks', 2.3, r.zB + 0.8); k.mark('innerDoor', dm, r.zB + 0.75);
  k.mark('intercom', 0.6, r.zB + 0.75); k.mark('shelves', r.xR - 0.9, -1.0); k.mark('radio', r.xR - 0.9, sz0 + 0.4); k.mark('counter', r.xR - 0.9, sz0 + 1.2);
  k.mark('chairSide', cx + 0.75, cz + 0.6); k.mark('chairFront', cx, cz + 0.8); k.mark('table', tx, tz + 0.7); k.mark('centre', 0, -0.2); k.mark('left', -0.9, 0.4); k.mark('right', 0.9, -0.2);
  k.mark('front', 0, 1.6); k.mark('storeDoor', qm, r.zB + 0.75);

  lights(k.S, { sunPos: [0, 2.3, -0.6], sunAt: [0, 0, 0.5], sun: '#ffc890', sunI: 0.6, hemi: v === 'B' ? 0.3 : 0.42, sky: v === 'B' ? '#6a5a50' : '#8a6a50', ground: '#2a1e1a', fill: '#5a4a6a', fillI: 0.18 });
}

export function post(o2, W, H) {   // dark corners: one lamp in a small room
  o2.globalCompositeOperation = 'multiply';
  const g = o2.createRadialGradient(W * 0.5, H * 0.4, W * 0.22, W * 0.5, H * 0.45, W * 0.75); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(135,118,120,1)');
  o2.fillStyle = g; o2.fillRect(0, 0, W, H); o2.globalCompositeOperation = 'source-over';
}

// ---- the storeroom (the third small room): through the curtain, behind the main room on the left. Supply boxes + water drums on
// steel racks, a wash corner (basin on a stand, bucket, towel), the dog-food bag's shelf, one bare bulb. Its doorway
// back to the main room is drawn on its left wall (behind the camera would never be seen), the curtain on this side too.
export function buildStore(k, o = {}) {
  const v = o.look || 'A', P = PAL[v]; const { THREE, box, cyl, ball } = k; const { copper, floorTex } = skins(k, v);
  k.room({ xL: -1.9, xR: 1.9, zB: -1.8, zF: 3.6, h: 2.4, wall: '#ffffff', wallMap: copper(23, [1.8, 1]), side: '#ffffff', sideMap: copper(31, [2.6, 1]),
    floor: '#ffffff', floorMap: floorTex, ceiling: P.ceil });
  const r = k.R.room;
  // racks along the back wall: cardboard boxes, tins, two blue water drums underneath
  k.furniture('racks', { pad: 0.05 }, () => {
    for (const x of [-1.75, -0.15, 0.25, 1.75]) box(0.05, 1.9, 0.05, P.metal, x, 0.95, r.zB + 0.25);
    for (const x of [-1.75, -0.15, 0.25, 1.75]) box(0.05, 1.9, 0.05, P.metal, x, 0.95, r.zB + 0.7);
    for (const [x0, x1] of [[-1.75, -0.15], [0.25, 1.75]]) for (const y of [0.9, 1.4, 1.88]) box(x1 - x0 + 0.05, 0.04, 0.5, P.metal2, (x0 + x1) / 2, y, r.zB + 0.47);
    const boxes = ['#b58a5a', '#a67c4e', '#c39868'];
    for (const [i, x] of [-1.5, -1.0, -0.45, 0.55, 1.05, 1.5].entries()) { box(0.4, 0.32, 0.4, boxes[i % 3], x, 1.1, r.zB + 0.47); box(0.4, 0.02, 0.06, '#d8c39a', x, 1.27, r.zB + 0.47, false); }
    for (const [i, x] of [-1.45, -0.95, -0.45, 0.55, 1.05, 1.5].entries()) for (let j = 0; j < 2; j++) cyl(0.07, 0.07, 0.15, ['#b8bcc2', '#c9563c', '#d8b04a'][(i + j) % 3], x + (j ? 0.12 : -0.08), 1.5, r.zB + 0.47);
    for (const x of [-1.25, -0.6]) { cyl(0.26, 0.26, 0.8, '#3f6fa0', x, 0.4, r.zB + 0.47); cyl(0.07, 0.07, 0.06, '#2a3a5a', x + 0.1, 0.83, r.zB + 0.4); }   // water drums
    box(0.45, 0.6, 0.28, '#c9a24a', 1.0, 0.31, r.zB + 0.47);                                                           // a sack on the floor shelf
  });
  // wash corner on the right wall: a basin on a steel stand, a bucket, a towel on a hook, a small mirror
  k.furniture('basin', { pad: 0.05 }, () => {
    for (const dz of [-0.22, 0.22]) for (const dx of [-0.18, 0.18]) box(0.04, 0.78, 0.04, P.metal2, r.xR - 0.3 + dx, 0.39, -0.3 + dz);
    box(0.44, 0.04, 0.52, P.metal2, r.xR - 0.3, 0.8, -0.3); cyl(0.2, 0.15, 0.12, '#d9dde2', r.xR - 0.3, 0.88, -0.3);
    cyl(0.14, 0.12, 0.3, '#5f8aa8', r.xR - 0.32, 0.15, 0.3); });
  box(0.03, 0.4, 0.3, '#b9cbe0', r.xR - 0.02, 1.45, -0.3, false); box(0.05, 0.05, 0.1, P.metal2, r.xR - 0.04, 1.6, 0.25, false);
  box(0.03, 0.45, 0.24, '#d8d2c2', r.xR - 0.05, 1.33, 0.25, false);                                                     // towel
  // doorway back to the main room on the left wall, the canvas curtain on its rail
  const qa0 = -0.6, qa1 = 0.3, qh = 1.95;
  k.door({ id: 'mainDoor', wall: 'left', a0: qa0, a1: qa1, h: qh, frame: P.metal2, dark: '#3a2414' });
  k.furniture('curtain', { pad: 0, block: false, occlude: false }, () => { box(0.04, qh - 0.05, 0.3, '#6e6250', r.xL + 0.1, qh / 2 + 0.01, qa1 - 0.16); });
  // one bare bulb
  cyl(0.008, 0.008, 0.25, '#2a2d31', 0, 2.27, -0.4, false); ball(0.055, new THREE.MeshBasicMaterial({ color: '#fff1c8' }), 0, 2.1, -0.4, false);
  const lamp = new THREE.PointLight('#ffb870', 14, 10, 1.0); lamp.position.set(0, 2.0, -0.4); lamp.castShadow = true; k.S.add(lamp);
  k.mark('racks', 0, r.zB + 1.2); k.mark('basin', r.xR - 0.95, -0.3); k.mark('mainDoor', r.xL + 0.7, (qa0 + qa1) / 2); k.mark('centre', 0, 0.4); k.mark('front', 0, 1.5);
  lights(k.S, { sunPos: [0, 2.3, -0.4], sunAt: [0, 0, 0.5], sun: '#ffc890', sunI: 0.5, hemi: 0.3, sky: '#8a6a50', ground: '#2a1e1a', fill: '#5a4a6a', fillI: 0.18 });
}
