// The back garden (what-if-bunker). Script c01: Dad drags Mike "straight past the front door, to the bunker he built in
// the back garden"; c08: "You climb out into your own back garden. The grass is long but green. Over the fence, a kid
// rides past on a bike"; "every house down the road goes dark"; c09: Biscuit "limps across the grass", Mum "at the
// garden gate". Layout: the back of the house on the left (back door, kitchen window, upstairs windows), long grass,
// the bunker hatch in the lawn (concrete pad, steel collar with hazard stripes, round lid, red wheel), a low back fence
// with the garden gate on the right, the lane behind it (the kid rides along it), the houses down the road beyond.
// o.hatchOpen: lid swung up, dark shaft below (c08). o.lightsOff: every window + street lamp dark (blackout, c01/c08).
// o.time: 'day' (default, c08/c09 morning after rain) | 'dusk' (c01 Tuesday afternoon, sky flashing).
import { lights } from '../kit.js';

export const camera = { pos: [0.9, 1.5, 5.6], at: [-0.2, 1.05, -3.0], fov: 54 };
export const time = 'day';

export function build(k, o = {}) {
  const { THREE, box, cyl, ball, plane, tex } = k;
  const off = !!o.lightsOff, open = !!o.hatchOpen;
  const sky = tex(512, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#9cc0e4'); gr.addColorStop(0.7, '#e4edf2'); gr.addColorStop(1, '#f0f2ee');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    // soft clouds (rain has just passed)
    g.fillStyle = 'rgba(255,255,255,0.7)'; [[80, 50, 40], [120, 44, 30], [160, 54, 34], [330, 40, 44], [380, 34, 30], [420, 46, 36]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); });
    // far trees on the horizon
    g.fillStyle = '#5d7f62'; for (let x = 0; x < w; x += 22) { g.beginPath(); g.arc(x, h * 0.86 - (x * 7 % 13), 18, 0, 7); g.fill(); } g.fillRect(0, h * 0.86, w, h); });
  const grass = tex(256, 256, (g, w, h) => { g.fillStyle = '#4f7a3e'; g.fillRect(0, 0, w, h); let s = 3;
    for (let i = 0; i < 1400; i++) { s = (s * 16807) % 2147483647; const x = s % w; s = (s * 16807) % 2147483647; const y = s % h;
      g.fillStyle = (s % 3) ? 'rgba(40,70,34,0.55)' : 'rgba(130,170,90,0.45)'; g.fillRect(x, y, 2, 6); } }, [6, 6]);
  k.room({ xL: -6, xR: 6, zB: -12, zF: 6, h: 9, wall: '#ffffff', wallMap: sky, side: '#9fb8c8', floor: '#ffffff', floorMap: grass, ceiling: '#86aad0' });
  const r = k.R.room;
  plane(r.xR - r.xL, r.h, new THREE.MeshBasicMaterial({ map: sky }), 0, r.h / 2, r.zB + 0.02);   // the sky is unlit (bright), not toon-shaded
  // ---- the houses down the road, beyond the lane: rows of semis with windows that light (and go dark) ----
  const brickA = tex(128, 128, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,0.18)'; for (let y = 0; y < h; y += 8) { g.fillRect(0, y, w, 1); for (let x = (y / 8 % 2) * 8; x < w; x += 16) g.fillRect(x, y, 1, 8); } }, [3, 3]);
  const lit = off ? '#3a404c' : '#f3deaa', win = (x, y, z, w = 0.7, h = 0.8) => { plane(w, h, new THREE.MeshBasicMaterial({ color: lit }), x, y, z + 0.01); box(w + 0.08, 0.06, 0.08, '#e9e3d6', x, y - h / 2 - 0.03, z + 0.04, false); };
  [[-4.6, -9.6, '#c0806a'], [-1.6, -10.0, '#b39080'], [1.6, -9.6, '#c4866c'], [4.6, -10.0, '#b8907a']].forEach(([x, z, c], i) => {
    k.furniture('roadHouse' + i, { occlude: false }, () => box(2.8, 3.6, 2.4, k.M(c, { map: brickA }), x, 1.8, z - 1.2));   // solid: nobody walks through it
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 2.9, 3, 1), k.M('#6a6470')); roof.rotation.z = Math.PI / 2; roof.rotation.x = Math.PI / 6; roof.position.set(x, 3.6 + 0.85, z - 1.2); roof.scale.set(1, 1, 0.72); k.add(roof);
    win(x - 0.7, 1.2, z, 0.7, 0.8); win(x + 0.7, 1.2, z, 0.7, 0.8); win(x - 0.7, 2.7, z, 0.6, 0.7); if (i % 2) win(x + 0.7, 2.7, z, 0.6, 0.7);
  });
  // street lamp in the lane, by the gate
  k.furniture('lamp', { pad: 0.05 }, () => { cyl(0.05, 0.07, 4.2, '#3a3d44', 3.4, 2.1, -5.4); box(0.12, 0.08, 0.9, '#3a3d44', 3.4, 4.2, -5.0); box(0.34, 0.14, 0.24, '#2d3036', 3.4, 4.14, -4.6);
    plane(0.26, 0.18, new THREE.MeshBasicMaterial({ color: off ? '#3a3f4a' : '#fff1c0' }), 3.4, 4.06, -4.6, 0, Math.PI / 2); });
  // ---- the lane behind the back fence (the kid on the bike rides along it) ----
  plane(12, 2.4, k.M('#77736c'), 0, 0.006, -4.9, 0, -Math.PI / 2);
  box(12, 0.12, 0.2, '#a9a49a', 0, 0.06, -3.75, false); box(12, 0.12, 0.2, '#a9a49a', 0, 0.06, -6.05, false);
  // ---- the back fence: low wooden panels (a kid on a bike shows above it), the garden gate on the right ----
  const GX0 = 1.7, GX1 = 2.6, FZ = -3.5, FH = 1.15;
  const panel = tex(128, 64, (g, w, h) => { g.fillStyle = '#7a5a3e'; g.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#86654a' : '#7e5d42'; g.fillRect(i * 16, 0, 15, h); g.fillStyle = '#4e3826'; g.fillRect(i * 16 + 15, 0, 1, h); } });
  const fenceRun = (x0, x1) => { const w = x1 - x0; box(w, FH, 0.05, k.M('#ffffff', { map: panel }), (x0 + x1) / 2, FH / 2, FZ); box(w, 0.06, 0.08, '#5c412c', (x0 + x1) / 2, FH + 0.02, FZ, false);
    for (let x = x0; x <= x1 + 0.01; x += 1.8) box(0.1, FH + 0.12, 0.1, '#5c412c', x, (FH + 0.12) / 2, FZ); };
  k.furniture('fenceL', { pad: 0.02 }, () => fenceRun(r.xL, GX0));
  k.furniture('fenceR', { pad: 0.02 }, () => fenceRun(GX1, r.xR));
  box(0.12, FH + 0.2, 0.12, '#4e3826', GX0 - 0.06, (FH + 0.2) / 2, FZ); box(0.12, FH + 0.2, 0.12, '#4e3826', GX1 + 0.06, (FH + 0.2) / 2, FZ);
  // the gate leaf: slatted, hinged on the left post, a little open (movable: Mum comes through it)
  k.furniture('gateLeaf', { movable: true, pad: 0.02 }, () => { const gw = GX1 - GX0 - 0.04;
    const gl = new THREE.Group(); gl.position.set(GX0, 0, FZ); gl.rotation.y = 0.35; k.S.add(gl);
    for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(gw / 6 - 0.02, FH - 0.1, 0.04), k.M(i % 2 ? '#8a6a4c' : '#82623f')); m.position.set(gw / 12 + i * gw / 6, FH / 2, 0); gl.add(m); }
    [0.25, FH - 0.2].forEach(y => { const m = new THREE.Mesh(new THREE.BoxGeometry(gw, 0.08, 0.05), k.M('#5c412c')); m.position.set(gw / 2, y, 0.03); gl.add(m); });
    k.S.remove(gl); k.add(gl, false); });
  // ---- the back of the house on the left: brick wall facing the garden, back door, kitchen window, upstairs ----
  const brick = tex(256, 256, (g, w, h) => { g.fillStyle = '#b56f52'; g.fillRect(0, 0, w, h); g.fillStyle = '#93543f';
    for (let row = 0; row < 16; row++) { g.fillRect(0, row * 16, w, 2); for (let c = 0; c < 8; c++) g.fillRect(((c * 32) + (row % 2) * 16) % w, row * 16, 2, 16); } }, [4, 3]);
  const HX = -2.6, HZ0 = -3.4, HZ1 = 3.2;
  // the house is solid (owner 2026-12-09 draft: Dad and Mike walked in through its wall): furniture, so the stage map blocks it
  k.furniture('house', { occlude: false }, () => box(HX - r.xL, 5.4, HZ1 - HZ0, k.M('#ffffff', { map: brick }), (r.xL + HX) / 2, 2.7, (HZ0 + HZ1) / 2));
  const face = (z, y, w, h, col) => plane(w, h, new THREE.MeshBasicMaterial({ color: col }), HX + 0.006, y, z, Math.PI / 2);
  const frame = (z, y, w, h) => { box(0.08, 0.06, w + 0.1, '#ece6da', HX + 0.04, y - h / 2 - 0.03, z, false); box(0.08, 0.06, w + 0.1, '#ece6da', HX + 0.04, y + h / 2 + 0.03, z, false);
    box(0.08, h, 0.06, '#ece6da', HX + 0.04, y, z - w / 2 - 0.03, false); box(0.08, h, 0.06, '#ece6da', HX + 0.04, y, z + w / 2 + 0.03, false); };
  const DZ = 0.6; face(DZ, 1.02, 0.95, 2.04, '#3f6355'); frame(DZ, 1.02, 0.95, 2.04); box(0.05, 0.05, 0.05, '#d8b04a', HX + 0.04, 1.0, DZ - 0.32, false); // back door (shut)
  face(-1.4, 1.5, 1.2, 0.9, off ? '#29303c' : '#c9d6dc'); frame(-1.4, 1.5, 1.2, 0.9);   // kitchen window (daylight: pale glass)
  face(-1.4, 3.7, 1.0, 0.9, off ? '#29303c' : '#c3d0d8'); frame(-1.4, 3.7, 1.0, 0.9); face(1.8, 3.7, 1.0, 0.9, off ? '#29303c' : '#c3d0d8'); frame(1.8, 3.7, 1.0, 0.9);
  // patio slabs along the house + a path of stepping stones to the hatch
  plane(1.4, HZ1 - HZ0, k.M('#ffffff', { map: tex(128, 64, (g, w, h) => { g.fillStyle = '#8d8a82'; g.fillRect(0, 0, w, h); g.fillStyle = '#6d6a63'; for (let i = 0; i <= 4; i++) g.fillRect(i * 32, 0, 2, h); g.fillRect(0, 32, w, 2); }, [1, 4]) }), HX + 0.7, 0.004, (HZ0 + HZ1) / 2, 0, -Math.PI / 2);
  [[-1.4, 0.9], [-1.0, 0.3], [-0.7, -0.2]].forEach(([x, z]) => cyl(0.2, 0.2, 0.02, '#9d9a92', x, 0.01, z, false));
  // ---- THE BUNKER HATCH in the lawn: concrete pad, steel collar with hazard stripes, the round lid + red wheel ----
  const HXc = -0.2, HZc = -1.0;
  k.furniture('hatch', { pad: 0.05, lowM: 0.5 }, () => {
    box(1.5, 0.12, 1.5, '#a7a39a', HXc, 0.06, HZc);
    const stripes = tex(256, 32, (g, w, h) => { g.fillStyle = '#d8b04a'; g.fillRect(0, 0, w, h); g.fillStyle = '#1d1a24'; for (let x = -32; x < w; x += 32) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 16, 0); g.lineTo(x + 32, 0); g.lineTo(x + 16, h); g.fill(); } }, [4, 1]);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.6, 0.24, 32, 1, true), k.M('#ffffff', { map: stripes, side: THREE.DoubleSide })); col.position.set(HXc, 0.24, HZc); k.add(col);
    if (open) { const hole = new THREE.Mesh(new THREE.CircleGeometry(0.54, 32), new THREE.MeshBasicMaterial({ color: '#0d0f14' })); hole.rotation.x = -Math.PI / 2; hole.position.set(HXc, 0.35, HZc); k.add(hole, false);
      box(0.06, 0.5, 0.06, '#c9ccd2', HXc - 0.22, 0.3, HZc - 0.3, false); box(0.06, 0.5, 0.06, '#c9ccd2', HXc + 0.22, 0.3, HZc - 0.3, false); } // ladder rails poking up
  });
  k.furniture('hatchLid', { movable: true, pad: 0.02, lowM: 0.3 }, () => {
    const lid = new THREE.Group();
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.08, 32), k.M('#6f7b88')); disc.position.y = 0.04; lid.add(disc);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.035, 8, 28), k.M('#c8322e')); ring.rotation.x = Math.PI / 2; ring.position.y = 0.2; lid.add(ring);
    for (let i = 0; i < 4; i++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.03, 0.03), k.M('#c8322e')); sp.rotation.y = i * Math.PI / 4; sp.position.y = 0.2; lid.add(sp); }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.14, 12), k.M('#9a2522')); hub.position.y = 0.14; lid.add(hub);
    if (open) { lid.position.set(HXc, 0.36, HZc - 0.62); lid.rotation.x = -1.35; } else lid.position.set(HXc, 0.36, HZc);
    k.add(lid, false);
  });
  // ---- long grass: tufts all over the lawn, kept off the hatch pad, the stones and the patio ----
  const tuftM = [k.M('#4b7a38'), k.M('#5d8d44'), k.M('#3f6a30')];
  let s = 17; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 900; i++) {
    const x = HX + 1.5 + rnd() * (r.xR - HX - 1.6), z = FZ + 0.15 + rnd() * (5.6 - FZ);
    if (Math.hypot(x - HXc, z - HZc) < 1.05) continue; if (x < -0.4 && z > -0.5 && z < 1.3) continue;
    const g = new THREE.Group(); g.position.set(x, 0, z);
    for (let j = 0; j < 3; j++) { const hgt = 0.14 + rnd() * 0.18; const c = new THREE.Mesh(new THREE.ConeGeometry(0.018, hgt, 4), tuftM[(i + j) % 3]); c.position.set((rnd() - 0.5) * 0.12, hgt / 2, (rnd() - 0.5) * 0.12); c.rotation.z = (rnd() - 0.5) * 0.5; c.rotation.x = (rnd() - 0.5) * 0.5; g.add(c); }
    k.S.add(g);
  }
  // a tree in the corner by the fence, a hedge along the right side, a forgotten ball in the grass
  k.furniture('tree', { pad: 0.1 }, () => { cyl(0.14, 0.2, 2.4, '#4a3526', 4.6, 1.2, -2.8); ball(1.1, '#3c6a3a', 4.6, 3.0, -2.8); ball(0.8, '#457a40', 4.0, 2.6, -2.5); ball(0.75, '#356034', 5.2, 2.7, -2.4); });
  k.furniture('hedge', { pad: 0.05 }, () => { box(0.7, 1.4, 6.5, '#2f5a30', r.xR - 0.4, 0.7, 0.2); });
  // ---- marks ----
  k.mark('hatch', HXc, HZc + 0.9); k.mark('hatchSide', HXc + 1.0, HZc + 0.2); k.mark('backDoor', HX + 0.7, DZ); k.mark('gate', (GX0 + GX1) / 2, FZ + 0.6);
  k.mark('lawn', 1.6, 0.6); k.mark('lane', 0, -4.9); k.mark('centre', 0.4, 1.0); k.mark('front', 0.2, 2.6); k.mark('left', -1.6, 1.8); k.mark('right', 2.6, 1.8);
  lights(k.S, { sunPos: [5, 8, 3], sunAt: [-1, 0, -2], sun: '#fff1d8', sunI: 1.45, hemi: 0.95, sky: '#dfe8f5', ground: '#5a6a48', fillI: 0.3 });
}

export function post(o2, W, H) {
  o2.globalCompositeOperation = 'multiply';
  const g = o2.createRadialGradient(W * 0.5, H * 0.55, W * 0.3, W * 0.5, H * 0.5, W * 0.85); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(190,190,200,1)');
  o2.fillStyle = g; o2.fillRect(0, 0, W, H); o2.globalCompositeOperation = 'source-over';
}
