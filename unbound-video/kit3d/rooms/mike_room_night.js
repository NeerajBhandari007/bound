// mike room at night: the same room and furniture, moon and lamps instead of sun; the television is on (a black and white film: one sheep, one hill)
import { plan } from 'http://local/kit3d/roomplan.js'; import { spec } from 'http://local/kit3d/rooms/mike_room.js';
export default plan({ ...spec, time: 'night', extra: (k, o) => { if (spec.extra) spec.extra(k, o);
  k.furniture('tvFilm', { pad: 0, block: false, occlude: false }, () => { const t = k.tex(640, 360, (g, w, h) => {
      g.fillStyle = '#c9ced8'; g.fillRect(0, 0, w, h); g.fillStyle = '#8e95a3'; g.beginPath(); g.ellipse(w * 0.5, h * 1.25, w * 0.75, h * 0.72, 0, 0, 7); g.fill(); g.fillStyle = '#e9ecf2'; g.beginPath(); g.arc(w * 0.82, h * 0.2, 30, 0, 7); g.fill();
      const x = w * 0.46, y = h * 0.5; g.fillStyle = '#3a3e48'; for (const d of [-38, -18, 22, 42]) g.fillRect(x + d, y + 20, 9, 44); g.fillStyle = '#f7f8fb'; g.strokeStyle = '#3a3e48'; g.lineWidth = 6; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; g.moveTo(x + Math.cos(a) * 46 + 20, y + Math.sin(a) * 24); g.arc(x + Math.cos(a) * 46, y + Math.sin(a) * 24, 20, 0, 7); } g.stroke(); g.fill(); g.beginPath(); g.ellipse(x, y, 56, 34, 0, 0, 7); g.fill();
      g.fillStyle = '#3a3e48'; g.beginPath(); g.ellipse(x + 72, y - 8, 20, 26, 0.3, 0, 7); g.fill(); g.fillStyle = '#f7f8fb'; g.beginPath(); g.arc(x + 76, y - 14, 5, 0, 7); g.fill(); });
    const m = k.plane(1.02, 0.6, new k.THREE.MeshBasicMaterial({ map: t }), -2.80, 1.345, 0.73); m.rotation.y = Math.PI / 2; m.castShadow = false;
    const l = new k.THREE.PointLight('#b9c4e6', 2.2, 4.5, 1.4); l.position.set(-2.2, 1.35, 0.9); m.parent.add(l); l.castShadow = false; }); } });
