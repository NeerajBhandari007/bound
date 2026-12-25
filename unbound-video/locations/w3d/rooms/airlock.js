// The bunker's airlock (what-if-bunker). Script c02: "Past a thick inner door there's the airlock, a little steel room
// with the ladder up to the outer hatch." A tall narrow steel room: the ladder on the back wall up to the round outer
// hatch in the ceiling (its wheel hangs under a short collar so it reads from below), the inner door on the left wall
// (back to the main room), one caged work lamp, a floor drain. Open floor in front: c06 Dad holds you on the floor.
// Looks match bunker.js: A clean steel  B older, darker, rust  C home-built (painted steel, wood-rung ladder).
// o.hatchOpen: daylight pours down the ladder (c08); o.wheel: the wheel's turn in radians (it spins).
import { lights } from '../kit.js';

export const camera = { pos: [0, 1.35, 3.3], at: [0, 1.9, -2.0], fov: 56 };
export const time = 'any';   // windowless, lamp-lit at every hour: continuity accepts any "when" (2026-12-09)

const PAL = {
  A: { steel: '#6a7d92', steel2: '#4e5f72', seam: '#2c3644', floor: '#4a5260', ladder: '#b8bec6', ceil: '#56606c', rust: 0 },
  B: { steel: '#7a6650', steel2: '#5c4a38', seam: '#2e241c', floor: '#4f453c', ladder: '#9a8a72', ceil: '#56483a', rust: 0.8 },
  C: { steel: '#5f8f72', steel2: '#47735a', seam: '#34463c', floor: '#7f5f42', ladder: '#8a6440', ceil: '#5f7468', rust: 0.15, wood: true },
};

export function build(k, o = {}) {
  const v = o.look || 'A', P = PAL[v], open = !!o.hatchOpen;
  const { THREE, box, cyl, ball, plane, tex } = k;
  const plates = (seed, rep) => tex(256, 256, (g, w, h) => { g.fillStyle = P.steel; g.fillRect(0, 0, w, h); let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let x = 0; x < w; x += 128) for (let y = 0; y < h; y += 128) { g.fillStyle = rnd() > 0.5 ? P.steel : P.steel2; g.globalAlpha = 0.35; g.fillRect(x, y, 128, 128); g.globalAlpha = 1;
      g.strokeStyle = P.seam; g.lineWidth = 3; g.strokeRect(x + 1.5, y + 1.5, 125, 125); g.fillStyle = P.seam;
      for (let i = 8; i < 128; i += 20) { for (const yy of [7, 121]) { g.beginPath(); g.arc(x + i, y + yy, 2.2, 0, 7); g.fill(); } }
      if (P.rust) { g.fillStyle = 'rgba(140,70,30,0.35)'; for (let i = 0; i < 4 * P.rust; i++) { const rx = x + rnd() * 128; g.fillRect(rx, y + 120, 3 + rnd() * 4, -(10 + rnd() * 40)); } } } }, rep);
  const floorTex = P.wood ? k.planks(['#7f5f42', '#735538', '#8a6a4a'], [2, 3]) : tex(256, 256, (g, w, h) => { g.fillStyle = P.floor; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.06)'; for (let x = 10; x < w; x += 20) for (let y = 10; y < h; y += 20) g.fillRect(x + ((y / 20) % 2) * 6, y, 8, 3);
    g.strokeStyle = 'rgba(20,20,24,0.5)'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, w - 3, h - 3); }, [2, 3]);
  k.room({ xL: -1.9, xR: 1.9, zB: -1.7, zF: 4.0, h: 3.6, wall: '#ffffff', wallMap: plates(5, [1.5, 1.5]), side: '#ffffff', sideMap: plates(13, [2.5, 1.5]),
    floor: '#ffffff', floorMap: floorTex, ceiling: P.ceil });
  const r = k.R.room;

  // ---- the outer hatch in the ceiling over the ladder: a collar with hazard stripes, the round lid, the wheel ----
  const hx = 0, hz = r.zB + 0.75, hy = r.h;
  const stripes = tex(256, 32, (g, w, h) => { g.fillStyle = '#d8b04a'; g.fillRect(0, 0, w, h); g.fillStyle = '#1d1a24'; for (let x = -32; x < w; x += 32) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 16, 0); g.lineTo(x + 32, 0); g.lineTo(x + 16, h); g.fill(); } }, [4, 1]);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.3, 32, 1, true), k.M('#ffffff', { map: stripes, side: THREE.DoubleSide })); collar.position.set(hx, hy - 0.15, hz); k.add(collar);
  if (!open) {
    cyl(0.5, 0.5, 0.06, P.steel2, hx, hy - 0.2, hz);                                                   // the lid
    k.furniture('hatchWheel', { pad: 0, block: false, occlude: false, movable: true }, () => {          // the wheel: movable (its 3D sprite spins); o.wheel turns the baked one
      const w = new THREE.Group(); w.position.set(hx, hy - 0.34, hz); w.rotation.y = o.wheel || 0;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.025, 10, 32), k.M('#b8343b')); rim.rotation.x = Math.PI / 2; w.add(rim);
      for (let i = 0; i < 4; i++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.03), k.M('#b8343b')); sp.rotation.y = i * Math.PI / 4 * 2 / 2; w.add(sp); }
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 16), k.M('#3a3e44')); hub.position.y = 0.08; w.add(hub);
      k.add(w, false); w.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; } }); });
  } else {
    plane(1.0, 1.0, new THREE.MeshBasicMaterial({ color: '#f4f1e6' }), hx, hy - 0.01, hz, 0, Math.PI / 2);   // white daylight
    const sun = new THREE.SpotLight('#fff6e0', 90, 10, 0.5, 0.35, 1); sun.position.set(hx, hy + 0.5, hz); sun.target.position.set(hx, 0, hz + 0.8); sun.castShadow = true; k.S.add(sun); k.S.add(sun.target);
  }

  // ---- the ladder on the back wall, up to the hatch ----
  k.furniture('ladder', { pad: 0.02, block: false, occlude: false }, () => {
    for (const x of [hx - 0.24, hx + 0.24]) box(0.05, r.h - 0.3, 0.05, P.ladder, x, (r.h - 0.3) / 2, r.zB + 0.22);
    for (let y = 0.3; y < r.h - 0.35; y += 0.3) box(0.48, 0.04, 0.04, P.wood ? '#a88050' : P.ladder, hx, y, r.zB + 0.22);
    for (const y of [0.9, 2.2, 3.1]) for (const x of [hx - 0.24, hx + 0.24]) box(0.04, 0.04, 0.18, P.steel2, x, y, r.zB + 0.1);   // wall brackets
  });

  // ---- the inner door on the left wall (back to the main room): a thick steel leaf, movable (it bangs open) ----
  const a0 = -0.2, a1 = 0.75, dh = 1.95, am = (a0 + a1) / 2;
  k.door({ id: 'innerDoor', wall: 'left', a0, a1, h: dh, frame: P.steel2, dark: '#3a2a1e' });
  k.furniture('innerDoorLeaf', { pad: 0, block: false, occlude: false, movable: true }, () => {
    box(0.12, dh - 0.02, a1 - a0 - 0.02, P.steel, r.xL + 0.07, dh / 2, am);
    box(0.06, 0.05, 0.14, '#2a2d31', r.xL + 0.16, 1.15, a1 - 0.2); box(0.06, 0.32, 0.06, '#2a2d31', r.xL + 0.16, 1.0, a1 - 0.14); });

  // ---- one caged work lamp on the right wall (cool white), a floor drain, a pipe ----
  box(0.1, 0.12, 0.12, '#3a3e44', r.xR - 0.06, 2.6, -0.4); ball(0.07, new THREE.MeshBasicMaterial({ color: '#f2f0e4' }), r.xR - 0.16, 2.55, -0.4, false);
  for (let i = 0; i < 4; i++) box(0.01, 0.16, 0.01, '#2a2d31', r.xR - 0.16 + Math.cos(i * 1.57) * 0.08, 2.55, -0.4 + Math.sin(i * 1.57) * 0.08, false);
  { const lamp = new THREE.PointLight(v === 'A' ? '#e8f0ff' : '#ffdca8', 12, 9, 1.0); lamp.position.set(r.xR - 0.35, 2.5, -0.4); lamp.castShadow = true; k.S.add(lamp); }
  plane(0.4, 0.4, new THREE.MeshBasicMaterial({ map: tex(64, 64, (g, w, h) => { g.fillStyle = '#2a2d31'; g.fillRect(0, 0, w, h); g.fillStyle = '#121316'; for (let x = 6; x < w; x += 10) g.fillRect(x, 6, 4, h - 12); }) }), 0.6, 0.006, 0.6, 0, -Math.PI / 2);
  cyl(0.05, 0.05, r.h, P.steel2, r.xR - 0.12, r.h / 2, r.zB + 0.12);

  // ---- marks ----
  k.mark('ladderFoot', hx + 0.05, r.zB + 0.75); k.mark('innerDoor', r.xL + 0.7, am); k.mark('centre', 0.1, 0.6); k.mark('left', -0.8, 1.0); k.mark('right', 0.9, 0.8);
  k.mark('front', 0, 1.8);

  lights(k.S, { sunPos: [1.5, 3, 0], sunAt: [-0.5, 0, -0.5], sun: '#dfe6f0', sunI: open ? 0.2 : 0.35, hemi: v === 'B' ? 0.18 : 0.3, sky: '#7a808a', ground: '#2a2a30', fill: '#5a5a7a', fillI: 0.18 });
}

export function post(o2, W, H) {
  o2.globalCompositeOperation = 'multiply';
  const g = o2.createRadialGradient(W * 0.5, H * 0.35, W * 0.2, W * 0.5, H * 0.45, W * 0.75); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(100,100,115,1)');
  o2.fillStyle = g; o2.fillRect(0, 0, W, H); o2.globalCompositeOperation = 'source-over';
}
