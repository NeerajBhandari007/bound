// what-if-smarter c05 (owner 2026-12-10: "Build car inside"): Dad's car stopped at a red light on a street of houses.
// One build, several cameras (variant rooms re-export build with their own camera / light colour):
//   car             - from in front of the car, through the open windscreen: Dad driving (UK: right-hand seat = screen
//                     left), Mike in the passenger seat; a lorry behind, seen through the back window (the horn)
//   car_light       - from inside behind the front seats, out through the windscreen at the traffic light (red)
//   car_light_green - the same, the light green
// The bonnet, dashboard, wheel and windscreen pillars are one occluder drawn over the two people (their legs vanish
// under the dash); seats, roof and the back of the car stay in the plate behind them.
import { lights } from '../kit.js';
export const camera = { pos: [0, 1.7, 3.7], at: [0, 1.0, -0.3], fov: 30 };
export const time = 'day';
export function post(S) {}
export function makeBuild(opt = {}) {
  const lit = opt.light || 'red';
  return function build(k) {
    const { THREE, box, cyl, tex, plane } = k;
    const houses = (seed) => tex(2048, 512, (g, w, h) => {
      g.fillStyle = '#9cc8ea'; g.fillRect(0, 0, w, h);
      const cols = ['#b5643f', '#c98a4a', '#a9553a', '#d0a060', '#b87048'];
      for (let i = 0; i < 9; i++) { const x = i * w / 9, c = cols[(i + seed) % cols.length];
        g.fillStyle = c; g.fillRect(x + 4, h * 0.34, w / 9 - 8, h * 0.66);
        g.fillStyle = '#4c4550'; g.beginPath(); g.moveTo(x, h * 0.36); g.lineTo(x + w / 18, h * 0.18); g.lineTo(x + w / 9, h * 0.36); g.fill();
        g.fillStyle = '#dce9f2'; for (const [fx, fy] of [[0.2, 0.46], [0.6, 0.46], [0.2, 0.68], [0.6, 0.68]]) g.fillRect(x + fx * w / 9, h * fy, w / 9 * 0.22, h * 0.1);
        g.fillStyle = '#2b3d6a'; g.fillRect(x + 0.42 * w / 9, h * 0.8, w / 9 * 0.14, h * 0.2); }
      g.fillStyle = '#5f8f55'; for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(i * w / 13, h * 0.97, 34, 0, 7); g.fill(); } });
    k.room({ xL: -14, xR: 14, zB: -16, zF: 16, h: 14, wall: '#ffffff', wallMap: houses(0), side: '#ffffff', sideMap: houses(2), ceiling: '#9cc8ea',
      floor: '#55565c', floorMap: tex(512, 512, (g, w, h) => { g.fillStyle = '#55565c'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8e2c8';
        for (let i = 0; i < 4; i++) g.fillRect(w * 0.49, i * h / 4 + 10, w * 0.02, h / 8); }, [4, 4]) });
    // the street ahead (the light view looks this way): a row of houses
    plane(28, 14, k.M('#ffffff', { map: houses(3) }), 0, 7, 15.9, Math.PI);
    // pavements both sides
    box(3, 0.12, 32, '#a8a29a', -5.5, 0.06, 0, false); box(3, 0.12, 32, '#a8a29a', 5.5, 0.06, 0, false);

    const BODY = '#c0392b', DARK = '#26262c', TRIM = '#3a3a42', SEAT = '#3b4a63';
    // the seats (Dad right-hand drive = x -0.42; Mike x +0.42): cushion on a base + a backrest with a headrest
    for (const [id, x] of [['driver_seat', -0.42], ['passenger_seat', 0.42]]) {
      k.furniture(id, { occlude: false }, () => { box(0.52, 0.5, 0.5, SEAT, x, 0.25, 0.0); box(0.54, 0.12, 0.54, SEAT, x, 0.56, 0.0); });
      k.furniture(id.replace('_seat', 'Back'), { occlude: false }, () => { box(0.52, 0.8, 0.14, SEAT, x, 1.0, -0.32); box(0.3, 0.18, 0.12, SEAT, x, 1.5, -0.33); box(0.06, 0.1, 0.04, TRIM, x, 1.37, -0.33, false); });
    }
    // the back of the car: rear bench, sides, roof on its pillars, the back window open (the lorry shows through)
    k.furniture('carRear', { occlude: false }, () => {
      box(1.6, 0.7, 0.5, SEAT, 0, 0.35, -1.3);                         // rear bench
      box(1.6, 0.55, 0.14, SEAT, 0, 0.98, -1.5);                       // rear backrest
      box(1.84, 0.5, 2.0, BODY, 0, 0.5, -1.65);                         // rear body below the windows
      for (const s of [-1, 1]) { box(0.06, 0.5, 2.4, BODY, s * 0.9, 0.95, -0.8); box(0.06, 0.5, 0.06, TRIM, s * 0.9, 1.45, -2.6); box(0.06, 0.5, 0.06, TRIM, s * 0.9, 1.45, -0.3); }
      box(1.84, 0.06, 2.1, BODY, 0, 1.72, -1.05);                       // roof
      box(1.84, 0.08, 0.06, TRIM, 0, 1.66, -2.08, false);                // top of the back window frame, under the roof's back edge
      for (const s of [-1, 1]) cyl(0.32, 0.32, 0.22, DARK, s * 0.86, 0.32, -1.9).rotation.z = Math.PI / 2;
    });
    // the front: bonnet, wings, dashboard, wheel, mirror, A-pillars (drawn over the people)
    k.furniture('carFront', {}, () => {
      box(1.84, 0.4, 1.7, BODY, 0, 0.62, 1.55);                         // bonnet block
      box(1.84, 0.1, 1.72, BODY, 0, 0.86, 1.55);                        // bonnet top
      box(1.84, 0.34, 0.1, TRIM, 0, 0.52, 2.42, false);                 // grille
      for (const s of [-1, 1]) { box(0.34, 0.14, 0.06, '#fff4c8', s * 0.62, 0.68, 2.43, false); cyl(0.32, 0.32, 0.22, DARK, s * 0.86, 0.32, 1.7).rotation.z = Math.PI / 2; }
      box(1.84, 0.22, 0.14, '#9a9aa2', 0, 0.28, 2.45);                  // bumper
      box(1.8, 0.14, 0.45, DARK, 0, 0.88, 0.72);                        // dashboard (low: the people show from the chest up)
      for (const s of [-1, 1]) box(0.06, 0.62, 1.0, BODY, s * 0.9, 0.62, 0.35);   // front doors (lower half)
      // A-pillars, leaning back from the bonnet to the roof
      for (const s of [-1, 1]) { const p = box(0.07, 0.95, 0.07, TRIM, s * 0.88, 1.33, 0.62); p.rotation.x = -0.62; }
      box(1.84, 0.07, 0.12, TRIM, 0, 1.72, 0.25);                       // top of the windscreen frame
      // the steering wheel in front of Dad, the column into the dash
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.03, 10, 28), k.M(DARK)); wheel.position.set(-0.42, 0.98, 0.5); wheel.rotation.x = -0.9; k.add(wheel, false);
      const col = cyl(0.03, 0.03, 0.3, DARK, -0.42, 0.95, 0.62, false); col.rotation.x = Math.PI / 2 - 0.9;
      box(0.18, 0.1, 0.03, TRIM, 0, 1.64, 0.26, false);                  // rear-view mirror, hung from the windscreen frame
    });
    // the lorry behind (its driver leans on the horn)
    k.furniture('lorry', { occlude: false }, () => {
      box(2.3, 2.6, 2.2, '#2a5f9e', 0.3, 1.6, -6.4); box(2.2, 1.0, 0.06, '#cfe2f0', 0.3, 2.2, -5.28, false);
      for (const s of [-1, 1]) { box(0.3, 0.18, 0.06, '#fff4c8', 0.3 + s * 0.8, 0.95, -5.28, false); cyl(0.5, 0.5, 0.3, DARK, 0.3 + s * 1.05, 0.5, -6.0).rotation.z = Math.PI / 2; }
      box(1.6, 0.5, 0.06, '#9aa1a8', 0.3, 1.2, -5.28, false);
    });
    // the traffic light ahead on the left pavement, facing the car
    k.furniture('trafficLight', { occlude: false }, () => {
      cyl(0.07, 0.07, 3.0, '#2a2a30', -2.4, 1.5, 7.5);
      box(0.4, 1.1, 0.3, '#1f1f24', -2.4, 3.2, 7.5);
      const on = (c) => new THREE.MeshBasicMaterial({ color: c }), off = (c) => k.M(c);
      const lens = [['#e83a3a', 0.34, lit === 'red'], ['#e8a33a', 0, false], ['#3ad86a', -0.34, lit === 'green']];
      for (const [c, dy, is] of lens) { const m = new THREE.Mesh(new THREE.CircleGeometry(0.12, 24), is ? on(c) : off('#3a3434')); m.position.set(-2.4, 3.2 + dy, 7.34); m.rotation.y = Math.PI; k.add(m, false); }
      if (lit) { const glow = new THREE.Mesh(new THREE.CircleGeometry(0.3, 24), new THREE.MeshBasicMaterial({ color: lit === 'red' ? '#ff6a5a' : '#6affa0', transparent: true, opacity: 0.35 }));
        glow.position.set(-2.4, 3.2 + (lit === 'red' ? 0.34 : -0.34), 7.33); glow.rotation.y = Math.PI; k.add(glow, false); }
    });
    k.mark('driver', -0.42, 0.0); k.mark('passenger', 0.42, 0.0); k.mark('centre', 0, -0.6); k.mark('front', 0, 3.0);
    lights(k.S, { hemi: 1.1, sun: '#fff1d8', sunI: 0.9, sunPos: [4, 8, 6], sunAt: [0, 0, 0], fillI: 0.35 });
  };
}
export const build = makeBuild({ light: 'red' });
