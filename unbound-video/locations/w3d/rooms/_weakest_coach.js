// the primary school's old coach (what-if-weakest c07/c08): cream and red, windows with kids' shapes, a ZOO TRIP sign in
// the front window. Built along +x (front at +x), wheels on y = 0, centred on (x, z). Returns the meshes.
export function coach(k, x, z, o = {}) {
  const { THREE, box, cyl, plane, tex } = k, L = 9.0, H = 2.9, W = 2.45, out = [];
  out.push(box(L, H - 0.5, W, '#efe4c8', x, 0.5 + (H - 0.5) / 2, z), box(L + 0.02, 0.5, W + 0.02, '#c0453f', x, 0.75, z, false), box(L, 0.12, W - 0.2, '#e0d4b4', x, H + 0.06, z, false));
  const kids = tex(512, 128, (g, w, h) => { g.fillStyle = '#5f7f95'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(0, 0, w, h * 0.25);
    const sk = ['#f0c8a0', '#c98d63', '#8a5a3c', '#f2c9a4']; for (let i = 0; i < 9; i++) { g.fillStyle = sk[i % 4]; g.beginPath(); g.arc(30 + i * 56, 92, 15, 0, 7); g.fill(); g.fillStyle = ['#c0453f', '#2f6fb5', '#e0b040', '#5a9a6a'][i % 4]; g.fillRect(14 + i * 56, 104, 32, 24); } });
  for (const s of [1, -1]) { const p = plane(L - 2.2, 1.0, new THREE.MeshBasicMaterial({ map: kids }), x - 0.6, 1.95, z + s * (W / 2 + 0.01), s > 0 ? 0 : Math.PI); out.push(p);
    for (let i = 0; i < 8; i++) out.push(box(0.06, 1.0, 0.04, '#d9cdb0', x - 0.6 - (L - 2.2) / 2 + i * (L - 2.2) / 7, 1.95, z + s * (W / 2 + 0.02), false)); }
  // the front windscreen: blue glass with a light streak, a split in the middle, the driver (on the viewer's left, UK) and
  // a ZOO TRIP card propped in the lower corner (the card's text fits its card)
  const sign = tex(512, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#7f9fb8'); gr.addColorStop(1, '#a9c0d2'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.22)'; g.beginPath(); g.moveTo(300, 0); g.lineTo(360, 0); g.lineTo(250, h); g.lineTo(190, h); g.fill();
    if (o.driver) { g.fillStyle = '#3c4a58'; g.beginPath(); g.arc(120, 120, 34, 0, 7); g.fill(); g.fillRect(70, 150, 100, 110); }   // the driver: off by default (c07 'Nobody\'s in the driver\'s seat')
    if (o.kidsFront !== false) { const sk = ['#f0c8a0', '#c98d63', '#8a5a3c', '#f2c9a4'], tops = ['#c0453f', '#2f6fb5', '#e0b040', '#5a9a6a'];   // the kids inside, seen through the windscreen (c07 'thirty little kids'); driver's seat left empty
      for (let i = 0; i < 7; i++) { const cx = 205 + i * 46, cy = 150 + (i % 2) * 8; g.fillStyle = tops[i % 4]; g.fillRect(cx - 17, cy + 14, 34, 60); g.fillStyle = sk[i % 4]; g.beginPath(); g.arc(cx, cy, 17, 0, 7); g.fill(); } }
    g.fillStyle = '#2a2c33'; g.fillRect(w / 2 - 4, 0, 8, h);
    g.fillStyle = '#f3efe4'; g.fillRect(300, 168, 190, 70); g.fillStyle = '#c0453f'; g.font = 'bold 40px sans-serif'; g.textAlign = 'center'; g.fillText('ZOO TRIP', 395, 218); });
  out.push(plane(W - 0.2, 1.25, new THREE.MeshBasicMaterial({ map: sign }), x + L / 2 + 0.01, 1.98, z, Math.PI / 2));
  for (const s2 of [1, -1]) { const wp = box(0.03, 0.03, 0.7, '#2a2c33', x + L / 2 + 0.03, 1.42, z + s2 * 0.45, false); wp.rotation.x = s2 * 0.5; out.push(wp); }   // wipers
  out.push(box(0.08, 0.22, 0.5, '#fff3c0', x + L / 2 + 0.02, 0.9, z + 0.8, false), box(0.08, 0.22, 0.5, '#fff3c0', x + L / 2 + 0.02, 0.9, z - 0.8, false), box(0.12, 0.3, W, '#3a3a40', x + L / 2, 0.45, z, false));
  for (const dx of [-L * 0.32, L * 0.3]) for (const s of [1, -1]) { const w = cyl(0.48, 0.48, 0.3, '#3a3943', x + dx, 0.48, z + s * (W / 2 - 0.1), false); w.rotation.x = Math.PI / 2; out.push(w); const h = cyl(0.24, 0.24, 0.32, '#c9c2b4', x + dx, 0.48, z + s * (W / 2 - 0.1), false); h.rotation.x = Math.PI / 2; out.push(h); }
  return out;
}
