// what-if-trained-secret-10-years (2026-12-15) c02, c03, c06: the basement of Grandpa's old house. Stone walls, a low
// ceiling with beams and pipes, old wooden crates and company cargo boxes under dust sheets, shelves, one bulb. Behind the
// crates, in the back wall: the thick steel door with the worn ARDENT logo. o.clear = the crates pushed aside (later years).
import { lights } from '../kit.js';
import { loadProp } from 'http://local/kit3d/props.js';
export const camera = { pos: [2.3, 1.6, 3.5], at: [-0.5, 1.05, -3.0], fov: 56 };
export const time = 'any';
export const houseAuto = false;
export const enclosed = true;      // windowless: no automatic pictures, but the walls stay (miko.js restyle)
let CR = null, CG = null;
export async function load() { const L = (n, h) => loadProp(`http://local/assets/library/props3d/${n}.glb`, { h }); CR = CR || await L('crate', 0.62); CG = CG || await L('cargo_crate', 1.1); }
const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export function build(k, o = {}) {
  const { THREE, M, box, cyl, ball, plane, tex } = k, glow = c => new THREE.MeshBasicMaterial({ color: c }), xL = -4, xR = 4, zB = -3.8, zF = 4.4, h = 2.75;
  const stone = tex(512, 384, (g, w, hh) => { const r = rnd(13); g.fillStyle = '#3f3742'; g.fillRect(0, 0, w, hh); for (let y = 0; y < 8; y++) for (let x = -1; x < 6; x++) { const v = Math.round(r() * 34); g.fillStyle = `rgb(${104 + v},${88 + v},${92 + v})`; g.beginPath(); g.roundRect(x * 92 + (y % 2) * 46 + 3, y * 48 + 3, 86, 42, 7); g.fill(); } }, [3, 1.4]);
  const floor = tex(512, 512, (g, w) => { const r = rnd(3); g.fillStyle = '#857a80'; g.fillRect(0, 0, w, w); for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '40,30,40' : '220,210,210'},${0.03 + r() * 0.04})`; g.beginPath(); g.arc(r() * w, r() * w, 4 + r() * 30, 0, 7); g.fill(); } g.strokeStyle = 'rgba(40,30,40,0.4)'; g.lineWidth = 3; for (let i = 0; i <= 2; i++) { g.strokeRect(i * 256 - 256, 0, 256, 256); g.strokeRect(i * 256 - 256, 256, 256, 256); } }, [3, 3]);
  k.room({ xL, xR, zB, zF, h, wall: '#ffffff', wallMap: stone, side: '#ffffff', sideMap: stone, floor: '#ffffff', floorMap: floor, ceiling: '#6f625f' }); plane(8, h, M('#ffffff', { map: stone }), 0, h / 2, zF, Math.PI);
  for (let z = -3; z <= 4; z += 1.4) box(8, 0.2, 0.22, '#5f4638', 0, h - 0.1, z, false); for (const [x, c] of [[-3.5, '#a8644e'], [-3.25, '#8d95a8']]) { const p = cyl(0.06, 0.06, 8.2, c, x, h - 0.32, 0.3, true, 12); p.rotation.x = Math.PI / 2; }
  // ---- the steel door: opens like every door of ours ----
  const leaf = tex(512, 900, (g, w, hh) => { const r = rnd(17); g.fillStyle = '#8a94a8'; g.fillRect(0, 0, w, hh); g.strokeStyle = 'rgba(28,32,48,0.6)'; g.lineWidth = 9; g.strokeRect(24, 24, w - 48, hh - 48); for (let y = 60; y < hh; y += 130) for (const x of [52, w - 52]) { g.fillStyle = '#b9c2d4'; g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill(); }
    g.save(); g.globalAlpha = 0.55; g.fillStyle = '#e4e9f4'; g.textAlign = 'center'; g.font = '900 78px Arial'; g.fillText('ARDENT', w / 2, 300, 360); g.lineWidth = 12; g.strokeStyle = '#e4e9f4'; g.beginPath(); g.arc(w / 2, 165, 48, 0, 7); g.stroke(); g.restore(); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(138,148,168,${0.25 + r() * 0.6})`; g.fillRect(90 + r() * 330, 100 + r() * 215, 4 + r() * 34, 3 + r() * 9); } for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(150,88,60,0.22)'; g.beginPath(); g.arc(r() * w, hh - r() * 220, 5 + r() * 26, 0, 7); g.fill(); } });
  box(1.75, 2.5, 0.1, '#4d566a', 0, 1.25, zB + 0.03); k.door({ id: 'steelDoor', wall: 'back', a0: -0.62, a1: 0.62, h: 2.2, frame: '#5d667c', leaf: M('#ffffff', { map: leaf }) });
  k.furniture('wheel', { pad: 0, block: false, occlude: false }, () => { const w = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.022, 8, 24), M('#c3cad8')); w.position.set(0.3, 1.05, zB + 0.17); k.add(w, false); for (const r of [0, Math.PI / 2]) { const b = box(0.3, 0.022, 0.022, '#c3cad8', 0.3, 1.05, zB + 0.17, false); b.rotation.z = r; } });
  // ---- crates, cargo boxes, a dust sheet ----
  const put = (src, x, y, z, ry) => { const c = src.clone(); c.position.set(x, y, z); c.rotation.y = ry; k.add(c, false); }, S = o.clear ? 1.15 : 0;
  k.furniture('crates', { pad: 0.03, occlude: !o.clear }, () => { put(CR, -0.75 - S, 0, -2.35, 0.1); put(CR, -0.4 - S * 1.35, 0.62, -2.38, 0.25); });
  k.furniture('crateR', { pad: 0.03, occlude: !o.clear }, () => { put(CR, 0.35 + S * 1.3, 0, -2.4, -0.12); });      // every stack by itself: one box round all of them closed the whole back of the cellar, also the place in front of the door
  k.furniture('cargo', { pad: 0.03 }, () => { put(CG, -2.75, 0, -2.9, 0.12); put(CG, -2.8, 1.1, -2.95, -0.1); });
  k.furniture('cargoR', { pad: 0.03 }, () => { put(CG, 2.95, 0, -2.95, -0.1); put(CR, 2.9, 1.1, -2.9, 0.4); }); k.furniture('crateL', { pad: 0.03 }, () => { put(CR, -3.3, 0, -1.4, 1.5); });
  k.furniture('sheet', { pad: 0.03 }, () => { box(1.3, 0.95, 0.8, '#cfc6cf', 3.2, 0.48, -0.9); box(1.36, 0.12, 0.86, '#ded6de', 3.2, 0.98, -0.9, false); });
  // ---- shelves with paint tins and jars, a workbench, an old bike wheel, the stairs up ----
  k.furniture('shelf', { pad: 0.04 }, () => { for (const y of [0.4, 1.0, 1.6]) box(0.42, 0.05, 2.1, '#7b5b4a', xL + 0.24, y, 1.2); for (const z of [0.2, 2.2]) box(0.42, 2.0, 0.05, '#6a4c3e', xL + 0.24, 1.0, z); const r = rnd(8); for (const y of [0.42, 1.02, 1.62]) for (let i = 0; i < 7; i++) cyl(0.08, 0.08, 0.16 + r() * 0.1, ['#b8625a', '#8fa6c4', '#d9b86a', '#9fb49a', '#c9c2d4'][Math.floor(r() * 5)], xL + 0.24, y + 0.12, 0.4 + i * 0.27, true, 12); });
  k.furniture('bench_work', { pad: 0.04 }, () => { box(0.7, 0.08, 1.9, '#8a6250', xR - 0.38, 0.86, 1.6); for (const z of [0.75, 2.45]) box(0.6, 0.84, 0.08, '#6a4c3e', xR - 0.38, 0.42, z); box(0.3, 0.2, 0.46, '#b8443c', xR - 0.4, 1.0, 1.1); cyl(0.06, 0.06, 0.2, '#8fa6c4', xR - 0.4, 1.0, 2.0); box(0.03, 0.9, 1.6, '#a8927e', xR - 0.02, 1.7, 1.6, false); for (let i = 0; i < 5; i++) box(0.03, 0.3 + (i % 3) * 0.1, 0.05, '#c3cad8', xR - 0.05, 1.72, 1.0 + i * 0.3, false); });
  k.furniture('stairs', { pad: 0.04, occlude: false }, () => { for (let i = 0; i < 9; i++) box(1.1, 0.3 * (i + 1), 0.28, i % 2 ? '#7b5b4a' : '#84624f', -2.9 + 0, 0.15 * (i + 1), 2.0 + i * 0.27, false); });
  cyl(0.008, 0.008, 0.6, '#26222c', 0.4, h - 0.3, 0.3, false); ball(0.08, glow('#ffe2a0'), 0.4, h - 0.65, 0.3, false);
  k.mark('door', 0, -2.95); k.mark('crates', 0.1, -1.6); k.mark('centre', 0.2, 0.2); k.mark('front', 0.6, 1.8); k.mark('stairs', -1.8, 2.3); k.mark('left', -1.6, -0.4); k.mark('right', 1.9, 0.2); k.mark('dadDoor', 0.95, -2.9);
  const LT = lights(k.S, { sunPos: [0.8, 5, 2.2], sunAt: [-0.2, 0, -1.6], sun: '#ffdfae', sunI: 0.35, hemi: 0.75, sky: '#a89ab8', ground: '#5a4a4c', fill: '#8a80b8', fillI: 0.3 }); LT[1].castShadow = false; const sp = new THREE.SpotLight('#ffd7a0', 26, 12, 1.25, 0.8, 1.5); sp.position.set(0.4, h - 0.25, 0.5); sp.target.position.set(0.1, 0, -0.6); sp.castShadow = true; sp.shadow.mapSize.set(2048, 2048); k.S.add(sp, sp.target); const L = new THREE.PointLight('#ffcf94', 4, 8, 1.5); L.position.set(0.4, h - 0.7, 0.3); k.S.add(L);
}
