// what-if-smarter (owner 2026-12-10: "yes build studio"): the TV news studio the anchor talks from, seen THROUGH a TV:
// a thin dark TV bezel round the frame edge (planes just in front of the camera, cut out as an occluder so it is drawn
// over the anchor). Inside: deep-blue backdrop with a soft world map and light bands, a news desk (blue front, red
// stripe) the anchor stands behind, a side monitor with a rising line graph (the IQ story). No readable text anywhere.
// Use it with a manual camera at zoom 1 (plan: false) so the bezel stays on the frame edge.
import { lights } from '../kit.js';
export const camera = { pos: [0, 1.45, 2.2], at: [0, 1.15, -1.0], fov: 38 };
export const time = 'day';
export function post(S) {}
export function build(k) {
  const { THREE, M, box, tex, plane } = k;
  k.room({ xL: -4.0, xR: 4.0, zB: -2.6, zF: 5.0, h: 3.4, wall: '#ffffff', side: '#1c2c5c', floor: '#2a3250', ceiling: '#1a2142',
    wallMap: tex(2048, 1024, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#13235a'); gr.addColorStop(0.55, '#24479a'); gr.addColorStop(1, '#162a66');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      // soft world map (no outlines, no names)
      const land = (pts) => { g.beginPath(); const n = pts.length, m = (i) => pts[(i + n) % n]; g.moveTo((m(0)[0] + m(1)[0]) / 2 * w, (m(0)[1] + m(1)[1]) / 2 * h);
        for (let i = 1; i <= n; i++) g.quadraticCurveTo(m(i)[0] * w, m(i)[1] * h, (m(i)[0] + m(i + 1)[0]) / 2 * w, (m(i)[1] + m(i + 1)[1]) / 2 * h); g.closePath(); g.fill(); };
      g.fillStyle = 'rgba(120,175,255,0.30)';
      land([[.16,.20],[.27,.16],[.34,.24],[.31,.38],[.26,.44],[.22,.52],[.18,.44],[.14,.30]]);
      land([[.26,.56],[.31,.57],[.33,.66],[.30,.80],[.27,.84],[.25,.70]]);
      land([[.47,.18],[.56,.14],[.70,.16],[.82,.22],[.84,.32],[.73,.40],[.62,.37],[.53,.31],[.47,.27]]);
      land([[.48,.39],[.56,.39],[.60,.50],[.57,.64],[.53,.70],[.50,.57],[.46,.48]]);
      land([[.76,.63],[.85,.61],[.87,.70],[.80,.74]]);
      // light bands across the backdrop
      g.fillStyle = 'rgba(160,205,255,0.16)'; g.fillRect(0, h * 0.80, w, h * 0.03); g.fillRect(0, h * 0.86, w, h * 0.012);
      g.fillStyle = 'rgba(255,255,255,0.10)'; for (let i = 0; i < 9; i++) g.fillRect(i * w / 9 + w / 18, 0, 3, h * 0.78);
    }),
    floorMap: tex(256, 256, (g, w, h) => { g.fillStyle = '#2a3250'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(140,170,230,0.25)'; g.lineWidth = 2;
      for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); } }, [8, 8]) });

  // the news desk (the anchor stands behind it): blue front, red stripe, pale top
  k.furniture('desk', { pad: 0.05 }, () => {
    box(2.4, 0.72, 0.6, '#1f3f8a', 0, 0.36, -0.2);
    box(2.46, 0.05, 0.68, '#e8ecf4', 0, 0.745, -0.2);
    box(2.42, 0.07, 0.02, '#d23a3a', 0, 0.5, 0.11, false);
    box(2.42, 0.02, 0.02, '#e8ecf4', 0, 0.42, 0.11, false);
  });
  // a side monitor on a stand, back right: a rising line graph
  const graph = tex(512, 288, (g, w, h) => { g.fillStyle = '#0e1b3f'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(160,200,255,0.25)'; g.lineWidth = 2;
    for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(30, i * h / 4); g.lineTo(w - 30, i * h / 4); g.stroke(); }
    g.strokeStyle = '#6fe08a'; g.lineWidth = 12; g.lineJoin = 'round'; g.beginPath(); [[40,240],[120,226],[200,214],[280,190],[360,140],[430,80],[480,36]].forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke();
    g.fillStyle = '#6fe08a'; g.beginPath(); g.moveTo(492, 22); g.lineTo(452, 34); g.lineTo(482, 62); g.closePath(); g.fill(); });
  k.furniture('monitor', { pad: 0.05 }, () => {
    box(0.08, 1.2, 0.08, '#3a4258', 1.45, 0.6, -1.9);
    box(0.5, 0.04, 0.4, '#3a4258', 1.45, 0.02, -1.9);
    box(1.3, 0.76, 0.06, '#15181f', 1.45, 1.58, -1.9);
    plane(1.2, 0.67, new THREE.MeshBasicMaterial({ map: graph }), 1.45, 1.58, -1.865);
  });

  // the TV bezel: just in front of the camera, on the edge of the visible frame (the plate has 25% overscan)
  k.furniture('bezel', { occlude: true, block: false }, () => {
    const d = 0.5, z = 0, cy = 0, hh = d * Math.tan(camera.fov / 2 * Math.PI / 180) / 1.25, hw = hh * 16 / 9;
    const t = hh * 0.15, col = new THREE.MeshBasicMaterial({ color: '#16171b' }), hi = new THREE.MeshBasicMaterial({ color: '#2c2e35' }), parts = [];
    parts.push(plane(2 * hw + 0.02, t + 0.01, col, 0, cy + hh - t / 2 + 0.005, z), plane(2 * hw + 0.02, t + 0.01, col, 0, cy - hh + t / 2 - 0.005, z),
      plane(t + 0.01, 2 * hh + 0.02, col, -hw + t / 2 - 0.005, cy, z), plane(t + 0.01, 2 * hh + 0.02, col, hw - t / 2 + 0.005, cy, z));
    const e = t * 0.12, z2 = -0.0005;
    parts.push(plane(2 * (hw - t) + 2 * e, e, hi, 0, cy + hh - t - e / 2, z2), plane(2 * (hw - t) + 2 * e, e, hi, 0, cy - hh + t + e / 2, z2),
      plane(e, 2 * (hh - t), hi, -hw + t + e / 2, cy, z2), plane(e, 2 * (hh - t), hi, hw - t - e / 2, cy, z2));
    const owner = parts[0].parent, g2 = new THREE.Group(); parts.forEach(m => g2.add(m)); owner.add(g2);
    const P = new THREE.Vector3(...camera.pos), A = new THREE.Vector3(...camera.at), f = A.clone().sub(P).normalize();
    g2.position.copy(P.clone().add(f.multiplyScalar(d))); g2.lookAt(P);
  });

  k.mark('anchor', -0.3, -0.85); k.mark('anchorLeft', -0.9, -0.85); k.mark('anchorRight', 0.4, -0.85);
  lights(k.S, { hemi: 1.05, sky: '#e8eeff', ground: '#3a3f60', sun: '#fff6e8', sunI: 1.0, sunPos: [2, 5, 6], sunAt: [0, 0.8, -1], fillI: 0.4 });
}
