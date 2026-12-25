// Unbound light & depth: every light comes from something you can see; the mid-tones sink, light pools stay bright;
// dust drifts in the beams; backgrounds go soft on closer shots; far layers fade into the haze; a dark blurred
// foreground frames about a third of the shots. (Technique studied from what-if-animation's look guide and the
// depth/lighting reports measured from top channels.)
(function () {
  const f1 = (n) => Math.round(n * 10) / 10;

  // where an element's light is, in its layer's world coordinates: [x, y, radius]
  function lightOf(it, C) {
    const floor = it.y != null ? it.y : (C.room ? C.room.by1 + 40 : 860);
    switch (it.type) {
      case 'light': return [it.x, it.y, it.r || 380];
      case 'lamp': return it.on === false ? null : [it.x, floor - (it.h || 420) + 10, 420];
      case 'window': return [it.x + (it.w || 300) / 2, it.y + (it.h || 340) / 2, Math.max(it.w || 300, it.h || 340) * 1.15];
      case 'streetlamp': return it.on === false ? null : [it.x + 70, (it.y || 800) - 540, 460];
      case 'lightCone': return [it.x, it.y + (it.h || 700) * 0.45, (it.w || 420) * 0.9];
      case 'glowSpot': return [it.x, it.y, (it.r || 300) * 0.9];
      case 'fireplace': return [it.x + 190, floor - 100, 560];
      case 'campfire': return [it.x, (it.y || 840) - 70, 520];
      case 'spotlight': return [it.x, it.floor || 760, (it.w || 700) * 0.6];
      case 'tv': return it.on === false ? null : [it.x + (it.w || 300) / 2, it.y + (it.h || 180) / 2, (it.w || 300) * 1.1];
      case 'slot': return [it.x + 100, floor - 330, 280];
      case 'sun': return [it.x, it.y, (it.r || 90) * 6];
      default: return null;
    }
  }

  // how dark the veil is by time of day (0 = off)
  const VEIL = { night: 0.56, dusk: 0.44, sunset: 0.32, storm: 0.36, dawn: 0.22, day: 0.14, noon: 0.1, space: 0.3 };

  // the veil: a dark layer over the set with soft holes at each light (drawn in the set's coordinates)
  function veil(id, lights, strength, color) {
    if (!lights.length || strength <= 0) return '';
    let holes = '';
    lights.forEach(([x, y, r]) => { holes += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="url(#${id}h)"/>`; });
    return `<defs><radialGradient id="${id}h"><stop offset="0%" stop-color="#000" stop-opacity="1"/><stop offset="45%" stop-color="#000" stop-opacity="0.75"/><stop offset="100%" stop-color="#000" stop-opacity="0"/></radialGradient>` +
      `<mask id="${id}m" maskUnits="userSpaceOnUse" x="-2000" y="-1500" width="6000" height="4500"><rect x="-2000" y="-1500" width="6000" height="4500" fill="#fff"/>${holes}</mask></defs>` +
      `<rect x="-2000" y="-1500" width="6000" height="4500" fill="${color || '#07040c'}" opacity="${strength}" mask="url(#${id}m)"/>`;
  }

  // dust specks drifting through each light (screen blend so they glow)
  function dust(lights, t, n) {
    let g = '';
    lights.forEach(([x, y, r], li) => {
      const r0 = U.rng('dust' + li + Math.round(x));
      const cnt = Math.round((n || 26) * Math.min(1.6, r / 400));
      for (let i = 0; i < cnt; i++) {
        const sp = 0.4 + r0(), a = r0() * Math.PI * 2, d = Math.sqrt(r0()) * r * 0.8;
        const px = x + Math.cos(a) * d + Math.sin(t * 0.35 * sp + i) * 26 + t * 6 * sp;
        const py = y + Math.sin(a) * d * 0.8 + Math.cos(t * 0.27 * sp + i * 2) * 18 - t * 4 * sp;
        const wx = x + ((((px - x + r) % (2 * r)) + 2 * r) % (2 * r)) - r;
        const tw = 0.5 + 0.5 * Math.sin(t * 2.2 + i * 1.7);
        g += `<circle cx="${f1(wx)}" cy="${f1(py)}" r="${f1(1.6 + r0() * 2.8)}" fill="#ffe2b0" opacity="${f1((0.2 + 0.6 * tw) * 100) / 100}"/>`;
      }
    });
    return g;
  }

  // background blur (px at 1080p) for a layer at depth z, by how close the shot is.
  // Measured targets (720p): CU 4.2, MS 4.0, FS 2.7, WS 1.9  -> x1.5 for 1080p, applied to far layers.
  function dofSigma(zoom, z, mult) {
    if (z >= 0.97) return 0;
    const base = zoom >= 2.4 ? 6.3 : zoom >= 1.4 ? U.lerp(4, 6, (zoom - 1.4) / 1.0) : zoom >= 1.1 ? U.lerp(2.8, 4, (zoom - 1.1) / 0.3) : 2.4;
    const depth = U.clamp((0.97 - z) / 0.6, 0, 1.3);
    return base * depth * (mult != null ? mult : 1);
  }

  // dark, blurred shapes in front of the lens at a frame edge (parallax with the camera)
  const FG = {
    shoulder: (W, H, side) => { const x = side > 0 ? W * 0.93 : W * 0.07; return `<ellipse cx="${x}" cy="${H * 0.58}" rx="${W * 0.16}" ry="${H * 0.3}"/><ellipse cx="${x - side * W * 0.02}" cy="${H * 1.1}" rx="${W * 0.3}" ry="${H * 0.36}"/>`; },
    plant: (W, H, side) => { let s = ''; const x0 = side > 0 ? W * 0.97 : W * 0.03; for (let i = 0; i < 7; i++) { const a = (-60 + i * 20) * Math.PI / 180; s += `<ellipse cx="${f1(x0 + Math.sin(a) * H * 0.25 * -side)}" cy="${f1(H * 0.95 - Math.cos(a) * H * 0.35)}" rx="${H * 0.05}" ry="${H * 0.2}" transform="rotate(${f1(-a * 57.3 * side)} ${f1(x0 + Math.sin(a) * H * 0.25 * -side)} ${f1(H * 0.95 - Math.cos(a) * H * 0.35)})"/>`; } return s; },
    lamp: (W, H, side) => { const x = side > 0 ? W * 0.9 : W * 0.1; return `<rect x="${x - 10}" y="${H * 0.3}" width="20" height="${H * 0.8}"/><path d="M${x - W * 0.07} ${H * 0.32} L${x + W * 0.07} ${H * 0.32} L${x + W * 0.045} ${H * 0.12} L${x - W * 0.045} ${H * 0.12} Z"/>`; },
    frame: (W, H, side) => { const x = side > 0 ? W * 0.95 : -W * 0.02; return `<rect x="${x}" y="${-H * 0.1}" width="${W * 0.08}" height="${H * 1.2}"/>`; },
    table: (W, H) => `<path d="M${-W * 0.1} ${H * 0.86} L${W * 1.1} ${H * 0.9} L${W * 1.1} ${H * 1.2} L${-W * 0.1} ${H * 1.2} Z"/>`,
  };
  function foreground(kind, W, H, side, cam, color) {
    const fn = FG[kind]; if (!fn) return '';
    const px = -(cam.cx - 960) * 0.55 * (H / 1080), py = -(cam.cy - 540) * 0.35 * (H / 1080);
    const sc = 1 + (cam.zoom - 1) * 0.25;
    return `<g transform="translate(${f1(px + W / 2)} ${f1(py + H / 2)}) scale(${f1(sc * 1000) / 1000}) translate(${-W / 2} ${-H / 2})" fill="${color || '#0b0910'}" opacity="0.94">${fn(W, H, side)}</g>`;
  }
  // which shots get a foreground when the episode leaves it to the engine (~1 in 3, never on wide establishing shots)
  function autoForeground(si, frame, indoor) {
    if (frame === 'ews' || frame === 'ws') return null;
    const h = U.hash('fg' + si) % 3; if (h !== 0) return null;
    // a blurred shoulder only makes sense over someone's shoulder (ots); elsewhere it read as a dark blob (owner, test-voices)
    if (frame === 'two') return null;
    const kinds = frame === 'ots' ? ['shoulder'] : indoor ? ['lamp', 'frame', 'plant'] : ['plant', 'frame'];
    return kinds[U.hash('fgk' + si) % kinds.length];
  }

  window.Light = { lightOf, VEIL, veil, dust, dofSigma, foreground, autoForeground, FG };
})();
