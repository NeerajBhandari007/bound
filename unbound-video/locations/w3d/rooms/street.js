// The street home from school (what-if-bunker c01, owner 2026-12-09: the old 2D shop-street preset "looks ugly", so a 3D
// set in the garden's look). Script: "walking home from school with your dog ... You step off the kerb without looking,
// and a truck horn blasts"; "every light in the city goes out. Street lamps, traffic lights"; "Down the road, a
// transformer explodes in a shower of sparks"; "People stand frozen in the street"; "Dad comes sprinting round the corner".
// Layout: the near pavement + kerb across the front (Mike walks along it), the road, the far pavement and a row of
// semis with front gardens; the street runs away to the right ("down the road"): the pole with the transformer there,
// street lamps, a traffic light at the corner on the left (Dad comes round it), parked cars, the box truck on the road.
// o.lightsOff: traffic light + lamps dark (the blackout). The truck is movable (it pulls up / drives past as a sprite).
import { lights } from '../kit.js';
import { terrace, car as mikoCar } from '../miko.js';

export const camera = { pos: [-1.2, 1.6, 9.6], at: [2.6, 1.5, -6.0], fov: 54 };
export const time = 'day';

export function build(k, o = {}) {
  const { THREE, box, cyl, ball, plane, tex } = k;
  const off = !!o.lightsOff, night = !!o.night;   // o.night (smarter c08): dark sky + stars, warm windows, lamps on
  const sky = night ? tex(512, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0b1430'); gr.addColorStop(0.75, '#1d2a52'); gr.addColorStop(1, '#2a3560');
    g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,240,0.85)'; let q = 7; for (let i = 0; i < 70; i++) { q = (q * 16807) % 2147483647; const x = q % w; q = (q * 16807) % 2147483647; g.fillRect(x, (q % (h * 0.6)), 1.5, 1.5); }
    g.fillStyle = '#1a2a22'; for (let x = 0; x < w; x += 20) { g.beginPath(); g.arc(x, h * 0.88 - (x * 7 % 11), 16, 0, 7); g.fill(); } g.fillRect(0, h * 0.88, w, h); }) : tex(512, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#9cc0e4'); gr.addColorStop(0.7, '#e6eef2'); gr.addColorStop(1, '#f2f1ea');
    g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.75)';
    [[70, 46, 34], [104, 40, 26], [140, 50, 30], [300, 36, 40], [350, 30, 28], [392, 42, 32]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); });
    g.fillStyle = '#6f8f72'; for (let x = 0; x < w; x += 20) { g.beginPath(); g.arc(x, h * 0.88 - (x * 7 % 11), 16, 0, 7); g.fill(); } g.fillRect(0, h * 0.88, w, h); });
    const slabs = tex(128, 128, (g, w, h) => { g.fillStyle = '#b3afa6'; g.fillRect(0, 0, w, h); g.fillStyle = '#96928a'; for (let i = 0; i <= 2; i++) { g.fillRect(i * 64, 0, 2, h); g.fillRect(0, i * 64, w, 2); } }, [94, 22]);
  // the pavements are the floor itself (y 0), so lamps, walls and trees stand on it
  k.room({ xL: -60, xR: 72, zB: -22, zF: 12, h: 14, wall: '#ffffff', wallMap: sky, side: '#ffffff', sideMap: sky, floor: '#ffffff', floorMap: slabs, ceiling: '#9cc0e4' });
  const r = k.R.room;
  plane(r.xR - r.xL, r.h, new THREE.MeshBasicMaterial({ map: sky }), (r.xL + r.xR) / 2, r.h / 2, r.zB + 0.02);
  // ---- ground: near pavement, kerb, road with markings, far pavement ----
  const asphalt = tex(256, 256, (g, w, h) => { g.fillStyle = '#55545a'; g.fillRect(0, 0, w, h); let s = 5; for (let i = 0; i < 1600; i++) { s = (s * 16807) % 2147483647; g.fillStyle = s % 2 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.06)'; g.fillRect(s % w, (s >> 8) % h, 2, 2); } }, [10, 2]);
  const PZ0 = 1.2, PZ1 = r.zF, RZ0 = -5.0, FZ0 = -7.6;                       // near pavement z PZ0..zF, road RZ0..PZ0, far pavement FZ0..RZ0
  plane(r.xR - r.xL, PZ0 - RZ0, k.M('#ffffff', { map: asphalt }), (r.xL + r.xR) / 2, 0.005, (PZ0 + RZ0) / 2, 0, -Math.PI / 2);
  plane(r.xR - r.xL, 1.4, k.M('#5f9a48'), (r.xL + r.xR) / 2, 0.006, FZ0 - 0.9, 0, -Math.PI / 2);   // grass verge before the front walls
  box(r.xR - r.xL, 0.12, 0.2, '#d4d0c6', (r.xL + r.xR) / 2, 0.06, PZ0 - 0.1, false); box(r.xR - r.xL, 0.12, 0.2, '#d4d0c6', (r.xL + r.xR) / 2, 0.06, RZ0 + 0.1, false);   // kerbs
  for (let x = r.xL; x < r.xR; x += 3.2) plane(1.6, 0.14, new THREE.MeshBasicMaterial({ color: '#efe6c8' }), x, 0.01, (PZ0 + RZ0) / 2, 0, -Math.PI / 2);         // centre line
  plane(r.xR - r.xL, 0.1, new THREE.MeshBasicMaterial({ color: '#e2c24a' }), (r.xL + r.xR) / 2, 0.01, PZ0 - 0.35, 0, -Math.PI / 2);                               // yellow line by the near kerb
  // ---- the far side: a terrace of brick houses (shared Miko piece), running on down the road into the haze ----
  const lit = off || o.windowsOff ? '#3a404c' : night ? '#ffd27a' : '#cfd4e2', HZ = -11.5;   // o.windowsOff: house windows dark, lamps on
  const row = terrace(k, { x0: -10, n: 18, z: HZ, face: 1, lit, furn: i => i < 7 ? 'house' + i : null });
  row.forEach(({ x, c }, i) => {
    box(0.16, 0.7, 0.16, '#8a8478', x - 2.2, 0.35, FZ0 - 1.7, false);
    const wall = () => box(4.0, 0.55, 0.22, k.M(c), x - 0.1, 0.275, FZ0 - 1.7), bush = () => ball(0.55, ['#3c7a3a', '#4a8a40', '#3a7034'][i % 3], x - 1.2, 0.54, FZ0 - 2.6, false);
    k.furniture('frontWall' + i, { occlude: false }, wall); k.furniture('shrub' + i, { occlude: false }, bush);
  });
  // the street runs on up the road to the left too (the far-side row continues; house0..6 keep their place)
  terrace(k, { x0: -56, n: 10, z: HZ, face: 1, lit, seed: 1, id: 'houseL' });
  // our side of the road, past where people stand both ways (out of the straight view; seen when the camera looks down the street)
  terrace(k, { x0: 20, n: 12, z: PZ0 + 2.6, face: -1, lit, seed: 2, rail: true, id: 'nearHouse' });
  terrace(k, { x0: -60, n: 9, z: PZ0 + 2.6, face: -1, lit, seed: 3, rail: true, id: 'nearHouseL' });
  for (const x of [24, 34, 44, 54, 64]) k.furniture('lampFar' + x, { pad: 0.05, occlude: false }, () => { cyl(0.06, 0.08, 5.0, '#3a3d44', x, 2.5, PZ0 + 0.35); box(0.1, 0.08, 1.0, '#3a3d44', x, 4.96, PZ0 - 0.1); box(0.36, 0.14, 0.26, '#2d3036', x, 4.93, PZ0 - 0.6); });
  for (const x of [30, 47, 61]) k.furniture('treeFar' + x, { pad: 0.1, occlude: false }, () => { cyl(0.14, 0.2, 3.0, '#4a3526', x, 1.5, FZ0 - 2.4); ball(1.4, '#3f6a3c', x, 4.0, FZ0 - 2.4); });
  // ---- down the road (right): the wooden pole with the transformer can ----
  const TX = 11.5, TZ = FZ0 + 0.6;
  k.furniture('transformer', { pad: 0.05 }, () => {
    cyl(0.13, 0.17, 9.0, '#6b4a2b', TX, 4.5, TZ); box(2.4, 0.14, 0.14, '#5a3c22', TX, 8.4, TZ);
    [-1.0, -0.4, 0.4, 1.0].forEach(dx => cyl(0.05, 0.05, 0.22, '#cfd6dc', TX + dx, 8.58, TZ, false));
    cyl(0.42, 0.42, 1.2, o.blown ? '#3a3a3e' : '#8e969c', TX + 0.55, 6.9, TZ + 0.1); cyl(0.36, 0.42, 0.18, '#7a8288', TX + 0.55, 7.58, TZ + 0.1);
  });
  // wires along the street, pole to pole
  [[8.6], [8.4]].forEach(([y]) => { const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, r.xR - r.xL, 4), new THREE.MeshBasicMaterial({ color: '#2a2630' })); wire.rotation.z = Math.PI / 2; wire.position.set((r.xL + r.xR) / 2, y, TZ); k.S.add(wire); });
  cyl(0.13, 0.17, 9.0, '#6b4a2b', -6.5, 4.5, TZ);
  // ---- street lamps (near side) + the traffic light at the corner on the left ----
  const lamp = (x, z, side) => k.furniture('lamp' + x, { pad: 0.05 }, () => { cyl(0.06, 0.08, 5.0, '#3a3d44', x, 2.5, z); box(0.1, 0.08, 1.0, '#3a3d44', x, 4.96, z + side * 0.45);
    box(0.36, 0.14, 0.26, '#2d3036', x, 4.93, z + side * 0.95); plane(0.28, 0.2, new THREE.MeshBasicMaterial({ color: off ? '#3a3f4a' : '#fff4d0' }), x, 4.855, z + side * 0.95, 0, Math.PI / 2); });
  lamp(4.2, PZ0 + 0.35, -1); lamp(13.5, PZ0 + 0.35, -1); lamp(-3.5, RZ0 - 0.4, 1);
  const LX = -4.6, LZ = PZ0 + 0.4;
  k.furniture('trafficLight', { pad: 0.05 }, () => { cyl(0.06, 0.06, 2.9, '#2d3036', LX, 1.45, LZ); box(0.34, 0.9, 0.26, '#26282e', LX, 3.34, LZ);
    [['#d6304a', 3.58], ['#e3b341', 3.3], ['#3fb56a', 3.02]].forEach(([c, y], i) => plane(0.2, 0.2, new THREE.MeshBasicMaterial({ color: off ? '#3a3d44' : (i === 0 ? c : U3(c)) }), LX, y, LZ + 0.135)); });
  function U3(c) { const n = parseInt(c.slice(1), 16), f = 0.35; return '#' + [16, 8, 0].map(s => Math.round(((n >> s) & 255) * f).toString(16).padStart(2, '0')).join(''); }
  // ---- parked cars on the far side, a tree on the near pavement ----
  const car = (x, z, c) => k.furniture('car' + x, { pad: 0.05, movable: !!(o.liftCar && x === -1.0) }, () => mikoCar(k, x, 0, z, c));   // o.liftCar: the blue car (car-1) is movable, to be lifted (what-if-weakest c02 Tom Boyle)   // the shared rounded Miko car (owner 2026-12-12)
  if (!night) { car(-1.0, RZ0 + 1.0, '#3f6fb5'); car(7.6, RZ0 + 1.0, '#e3b341'); }   // night (c08): the street is full of people, no cars in the way
  if (!night) car(16.5, RZ0 + 1.0, '#c8322e');
  k.furniture('tree', { pad: 0.1 }, () => { cyl(0.14, 0.2, 3.0, '#4a3526', 8.6, 1.5, PZ0 + 1.0); ball(1.3, '#3c6a3a', 8.6, 3.9, PZ0 + 1.0); ball(0.9, '#457a40', 8.0, 3.5, PZ0 + 1.3); });
  // ---- THE BOX TRUCK on the road (movable: it pulls up at the kerb, horn blasting) ----
  k.furniture('truck', { movable: true, pad: 0.05 }, () => { const x = -5.4, z = PZ0 - 1.5;   // coming up the road on the left, toward the kerb Mike steps off
    box(4.4, 2.5, 2.3, '#e9e4d8', x - 1.2, 1.25 + 0.55, z); box(4.4, 0.18, 2.32, '#b9b4a8', x - 1.2, 0.62, z, false);
    box(1.8, 1.9, 2.2, '#2f6fb5', x + 2.0, 0.95 + 0.55, z); box(0.1, 0.9, 1.9, '#cfe0ea', x + 2.86, 1.95, z, false);
    box(0.06, 0.24, 0.4, o.lightsOff ? '#8a8878' : '#fff3b0', x + 2.92, 1.0, z + 0.75, false); box(0.06, 0.24, 0.4, o.lightsOff ? '#8a8878' : '#fff3b0', x + 2.92, 1.0, z - 0.75, false);
    [-2.6, -1.6, 2.1].forEach(dx => [-1.05, 1.05].forEach(dz => { const w = cyl(0.48, 0.48, 0.3, '#1f1f24', x + dx, 0.48, z + dz, false); w.rotation.x = Math.PI / 2; })); });
  // o.busStop (what-if-smarter 2026-12-10): a bus shelter on the near pavement (glass back, roof, bench) + the stop sign.
  if (o.busStop) { const bx = 2.3, bz = PZ0 + 1.35;
    k.furniture('busStop', { pad: 0.05, seat: 0.46 }, () => {
      for (const dx of [-1.15, 1.15]) for (const dz of [-0.45, 0.45]) box(0.07, 2.4, 0.07, '#3a3d44', bx + dx, 1.2, bz + dz);
      box(2.5, 0.08, 1.1, '#3a3d44', bx, 2.42, bz); box(2.36, 0.04, 1.0, '#5aa0c8', bx, 2.47, bz, false);
      const glass = k.M('#cfe6ef', { transparent: true, opacity: 0.35 }); plane(2.3, 1.9, glass, bx, 1.2, bz - 0.45); box(2.3, 0.06, 0.06, '#3a3d44', bx, 2.15, bz - 0.45, false);
      box(1.6, 0.06, 0.34, '#c9563c', bx, 0.46, bz - 0.25); for (const dx of [-0.7, 0.7]) box(0.05, 0.44, 0.05, '#3a3d44', bx + dx, 0.22, bz - 0.25, false);
      box(0.7, 1.0, 0.04, '#2f6fb5', bx + 0.75, 1.45, bz - 0.43, false); box(0.6, 0.12, 0.02, '#f3efe6', bx + 0.75, 1.75, bz - 0.41, false);   // timetable panel
    });
    k.furniture('busSign', { pad: 0.04 }, () => { cyl(0.04, 0.04, 2.7, '#3a3d44', bx - 1.7, 1.35, bz - 0.4); cyl(0.3, 0.3, 0.05, '#d6304a', bx - 1.7, 2.6, bz - 0.4, true, 24).rotation.x = Math.PI / 2;
      cyl(0.22, 0.22, 0.06, '#f3efe6', bx - 1.7, 2.6, bz - 0.4, false, 24).rotation.x = Math.PI / 2; box(0.3, 0.07, 0.07, '#2f6fb5', bx - 1.7, 2.6, bz - 0.36, false); });
    k.mark('busStop', bx, bz + 0.9); k.mark('busStopLeft', bx - 0.8, bz + 0.9); k.mark('busStopRight', bx + 0.9, bz + 0.9); }
  // ---- marks ----
  k.mark('kerb', 0.4, PZ0 + 0.5); k.mark('pavement', -1.0, PZ0 + 2.0); k.mark('corner', LX - 0.8, PZ0 + 1.2); k.mark('road', 0.4, PZ0 - 1.0);
  if (night) { k.furniture('kerbSeat', { pad: 0, block: false, occlude: false, seat: 0.16 }, () => box(4.0, 0.16, 0.26, '#e4e0d6', 1.6, 0.08, RZ0 + 0.1, false)); k.mark('kerb_far', 1.6, RZ0 + 0.25); k.mark('outL', 0.9, RZ0 - 0.35); k.mark('outR', 2.2, RZ0 - 0.35); }   // Dad sits on the far kerb (c08)
  k.mark('gateL', 0.9, FZ0 - 0.5); k.mark('gateR', 2.0, FZ0 - 0.5);   // at the front gate of house 3 (smarter c08)
  k.mark('farPavement', 3.0, RZ0 - 1.2); k.mark('downRoad', 9.0, RZ0 - 1.2); k.mark('centre', 1.0, PZ0 + 1.5); k.mark('front', 0.0, PZ0 + 3.2);
  if (night) { lights(k.S, { sunPos: [4, 9, 6], sunAt: [0, 0, -3], sun: '#ffd9a0', sunI: 0.55, hemi: 0.42, sky: '#41508a', ground: '#2a2630', fill: '#7a86c0', fillI: 0.22 });
    [[4.2, PZ0 - 0.6], [-3.5, RZ0 + 0.55], [13.5, PZ0 - 0.6]].forEach(([x, z]) => { const L = new THREE.PointLight('#ffd890', 2.2, 11, 1.6); L.position.set(x, 4.6, z); k.S.add(L); }); }
  else lights(k.S, { sunPos: [8, 9, 6], sunAt: [0, 0, -3], sun: '#ffefd2', sunI: 1.45, hemi: 0.95, sky: '#dfe8f5', ground: '#6a6458', fillI: 0.3 });
}

export function post(o2, W, H) {
  o2.globalCompositeOperation = 'multiply';
  const g = o2.createRadialGradient(W * 0.5, H * 0.55, W * 0.3, W * 0.5, H * 0.5, W * 0.85); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(190,190,200,1)');
  o2.fillStyle = g; o2.fillRect(0, 0, W, H); o2.globalCompositeOperation = 'source-over';
}
