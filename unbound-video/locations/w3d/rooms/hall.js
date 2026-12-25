// School hall on show night. Seen from the back of the audience toward the stage: red curtains on the back wall,
// the stage floor at the back (performance area at floor level, edged by a footlight strip), a fallen lighting truss
// lying across it, rows of audience chairs in front (two blocks with a centre aisle), doors in both side walls.
// Story: "What If Every Laugh Made You 1% STRONGER?" (the end-of-term show, a rig collapse).
import { lights } from '../kit.js';

export const camera = { pos: [0, 2.35, 7.0], at: [0, 0.9, -4.0], fov: 50 };
export const time = 'dusk';

export function build(k, opt = {}) {   // opt.up: the rig still hanging (hall_up.js, before the collapse)
  const { THREE, M, box, cyl, ball, plane, paint, planks, tex } = k;
  k.room({ xL: -6.2, xR: 6.2, zB: -4.8, zF: 7.2, h: 4.4, wall: '#ffffff', wallMap: paint('#e8dcc2', '#c4b190', [3, 1], 31),
    side: '#ffffff', sideMap: paint('#d4c5a8', '#b3a07e', [3, 1], 7), floor: '#ffffff',
    floorMap: planks(['#c7955f', '#bd8c58', '#cc9c66', '#b88755'], [8, 10]), ceiling: '#a39b8e' });
  const r = k.R.room;
  // wall panelling along the lower side walls
  for (const s of [-1, 1]) { const x = s * 6.2 - s * 0.016; box(0.03, 1.1, 11.6, '#7d5f44', x, 0.55, 1.2); box(0.06, 0.05, 11.6, '#5f4733', x - s * 0.015, 1.12, 1.2, false); }

  // ---- the stage: curtains on the back wall, a proscenium frame, a stage floor with a dark front edge ----
  const red = M('#9e2f2f'), redD = M('#7a2222');
  plane(11.2, 3.9, M('#5e1a1a'), 0, 1.95, r.zB + 0.06);   // dark backing: no wall between the folds
  for (let i = 0; i < 26; i++) { const x = -5.4 + i * 0.43; cyl(0.17, 0.17, 3.7, i % 2 ? redD : red, x, 1.85, r.zB + 0.25, false, 10); }   // back curtain folds
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) cyl(0.2, 0.22, 3.9, i % 2 ? redD : red, s * (5.0 + i * 0.3), 1.95, -3.2 + i * 0.12, false, 10); // side legs
  box(12.4, 0.55, 0.3, '#6b2020', 0, 4.12, -3.0);                         // valance across the top
  box(12.4, 0.12, 0.12, '#c9a050', 0, 3.84, -2.85, false);                 // gold trim
  // stage floor: darker boards, edge strip with footlights (floor level, people stand on it)
  plane(10.6, 2.6, M('#ffffff', { map: planks(['#4a3a30', '#433429', '#4f3e33', '#3f3127'], [5, 3]) }), 0, 0.004, -3.5, 0, -Math.PI / 2);
  box(10.6, 0.06, 0.12, '#2a211c', 0, 0.03, -2.2, false);
  for (let i = 0; i < 11; i++) ball(0.05, M('#ffe7a8', { emissive: '#ffd27a', emissiveIntensity: 0.9 }), -5 + i, 0.07, -2.2, false);

  // ---- the lighting rig: one truss still hanging (left), one fallen across the stage ----
  const truss = (len, along) => {   // a box-section lattice of length len along +x, centred on 0, in the current parent
    const s = 0.32, c = '#9aa0a8', g = [];
    for (const dy of [-s / 2, s / 2]) for (const dz of [-s / 2, s / 2]) g.push(cyl(0.025, 0.025, len, c, 0, dy, dz, true, 8));
    for (let i = 0; i <= len / 0.32; i++) { const x = -len / 2 + i * 0.32; g.push(box(0.03, s, 0.03, c, x, 0, -s / 2, false), box(0.03, s, 0.03, c, x, 0, s / 2, false), box(0.03, 0.03, s, c, x, s / 2, 0, false), box(0.03, 0.03, s, c, x, -s / 2, 0, false)); }
    g.forEach(m => { if (m.geometry.type === 'CylinderGeometry') m.rotation.z = Math.PI / 2; });
    return g;
  };
  // hanging truss (high, left half) with three stage lamps pointing down
  // two steel cables hold each truss from the ceiling (the structure check: it floated)
  const cables = (cx) => { for (const dx of [-1.9, 1.9]) box(0.02, 1.2, 0.02, '#1c1c20', cx + dx, 3.85, -2.7, false); };   // trusses at 3.2 m (c07: two kids crouch on top and must stay in frame)
  cables(-2.6);
  { const grp = new THREE.Group(); grp.position.set(-2.6, 3.2, -2.7); k.S.add(grp); truss(4.6).forEach(m => grp.add(m));
    for (const x of [-1.6, 0, 1.6]) { const l = cyl(0.12, 0.16, 0.32, '#22252b', -2.6 + x, 2.94, -2.7); l.rotation.x = 0.4; } }
  // before: the second truss hangs over the right half, a paint bucket balanced on it (the prank). Both are movable
  // (c07, 2026-12-08): the bucket swings out when a bolt snaps, then the truss lets go and falls (their 3D sprites move).
  // The cables stay in the plate (still hanging after it falls).
  if (opt.up) cables(2.6);
  if (opt.up) k.furniture('rig', { occlude: false, block: false, movable: true }, () => {
    const grp = new THREE.Group(); grp.position.set(2.6, 3.2, -2.7); k.add(grp, false); truss(4.6).forEach(m => grp.add(m));
    for (const x of [-1.6, 0, 1.6]) { const l = cyl(0.12, 0.16, 0.32, '#22252b', 2.6 + x, 2.94, -2.7); l.rotation.x = 0.4; }
  });
  if (opt.up && !opt.plain) k.furniture('bucket', { occlude: false, block: false, movable: true }, () => {
    cyl(0.17, 0.14, 0.3, '#c9ccd2', 0.75, 3.52, -2.7); cyl(0.172, 0.172, 0.03, '#3f8fd0', 0.75, 3.67, -2.7, false);
    box(0.3, 0.02, 0.02, '#55585e', 0.75, 3.72, -2.7, false);   // handle
  });
  // Zara's set for the show (c07, 2026-12-08): a painted cardboard flat on two braces, stage right
  k.furniture('setFlat', { pad: 0.05, block: !!opt.up }, () => {
    const fx = 2.5, fz = -3.45, W = 1.8, H = 1.5;
    const art = tex(256, 214, (g, w, h) => { g.fillStyle = '#8fc6e8'; g.fillRect(0, 0, w, h); g.fillStyle = '#f7e27a'; g.beginPath(); g.arc(w * 0.8, h * 0.22, 22, 0, 7); g.fill();
      g.fillStyle = '#5fa35a'; g.beginPath(); g.moveTo(0, h * 0.75); g.quadraticCurveTo(w * 0.3, h * 0.5, w * 0.6, h * 0.72); g.quadraticCurveTo(w * 0.85, h * 0.55, w, h * 0.7); g.lineTo(w, h); g.lineTo(0, h); g.fill();
      g.fillStyle = '#e9d3a8'; g.fillRect(w * 0.18, h * 0.38, w * 0.3, h * 0.34); g.fillStyle = '#c0533f'; g.beginPath(); g.moveTo(w * 0.14, h * 0.4); g.lineTo(w * 0.33, h * 0.2); g.lineTo(w * 0.52, h * 0.4); g.fill();
      g.fillStyle = '#6b4a35'; g.fillRect(w * 0.29, h * 0.54, w * 0.08, h * 0.18); g.strokeStyle = '#3a2c22'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); });
    // concert night: the finished concert poster from the art room (crush c04) instead of the house scene
    const concert = () => tex(214, 178, (g, w, h) => { g.fillStyle = '#2f3466'; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,230,160,0.5)'; g.beginPath(); g.moveTo(w * 0.5, 0); g.lineTo(w * 0.2, h * 0.88); g.lineTo(w * 0.8, h * 0.88); g.fill();
      g.fillStyle = '#f3d27a'; for (const [x, y] of [[34, 50], [180, 40], [44, 125], [175, 115], [110, 30]]) { g.beginPath(); g.ellipse(x, y, 9, 7, -0.4, 0, 7); g.fill(); g.fillRect(x + 6, y - 30, 3, 30); }
      g.fillStyle = '#e98aa8'; g.beginPath(); g.arc(w * 0.5, h * 0.6, 15, 0, 7); g.fill(); g.fillRect(w * 0.5 - 13, h * 0.64, 26, 36);
      g.strokeStyle = '#f3d27a'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); });
    if (opt.up) { box(W, H, 0.04, k.M('#ffffff', { map: opt.piano ? concert() : art }), fx, H / 2 + 0.02, fz);
      for (const s of [-1, 1]) { const b = box(0.05, H * 0.9, 0.05, '#8a6a4a', fx + s * W * 0.35, H * 0.45, fz - 0.22); b.rotation.x = -0.28; box(0.06, 0.04, 0.5, '#8a6a4a', fx + s * W * 0.35, 0.02, fz - 0.2); } }
    else { box(W, 0.04, H * 0.6, '#8a6a4a', fx + 0.4, 0.03, fz - 0.3); }   // after the collapse: knocked flat behind the truss, face down
  });
  // the show microphone on a stand, front of the stage, left of centre (c08: "you walk to the microphone")
  k.furniture('mic', { pad: 0.03, occlude: false }, () => {
    const mx = -1.5, mz = -2.45; cyl(0.16, 0.18, 0.03, '#26282d', mx, 0.015, mz); cyl(0.015, 0.015, 1.45, '#3a3d44', mx, 0.74, mz);
    const head = cyl(0.035, 0.03, 0.14, '#26282d', mx, 1.48, mz + 0.04); head.rotation.x = 0.5; ball(0.045, '#5a5e66', mx, 1.54, mz + 0.08);
  });
  // concert night (hall_concert.js, crush c06-c07): an upright piano at stage left, side-on, keys facing stage centre,
  // a stool where the teacher sits to play (in profile to the audience)
  if (opt.piano) {
    k.furniture('piano', { pad: 0.05 }, () => { const px = -4.25, pz = -3.0, c = '#2b2226', cl = '#3a2e32';
      box(0.62, 1.3, 1.45, c, px, 0.65, pz); box(0.66, 0.05, 1.5, cl, px, 1.32, pz, false);
      box(0.28, 0.06, 1.3, cl, px + 0.43, 0.74, pz); box(0.22, 0.02, 1.22, '#f3efe4', px + 0.44, 0.775, pz, false);
      for (let i = 0; i < 18; i++) box(0.12, 0.025, 0.035, '#1c1a1e', px + 0.38, 0.795, pz - 0.56 + i * 0.066, false);
      box(0.04, 0.3, 0.5, '#efe8dc', px + 0.3, 1.05, pz, false);
      box(0.08, 0.6, 0.08, c, px + 0.48, 0.37, pz - 0.6, false); box(0.08, 0.6, 0.08, c, px + 0.48, 0.37, pz + 0.6, false); });
    k.furniture('pianoStool', { pad: 0.03, seat: 0.5 }, () => { box(0.36, 0.08, 0.6, '#3a2e32', -3.45, 0.48, -3.0);
      for (const dx of [-0.14, 0.14]) for (const dz of [-0.24, 0.24]) box(0.04, 0.46, 0.04, '#2b2226', -3.45 + dx, 0.23, -3.0 + dz, false); });
    k.mark('piano', -3.45, -3.0);
  }
  // after the show (hall_empty.js, c09: "sitting on the edge of the stage"): a low wooden stage step at the front edge
  if (opt.edge) k.furniture('stageStep', { pad: 0.03, seat: 0.42 }, () => {
    const sx = 3.5, sz = -1.95; box(1.4, 0.42, 0.5, '#5a4030', sx, 0.21, sz); box(1.44, 0.04, 0.54, '#6b4e3a', sx, 0.43, sz, false);
    box(1.4, 0.02, 0.02, '#2a211c', sx, 0.3, sz + 0.26, false);
  });
  // a step-ladder under the right truss (c07: "Coach Hale is up a ladder checking the lighting rig")
  if (opt.up && !opt.plain) k.furniture('ladder', { occlude: false, block: false }, () => {
    const lx = 3.9, lz = -2.2, H = 2.3, c = '#c9ccd2';
    for (const s of [-1, 1]) { const legF = box(0.05, H, 0.05, c, lx + s * 0.28, H / 2, lz + 0.35); legF.rotation.x = -0.16;
      const legB = box(0.05, H, 0.05, c, lx + s * 0.28, H / 2, lz - 0.35); legB.rotation.x = 0.16; }
    for (let i = 1; i <= 5; i++) { const y = i * 0.4, dz = 0.35 - (y - H / 2) * 0.161; box(0.62, 0.04, 0.12, '#a9adb4', lx, y, lz + dz); }
    box(0.66, 0.06, 0.3, '#a9adb4', lx, H, lz);
  });
  // fallen truss: lies diagonally across the stage floor (occludes whoever is lying behind it)
  if (!opt.up) k.furniture('truss', { pad: 0.08, movable: true }, () => {   // movable (c08: you lift the steel with one hand)
    const grp = new THREE.Group(); grp.position.set(0.9, 0.2, -2.95); grp.rotation.y = 0.18; k.add(grp, false);
    truss(4.4).forEach(m => grp.add(m));
    for (const x of [-1.4, 0.2, 1.5]) { const l = cyl(0.13, 0.17, 0.34, '#22252b', 0.9 + x * 0.97, 0.36, -2.95 - x * 0.18); l.rotation.z = 1.2; }
  });
  // a cable hanging from the empty fixing point on the right
  if (!opt.up) box(0.02, 2.8, 0.02, '#1c1c20', 3.2, 3.0, -2.75, false);   // from the ceiling (4.4 m) down

  // ---- audience chairs: two blocks, centre aisle; each chair = seat (plate) + backrest occluder, seat mark ----
  const chair = (id, x, z) => {
    k.furniture(id + '_seat', { occlude: false }, () => { box(0.44, 0.05, 0.42, '#3f4f6b', x, 0.45, z); for (const dx of [-0.19, 0.19]) box(0.03, 0.45, 0.03, '#2b2f36', x + dx, 0.22, z + 0.18, false); });
    k.furniture(id + '_back', { lowM: 0.5, block: false }, () => { box(0.44, 0.42, 0.05, '#3f4f6b', x, 0.72, z + 0.22); for (const dx of [-0.19, 0.19]) box(0.03, 0.45, 0.03, '#2b2f36', x + dx, 0.22, z + 0.2, false); });
    k.mark('seat_' + id, x, z);
  };
  const rows = [1.3, 2.4, 3.5, 4.6];
  rows.forEach((z, ri) => { for (let i = 0; i < 5; i++) { chair(`L${ri}${i}`, -1.25 - i * 0.62, z); chair(`R${ri}${i}`, 1.25 + i * 0.62, z); } });

  // doors in both side walls, near the front (by the stage) for entrances
  k.door({ id: 'doorLeft', wall: 'left', a0: -1.6, a1: -0.4, h: 2.3, frame: '#6b5240', dark: '#1a1c24' });
  k.door({ id: 'doorRight', wall: 'right', a0: -1.6, a1: -0.4, h: 2.3, frame: '#6b5240', dark: '#1a1c24' });

  // hall lights: a row of warm pendant globes, dim (the house lights are down for the show)
  for (const x of [-3.6, 0, 3.6]) for (const z of [0.5, 4.0]) { box(0.02, 0.6, 0.02, '#1c1c20', x, 4.1, z, false); ball(0.2, M('#f5e2b8', { emissive: '#f0c878', emissiveIntensity: 0.6 }), x, 3.7, z, false); }

  // ---- marks ----
  k.mark('stageCentre', 0.6, -3.85);   // behind the fallen truss (someone trapped / lying there)
  k.mark('stageLeft', -2.4, -3.3); k.mark('stageRight', 3.2, -3.4);
  k.mark('stageFront', -2.1, -2.5);   // the front edge of the stage
  k.mark('frontRow', -2.2, 0.2);      // the open floor in front of the first row
  k.mark('frontRowRight', 2.4, 0.2);
  k.mark('aisle', 0, 2.0); k.mark('aisleBack', 0, 4.4);
  if (opt.up && !opt.plain) { k.mark('ladder', 3.9, -1.75); k.mark('underRig', 1.7, -2.9); }
  if (opt.edge) k.mark('stepFront', 2.4, -1.3);
  k.mark('trussL1', -0.2, -2.7); k.mark('trussL2', -0.9, -2.7); k.mark('atMic', -1.25, -2.15);
  k.mark('centre', 0, -1.4); k.mark('left', -3.0, -1.5); k.mark('right', 3.0, -1.5); k.mark('front', 0, -0.6);

  lights(k.S, { sunPos: [1, 7, 2], sunAt: [0, 0, -3.5], sunI: 2.4, sun: '#ffe6bd', hemi: 1.0, sky: '#cfc8dc', ground: '#3a2e26', fillI: 0.35 });
}

export function post(o2, W, H) {
  o2.globalCompositeOperation = 'multiply';
  const g = o2.createRadialGradient(W * 0.5, H * 0.45, W * 0.25, W * 0.5, H * 0.5, W * 0.8); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(120,105,120,1)');
  o2.fillStyle = g; o2.fillRect(0, 0, W, H); o2.globalCompositeOperation = 'source-over';
}
