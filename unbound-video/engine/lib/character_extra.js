// Unbound character extras (candidate looks, NOT locked): loaded after character.js.
// Wraps Character.drawActor without touching character.js:
//   - head: "hero"      -> the iconic round head + real hair (heroHair: swoop | mop | curltop | spikes | bob | flick)
//   - jacket: bomber | parka | varsity | vest | trench   (drawn over the torso), hood: true, bowtie, headphones
//   - heroNose, freckles, bandaid, faceInk (feature colour for dark heads), wildHair (caricature heads)
//   - kind: "bot"       -> a floating screen-face robot companion, drawn here entirely
// The wrapper post-processes the SVG string drawActor returns (head group / torso group), so if the
// markup in character.js changes and a group is not found, it quietly falls back to the plain drawing.
(function () {
  const CH = window.Character; if (!CH) return;
  const INK = CH.INK || '#1d1612';
  const D = Math.PI / 180;
  const f1 = (n) => Math.round(n * 10) / 10;
  const orig = CH.drawActor;

  // ---------- svg string helpers ----------
  function groupEnd(s, openIdx) { // index of the matching </g> for the <g ...> starting at openIdx
    const re = /<g[\s>]|<\/g>/g; re.lastIndex = openIdx; let depth = 0, m;
    while ((m = re.exec(s))) { if (m[0] === '</g>') { depth--; if (depth === 0) return m.index; } else depth++; }
    return -1;
  }

  // ---------- hair (iconic head, R = 80, face toward +x) ----------
  function hairBlock(d, c, id, opt = {}) {
    const base = c.hair, dk = U.shade(base, -0.32), lt = c.hairLight || U.shade(base, 0.38);
    const sh = opt.shift || [4, -9];
    let s = `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${dk}"/>`;
    s += `<g clip-path="url(#${id})"><path d="${d}" fill="${base}" transform="translate(${sh[0]} ${sh[1]})"/>`;
    (opt.lines || []).forEach(l => { s += `<path d="${l}" fill="none" stroke="${dk}" stroke-width="3.2" stroke-linecap="round" opacity="0.9"/>`; });
    (opt.shine || []).forEach(l => { s += `<path d="${l}" fill="none" stroke="${lt}" stroke-width="7" stroke-linecap="round" opacity="0.9"/>`; });
    if (c.hairStreak) s += `<path d="${c.hairStreakPath || opt.streak || ''}" fill="none" stroke="${c.hairStreak}" stroke-width="13" stroke-linecap="round"/>`;
    s += `</g><path d="${d}" fill="none" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`;
    return s;
  }

  function spikyPath(spikes, sweep, R, tail) {
    let d = '';
    spikes.forEach(([a, len, w], i) => {
      const wa = w || 10;
      const b1 = [Math.cos((a - wa) * D) * (R + 2), Math.sin((a - wa) * D) * (R + 2)];
      const tp = [Math.cos((a + sweep) * D) * (R + len), Math.sin((a + sweep) * D) * (R + len)];
      const b2 = [Math.cos((a + wa) * D) * (R + 4), Math.sin((a + wa) * D) * (R + 4)];
      d += (i === 0 ? 'M' : ' L') + `${f1(b1[0])} ${f1(b1[1])} Q${f1((b1[0] + tp[0]) / 2 + Math.sin(a * D) * 4)} ${f1((b1[1] + tp[1]) / 2)} ${f1(tp[0])} ${f1(tp[1])} L${f1(b2[0])} ${f1(b2[1])}`;
    });
    return d + ' ' + tail + ' Z';
  }

  const HAIR = {
    // big side-swept quiff, rising above the head, fringe locks cut into clumps (Miko volume + anime locks)
    swoop: (c, id) => {
      const d = 'M-86 8 C-96 -34 -90 -80 -52 -100 C-30 -134 24 -152 74 -136 C100 -126 116 -106 112 -84 C104 -94 94 -96 86 -92 C98 -72 98 -44 88 -16 L76 -38 Q68 -52 56 -56 L48 -46 Q42 -58 32 -62 L22 -52 Q12 -62 0 -66 L-12 -56 Q-24 -66 -36 -64 Q-50 -56 -58 -36 Q-64 -18 -70 8 Z';
      return { front: hairBlock(d, c, id, {
        lines: ['M-44 -96 Q10 -124 84 -96', 'M-58 -70 Q-6 -92 60 -70', 'M-16 -120 Q40 -140 100 -104'],
        shine: ['M-34 -110 Q0 -132 40 -128'],
        streak: 'M40 -110 Q70 -96 80 -40',
      }) };
    },
    // messy cloud mop, wide, clumps over the forehead and the nape
    mop: (c, id) => {
      const d = 'M-90 18 Q-106 -8 -94 -34 Q-108 -64 -82 -82 Q-80 -114 -44 -114 Q-24 -134 6 -120 Q30 -134 54 -112 Q86 -114 88 -84 Q108 -70 98 -44 Q106 -26 92 -14 L82 -36 L76 -18 L64 -52 L52 -42 L40 -60 L26 -48 L10 -62 L-6 -50 L-22 -62 L-38 -50 L-50 -58 L-58 -30 L-66 -42 L-70 -6 L-76 -16 L-80 18 Z';
      return { front: hairBlock(d, c, id, {
        lines: ['M-64 -84 Q-28 -104 12 -96', 'M-30 -74 Q12 -92 56 -76', 'M24 -104 Q58 -104 78 -82', 'M-84 -40 Q-74 -60 -60 -66'],
        shine: ['M-46 -102 Q-18 -116 10 -110'],
        streak: 'M-20 -120 Q-10 -90 -14 -56',
      }), back: `<path d="M-84 0 Q-104 30 -86 56 L-70 40 Z" fill="${U.shade(c.hair, -0.32)}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>` };
    },
    // anime spikes swept back, a long lock framing the face
    spikes: (c, id) => {
      const R = 80;
      const sp = [[160, 30, 9], [180, 46, 10], [200, 56, 11], [222, 62, 11], [244, 64, 11], [266, 58, 11], [288, 48, 11], [310, 34, 10]];
      const tail = 'L74 -36 Q88 -20 92 6 Q76 -12 68 -40 L58 -48 L50 -38 L42 -60 L28 -50 L16 -66 L2 -54 L-12 -66 Q-36 -60 -50 -40 Q-62 -18 -68 18';
      const d = spikyPath(sp, -14, R, tail);
      return { front: hairBlock(d, c, id, {
        lines: ['M-30 -90 Q-60 -110 -96 -118', 'M10 -96 Q-16 -124 -40 -138', 'M40 -86 Q26 -112 12 -132', 'M-60 -60 Q-90 -64 -116 -52'],
        shine: ['M-24 -96 Q4 -104 30 -96'],
        streak: 'M60 -70 Q80 -40 86 0',
      }) };
    },
    // tall curly top with faded sides
    curltop: (c, id, uid) => {
      const R = 80; const ty = (x) => -Math.sqrt(R * R - x * x);
      const rows = [
        { xs: [-30, -6, 18, 42], dy: -52, r: 19 },
        { xs: [-46, -20, 6, 32, 54], dy: -28, r: 19 },
        { xs: [-62, -40, -16, 10, 36, 58, 72], dy: -4, r: 17 },
      ];
      const dk = U.shade(c.hair, -0.3), lt = c.hairLight || U.shade(c.hair, 0.35);
      let g = `<clipPath id="${id}f"><circle r="${R - 2}"/></clipPath><path clip-path="url(#${id}f)" d="M-84 10 Q-84 -52 -40 -72 L60 -70 Q76 -60 84 -40 L84 -36 Q60 -52 40 -54 L-30 -52 Q-58 -40 -66 10 Z" fill="${c.hair}" opacity="0.55"/>`;
      // body of the curls (fills the gaps)
      g += `<path d="M-70 -40 Q-70 -110 -20 -128 Q30 -140 60 -110 Q86 -84 80 -44 Q40 -66 0 -66 Q-40 -66 -70 -40 Z" fill="${dk}"/>`;
      rows.forEach(row => row.xs.forEach((x, i) => {
        const y = ty(Math.max(-79, Math.min(79, x))) + row.dy + (i % 2 ? -3 : 3);
        g += `<circle cx="${x}" cy="${f1(y)}" r="${row.r}" fill="${c.hair}" stroke="${INK}" stroke-width="4.5"/>`;
        g += `<path d="M${x - row.r * 0.45} ${f1(y + 2)} q${row.r * 0.45} ${-row.r * 0.6} ${row.r * 0.7} ${-row.r * 0.05}" fill="none" stroke="${dk}" stroke-width="3" stroke-linecap="round"/>`;
        g += `<circle cx="${f1(x + row.r * 0.3)}" cy="${f1(y - row.r * 0.42)}" r="${f1(row.r * 0.2)}" fill="${lt}" opacity="0.9"/>`;
      }));
      return { front: g };
    },
    // sharp asymmetric bob (long on the face side), used for the rival
    bob: (c, id) => {
      const d = 'M-90 30 Q-100 -40 -66 -88 Q-20 -126 40 -112 Q94 -98 100 -40 Q104 14 98 64 L84 50 L74 58 Q78 10 70 -20 L58 -6 L56 -34 L40 -26 L36 -50 L18 -48 L12 -64 Q-30 -70 -52 -58 Q-66 -40 -70 -10 Q-72 14 -66 34 Z';
      return { front: hairBlock(d, c, id, {
        lines: ['M-60 -80 Q0 -112 70 -80', 'M-74 -30 Q-80 0 -78 24', 'M86 -50 Q92 0 86 40'],
        shine: ['M-40 -98 Q0 -114 40 -104'],
        streak: 'M78 -80 Q94 -20 88 40',
      }), back: `<path d="M-92 20 Q-96 60 -76 70 L-64 40 Z" fill="${U.shade(c.hair, -0.32)}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>` };
    },
    // a bold single flick + short sides (closest to the current tuft, but real hair)
    flick: (c, id) => {
      const d = 'M-84 6 Q-92 -50 -56 -84 Q-10 -112 40 -102 Q70 -120 74 -150 Q96 -110 82 -78 Q94 -60 88 -40 L72 -54 L60 -48 L48 -62 L30 -56 L14 -66 L-4 -58 L-20 -68 Q-44 -60 -58 -40 Q-68 -16 -70 8 Z';
      return { front: hairBlock(d, c, id, {
        lines: ['M-50 -80 Q0 -100 50 -86', 'M44 -100 Q66 -112 72 -140'],
        shine: ['M-30 -96 Q0 -106 26 -102'],
      }) };
    },
  };

  // wild hair for caricature heads (behind the head): spiky cloud around the top and back
  function wildHair(c, rx, ry, id) {
    let d = ''; const n = 13;
    for (let i = 0; i <= n; i++) {
      const a = (140 + i / n * 230) * D; const out = i % 2 === 0;
      const r1 = out ? 30 + (i * 7 % 13) : 6;
      const x = Math.cos(a) * (rx + r1), y = Math.sin(a) * (ry + r1 * 0.8) - 6;
      d += (i === 0 ? 'M' : ' L') + `${f1(x)} ${f1(y)}`;
    }
    d += ` L${f1(rx * 0.6)} 0 L${f1(-rx * 0.6)} 0 Z`;
    return hairBlock(d, Object.assign({}, c, { hairStreak: null }), id, { shift: [-4, -8], lines: [`M${-rx} ${-ry * 0.6} Q${-rx - 20} ${-ry * 0.8} ${-rx - 30} ${-ry * 0.4}`] });
  }

  // ---------- face extras (iconic head) ----------
  function faceExtras(c, ex) {
    const g = [];
    const fx0 = 16;
    if (c.freckles) [[-14, 16], [-8, 22], [-20, 22], [44, 16], [50, 22], [38, 22]].forEach(([x, y]) => g.push(`<circle cx="${x}" cy="${y}" r="2.6" fill="${c.freckles}"/>`));
    if (c.heroNose === 'hook') g.push(`<path d="M${fx0 + 22} 6 Q${fx0 + 36} 16 ${fx0 + 24} 22" fill="none" stroke="${c.faceInk || INK}" stroke-width="4.5" stroke-linecap="round"/>`);
    if (c.heroNose === 'dot') g.push(`<ellipse cx="${fx0 + 18}" cy="16" rx="6" ry="4.5" fill="${U.shade(c.skin, -0.2)}"/>`);
    if (c.bandaid) g.push(`<g transform="translate(58 26) rotate(-24)"><rect x="-17" y="-7" width="34" height="14" rx="6" fill="#f3c9a0" stroke="${INK}" stroke-width="3.5"/><rect x="-6" y="-5" width="12" height="10" rx="2" fill="#e2ad83"/><circle cx="-11" cy="-2" r="1.3" fill="${INK}" opacity="0.5"/><circle cx="11" cy="2" r="1.3" fill="${INK}" opacity="0.5"/></g>`);
    // smile cheek lines (a real smile lifts the cheeks)
    if (c.cheekLines !== false && ['smile', 'grin', 'laugh'].includes(ex.mouth)) g.push(`<path d="M${fx0 - 34} 18 q6 5 12 2 M${fx0 + 34} 18 q-6 5 -12 2" fill="none" stroke="${c.faceInk || INK}" stroke-width="3.5" stroke-linecap="round" opacity="0.65"/>`);
    if (c.scar) g.push(`<path d="M50 -52 L60 -26 M48 -40 L60 -42 M52 -32 L62 -34" stroke="${c.faceInk || INK}" stroke-width="3" stroke-linecap="round"/>`);
    return g.join('');
  }

  // ---------- clothing overlays (torso local coords: hem at y=0, shoulders at y=-th, facing +x) ----------
  function outfitExtras(c, b, tw, th, uid) {
    const under = [], over = [], outside = [];
    const clip = `clip-path="url(#tc${uid})"`;
    const rib = c.rib || U.shade(c.top, -0.35);
    const ribBand = (y, h) => { let s = `<rect x="${-tw}" y="${y}" width="${tw * 2}" height="${h}" fill="${rib}" stroke="${INK}" stroke-width="3.5"/>`; for (let x = -tw / 2 + 6; x < tw / 2; x += 9) s += `<path d="M${x} ${y + 2} L${x} ${y + h - 2}" stroke="${U.shade(rib, -0.25)}" stroke-width="2"/>`; return s; };
    const collarRib = (col, w = 12) => `<path d="M${-tw * 0.34} ${-th + 3} Q0 ${-th + 22} ${tw * 0.34} ${-th + 3}" fill="none" stroke="${INK}" stroke-width="${w + 7}" stroke-linecap="round"/><path d="M${-tw * 0.34} ${-th + 3} Q0 ${-th + 22} ${tw * 0.34} ${-th + 3}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`;
    const teeV = (col, depth = 0.62) => `<path d="M-17 ${-th - 2} L2 ${-th * depth} L19 ${-th - 2} Z" fill="${col}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>`;
    switch (c.jacket) {
      case 'bomber':
        over.push(teeV(c.top2 || '#f6f2ea'));
        over.push(`<path d="M2 ${-th * 0.62} L2 -12" stroke="${INK}" stroke-width="3"/><path d="M5 ${-th * 0.58} L5 -14" stroke="#c9c2b4" stroke-width="2" stroke-dasharray="3 3"/>`);
        over.push(ribBand(-15, 15));
        over.push(`<path d="M${tw * 0.18} ${-th * 0.42} l${tw * 0.12} ${th * 0.16}" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><path d="M${-tw * 0.36} ${-th * 0.42} l${tw * 0.1} ${th * 0.16}" stroke="${INK}" stroke-width="4" stroke-linecap="round" opacity="0.6"/>`);
        if (c.patch) over.push(`<circle cx="${tw * 0.24}" cy="${-th * 0.7}" r="10" fill="${c.patch}" stroke="${INK}" stroke-width="3"/><path d="M${tw * 0.24 - 5} ${-th * 0.7} l4 4 l7 -8" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>`);
        over.push(collarRib(rib));
        break;
      case 'varsity': {
        over.push(teeV(c.top2 || '#f6f2ea'));
        over.push(ribBand(-16, 16)); over.push(`<path d="M${-tw} -10 L${tw} -10" stroke="${c.sleeve || '#fff'}" stroke-width="3"/>`);
        [0.52, 0.36, 0.2].forEach(k => over.push(`<circle cx="4" cy="${f1(-th * k)}" r="3.6" fill="${c.sleeve || '#eee'}" stroke="${INK}" stroke-width="2"/>`));
        over.push(`<path d="M4 ${-th * 0.6} L4 -16" stroke="${INK}" stroke-width="2.5" opacity="0.5"/>`);
        const L = c.letter || 'U';
        over.push(`<text x="${f1(-tw * 0.2)}" y="${f1(-th * 0.4)}" font-family="var(--ub-display)" font-size="40" text-anchor="middle" fill="${c.letterColor || '#e23d3d'}" stroke="${c.sleeve || '#fff'}" stroke-width="7" paint-order="stroke" stroke-linejoin="round">${U.esc(L)}</text>`);
        over.push(`<text x="${f1(-tw * 0.2)}" y="${f1(-th * 0.4)}" font-family="var(--ub-display)" font-size="40" text-anchor="middle" fill="${c.letterColor || '#e23d3d'}">${U.esc(L)}</text>`);
        over.push(collarRib(rib) + `<path d="M${-tw * 0.34} ${-th + 3} Q0 ${-th + 22} ${tw * 0.34} ${-th + 3}" fill="none" stroke="${c.sleeve || '#fff'}" stroke-width="3"/>`);
        break; }
      case 'parka': {
        over.push(`<path d="M3 ${-th} L3 0" stroke="${INK}" stroke-width="3.5"/>`);
        [0.7, 0.5, 0.3].forEach(k => over.push(`<rect x="-6" y="${f1(-th * k - 3)}" width="${tw * 0.18}" height="6" rx="3" fill="${c.accent2 || '#e9d8b4'}" stroke="${INK}" stroke-width="2"/>`));
        over.push(`<rect x="${tw * 0.12}" y="${-th * 0.32}" width="${tw * 0.3}" height="${th * 0.22}" rx="4" fill="${U.shade(c.top, -0.08)}" stroke="${INK}" stroke-width="3"/><path d="M${tw * 0.12} ${-th * 0.27} l${tw * 0.3} 0" stroke="${INK}" stroke-width="3"/>`);
        over.push(`<rect x="${-tw * 0.44}" y="${-th * 0.32}" width="${tw * 0.26}" height="${th * 0.22}" rx="4" fill="${U.shade(c.top, -0.08)}" stroke="${INK}" stroke-width="3" opacity="0.8"/>`);
        // long coat tail over the legs
        outside.push(`<path d="M${-tw / 2 + 2} -8 L${-tw / 2 - 8} ${th * 0.38} Q0 ${th * 0.44} ${tw / 2 + 8} ${th * 0.38} L${tw / 2 - 2} -8 Z" fill="${c.top}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M3 -8 L4 ${th * 0.41}" stroke="${INK}" stroke-width="3.5"/><path d="M${-tw / 2 - 4} ${th * 0.2} Q0 ${th * 0.26} ${tw / 2 + 4} ${th * 0.2}" fill="none" stroke="${U.shade(c.top, -0.25)}" stroke-width="3" opacity="0.7"/>`);
        // fur-trimmed hood bunched round the neck
        let fur = ''; for (let i = 0; i <= 8; i++) { const x = -tw * 0.46 + i * tw * 0.115; const y = -th + 2 + Math.sin(i / 8 * Math.PI) * 14; fur += `<circle cx="${f1(x)}" cy="${f1(y)}" r="11" fill="${c.fur || '#efe6d2'}" stroke="${INK}" stroke-width="3.5"/>`; }
        under.push(`<path d="M${-tw * 0.5} ${-th + 10} Q${-tw * 0.56} ${-th - 30} 0 ${-th - 34} Q${tw * 0.5} ${-th - 30} ${tw * 0.42} ${-th + 8} Z" fill="${U.shade(c.top, -0.2)}" stroke="${INK}" stroke-width="4.5"/>`);
        outside.push(fur);
        break; }
      case 'vest':
        over.push(`<path d="M${-tw} ${-th - 4} L${tw} ${-th - 4} L${tw} 0 L${-tw} 0 Z M-20 ${-th - 4} L0 ${-th * 0.5} L20 ${-th - 4} Z" fill="${c.vest || '#3f8f4f'}" fill-rule="evenodd"/>`);
        for (let y = -th * 0.42; y < -14; y += 22) for (let x = -tw * 0.4; x < tw * 0.5; x += 22) over.push(`<path d="M${f1(x)} ${f1(y - 8)} l8 8 l-8 8 l-8 -8 Z" fill="${U.shade(c.vest || '#3f8f4f', 0.18)}" opacity="0.7"/>`);
        over.push(`<path d="M-20 ${-th - 4} L0 ${-th * 0.5} L20 ${-th - 4}" fill="none" stroke="${U.shade(c.vest || '#3f8f4f', -0.35)}" stroke-width="7"/><path d="M-24 ${-th - 4} L0 ${-th * 0.5 + 4} L24 ${-th - 4}" fill="none" stroke="${INK}" stroke-width="3"/>`);
        over.push(`<rect x="${-tw}" y="-14" width="${tw * 2}" height="14" fill="${U.shade(c.vest || '#3f8f4f', -0.3)}" stroke="${INK}" stroke-width="3.5"/>`);
        over.push(`<path d="M-15 ${-th + 1} L-4 ${-th + 16} L-2 ${-th + 2} Z M15 ${-th + 1} L4 ${-th + 16} L2 ${-th + 2} Z" fill="#fbfbf6" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`);
        break;
      case 'trench': {
        const lin = c.lining || '#ff4fa3';
        over.push(`<path d="M${-tw * 0.5} ${-th} L-2 ${-th * 0.45} L-2 0 L${-tw} 0 Z" fill="${U.shade(c.top, 0.08)}"/>`);
        over.push(`<path d="M-14 ${-th} L0 ${-th * 0.55} L14 ${-th} Z" fill="${c.top2 || '#16121f'}"/>`);
        over.push(`<path d="M${-tw * 0.5} ${-th} L-2 ${-th * 0.45} L-2 0" fill="none" stroke="${INK}" stroke-width="3.5"/>`);
        [0.42, 0.26].forEach(k => [-12, 14].forEach(x => over.push(`<circle cx="${x}" cy="${f1(-th * k)}" r="3.8" fill="${lin}" stroke="${INK}" stroke-width="2"/>`)));
        over.push(`<rect x="${-tw}" y="${-th * 0.2}" width="${tw * 2}" height="11" fill="${U.shade(c.top, -0.3)}" stroke="${INK}" stroke-width="3"/><rect x="2" y="${-th * 0.2 - 3}" width="16" height="17" rx="2" fill="none" stroke="${lin}" stroke-width="3.5"/>`);
        outside.push(`<path d="M${-tw / 2 + 2} -8 L${-tw / 2 - 14} ${th * 0.6} L-2 ${th * 0.62} L0 -8 Z" fill="${c.top}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M0 -8 L6 ${th * 0.62} L${tw / 2 + 14} ${th * 0.6} L${tw / 2 - 2} -8 Z" fill="${U.shade(c.top, -0.1)}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M-2 ${th * 0.1} L-2 ${th * 0.6}" stroke="${lin}" stroke-width="4"/>`);
        // popped collar behind the head
        under.push(`<path d="M${-tw * 0.44} ${-th + 6} L${-tw * 0.4} ${-th - 34} L-6 ${-th + 12} Z M${tw * 0.44} ${-th + 6} L${tw * 0.4} ${-th - 34} L6 ${-th + 12} Z" fill="${lin}" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>`);
        outside.push(`<path d="M${-tw * 0.44} ${-th + 6} L${-tw * 0.36} ${-th - 22} L-12 ${-th + 16} Z" fill="${c.top}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M${tw * 0.44} ${-th + 6} L${tw * 0.36} ${-th - 22} L12 ${-th + 16} Z" fill="${U.shade(c.top, -0.1)}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`);
        break; }
    }
    if (c.hood) under.push(`<path d="M${-tw * 0.48} ${-th + 8} Q${-tw * 0.56} ${-th - 36} 0 ${-th - 40} Q${tw * 0.5} ${-th - 34} ${tw * 0.4} ${-th + 6} Z" fill="${U.shade(c.top, -0.18)}" stroke="${INK}" stroke-width="4.5"/>`);
    if (c.bowtie) outside.push(`<path d="M0 ${-th + 8} L-16 ${-th} L-16 ${-th + 18} Z M0 ${-th + 8} L16 ${-th} L16 ${-th + 18} Z" fill="${c.bowtie}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/><circle cx="0" cy="${-th + 8}" r="4.5" fill="${U.shade(c.bowtie, -0.2)}" stroke="${INK}" stroke-width="3"/>`);
    if (c.headphones) {
      const hc = c.headphones;
      outside.push(`<path d="M${-tw * 0.3} ${-th + 10} Q0 ${-th + 40} ${tw * 0.3} ${-th + 10}" fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round"/><path d="M${-tw * 0.3} ${-th + 10} Q0 ${-th + 40} ${tw * 0.3} ${-th + 10}" fill="none" stroke="${U.shade(hc, -0.4)}" stroke-width="5" stroke-linecap="round"/>`);
      [[-tw * 0.32, -th + 2, -18], [tw * 0.32, -th + 2, 18]].forEach(([x, y, r]) => outside.push(`<g transform="translate(${f1(x)} ${f1(y)}) rotate(${r})"><rect x="-12" y="-16" width="24" height="32" rx="10" fill="${hc}" stroke="${INK}" stroke-width="4"/><rect x="-6" y="-9" width="12" height="18" rx="5" fill="${U.shade(hc, -0.3)}"/></g>`));
    }
    return { under: under.join(''), over: over.length ? `<g ${clip}>${over.join('')}</g>` : '', outside: outside.join('') };
  }

  // ---------- floating screen-face robot ----------
  function exprOf(actor) {
    if (actor.faces && actor.faces.length) { const kk = U.keyed(actor.faces, 0, 0.12); return CH.EXPR[kk.prev.face] || CH.EXPR.neutral; }
    return CH.EXPR[actor.face || 'neutral'] || CH.EXPR.neutral;
  }
  function poseOf(actor) {
    const P0 = { lean: 0, tilt: 0, ba1: -10, ba2: 12, fa1: 10, fa2: 14 };
    const p = typeof actor.pose === 'object' ? actor.pose : CH.POSES[actor.pose || 'idle'];
    return Object.assign({}, P0, typeof p === 'object' ? p : {});
  }
  let botCount = 0;
  function drawBot(actor, t, ctx, c) {
    const f = actor.facing === 'left' || actor.facing === -1 ? -1 : 1;
    const S = (actor.scale || 1) * (c.height || 1);
    const live = actor.still ? 0 : 1;
    const uid = 'b' + (U.hash(actor.id || actor.who || 'bot') % 100000) + '_' + (botCount++);
    const ex = exprOf(actor), pose = poseOf(actor);
    const bob = Math.sin(t * 2.4) * 6 * (live ? 1 : 0.0);
    const casing = c.casing || '#f1ede4', trim = c.trim || '#ff6b5a', screen = c.screen || '#1b2140', glow = c.faceGlow || '#7cf7d4';
    const hoverY = -(c.hover || 70) - bob;
    const W = 150, H = 118; // monitor head
    const headC = [0, hoverY - 118];
    const g = [];
    // shadow on the ground (smaller when higher)
    g.push(`<ellipse cx="0" cy="4" rx="46" ry="9" fill="#000" opacity="0.18"/>`);
    // thruster glow
    g.push(`<path d="M-14 ${f1(hoverY + 6)} Q0 ${f1(hoverY + 46 + Math.sin(t * 20) * 4)} 14 ${f1(hoverY + 6)} Z" fill="${c.flame || '#ffb84d'}" opacity="0.85"/><path d="M-7 ${f1(hoverY + 6)} Q0 ${f1(hoverY + 28)} 7 ${f1(hoverY + 6)} Z" fill="#fff6d0"/>`);
    // body capsule
    const by = hoverY - 58;
    const arm = (back) => {
      const a1 = (back ? pose.ba1 : pose.fa1), a2 = (back ? pose.ba2 : pose.fa2);
      const sh = [f * (back ? -30 : 30), by + 18];
      const el = [sh[0] + Math.sin(a1 * D) * f * 34, sh[1] + Math.cos(a1 * D) * 34];
      const hd = [el[0] + Math.sin((a1 + a2) * D) * f * 32, el[1] + Math.cos((a1 + a2) * D) * 32];
      const col = back ? U.shade(casing, -0.15) : casing;
      const d = `M${f1(sh[0])} ${f1(sh[1])} Q${f1(el[0])} ${f1(el[1])} ${f1(hd[0])} ${f1(hd[1])}`;
      return { svg: `<path d="${d}" fill="none" stroke="${INK}" stroke-width="16" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${U.shade(trim, back ? -0.2 : 0)}" stroke-width="7" stroke-linecap="round"/><circle cx="${f1(hd[0])}" cy="${f1(hd[1])}" r="12" fill="${col}" stroke="${INK}" stroke-width="4.5"/>`, hand: hd };
    };
    const aB = arm(true), aF = arm(false);
    g.push(aB.svg);
    g.push(`<rect x="-36" y="${f1(by)}" width="72" height="62" rx="26" fill="${casing}" stroke="${INK}" stroke-width="5"/><path d="M-30 ${f1(by + 40)} Q0 ${f1(by + 56)} 30 ${f1(by + 40)}" fill="none" stroke="${U.shade(casing, -0.18)}" stroke-width="8" stroke-linecap="round"/><circle cx="${f * 12}" cy="${f1(by + 26)}" r="8" fill="${trim}" stroke="${INK}" stroke-width="3.5"/>`);
    // neck
    g.push(`<rect x="-10" y="${f1(by - 14)}" width="20" height="18" fill="${U.shade(casing, -0.25)}" stroke="${INK}" stroke-width="4"/>`);
    // head (monitor), tilts with pose
    const tilt = (pose.tilt || 0) * f + Math.sin(t * 1.3) * 2 * live;
    const h = [];
    h.push(`<path d="M${-W / 2 + 10} ${-H / 2 - 4} L${-W / 2 + 30} ${-H / 2 - 30}" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><circle cx="${-W / 2 + 30}" cy="${-H / 2 - 34}" r="9" fill="${trim}" stroke="${INK}" stroke-width="4"/>`);
    h.push(`<rect x="${-W / 2 - 10}" y="-18" width="14" height="36" rx="5" fill="${trim}" stroke="${INK}" stroke-width="4"/><rect x="${W / 2 - 4}" y="-18" width="14" height="36" rx="5" fill="${trim}" stroke="${INK}" stroke-width="4"/>`);
    h.push(`<rect x="${-W / 2}" y="${-H / 2}" width="${W}" height="${H}" rx="30" fill="${casing}" stroke="${INK}" stroke-width="5.5"/>`);
    h.push(`<path d="M${-W / 2 + 12} ${H / 2 - 10} Q0 ${H / 2 + 2} ${W / 2 - 12} ${H / 2 - 10}" fill="none" stroke="${U.shade(casing, -0.15)}" stroke-width="7" stroke-linecap="round"/>`);
    const sw = W - 26, sh2 = H - 26;
    h.push(`<clipPath id="sc${uid}"><rect x="${-sw / 2}" y="${-sh2 / 2}" width="${sw}" height="${sh2}" rx="20"/></clipPath>`);
    h.push(`<rect x="${-sw / 2}" y="${-sh2 / 2}" width="${sw}" height="${sh2}" rx="20" fill="${screen}" stroke="${INK}" stroke-width="4"/>`);
    // face on the screen (glowing lines)
    const fg = []; const fx = 8, ey = -8, dx = 26;
    const gl = `stroke="${glow}" stroke-linecap="round" stroke-linejoin="round"`;
    let blink = 0; if (live) { const ph = (t + 0.7) % 3.7; if (ph < 0.12) blink = 1 - Math.abs(ph - 0.06) / 0.06; }
    [-1, 1].forEach(side => {
      const x = fx + side * dx;
      const by2 = ey - 26 - (ex.browUp || 0) * 0.8; const ba = (ex.brow || 0) * side;
      if (ex.brow || ex.browUp) fg.push(`<path d="M${x - 11} ${f1(by2 + Math.tan(ba * D) * 6)} L${x + 11} ${f1(by2 - Math.tan(ba * D) * 6)}" ${gl} stroke-width="5" fill="none"/>`);
      if (ex.xEyes) { fg.push(`<path d="M${x - 9} ${ey - 9} L${x + 9} ${ey + 9} M${x + 9} ${ey - 9} L${x - 9} ${ey + 9}" ${gl} stroke-width="6" fill="none"/>`); return; }
      if (ex.eyesClosed === 'happy' || (ex.lowLid && ex.lowLid > 0.2)) { fg.push(`<path d="M${x - 12} ${ey + 5} Q${x} ${ey - 12} ${x + 12} ${ey + 5}" ${gl} stroke-width="6" fill="none"/>`); return; }
      if (ex.hearts) { fg.push(`<path d="M${x} ${ey + 12} C${x - 20} ${ey - 2} ${x - 8} ${ey - 17} ${x} ${ey - 6} C${x + 8} ${ey - 17} ${x + 20} ${ey - 2} ${x} ${ey + 12} Z" fill="#ff6b8a"/>`); return; }
      if (ex.pupil < 0.8) { fg.push(`<circle cx="${x}" cy="${ey}" r="15" fill="none" ${gl} stroke-width="5"/><circle cx="${x}" cy="${ey}" r="4" fill="${glow}"/>`); return; }
      const lid = Math.max(ex.lid || 0, blink); const hh = Math.max(3, 30 * (ex.eyeY || 1) * (1 - lid));
      fg.push(`<rect x="${x - 7}" y="${f1(ey - hh / 2 + (30 - hh) * 0.3)}" width="14" height="${f1(hh)}" rx="7" fill="${glow}"/>`);
    });
    const mx = fx, my = 26; const m = ex.mouth;
    const vis = CH.visemeAt(actor, ctx.onTwos ? Math.floor(t * 12) / 12 : t, 0), talking = vis >= 0;
    const mouths = {
      flat: `<path d="M${mx - 12} ${my} L${mx + 12} ${my}" ${gl} stroke-width="5" fill="none"/>`,
      smile: `<path d="M${mx - 16} ${my - 4} Q${mx} ${my + 12} ${mx + 16} ${my - 4}" ${gl} stroke-width="5" fill="none"/>`,
      grin: `<path d="M${mx - 18} ${my - 5} Q${mx} ${my + 20} ${mx + 18} ${my - 5} Z" fill="${glow}"/>`,
      laugh: `<path d="M${mx - 18} ${my - 5} Q${mx} ${my + 24} ${mx + 18} ${my - 5} Z" fill="${glow}"/>`,
      smirk: `<path d="M${mx - 12} ${my + 2} Q${mx + 4} ${my + 4} ${mx + 16} ${my - 6}" ${gl} stroke-width="5" fill="none"/>`,
      side: `<path d="M${mx} ${my} L${mx + 14} ${my - 2}" ${gl} stroke-width="5" fill="none"/>`,
      frown: `<path d="M${mx - 14} ${my + 6} Q${mx} ${my - 6} ${mx + 14} ${my + 6}" ${gl} stroke-width="5" fill="none"/>`,
      o: `<ellipse cx="${mx}" cy="${my + 3}" rx="8" ry="10" fill="none" ${gl} stroke-width="5"/>`,
      wavy: `<path d="M${mx - 16} ${my} l6 -5 l6 5 l6 -5 l6 5 l6 -5" ${gl} stroke-width="4.5" fill="none"/>`,
      teeth: `<rect x="${mx - 15}" y="${my - 5}" width="30" height="12" rx="3" fill="none" ${gl} stroke-width="4.5"/><path d="M${mx - 5} ${my - 5} L${mx - 5} ${my + 7} M${mx + 5} ${my - 5} L${mx + 5} ${my + 7}" ${gl} stroke-width="3"/>`,
      cry: `<path d="M${mx - 14} ${my + 8} Q${mx} ${my - 8} ${mx + 14} ${my + 8} Z" fill="${glow}"/>`,
    };
    if (vis > 0 || (vis === 0 && !CH.TALK_REST.includes(m))) fg.push(CH.talkMouth(vis, mx, my, 22, glow, '', null, false)); else fg.push(mouths[m] || mouths.flat);
    if (ex.tears) fg.push(`<path d="M${fx - dx} ${ey + 16} l0 14 M${fx + dx} ${ey + 16} l0 14" ${gl} stroke-width="4" stroke-dasharray="4 4"/>`);
    if (c.botBlush !== false && ['smile', 'grin', 'laugh'].includes(m)) fg.push(`<rect x="${fx - dx - 20}" y="${ey + 18}" width="14" height="6" rx="3" fill="#ff8fa3" opacity="0.85"/><rect x="${fx + dx + 6}" y="${ey + 18}" width="14" height="6" rx="3" fill="#ff8fa3" opacity="0.85"/>`);
    h.push(`<g clip-path="url(#sc${uid})" transform="scale(${f} 1)"><g opacity="0.35" filter="url(#glowSmall)">${fg.join('')}</g>${fg.join('')}`);
    for (let y = -sh2 / 2 + 3; y < sh2 / 2; y += 6) h.push(`<path d="M${-sw / 2} ${y} L${sw / 2} ${y}" stroke="#ffffff" stroke-width="1.2" opacity="0.06"/>`);
    h.push(`<path d="M${-sw / 2 + 10} ${-sh2 / 2 + 22} Q${-sw / 2 + 12} ${-sh2 / 2 + 8} ${-sw / 2 + 30} ${-sh2 / 2 + 7}" fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round" opacity="0.35"/></g>`);
    g.push(`<g transform="translate(${headC[0]} ${f1(headC[1])}) rotate(${f1(tilt)})">${h.join('')}</g>`);
    g.push(aF.svg);
    const tx = actor._x || 0, ty = actor._y || 0, lift = actor.lift || 0;
    const tr = `translate(${f1(tx)} ${f1(ty)}) scale(${f1(S * 1000) / 1000}) translate(0 ${f1(-lift)})`;
    let svg = `<g transform="${tr}"${actor.opacity != null ? ` opacity="${actor.opacity}"` : ''}>${g.join('')}</g>`;
    if (actor.silhouette) svg = `<g filter="url(#silhouette)">${svg}</g>`;
    const toW = (p) => [tx + p[0] * S, ty + (p[1] - lift) * S];
    const anchors = { handF: toW(aF.hand), handB: toW(aB.hand), head: toW(headC), headTop: toW([0, headC[1] - H / 2 - 40]), mouth: toW([f * 10, headC[1] + 26]), chest: toW([0, by + 30]), feet: [tx, ty], scale: S, facing: f };
    return { svg, anchors };
  }

  // ---------- the wrapper ----------
  function drawActorX(actor, t, ctx) {
    const c = Object.assign({}, CH.BASE, (ctx.cast || {})[actor.who] || {}, actor.look || {});
    if (c.kind === 'bot') return drawBot(actor, t, ctx, c);
    if (c.rig) return orig(actor, t, ctx); // v2 rig (below) draws through the hook in character.js
    const isHero = c.head === 'hero';
    const needs = isHero || c.jacket || c.hood || c.bowtie || c.headphones || c.wildHair || c.faceInk;
    if (!needs) return orig(actor, t, ctx);
    const c2 = Object.assign({}, c);
    if (isHero) { c2.head = 'iconic'; c2.tuft = false; }
    const out = orig(Object.assign({}, actor, { look: c2 }), t, ctx);
    let s = out.svg;
    try {
      // --- torso group ---
      const tm = /<g transform="rotate\([-\d.]+\) scale\(-?1 1\)"><clipPath id="tc(a\d+)">/.exec(s);
      if (tm && (c.jacket || c.hood || c.bowtie || c.headphones)) {
        const uid = tm[1]; const open = tm.index, openEnd = s.indexOf('>', open) + 1, end = groupEnd(s, open);
        const b = CH.BODY[c.body] || CH.BODY.average;
        const ox = outfitExtras(c, b, b.tw, b.th, uid);
        // the torso clip is drawn inside the group; overlays go after the torso outline (before accessories would be fine too)
        s = s.slice(0, openEnd) + ox.under + s.slice(openEnd, end) + ox.over + `<path d="${torsoD(b)}" fill="none" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>` + ox.outside + s.slice(end);
      }
      // --- head group ---
      const hm = /<g transform="translate\([-\d.]+ [-\d.]+\) rotate\([-\d.]+\) scale\(-?1 1\)">/.exec(s);
      if (hm) {
        const open = hm.index, openEnd = open + hm[0].length, end = groupEnd(s, open);
        let head = s.slice(openEnd, end);
        const um = /<clipPath id="(?:ic|hc)(a\d+)">/.exec(head); const uid = um ? um[1] : 'x';
        const ex = exprOf(actor);
        let back = '', front = '', extra = '';
        if (isHero && HAIR[c.heroHair]) { const hh = HAIR[c.heroHair](c, `hr${uid}`, uid); back = hh.back || ''; front = hh.front || ''; extra = faceExtras(c, ex); }
        if (c.wildHair) { const [rx, ry] = CH.HEAD[c.head] || CH.HEAD.round; back += wildHair(c, rx, ry, `wh${uid}`); }
        if (isHero) {
          const outline = `<circle r="80" fill="none" stroke="${INK}" stroke-width="5.5"/>`;
          const k = head.indexOf(outline);
          if (k >= 0) {
            let feat = head.slice(k + outline.length);
            if (c.faceInk) feat = feat.split(INK).join(c.faceInk);
            head = head.slice(0, k + outline.length) + front + feat + extra;
          } else head = head + front + extra;
        }
        s = s.slice(0, openEnd) + back + head + s.slice(end);
      }
    } catch (e) { console.error('character_extra: ' + e.message); return out; }
    return { svg: s, anchors: out.anchors };
  }
  function torsoD(b) { // same outline as character.js torsoPath (redrawn so overlays get a clean edge)
    const tw = b.tw, th = b.th, sh = tw / 2, hip = tw / 2 - 6 + b.belly * 0.3, belly = b.belly;
    return `M${-sh} ${-th + 12} Q${-sh} ${-th} ${-sh + 14} ${-th} L${sh - 14} ${-th} Q${sh} ${-th} ${sh} ${-th + 12} Q${sh + belly} ${-th * 0.45} ${hip} 0 L${-hip} 0 Q${-sh - belly * 0.4} ${-th * 0.45} ${-sh} ${-th + 12} Z`;
  }

  CH.drawActor = drawActorX;
  CH.HERO_HAIR = HAIR;
  CH.drawBot = drawBot;
})();

// =====================================================================================================
// RIG v2 (round 2 candidates, NOT locked): cast entry "rig": "v2" (people) or "rig": "v2bot" (robot buddy).
// Built from studied reference frames (Miko, Kiko, IFOLOGY, IFNation, DOOMPERK, Zelva, Ricks Clips):
//   - body ~2 heads tall under the head (head ~1/3 of the height), torso about as wide as the head,
//     sloped shoulders, a short visible neck
//   - tapered capsule limbs (sleeve/pants width, not sticks), round elbows/knees, cuffs, mitten hands with a thumb
//   - one even line weight in a dark navy-plum ink (not black), drawn as a single outer silhouette per part
//   - soft head gradient + cel shadow on the side away from the light, glossy highlight streaks on sleeves,
//     rim light from the set's key light (masked crescent on head and torso)
//   - small eyes set low and close (face in the lower half of the head), thin arched brows, hatched blush
//   - hair that hugs the skull: clumped fringe on the forehead, strand lines, shine band, darker underside
// Every cast field is optional; see CAST FIELDS below.
// =====================================================================================================
(function () {
  const CH = window.Character; if (!CH || !CH.RIGS) return;
  const D = Math.PI / 180;
  const f1 = (n) => Math.round(n * 10) / 10;
  const P = (p) => f1(p[0]) + ' ' + f1(p[1]);
  const dir = (deg, f) => [Math.sin(deg * D) * f, Math.cos(deg * D)];
  const add = (p, v, L) => [p[0] + v[0] * L, p[1] + v[1] * L];
  const norm = (v) => { const l = Math.hypot(v[0], v[1]) || 1e-6; return [v[0] / l, v[1] / l]; };
  const LINE = '#272238';
  const sh = (c, a) => U.shade(c, a);

  // proportions (scale-1 units; the round 1 rig had a 160px head on a 82px-wide torso and 17px stick limbs)
  const BODY2 = {
    hero: { R: 72, neckW: 18, neckL: 8, tw: 118, ww: 104, th: 120, belly: 0, a1: 56, a2: 52, l1: 68, l2: 64, armW: [31, 28, 24], legW: [34, 31, 27], hand: 14.5, hipX: 22, shoe: 1 },
    slim: { R: 70, neckW: 16, neckL: 10, tw: 104, ww: 90, th: 124, belly: 0, a1: 58, a2: 54, l1: 72, l2: 68, armW: [27, 24, 21], legW: [30, 27, 24], hand: 13.5, hipX: 18, shoe: 0.95 },
    chunky: { R: 70, neckW: 22, neckL: 4, tw: 142, ww: 150, th: 118, belly: 18, a1: 54, a2: 50, l1: 60, l2: 56, armW: [37, 33, 29], legW: [42, 38, 33], hand: 16.5, hipX: 30, shoe: 1.1 },
    big: { R: 60, neckW: 34, neckL: 2, tw: 190, ww: 168, th: 166, belly: 10, a1: 74, a2: 68, l1: 82, l2: 78, armW: [48, 42, 36], legW: [52, 46, 40], hand: 19.5, hipX: 36, shoe: 1.3 },
    kid: { R: 70, neckW: 15, neckL: 6, tw: 98, ww: 92, th: 92, belly: 4, a1: 44, a2: 42, l1: 50, l2: 48, armW: [26, 24, 21], legW: [29, 27, 24], hand: 13, hipX: 18, shoe: 0.9 },
  };

  // ---------- primitives ----------
  // tapered capsule a->b (widths wa, wb) as one closed path with round ends
  function capsule(a, b, wa, wb) {
    const d = norm([b[0] - a[0], b[1] - a[1]]); const n = [-d[1], d[0]];
    const ra = wa / 2, rb = wb / 2, k = 1.33;
    const a1 = add(a, n, ra), a2 = add(a, n, -ra), b1 = add(b, n, rb), b2 = add(b, n, -rb);
    return `M${P(a1)} L${P(b1)} C${P(add(b1, d, rb * k))} ${P(add(b2, d, rb * k))} ${P(b2)} L${P(a2)} C${P(add(a2, d, -ra * k))} ${P(add(a1, d, -ra * k))} ${P(a1)} Z`;
  }
  // one silhouette from several pieces: ink pass (fat stroke) then fills, so inner seams vanish
  function solid(pieces, col, o) {
    return pieces.map(d => `<path d="${d}" fill="${o.ink}" stroke="${o.ink}" stroke-width="${f1(o.lw * 2)}" stroke-linejoin="round"/>`).join('') +
      pieces.map(d => `<path d="${d}" fill="${col}"/>`).join('');
  }
  // two-segment limb with shading (highlight streak toward the light, cel band away from it, fold at the joint)
  function limbD(pts, ws) { const [a, j, b] = pts; return capsule(a, j, ws[0], ws[1]) + ' ' + capsule(j, b, ws[1], ws[2]); }
  function limb(pts, ws, col, o, opts = {}) {
    const [a, j, b] = pts;
    let s = solid([capsule(a, j, ws[0], ws[1]), capsule(j, b, ws[1], ws[2])].concat(opts.extra || []), col, o);
    if (o.flat) return s;
    [[a, j, ws[0], ws[1]], [j, b, ws[1], ws[2]]].forEach(([p, q, wp, wq], i) => {
      const d = norm([q[0] - p[0], q[1] - p[1]]); let n = [-d[1], d[0]]; if (n[0] * o.ls < 0) n = [-n[0], -n[1]];
      const p0 = add(p, d, i === 0 ? wp * 0.15 : 0), q0 = add(q, d, i === 1 ? -wq * 0.45 : 0);
      s += `<path d="M${P(add(p0, n, -wp * 0.3))} L${P(add(q0, n, -wq * 0.3))}" stroke="${sh(col, -0.2)}" stroke-width="${f1(Math.min(wp, wq) * 0.3)}" stroke-linecap="round" opacity="0.75"/>`;
      if (opts.gloss !== false) s += `<path d="M${P(add(add(p0, d, wp * 0.25), n, wp * 0.22))} L${P(add(add(q0, d, -wq * 0.3), n, wq * 0.22))}" stroke="${sh(col, 0.4)}" stroke-width="${f1(Math.min(wp, wq) * 0.13)}" stroke-linecap="round" opacity="0.7"/>`;
    });
    // fold crease on the inside of a bent joint
    const d1 = norm([j[0] - a[0], j[1] - a[1]]), d2 = norm([b[0] - j[0], b[1] - j[1]]);
    const cr = d1[0] * d2[1] - d1[1] * d2[0], bend = Math.acos(Math.max(-1, Math.min(1, d1[0] * d2[0] + d1[1] * d2[1]))) / D;
    if (bend > 22 && opts.fold !== false) {
      const inn = norm([d2[0] - d1[0], d2[1] - d1[1]]);
      const c0 = add(j, inn, ws[1] * 0.22);
      const t1 = add(c0, d1, -ws[1] * 0.3), t2 = add(c0, d2, ws[1] * 0.3);
      s += `<path d="M${P(t1)} Q${P(add(c0, inn, -ws[1] * 0.12))} ${P(t2)}" fill="none" stroke="${o.ink}" stroke-width="${f1(o.lw * 0.6)}" stroke-linecap="round" opacity="0.7"/>`;
    }
    return s;
  }
  // mitten hand with a thumb (Miko/Kiko style) at h, forearm direction d
  function hand(h, d, size, col, o, f, mode) {
    const ang = Math.atan2(d[1], d[0]) / D - 90;
    let ts = d[1] * f >= 0 ? 1 : -1; if (Math.abs(d[1]) < 0.15) ts = d[0] * f >= 0 ? -1 : 1;
    const g = `transform="translate(${P(h)}) rotate(${f1(ang)})"`;
    const st = `stroke="${o.ink}" stroke-width="${f1(o.lw)}" stroke-linejoin="round"`;
    if (mode === 'open') {
      // open hand: palm + four spread fingers + thumb; each finger is an ink stroke under a skin stroke (clean outline)
      const sa = Math.sin(ang * D); if (Math.abs(sa) > 0.2) ts = sa > 0 ? -1 : 1; // thumb on the upper side
      const fw = size * 0.36, fl = size * 1.05, py = size * 0.55;
      const fing = [-26, -9, 8, 25].map((a, i) => { const L = fl * [0.82, 1, 0.97, 0.78][i]; const x0 = Math.sin(a * D) * size * 0.45, y0 = py + Math.cos(a * D) * size * 0.35;
        return [x0, y0, x0 + Math.sin(a * D) * L, y0 + Math.cos(a * D) * L]; });
      const th = [ts * size * 0.62, py - size * 0.1, ts * size * 1.35, py + size * 0.55];
      const seg = (q, w, col) => `<path d="M${f1(q[0])} ${f1(q[1])} L${f1(q[2])} ${f1(q[3])}" stroke="${col}" stroke-width="${f1(w)}" stroke-linecap="round"/>`;
      let inkL = '', skinL = '';
      fing.concat([th]).forEach(q => { inkL += seg(q, fw + o.lw * 1.6, o.ink); skinL += seg(q, fw, col); });
      return `<g ${g}>${inkL}<ellipse cx="0" cy="${f1(py)}" rx="${f1(size * 0.8)}" ry="${f1(size * 0.72)}" fill="${col}" ${st}/>${skinL}</g>`;
    }
    if (mode === 'fist' || mode === 'ball') return `<g ${g}><circle cx="0" cy="${f1(size * 0.45)}" r="${f1(size)}" fill="${col}" ${st}/><path d="M${f1(-size * 0.5)} ${f1(size * 0.9)} q${f1(size * 0.5)} ${f1(size * 0.25)} ${f1(size)} 0" fill="none" stroke="${o.ink}" stroke-width="${f1(o.lw * 0.55)}" stroke-linecap="round" opacity="0.6"/></g>`;
    return `<g ${g}>` +
      `<ellipse cx="0" cy="${f1(size * 0.6)}" rx="${f1(size * 0.92)}" ry="${f1(size * 1.12)}" fill="${col}" ${st}/>` +
      `<ellipse cx="${f1(ts * size * 0.8)}" cy="${f1(size * 0.3)}" rx="${f1(size * 0.36)}" ry="${f1(size * 0.62)}" transform="rotate(${f1(-ts * 28)} ${f1(ts * size * 0.8)} ${f1(size * 0.3)})" fill="${col}" ${st}/>` +
      `<path d="M${f1(-ts * size * 0.55)} ${f1(size * 1.15)} q${f1(ts * size * 0.3)} ${f1(size * 0.3)} ${f1(ts * size * 0.75)} ${f1(size * 0.1)}" fill="none" stroke="${o.ink}" stroke-width="${f1(o.lw * 0.5)}" stroke-linecap="round" opacity="0.5"/>` +
      `</g>`;
  }
  // chunky sneaker / boot; ankle at p, toe toward facing, sole bottom 12*sc below p
  function shoe(p, f, sc, c, o, rot, back) {
    const col = back ? sh(c.shoes, -0.12) : c.shoes, sole = back ? sh(c.sole || '#f4f1ea', -0.1) : (c.sole || '#f4f1ea');
    const st = `stroke="${o.ink}" stroke-width="${f1(o.lw / sc)}" stroke-linejoin="round"`;
    let s = `<g transform="translate(${P(p)}) rotate(${f1(rot * f)}) scale(${f1(f * sc * 100) / 100} ${sc})">`;
    if (c.shoeStyle === 'bare') { // bare foot: low flat foot, toes toward facing, no sole, a shade under the skin tone
      s += `<path d="M-12 -12 Q-15 2 -12 8 L26 8 Q34 8 34 3 Q34 -3 26 -5 Q14 -7 6 -13 Z" fill="${col}" ${st}/>`;
      s += `<path d="M27 -4 Q30 1 28 7 M22 -5 Q25 1 23 8 M17 -6 Q20 1 18 8" fill="none" stroke="${o.ink}" stroke-width="${f1(o.lw * 0.4 / sc)}" stroke-linecap="round" opacity="0.55"/>`;
    } else if (c.shoeStyle === 'oval') { // small rounded shoe (reads from the front and the side)
      s += `<path d="M-13 1 C-13 -8 -6 -10 5 -10 C17 -10 24 -6 24 1 C24 7 18 9 5 9 C-8 9 -13 7 -13 1 Z" fill="${col}" ${st}/><path d="M-8 -5 Q2 -8 12 -6" fill="none" stroke="#ffffff" stroke-width="${f1(2.4 / sc)}" stroke-linecap="round" opacity="0.7"/>`;
      if (c.sole) s += `<path d="M-13 2.5 L24 2.5 C24 7 18 9 5 9 C-8 9 -13 7 -13 2.5 Z" fill="${sole}" ${st}/>`;
    } else if (c.shoeStyle === 'chunky') { // chunky work boot: tall laced shaft, round toe cap, thick lugged sole
      const dk = sh(col, -0.32);
      s += `<path d="M-13 -26 L-13 2 L28 2 Q38 2 38 -6 Q38 -14 26 -15 L12 -16 L12 -26 Q0 -29 -13 -26 Z" fill="${col}" ${st}/>`;
      s += `<path d="M14 -15 Q30 -16 36 -9 Q38 -2 30 0 L16 0 Z" fill="${sh(col, 0.12)}" stroke="none"/>`;
      s += `<path d="M-15 1 L40 1 Q42 1 42 5 L42 9 Q42 12 39 12 L-13 12 Q-16 12 -16 9 L-16 4 Q-16 1 -15 1 Z" fill="${dk}" ${st}/>`;
      s += `<path d="M-10 12 l0 -3 M-2 12 l0 -3 M6 12 l0 -3 M14 12 l0 -3 M22 12 l0 -3 M30 12 l0 -3" stroke="${o.ink}" stroke-width="${f1(1.6 / sc)}"/>`;
      s += `<path d="M-6 -22 L8 -18 M-6 -16 L9 -12 M-6 -10 L11 -6 M8 -22 L-5 -18 M9 -16 L-5 -12" stroke="${c.laces || '#f2e4c4'}" stroke-width="${f1(2.2 / sc)}" stroke-linecap="round"/>`;
      s += `<path d="M-13 -26 Q0 -29 12 -26 L12 -22 Q0 -25 -13 -22 Z" fill="${dk}" ${st}/>`;
    } else if (c.shoeStyle === 'boot') {
      s += `<path d="M-14 -22 L-14 6 L32 6 Q38 6 38 0 Q37 -9 24 -10 L10 -12 L10 -22 Z" fill="${col}" ${st}/><path d="M-16 4 L39 4 L39 12 L-16 12 Z" fill="${sh(col, -0.3)}" ${st}/>`;
    } else {
      s += `<path d="M-13 -13 Q-15 2 -13 6 L29 6 Q37 6 36 -1 Q35 -9 23 -10 Q13 -11 7 -17 L-7 -17 Q-13 -17 -13 -13 Z" fill="${col}" ${st}/>`;
      s += `<path d="M-15 3 L37 3 Q40 3 39.5 7 Q39 12 33 12 L-11 12 Q-16 12 -15.5 7.5 Z" fill="${sole}" ${st}/>`;
      s += `<path d="M2 -12 L10 -7 M7 -14 L15 -9" stroke="${o.ink}" stroke-width="${f1(o.lw * 0.5 / sc)}" stroke-linecap="round" opacity="0.7"/>`;
      if (c.shoeStripe) s += `<path d="M-4 -2 Q10 -8 22 -2" fill="none" stroke="${c.shoeStripe}" stroke-width="3.5" stroke-linecap="round"/>`;
    }
    return s + `</g>`;
  }
  // rim light: crescent of `col` on the light side of shape d (mask = shape minus shifted shape)
  function rim(d, id, col, dx, dy, op, tf) {
    return `<mask id="${id}"><path d="${d}" fill="#fff"${tf || ''}/><path d="${d}" fill="#000" transform="${tf ? tf.replace(/^ transform="|"$/g, '') + ' ' : ''}translate(${f1(dx)} ${f1(dy)})"/></mask><path d="${d}" fill="${col}" opacity="${op}" mask="url(#${id})"${tf || ''}/>`;
  }

  // ---------- hair (round head R, face toward +x, crown at y=-R) ----------
  // every style returns {back, front}; front is drawn after the face (fringe over the forehead)
  function hairPaint(d, c, id, o, opt = {}) {
    const base = c.hair, dk = sh(base, -0.35), lt = c.hairLight || sh(base, 0.35);
    let s = `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${dk}"/>`;
    s += `<g clip-path="url(#${id})"><path d="${d}" fill="${base}" transform="translate(${(opt.shift || [3, -7]).join(' ')})"/>`;
    (opt.lines || []).forEach(l => { s += `<path d="${l}" fill="none" stroke="${dk}" stroke-width="2.6" stroke-linecap="round"/>`; });
    if (opt.shine) s += `<path d="${opt.shine}" fill="none" stroke="${lt}" stroke-width="${opt.shineW || 6}" stroke-linecap="round" opacity="0.85"/>`;
    if (c.hairStreak && opt.streak) s += `<path d="${opt.streak}" fill="none" stroke="${c.hairStreak}" stroke-width="11" stroke-linecap="round"/>`;
    if (o.rimCol) s += `<path d="${d}" fill="none" stroke="${o.rimCol}" stroke-width="7" opacity="0.22" transform="translate(${f1(-o.lsl * 3)} 2)"/>`;
    s += `</g><path d="${d}" fill="none" stroke="${o.ink}" stroke-width="${f1(o.lw)}" stroke-linejoin="round"/>`;
    return s;
  }
  const HAIR2 = {
    // messy chestnut mop: clumped fringe falling to the brows, sideburn, one cowlick lock (real-hair take on a tuft)
    mop: (c, id, o, R) => {
      const d = `M-${R + 4} 10 C-${R + 14} -36 -${R - 8} -${R + 18} -14 -${R + 16} C10 -${R + 30} 30 -${R + 22} 44 -${R + 12} C${R - 4} -${R + 6} ${R + 12} -52 ${R + 6} -18 L${R - 6} -30 L${R - 12} -12 L${R - 22} -32 L${R - 34} -16 L${R - 42} -36 L${R - 56} -20 L${R - 62} -42 L${R - 78} -28 L${R - 84} -46 Q-${R - 46} -42 -${R - 26} -24 L-${R - 18} -2 L-${R - 6} 18 Z`;
      const lock = `M8 -${R + 14} C4 -${R + 40} 30 -${R + 50} 44 -${R + 36} C34 -${R + 40} 20 -${R + 32} 26 -${R + 14} Z`;
      return { front: hairPaint(lock, c, id + 'l', o, { shift: [2, -4] }) + hairPaint(d, c, id, o, {
        lines: [`M-30 -${R + 6} Q10 -${R + 14} 52 -${R - 4}`, `M-50 -${R - 12} Q-10 -${R + 2} 40 -${R - 22}`, `M${R - 30} -${R - 10} Q${R - 6} -${R - 28} ${R + 2} -36`],
        shine: `M-36 -${R + 2} Q0 -${R + 14} 34 -${R + 2}`, streak: `M${R - 20} -${R} Q${R} -${R - 30} ${R - 4} -30` }) };
    },
    // soft anime spikes swept back (kept within ~30px of the skull so it reads as hair, not a crown)
    sweep: (c, id, o, R) => {
      const d = `M-${R + 2} 18 L-${R + 26} -10 L-${R + 4} -18 L-${R + 34} -46 L-${R - 4} -50 L-${R + 18} -84 L-${R - 26} -80 L-${R - 20} -${R + 34} L-22 -${R + 6} L-4 -${R + 34} L20 -${R + 6} L40 -${R + 24} L48 -${R + 2} Q${R + 6} -${R - 6} ${R + 8} -26 L${R - 4} -30 L${R - 8} -14 L${R - 20} -38 L${R - 34} -22 L${R - 40} -44 L${R - 58} -30 L${R - 64} -50 Q-${R - 40} -44 -${R - 22} -26 L-${R - 14} -4 L-${R - 6} 20 Z`;
      return { front: hairPaint(d, c, id, o, {
        lines: [`M-10 -${R} L-${R + 4} -60`, `M20 -${R + 2} L-${R - 10} -${R + 14}`, `M${R - 30} -${R - 10} L-20 -${R + 18}`],
        shine: `M-40 -${R - 4} Q-6 -${R + 10} 30 -${R - 2}`, streak: `M${R - 18} -${R - 8} L${R - 4} -34` }) };
    },
    // tall curly top, faded sides (curl clumps drawn as one scalloped silhouette with inner curl strokes)
    curls: (c, id, o, R) => {
      const cx = 2, cy = -R * 0.52, rx = R + 14, ry = R * 0.74; const pts = [];
      const n = 12; for (let i = 0; i <= n; i++) { const a = (172 + i / n * 196) * D; pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); }
      let d = `M-${R - 4} 6 Q-${R + 6} -10 ${P(pts[0])}`;
      for (let i = 1; i < pts.length; i++) { const m = [(pts[i - 1][0] + pts[i][0]) / 2, (pts[i - 1][1] + pts[i][1]) / 2]; const out = norm([m[0] - cx, (m[1] - cy) * 0.8]); d += ` Q${P(add(m, out, 15))} ${P(pts[i])}`; }
      d += ` Q${R - 2} -${R * 0.3} ${R - 10} -${R * 0.34} Q${R - 22} -${R * 0.28} ${R - 30} -${R * 0.4} Q${R - 42} -${R * 0.3} ${R - 54} -${R * 0.42} Q${R - 68} -${R * 0.32} ${R - 80} -${R * 0.42} Q-${R - 44} -${R * 0.3} -${R - 28} -${R * 0.12} Q-${R - 18} -2 -${R - 14} 10 Z`;
      const fade = `<path d="M-${R - 1} 10 Q-${R + 1} -26 -${R - 16} -${R * 0.6} L-${R - 30} -${R * 0.42} Q-${R - 18} -12 -${R - 16} 14 Z" fill="${c.hair}" opacity="0.32"/>`;
      let curls = '';
      for (let i = 1; i < pts.length; i++) { const m = [(pts[i - 1][0] + pts[i][0]) / 2, (pts[i - 1][1] + pts[i][1]) / 2]; const p = add(m, norm([m[0] - cx, m[1] - cy]), -4); curls += ` M${P(add(p, [1, 0], -6))} q6 -8 12 0`; }
      [[-36, -R * 0.62], [-8, -R * 0.74], [22, -R * 0.66], [48, -R * 0.56], [-22, -R * 0.46], [10, -R * 0.5], [36, -R * 0.42]].forEach(([x, y]) => { curls += ` M${f1(x - 6)} ${f1(y)} q6 -9 12 0 q-2 6 -8 3`; });
      return { front: fade + hairPaint(d, c, id, o, { lines: [curls], shine: `M-30 -${f1(R * 1.1)} Q0 -${f1(R * 1.24)} 30 -${f1(R * 1.1)}`, shineW: 5 }) };
    },
    // asymmetric long fringe falling over the far eye, longer at the nape (with optional streak)
    curtain: (c, id, o, R) => {
      const d = `M-${R + 4} 34 C-${R + 16} -20 -${R - 4} -${R + 18} 4 -${R + 16} C${R - 4} -${R + 14} ${R + 14} -50 ${R + 8} -4 L${R - 4} -22 L${R - 12} -2 Q${R - 22} -24 ${R - 32} -32 L${R - 40} -8 Q${R - 50} -28 ${R - 62} -36 L${R - 74} -6 Q${R - 84} -30 -${R - 52} -32 Q-${R - 32} -22 -${R - 24} 6 L-${R - 18} -4 L-${R - 12} 30 L-${R - 4} 22 L-${R} 44 Z`;
      const back = `<path d="M-${R + 2} 0 Q-${R + 14} 46 -${R - 12} 66 L-${R - 26} 36 Z" fill="${sh(c.hair, -0.35)}" stroke="${o.ink}" stroke-width="${o.lw}" stroke-linejoin="round"/>`;
      return { back, front: hairPaint(d, c, id, o, { lines: [`M-10 -${R + 10} Q${R - 30} -${R - 6} ${R - 4} -16`, `M-30 -${R + 2} Q-${R - 14} -40 -${R - 18} 20`, `M20 -${R + 12} Q${R} -${R + 2} ${R + 4} -30`], shine: `M-40 -${R - 2} Q0 -${R + 14} 40 -${R - 2}`, streak: `M${R - 20} -${R + 2} Q${R + 6} -50 ${R - 2} -10` }) };
    },
    // ginger shag for a caricature head (Zelva-like strand locks)
    shag: (c, id, o, R) => {
      const d = `M-${R + 6} 20 L-${R + 16} -6 L-${R + 4} -14 L-${R + 18} -40 L-${R} -44 Q-${R - 6} -${R + 14} -10 -${R + 14} Q${R - 10} -${R + 18} ${R + 6} -40 L${R} -30 L${R - 8} -16 L${R - 16} -36 L${R - 26} -20 L${R - 36} -40 L${R - 48} -24 L${R - 56} -44 L${R - 70} -30 L${R - 78} -46 Q-${R - 40} -36 -${R - 22} -20 L-${R - 16} 0 L-${R - 4} 22 Z`;
      return { front: hairPaint(d, c, id, o, { lines: [`M-20 -${R + 8} L-${R} -30`, `M10 -${R + 10} L-${R + 4} -8`, `M30 -${R + 8} L${R - 30} -34`, `M${R - 20} -${R - 10} L${R - 6} -34`], shine: `M-30 -${R + 4} Q0 -${R + 14} 30 -${R + 4}`, shineW: 5 }) };
    },
    // two puffs + short edges
    puffs: (c, id, o, R) => {
      const puff = (cx, cy, r) => { const n = 9, pts = []; for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI + 0.3; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } let d = `M${P(pts[0])}`; for (let i = 1; i <= n; i++) { const p0 = pts[i - 1], p1 = pts[i % n]; const m = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2]; d += ` Q${P(add(m, norm([m[0] - cx, m[1] - cy]), r * 0.3))} ${P(p1)}`; } return d + ' Z'; };
      const cap = `M-${R + 2} 6 C-${R + 6} -40 -${R - 14} -${R + 8} 0 -${R + 8} C${R - 10} -${R + 8} ${R + 6} -44 ${R + 4} -12 Q${R - 14} -40 ${R - 36} -44 Q${R - 60} -50 ${R - 80} -40 Q-${R - 34} -30 -${R - 20} -8 L-${R - 10} 10 Z`;
      return { back: hairPaint(puff(-R * 0.58, -R * 0.9, 30), c, id + 'a', o, { shine: `M${-R * 0.62 - 16} ${-R * 0.92 - 18} q16 -10 30 0`, lines: [`M${-R * 0.62 - 14} ${-R * 0.92} q8 -8 16 0 M${-R * 0.62 + 4} ${-R * 0.92 + 14} q8 -8 16 0`] }),
        front: hairPaint(puff(R * 0.3, -R * 1.06, 27), c, id + 'b', o, { shine: `M${R * 0.42 - 14} ${-R * 1.02 - 16} q14 -9 26 0`, lines: [`M${R * 0.42 - 10} ${-R * 1.02 + 4} q8 -8 16 0`] }) + hairPaint(cap, c, id, o, { lines: [`M-30 -${R + 2} Q10 -${R + 4} 40 -${R - 10}`], shine: `M-26 -${R} Q0 -${R + 8} 26 -${R}` }) };
    },
    // close buzz with a hairline (for hats/beanies or bald-ish caricatures)
    buzz: (c, id, o, R) => {
      const d = `M-${R + 1} 4 C-${R + 4} -40 -${R - 14} -${R + 4} 0 -${R + 4} C${R - 12} -${R + 4} ${R + 4} -46 ${R + 2} -24 Q${R - 20} -40 ${R - 44} -40 Q-${R - 40} -36 -${R - 22} -14 Z`;
      return { front: hairPaint(d, c, id, o, { shine: `M-30 -${R - 4} Q0 -${R + 4} 30 -${R - 4}`, shineW: 4 }) };
    },
    // smooth bowl cap hugging the skull with a soft side-parted fringe (Miko/Kiko side-character construction)
    cap: (c, id, o, R) => {
      const d = `M-${R + 2} 8 C-${R + 5} -${R * 0.9} -${R * 0.5} -${R + 6} 4 -${R + 6} C${R * 0.66} -${R + 6} ${R + 5} -${R * 0.78} ${R + 2} -6 Q${R - 4} -${R * 0.36} ${R * 0.62} -${R * 0.46} Q${R * 0.1} -${R * 0.6} -${R * 0.34} -${R * 0.42} Q-${R * 0.7} -${R * 0.3} -${R * 0.86} -4 Q-${R * 0.94} 4 -${R + 2} 8 Z`;
      return { front: hairPaint(d, c, id, o, { lines: [`M-${f1(R * 0.1)} -${f1(R * 0.98)} Q${f1(R * 0.2)} -${f1(R * 0.7)} ${f1(R * 0.5)} -${f1(R * 0.5)}`] }) };
    },
    // bald round head with a single springy flick of hair on top (signature silhouette, readable at any size)
    flick: (c, id, o, R) => {
      const d = `M-4 -${R - 2} C-10 -${R + 18} 6 -${R + 30} 20 -${R + 26} C10 -${R + 22} 4 -${R + 14} 8 -${R - 2} Z`;
      return { front: hairPaint(d, c, id, o, {}) };
    },
    // side-swept wave: smooth cap + one big lock rising off the crown and curling toward the face (signature silhouette)
    wave: (c, id, o, R) => {
      const k = (v) => f1(v * R);
      const d = `M${k(-1.04)} ${k(0.12)} C${k(-1.08)} ${k(-0.9)} ${k(-0.42)} ${k(-1.12)} ${k(0.18)} ${k(-1.1)} C${k(0.78)} ${k(-1.06)} ${k(1.14)} ${k(-0.62)} ${k(1.12)} ${k(-0.38)} Q${k(0.92)} ${k(-0.5)} ${k(0.72)} ${k(-0.4)} Q${k(0.3)} ${k(-0.62)} ${k(-0.2)} ${k(-0.36)} Q${k(-0.66)} ${k(-0.18)} ${k(-0.84)} ${k(0.06)} Q${k(-0.94)} ${k(0.14)} ${k(-1.04)} ${k(0.12)} Z`;
      const lock = `M${k(-0.3)} ${k(-1.02)} C${k(-0.1)} ${k(-1.4)} ${k(0.74)} ${k(-1.38)} ${k(1.04)} ${k(-1.0)} C${k(1.16)} ${k(-0.86)} ${k(1.12)} ${k(-0.66)} ${k(0.98)} ${k(-0.62)} C${k(0.94)} ${k(-0.86)} ${k(0.64)} ${k(-1.08)} ${k(0.28)} ${k(-1.04)} Z`;
      return { front: hairPaint(d, c, id, o, { lines: [`M${k(-0.5)} ${k(-0.9)} Q${k(0.2)} ${k(-0.98)} ${k(0.86)} ${k(-0.6)}`] }) + hairPaint(lock, c, id + 'w', o, { shift: [2, -4], lines: [`M${k(0.0)} ${k(-1.12)} Q${k(0.6)} ${k(-1.26)} ${k(0.98)} ${k(-0.84)}`] }) };
    },
    // three soft spikes on the crown over a short fringe
    spikes3: (c, id, o, R) => {
      const k = (v) => f1(v * R);
      const d = `M${k(-1.04)} ${k(0.1)} C${k(-1.1)} ${k(-0.5)} ${k(-0.92)} ${k(-0.8)} ${k(-0.74)} ${k(-0.9)} L${k(-0.62)} ${k(-1.38)} L${k(-0.28)} ${k(-1.02)} L${k(0.06)} ${k(-1.48)} L${k(0.32)} ${k(-1.04)} L${k(0.78)} ${k(-1.3)} L${k(0.74)} ${k(-0.86)} C${k(1.0)} ${k(-0.72)} ${k(1.1)} ${k(-0.46)} ${k(1.08)} ${k(-0.2)} Q${k(0.86)} ${k(-0.42)} ${k(0.64)} ${k(-0.36)} L${k(0.5)} ${k(-0.5)} L${k(0.34)} ${k(-0.34)} L${k(0.14)} ${k(-0.5)} Q${k(-0.3)} ${k(-0.42)} ${k(-0.6)} ${k(-0.2)} Q${k(-0.84)} ${k(-0.02)} ${k(-1.04)} ${k(0.1)} Z`;
      return { front: hairPaint(d, c, id, o, { lines: [`M${k(-0.5)} ${k(-0.92)} L${k(-0.3)} ${k(-0.72)}`, `M${k(0.1)} ${k(-1.1)} L${k(0.16)} ${k(-0.8)}`, `M${k(0.6)} ${k(-0.98)} L${k(0.5)} ${k(-0.72)}`] }) };
    },
    // long hair: smooth cap with a centre-ish part, hanging down past the jaw at the back
    long: (c, id, o, R) => {
      const k = (v) => f1(v * R);
      const back = `M${k(-1.08)} ${k(-0.3)} C${k(-1.2)} ${k(0.5)} ${k(-1.12)} ${k(1.05)} ${k(-0.9)} ${k(1.25)} L${k(0.9)} ${k(1.25)} C${k(1.12)} ${k(1.05)} ${k(1.2)} ${k(0.5)} ${k(1.08)} ${k(-0.3)} Z`;
      const d = `M${k(-1.06)} ${k(0.5)} C${k(-1.14)} ${k(-0.7)} ${k(-0.6)} ${k(-1.12)} ${k(0.06)} ${k(-1.1)} C${k(0.7)} ${k(-1.1)} ${k(1.14)} ${k(-0.7)} ${k(1.06)} ${k(0.5)} C${k(0.96)} ${k(0.2)} ${k(0.9)} ${k(-0.3)} ${k(0.7)} ${k(-0.5)} C${k(0.5)} ${k(-0.66)} ${k(0.2)} ${k(-0.6)} ${k(0.04)} ${k(-0.8)} C${k(-0.2)} ${k(-0.5)} ${k(-0.6)} ${k(-0.56)} ${k(-0.8)} ${k(-0.36)} C${k(-0.92)} ${k(-0.1)} ${k(-0.96)} ${k(0.2)} ${k(-1.06)} ${k(0.5)} Z`;
      return { back: hairPaint(back, Object.assign({}, c, { hair: sh(c.hair, -0.12) }), id + 'b', o, {}), front: hairPaint(d, c, id, o, { lines: [`M${k(0.04)} ${k(-0.8)} Q${k(-0.3)} ${k(-0.98)} ${k(-0.7)} ${k(-0.8)}`], shine: `M${k(-0.5)} ${k(-0.92)} Q${k(0)} ${k(-1.04)} ${k(0.5)} ${k(-0.92)}` }) };
    },
    // crush 2026-12-13 (owner: the long hair sat on her neck like a block): two styles that leave the neck clear.
    // bob: hair to the jaw, ends curling out a little, nothing below the chin
    bob: (c, id, o, R) => {
      const k = (v) => f1(v * R);   // smooth from the crown (2026-12-13: starting at the temples left a step)
      const back = `M${k(0)} ${k(-1.1)} C${k(-0.72)} ${k(-1.1)} ${k(-1.1)} ${k(-0.68)} ${k(-1.12)} ${k(0.05)} C${k(-1.14)} ${k(0.5)} ${k(-1.14)} ${k(0.78)} ${k(-1.02)} ${k(0.92)} Q${k(-0.9)} ${k(1.0)} ${k(-0.74)} ${k(0.86)} L${k(0.74)} ${k(0.86)} Q${k(0.9)} ${k(1.0)} ${k(1.02)} ${k(0.92)} C${k(1.14)} ${k(0.78)} ${k(1.14)} ${k(0.5)} ${k(1.12)} ${k(0.05)} C${k(1.1)} ${k(-0.68)} ${k(0.72)} ${k(-1.1)} ${k(0)} ${k(-1.1)} Z`;
      return Object.assign(HAIR2.long(c, id, o, R), { back: hairPaint(back, Object.assign({}, c, { hair: sh(c.hair, -0.12) }), id + 'b', o, {}) });
    },
    // sideLong: long hair that falls past the shoulders only at the two sides of the face; the neck stays clear between them
    sideLong: (c, id, o, R) => {
      const k = (v) => f1(v * R);
      const back = `M${k(-1.08)} ${k(-0.3)} C${k(-1.2)} ${k(0.5)} ${k(-1.16)} ${k(1.05)} ${k(-1.0)} ${k(1.4)} Q${k(-0.86)} ${k(1.5)} ${k(-0.7)} ${k(1.36)} C${k(-0.7)} ${k(1.0)} ${k(-0.66)} ${k(0.86)} ${k(-0.5)} ${k(0.8)} L${k(0.5)} ${k(0.8)} C${k(0.66)} ${k(0.86)} ${k(0.7)} ${k(1.0)} ${k(0.7)} ${k(1.36)} Q${k(0.86)} ${k(1.5)} ${k(1.0)} ${k(1.4)} C${k(1.16)} ${k(1.05)} ${k(1.2)} ${k(0.5)} ${k(1.08)} ${k(-0.3)} Z`;
      return Object.assign(HAIR2.long(c, id, o, R), { back: hairPaint(back, Object.assign({}, c, { hair: sh(c.hair, -0.12) }), id + 'b', o, {}) });
    },
    // long2 (owner 2026-12-13, Nia: "before style is good, just her neck is not visible and the hair is not smooth, something
    // bulging out"): the long look, but the back hair is ONE smooth curve from the crown (the old back started at the temples
    // and stuck out past the fringe as a step), and it hangs only at the two sides so the neck shows between them
    long2: (c, id, o, R) => {
      const k = (v) => f1(v * R);
      const back = `M${k(0)} ${k(-1.1)} C${k(-0.72)} ${k(-1.1)} ${k(-1.1)} ${k(-0.68)} ${k(-1.1)} ${k(0.05)} C${k(-1.1)} ${k(0.62)} ${k(-1.08)} ${k(1.02)} ${k(-0.9)} ${k(1.25)} L${k(0.9)} ${k(1.25)} C${k(1.08)} ${k(1.02)} ${k(1.1)} ${k(0.62)} ${k(1.1)} ${k(0.05)} C${k(1.1)} ${k(-0.68)} ${k(0.72)} ${k(-1.1)} ${k(0)} ${k(-1.1)} Z`;
      return Object.assign(HAIR2.long(c, id, o, R), { back: hairPaint(back, Object.assign({}, c, { hair: sh(c.hair, -0.12) }), id + 'b', o, {}), underNeck: true });   // underNeck: the rig draws this behind the neck (the neck shows in front of the hair)
    },
    // ---- girls' hair (owner 2026-12-13 "give samples of hair"; styles taken from animeStudio's look list, drawn 2D in our
    // style; every one keeps the neck in front of the hair (underNeck) and one smooth outline from the crown) ----
    // the smooth back cap from the crown, down to y0 at the sides (shared)
    // braids: hair to the ears, two plaits hanging over the front of the shoulders, ties at the ends (c.accent)
    braids: (c, id, o, R) => {
      const k = (v) => f1(v * R), base = HAIR2.long(c, id, o, R), tie = c.accent && c.accent !== '#ffd166' ? c.accent : '#e98aa8';
      const cap = `M${k(0)} ${k(-1.1)} C${k(-0.72)} ${k(-1.1)} ${k(-1.1)} ${k(-0.68)} ${k(-1.1)} ${k(0.05)} C${k(-1.1)} ${k(0.4)} ${k(-1.02)} ${k(0.62)} ${k(-0.86)} ${k(0.7)} L${k(0.86)} ${k(0.7)} C${k(1.02)} ${k(0.62)} ${k(1.1)} ${k(0.4)} ${k(1.1)} ${k(0.05)} C${k(1.1)} ${k(-0.68)} ${k(0.72)} ${k(-1.1)} ${k(0)} ${k(-1.1)} Z`;
      const plait = (x) => [0, 1, 2, 3].map(i => { const y = 0.62 + i * 0.27, w = 0.17 - i * 0.012; return `M${k(x - w)} ${k(y)} Q${k(x - w - 0.03)} ${k(y + 0.15)} ${k(x)} ${k(y + 0.3)} Q${k(x + w + 0.03)} ${k(y + 0.15)} ${k(x + w)} ${k(y)} Q${k(x)} ${k(y - 0.07)} ${k(x - w)} ${k(y)} Z`; }).join(' ');
      const pl = plait(-0.92) + ' ' + plait(0.92);
      const ties = [-0.92, 0.92].map(x => `<ellipse cx="${k(x)}" cy="${k(1.72)}" rx="${k(0.1)}" ry="${k(0.06)}" fill="${tie}" stroke="${o.ink}" stroke-width="${f1(o.lw * 0.7)}"/><path d="M${k(x - 0.07)} ${k(1.76)} L${k(x - 0.1)} ${k(1.9)} M${k(x + 0.07)} ${k(1.76)} L${k(x + 0.1)} ${k(1.9)}" stroke="${o.ink}" stroke-width="${f1(o.lw * 0.8)}" stroke-linecap="round"/>`).join('');
      return { back: hairPaint(cap, Object.assign({}, c, { hair: sh(c.hair, -0.12) }), id + 'b', o, {}), underNeck: true, front: base.front + hairPaint(pl, c, id + 'p', o, { shift: [2, -3] }) + ties };
    },
    // twintails: two tails tied high at the sides, swinging out and down past the shoulders
    twintails: (c, id, o, R) => {
      const k = (v) => f1(v * R), base = HAIR2.long(c, id, o, R), tie = c.accent && c.accent !== '#ffd166' ? c.accent : '#e98aa8';
      const cap = `M${k(0)} ${k(-1.1)} C${k(-0.72)} ${k(-1.1)} ${k(-1.1)} ${k(-0.68)} ${k(-1.1)} ${k(0.05)} C${k(-1.08)} ${k(0.4)} ${k(-0.98)} ${k(0.6)} ${k(-0.84)} ${k(0.66)} L${k(0.84)} ${k(0.66)} C${k(0.98)} ${k(0.6)} ${k(1.08)} ${k(0.4)} ${k(1.1)} ${k(0.05)} C${k(1.1)} ${k(-0.68)} ${k(0.72)} ${k(-1.1)} ${k(0)} ${k(-1.1)} Z`;
      const tail = (s2) => `M${k(s2 * 0.92)} ${k(-0.62)} C${k(s2 * 1.5)} ${k(-0.6)} ${k(s2 * 1.62)} ${k(0.3)} ${k(s2 * 1.46)} ${k(1.15)} Q${k(s2 * 1.4)} ${k(1.35)} ${k(s2 * 1.3)} ${k(1.2)} C${k(s2 * 1.32)} ${k(0.5)} ${k(s2 * 1.2)} ${k(-0.15)} ${k(s2 * 0.96)} ${k(-0.36)} Z`;
      const ties = [-1, 1].map(s2 => `<circle cx="${k(s2 * 0.98)}" cy="${k(-0.5)}" r="${k(0.11)}" fill="${tie}" stroke="${o.ink}" stroke-width="${f1(o.lw * 0.7)}"/>`).join('');
      return { back: hairPaint(tail(-1) + ' ' + tail(1), c, id + 't', o, { shine: `M${k(-1.4)} ${k(-0.2)} Q${k(-1.5)} ${k(0.3)} ${k(-1.42)} ${k(0.8)}` }) + hairPaint(cap, Object.assign({}, c, { hair: sh(c.hair, -0.12) }), id + 'b', o, {}), underNeck: true, front: base.front + ties };
    },
    // curlyLong (animeStudio "perm"): long hair in soft round curls, the outline a row of bumps
    curlyLong: (c, id, o, R) => {
      const k = (v) => f1(v * R), base = HAIR2.long(c, id, o, R);
      // a bumpy side from the crown round to the bottom: n round curls between two points
      const bumps = (pts) => { let d = `M${k(pts[0][0])} ${k(pts[0][1])}`; for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], mx = (x0 + x1) / 2, my = (y0 + y1) / 2, nx = -(y1 - y0), ny = x1 - x0, L = Math.hypot(nx, ny) || 1; d += ` Q${k(mx + nx / L * 0.12)} ${k(my + ny / L * 0.12)} ${k(x1)} ${k(y1)}`; } return d; };
      const L = [[0, -1.16], [-0.5, -1.08], [-0.92, -0.8], [-1.16, -0.36], [-1.24, 0.12], [-1.24, 0.6], [-1.14, 1.04], [-0.92, 1.3]];
      const Rt = L.map(([x, y]) => [-x, y]).reverse();
      const d = bumps(L) + ` L${k(0.92)} ${k(1.3)} ` + bumps(Rt).replace(/^M[^Q]*/, '') + ' Z';
      return { back: hairPaint(d, Object.assign({}, c, { hair: sh(c.hair, -0.12) }), id + 'b', o, {}), underNeck: true, front: base.front };
    },
    // sidePony: hair swept into a low ponytail that falls forward over the near shoulder
    sidePony: (c, id, o, R) => {
      const k = (v) => f1(v * R), base = HAIR2.long(c, id, o, R), tie = c.accent && c.accent !== '#ffd166' ? c.accent : '#e98aa8';
      const cap = `M${k(0)} ${k(-1.1)} C${k(-0.72)} ${k(-1.1)} ${k(-1.1)} ${k(-0.68)} ${k(-1.1)} ${k(0.05)} C${k(-1.08)} ${k(0.4)} ${k(-0.98)} ${k(0.6)} ${k(-0.84)} ${k(0.66)} L${k(0.84)} ${k(0.66)} C${k(0.98)} ${k(0.6)} ${k(1.08)} ${k(0.4)} ${k(1.1)} ${k(0.05)} C${k(1.1)} ${k(-0.68)} ${k(0.72)} ${k(-1.1)} ${k(0)} ${k(-1.1)} Z`;
      const tail = `M${k(0.62)} ${k(0.66)} C${k(1.22)} ${k(0.74)} ${k(1.34)} ${k(1.3)} ${k(1.1)} ${k(1.9)} Q${k(0.98)} ${k(2.06)} ${k(0.86)} ${k(1.86)} C${k(0.86)} ${k(1.4)} ${k(0.78)} ${k(1.08)} ${k(0.5)} ${k(0.92)} Z`;
      return { back: hairPaint(cap, Object.assign({}, c, { hair: sh(c.hair, -0.12) }), id + 'b', o, {}), underNeck: true,
        front: base.front + hairPaint(tail, c, id + 's', o, { shine: `M${k(1.0)} ${k(1.0)} Q${k(1.08)} ${k(1.3)} ${k(1.0)} ${k(1.6)}` }) + `<ellipse cx="${k(0.76)}" cy="${k(0.84)}" rx="${k(0.12)}" ry="${k(0.08)}" fill="${tie}" stroke="${o.ink}" stroke-width="${f1(o.lw * 0.7)}"/>` };
    },
    // bangs: long hair (long2's back) with a straight-cut fringe across the forehead
    bangs: (c, id, o, R) => {
      const k = (v) => f1(v * R);
      const d = `M${k(-1.06)} ${k(0.55)} C${k(-1.14)} ${k(-0.7)} ${k(-0.6)} ${k(-1.12)} ${k(0.06)} ${k(-1.1)} C${k(0.7)} ${k(-1.1)} ${k(1.14)} ${k(-0.7)} ${k(1.06)} ${k(0.55)} C${k(0.98)} ${k(0.2)} ${k(0.92)} ${k(-0.1)} ${k(0.86)} ${k(-0.34)} Q${k(0.4)} ${k(-0.28)} ${k(0)} ${k(-0.32)} Q${k(-0.4)} ${k(-0.28)} ${k(-0.8)} ${k(-0.34)} C${k(-0.92)} ${k(-0.1)} ${k(-0.98)} ${k(0.2)} ${k(-1.06)} ${k(0.55)} Z`;
      return Object.assign(HAIR2.long2(c, id, o, R), { front: hairPaint(d, c, id, o, { lines: [`M${k(-0.3)} ${k(-0.32)} L${k(-0.26)} ${k(-0.7)}`, `M${k(0.32)} ${k(-0.32)} L${k(0.28)} ${k(-0.68)}`], shine: `M${k(-0.5)} ${k(-0.92)} Q${k(0)} ${k(-1.04)} ${k(0.5)} ${k(-0.92)}` }) });
    },
    // ponytail: cap + tail bobbing behind the head
    pony: (c, id, o, R) => {
      const k = (v) => f1(v * R);
      const tail = `M${k(-0.7)} ${k(-0.7)} C${k(-1.4)} ${k(-0.7)} ${k(-1.5)} ${k(0.2)} ${k(-1.2)} ${k(0.6)} C${k(-1.2)} ${k(0.1)} ${k(-1.1)} ${k(-0.3)} ${k(-0.7)} ${k(-0.4)} Z`;
      const d = `M${k(-1.04)} ${k(0.1)} C${k(-1.08)} ${k(-0.9)} ${k(-0.42)} ${k(-1.12)} ${k(0.14)} ${k(-1.1)} C${k(0.74)} ${k(-1.08)} ${k(1.08)} ${k(-0.66)} ${k(1.04)} ${k(-0.16)} C${k(0.8)} ${k(-0.5)} ${k(0.4)} ${k(-0.6)} ${k(-0.1)} ${k(-0.62)} C${k(-0.5)} ${k(-0.6)} ${k(-0.86)} ${k(-0.36)} ${k(-1.04)} ${k(0.1)} Z`;
      return { back: hairPaint(tail, c, id + 't', o, {}), front: hairPaint(d, c, id, o, { shine: `M${k(-0.4)} ${k(-0.96)} Q${k(0.1)} ${k(-1.06)} ${k(0.6)} ${k(-0.9)}` }) };
    },
    // bald top with grey side tufts (older men)
    bald: (c, id, o, R) => {
      const k = (v) => f1(v * R);
      const side = (s1) => `M${k(s1 * 1.02)} ${k(0.1)} C${k(s1 * 1.12)} ${k(-0.2)} ${k(s1 * 1.06)} ${k(-0.52)} ${k(s1 * 0.86)} ${k(-0.58)} C${k(s1 * 0.94)} ${k(-0.36)} ${k(s1 * 0.9)} ${k(-0.14)} ${k(s1 * 0.8)} ${k(0.08)} Z`;
      return { front: hairPaint(side(-1), c, id + 'a', o, {}) + hairPaint(side(1), c, id + 'b', o, {}) + `<path d="M${k(-0.3)} ${k(-0.78)} q${k(0.2)} ${k(-0.12)} ${k(0.42)} ${k(-0.06)}" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity="0.6" fill="none"/>` };
    },
    // ===== hero hair round 2 (owner rejected round 1) =====
    // pompadour quiff: tall rounded front rolling forward over the forehead, short neat back
    quiff: (c, id, o, R) => {
      const k = (v) => f1(v * R);
      const d = `M${k(-1.03)} ${k(0.14)} C${k(-1.1)} ${k(-0.7)} ${k(-0.6)} ${k(-1.1)} ${k(-0.05)} ${k(-1.14)} C${k(0.1)} ${k(-1.5)} ${k(0.7)} ${k(-1.62)} ${k(1.06)} ${k(-1.28)} C${k(1.26)} ${k(-1.06)} ${k(1.12)} ${k(-0.74)} ${k(0.9)} ${k(-0.76)} C${k(1.0)} ${k(-0.9)} ${k(0.96)} ${k(-1.06)} ${k(0.82)} ${k(-1.04)} C${k(0.76)} ${k(-0.82)} ${k(0.56)} ${k(-0.6)} ${k(0.2)} ${k(-0.58)} Q${k(-0.46)} ${k(-0.56)} ${k(-0.72)} ${k(-0.1)} L${k(-0.76)} ${k(0.16)} Q${k(-0.9)} ${k(0.2)} ${k(-1.03)} ${k(0.14)} Z`;
      return { front: hairPaint(d, c, id, o, { lines: [`M${k(0.0)} ${k(-1.08)} C${k(0.2)} ${k(-1.38)} ${k(0.66)} ${k(-1.44)} ${k(0.94)} ${k(-1.18)}`, `M${k(-0.5)} ${k(-0.84)} Q${k(-0.1)} ${k(-1.0)} ${k(0.3)} ${k(-0.9)}`], shine: `M${k(0.2)} ${k(-1.36)} Q${k(0.6)} ${k(-1.5)} ${k(0.9)} ${k(-1.3)}` }) };
    },
    // swoosh: side part, long top swept across to the face side ending in a sharp point over the brow
    swoosh: (c, id, o, R) => {
      const k = (v) => f1(v * R);
      const d = `M${k(-1.03)} ${k(0.12)} C${k(-1.12)} ${k(-0.74)} ${k(-0.62)} ${k(-1.16)} ${k(0.06)} ${k(-1.16)} C${k(0.7)} ${k(-1.16)} ${k(1.14)} ${k(-0.86)} ${k(1.16)} ${k(-0.34)} C${k(1.02)} ${k(-0.4)} ${k(0.9)} ${k(-0.3)} ${k(0.8)} ${k(-0.1)} C${k(0.74)} ${k(-0.36)} ${k(0.5)} ${k(-0.5)} ${k(0.2)} ${k(-0.56)} C${k(0.0)} ${k(-0.6)} ${k(-0.3)} ${k(-0.76)} ${k(-0.46)} ${k(-0.84)} Q${k(-0.6)} ${k(-0.4)} ${k(-0.76)} ${k(-0.02)} L${k(-0.78)} ${k(0.18)} Q${k(-0.92)} ${k(0.2)} ${k(-1.03)} ${k(0.12)} Z`;
      return { front: hairPaint(d, c, id, o, { lines: [`M${k(-0.46)} ${k(-0.86)} C${k(-0.1)} ${k(-1.06)} ${k(0.6)} ${k(-0.98)} ${k(1.0)} ${k(-0.46)}`, `M${k(-0.2)} ${k(-0.74)} C${k(0.2)} ${k(-0.84)} ${k(0.64)} ${k(-0.66)} ${k(0.82)} ${k(-0.2)}`], shine: `M${k(-0.2)} ${k(-1.04)} Q${k(0.3)} ${k(-1.12)} ${k(0.7)} ${k(-0.86)}` }) };
    },
    // curly top: tight bumpy curls on the crown, short faded sides
    curlytop: (c, id, o, R) => {
      const k = (v) => f1(v * R);
      const pts = [], n = 11; for (let i = 0; i <= n; i++) { const a = (190 + i / n * 160) * D; pts.push([Math.cos(a) * R * 1.12, -R * 0.3 + Math.sin(a) * R * 0.92]); }
      let d = `M${k(-0.98)} ${k(0.1)} L${P(pts[0])}`;
      for (let i = 1; i < pts.length; i++) { const m = [(pts[i - 1][0] + pts[i][0]) / 2, (pts[i - 1][1] + pts[i][1]) / 2], l = Math.hypot(m[0], m[1] + R * 0.3) || 1; d += ` Q${f1(m[0] + m[0] / l * R * 0.26)} ${f1(m[1] + (m[1] + R * 0.3) / l * R * 0.26)} ${P(pts[i])}`; }
      d += ` Q${k(0.9)} ${k(-0.36)} ${k(0.7)} ${k(-0.46)} Q${k(0.5)} ${k(-0.34)} ${k(0.3)} ${k(-0.5)} Q${k(0.1)} ${k(-0.36)} ${k(-0.12)} ${k(-0.5)} Q${k(-0.4)} ${k(-0.4)} ${k(-0.6)} ${k(-0.36)} Q${k(-0.8)} ${k(-0.1)} ${k(-0.98)} ${k(0.1)} Z`;
      let curls = ''; [[-0.6, -1.0], [-0.2, -1.12], [0.24, -1.1], [0.62, -0.96], [-0.4, -0.78], [0.04, -0.82], [0.44, -0.74]].forEach(([x, y]) => { curls += `M${k(x - 0.08)} ${k(y)} a${k(0.08)} ${k(0.08)} 0 1 1 ${k(0.1)} ${k(0.06)}`; });
      return { front: hairPaint(d, c, id, o, { lines: [curls] }) };
    },
    // big round afro puff
    afro: (c, id, o, R) => {
      const pts = [], n = 16; for (let i = 0; i <= n; i++) { const a = (160 + i / n * 220) * D; pts.push([Math.cos(a) * R * 1.32, -R * 0.42 + Math.sin(a) * R * 1.04]); }
      let d = `M${f1(-R * 0.94)} ${f1(R * 0.24)} L${P(pts[0])}`;
      for (let i = 1; i < pts.length; i++) { const m = [(pts[i - 1][0] + pts[i][0]) / 2, (pts[i - 1][1] + pts[i][1]) / 2], l = Math.hypot(m[0], m[1] + R * 0.42) || 1; d += ` Q${f1(m[0] + m[0] / l * R * 0.18)} ${f1(m[1] + (m[1] + R * 0.42) / l * R * 0.18)} ${P(pts[i])}`; }
      d += ` Q${f1(R * 0.96)} ${f1(-R * 0.3)} ${f1(R * 0.74)} ${f1(-R * 0.42)} Q${f1(R * 0.2)} ${f1(-R * 0.6)} ${f1(-R * 0.4)} ${f1(-R * 0.42)} Q${f1(-R * 0.76)} ${f1(-R * 0.2)} ${f1(-R * 0.94)} ${f1(R * 0.24)} Z`;
      return { back: '', front: hairPaint(d, c, id, o, { shift: [4, -9], shine: `M${f1(-R * 0.3)} ${f1(-R * 1.24)} Q${f1(R * 0.2)} ${f1(-R * 1.4)} ${f1(R * 0.6)} ${f1(-R * 1.18)}` }) };
    },
    // man bun: slicked-back cap with a round bun on the back of the crown
    bun: (c, id, o, R) => {
      const k = (v) => f1(v * R);
      const bun = `M${k(-0.62)} ${k(-1.0)} a${k(0.3)} ${k(0.27)} 0 1 1 ${k(0.02)} 0.1 Z`;
      const d = `M${k(-1.03)} ${k(0.12)} C${k(-1.1)} ${k(-0.74)} ${k(-0.6)} ${k(-1.12)} ${k(0.06)} ${k(-1.12)} C${k(0.66)} ${k(-1.12)} ${k(1.06)} ${k(-0.8)} ${k(1.04)} ${k(-0.42)} Q${k(0.7)} ${k(-0.62)} ${k(0.2)} ${k(-0.58)} Q${k(-0.46)} ${k(-0.52)} ${k(-0.72)} ${k(-0.08)} L${k(-0.76)} ${k(0.16)} Q${k(-0.9)} ${k(0.18)} ${k(-1.03)} ${k(0.12)} Z`;
      return { back: hairPaint(`M${k(-0.92)} ${k(-1.0)} a${k(0.3)} ${k(0.28)} 0 1 1 ${k(0.6)} 0 a${k(0.3)} ${k(0.28)} 0 1 1 ${k(-0.6)} 0 Z`, c, id + 'b', o, { shift: [2, -4] }),
        front: hairPaint(d, c, id, o, { lines: [`M${k(1.0)} ${k(-0.5)} C${k(0.6)} ${k(-0.9)} ${k(-0.1)} ${k(-1.0)} ${k(-0.6)} ${k(-0.86)}`, `M${k(0.9)} ${k(-0.66)} C${k(0.5)} ${k(-1.0)} ${k(0.0)} ${k(-1.06)} ${k(-0.5)} ${k(-0.98)}`] }) + `<path d="M${k(-0.82)} ${k(-0.9)} q${k(0.12)} ${k(0.1)} ${k(0.22)} ${k(-0.02)}" stroke="${o.ink}" stroke-width="${f1(o.lw)}" fill="none" stroke-linecap="round"/>` };
    },
    // bedhead: smooth cap with three big chunky locks sticking out different ways (messy but readable)
    bedhead: (c, id, o, R) => {
      const k = (v) => f1(v * R);
      const d = `M${k(-1.03)} ${k(0.12)} C${k(-1.14)} ${k(-0.4)} ${k(-1.04)} ${k(-0.74)} ${k(-0.86)} ${k(-0.88)} C${k(-1.16)} ${k(-1.0)} ${k(-1.2)} ${k(-1.2)} ${k(-1.14)} ${k(-1.32)} C${k(-0.9)} ${k(-1.2)} ${k(-0.7)} ${k(-1.12)} ${k(-0.5)} ${k(-1.08)} C${k(-0.4)} ${k(-1.3)} ${k(-0.2)} ${k(-1.46)} ${k(0.1)} ${k(-1.5)} C${k(0.04)} ${k(-1.36)} ${k(0.1)} ${k(-1.2)} ${k(0.22)} ${k(-1.12)} C${k(0.6)} ${k(-1.12)} ${k(0.9)} ${k(-1.0)} ${k(1.04)} ${k(-0.74)} C${k(1.26)} ${k(-0.74)} ${k(1.36)} ${k(-0.6)} ${k(1.36)} ${k(-0.46)} C${k(1.2)} ${k(-0.5)} ${k(1.08)} ${k(-0.44)} ${k(1.0)} ${k(-0.36)} Q${k(0.86)} ${k(-0.5)} ${k(0.66)} ${k(-0.42)} L${k(0.56)} ${k(-0.56)} L${k(0.4)} ${k(-0.4)} L${k(0.22)} ${k(-0.58)} L${k(0.04)} ${k(-0.42)} Q${k(-0.4)} ${k(-0.5)} ${k(-0.64)} ${k(-0.24)} Q${k(-0.82)} ${k(0.02)} ${k(-1.03)} ${k(0.12)} Z`;
      return { front: hairPaint(d, c, id, o, { lines: [`M${k(-0.86)} ${k(-0.88)} Q${k(-0.7)} ${k(-0.76)} ${k(-0.5)} ${k(-0.8)}`, `M${k(-0.3)} ${k(-0.9)} Q${k(-0.1)} ${k(-1.1)} ${k(0.06)} ${k(-1.36)}`, `M${k(0.5)} ${k(-0.86)} Q${k(0.9)} ${k(-0.74)} ${k(1.2)} ${k(-0.54)}`] }) };
    },
    // bolt buzz: very short buzz with a lightning bolt shaved into the side (brand mark)
    bolt: (c, id, o, R) => {
      const k = (v) => f1(v * R);
      const d = `M${k(-1.03)} ${k(0.1)} C${k(-1.1)} ${k(-0.76)} ${k(-0.6)} ${k(-1.08)} ${k(0.04)} ${k(-1.08)} C${k(0.64)} ${k(-1.08)} ${k(1.04)} ${k(-0.76)} ${k(1.04)} ${k(-0.42)} Q${k(0.66)} ${k(-0.56)} ${k(0.2)} ${k(-0.54)} Q${k(-0.46)} ${k(-0.5)} ${k(-0.72)} ${k(-0.06)} L${k(-0.76)} ${k(0.14)} Q${k(-0.9)} ${k(0.16)} ${k(-1.03)} ${k(0.1)} Z`;
      const bolt = `M${k(-0.86)} ${k(-0.6)} L${k(-0.56)} ${k(-0.66)} L${k(-0.62)} ${k(-0.5)} L${k(-0.3)} ${k(-0.58)} L${k(-0.6)} ${k(-0.3)} L${k(-0.54)} ${k(-0.46)} L${k(-0.86)} ${k(-0.4)} Z`;
      return { front: hairPaint(d, c, id, o, { shift: [2, -4], shine: `M${k(-0.3)} ${k(-0.96)} Q${k(0.1)} ${k(-1.04)} ${k(0.5)} ${k(-0.92)}`, shineW: 4 }) + `<path d="${bolt}" fill="${c.boltColor || c.skin}" stroke="${o.ink}" stroke-width="2.2" stroke-linejoin="round"/>` };
    },
    // flop: shaved sides, long top falling forward over the face side in two big pointed locks
    flop: (c, id, o, R) => {
      const k = (v) => f1(v * R);
      const side = `M${k(-1.03)} ${k(0.1)} C${k(-1.08)} ${k(-0.5)} ${k(-0.8)} ${k(-0.8)} ${k(-0.5)} ${k(-0.84)} L${k(-0.6)} ${k(-0.2)} L${k(-0.76)} ${k(0.14)} Q${k(-0.9)} ${k(0.16)} ${k(-1.03)} ${k(0.1)} Z`;
      const top = `M${k(-0.86)} ${k(-0.66)} C${k(-0.8)} ${k(-1.2)} ${k(-0.1)} ${k(-1.36)} ${k(0.5)} ${k(-1.2)} C${k(0.98)} ${k(-1.08)} ${k(1.2)} ${k(-0.7)} ${k(1.18)} ${k(-0.2)} C${k(1.04)} ${k(-0.36)} ${k(0.94)} ${k(-0.4)} ${k(0.86)} ${k(-0.36)} C${k(0.86)} ${k(-0.16)} ${k(0.8)} ${k(-0.02)} ${k(0.7)} ${k(0.06)} C${k(0.64)} ${k(-0.24)} ${k(0.5)} ${k(-0.42)} ${k(0.3)} ${k(-0.5)} C${k(0.1)} ${k(-0.56)} ${k(-0.3)} ${k(-0.62)} ${k(-0.5)} ${k(-0.5)} Q${k(-0.7)} ${k(-0.5)} ${k(-0.86)} ${k(-0.66)} Z`;
      return { front: `<path d="${side}" fill="${c.hair}" opacity="0.28"/>` + hairPaint(top, c, id, o, { lines: [`M${k(-0.4)} ${k(-1.04)} C${k(0.2)} ${k(-1.14)} ${k(0.8)} ${k(-0.9)} ${k(1.0)} ${k(-0.36)}`, `M${k(0.0)} ${k(-0.8)} C${k(0.4)} ${k(-0.8)} ${k(0.7)} ${k(-0.5)} ${k(0.74)} ${k(-0.1)}`], shine: `M${k(-0.3)} ${k(-1.12)} Q${k(0.3)} ${k(-1.24)} ${k(0.8)} ${k(-0.96)}` }) };
    },
    // shaggy: messy mop of pointed strands flicking out all round the crown, spiky fringe over the forehead (owner ref)
    shaggy: (c, id, o, R) => {
      const cy0 = -R * 0.1, pt = (th, r) => [Math.cos(th * D) * R * r * 1.04, -Math.sin(th * D) * R * r + cy0];
      // [centre angle, half-width, tip radius, lean]: soft curved locks flicking outward (left side down-left, right side down-right)
      const locks = [[192, 10, 1.2, 26], [172, 11, 1.3, 24], [150, 12, 1.32, 18], [126, 12, 1.36, 10], [102, 12, 1.34, 2], [78, 12, 1.36, -8], [54, 12, 1.32, -16], [31, 11, 1.3, -22], [10, 10, 1.22, -26]];
      let d = '';
      locks.forEach(([th, w, r, ln], i) => {
        const v1 = pt(th + w, 0.98), v2 = pt(th - w, 0.98), tip = pt(th + ln, r);
        const c1 = pt(th + w + ln * 0.15, r * 0.92), c2 = pt(th - w + ln * 0.55, (r + 1) * 0.5);
        d += (i ? ' L' : 'M') + P(v1) + ` Q${P(c1)} ${P(tip)} Q${P(c2)} ${P(v2)}`;
      });
      const k = (v) => f1(v * R);
      // fringe: soft downward locks across the forehead (pointing a little toward the face)
      const fr = [[0.98, -0.26], [0.84, -0.3, 0.92, -0.06], [0.74, -0.44], [0.56, -0.2, 0.68, -0.18], [0.44, -0.5], [0.22, -0.24, 0.36, -0.26], [0.12, -0.54], [-0.12, -0.3, 0.0, -0.32], [-0.22, -0.56], [-0.48, -0.3, -0.36, -0.36], [-0.56, -0.5], [-0.8, -0.04, -0.66, -0.18]];
      fr.forEach((q) => { d += q.length === 2 ? ` L${k(q[0])} ${k(q[1])}` : ` Q${k(q[2])} ${k(q[3])} ${k(q[0])} ${k(q[1])}`; });
      d += ` Q${k(-0.9)} ${k(0.18)} ${k(-0.98)} ${k(0.3)} Z`;
      const lines = [`M${k(-0.5)} ${k(-0.86)} Q${k(-0.8)} ${k(-1.04)} ${k(-1.12)} ${k(-0.98)}`, `M${k(-0.16)} ${k(-0.92)} Q${k(-0.2)} ${k(-1.2)} ${k(-0.44)} ${k(-1.36)}`, `M${k(0.24)} ${k(-0.94)} Q${k(0.34)} ${k(-1.22)} ${k(0.56)} ${k(-1.36)}`,
        `M${k(0.56)} ${k(-0.82)} Q${k(0.86)} ${k(-0.96)} ${k(1.12)} ${k(-0.9)}`, `M${k(0.3)} ${k(-0.72)} Q${k(0.36)} ${k(-0.6)} ${k(0.4)} ${k(-0.54)}`, `M${k(-0.06)} ${k(-0.74)} Q${k(-0.1)} ${k(-0.6)} ${k(-0.16)} ${k(-0.52)}`];
      return { front: hairPaint(d, c, id, o, { shift: [2, -5], lines, shine: `M${k(-0.46)} ${k(-1.06)} Q${k(0.04)} ${k(-1.24)} ${k(0.52)} ${k(-1.08)}` }) };
    },
    // sweepup: short neat sides, a crest of big chunky spikes all swept up and toward the face (owner ref 2)
    sweepup: (c, id, o, R) => {
      const k = (v) => f1(v * R);
      const d = `M${k(-1.03)} ${k(0.14)} C${k(-1.1)} ${k(-0.4)} ${k(-0.98)} ${k(-0.72)} ${k(-0.8)} ${k(-0.86)}` +
        ` Q${k(-0.86)} ${k(-1.1)} ${k(-0.78)} ${k(-1.26)} Q${k(-0.62)} ${k(-1.08)} ${k(-0.46)} ${k(-1.04)}` +
        ` Q${k(-0.44)} ${k(-1.34)} ${k(-0.24)} ${k(-1.5)} Q${k(-0.14)} ${k(-1.24)} ${k(0.0)} ${k(-1.12)}` +
        ` Q${k(0.08)} ${k(-1.44)} ${k(0.38)} ${k(-1.56)} Q${k(0.4)} ${k(-1.28)} ${k(0.46)} ${k(-1.1)}` +
        ` Q${k(0.66)} ${k(-1.34)} ${k(0.98)} ${k(-1.36)} Q${k(0.86)} ${k(-1.14)} ${k(0.84)} ${k(-0.96)}` +
        ` Q${k(1.06)} ${k(-1.0)} ${k(1.3)} ${k(-0.86)} Q${k(1.1)} ${k(-0.66)} ${k(0.94)} ${k(-0.56)}` +
        ` L${k(0.74)} ${k(-0.6)} L${k(0.64)} ${k(-0.46)} L${k(0.44)} ${k(-0.6)} Q${k(0.1)} ${k(-0.6)} ${k(-0.2)} ${k(-0.5)}` +
        ` Q${k(-0.56)} ${k(-0.38)} ${k(-0.68)} ${k(-0.1)} L${k(-0.74)} ${k(0.16)} Q${k(-0.9)} ${k(0.2)} ${k(-1.03)} ${k(0.14)} Z`;
      const lines = [`M${k(-0.6)} ${k(-0.8)} Q${k(-0.62)} ${k(-1.0)} ${k(-0.7)} ${k(-1.14)}`, `M${k(-0.3)} ${k(-0.84)} Q${k(-0.28)} ${k(-1.14)} ${k(-0.24)} ${k(-1.34)}`, `M${k(0.06)} ${k(-0.86)} Q${k(0.2)} ${k(-1.2)} ${k(0.32)} ${k(-1.4)}`,
        `M${k(0.4)} ${k(-0.8)} Q${k(0.6)} ${k(-1.06)} ${k(0.86)} ${k(-1.24)}`, `M${k(0.62)} ${k(-0.72)} Q${k(0.9)} ${k(-0.82)} ${k(1.14)} ${k(-0.86)}`];
      return { front: hairPaint(d, c, id, o, { shift: [2, -5], lines, shine: `M${k(-0.4)} ${k(-0.98)} Q${k(0.1)} ${k(-1.14)} ${k(0.6)} ${k(-1.0)}` }) };
    },
    // spikeback: owner ref 3 - short tight sides, forehead clear, tall top with pointed locks swept up and BACK, side part
    spikeback: (c, id, o, R) => {
      // smooth swept-back quiff: soft locks leaning back, lower fringe line, slanted human side hairline (temple -> behind the ear)
      const q = (x, y) => `${f1(x * R)} ${f1((y < -1 ? -1 + (y + 1) * (c.quiffH || 0.6) : y) * R)}`;
      const d = `M${q(-1.03, 0.08)} C${q(-1.1, -0.36)} ${q(-1.04, -0.7)} ${q(-0.92, -0.86)}` +
        ` C${q(-1.04, -0.98)} ${q(-1.16, -1.08)} ${q(-1.24, -1.18)} C${q(-1.02, -1.24)} ${q(-0.86, -1.2)} ${q(-0.72, -1.12)}` +
        ` C${q(-0.84, -1.32)} ${q(-0.96, -1.46)} ${q(-1.02, -1.56)} C${q(-0.74, -1.62)} ${q(-0.54, -1.52)} ${q(-0.4, -1.4)}` +
        ` C${q(-0.48, -1.6)} ${q(-0.58, -1.78)} ${q(-0.64, -1.88)} C${q(-0.3, -1.96)} ${q(-0.08, -1.86)} ${q(0.04, -1.7)}` +
        ` C${q(0.04, -1.86)} ${q(-0.02, -1.96)} ${q(-0.08, -2.02)} C${q(0.5, -2.06)} ${q(0.98, -1.6)} ${q(0.9, -0.76)}` +
        ` Q${q(0.8, -0.56)} ${q(0.58, -0.62)} Q${q(0.16, -0.6)} ${q(-0.24, -0.48)}` +
        ` Q${q(-0.46, -0.28)} ${q(-0.64, 0.0)} L${q(-0.72, 0.14)} Q${q(-0.9, 0.16)} ${q(-1.03, 0.08)} Z`;
      const lines = [`M${q(-0.62, -0.78)} C${q(-0.8, -0.96)} ${q(-0.96, -1.06)} ${q(-1.1, -1.14)}`, `M${q(-0.34, -0.74)} C${q(-0.5, -1.04)} ${q(-0.72, -1.3)} ${q(-0.9, -1.5)}`,
        `M${q(0.04, -0.72)} C${q(-0.1, -1.14)} ${q(-0.3, -1.52)} ${q(-0.54, -1.82)}`, `M${q(0.46, -0.7)} C${q(0.36, -1.16)} ${q(0.16, -1.6)} ${q(-0.06, -1.94)}`];
      return { front: hairPaint(d, c, id, o, { shift: [3, -8], lines, shine: `M${q(-0.5, -1.5)} Q${q(-0.06, -1.86)} ${q(0.42, -1.72)}` }) };
    },
    none: () => ({}),
  };

  // ---------- face ----------
  function blinkAt(t, opt) {
    let blink = 0;
    if (!opt.noBlink) { const per = 3.4 + (U.hash(opt.id || 'a') % 100) / 70; const ph = ((opt.ta != null ? opt.ta : t) + (U.hash(opt.id || 'a') % 37) / 10) % per; if (ph < 0.12) blink = 1 - Math.abs(ph - 0.06) / 0.06; }
    if (opt.swapT != null && Math.abs(t - opt.swapT) < 0.07) blink = Math.max(blink, 1 - Math.abs(t - opt.swapT) / 0.07);
    return blink;
  }
  function mouthSvg(ex, mx, my, mw, ink, lw, talkOpen, style) {
    let mouth = ex.mouth;
    const vis = talkOpen; if (vis > 0 || (vis === 0 && !CH.TALK_REST.includes(mouth))) mouth = 'talk';
    const inside = style.mouthIn || '#8b2b3c', tongue = '#ef7f8e', w = f1(lw);
    const S = `stroke="${ink}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;
    const M = {
      flat: ex.brow >= 12 ? `<path d="M${mx - mw * 0.5} ${my + 1.5} Q${mx} ${my - 2.5} ${mx + mw * 0.5} ${my + 1.5}" fill="none" ${S}/>` : `<path d="M${mx - mw * 0.55} ${my} Q${mx} ${my + 1.5} ${mx + mw * 0.55} ${my - 1}" fill="none" ${S}/>`,   // brows down (determined): the corners go down a little, turned up it was a smirk (villain c06, c09, 2026-12-21)
      smile: `<path d="M${mx - mw} ${my - 4} Q${mx} ${my + 11} ${mx + mw} ${my - 5}" fill="none" ${S}/>`,
      grin: `<path d="M${mx - mw - 2} ${my - 6} Q${mx} ${my + 22} ${mx + mw + 2} ${my - 7} Q${mx} ${my - 2} ${mx - mw - 2} ${my - 6} Z" fill="${inside}" ${S}/><path d="M${mx - mw + 2} ${my - 4.5} Q${mx} ${my - 1} ${mx + mw - 1} ${my - 5.5} L${mx + mw - 4} ${my + 1} Q${mx} ${my + 3} ${mx - mw + 5} ${my + 1} Z" fill="#fff"/>`,
      smirk: `<path d="M${mx - mw * 0.6} ${my + 2} Q${mx + mw * 0.3} ${my + 4} ${mx + mw * 0.9} ${my - 6}" fill="none" ${S}/>`,
      side: `<path d="M${mx + 2} ${my + 1} L${mx + 13} ${my - 1}" fill="none" ${S}/>`,
      bite: `<path d="M${mx - mw * 0.95} ${my + 3.5} Q${mx - mw * 0.4} ${my - 1.5} ${mx} ${my} Q${mx + mw * 0.4} ${my - 1.5} ${mx + mw * 0.95} ${my + 3} Q${mx + mw * 0.5} ${my + 10} ${mx} ${my + 9.5} Q${mx - mw * 0.5} ${my + 10} ${mx - mw * 0.95} ${my + 3.5} Z" fill="${style.lips || '#c9566a'}" ${S}/><path d="M${mx - mw * 0.56} ${my + 1} L${mx + mw * 0.56} ${my + 1} L${mx + mw * 0.5} ${my + 6.5} Q${mx} ${my + 8} ${mx - mw * 0.5} ${my + 6.5} Z M${mx} ${my + 1} L${mx} ${my + 7.2}" fill="#fff" stroke="${ink}" stroke-width="${f1(lw * 0.5)}" stroke-linejoin="round"/>`,   // a wide flat mouth, the top teeth on the lower lip, no corner up (that read as a smile, a narrow one as "oh": 2026-12-20)
      frown: `<path d="M${mx - mw * 0.7} ${my + 6} Q${mx} ${my - 6} ${mx + mw * 0.7} ${my + 6}" fill="none" ${S}/>`,
      o: `<ellipse cx="${mx}" cy="${my + 4}" rx="7.5" ry="10" fill="${inside}" ${S}/><ellipse cx="${mx}" cy="${my + 9}" rx="4.5" ry="3" fill="${tongue}"/>`,
      wavy: `<path d="M${mx - mw} ${my + 2} q${mw / 4} -6 ${mw / 2} 0 t${mw / 2} 0 t${mw / 2} 0 t${mw / 2} 0" fill="none" ${S}/>`,
      teeth: `<rect x="${mx - mw}" y="${my - 6}" width="${mw * 2}" height="13" rx="5" fill="#fff" ${S}/><path d="M${mx - mw + 2} ${my + 0.5} L${mx + mw - 2} ${my + 0.5}" stroke="${ink}" stroke-width="2"/>`,
      laugh: `<path d="M${mx - mw - 2} ${my - 5} Q${mx} ${my + 28} ${mx + mw + 2} ${my - 6} Z" fill="${inside}" ${S}/><path d="M${mx - 8} ${my + 13} Q${mx} ${my + 6} ${mx + 9} ${my + 12} Q${mx} ${my + 17} ${mx - 8} ${my + 13} Z" fill="${tongue}"/>`,
      cry: `<path d="M${mx - mw} ${my + 9} Q${mx} ${my - 10} ${mx + mw} ${my + 9} Z" fill="${inside}" ${S}/>`,
      count: `<ellipse cx="${mx}" cy="${my + 2}" rx="4.5" ry="5.5" fill="${inside}" ${S}/>`,   // crush: lips rounded on a number
      tongue: `<path d="M${mx - mw * 0.8} ${my - 2} Q${mx} ${my + 14} ${mx + mw * 0.8} ${my - 3} Z" fill="${inside}" ${S}/><path d="M${mx - 7} ${my + 3} Q${mx - 8} ${my + 20} ${mx} ${my + 21} Q${mx + 8} ${my + 20} ${mx + 7} ${my + 3} Z" fill="${tongue}" ${S}/>`,   // crush: tongue out (chilli)
      talk: (m => (ex.brow <= -14 && ['frown', 'cry', 'wavy'].includes(ex.mouth) || ex.brow >= 12 && ex.mouth === 'flat') && vis < 2 ? `<g transform="translate(0 ${f1(2 * my + (vis < 1 ? 1 : mw * 0.58 - 6))}) scale(1 -1)">${m}</g>` : m)(CH.talkMouth(Math.max(0, vis), mx, my, mw, inside, S, tongue, ex.mouth === 'teeth')),   // sad, worried, crying, determined: the talking mouth curves down, it smiled on "You got hurt" (villain c06, 2026-12-21)
    };
    return M[mouth] || M.flat;
  }
  // features for both head families. style.eyes: 'dot' (Miko/Ricks dark oval eyes) | 'white' (IFNation/DOOMPERK white
  // eyes with a pupil, for dark heads) | 'toon' (sclera + pupil, caricatures)
  function faceSvg(c, ex, t, opt, st) {
    const g = [];
    const ink = st.featInk, lw = st.lw;
    const fx = st.fx, ey = st.eyeY, dx = st.eyeDx;
    const blink = blinkAt(t, opt);
    const lid = U.clamp(Math.max(ex.lid || 0, blink, st.lidBase || 0));
    const look = opt.look || ex.look || [0.3, 0];
    const skin = st.skin;
    [fx - dx, fx + dx].forEach((x0, i) => {
      const side = i === 0 ? -1 : 1, far = i === 0;
      const x = x0 + look[0] * st.lookAmp, y = ey + look[1] * st.lookAmp * 0.6;
      const k = far ? 0.88 : 1;
      // brows: thin arcs (dot eyes) or thicker hair-coloured strokes (toon)
      const bAng = ((ex.brow || 0) + (st.browTilt || 0)) * (ex.asym && i === 0 ? -1 : 1);
      const by = ey - st.browGap - (ex.browUp || 0) * (ex.asym && i === 1 ? 1.5 : 1) * 0.8;
      const bw = st.browW * k;
      const inner = side > 0 ? -1 : 1; // inner end is toward the other eye
      const yIn = by + bAng * 0.32, yOut = by - bAng * 0.14;
      const xa = x0 - bw, xb = x0 + bw; const ya = inner < 0 ? yIn : yOut, yb = inner < 0 ? yOut : yIn; // inner<0: the inner end is the left end (xa)
      st.browSvg = (st.browSvg || '') + `<path d="M${f1(xa)} ${f1(ya)} Q${f1(x0)} ${f1((ya + yb) / 2 - st.browArc)} ${f1(xb)} ${f1(yb)}" fill="none" stroke="${st.browCol}" stroke-width="${st.browStroke}" stroke-linecap="round"/>`;
      if (ex.xEyes) { g.push(`<path d="M${x - 7} ${y - 7} L${x + 7} ${y + 7} M${x + 7} ${y - 7} L${x - 7} ${y + 7}" stroke="${ink}" stroke-width="${lw}" stroke-linecap="round"/>`); return; }
      if (ex.eyesClosed === 'happy') { g.push(`<path d="M${x - 9} ${y + 3} Q${x} ${y - 9} ${x + 9} ${y + 3}" fill="none" stroke="${ink}" stroke-width="${lw}" stroke-linecap="round"/>`); return; }
      if (ex.hearts) { g.push(`<path d="M${x} ${y + 10} C${x - 17} ${y - 1} ${x - 7} ${y - 15} ${x} ${y - 5} C${x + 7} ${y - 15} ${x + 17} ${y - 1} ${x} ${y + 10} Z" fill="#ef4f6a" stroke="${ink}" stroke-width="2.5"/>`); return; }
      const id = `${opt.uid}e${i}`;
      const shocked = ex.pupil < 0.8;
      let erx, ery;
      if (st.eyes === 'dot' && !shocked) { erx = st.eyeRx * (ex.eyeX || 1) * k; ery = st.eyeRy * (ex.eyeY || 1); }
      else { erx = st.whiteRx * (ex.eyeX || 1) * k * (shocked && st.eyes === 'dot' ? 1.25 : 1); ery = st.whiteRy * (ex.eyeY || 1) * (shocked && st.eyes === 'dot' ? 1.15 : 1); }
      g.push(`<clipPath id="${id}"><ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(erx)}" ry="${f1(ery)}"/></clipPath>`);
      if (ex.glowEyes) {
        const gc = opt.glowColor || '#5ff3ff';
        g.push(`<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(erx + 5)}" ry="${f1(ery + 5)}" fill="${gc}" opacity="0.4"/><ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(erx)}" ry="${f1(ery)}" fill="${gc}"/><ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(erx * 0.45)}" ry="${f1(ery * 0.55)}" fill="#fff"/>`);
      } else if (ex.dollar) {
        g.push(`<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(erx + 2)}" ry="${f1(ery + 2)}" fill="#2e9e4f" stroke="${ink}" stroke-width="2.5"/><text transform="translate(${f1(x)} ${f1(y + 6)}) scale(${opt.mirror || 1} 1)" font-size="17" font-weight="900" text-anchor="middle" fill="#fff" font-family="var(--ub-display)">$</text>`);
      } else if (st.eyes === 'dot' && !shocked) {
        // c.redEyes (what-if-smarter 2026-12-10, Dad 'tired': "grey face, red eyes"): a red rim round the eye
        if (c.redEyes) g.push(`<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(erx * 1.55)}" ry="${f1(ery * 1.4)}" fill="${c.redEyes === true ? '#e46a6a' : c.redEyes}" opacity="0.75"/>`);
        g.push(`<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(erx)}" ry="${f1(ery)}" fill="${st.eyeCol}"/>`);
        g.push(`<circle cx="${f1(x + erx * 0.32)}" cy="${f1(y - ery * 0.38)}" r="${f1(erx * 0.36)}" fill="#fff"/><circle cx="${f1(x - erx * 0.3)}" cy="${f1(y + ery * 0.42)}" r="${f1(erx * 0.16)}" fill="#fff" opacity="0.85"/>`);
      } else {
        // sclera + pupil
        g.push(`<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(erx)}" ry="${f1(ery)}" fill="${st.sclera}" stroke="${st.eyes === 'white' ? 'none' : ink}" stroke-width="${f1(lw * 0.7)}"/>`);
        const pr = (shocked ? 0.32 : st.pupil) * Math.min(erx, ery) * (shocked ? 1 : (ex.pupil || 1));
        const px = x + look[0] * (erx - pr) * 0.55 + (far ? 0 : 1), py = y + look[1] * (ery - pr) * 0.5 + (shocked ? 0 : 1.5);
        g.push(`<g clip-path="url(#${id})"><circle cx="${f1(px)}" cy="${f1(py)}" r="${f1(pr)}" fill="${st.pupilCol}"/><circle cx="${f1(px + pr * 0.35)}" cy="${f1(py - pr * 0.4)}" r="${f1(Math.max(1.2, pr * 0.32))}" fill="#fff"/></g>`);
      }
      // c.eyeBags: dark bags under the eyes (a tired look); the colour, or true for a grey-purple
      if (c.eyeBags) { const by0 = y + ery * 1.25 + 2; g.push(`<path d="M${f1(x - erx * 1.5)} ${f1(by0)} Q${f1(x)} ${f1(by0 + ery * 1.1 + 4)} ${f1(x + erx * 1.5)} ${f1(by0)}" fill="none" stroke="${c.eyeBags === true ? '#8a6f86' : c.eyeBags}" stroke-width="3.2" stroke-linecap="round" opacity="0.85"/>`); }
      if (st.lashes && !ex.eyesClosed) { const ox = x + erx * 0.7, oy = y - ery * 0.7; g.push(`<path d="M${f1(ox)} ${f1(oy)} l7 -5 M${f1(ox - erx * 0.5)} ${f1(oy - ery * 0.3)} l4 -7" stroke="${ink}" stroke-width="2.8" stroke-linecap="round"/>`); }
      if (lid > 0.02) g.push(`<g clip-path="url(#${id})"><rect x="${f1(x - erx - 3)}" y="${f1(y - ery - 3)}" width="${f1(erx * 2 + 6)}" height="${f1((ery * 2 + 3) * lid + 2)}" fill="${skin}"/></g><path d="M${f1(x - erx - 1.5)} ${f1(y - ery + (ery * 2) * lid)} Q${f1(x)} ${f1(y - ery + ery * 2 * lid - 1.5)} ${f1(x + erx + 1.5)} ${f1(y - ery + (ery * 2) * lid)}" fill="none" stroke="${ink}" stroke-width="${f1(lw * 0.85)}" stroke-linecap="round"/>`);
      if (ex.lowLid) g.push(`<g clip-path="url(#${id})"><ellipse cx="${f1(x)}" cy="${f1(y + ery * (2.1 - 1.3 * ex.lowLid))}" rx="${f1(erx * 2)}" ry="${f1(ery)}" fill="${skin}"/></g><path d="M${f1(x - erx)} ${f1(y + ery * (1.1 - 1.3 * ex.lowLid) + 1)} Q${f1(x)} ${f1(y + ery * (1.1 - 1.3 * ex.lowLid) - 3)} ${f1(x + erx)} ${f1(y + ery * (1.1 - 1.3 * ex.lowLid) + 1)}" fill="none" stroke="${ink}" stroke-width="${f1(lw * 0.6)}" stroke-linecap="round" opacity="0.8"/>`);
    });
    // cheeks
    const blush = c.blush !== false && (c.blush || ex.mouth === 'laugh' || ex.hearts || ex.mouth === 'grin' || ex.mouth === 'smile' || st.alwaysBlush);
    if (blush) [fx - dx - 9, fx + dx + 9].forEach((x, i) => {
      const k = i === 0 ? 0.85 : 1;
      g.push(`<ellipse cx="${f1(x)}" cy="${ey + st.blushDy}" rx="${f1(10 * k)}" ry="5.5" fill="${st.blushCol}" opacity="${st.blushOp}"/>`);
      if (st.blushLines) g.push(`<path d="M${f1(x - 6 * k)} ${ey + st.blushDy + 3} l3 -6 M${f1(x - 1 * k)} ${ey + st.blushDy + 3} l3 -6 M${f1(x + 4 * k)} ${ey + st.blushDy + 3} l3 -6" stroke="${sh(st.blushCol, -0.25)}" stroke-width="1.6" stroke-linecap="round" opacity="0.8"/>`);
    });
    // flush (crush 2026-12-14, owner: the burn face did not read as burning): big hot-red cheeks + a sweat drop at the temple
    if (ex.flush) g.push(`<ellipse cx="${f1(fx - dx - 7)}" cy="${ey + st.blushDy}" rx="17" ry="10" fill="#ff3030" opacity="0.55"/><ellipse cx="${f1(fx + dx + 7)}" cy="${ey + st.blushDy}" rx="17" ry="10" fill="#ff3030" opacity="0.55"/><path d="M${f1(fx + dx + 20)} ${ey - 26} q-6 11 0 14 q6 -3 0 -14 Z" fill="#7fd3ff" stroke="${ink}" stroke-width="1.6"/>`);
    if (ex.tears) { const ty = ey + 14 + ((t * 60) % 36); g.push(`<path d="M${fx - dx} ${f1(ty)} q-5 10 0 13 q5 -3 0 -13 Z M${fx + dx} ${f1(ey + 14 + ((t * 60 + 18) % 36))} q-5 10 0 13 q5 -3 0 -13 Z" fill="#7fd3ff" stroke="${ink}" stroke-width="1.6"/>`); }
    if (st.freckles) [[-7, 0], [-1, 4], [-12, 5], [5, -1]].forEach(([a, b]) => { g.push(`<circle cx="${f1(fx + dx + 8 + a)}" cy="${f1(ey + st.blushDy - 4 + b)}" r="1.7" fill="${st.freckles}"/><circle cx="${f1(fx - dx - 6 + a * 0.8)}" cy="${f1(ey + st.blushDy - 4 + b)}" r="1.5" fill="${st.freckles}"/>`); });
    // nose
    const nx = fx + st.noseDx, ny = ey + st.noseDy;
    if (st.nose === 'dot') g.push(`<path d="M${nx - 2} ${ny - 3} Q${nx + 4} ${ny} ${nx} ${ny + 3}" fill="none" stroke="${ink}" stroke-width="${f1(lw * 0.6)}" stroke-linecap="round" opacity="0.7"/>`);
    else if (st.nose === 'button') g.push(`<ellipse cx="${nx}" cy="${ny}" rx="6.5" ry="5" fill="${sh(skin, -0.12)}" stroke="${ink}" stroke-width="${f1(lw * 0.7)}"/><circle cx="${nx + 1.5}" cy="${ny - 1.5}" r="1.6" fill="#fff" opacity="0.6"/>`);
    else if (st.nose === 'long') g.push(`<path d="M${nx - 6} ${ny - 22} Q${nx + 6} ${ny - 6} ${nx + 18} ${ny + 4} Q${nx + 12} ${ny + 11} ${nx - 2} ${ny + 8}" fill="${sh(skin, -0.06)}" stroke="${ink}" stroke-width="${f1(lw * 0.8)}" stroke-linejoin="round" stroke-linecap="round"/>`);
    else if (st.nose === 'big') g.push(`<path d="M${nx - 8} ${ny - 18} Q${nx + 26} ${ny - 6} ${nx + 18} ${ny + 8} Q${nx + 6} ${ny + 15} ${nx - 6} ${ny + 8}" fill="${sh(skin, -0.08)}" stroke="${ink}" stroke-width="${f1(lw * 0.8)}" stroke-linejoin="round"/><path d="M${nx + 4} ${ny + 6} q4 2 7 -1" fill="none" stroke="${ink}" stroke-width="1.8" opacity="0.6"/>`);
    // mouth
    const open = opt.vis != null ? opt.vis : (opt.talk ? 1 : -1);
    if (st.beardUnder) g.push(st.beardUnder);
    g.push(mouthSvg(c.mustache2 && ex.mouth === 'teeth' && ex.brow < 0 ? Object.assign({}, ex, { mouth: 'cry' }) : ex /* pain under a moustache: gritted teeth read as a grin (2026-12-19) */, fx + st.mouthDx, ey + st.mouthDy, st.mouthW * (ex.mouthW || 1), st.lips || ink, st.lips ? lw * 1.4 : lw, open, st));
    if (st.extra) g.push(st.extra);
    return g.join('');
  }

  // ---------- heads ----------
  const HEAD2 = { // half-width, half-height and outline for caricature heads (local, face toward +x)
    round: (R) => `M${-R} 0 A${R} ${R} 0 1 0 ${R} 0 A${R} ${R} 0 1 0 ${-R} 0 Z`,
    bean: (R) => `M0 ${-R * 1.02} C${R * 0.86} ${-R * 1.02} ${R * 1.02} ${-R * 0.4} ${R * 1.0} ${R * 0.2} C${R * 0.98} ${R * 0.84} ${R * 0.6} ${R * 1.1} ${R * 0.02} ${R * 1.1} C${-R * 0.62} ${R * 1.1} ${-R * 0.98} ${R * 0.7} ${-R * 0.98} ${R * 0.1} C${-R * 0.98} ${-R * 0.5} ${-R * 0.8} ${-R * 1.02} 0 ${-R * 1.02} Z`,
    jaw: (R) => `M0 ${-R} C${R * 0.8} ${-R} ${R * 0.98} ${-R * 0.5} ${R * 1.0} ${R * 0.05} C${R * 1.04} ${R * 0.7} ${R * 0.84} ${R * 1.08} ${R * 0.1} ${R * 1.12} C${-R * 0.6} ${R * 1.14} ${-R * 1.04} ${R * 0.8} ${-R * 1.0} ${R * 0.1} C${-R * 0.98} ${-R * 0.5} ${-R * 0.78} ${-R} 0 ${-R} Z`,
    pear: (R) => `M0 ${-R * 0.98} C${R * 0.66} ${-R * 0.98} ${R * 0.86} ${-R * 0.4} ${R * 0.98} ${R * 0.24} C${R * 1.1} ${R * 0.9} ${R * 0.54} ${R * 1.06} 0 ${R * 1.06} C${-R * 0.54} ${R * 1.06} ${-R * 1.1} ${R * 0.9} ${-R * 0.98} ${R * 0.24} C${-R * 0.86} ${-R * 0.4} ${-R * 0.66} ${-R * 0.98} 0 ${-R * 0.98} Z`,
  };
  function headV2(c, ex, t, opt, B, o) {
    const R = B.R * (c.headScale || 1);
    const g = [];
    const shape = c.headShape || 'round';
    const d = (HEAD2[shape] || HEAD2.round)(R);
    const skin = c.skin, dark = U.hex2rgb(skin).reduce((a, b) => a + b, 0) < 200;
    const lsl = o.lsl; // light side in head-local coords
    const id = `h${opt.uid}`;
    const hair = (HAIR2[c.hairStyle2 || 'none'] || HAIR2.none)(c, `hr${opt.uid}`, o, R);
    // ears (caricatures) behind the head on the far side + near ear
    // c.hoodUp (owner 2026-12-12, the Ghost's night rescues): the hoodie's hood up over the head. 'loose' = hood over the
    // hair, a bit of fringe shows; 'low' = pulled down to the brows; 'shadow' = low, the face in deep shadow; 'mask' =
    // low + a dark face cover over nose and mouth. Colour = the top (c.hoodUpColor overrides).
    const hu = c.hoodUp, huC = c.hoodUpColor || c.top || '#33363f';
    const huO = `M${f1(-R * 0.5)} ${f1(R * 1.36)} C${f1(-R * 0.95)} ${f1(R * 1.12)} ${f1(-R * 1.3)} ${f1(R * 0.55)} ${f1(-R * 1.28)} ${f1(-R * 0.1)} C${f1(-R * 1.28)} ${f1(-R * 0.9)} ${f1(-R * 0.7)} ${f1(-R * 1.32)} ${f1(R * 0.02)} ${f1(-R * 1.3)} C${f1(R * 0.75)} ${f1(-R * 1.32)} ${f1(R * 1.3)} ${f1(-R * 0.85)} ${f1(R * 1.28)} ${f1(-R * 0.1)} C${f1(R * 1.3)} ${f1(R * 0.55)} ${f1(R * 0.95)} ${f1(R * 1.12)} ${f1(R * 0.5)} ${f1(R * 1.36)} Q0 ${f1(R * 1.46)} ${f1(-R * 0.5)} ${f1(R * 1.36)} Z`;   // narrows into the hoodie's neck (owner 2026-12-12: 'not attached, too wide at the neck, looks like a cap')
    if (hair.back && !hu && !hair.underNeck) g.push(hair.back);   // underNeck hair is drawn by the rig behind the neck
    if (hu) g.push(`<path d="${huO}" fill="${sh(huC, -0.06)}" stroke="${o.ink}" stroke-width="${o.lw}" stroke-linejoin="round"/>`);
    if (c.hood2) g.push(`<path d="M${-R - 14} ${R * 0.6} C${-R - 22} ${-R * 0.6} ${-R * 0.5} ${-R - 20} ${R * 0.2} ${-R - 16} C${R * 0.9} ${-R - 12} ${R + 16} ${-R * 0.4} ${R + 6} ${R * 0.5} Z" fill="${c.hood2}" stroke="${o.ink}" stroke-width="${o.lw}" stroke-linejoin="round"/>`);
    g.push(`<radialGradient id="${id}g" cx="${f1(0.5 + 0.16 * lsl)}" cy="0.34" r="0.78"><stop offset="0" stop-color="${sh(skin, dark ? 0.16 : 0.1)}"/><stop offset="0.55" stop-color="${skin}"/><stop offset="1" stop-color="${sh(skin, dark ? -0.3 : -0.14)}"/></radialGradient>`);
    if (c.ears) { const ex0 = -R * 0.86; g.push(`<ellipse cx="${f1(ex0)}" cy="${f1(R * 0.18)}" rx="${f1(R * 0.17)}" ry="${f1(R * 0.24)}" fill="${skin}" stroke="${o.ink}" stroke-width="${o.lw}"/><path d="M${f1(ex0 - 3)} ${f1(R * 0.1)} q6 6 1 14" fill="none" stroke="${o.ink}" stroke-width="2" opacity="0.6"/>`); }
    g.push(`<path d="${d}" fill="url(#${id}g)"/>`);
    g.push(`<clipPath id="${id}c"><path d="${d}"/></clipPath><g clip-path="url(#${id}c)"><ellipse cx="${f1(-lsl * R * 1.05)}" cy="${f1(R * 0.25)}" rx="${f1(R * 0.5)}" ry="${f1(R * 1.3)}" fill="${sh(skin, dark ? -0.35 : -0.2)}" opacity="0.45"/></g>`);
    if (o.rimCol) g.push(rim(d, `${id}r`, o.rimCol, -lsl * 6, 4, 0.75));
    if (dark || c.gloss) g.push(`<ellipse cx="${f1(lsl * R * 0.34)}" cy="${f1(-R * 0.6)}" rx="${f1(R * 0.24)}" ry="${f1(R * 0.12)}" transform="rotate(${f1(lsl * 28)} ${f1(lsl * R * 0.34)} ${f1(-R * 0.6)})" fill="#ffffff" opacity="${dark ? 0.32 : 0.5}"/>`);
    g.push(`<path d="${d}" fill="none" stroke="${o.ink}" stroke-width="${f1(o.lw * 1.1)}"/>`);
    // features
    const toon = c.face2 === 'toon';
    const featInk = c.faceInk || (dark ? '#fdf8ee' : o.ink);
    const st = {
      lw: dark ? 3.4 : 3.6, featInk, skin, fx: R * (c.faceX != null ? c.faceX : (toon ? 0.22 : 0.2)), eyeY: R * (c.eyeLine != null ? c.eyeLine : (toon ? -0.02 : 0.1)), eyeDx: R * (c.eyeGap || (toon ? 0.3 : 0.29)), lookAmp: toon ? 2 : 3,
      eyes: dark ? 'white' : (toon ? 'toon' : 'dot'), eyeRx: R * 0.1 * (c.eyeSize || 1), eyeRy: R * 0.14 * (c.eyeSize || 1), whiteRx: R * (dark ? 0.15 : 0.13) * (c.eyeSize || 1), whiteRy: R * (dark ? 0.19 : 0.15) * (c.eyeSize || 1),
      eyeCol: c.eyeColor && c.eyeColor !== '#1d1612' ? c.eyeColor : o.ink, sclera: dark ? '#fdfbf4' : '#fffdf7', pupil: dark ? 0.5 : 0.55, pupilCol: dark ? '#191726' : (c.eyeColor && c.eyeColor !== '#1d1612' ? c.eyeColor : o.ink),
      browGap: R * (toon ? 0.27 : 0.3), browW: R * (toon ? 0.16 : 0.14), browArc: toon ? 2 : 3.5, browStroke: toon ? 5.5 : 3.8, browCol: c.browColor || (toon ? sh(c.hair, -0.2) : featInk),
      blushCol: c.blushColor || (dark ? '#ff6f9a' : '#ff8d9c'), blushOp: dark ? 0.5 : 0.55, blushLines: c.blushLines !== false, blushDy: R * 0.27, alwaysBlush: !!c.blushAlways,
      freckles: c.freckles2 || null, nose: c.nose2 || (toon ? 'button' : 'none'), noseDx: R * 0.14, noseDy: R * 0.22,
      mouthDx: R * 0.04, mouthDy: R * (toon ? 0.5 : 0.4), mouthW: R * (toon ? 0.2 : 0.16), mouthIn: dark ? '#fdf8ee' : '#8b2b3c',
    };
    if (dark) st.mouthIn = '#f04f6e';
    // ---- per-character face variety (supporting cast) ----
    if (c.eyeStyle2 === 'oval') st.eyes = 'outline';
    if (c.eyeStyle2 === 'beady') { st.eyeRx *= 0.62; st.eyeRy *= 0.62; }
    if (c.eyeStyle2 === 'wide') { st.eyeRx *= 1.3; st.eyeRy *= 1.15; }
    if (c.browStyle === 'thick') { st.browStroke = 7.5; st.browW = R * 0.17; st.browArc = 1; st.browCol = c.browColor || sh(c.hair || '#2a1d1a', -0.25); }
    if (c.browStyle === 'bushy') { st.browStroke = 9; st.browW = R * 0.19; st.browArc = 4; st.browCol = c.browColor || c.hair; }
    if (c.browStyle === 'none') st.browStroke = 0;
    if (c.browStyle === 'medium') { st.browStroke = 5; st.browW = R * 0.145; st.browArc = 3; st.browCol = c.browColor || sh(c.hair || '#2a1d1a', -0.2); }
    if (c.browStyle === 'arched') { st.browArc = 7; st.browW = R * 0.15; st.browStroke = 3.4; }
    if (c.browTilt) st.browTilt = c.browTilt;
    if (c.mouthScale) st.mouthW *= c.mouthScale;
    if (c.lips) st.lips = c.lips;
    if (c.lashes) st.lashes = true;
    if (c.lidBase) st.lidBase = c.lidBase;
    if (c.wrinkles) st.extra = (st.extra || '') + `<path d="M${f1(-R * 0.36)} ${f1(-R * 0.56)} Q${f1(R * 0.1)} ${f1(-R * 0.64)} ${f1(R * 0.6)} ${f1(-R * 0.54)} M${f1(-R * 0.26)} ${f1(-R * 0.44)} Q${f1(R * 0.12)} ${f1(-R * 0.5)} ${f1(R * 0.52)} ${f1(-R * 0.42)}" fill="none" stroke="${sh(skin, -0.35)}" stroke-width="2.4" stroke-linecap="round"/>` +
      `<path d="M${f1(st.fx + st.eyeDx + R * 0.2)} ${f1(st.eyeY - 4)} l7 -4 M${f1(st.fx + st.eyeDx + R * 0.2)} ${f1(st.eyeY + 3)} l8 2" fill="none" stroke="${sh(skin, -0.35)}" stroke-width="2.2" stroke-linecap="round"/>` +
      `<path d="M${f1(st.fx - R * 0.12)} ${f1(st.eyeY + R * 0.34)} q-6 10 -2 18" fill="none" stroke="${sh(skin, -0.3)}" stroke-width="2.2" stroke-linecap="round"/>`;
    if (c.beard2) {
      const bc = c.beardColor || c.hair;
      st.beardUnder = `<path d="M${-R * 0.92} ${R * 0.1} Q${-R * 0.9} ${R * 1.25} ${R * 0.15} ${R * 1.22} Q${R * 0.98} ${R * 1.1} ${R * 0.98} ${R * 0.2} Q${R * 0.7} ${R * 0.6} ${R * 0.3} ${R * 0.42} Q${R * 0.06} ${R * 0.36} ${-R * 0.2} ${R * 0.5} Q${-R * 0.6} ${R * 0.6} ${-R * 0.92} ${R * 0.1} Z" fill="${bc}" stroke="${o.ink}" stroke-width="${o.lw}" stroke-linejoin="round"/>` +
        Array.from({ length: 14 }, (_, i) => { const x = -R * 0.7 + (i % 7) * R * 0.24, y = R * 0.7 + Math.floor(i / 7) * R * 0.22 + (i % 2) * 4; return `<path d="M${f1(x)} ${f1(y)} l2 7" stroke="${sh(bc, -0.35)}" stroke-width="2" stroke-linecap="round"/>`; }).join('') +
        `<path d="M${R * 0.02} ${R * 0.47} Q${R * 0.22} ${R * 0.36} ${R * 0.5} ${R * 0.46} Q${R * 0.3} ${R * 0.56} ${R * 0.02} ${R * 0.47} Z" fill="${sh(bc, -0.1)}" stroke="${o.ink}" stroke-width="2.4"/>`;
      st.mouthIn = '#6e2430';
    }
    if (c.stubble) st.beardUnder = (st.beardUnder || '') + Array.from({ length: 22 }, (_, i) => { const a = (20 + i * 6.5) * D; return `<circle cx="${f1(Math.cos(a) * R * 0.78 + R * 0.06)}" cy="${f1(Math.sin(a) * R * 0.86 + R * 0.12)}" r="1.3" fill="${sh(skin, -0.45)}" opacity="0.55"/>`; }).join('');
    let feat = faceSvg(c, ex, t, opt, st);
    g.push(feat);
    if (hair.front && !hu) g.push(hair.front);
    else if (hair.front && hu === 'loose') { const lx = st.fx * 0.3, ly = R * 0.14; g.push(`<clipPath id="hl${opt.uid}"><ellipse cx="${f1(lx)}" cy="${f1(ly)}" rx="${f1(R * 0.92)}" ry="${f1(R * 0.98)}"/></clipPath><g clip-path="url(#hl${opt.uid})">${hair.front}</g>`); }   // only the fringe inside the hood shows
    // grey at the sides (what-if-bunker 2026-12-09: "Dad's hair goes grey at the sides"): grey strands over the hair at
    // both temples; c.greySides = 0..1 how far it has spread, c.greyColor the grey
    if (c.greySides && !['bald', 'none'].includes(c.hairStyle2 || 'none')) {
      // the same hair drawn again in grey, clipped to the two temple bands (wider as it spreads)
      const gs = Math.min(1, c.greySides), gc = c.greyColor || '#b3afa8', cid = `gy${opt.uid}`;
      const gh = (HAIR2[c.hairStyle2] || HAIR2.none)(Object.assign({}, c, { hair: gc, hairLight: sh(gc, 0.15) }), `hr${opt.uid}g`, o, R);
      const top = -R * (0.3 + 0.3 * gs), far = -R * (0.82 - 0.3 * gs), near = R * (0.9 - 0.18 * gs);
      // slanted top edges (a straight cut reads as a patch): the grey reaches higher at the back of the head
      g.push(`<clipPath id="${cid}"><path d="M${f1(-R * 2)} ${f1(top - R * 0.25)} L${f1(far)} ${f1(top + R * 0.12)} V${f1(R * 2)} H${f1(-R * 2)} Z M${f1(near)} ${f1(top + R * 0.12)} L${f1(R * 2)} ${f1(top - R * 0.1)} V${f1(R * 2)} H${f1(near)} Z"/></clipPath>` +
        `<g clip-path="url(#${cid})">${gh.front || ''}</g>`);
    }
    if (st.browSvg) g.push(st.browSvg); // brows read through the fringe (as in the references)
    if (hu) {   // hood up: the brim round the face opening, drawn over hair and brows
      const low = hu !== 'loose', ocx = st.fx * 0.3, ocy = R * (low ? 0.3 : 0.14), orx = R * (low ? 0.9 : 0.92), ory = R * (low ? 0.78 : 0.98);
      const op = `M${f1(ocx - orx)} ${f1(ocy)} A${f1(orx)} ${f1(ory)} 0 1 0 ${f1(ocx + orx)} ${f1(ocy)} A${f1(orx)} ${f1(ory)} 0 1 0 ${f1(ocx - orx)} ${f1(ocy)} Z`;
      const mid = `hu${opt.uid}`;
      if (hu === 'shadow' || hu === 'mask') g.push(`<linearGradient id="${mid}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#120f18" stop-opacity="${hu === 'shadow' ? 0.92 : 0.6}"/><stop offset="${hu === 'shadow' ? 0.55 : 0.4}" stop-color="#120f18" stop-opacity="${hu === 'shadow' ? 0.62 : 0.15}"/><stop offset="1" stop-color="#120f18" stop-opacity="0"/></linearGradient><clipPath id="${mid}c"><path d="${op}"/></clipPath><rect x="${f1(ocx - orx)}" y="${f1(ocy - ory)}" width="${f1(orx * 2)}" height="${f1(ory * 2)}" fill="url(#${mid}s)" clip-path="url(#${mid}c)"/>`);
      if (hu === 'mask') { const my = R * 0.32; g.push(`<g clip-path="url(#${mid}c)"><path d="M${f1(-R * 1.3)} ${f1(my + 4)} Q${f1(st.fx)} ${f1(my - 8)} ${f1(R * 1.3)} ${f1(my + 4)} L${f1(R * 1.3)} ${f1(R * 1.6)} L${f1(-R * 1.3)} ${f1(R * 1.6)} Z" fill="${sh(huC, -0.12)}" stroke="${o.ink}" stroke-width="${f1(o.lw * 0.8)}"/><path d="M${f1(st.fx - R * 0.3)} ${f1(my + R * 0.22)} Q${f1(st.fx)} ${f1(my + R * 0.3)} ${f1(st.fx + R * 0.3)} ${f1(my + R * 0.2)}" fill="none" stroke="${sh(huC, 0.18)}" stroke-width="3" stroke-linecap="round" opacity="0.7"/></g>`); }
      g.push(`<mask id="${mid}m" maskUnits="userSpaceOnUse" x="${f1(-R * 2)}" y="${f1(-R * 2)}" width="${f1(R * 4)}" height="${f1(R * 4)}"><rect x="${f1(-R * 2)}" y="${f1(-R * 2)}" width="${f1(R * 4)}" height="${f1(R * 4)}" fill="#fff"/><path d="${op}" fill="#000"/></mask>`);
      g.push(`<g mask="url(#${mid}m)"><path d="${huO}" fill="${huC}" stroke="${o.ink}" stroke-width="${o.lw}" stroke-linejoin="round"/></g>`);
      g.push(`<path d="${op}" fill="none" stroke="${c.lining || sh(huC, -0.3)}" stroke-width="${f1(o.lw * 2.2)}" clip-path="url(#${mid}k)"/><clipPath id="${mid}k"><path d="${huO}"/></clipPath><path d="${op}" fill="none" stroke="${o.ink}" stroke-width="${f1(o.lw * 0.9)}" clip-path="url(#${mid}k)"/>`);
      g.push(`<path d="M${f1(-R * 0.4)} ${f1(-R * 1.12)} Q${f1(R * 0.1)} ${f1(-R * 1.24)} ${f1(R * 0.55)} ${f1(-R * 1.1)}" fill="none" stroke="${sh(huC, 0.25)}" stroke-width="4" stroke-linecap="round" opacity="0.5"/>`);
    }
    // accessories on the head
    if (c.glasses2) { const gx = st.fx, gy = st.eyeY; const r = R * 0.2; const col = c.glasses2; g.push(`<circle cx="${f1(gx - st.eyeDx)}" cy="${f1(gy)}" r="${f1(r * 0.9)}" fill="#cfefff" fill-opacity="0.22" stroke="${col}" stroke-width="4"/><circle cx="${f1(gx + st.eyeDx)}" cy="${f1(gy)}" r="${f1(r)}" fill="#cfefff" fill-opacity="0.22" stroke="${col}" stroke-width="4"/><path d="M${f1(gx - st.eyeDx + r * 0.9)} ${f1(gy - 2)} Q${f1(gx)} ${f1(gy - 7)} ${f1(gx + st.eyeDx - r)} ${f1(gy - 2)} M${f1(gx - st.eyeDx - r * 0.9)} ${f1(gy - 2)} L${f1(-R * 0.95)} ${f1(gy - 6)}" fill="none" stroke="${col}" stroke-width="3.5"/>`); }
    if (c.beanie2) {
      const bc = c.beanie2;
      const cap = `M${-R - 4} ${-R * 0.18} C${-R - 6} ${-R * 1.05} ${-R * 0.5} ${-R * 1.32} ${R * 0.1} ${-R * 1.3} C${R * 0.8} ${-R * 1.26} ${R + 8} ${-R * 0.9} ${R + 4} ${-R * 0.22} Z`;
      g.push(`<path d="${cap}" fill="${bc}" stroke="${o.ink}" stroke-width="${o.lw}" stroke-linejoin="round"/>`);
      for (let i = -4; i <= 4; i++) g.push(`<path d="M${f1(i * R * 0.2)} ${f1(-R * 0.36)} Q${f1(i * R * 0.24)} ${f1(-R * 0.8)} ${f1(i * R * 0.16)} ${f1(-R * 1.18)}" fill="none" stroke="${sh(bc, -0.22)}" stroke-width="2.5" opacity="0.8"/>`);
      g.push(`<path d="M${-R - 8} ${-R * 0.46} Q0 ${-R * 0.62} ${R + 8} ${-R * 0.48} L${R + 6} ${-R * 0.12} Q0 ${-R * 0.26} ${-R - 6} ${-R * 0.1} Z" fill="${sh(bc, -0.12)}" stroke="${o.ink}" stroke-width="${o.lw}" stroke-linejoin="round"/>`);
      for (let i = -7; i <= 7; i++) g.push(`<path d="M${f1(i * R * 0.13)} ${f1(-R * 0.5)} L${f1(i * R * 0.13)} ${f1(-R * 0.2)}" stroke="${sh(bc, -0.32)}" stroke-width="2.2" opacity="0.7"/>`);
      g.push(`<path d="M${f1(-R * 0.5)} ${f1(-R * 1.08)} Q${f1(-R * 0.1)} ${f1(-R * 1.24)} ${f1(R * 0.4)} ${f1(-R * 1.12)}" fill="none" stroke="${sh(bc, 0.35)}" stroke-width="5" stroke-linecap="round" opacity="0.7"/>`);
      if (c.beanieBadge) g.push(`<circle cx="${f1(R * 0.5)}" cy="${f1(-R * 0.32)}" r="7" fill="${c.beanieBadge}" stroke="${o.ink}" stroke-width="2.5"/>`);
    }
    if (c.mustache2) { // side-cast mustache: one soft shape above the mouth, follows the face's 3/4 offset
      const mx = st.fx + st.mouthDx, my = st.mouthDy - R * 0.13, w = R * 0.34 * (c.mustacheW || 1), mc = c.mustache2;
      g.push(`<path d="M${f1(mx)} ${f1(my - 5)} Q${f1(mx - w * 0.55)} ${f1(my - 9)} ${f1(mx - w)} ${f1(my + 4)} Q${f1(mx - w * 0.5)} ${f1(my + 9)} ${f1(mx)} ${f1(my + 3)} Q${f1(mx + w * 0.5)} ${f1(my + 9)} ${f1(mx + w)} ${f1(my + 4)} Q${f1(mx + w * 0.55)} ${f1(my - 9)} ${f1(mx)} ${f1(my - 5)} Z" fill="${mc}" stroke="${o.ink}" stroke-width="${f1(o.lw * 0.7)}" stroke-linejoin="round"/>`);
    }
    if (c.cap2) { // peaked uniform cap (guard / police): crown, band, visor toward the face, badge
      const cc = c.cap2, vx = st.fx;
      g.push(`<path d="M${f1(-R * 0.98)} ${f1(-R * 0.42)} C${f1(-R * 1.08)} ${f1(-R * 1.2)} ${f1(R * 0.9)} ${f1(-R * 1.34)} ${f1(R * 1.02)} ${f1(-R * 0.46)} Z" fill="${cc}" stroke="${o.ink}" stroke-width="${o.lw}" stroke-linejoin="round"/>`);
      g.push(`<path d="M${f1(-R * 0.99)} ${f1(-R * 0.44)} L${f1(R * 1.02)} ${f1(-R * 0.48)} L${f1(R * 1.0)} ${f1(-R * 0.26)} L${f1(-R * 0.97)} ${f1(-R * 0.22)} Z" fill="${c.capBand || sh(cc, -0.3)}" stroke="${o.ink}" stroke-width="${f1(o.lw * 0.8)}" stroke-linejoin="round"/>`);
      g.push(`<path d="M${f1(vx - R * 0.55)} ${f1(-R * 0.24)} Q${f1(vx + R * 0.2)} ${f1(-R * 0.02)} ${f1(vx + R * 0.95)} ${f1(-R * 0.18)} L${f1(vx + R * 0.7)} ${f1(-R * 0.3)} Z" fill="${sh(cc, -0.4)}" stroke="${o.ink}" stroke-width="${f1(o.lw * 0.8)}" stroke-linejoin="round"/>`);
      g.push(`<path d="M${f1(vx)} ${f1(-R * 0.86)} l7 12 l-7 6 l-7 -6 Z" fill="${c.capBadge || '#e3b341'}" stroke="${o.ink}" stroke-width="2.2" stroke-linejoin="round"/>`);
    }
    if (c.headband2) g.push(`<path d="M${-R * 0.98} ${-R * 0.34} Q0 ${-R * 0.66} ${R * 0.98} ${-R * 0.4}" fill="none" stroke="${o.ink}" stroke-width="15" stroke-linecap="round"/><path d="M${-R * 0.98} ${-R * 0.34} Q0 ${-R * 0.66} ${R * 0.98} ${-R * 0.4}" fill="none" stroke="${c.headband2}" stroke-width="8" stroke-linecap="round"/>`);
    if (c.earring) g.push(`<circle cx="${f1(-R * 0.84)}" cy="${f1(R * 0.44)}" r="6" fill="none" stroke="${c.earring}" stroke-width="3"/>`);
    // HAZMAT HELMET (what-if-bunker 2026-12-09; Miko's suited climbers: a round clear helmet with a thick dark rim around
    // the whole head, face fully readable). c.helmet2 = { style: 'bubble' | 'hood', col: suit colour, display: screen
    // colour or false (the in-helmet readout), filter: canister colour or false }
    if (c.helmet2) {
      const hm = c.helmet2, col = hm.col || '#f2c230', hid = `hm${opt.uid}`, Rb = R * 1.34, cy = -R * 0.06;
      // everything drawn so far (hair spikes included) stays inside the helmet
      g.splice(0, g.length, `<clipPath id="${hid}"><circle cx="0" cy="${f1(cy)}" r="${f1(Rb - 3)}"/></clipPath><g clip-path="url(#${hid})">${g.join('')}</g>`);
      if (hm.style === 'hood') { // suit-fabric hood round the head with a clear face window
        const wx = st.fx * 0.55, wy = R * 0.1, wrx = R * 0.86, wry = R * 0.92;
        const outer = `M${f1(-Rb)} ${f1(cy)} a${f1(Rb)} ${f1(Rb * 1.02)} 0 1 0 ${f1(Rb * 2)} 0 a${f1(Rb)} ${f1(Rb * 1.02)} 0 1 0 ${f1(-Rb * 2)} 0 Z`;
        const win = `M${f1(wx - wrx)} ${f1(wy)} a${f1(wrx)} ${f1(wry)} 0 1 0 ${f1(wrx * 2)} 0 a${f1(wrx)} ${f1(wry)} 0 1 0 ${f1(-wrx * 2)} 0 Z`;
        g.push(`<path d="${outer} ${win}" fill="${col}" fill-rule="evenodd" stroke="${o.ink}" stroke-width="${o.lw}"/>`);
        for (const k of [-1, 1]) g.push(`<path d="M${f1(wx + k * wrx * 0.98)} ${f1(wy - R * 0.5)} Q${f1(wx + k * (wrx + R * 0.24))} ${f1(wy)} ${f1(wx + k * wrx * 0.98)} ${f1(wy + R * 0.5)}" fill="none" stroke="${sh(col, -0.25)}" stroke-width="3" opacity="0.7"/>`);
        g.push(`<path d="${win}" fill="#d8f0ff" fill-opacity="0.16" stroke="${o.ink}" stroke-width="${f1(o.lw * 1.2)}"/>`);
        g.push(`<path d="M${f1(wx - wrx * 0.62)} ${f1(wy - wry * 0.58)} Q${f1(wx - wrx * 0.2)} ${f1(wy - wry * 0.86)} ${f1(wx + wrx * 0.3)} ${f1(wy - wry * 0.8)}" fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round" opacity="0.55"/>`);
      } else { // bubble: clear dome over the whole head, rubber neck ring in the suit colour
        g.push(`<circle cx="0" cy="${f1(cy)}" r="${f1(Rb)}" fill="#d8f0ff" fill-opacity="0.14" stroke="${o.ink}" stroke-width="${f1(o.lw * 1.6)}"/>`);
        g.push(`<circle cx="0" cy="${f1(cy)}" r="${f1(Rb - o.lw * 1.4)}" fill="none" stroke="#bfe4f7" stroke-width="2.2" opacity="0.6"/>`);
        g.push(`<path d="M${f1(-Rb * 0.62)} ${f1(cy - Rb * 0.6)} Q${f1(-Rb * 0.1)} ${f1(cy - Rb * 0.94)} ${f1(Rb * 0.42)} ${f1(cy - Rb * 0.8)}" fill="none" stroke="#ffffff" stroke-width="6" stroke-linecap="round" opacity="0.6"/>`);
        g.push(`<path d="M${f1(-Rb * 0.8)} ${f1(cy + Rb * 0.6)} Q0 ${f1(cy + Rb * 0.86)} ${f1(Rb * 0.8)} ${f1(cy + Rb * 0.6)} L${f1(Rb * 0.74)} ${f1(cy + Rb * 0.84)} Q0 ${f1(cy + Rb * 1.12)} ${f1(-Rb * 0.74)} ${f1(cy + Rb * 0.84)} Z" fill="${sh(col, -0.12)}" stroke="${o.ink}" stroke-width="${o.lw}" stroke-linejoin="round"/>`);
      }
      if (hm.display) { // small readout inside the helmet, up by the brow on the face side
        const dx = st.fx + R * 0.18, dy = -R * 0.74;
        g.push(`<rect x="${f1(dx - 15)}" y="${f1(dy - 7)}" width="30" height="14" rx="3" fill="#10201a" stroke="${o.ink}" stroke-width="2"/>` +
          [0, 1, 2, 3].map(i => `<rect x="${f1(dx - 11 + i * 6)}" y="${f1(dy - 3)}" width="4" height="6" fill="${hm.display}" opacity="${i < (hm.bars != null ? hm.bars : 4) ? 1 : 0.18}"/>`).join(''));
      }
      if (hm.filter) { // filter canister at the jaw on the face side
        const fx0 = st.fx + R * 0.62, fy0 = R * 0.86, fc = hm.filter;
        g.push(`<g transform="translate(${f1(fx0)} ${f1(fy0)}) rotate(-28)"><rect x="-15" y="-13" width="30" height="26" rx="7" fill="${fc}" stroke="${o.ink}" stroke-width="${f1(o.lw * 0.8)}"/>` +
          `<rect x="9" y="-15" width="11" height="30" rx="5" fill="${sh(fc, -0.25)}" stroke="${o.ink}" stroke-width="${f1(o.lw * 0.7)}"/><path d="M-8 -6 h12 M-8 0 h12 M-8 6 h12" stroke="${sh(fc, -0.4)}" stroke-width="2.4" stroke-linecap="round"/>` +
          // hm.fanLight: the fan's status light on the canister cap (a colour = running, glowing; absent = no light drawn)
          (hm.fanLight ? `<circle cx="14.5" cy="0" r="9" fill="${hm.fanLight}" opacity="${hm.fanLight === hm.fanOff ? 0 : 0.35}"/><circle cx="14.5" cy="0" r="5" fill="${hm.fanLight}" stroke="${o.ink}" stroke-width="1.6"/>` : '') + `</g>`);
      }
    }
    if (c.bandaid2) g.push(`<g transform="translate(${f1(R * 0.74)} ${f1(R * 0.12)}) rotate(-24)"><rect x="-13" y="-5.5" width="26" height="11" rx="5" fill="#f5cfa8" stroke="${o.ink}" stroke-width="2.6"/><rect x="-4.5" y="-4" width="9" height="8" rx="2" fill="#e3ae86"/></g>`);
    return { svg: g.join(''), R };
  }

  // ---------- torso + outfits (local coords: hip at 0, collar at -th, facing +x) ----------
  function torsoPath(B) {
    if (B.clean) { // straight-sided box with rounded shoulders (Miko/Kiko construction): as wide as the head, no waist
      const hw = B.tw / 2, bw = B.ww / 2, top = -B.th, bot = 9, rs = B.rs || 18, nw2 = (B.neckW + 14) / 2;
      if (B.slope) { const sl = B.slope, tx = B.tw * 0.2;
        return `M${f1(-tx)} ${top} Q${f1(-hw)} ${top} ${f1(-hw)} ${f1(top + sl)} L${f1(-bw)} ${bot - 6} Q${f1(-bw)} ${bot} ${f1(-bw + 6)} ${bot} L${f1(bw - 6)} ${bot} Q${f1(bw)} ${bot} ${f1(bw)} ${bot - 6} L${f1(hw)} ${f1(top + sl)} Q${f1(hw)} ${top} ${f1(tx)} ${top} Z`; }
      if (B.belly) { const bl = B.belly, my = f1((top + rs + bot) * 0.5 + 10); // round belly: sides bulge out below the chest
        return `M${f1(-nw2)} ${top} L${f1(-hw + rs)} ${top} Q${f1(-hw)} ${top} ${f1(-hw)} ${f1(top + rs)} Q${f1(-bw - bl * 1.6)} ${my} ${f1(-bw)} ${bot - 6} Q${f1(-bw)} ${bot} ${f1(-bw + 6)} ${bot} L${f1(bw - 6)} ${bot} Q${f1(bw)} ${bot} ${f1(bw)} ${bot - 6} Q${f1(bw + bl * 1.6)} ${my} ${f1(hw)} ${f1(top + rs)} Q${f1(hw)} ${top} ${f1(hw - rs)} ${top} Z`; }
      return `M${f1(-nw2)} ${top} L${f1(-hw + rs)} ${top} Q${f1(-hw)} ${top} ${f1(-hw)} ${f1(top + rs)} L${f1(-bw)} ${bot - 6} Q${f1(-bw)} ${bot} ${f1(-bw + 6)} ${bot} L${f1(bw - 6)} ${bot} Q${f1(bw)} ${bot} ${f1(bw)} ${bot - 6} L${f1(hw)} ${f1(top + rs)} Q${f1(hw)} ${top} ${f1(hw - rs)} ${top} Z`;
    }
    const th = B.th, tw = B.tw, ww = B.ww, nw = B.neckW + 18, bl = B.belly;
    return `M${-nw / 2} ${-th} Q${f1(-tw / 2 + 6)} ${-th - 1} ${f1(-tw / 2)} ${f1(-th + 24)} Q${f1(-tw / 2 - bl * 0.3 - 2)} ${f1(-th * 0.45)} ${f1(-ww / 2)} -2 Q${f1(-ww / 2)} 9 ${f1(-ww / 2 + 10)} 9 L${f1(ww / 2 - 10)} 9 Q${f1(ww / 2)} 9 ${f1(ww / 2)} -2 Q${f1(tw / 2 + bl + 2)} ${f1(-th * 0.45)} ${f1(tw / 2)} ${f1(-th + 24)} Q${f1(tw / 2 - 6)} ${-th - 1} ${nw / 2} ${-th} Z`;
  }
  // chestMark: {letter:'U', color, style:'big'|'small'|'badge'|'shackle', badge:colour}: drawn as a path (no font), with
  // the ink outline under it like every other line of the character
  function chestMarkSvg(m, B, o, top) {
    if (typeof m === 'string') m = { letter: m };
    const th = B.th, tw = B.tw, st = m.style || 'big', col = m.color || '#f4efe4';
    const small = st === 'small', s = small ? 7 : (st === 'badge' ? 9 : 12), cx = small ? f1(-tw * 0.26) : 4, cy = f1(small ? -th * 0.62 : -th * 0.53);   // between the hood strings and the pocket
    const w = s, h = s * 1.25, sw = small ? 3.6 : 6, iw = sw + o.lw * 1.1;
    let d = `M${-w} ${-h} L${-w} ${f1(h * 0.1)} Q${-w} ${h} 0 ${h} Q${w} ${h} ${w} ${f1(h * 0.1)} L${w} ${-h}`;
    if (st === 'shackle') d = `M${-w} ${-h} L${-w} ${f1(h * 0.1)} Q${-w} ${h} 0 ${h} Q${w} ${h} ${w} ${f1(h * 0.1)} L${w} ${f1(-h * 0.35)}`;
    let g = '';
    if (st === 'badge') g += `<circle cx="0" cy="${f1(h * 0.05)}" r="${f1(s * 2.05)}" fill="${m.badge || '#f4efe4'}" stroke="${o.ink}" stroke-width="${f1(o.lw * 0.62)}"/>`;
    const c2 = st === 'badge' ? (m.color || top) : col;
    g += `<path d="${d}" fill="none" stroke="${o.ink}" stroke-width="${f1(iw)}" stroke-linecap="round" stroke-linejoin="round"/>`;
    g += `<path d="${d}" fill="none" stroke="${c2}" stroke-width="${f1(sw)}" stroke-linecap="round" stroke-linejoin="round"/>`;
    if (st === 'shackle') g += `<path d="M${f1(w - 4)} ${f1(-h * 0.75)} l8 -6" stroke="${o.ink}" stroke-width="${f1(iw * 0.7)}" stroke-linecap="round"/><path d="M${f1(w - 4)} ${f1(-h * 0.75)} l8 -6" stroke="${c2}" stroke-width="${f1(sw * 0.6)}" stroke-linecap="round"/>`;
    return `<g transform="translate(${cx} ${cy})">${g}</g>`;
  }
  function torsoSvg(c, B, o, uid, seated) {
    const th = B.th, tw = B.tw, ww = B.ww;
    const d = torsoPath(B), clip = `t${uid}`;
    const top = c.top, out = c.outfit2 || 'hoodie';
    const under = [], inner = [], over = [];
    const L2 = `stroke="${o.ink}" stroke-width="${f1(o.lw * 0.62)}" stroke-linecap="round" stroke-linejoin="round"`;
    let body = top;
    if (out === 'hoodie' || out === 'zip' || out === 'anorak') {
      // hood bunched behind the neck
      if (B.clean && c.hoodCollar) { /* hood drawn as a front collar */ }
      else if (B.clean) under.push(`<path d="M${f1(-tw * 0.3)} ${f1(-th + 10)} Q${f1(-tw * 0.32)} ${f1(-th - 10)} 0 ${f1(-th - 10)} Q${f1(tw * 0.32)} ${f1(-th - 10)} ${f1(tw * 0.3)} ${f1(-th + 10)} Z" fill="${sh(top, -0.14)}" stroke="${o.ink}" stroke-width="${o.lw}" stroke-linejoin="round"/>`);
      else under.push(`<path d="M${f1(-tw * 0.42)} ${f1(-th + 14)} Q${f1(-tw * 0.5)} ${f1(-th - 26)} ${f1(-tw * 0.06)} ${f1(-th - 24)} Q${f1(tw * 0.22)} ${f1(-th - 22)} ${f1(tw * 0.26)} ${f1(-th + 6)} Z" fill="${sh(top, -0.14)}" stroke="${o.ink}" stroke-width="${o.lw}" stroke-linejoin="round"/>`);
      // c.hoodBlock: colour-block hoodie, the shoulders/upper chest in a second colour (owner 2026-12-12 outfit options)
      if (c.hoodBlock) inner.push(`<path d="M${-tw} ${-th - 4} L${tw} ${-th - 4} L${tw} ${f1(-th * 0.7)} L${-tw} ${f1(-th * 0.7)} Z" fill="${c.hoodBlock}"/><path d="M${-tw} ${f1(-th * 0.7)} L${tw} ${f1(-th * 0.7)}" ${L2}/>`);
      inner.push(`<path d="M${f1(-B.neckW * 0.9)} ${-th - 2} Q${f1(4)} ${f1(-th + 26)} ${f1(B.neckW * 1.1)} ${-th - 2} Z" fill="${c.lining || sh(top, -0.3)}" ${L2}/>`);
      inner.push(`<path d="M${f1(-B.neckW * 1.25)} ${-th - 2} Q${f1(4)} ${f1(-th + 34)} ${f1(B.neckW * 1.4)} ${-th - 2}" fill="none" stroke="${sh(top, -0.18)}" stroke-width="5" opacity="0.8"/>`);
      if (out === 'zip') {
        inner.push(`<path d="M6 ${f1(-th + 22)} L6 9" stroke="${sh(top, -0.35)}" stroke-width="4"/><path d="M6 ${f1(-th + 22)} L6 9" stroke="#d8d4cc" stroke-width="1.6" stroke-dasharray="2 2.5"/><rect x="2.5" y="${f1(-th + 24)}" width="7" height="11" rx="2" fill="#e6e1d6" ${L2}/>`);
      } else if (B.clean) {
        const sc = c.strings || '#f4efe4';
        if (c.hoodCollar) {
          const hw = tw * 0.42, hy = -th;
          over.push(`<path d="M${f1(-hw)} ${hy + 4} C${f1(-hw - 2)} ${hy - 14} ${f1(hw + 2)} ${hy - 14} ${f1(hw)} ${hy + 4} Q${f1(hw + 6)} ${f1(hy + 40)} 4 ${f1(hy + 54)} Q${f1(-hw - 4)} ${f1(hy + 40)} ${f1(-hw)} ${hy + 4} Z" fill="${sh(top, -0.04)}" stroke="${o.ink}" stroke-width="${o.lw}" stroke-linejoin="round"/>`);
          over.push(`<path d="M${f1(-hw * 0.55)} ${hy - 4} Q${f1(-hw * 0.4)} ${f1(hy + 26)} 4 ${f1(hy + 30)} Q${f1(hw * 0.5)} ${f1(hy + 26)} ${f1(hw * 0.6)} ${hy - 4} Z" fill="${c.lining || sh(top, -0.3)}" ${L2}/>`);
          if (!c.chainZip) [[-6, -7], [14, 15]].forEach(([x0, x1]) => over.push(`<path d="M${x0} ${f1(hy + 30)} L${x1} ${f1(hy + 62)}" stroke="${o.ink}" stroke-width="4.4" stroke-linecap="round"/><path d="M${x0} ${f1(hy + 30)} L${x1} ${f1(hy + 62)}" stroke="${sc}" stroke-width="2.2" stroke-linecap="round"/><circle cx="${x1}" cy="${f1(hy + 64)}" r="3.4" fill="${sc}" stroke="${o.ink}" stroke-width="1.6"/>`));
        } else
        [[-7, -9], [13, 15]].forEach(([x0, x1]) => inner.push(`<path d="M${x0} ${f1(-th + 12)} L${x1} ${f1(-th + 40)}" stroke="${o.ink}" stroke-width="4.6" stroke-linecap="round"/><path d="M${x0} ${f1(-th + 12)} L${x1} ${f1(-th + 40)}" stroke="${sc}" stroke-width="2.2" stroke-linecap="round"/>`));
        if (c.chestMark && out !== 'anorak') inner.push(chestMarkSvg(c.chestMark, B, o, top));   // a letter / logo on the chest (owner 2026-12-12: "U" for the channel Unbound)
        if (out === 'anorak') { inner.push(`<rect x="${f1(-ww * 0.36)}" y="${f1(-th * 0.44)}" width="${f1(ww * 0.76)}" height="${f1(th * 0.34)}" rx="6" fill="${sh(top, -0.06)}" ${L2}/><path d="M${f1(-ww * 0.36)} ${f1(-th * 0.44)} L${f1(ww * 0.4)} ${f1(-th * 0.44)} L${f1(ww * 0.38)} ${f1(-th * 0.33)} L${f1(-ww * 0.34)} ${f1(-th * 0.33)} Z" fill="${sh(top, -0.12)}" ${L2}/>` + [-0.18, 0.22].map(k2 => `<circle cx="${f1(ww * k2)}" cy="${f1(-th * 0.37)}" r="3" fill="${c.snap || '#2b2d3a'}"/>`).join('') + `<path d="M6 ${f1(-th + 34)} L6 ${f1(-th * 0.48)}" stroke="${o.ink}" stroke-width="2.4"/>`); }
        else if (c.pocket !== false) inner.push(`<path d="M${f1(-ww * 0.28)} -6 L${f1(-ww * 0.2)} ${f1(-th * 0.38)} L${f1(ww * 0.26)} ${f1(-th * 0.38)} L${f1(ww * 0.34)} -6" fill="none" ${L2}/>`);
      } else {
        const sc = c.strings || '#f4efe4';
        [[-6, -4], [16, 18]].forEach(([x0, x1], i) => inner.push(`<path d="M${x0} ${f1(-th + 14)} Q${x0 - 2 + i * 3} ${f1(-th + 30)} ${x1} ${f1(-th + 44 - i * 4)}" fill="none" stroke="${o.ink}" stroke-width="5.4" stroke-linecap="round"/><path d="M${x0} ${f1(-th + 14)} Q${x0 - 2 + i * 3} ${f1(-th + 30)} ${x1} ${f1(-th + 44 - i * 4)}" fill="none" stroke="${sc}" stroke-width="2.8" stroke-linecap="round"/><rect x="${x1 - 2.5}" y="${f1(-th + 42 - i * 4)}" width="5" height="7" rx="1.5" fill="${c.aglet || sh(sc, -0.2)}" stroke="${o.ink}" stroke-width="1.6"/>`));
        inner.push(`<path d="M${f1(-ww * 0.3)} -9 L${f1(-ww * 0.22)} ${f1(-th * 0.36)} L${f1(ww * 0.34)} ${f1(-th * 0.36)} L${f1(ww * 0.4)} -9 Z" fill="${sh(top, -0.05)}" ${L2}/><path d="M${f1(-ww * 0.22)} ${f1(-th * 0.36)} Q${f1(-ww * 0.16)} -20 ${f1(-ww * 0.28)} -9 M${f1(ww * 0.34)} ${f1(-th * 0.36)} Q${f1(ww * 0.28)} -20 ${f1(ww * 0.38)} -9" fill="none" stroke="${sh(top, -0.3)}" stroke-width="3" opacity="0.7"/>`);
      }
      if (B.clean) inner.push(`<path d="M${-tw} -6 L${tw} -6" ${L2}/>`);
      else inner.push(`<rect x="${-tw}" y="-6" width="${tw * 2}" height="20" fill="${c.rib || sh(top, -0.12)}"/><path d="M${-tw} -6 L${tw} -6" ${L2}/>`);
      if (!B.clean) for (let x = -ww / 2 + 8; x < ww / 2; x += 9) inner.push(`<path d="M${f1(x)} -3 L${f1(x)} 6" stroke="${sh(c.rib || top, -0.3)}" stroke-width="1.6" opacity="0.6"/>`);
    } else if (out === 'jacket' || out === 'bomber' || out === 'denim') {
      body = c.inner || '#f3efe6';
      const jc = top, op = c.jacketCentre ? -4 : 10; // opening at x ~ 4..16 (3/4 view: slightly toward the face); c.jacketCentre: opening in the middle, both sides equal
      if (c.innerPattern === 'stripes') for (let y = -th + 14; y < 0; y += 16) inner.push(`<rect x="-30" y="${y}" width="60" height="7" fill="${c.inner2 || '#2a2a3a'}" opacity="0.9"/>`);
      if (c.innerLogo) inner.push(`<circle cx="${op}" cy="${f1(-th * 0.55)}" r="9" fill="${c.innerLogo}" ${L2}/>`);
      inner.push(`<path d="M${-tw} ${-th - 4} L${op - 7} ${-th - 4} Q${op - 12} ${f1(-th * 0.5)} ${op - 6} 14 L${-tw} 14 Z" fill="${jc}"/><path d="M${tw} ${-th - 4} L${op + 15} ${-th - 4} Q${op + 12} ${f1(-th * 0.5)} ${op + 19} 14 L${tw} 14 Z" fill="${c.jacketCentre ? jc : sh(jc, 0.04)}"/>`);
      inner.push(`<path d="M${op - 7} ${-th - 4} Q${op - 12} ${f1(-th * 0.5)} ${op - 6} 14 M${op + 15} ${-th - 4} Q${op + 12} ${f1(-th * 0.5)} ${op + 19} 14" fill="none" ${L2}/>`);
      if (out === 'denim') {
        inner.push(`<path d="M${f1(-tw * 0.4)} ${f1(-th * 0.66)} L${op - 12} ${f1(-th * 0.66)} M${op + 20} ${f1(-th * 0.66)} L${f1(tw * 0.44)} ${f1(-th * 0.66)}" stroke="${sh(jc, 0.3)}" stroke-width="2" stroke-dasharray="3 3"/>`);
        inner.push(`<rect x="${f1(-tw * 0.34)}" y="${f1(-th * 0.62)}" width="${f1(tw * 0.2)}" height="18" rx="2" fill="${sh(jc, -0.08)}" ${L2}/><rect x="${f1(op + 22)}" y="${f1(-th * 0.62)}" width="${f1(tw * 0.18)}" height="18" rx="2" fill="${sh(jc, -0.08)}" ${L2}/>`);
        [-th * 0.42, -th * 0.22].forEach(y => inner.push(`<circle cx="${op - 9}" cy="${f1(y)}" r="2.6" fill="#e9c46a" stroke="${o.ink}" stroke-width="1.4"/>`));
      } else {
        inner.push(`<rect x="${-tw}" y="-8" width="${tw * 2}" height="22" fill="${c.rib || sh(jc, -0.2)}"/><path d="M${-tw} -8 L${op - 6} -8 M${op + 19} -8 L${tw} -8" ${L2}/>`);
        for (let x = -ww / 2 + 8; x < ww / 2; x += 9) if (x < op - 8 || x > op + 20) inner.push(`<path d="M${f1(x)} -5 L${f1(x)} 7" stroke="${sh(c.rib || jc, -0.3)}" stroke-width="1.6" opacity="0.6"/>`);
        if (c.patch) inner.push(`<circle cx="${f1(tw * 0.3)}" cy="${f1(-th * 0.66)}" r="9" fill="${c.patch}" ${L2}/><path d="M${f1(tw * 0.3 - 4)} ${f1(-th * 0.66)} l3 3 l5 -6" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>`);
        inner.push(`<path d="M${f1(-tw * 0.36)} ${f1(-th * 0.4)} l12 18" stroke="${o.ink}" stroke-width="3" stroke-linecap="round" opacity="0.7"/>`);
      }
      // collar
      const cl = c.jacketCentre ? 1.4 : 1.3, cr = c.jacketCentre ? 1.4 : 1.5;
      if (c.jacketCentre) { const cx = op + 4, L = (k) => `<path d="M${f1(cx + k * 26)} ${-th + 1} L${f1(cx + k * 11)} ${f1(-th + 38)} L${f1(cx + k * 7)} ${-th + 1} Z" fill="${c.collar || sh(jc, -0.12)}" stroke="${o.ink}" stroke-width="${f1(o.lw * 0.75)}" stroke-linejoin="round"/>`; over.push(L(-1) + L(1)); } else
      over.push(`<path d="M${f1(-B.neckW * cl)} ${-th - 2} L${op - 6} ${f1(-th + 30)} L${op - 4} ${-th + 2} Z" fill="${c.collar || sh(jc, -0.12)}" stroke="${o.ink}" stroke-width="${f1(o.lw * 0.75)}" stroke-linejoin="round"/><path d="M${f1(B.neckW * cr)} ${-th - 2} L${op + 16} ${f1(-th + 30)} L${op + 14} ${-th + 2} Z" fill="${c.collar || sh(jc, -0.12)}" stroke="${o.ink}" stroke-width="${f1(o.lw * 0.75)}" stroke-linejoin="round"/>`);
    } else if (out === 'sweater') {
      if (c.top2) for (let y = -th * 0.62; y < -8; y += 22) inner.push(`<rect x="${-tw}" y="${f1(y)}" width="${tw * 2}" height="9" fill="${c.top2}"/>`);
      inner.push(`<path d="M${f1(-B.neckW * 0.95)} ${-th - 2} Q4 ${f1(-th + 16)} ${f1(B.neckW * 1.15)} ${-th - 2}" fill="${sh(top, -0.14)}" stroke="${o.ink}" stroke-width="${f1(o.lw * 0.7)}"/>`);
      if (c.collarShirt) inner.push(`<path d="M${f1(-B.neckW * 0.7)} ${-th + 1} L0 ${-th + 14} L-2 ${-th + 2} Z M${f1(B.neckW * 0.9)} ${-th + 1} L8 ${-th + 14} L10 ${-th + 2} Z" fill="${c.collarShirt}" ${L2}/>`);
      inner.push(`<rect x="${-tw}" y="-7" width="${tw * 2}" height="20" fill="${sh(top, -0.14)}"/><path d="M${-tw} -7 L${tw} -7" ${L2}/>`);
      for (let x = -ww / 2 + 8; x < ww / 2; x += 8) inner.push(`<path d="M${f1(x)} -4 L${f1(x)} 6" stroke="${sh(top, -0.32)}" stroke-width="1.6" opacity="0.6"/>`);
    } else if (out === 'flannel') {
      for (let x = -tw; x < tw; x += 26) inner.push(`<rect x="${x}" y="${-th - 4}" width="9" height="${th + 20}" fill="${c.top2 || sh(top, -0.3)}" opacity="0.55"/>`);
      for (let y = -th; y < 10; y += 26) inner.push(`<rect x="${-tw}" y="${y}" width="${tw * 2}" height="9" fill="${c.top2 || sh(top, -0.3)}" opacity="0.45"/>`);
      inner.push(`<path d="M8 ${-th + 6} L8 9" ${L2}/>`); [0.75, 0.55, 0.35, 0.15].forEach(k => inner.push(`<circle cx="13" cy="${f1(-th * k)}" r="2.6" fill="#f2ead8" stroke="${o.ink}" stroke-width="1.4"/>`));
      inner.push(`<path d="M${f1(-B.neckW * 1.2)} ${-th - 2} L4 ${-th + 18} L4 ${-th + 2} Z M${f1(B.neckW * 1.4)} ${-th - 2} L12 ${-th + 18} L12 ${-th + 2} Z" fill="${sh(top, -0.1)}" ${L2}/>`);
      if (c.inner) inner.push(`<path d="M${f1(-B.neckW * 0.6)} ${-th} L4 ${-th + 14} L${f1(B.neckW * 0.8)} ${-th} Z" fill="${c.inner}"/>`);
    } else if (out === 'windbreaker') { // 90s colour-block windbreaker: diagonal bands, half-zip stand collar, elastic hem
      const A = top, Bc = c.top2 || '#7a5cd6', Cc = c.top3 || '#ffcf4a';
      inner.push(`<path d="M${-tw} ${f1(-th * 0.62)} L${tw} ${f1(-th * 0.42)} L${tw} ${f1(-th * 0.22)} L${-tw} ${f1(-th * 0.42)} Z" fill="${Bc}"/><path d="M${-tw} ${f1(-th * 0.42)} L${tw} ${f1(-th * 0.22)} L${tw} 14 L${-tw} 14 Z" fill="${Cc}"/>`);
      inner.push(`<path d="M${-tw} ${f1(-th * 0.62)} L${tw} ${f1(-th * 0.42)} M${-tw} ${f1(-th * 0.42)} L${tw} ${f1(-th * 0.22)}" ${L2}/>`);
      inner.push(`<path d="M6 ${-th} L6 ${f1(-th * 0.6)}" stroke="${o.ink}" stroke-width="2.4"/><rect x="3" y="${f1(-th * 0.62)}" width="6" height="9" rx="2" fill="#e9e4d8" stroke="${o.ink}" stroke-width="1.4"/>`);
      inner.push(`<rect x="${-tw}" y="-7" width="${tw * 2}" height="20" fill="${sh(Cc, -0.18)}"/><path d="M${-tw} -7 L${tw} -7" ${L2}/>`);
      over.push(`<path d="M${f1(-B.neckW * 1.2)} ${-th + 4} L${f1(-B.neckW * 1.1)} ${-th - 10} Q6 ${-th - 5} ${f1(B.neckW * 1.3)} ${-th - 10} L${f1(B.neckW * 1.4)} ${-th + 4} Q6 ${-th + 9} ${f1(-B.neckW * 1.2)} ${-th + 4} Z" fill="${A}" stroke="${o.ink}" stroke-width="${f1(o.lw * 0.8)}" stroke-linejoin="round"/>`);
    } else if (out === 'jersey') { // baseball jersey: button placket, piping, number 11 (mirror-safe); worn over a long-sleeve tee
      const pc = c.top2 || '#d9503f';
      inner.push(`<path d="M${f1(-B.neckW * 1.1)} ${-th - 2} L5 ${f1(-th + 26)} L${f1(B.neckW * 1.3)} ${-th - 2} Z" fill="${c.inner || '#2b2d3a'}"/>`);
      inner.push(`<path d="M${f1(-B.neckW * 1.1)} ${-th - 2} L5 ${f1(-th + 26)} L${f1(B.neckW * 1.3)} ${-th - 2}" fill="none" stroke="${pc}" stroke-width="5"/><path d="M5 ${f1(-th + 26)} L5 12" stroke="${pc}" stroke-width="4"/>`);
      [0.66, 0.48, 0.3, 0.12].forEach(q => inner.push(`<circle cx="11" cy="${f1(-th * q)}" r="2.6" fill="#f3efe6" stroke="${o.ink}" stroke-width="1.3"/>`));
      const nx = -tw * 0.24, ny = -th * 0.48; [nx - 6, nx + 6].forEach(x => inner.push(`<path d="M${f1(x - 2)} ${f1(ny - 10)} L${f1(x + 2)} ${f1(ny - 13)} L${f1(x + 2)} ${f1(ny + 13)}" fill="none" stroke="${o.ink}" stroke-width="8" stroke-linejoin="round"/><path d="M${f1(x - 2)} ${f1(ny - 10)} L${f1(x + 2)} ${f1(ny - 13)} L${f1(x + 2)} ${f1(ny + 13)}" fill="none" stroke="${pc}" stroke-width="4.5" stroke-linejoin="round"/>`));
    } else if (out === 'overshirt' || out === 'cardigan') { // open shirt / cardigan over an inner tee or collared shirt
      body = c.inner || '#f3efe6';
      if (c.innerLogo) inner.push(`<circle cx="9" cy="${f1(-th * 0.56)}" r="10" fill="${c.innerLogo}" ${L2}/>`);
      if (out === 'cardigan' && c.collarShirt !== false) inner.push(`<path d="M${f1(-B.neckW * 0.9)} ${-th} L4 ${-th + 16} L2 ${-th + 2} Z M${f1(B.neckW * 1.1)} ${-th} L10 ${-th + 16} L12 ${-th + 2} Z" fill="${c.collarShirt || '#ffffff'}" ${L2}/>`);
      const fr = c.view === 'front', eL = fr ? -14 : (out === 'cardigan' ? -8 : -6), eR = fr ? 14 : 24, bL = fr ? -12 : -4, bR = fr ? 12 : 22; // front view: opening centred
      const pL = `M${-tw} ${-th - 4} L${eL} ${-th - 4} L${bL} 14 L${-tw} 14 Z`, pR = `M${tw} ${-th - 4} L${eR} ${-th - 4} L${bR} 14 L${tw} 14 Z`;
      inner.push(`<path d="${pL}" fill="${top}"/><path d="${pR}" fill="${top}"/>`);
      if (c.plaid) { inner.push(`<clipPath id="pl${uid}"><path d="${pL} ${pR}"/></clipPath><g clip-path="url(#pl${uid})">`); for (let x = -tw; x < tw; x += 22) inner.push(`<rect x="${x}" y="${-th - 4}" width="7" height="${th + 20}" fill="${c.plaid}" opacity="0.6"/>`); for (let y = -th; y < 14; y += 22) inner.push(`<rect x="${-tw}" y="${y}" width="${tw * 2}" height="7" fill="${c.plaid}" opacity="0.5"/>`); inner.push(`</g>`); }
      inner.push(`<path d="M${eL} ${-th - 4} L${bL} 14 M${eR} ${-th - 4} L${bR} 14" ${L2}/>`);
      if (out === 'cardigan') { [0.7, 0.5, 0.3, 0.12].forEach(q => inner.push(`<circle cx="${fr ? -20 : -9}" cy="${f1(-th * q)}" r="2.8" fill="${sh(top, -0.35)}" stroke="${o.ink}" stroke-width="1.3"/>`)); inner.push(`<rect x="${-tw}" y="-8" width="${tw + bL}" height="22" fill="${sh(top, -0.12)}"/><rect x="${bR}" y="-8" width="${tw}" height="22" fill="${sh(top, -0.12)}"/><path d="M${-tw} -8 L${bL} -8 M${bR} -8 L${tw} -8" ${L2}/>`); for (let x = -ww / 2 + 6; x < ww / 2; x += 8) if (x < bL - 2 || x > bR) inner.push(`<path d="M${f1(x)} -5 L${f1(x)} 8" stroke="${sh(top, -0.3)}" stroke-width="1.5" opacity="0.6"/>`); }
      else over.push(`<path d="M${f1(-B.neckW * 1.3)} ${-th - 2} L-8 ${-th + 22} L-2 ${-th + 2} Z M${f1(B.neckW * 1.6)} ${-th - 2} L26 ${-th + 22} L18 ${-th + 2} Z" fill="${sh(top, -0.08)}" stroke="${o.ink}" stroke-width="${f1(o.lw * 0.7)}" stroke-linejoin="round"/>`);
    } else if (out === 'coverall') { // one-piece mechanic coverall (pants share the colour): chest zip, name tag, belt
      inner.push(`<path d="M${f1(-B.neckW * 1.0)} ${-th - 2} L5 ${f1(-th + 22)} L${f1(B.neckW * 1.2)} ${-th - 2} Z" fill="${c.inner || '#f3efe6'}"/>`);
      inner.push(`<path d="M5 ${f1(-th + 22)} L5 12" stroke="${sh(top, -0.35)}" stroke-width="4"/><path d="M5 ${f1(-th + 22)} L5 12" stroke="#d8d4cc" stroke-width="1.5" stroke-dasharray="2 2.5"/>`);
      inner.push(`<rect x="${f1(-tw * 0.4)}" y="${f1(-th * 0.66)}" width="28" height="15" rx="4" fill="${c.tag || '#f3efe6'}" stroke="${o.ink}" stroke-width="2"/><path d="M${f1(-tw * 0.4 + 6)} ${f1(-th * 0.66 + 7.5)} L${f1(-tw * 0.4 + 22)} ${f1(-th * 0.66 + 7.5)}" stroke="${c.tagInk || '#d9503f'}" stroke-width="3" stroke-linecap="round"/>`);
      inner.push(`<rect x="${f1(tw * 0.14)}" y="${f1(-th * 0.6)}" width="22" height="24" rx="3" fill="${sh(top, -0.06)}" stroke="${o.ink}" stroke-width="2.2"/>`);
      over.push(`<path d="M${f1(-B.neckW * 1.4)} ${-th - 2} L-4 ${-th + 18} L4 ${-th + 2} Z M${f1(B.neckW * 1.6)} ${-th - 2} L16 ${-th + 18} L8 ${-th + 2} Z" fill="${sh(top, -0.08)}" stroke="${o.ink}" stroke-width="${f1(o.lw * 0.7)}" stroke-linejoin="round"/>`);
    } else if (out === 'varsity') { // letterman jacket: body colour, contrast sleeves (c.sleeve), striped rib collar/hem, big U patch, snaps
      const rb = c.rib || '#f3ead6', st2 = c.top2 || '#ff8a3d';
      inner.push(`<rect x="${-tw}" y="-16" width="${tw * 2}" height="26" fill="${rb}"/><rect x="${-tw}" y="-9" width="${tw * 2}" height="4" fill="${st2}"/><rect x="${-tw}" y="-2" width="${tw * 2}" height="4" fill="${st2}"/><path d="M${-tw} -16 L${tw} -16" ${L2}/>`);
      inner.push(`<path d="M6 ${f1(-th + 26)} L6 -16" ${L2}/>`);
      [0.72, 0.52, 0.32].forEach(q => inner.push(`<circle cx="6" cy="${f1(-th * q)}" r="3.2" fill="${rb}" stroke="${o.ink}" stroke-width="1.6"/>`));
      const ux = -tw * 0.24, uy = -th * 0.62, U0 = `M${f1(ux - 9)} ${f1(uy - 11)} L${f1(ux - 9)} ${f1(uy + 2)} Q${f1(ux - 9)} ${f1(uy + 11)} ${f1(ux)} ${f1(uy + 11)} Q${f1(ux + 9)} ${f1(uy + 11)} ${f1(ux + 9)} ${f1(uy + 2)} L${f1(ux + 9)} ${f1(uy - 11)}`;
      inner.push(`<path d="${U0}" fill="none" stroke="${o.ink}" stroke-width="13" stroke-linecap="round"/><path d="${U0}" fill="none" stroke="${rb}" stroke-width="9" stroke-linecap="round"/><path d="${U0}" fill="none" stroke="${st2}" stroke-width="4" stroke-linecap="round"/>`);
      over.push(`<path d="M${f1(-B.neckW * 1.3)} ${-th - 1} L6 ${f1(-th + 28)} L${f1(B.neckW * 1.5)} ${-th - 1}" fill="none" stroke="${o.ink}" stroke-width="14" stroke-linejoin="round"/><path d="M${f1(-B.neckW * 1.3)} ${-th - 1} L6 ${f1(-th + 28)} L${f1(B.neckW * 1.5)} ${-th - 1}" fill="none" stroke="${rb}" stroke-width="9" stroke-linejoin="round"/><path d="M${f1(-B.neckW * 1.3)} ${-th - 1} L6 ${f1(-th + 28)} L${f1(B.neckW * 1.5)} ${-th - 1}" fill="none" stroke="${st2}" stroke-width="3" stroke-linejoin="round"/>`);
      inner.push(`<path d="M${f1(-B.neckW * 1.1)} ${-th} L6 ${f1(-th + 26)} L${f1(B.neckW * 1.3)} ${-th} Z" fill="${c.inner || '#2b2d44'}"/>`);
    } else if (out === 'lockcrew') { // crewneck sweatshirt, raglan contrast sleeves (c.sleeve), big open padlock graphic
      const lc = c.top2 || '#ffcf4a';
      inner.push(`<path d="M${f1(-B.neckW * 0.95)} ${-th - 2} Q4 ${f1(-th + 16)} ${f1(B.neckW * 1.15)} ${-th - 2}" fill="${sh(top, -0.14)}" stroke="${o.ink}" stroke-width="${f1(o.lw * 0.7)}"/>`);
      inner.push(`<rect x="${-tw}" y="-7" width="${tw * 2}" height="20" fill="${sh(top, -0.14)}"/><path d="M${-tw} -7 L${tw} -7" ${L2}/>`);
      const lx = 2, ly = -th * 0.46;
      inner.push(`<path d="M${lx - 10} ${f1(ly - 12)} L${lx - 10} ${f1(ly - 24)} Q${lx - 10} ${f1(ly - 38)} ${lx + 3} ${f1(ly - 38)} Q${lx + 16} ${f1(ly - 38)} ${lx + 16} ${f1(ly - 26)}" fill="none" stroke="${o.ink}" stroke-width="10" stroke-linecap="round"/><path d="M${lx - 10} ${f1(ly - 12)} L${lx - 10} ${f1(ly - 24)} Q${lx - 10} ${f1(ly - 38)} ${lx + 3} ${f1(ly - 38)} Q${lx + 16} ${f1(ly - 38)} ${lx + 16} ${f1(ly - 26)}" fill="none" stroke="${c.lining || '#e9e4d8'}" stroke-width="5" stroke-linecap="round"/>`);
      inner.push(`<rect x="${lx - 18}" y="${f1(ly - 14)}" width="36" height="30" rx="6" fill="${lc}" stroke="${o.ink}" stroke-width="${f1(o.lw * 0.8)}"/><circle cx="${lx}" cy="${f1(ly - 1)}" r="4" fill="${o.ink}"/><path d="M${lx} ${f1(ly)} L${lx} ${f1(ly + 8)}" stroke="${o.ink}" stroke-width="3.4" stroke-linecap="round"/>`);
      inner.push(`<path d="M${lx + 22} ${f1(ly - 30)} l6 -5 M${lx + 24} ${f1(ly - 20)} l8 -1" stroke="${lc}" stroke-width="2.6" stroke-linecap="round"/>`);
    } else if (out === 'track') { // track jacket: high zip collar, contrast side panels, sleeve stripes (c.sleeveStripe)
      const pc = c.top2 || '#f3ead6';
      inner.push(`<path d="M${f1(-ww / 2 - 4)} ${f1(-th + 30)} L${f1(-ww * 0.3)} ${f1(-th + 30)} L${f1(-ww * 0.26)} 12 L${f1(-ww / 2 - 4)} 12 Z M${f1(ww / 2 + 4)} ${f1(-th + 30)} L${f1(ww * 0.32)} ${f1(-th + 30)} L${f1(ww * 0.3)} 12 L${f1(ww / 2 + 4)} 12 Z" fill="${pc}"/>`);
      inner.push(`<path d="M${f1(-ww * 0.3)} ${f1(-th + 30)} L${f1(-ww * 0.26)} 12 M${f1(ww * 0.32)} ${f1(-th + 30)} L${f1(ww * 0.3)} 12" ${L2}/>`);
      inner.push(`<path d="M6 ${-th} L6 9" stroke="${sh(top, -0.35)}" stroke-width="4"/><path d="M6 ${-th} L6 9" stroke="#d8d4cc" stroke-width="1.6" stroke-dasharray="2 2.5"/><rect x="2.5" y="${f1(-th * 0.5)}" width="7" height="11" rx="2" fill="#d8d4cc" stroke="${o.ink}" stroke-width="1.4"/>`);
      inner.push(`<rect x="${-tw}" y="-8" width="${tw * 2}" height="20" fill="${sh(top, -0.16)}"/><path d="M${-tw} -8 L${tw} -8" ${L2}/>`);
      over.push(`<path d="M${f1(-B.neckW * 1.25)} ${-th + 6} L${f1(-B.neckW * 1.15)} ${-th - 14} Q6 ${-th - 8} ${f1(B.neckW * 1.35)} ${-th - 14} L${f1(B.neckW * 1.45)} ${-th + 6} Q6 ${-th + 12} ${f1(-B.neckW * 1.25)} ${-th + 6} Z" fill="${sh(top, -0.06)}" stroke="${o.ink}" stroke-width="${f1(o.lw * 0.8)}" stroke-linejoin="round"/><path d="M6 ${-th - 10} L6 ${-th + 9}" stroke="${o.ink}" stroke-width="2"/>`);
    } else { // tee
      inner.push(`<path d="M${f1(-B.neckW * 0.85)} ${-th - 2} Q4 ${f1(-th + 18)} ${f1(B.neckW * 1.05)} ${-th - 2} Z" fill="${c.skin}" ${L2}/>`);
      if (c.logo2) inner.push(`<circle cx="8" cy="${f1(-th * 0.52)}" r="14" fill="${c.logo2}" ${L2}/>`);
    }
    if (c.block) { // colour-block: lower half in a second colour, split on a slant with a piping line
      inner.push(`<path d="M${-tw} ${f1(-th * 0.5)} L${tw} ${f1(-th * 0.32)} L${tw} 14 L${-tw} 14 Z" fill="${c.block}"/><path d="M${-tw} ${f1(-th * 0.5)} L${tw} ${f1(-th * 0.32)}" stroke="${c.piping || '#f3ead6'}" stroke-width="4"/><path d="M${-tw} ${f1(-th * 0.5 - 2.5)} L${tw} ${f1(-th * 0.32 - 2.5)} M${-tw} ${f1(-th * 0.5 + 2.5)} L${tw} ${f1(-th * 0.32 + 2.5)}" stroke="${o.ink}" stroke-width="1.4"/>`);
    }
    if (c.chainZip) { // zipper made of chain links that breaks open at the chest (Unbound)
      const zc = c.chainZip, top0 = -th * 0.5;
      inner.push(`<path d="M6 ${f1(-th + 30)} L-2 ${f1(top0)} L14 ${f1(top0)} Z" fill="${c.inner || '#f3efe6'}" stroke="${o.ink}" stroke-width="${f1(o.lw * 0.6)}" stroke-linejoin="round"/>`);
      for (let y = -6, i = 0; y > top0 + 4; y -= 11, i++) inner.push(i % 2 ? `<rect x="3" y="${f1(y - 7)}" width="6" height="12" rx="3" fill="none" stroke="${o.ink}" stroke-width="4.6"/><rect x="3" y="${f1(y - 7)}" width="6" height="12" rx="3" fill="none" stroke="${zc}" stroke-width="2.2"/>` : `<rect x="1" y="${f1(y - 4)}" width="10" height="7" rx="3.5" fill="none" stroke="${o.ink}" stroke-width="4.6"/><rect x="1" y="${f1(y - 4)}" width="10" height="7" rx="3.5" fill="none" stroke="${zc}" stroke-width="2.2"/>`);
      inner.push(`<path d="M-2 ${f1(top0 - 2)} l-5 -5 M14 ${f1(top0 - 2)} l5 -5 M6 ${f1(top0 - 6)} l0 -6" stroke="${zc}" stroke-width="2.4" stroke-linecap="round"/>`);
    }
    // side-cast accessories (any outfit): tie, chest badge, skirt/dress hem over the legs
    const cx0 = c.view === 'front' ? 0 : 9; // where the shirt opening is (front view: centred)
    if (c.tie) inner.push(`<path d="M${cx0 - 6} ${-th + 4} L${cx0 + 6} ${-th + 4} L${cx0 + 3} ${-th + 14} L${cx0 + 8} ${f1(-th * 0.34)} L${cx0} ${f1(-th * 0.26)} L${cx0 - 8} ${f1(-th * 0.34)} L${cx0 - 3} ${-th + 14} Z" fill="${c.tie}" ${L2}/>`);
    if (c.badge) over.push(`<path d="M${f1(-tw * 0.26)} ${f1(-th * 0.72)} l4.5 9 l10 1.4 l-7.2 7 l1.7 10 l-9 -4.7 l-9 4.7 l1.7 -10 l-7.2 -7 l10 -1.4 Z" fill="${c.badge}" stroke="${o.ink}" stroke-width="2.2" stroke-linejoin="round"/>`);
    if (c.skirt) { const sy = -th * 0.26, sl = seated ? Math.min(c.skirtLen || 70, 34) : c.skirtLen || 70,   /* seated (crush 2026-12-13): the hem stops at the lap, never through the seat or floor */ w0 = B.ww / 2 + 2, w1 = B.ww / 2 + 22;
      over.push(`<path d="M${f1(-w0)} ${f1(sy)} L${f1(w0)} ${f1(sy)} L${f1(w1)} ${f1(sl - 6)} Q${f1(w1)} ${f1(sl)} ${f1(w1 - 8)} ${f1(sl)} L${f1(-w1 + 8)} ${f1(sl)} Q${f1(-w1)} ${f1(sl)} ${f1(-w1)} ${f1(sl - 6)} Z" fill="${c.skirt}" stroke="${o.ink}" stroke-width="${o.lw}" stroke-linejoin="round"/>` +
        `<path d="M${f1(-w0 * 0.4)} ${f1(sy + 12)} L${f1(-w1 * 0.5)} ${f1(sl - 4)} M${f1(w0 * 0.4)} ${f1(sy + 12)} L${f1(w1 * 0.5)} ${f1(sl - 4)}" stroke="${sh(c.skirt, -0.25)}" stroke-width="2.4" stroke-linecap="round"/>`); }
    if (c.vest2) { // puffer vest over the outfit
      const vc = c.vest2;
      over.push(`<g clip-path="url(#${clip})"><path d="M${-tw} ${-th - 4} L-8 ${-th - 4} L-2 14 L${-tw} 14 Z M${tw} ${-th - 4} L22 ${-th - 4} L18 14 L${tw} 14 Z" fill="${vc}"/>` + [-0.8, -0.58, -0.36, -0.14].map(k => `<path d="M${-tw} ${f1(th * k)} L-4 ${f1(th * k + 3)} M20 ${f1(th * k + 3)} L${tw} ${f1(th * k)}" stroke="${sh(vc, -0.25)}" stroke-width="3"/>`).join('') + `</g><path d="M-8 ${-th - 4} L-2 9 M22 ${-th - 4} L18 9" fill="none" ${L2}/>`);
    }
    // knitted Christmas pattern on a sweater (owner 2026-12-08 gate 3: "the reindeer jumper your grandma knitted"):
    // a cream band of zigzag + snowflakes across the chest, a reindeer face with antlers and a red nose in the middle
    if (c.knit === 'reindeer') {
      const cr = c.knitColor || '#f3ead6', yb = -th * 0.74, hb = th * 0.5;
      inner.push(`<rect x="${-tw}" y="${f1(yb)}" width="${tw * 2}" height="${f1(hb)}" fill="${sh(top, -0.12)}"/>`);
      let zz = ''; for (let x = -tw; x <= tw; x += 12) zz += `${x === -tw ? 'M' : 'L'}${x} ${f1(yb + ((x / 12) % 2 ? 6 : 0))}`;
      let zb = ''; for (let x = -tw; x <= tw; x += 12) zb += `${x === -tw ? 'M' : 'L'}${x} ${f1(yb + hb - ((x / 12) % 2 ? 6 : 0))}`;
      inner.push(`<path d="${zz}" fill="none" stroke="${cr}" stroke-width="4"/><path d="${zb}" fill="none" stroke="${cr}" stroke-width="4"/>`);
      [-0.62, 0.66].forEach(k => { const x = tw * k * 0.5, y = yb + hb * 0.5; inner.push(`<path d="M${f1(x - 8)} ${f1(y)} L${f1(x + 8)} ${f1(y)} M${f1(x)} ${f1(y - 8)} L${f1(x)} ${f1(y + 8)} M${f1(x - 6)} ${f1(y - 6)} L${f1(x + 6)} ${f1(y + 6)} M${f1(x + 6)} ${f1(y - 6)} L${f1(x - 6)} ${f1(y + 6)}" stroke="${cr}" stroke-width="2.6" stroke-linecap="round"/>`); });
      const rx = 4, ry = yb + hb * 0.56; // reindeer face, centred on the chest
      inner.push(`<path d="M${rx - 9} ${f1(ry - 12)} l-8 -14 m4 6 l-8 -2 M${rx + 9} ${f1(ry - 12)} l8 -14 m-4 6 l8 -2" stroke="#8a5a32" stroke-width="3.4" stroke-linecap="round" fill="none"/>` +
        `<ellipse cx="${rx}" cy="${f1(ry)}" rx="11" ry="14" fill="#9a6a3e" stroke="${o.ink}" stroke-width="2"/><circle cx="${rx - 4}" cy="${f1(ry - 4)}" r="1.8" fill="${o.ink}"/><circle cx="${rx + 4}" cy="${f1(ry - 4)}" r="1.8" fill="${o.ink}"/>` +
        `<circle cx="${rx}" cy="${f1(ry + 8)}" r="5" fill="#e0262f" stroke="${o.ink}" stroke-width="1.6"/>`);
    }
    // food down the front (owner 2026-12-08 gate 3: "tips your whole tray down your shirt. Spaghetti. Everywhere.")
    if (c.mess === 'spaghetti') {
      const sc = '#c8452c', nd = '#f2cf72';
      inner.push(`<path d="M${f1(-tw * 0.3)} ${f1(-th * 0.86)} q14 -8 26 4 q10 12 24 2 q8 14 -4 22 q-16 8 -10 24 q-12 10 -24 -4 q-14 6 -18 -10 q-10 -14 6 -38 Z" fill="${sc}" opacity="0.92"/>`);
      inner.push(`<path d="M${f1(tw * 0.12)} ${f1(-th * 0.4)} q10 -6 18 4 q4 12 -8 14 q-14 2 -10 -18 Z" fill="${sc}" opacity="0.85"/><circle cx="${f1(-tw * 0.2)}" cy="${f1(-th * 0.24)}" r="5" fill="${sc}"/>`);
      [[-0.36, -0.8, 40], [-0.1, -0.7, 60], [0.06, -0.5, 30], [-0.24, -0.46, 52]].forEach(([kx, ky, len]) => inner.push(
        `<path d="M${f1(tw * kx)} ${f1(th * ky)} q8 ${f1(len * 0.3)} -2 ${f1(len * 0.6)} q-8 ${f1(len * 0.3)} 4 ${f1(len * 0.5)}" fill="none" stroke="${nd}" stroke-width="3.6" stroke-linecap="round"/>`));
    }
    // assemble: fill, inner details, shading, rim, outline
    let s = under.join('') + `<clipPath id="${clip}"><path d="${d}"/></clipPath><path d="${d}" fill="${body}"/>`;
    s += `<g clip-path="url(#${clip})">${inner.join('')}`;
    s += `<ellipse cx="${f1(-o.lsl * tw * 0.66)}" cy="${f1(-th * 0.4)}" rx="${f1(tw * 0.36)}" ry="${f1(th * 0.9)}" fill="#1a1430" opacity="${B.clean ? 0 : 0.2}"/>`; // cel shadow
    if (!B.clean) {
    s += `<path d="M${f1(-tw * 0.5)} ${f1(-th + 6)} Q0 ${f1(-th + 30)} ${f1(tw * 0.5)} ${f1(-th + 6)} L${tw} ${-th - 10} L${-tw} ${-th - 10} Z" fill="#1a1430" opacity="0.1"/>`; // under the head
    s += `<path d="M${f1(o.lsl * tw * 0.36)} ${f1(-th + 30)} Q${f1(o.lsl * tw * 0.42)} ${f1(-th * 0.5)} ${f1(o.lsl * tw * 0.34)} -16" fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round" opacity="0.22"/>`; // highlight
    s += `<path d="M${f1(-tw * 0.3)} ${f1(-th * 0.62)} q8 6 4 14 M${f1(tw * 0.32)} ${f1(-th * 0.7)} q-6 8 -2 16" fill="none" stroke="${o.ink}" stroke-width="2" stroke-linecap="round" opacity="0.45"/>`; // folds
    }
    s += `</g>`;
    if (o.rimCol) s += rim(d, `${clip}r`, o.rimCol, -o.lsl * 4, 3, 0.35); // thin soft rim on every rig (a wide one reads as a stripe on the cloth)
    if (B.clean && c.hoodCollar) s += `<path d="${d}" fill="none" stroke="${o.ink}" stroke-width="${o.lw}" stroke-linejoin="round"/>`; // outline first so the raised hood sits on top
    s += over.join('');
    if (c.emblem === 'chain') { // brand mark: a broken chain link (Unbound)
      const ec = c.emblemColor || '#ffb347', ex = c.emblemX != null ? tw * c.emblemX : -tw * 0.24, ey = c.emblemY != null ? -th * c.emblemY : -th + 76;
      const link = (x, y, r, dash) => `<rect x="${f1(x - 9)}" y="${f1(y - 5.5)}" width="18" height="11" rx="5.5" transform="rotate(${r} ${f1(x)} ${f1(y)})" fill="none" stroke="${o.ink}" stroke-width="6.4"${dash}/><rect x="${f1(x - 9)}" y="${f1(y - 5.5)}" width="18" height="11" rx="5.5" transform="rotate(${r} ${f1(x)} ${f1(y)})" fill="none" stroke="${ec}" stroke-width="3.2"${dash}/>`;
      if (c.emblemPatch) s += `<rect x="${f1(ex - 22)}" y="${f1(ey - 19)}" width="44" height="36" rx="9" fill="${c.emblemPatch}" stroke="${o.ink}" stroke-width="${f1(o.lw * 0.7)}"/><rect x="${f1(ex - 18)}" y="${f1(ey - 15)}" width="36" height="28" rx="6" fill="none" stroke="${sh(c.emblemPatch, 0.35)}" stroke-width="1.4" stroke-dasharray="3 2.5"/>`;
      s += link(ex - 7, ey + 3, -32, '') + link(ex + 8, ey - 6, -32, ' stroke-dasharray="30 8"');
      s += `<path d="M${f1(ex + 17)} ${f1(ey - 16)} l4 -4 M${f1(ex + 20)} ${f1(ey - 9)} l6 -1" stroke="${ec}" stroke-width="2.4" stroke-linecap="round"/>`;
    }
    if (!(B.clean && c.hoodCollar)) s += `<path d="${d}" fill="none" stroke="${o.ink}" stroke-width="${o.lw}" stroke-linejoin="round"/>`;
    const IK = `stroke="${o.ink}" stroke-width="${o.lw}" stroke-linejoin="round" stroke-linecap="round"`;
    if (c.belt) { s += `<rect x="-6" y="-17" width="30" height="9" fill="${c.belt}" stroke="${o.ink}" stroke-width="2.2"/><rect x="4" y="-19" width="10" height="13" rx="2" fill="none" stroke="${c.buckle || '#c9a050'}" stroke-width="3"/>`; }
    if (c.chestFlaps) { [[-tw * 0.3, 1], [tw * 0.34, 0]].forEach(([x]) => { s += `<path d="M${f1(x - 13)} ${f1(-th * 0.66)} L${f1(x + 13)} ${f1(-th * 0.66)} L${f1(x + 12)} ${f1(-th * 0.56)} Q${f1(x)} ${f1(-th * 0.52)} ${f1(x - 12)} ${f1(-th * 0.56)} Z" fill="${sh(c.top, -0.1)}" stroke="${o.ink}" stroke-width="2.4" stroke-linejoin="round"/><circle cx="${f1(x)}" cy="${f1(-th * 0.56)}" r="2.4" fill="${c.buckle || '#c9a050'}" stroke="${o.ink}" stroke-width="1.2"/>`; }); }
    if (c.highCollar) { const hc = c.top, w0 = B.neckW * 2.5; // tall stand-up funnel collar, open at the front
      s += `<path d="M${f1(-w0)} ${-th + 8} L${f1(-w0 - 8)} ${-th - 14} Q4 ${-th - 22} ${f1(w0 + 12)} ${-th - 14} L${f1(w0 + 4)} ${-th + 8} L16 ${-th + 24} L10 ${-th - 6} L2 ${-th + 22} Z" fill="${hc}" ${IK}/>`;
      s += `<path d="M${f1(-w0 + 6)} ${-th - 16} Q4 ${-th - 22} ${f1(w0 + 2)} ${-th - 16} L10 ${-th - 6} Z" fill="${sh(hc, -0.3)}"/>`;
      s += `<path d="M2 ${-th + 22} L10 ${-th - 6} L16 ${-th + 24}" fill="none" stroke="${o.ink}" stroke-width="2.6" stroke-linejoin="round"/>`;
    }
    if (c.overalls) { // dungarees: bib + straps in the pants colour, one strap snapped loose and hanging (Unbound)
      const oc = c.pants, by = -th * 0.56, bw2 = tw * 0.3;
      s += `<path d="M${f1(-bw2)} ${f1(by)} L${f1(bw2 + 6)} ${f1(by)} L${f1(bw2 + 8)} 10 L${f1(-bw2 - 2)} 10 Z" fill="${oc}" ${IK}/>`;
      s += `<rect x="${f1(-bw2 * 0.5)}" y="${f1(by + 12)}" width="${f1(bw2 * 1.2)}" height="22" rx="3" fill="${sh(oc, -0.08)}" stroke="${o.ink}" stroke-width="2.4"/><path d="M${f1(-bw2 * 0.5 + 4)} ${f1(by + 18)} L${f1(bw2 * 0.7 - 4)} ${f1(by + 18)}" stroke="${sh(oc, 0.3)}" stroke-width="1.6" stroke-dasharray="3 3"/>`;
      s += `<path d="M${f1(bw2 + 2)} ${f1(by + 2)} L${f1(tw * 0.38)} ${f1(-th + 2)}" stroke="${o.ink}" stroke-width="13" stroke-linecap="round"/><path d="M${f1(bw2 + 2)} ${f1(by + 2)} L${f1(tw * 0.38)} ${f1(-th + 2)}" stroke="${oc}" stroke-width="8" stroke-linecap="round"/>`;
      s += `<circle cx="${f1(bw2 + 1)}" cy="${f1(by + 4)}" r="5" fill="${c.buckle || '#ffc94a'}" stroke="${o.ink}" stroke-width="2.2"/>`;
      const hx = -bw2 + 2; // loose strap hanging from the far corner, buckle swinging
      s += `<path d="M${f1(hx)} ${f1(by + 2)} Q${f1(hx - 14)} ${f1(by + 30)} ${f1(hx - 8)} ${f1(by + 56)}" fill="none" stroke="${o.ink}" stroke-width="13" stroke-linecap="round"/><path d="M${f1(hx)} ${f1(by + 2)} Q${f1(hx - 14)} ${f1(by + 30)} ${f1(hx - 8)} ${f1(by + 56)}" fill="none" stroke="${oc}" stroke-width="8" stroke-linecap="round"/>`;
      s += `<rect x="${f1(hx - 15)}" y="${f1(by + 54)}" width="14" height="10" rx="2" fill="none" stroke="${o.ink}" stroke-width="5"/><rect x="${f1(hx - 15)}" y="${f1(by + 54)}" width="14" height="10" rx="2" fill="none" stroke="${c.buckle || '#ffc94a'}" stroke-width="2.6"/>`;
    }
    if (c.longCoat) { // open long coat over the outfit: tails to the knees, lapels, belt loops
      const cc = c.longCoat, L = c.coatLen || 78, x0 = ww / 2 + 3;
      const tail = (sg) => `M${f1(sg * x0)} -20 L${f1(sg * (x0 + 10))} ${L} Q${f1(sg * (x0 - 8))} ${L + 6} ${f1(sg * 12)} ${L} L${f1(sg * 12)} -20 Z`;
      s += `<path d="${tail(-1)}" fill="${sh(cc, -0.06)}" ${IK}/><path d="${tail(1)}" fill="${cc}" ${IK}/>`;
      s += `<path d="M${-tw / 2} ${-th + 20} L${-tw / 2} 0 L-10 0 L-10 ${f1(-th * 0.5)} L${f1(-B.neckW * 1.2)} ${-th} Z M${tw / 2} ${-th + 20} L${tw / 2} 0 L20 0 L20 ${f1(-th * 0.5)} L${f1(B.neckW * 1.4)} ${-th} Z" fill="${cc}" ${IK}/>`;
      s += `<path d="M${f1(-B.neckW * 1.2)} ${-th} L-24 ${f1(-th * 0.66)} L-10 ${f1(-th * 0.5)} M${f1(B.neckW * 1.4)} ${-th} L34 ${f1(-th * 0.66)} L20 ${f1(-th * 0.5)}" fill="none" stroke="${o.ink}" stroke-width="2.6" stroke-linejoin="round"/>`;
      s += `<path d="M${-tw / 2 + 6} -6 L-12 -6 M${tw / 2 - 6} -6 L22 -6" stroke="${sh(cc, -0.3)}" stroke-width="5"/>`;
      [0.36, 0.2].forEach(q => { s += `<circle cx="-16" cy="${f1(-th * q)}" r="3.4" fill="${sh(cc, -0.35)}" stroke="${o.ink}" stroke-width="1.4"/>`; });
    }
    if (c.waistJacket) { // a jacket tied round the waist: back flap hanging behind the legs, thick band, big sleeve knot + sleeves hanging
      const jc = c.waistJacket;
      s = `<path d="M${f1(-ww / 2 - 8)} -14 L${f1(-ww / 2 - 18)} 64 Q4 74 ${f1(ww / 2 + 18)} 64 L${f1(ww / 2 + 8)} -14 Z" fill="${sh(jc, -0.16)}" ${IK}/>` + s;
      s += `<path d="M${f1(-ww / 2 - 8)} -26 Q4 -16 ${f1(ww / 2 + 8)} -26 L${f1(ww / 2 + 8)} 4 Q4 14 ${f1(-ww / 2 - 8)} 4 Z" fill="${jc}" ${IK}/>`;
      s += `<path d="M-2 -10 Q-16 22 -22 58 L-4 62 Q2 26 10 -6 Z M8 -10 Q24 18 34 52 L50 44 Q34 12 18 -10 Z" fill="${sh(jc, -0.04)}" ${IK}/>`;
      s += `<path d="M-22 52 L-4 56 M34 46 L48 38" stroke="${sh(jc, -0.3)}" stroke-width="5"/>`;
      s += `<ellipse cx="7" cy="-10" rx="14" ry="11" fill="${jc}" ${IK}/>`;
      if (c.waistJacket2) for (let x = -ww / 2; x < ww / 2; x += 14) s += `<path d="M${f1(x)} -22 L${f1(x)} 2" stroke="${c.waistJacket2}" stroke-width="3" opacity="0.6"/>`;
    }
    if (c.bigScarf) { // chunky knit scarf wrapped high round the neck, one long tail down the front with fringe
      const sc = c.bigScarf, s2 = c.bigScarf2 || sh(sc, -0.2);
      s += `<path d="M${f1(-tw * 0.44)} ${-th + 6} Q4 ${-th + 34} ${f1(tw * 0.48)} ${-th + 6} L${f1(tw * 0.46)} ${-th - 12} Q4 ${-th + 10} ${f1(-tw * 0.42)} ${-th - 12} Z" fill="${sc}" ${IK}/>`;
      s += `<path d="M${f1(tw * 0.16)} ${-th + 18} L${f1(tw * 0.34)} ${-th + 20} L${f1(tw * 0.32)} -4 L${f1(tw * 0.12)} -6 Z" fill="${sc}" ${IK}/>`;
      for (let y = -th + 36; y < -10; y += 18) s += `<path d="M${f1(tw * 0.12 + 1)} ${y} L${f1(tw * 0.33 - 1)} ${y + 1}" stroke="${s2}" stroke-width="6"/>`;
      for (let x = tw * 0.13; x < tw * 0.33; x += 5) s += `<path d="M${f1(x)} -5 l0 9" stroke="${o.ink}" stroke-width="4.2" stroke-linecap="round"/><path d="M${f1(x)} -5 l0 9" stroke="${sc}" stroke-width="2" stroke-linecap="round"/>`;
      for (let x = -tw * 0.36; x < tw * 0.42; x += 12) s += `<path d="M${f1(x)} ${-th - 6} l4 10" stroke="${s2}" stroke-width="2.4" stroke-linecap="round"/>`;
    }
    if (c.backpack) { // backpack: body peeking past both shoulders behind, straps + chest clip in front
      const bc = c.backpack;
      s = `<path d="M${f1(-tw / 2 - 12)} ${-th + 30} Q${f1(-tw / 2 - 16)} ${-th - 10} 4 ${-th - 14} Q${f1(tw / 2 + 16)} ${-th - 10} ${f1(tw / 2 + 12)} ${-th + 30} L${f1(tw / 2 + 12)} ${f1(-th * 0.25)} L${f1(-tw / 2 - 12)} ${f1(-th * 0.25)} Z" fill="${sh(bc, -0.08)}" ${IK}/>` + s;
      [[-tw * 0.3, -tw * 0.22], [tw * 0.34, tw * 0.26]].forEach(([x0, x1]) => { s += `<path d="M${f1(x0)} ${-th + 2} L${f1(x1)} ${f1(-th * 0.3)}" stroke="${o.ink}" stroke-width="13" stroke-linecap="round"/><path d="M${f1(x0)} ${-th + 2} L${f1(x1)} ${f1(-th * 0.3)}" stroke="${bc}" stroke-width="8" stroke-linecap="round"/>`; });
      s += `<path d="M${f1(-tw * 0.26)} ${f1(-th * 0.6)} L${f1(tw * 0.3)} ${f1(-th * 0.6)}" stroke="${o.ink}" stroke-width="6"/><path d="M${f1(-tw * 0.26)} ${f1(-th * 0.6)} L${f1(tw * 0.3)} ${f1(-th * 0.6)}" stroke="${sh(bc, -0.25)}" stroke-width="3"/><rect x="-2" y="${f1(-th * 0.6 - 5)}" width="12" height="10" rx="2" fill="${c.buckle || '#ffc94a'}" stroke="${o.ink}" stroke-width="2"/>`;
    }
    if (c.scarf2) s += `<path d="M${f1(-tw * 0.32)} ${-th + 2} Q4 ${-th + 26} ${f1(tw * 0.36)} ${-th + 2} L${f1(tw * 0.34)} ${-th + 16} Q4 ${-th + 40} ${f1(-tw * 0.3)} ${-th + 16} Z" fill="${c.scarf2}" stroke="${o.ink}" stroke-width="${o.lw}" stroke-linejoin="round"/><path d="M${f1(-tw * 0.14)} ${-th + 26} l-8 44 l16 2 l4 -42 Z" fill="${sh(c.scarf2, -0.1)}" stroke="${o.ink}" stroke-width="${o.lw}" stroke-linejoin="round"/>`;
    if (c.headphones2) { const hc = c.headphones2; s += `<path d="M${f1(-tw * 0.28)} ${-th + 6} Q4 ${-th + 34} ${f1(tw * 0.32)} ${-th + 6}" fill="none" stroke="${o.ink}" stroke-width="10" stroke-linecap="round"/><path d="M${f1(-tw * 0.28)} ${-th + 6} Q4 ${-th + 34} ${f1(tw * 0.32)} ${-th + 6}" fill="none" stroke="${sh(hc, -0.35)}" stroke-width="4" stroke-linecap="round"/>` + [[-tw * 0.3, -14], [tw * 0.34, 14]].map(([x, r]) => `<g transform="translate(${f1(x)} ${-th + 4}) rotate(${r})"><rect x="-11" y="-14" width="22" height="28" rx="9" fill="${hc}" stroke="${o.ink}" stroke-width="${o.lw * 0.8}"/><rect x="-5" y="-7" width="10" height="14" rx="4" fill="${sh(hc, -0.3)}"/></g>`).join(''); }
    if (c.strap) s += `<path d="M${f1(-tw * 0.36)} ${-th + 6} L${f1(tw * 0.38)} -4" stroke="${o.ink}" stroke-width="12" stroke-linecap="round"/><path d="M${f1(-tw * 0.36)} ${-th + 6} L${f1(tw * 0.38)} -4" stroke="${c.strap}" stroke-width="6" stroke-linecap="round"/>`;
    if (c.suitTape) s += `<g transform="translate(${f1(-tw * 0.2)} ${f1(-th * 0.42)}) rotate(-18)"><rect x="-20" y="-7" width="40" height="14" fill="${c.suitTape}" stroke="${o.ink}" stroke-width="2"/></g><g transform="translate(${f1(-tw * 0.2)} ${f1(-th * 0.42)}) rotate(24)"><rect x="-18" y="-6" width="36" height="12" fill="${sh(c.suitTape, 0.08)}" stroke="${o.ink}" stroke-width="2"/></g>`; // old spare: duct-tape patch
    if (c.pin) s += `<circle cx="${f1(-tw * 0.22)}" cy="${f1(-th * 0.7)}" r="7" fill="${c.pin}" stroke="${o.ink}" stroke-width="2.4"/><circle cx="${f1(-tw * 0.22 + 2)}" cy="${f1(-th * 0.7 - 2)}" r="2" fill="#fff" opacity="0.8"/>`;
    return s;
  }

  // ---------- the rig ----------
  function rigV2(actor, t, ctx, s) {
    const { c, f, S, uid, ex, swapT, talking, look, tt, ta } = s;
    // back view: arms hang down along the back (a reaching sit pose would stick out sideways)
    const pose = c.back && (s.poseName === 'climb' || s.poseName === 'write' || s.poseName === 'earPress') ? s.pose   // earPress: palm and head against a door, seen from behind (bunker c07 2026-12-09)
        // write: marker up on a wall seen from behind (c02 rules)
        // up a ladder seen from behind: the hands stay up on the rungs (what-if-bunker)
      // a seated clap seen from behind (crush 2026-12-14 owner sheet: "clapping hands not visible"): hands up by the head, clapping
      : c.back && s.poseName === 'sitClap' ? Object.assign({}, s.pose, (() => { const k = Math.abs(Math.sin((tt || 0) * Math.PI * 2.2)); return { fa1: 132, ba1: -132, fa2: 18 + 22 * k, ba2: -18 - 22 * k, backFront: 0, lean: 3 }; })())
      : c.back ? Object.assign({}, s.pose, (s.pose.bl1 || 0) > 60 ? { ba1: 5, ba2: 8, fa1: 5, fa2: 8, backFront: 0, lean: 3 } : { ba1: 6, ba2: 4, fa1: 6, fa2: 4, backFront: 0 })   // seated: hands resting on the thighs (Miko)
      // a seated extra (class, audience): hands resting on the thighs like Miko's seated crowds, not reaching out
      : actor.seat && actor.extra && (s.pose.bl1 || 0) > 60 ? Object.assign({}, s.pose, { ba1: 22, ba2: 10, fa1: 20, fa2: 12, backFront: 0, lean: 3 }) : s.pose;
    const B = Object.assign({}, BODY2[c.build || 'hero'] || BODY2.hero, c.dims || {});
    B.clean = c.shape2 === 'clean';
    const o = { ink: c.line || LINE, lw: c.lineW || 4.2, ls: (ctx.lightSide || 1), rimCol: ctx.rim || c.rimDefault || null, flat: !!c.flatLimbs };
    o.lsl = o.ls * f; // light side in mirrored (local) coordinates
    const lean = pose.lean || 0;
    const kneeB = add([-f * B.hipX * 0.5, 0], dir(pose.bl1, f), B.l1), footB = add(kneeB, dir(pose.bl1 - pose.bl2, f), B.l2);
    const kneeF = add([f * B.hipX * 0.5, 0], dir(pose.fl1, f), B.l1), footF = add(kneeF, dir(pose.fl1 - pose.fl2, f), B.l2);
    const soleH = (c.shoeStyle === 'oval' ? 8.5 : 12) * B.shoe;
    // SEATED BACK VIEW (owner 2026-12-07: "where are their legs, how are they sitting"): the hips rest ON the chair seat
    // (0.46 m = 130 px at 440 px / 1.55 m), not at the cartoon shin length (76 px, which sank the body through the seat);
    // from behind the thighs go away into depth (hidden), the shins hang from the seat edge to the floor.
    const seatedBack = !!c.back && (pose.bl1 || 0) > 60;
    const groundOff = seatedBack ? (c.seatPx || 130) : Math.max(footB[1], footF[1]) + soleH;
    const a = lean * f * D;
    const toT = (p) => [p[0] * f * Math.cos(a) - p[1] * Math.sin(a), p[0] * f * Math.sin(a) + p[1] * Math.cos(a)];
    const neck = toT([0, -B.th]);
    const aw = B.armW;
    const shX = B.clean ? B.tw / 2 - aw[0] * 0.2 : 0, shY = B.clean ? -B.th + aw[0] / 2 + 3 + (B.shDrop || 0) : 0; // clean: arms hang from the box's shoulder corners
    const shB = B.clean ? toT([-(B.shB != null ? B.shB : shX), shY]) : toT([-(B.tw / 2 - aw[0] / 2) * 0.92, -B.th + aw[0] / 2 + 8]), shF = B.clean ? toT([B.shF != null ? B.shF : shX, shY]) : toT([(B.tw / 2 - aw[0] / 2) * 0.9, -B.th + aw[0] / 2 + 8]);
    const spl = B.splay || 0; // arms held out a little more (wide bodies: belly / lats)
    let elB = add(shB, dir(pose.ba1 - spl, f), B.a1), handB = add(elB, dir(pose.ba1 - spl + pose.ba2, f), B.a2);
    // ARM RULE (staging plan step 1; vanshs22 "active hands in front", mromidev "arms outside the torso"): the far
    // hand is never lost behind the body. Measured on the pose actually drawn (blends included), for every pose:
    //  - an ACTIVE far hand (raised above the lower torso) that falls over the torso is drawn in FRONT of it;
    //  - a RESTING far hand over the torso swings back until it clears the body edge.
    const torsoHalf = B.tw / 2, overTorso = p => Math.abs(p[0] * f) < torsoHalf - B.hand * 0.25 && p[1] > -B.th - 12 && p[1] < 14;
    let farFront = false;
    if (overTorso(handB) && !((pose.backFront || 0) > 0.5)) {
      if (handB[1] < -B.th * 0.38) farFront = true;
      else for (let k = 4; k <= 48 && overTorso(handB); k += 4) {
        elB = add(shB, dir(pose.ba1 - spl - k, f), B.a1); handB = add(elB, dir(pose.ba1 - spl - k + pose.ba2, f), B.a2);
      }
    }
    const elF = add(shF, dir(pose.fa1 + spl, f), B.a1), handF = add(elF, dir(pose.fa1 + spl + pose.fa2, f), B.a2);
    const R = B.R * (c.headScale || 1);
    const hd = B.neckL + R * 0.88;
    const headC = [neck[0] + Math.sin((lean + (pose.tilt || 0) * 0.3) * D) * f * hd, neck[1] - Math.cos(lean * D) * hd - (s.breath || 0) * 0.5];
    const sleeve = c.sleeve || (['jacket', 'bomber', 'denim'].includes(c.outfit2) ? c.top : c.top);
    const shortSleeve = c.outfit2 === 'tee' && !c.longSleeve;
    const g = [];
    if (!actor.noShadow && !pose.lift) g.push(`<ellipse cx="0" cy="${f1(groundOff + 2)}" rx="${f1(B.tw * 0.62)}" ry="11" fill="#140f24" opacity="0.28"/>`);
    // rounded shoulder cap (Miko): the top of the sleeve is a soft round bump at the body's corner, one shape with the arm
    const ragl = (back) => {
      if (!B.clean || c.raglan === false) return [];
      const s1 = back ? -1 : 1, sx = back ? (B.shB != null ? B.shB : shX) : (B.shF != null ? B.shF : shX), a0 = aw[0];
      const cc = toT([s1 * (sx + a0 * 0.02), shY + a0 * 0.12]), rx = a0 * 0.6, ry = a0 * 0.5;
      return [`M${f1(cc[0] - rx)} ${f1(cc[1])} a${f1(rx)} ${f1(ry)} 0 1 0 ${f1(rx * 2)} 0 a${f1(rx)} ${f1(ry)} 0 1 0 ${f1(-rx * 2)} 0 Z`];
    };
    const armSvg = (sh0, el, hd0, back) => {
      const col = back && !B.clean ? sh(sleeve, -0.14) : sleeve;
      const d = norm([hd0[0] - el[0], hd0[1] - el[1]]);
      const wrist = add(hd0, d, -B.hand * 0.35);
      let out = '';
      if (shortSleeve) {
        out += limb([sh0, el, wrist], [aw[0] - 6, aw[1] - 7, aw[2] - 6], back ? sh(c.skin, -0.12) : c.skin, o, { gloss: false });
        const sEnd = [U.lerp(sh0[0], el[0], 0.55), U.lerp(sh0[1], el[1], 0.55)];
        if (B.clean) { // flared short sleeve with a flat hem (no balloon)
          const ud = norm([el[0] - sh0[0], el[1] - sh0[1]]), un = [-ud[1], ud[0]], r0 = aw[0] / 2 + 1, r1 = aw[0] / 2 + 4;
          const a1 = add(sh0, un, r0), a2 = add(sh0, un, -r0), b1 = add(sEnd, un, r1), b2 = add(sEnd, un, -r1);
          out += solid([`M${P(a1)} L${P(b1)} L${P(b2)} L${P(a2)} C${P(add(a2, ud, -r0 * 1.33))} ${P(add(a1, ud, -r0 * 1.33))} ${P(a1)} Z`], col, o);
        } else out += solid([capsule(sh0, sEnd, aw[0] + 2, aw[0] - 1)], col, o);
      } else if (c.rolled) { // sleeves rolled up past the elbow: forearm shows, chunky roll band
        out += limb([sh0, el, wrist], [aw[0] - 6, aw[1] - 7, aw[2] - 6], back && !B.clean ? sh(c.skin, -0.12) : c.skin, o, { gloss: false });
        const rEnd = [U.lerp(el[0], wrist[0], 0.28), U.lerp(el[1], wrist[1], 0.28)];
        out += limb([sh0, el, rEnd], [aw[0], aw[1], aw[1] - 1], col, o, { extra: ragl(back) });
        const fd = norm([wrist[0] - el[0], wrist[1] - el[1]]);
        out += solid([capsule(add(rEnd, fd, -4), add(rEnd, fd, 1), aw[1] + 1, aw[1] + 1)], c.rollColor || sh(col, 0.12), o);
      } else {
        out += limb([sh0, el, wrist], aw, col, o, { extra: ragl(back) });
        if (c.overShort) { const ud = norm([el[0] - sh0[0], el[1] - sh0[1]]), un = [-ud[1], ud[0]], r0 = aw[0] / 2 + 2, r1 = aw[0] / 2 + 5, sE = [U.lerp(sh0[0], el[0], 0.6), U.lerp(sh0[1], el[1], 0.6)];
          const a1 = add(sh0, un, r0), a2 = add(sh0, un, -r0), b1 = add(sE, un, r1), b2 = add(sE, un, -r1);
          out += solid([`M${P(a1)} L${P(b1)} L${P(b2)} L${P(a2)} C${P(add(a2, ud, -r0 * 1.33))} ${P(add(a1, ud, -r0 * 1.33))} ${P(a1)} Z`], c.overShort, o);
          if (c.top2) out += `<path d="M${P(add(sE, ud, -3))} m${f1(un[0] * r1)} ${f1(un[1] * r1)} l${f1(-un[0] * r1 * 2)} ${f1(-un[1] * r1 * 2)}" stroke="${c.top2}" stroke-width="3.5"/>`; }
        if (c.shoulderPatch) { // flat rectangular panel over the top of the shoulder (field-jacket style)
          const ud = norm([el[0] - sh0[0], el[1] - sh0[1]]), un = [-ud[1], ud[0]], hw = aw[0] / 2 + 1.5;
          const p0 = add(sh0, ud, -aw[0] * 0.32), p1 = add(sh0, ud, B.a1 * 0.3);
          const poly = `M${P(add(p0, un, hw))} L${P(add(p1, un, hw))} L${P(add(p1, un, -hw))} L${P(add(p0, un, -hw))} Z`;
          out += `<clipPath id="sp${uid}${back ? 'b' : 'f'}"><path d="${limbD([sh0, el, wrist], aw)}"/></clipPath><g clip-path="url(#sp${uid}${back ? 'b' : 'f'})"><path d="${poly}" fill="${c.shoulderPatch}"/>` +
            `<path d="M${P(add(p1, un, hw))} L${P(add(p1, un, -hw))}" stroke="${o.ink}" stroke-width="${f1(o.lw * 0.8)}"/><path d="M${P(add(add(p1, ud, -4), un, hw))} L${P(add(add(p1, ud, -4), un, -hw))}" stroke="${sh(c.shoulderPatch, 0.3)}" stroke-width="1.6" stroke-dasharray="3 3"/></g>`; }
        if (c.underCuff) out += solid([capsule(add(wrist, d, -13), add(wrist, d, 1), aw[2] + 3, aw[2] + 3)], c.underCuff, o);
        if (c.sleeveStripe) { const pth = `M${P(sh0)} L${P(el)} L${P(add(wrist, d, -8))}`; out += `<path d="${pth}" fill="none" stroke="${o.ink}" stroke-width="9" stroke-linejoin="round" opacity="0.9"/><path d="${pth}" fill="none" stroke="${c.sleeveStripe}" stroke-width="5.5" stroke-linejoin="round"/>`; }
        if (c.elbowPatch) out += `<circle cx="${f1(el[0])}" cy="${f1(el[1])}" r="${f1(aw[1] * 0.34)}" fill="${c.elbowPatch}" stroke="${o.ink}" stroke-width="2.4"/>`;
        if (c.cuffs !== false) out += solid([capsule(add(wrist, d, c.thinCuff ? -5 : -9), wrist, aw[2] + (c.thinCuff ? 1 : 3), aw[2] + (c.thinCuff ? 1 : 3))], back ? sh(c.cuff || sh(sleeve, -0.15), -0.12) : (c.cuff || sh(sleeve, -0.15)), o);
      }
      let hm = (pose.fist || 0) > 0.5 ? 'fist' : c.hands;
      if (hm === 'auto') hm = hd0[1] < sh0[1] + B.a1 * 0.75 ? 'open' : 'ball'; // resting hands are small balls, gesturing hands open up
      const hs = hm === 'open' && B.handOpen ? B.handOpen : B.hand;
      out += hand(add(wrist, d, hs * 0.1), d, hs, back ? sh(c.handColor || c.skin, -0.12) : (c.handColor || c.skin), o, f, hm);
      return out;
    };
    const legSvg = (hipP, knee, foot, back) => {
      const col = back ? sh(c.pants, -0.14) : c.pants;
      const d = norm([foot[0] - knee[0], foot[1] - knee[1]]);
      const footEnd = add(foot, d, -B.legW[2] * (c.shoeStyle === 'oval' ? 0.45 : 0.7));   // the trouser leg ends inside the shoe, never a round end poking out under it (owner 2026-12-12)
    let out = limb([hipP, knee, footEnd], B.legW, col, o, { gloss: !!c.legStreak, fold: !c.legStreak });
      if (c.pantsCuff) out += solid([capsule(add(footEnd, d, -12), add(footEnd, d, -3), B.legW[2] + 2, B.legW[2] + 2)], sh(col, -0.18), o);
      if (c.cargo) { const side = hipP[0] < 0 ? -1 : 1, pc = [U.lerp(hipP[0], knee[0], 0.78) + side * (B.legW[0] * 0.18), U.lerp(hipP[1], knee[1], 0.78)], pw = B.legW[0] * 0.62, ph = B.legW[0] * 0.7;
        out += `<rect x="${f1(pc[0] - pw / 2)}" y="${f1(pc[1] - ph / 2)}" width="${f1(pw)}" height="${f1(ph)}" rx="3" fill="${sh(col, 0.06)}" stroke="${o.ink}" stroke-width="2.4"/><path d="M${f1(pc[0] - pw / 2 - 1)} ${f1(pc[1] - ph / 2 + 7)} L${f1(pc[0] + pw / 2 + 1)} ${f1(pc[1] - ph / 2 + 7)} L${f1(pc[0] + pw / 2 + 1)} ${f1(pc[1] - ph / 2 - 1)} L${f1(pc[0] - pw / 2 - 1)} ${f1(pc[1] - ph / 2 - 1)} Z" fill="${sh(col, -0.06)}" stroke="${o.ink}" stroke-width="2.2"/><circle cx="${f1(pc[0])}" cy="${f1(pc[1] - ph / 2 + 4)}" r="2.2" fill="${c.buckle || '#c9a050'}" stroke="${o.ink}" stroke-width="1.2"/>`; }
      if (c.jogger) out += solid([capsule(add(foot, d, -34 * B.shoe), add(foot, d, -24 * B.shoe), B.legW[2] + 5, B.legW[2] + 3)], sh(col, -0.1), o);
      if (c.socks) out += solid([capsule(add(foot, d, -26 * B.shoe), add(foot, d, -20 * B.shoe), B.legW[2] - 2, B.legW[2] - 2)], c.socks, o);
      // look.legStrap (c09, 2026-12-08: "his leg strapped up"): a white bandage wrapped round the near shin, knee to ankle
      if (c.legStrap && !back) { const a0 = [U.lerp(knee[0], foot[0], 0.12), U.lerp(knee[1], foot[1], 0.12)], a1 = [U.lerp(knee[0], foot[0], 0.82), U.lerp(knee[1], foot[1], 0.82)];
        out += solid([capsule(a0, a1, B.legW[1] + 4, B.legW[2] + 4)], '#f6f3ec', o);
        for (let k = 1; k <= 4; k++) { const u0 = 0.12 + k * 0.14, p0 = [U.lerp(knee[0], foot[0], u0), U.lerp(knee[1], foot[1], u0)], w0 = B.legW[1] + 3;
          out += `<path d="M${f1(p0[0] - w0)} ${f1(p0[1] - 5)} L${f1(p0[0] + w0)} ${f1(p0[1] + 5)}" stroke="#c9c2b4" stroke-width="2.4" stroke-linecap="round"/>`; } }
      const shin = (back ? pose.bl1 - pose.bl2 : pose.fl1 - pose.fl2);
      const lifted = foot[1] < groundOff - soleH - 4;
      out += shoe(add(foot, [0, 1], c.shoeStyle === 'oval' ? 1 : -2), f, B.shoe, c, o, lifted ? -shin * 0.6 : 0, back);
      return out;
    };
    const hipB = [-f * B.hipX * 0.5, -6], hipF = [f * B.hipX * 0.5, -6];
    const backFront = farFront || (pose.backFront || 0) > 0.5 || (c.view === 'front' && ((pose.front || 0) > 0.5 || (B.clean && c.armsOver))); // far arm reaches forward across the chest: draw it over the torso
    // BACK VIEW (owner 2026-12-07: students sit facing the board, seen from behind, like Miko's back shots): no face,
    // hair over the back of the head, a plain back of the top, both arms behind the body, legs hidden by the chair
    const backView = !!c.back;
    if (backView) {
      // SEATED, FACING THE BOARD (owner 2026-12-07: sideways thighs looked "creepy and weird"): seen from straight behind,
      // the thighs go forward under the desk and are hidden by the body; only the shins show under the seat, side by
      // side, dropping to the floor a little further back (higher on screen), with the heels of the shoes.
      if (seatedBack) for (const side of [-1, 1]) {
        const col = sh(c.pants || '#3a4660', -0.12), x = side * Math.max(10, B.hipX * 0.42);
        const top = [x, 18], foot = [x + side * 2, groundOff - soleH - 10];
        g.push(limb([top, [x + side * 1, (top[1] + foot[1]) / 2], foot], [B.legW[1], B.legW[1], B.legW[2]], col, o, { gloss: false, fold: false }));
        const hw = B.legW[2] * 0.62 + 2, sc = sh(c.shoes || '#2a2a2e', -0.45);   // heel seen from behind: small and dark, never a white disc
        g.push(`<path d="M${f1(foot[0] - hw)} ${f1(foot[1] - 2)} Q${f1(foot[0] - hw)} ${f1(foot[1] + soleH + 2)} ${f1(foot[0])} ${f1(foot[1] + soleH + 2)} Q${f1(foot[0] + hw)} ${f1(foot[1] + soleH + 2)} ${f1(foot[0] + hw)} ${f1(foot[1] - 2)} Z" fill="${sc}" stroke="${o.ink}" stroke-width="${o.lw}" stroke-linejoin="round"/>`);
      }
      // seated: forearms go forward onto the desk, so from behind the hands are hidden by the body (owner: a hand
      // dangling beside the chair read as a stray "round part"); only the upper arm and the elbow show at the side.
      // STANDING, SEEN FROM BEHIND (board 2026-12-08: a kid turned away was a legless torso): both legs, as in the side view
      if (!seatedBack) { g.push(legSvg(hipB, kneeB, footB, true)); g.push(legSvg(hipF, kneeF, footF, false)); }
      if (seatedBack) {
        const tuck = (shp, el) => { const e2 = [shp[0] + (el[0] - shp[0]) * 0.9, shp[1] + (el[1] - shp[1]) * 0.8]; return [e2, [e2[0] * 0.25, e2[1] + 6]]; };
        const [eB, hB] = tuck(shB, elB), [eF, hF] = tuck(shF, elF);
        g.push(armSvg(shB, eB, hB, true)); g.push(armSvg(shF, eF, hF, false));
      } else { g.push(armSvg(shB, elB, handB, true)); g.push(armSvg(shF, elF, handF, false)); }
      const tp = torsoPath(B), top = c.top || '#5a7a9e';
      g.push(`<g transform="rotate(${f1(lean * f)})"><path d="${tp}" fill="${top}" stroke="${o.ink}" stroke-width="${o.lw}" stroke-linejoin="round"/>` +
        `<path d="M0 ${f1(-B.th + 14)} L0 ${f1(-14)}" stroke="${sh(top, -0.18)}" stroke-width="3" opacity="0.5"/>` +
        `<path d="M${f1(-B.tw * 0.3)} ${f1(-B.th + 4)} Q0 ${f1(-B.th + 22)} ${f1(B.tw * 0.3)} ${f1(-B.th + 4)}" fill="none" stroke="${sh(top, -0.25)}" stroke-width="3" opacity="0.6"/></g>`);
    } else {
    if (!backFront) g.push(armSvg(shB, elB, handB, true));
    if (pose.armsBack) g.push(armSvg(shF, elF, handF, false));   // hands behind the back: the near arm goes behind the body too
    g.push(legSvg(hipB, kneeB, footB, true));
    g.push(legSvg(hipF, kneeF, footF, false));
    g.push(`<g transform="rotate(${f1(lean * f)}) scale(${f} 1)">${torsoSvg(c, B, o, uid, (pose.bl1 || 0) > 60)}</g>`);
    if (backFront) g.push(armSvg(shB, elB, handB, true));
    }
    // neck (short, slightly narrower than Miko's noodle but the same idea)
    // long hair that falls behind the neck (HAIR2 underNeck, owner 2026-12-13 Nia): drawn here so the neck sits in front of it
    if (!backView && !c.hoodUp && c.hairStyle2 && HAIR2[c.hairStyle2]) { const Rh = B.R * (c.headScale || 1), hh = HAIR2[c.hairStyle2](c, `hr${uid}u`, o, Rh);
      if (hh.underNeck && hh.back) g.push(`<g transform="translate(${P(headC)}) translate(${f1((pose.hdx || 0) * f)} 0) rotate(${f1((pose.tilt || 0) * f)}) scale(${f1(f * (pose.hsx || 1))} 1)">${hh.back}</g>`); }
    const nk0 = add(neck, [0, 1], 6), nk1 = [U.lerp(neck[0], headC[0], 0.7), U.lerp(neck[1], headC[1], 0.7)];
    if (B.clean) g.push(solid([capsule(nk0, nk1, B.neckW, B.neckW)], c.neckColor || c.skin, o));
    else g.push(solid([capsule(nk0, nk1, B.neckW, B.neckW)], c.skin, o) + `<path d="M${P(add(nk0, [1, 0], -B.neckW * 0.5 + 3))} L${P(add(nk1, [1, 0], -B.neckW * 0.5 + 3))}" stroke="${sh(c.skin, -0.25)}" stroke-width="${f1(B.neckW * 0.35)}" opacity="0.5" transform="scale(1 1)"/>`);
    if (backView) {
      const R = B.R * (c.headScale || 1), d = HEAD2.round(R), bald = ['bald', 'none'].includes(c.hairStyle2 || 'none'), hc = bald ? c.skin : (c.hair || '#2b211c'), id = `bk${uid}`;
      let hs = `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${c.skin}"/>`;
      hs += `<g clip-path="url(#${id})"><path d="M${f1(-R * 1.1)} ${f1(R * (bald ? -2 : 0.5))} Q0 ${f1(R * (bald ? -2 : 0.72))} ${f1(R * 1.1)} ${f1(R * (bald ? -2 : 0.5))} L${f1(R * 1.1)} ${f1(-R * 1.2)} L${f1(-R * 1.1)} ${f1(-R * 1.2)} Z" fill="${hc}"/>` +
        `<ellipse cx="${f1(-R * 0.3)}" cy="${f1(-R * 0.45)}" rx="${f1(R * 0.35)}" ry="${f1(R * 0.2)}" fill="#ffffff" opacity="0.12"/></g>`;
      if (['long', 'wavy'].includes(c.hairStyle2)) hs += `<path d="M${f1(-R * 0.98)} ${f1(R * 0.1)} Q${f1(-R * 1.0)} ${f1(R * 1.5)} 0 ${f1(R * 1.55)} Q${f1(R * 1.0)} ${f1(R * 1.5)} ${f1(R * 0.98)} ${f1(R * 0.1)} Z" fill="${hc}" stroke="${o.ink}" stroke-width="${o.lw}"/>`;
      hs += `<path d="${d}" fill="none" stroke="${o.ink}" stroke-width="${f1(o.lw * 1.1)}"/>`;
      if (c.hairStyle2 === 'bun') hs += `<circle cx="0" cy="${f1(-R * 0.92)}" r="${f1(R * 0.3)}" fill="${hc}" stroke="${o.ink}" stroke-width="${o.lw}"/>`;
      if (c.hairStyle2 === 'ponytail') hs += `<path d="M${f1(-R * 0.16)} ${f1(R * 0.3)} Q${f1(-R * 0.3)} ${f1(R * 1.3)} 0 ${f1(R * 1.45)} Q${f1(R * 0.3)} ${f1(R * 1.3)} ${f1(R * 0.16)} ${f1(R * 0.3)} Z" fill="${hc}" stroke="${o.ink}" stroke-width="${o.lw}"/>`;
      if (c.cap2) hs += `<path d="M${f1(-R * 1.02)} ${f1(-R * 0.2)} Q0 ${f1(-R * 1.55)} ${f1(R * 1.02)} ${f1(-R * 0.2)} Z" fill="${c.cap2}" stroke="${o.ink}" stroke-width="${o.lw}"/>`;
      if (c.helmet2) hs = `<circle cx="0" cy="${f1(-R * 0.06)}" r="${f1(R * 1.34)}" fill="${c.helmet2.col || '#f2c230'}" stroke="${o.ink}" stroke-width="${o.lw}"/><path d="M${f1(-R * 0.9)} ${f1(-R * 0.5)} Q0 ${f1(-R * 1.1)} ${f1(R * 0.9)} ${f1(-R * 0.5)}" fill="none" stroke="${sh(c.helmet2.col || '#f2c230', -0.2)}" stroke-width="3"/>`;   // hazmat hood from behind
      g.push(`<g transform="translate(${P(headC)}) translate(${f1((pose.hdx || 0) * f)} 0) rotate(${f1((pose.tilt || 0) * f)}) scale(${f1(pose.hsx || 1)} 1)">${hs}</g>`);
      if (actor.hold && window.Props) g.push(window.Props.held(actor.hold, handF, f, tt, actor));   // seen from behind: the marker in the raised hand (c02)
    } else {
    const head = headV2(c, ex, tt, { uid, id: actor.id || actor.who, talk: talking, vis: s.vis, look, swapT, ta, glowColor: ctx.glowColor, mirror: f }, B, o);
    g.push(`<g transform="translate(${P(headC)}) translate(${f1((pose.hdx || 0) * f)} 0) rotate(${f1((pose.tilt || 0) * f)}) scale(${f1(f * (pose.hsx || 1))} 1)">${head.svg}</g>`);
    if (actor.hold && window.Props) g.push(window.Props.held(actor.hold, handF, f, tt, actor));
    if (!pose.armsBack) g.push(armSvg(shF, elF, handF, false));
    }
    if (actor.holdBack && window.Props) g.push(window.Props.held(actor.holdBack, handB, f, tt, actor));
    // place in world (same convention as character.js)
    // a person on a chair (actor.seat): hips ON the seat (0.46 m = 130 px), not at the cartoon shin height (76 px),
    // which sank the body through the seat (owner 2026-12-07)
    const seatLift = actor.seat && !seatedBack && (pose.bl1 || 0) > 60 ? (actor.seatPx || c.seatPx || 130) - groundOff : 0;
    const bob = pose.bob || 0, lift = (pose.lift || 0) + (actor.lift || 0) + seatLift, rot = (pose.rot || 0) * f;
    const tx = actor._x || 0, ty = actor._y || 0;
    const tr = `translate(${f1(tx)} ${f1(ty)}) scale(${f1(S * 1000) / 1000}) translate(0 ${f1(-groundOff - bob - lift)}) rotate(${f1(rot)} 0 ${f1(groundOff)})`;
    let glow = '';
    if (actor.glow) glow = `<g filter="url(#glowBig)" opacity="${actor.glowOpacity != null ? actor.glowOpacity : 0.9}"><g transform="${tr}"><path d="${torsoPath(B)}" fill="${actor.glow}" stroke="${actor.glow}" stroke-width="40" transform="rotate(${f1(lean * f)})"/><circle cx="${f1(headC[0])}" cy="${f1(headC[1])}" r="${f1(R + 18)}" fill="${actor.glow}"/></g></g>`;
    let svg = glow + `<g transform="${tr}"${actor.opacity != null ? ` opacity="${actor.opacity}"` : ''}>${g.join('')}</g>`;
    if (actor.silhouette) svg = `<g filter="url(#silhouette)">${svg}</g>`;
    const toW = (p) => { const r = rot * D, cy0 = groundOff; const x = p[0], y = p[1] - cy0; const xr = x * Math.cos(r) - y * Math.sin(r), yr = x * Math.sin(r) + y * Math.cos(r); return [tx + xr * S, ty + (yr + cy0 - groundOff - bob - lift) * S]; };
    // feet: the floor point, raised by actor.lift (liftM: up a ladder / on the rig, 2026-12-08) so boxes and checks see where they stand
    const anchors = { armsBack: !!pose.armsBack, handF: toW(handF), handB: toW(handB), head: toW(headC), headTop: toW([headC[0], headC[1] - R - 14]), mouth: toW([headC[0] + f * R * 0.2, headC[1] + R * 0.45]), chest: toW([neck[0], neck[1] + B.th * 0.35]), footF: toW(footF), footB: toW(footB), kneeF: toW(kneeF), kneeB: toW(kneeB), feet: [tx, ty - (actor.lift || 0) * S], scale: S, facing: f };
    return { svg, anchors };
  }

  // ---------- v2 robot buddy: hovering capsule body + rounded screen head, same line/shading language ----------
  function rigV2Bot(actor, t, ctx, s) {
    const { c, f, S, pose, ex, talking, tt } = s;
    const o = { ink: c.line || LINE, lw: c.lineW || 4.2, ls: ctx.lightSide || 1, rimCol: ctx.rim || null }; o.lsl = o.ls * f;
    const live = s.live ? 1 : 0, uid = s.uid;
    const casing = c.casing || '#f1ede4', trim = c.trim || '#ff6b5a', screen = c.screen || '#1b2140', glow = c.faceGlow || '#7cf7d4';
    const bob = Math.sin(tt * 2.4) * 6 * live;
    const hover = -(c.hover || 64) - bob;
    const g = [];
    if (!actor.noShadow) g.push(`<ellipse cx="0" cy="2" rx="40" ry="8" fill="#140f24" opacity="${f1(0.22 - bob * 0.005)}"/>`);
    g.push(`<path d="M-12 ${f1(hover + 2)} Q0 ${f1(hover + 40 + Math.sin(tt * 20) * 4)} 12 ${f1(hover + 2)} Z" fill="${c.flame || '#ffb84d'}" opacity="0.9"/><path d="M-6 ${f1(hover + 2)} Q0 ${f1(hover + 24)} 6 ${f1(hover + 2)} Z" fill="#fff6d0"/>`);
    const by = hover - 62, bw = 74, bh = 64;
    const bodyD = `M${-bw / 2} ${f1(by + 22)} Q${-bw / 2} ${f1(by)} ${-bw / 2 + 22} ${f1(by)} L${bw / 2 - 22} ${f1(by)} Q${bw / 2} ${f1(by)} ${bw / 2} ${f1(by + 22)} L${bw / 2 - 6} ${f1(by + bh - 18)} Q${bw / 2 - 10} ${f1(by + bh)} 0 ${f1(by + bh)} Q${-bw / 2 + 10} ${f1(by + bh)} ${-bw / 2 + 6} ${f1(by + bh - 18)} Z`;
    const arm = (back) => {
      const a1 = back ? pose.ba1 : pose.fa1, a2 = back ? pose.ba2 : pose.fa2;
      const sh0 = [f * (back ? -30 : 30), by + 20];
      const el = add(sh0, dir(a1, f), 30), hd0 = add(el, dir(a1 + a2, f), 28);
      const d = norm([hd0[0] - el[0], hd0[1] - el[1]]);
      return { svg: limb([sh0, el, hd0], [16, 14, 13], back ? sh(trim, -0.15) : trim, o, { fold: false }) + hand(add(hd0, d, 2), d, 11, back ? sh(casing, -0.15) : casing, o, f, 'ball'), hand: hd0 };
    };
    const aB = arm(true), aF = arm(false);
    g.push(aB.svg);
    g.push(`<clipPath id="bb${uid}"><path d="${bodyD}"/></clipPath><path d="${bodyD}" fill="${casing}"/><g clip-path="url(#bb${uid})"><ellipse cx="${f1(-o.lsl * 40)}" cy="${f1(by + 30)}" rx="26" ry="50" fill="#1a1430" opacity="0.16"/><path d="M${-bw / 2} ${f1(by + 44)} Q0 ${f1(by + 56)} ${bw / 2} ${f1(by + 44)}" fill="none" stroke="${trim}" stroke-width="7"/></g>`);
    if (o.rimCol) g.push(rim(bodyD, `br${uid}`, o.rimCol, -o.lsl * 6, 3, 0.6));
    g.push(`<path d="${bodyD}" fill="none" stroke="${o.ink}" stroke-width="${o.lw}" stroke-linejoin="round"/><circle cx="${f * 12}" cy="${f1(by + 24)}" r="7.5" fill="${trim}" stroke="${o.ink}" stroke-width="3"/><circle cx="${f * 12 + 2}" cy="${f1(by + 22)}" r="2.2" fill="#fff" opacity="0.8"/>`);
    g.push(solid([capsule([0, by + 6], [0, by - 12], 18, 18)], sh(casing, -0.2), o));
    // head
    const W = 140, H = 108;
    const headC = [0, by - 12 - H / 2 + 4];
    const tilt = (pose.tilt || 0) * f + Math.sin(tt * 1.3) * 2 * live;
    const h = [];
    const hd = `M${-W / 2} ${-H / 2 + 34} Q${-W / 2} ${-H / 2} ${-W / 2 + 34} ${-H / 2} L${W / 2 - 34} ${-H / 2} Q${W / 2} ${-H / 2} ${W / 2} ${-H / 2 + 34} L${W / 2} ${H / 2 - 30} Q${W / 2} ${H / 2} ${W / 2 - 30} ${H / 2} L${-W / 2 + 30} ${H / 2} Q${-W / 2} ${H / 2} ${-W / 2} ${H / 2 - 30} Z`;
    h.push(`<path d="M${-W / 2 + 18} ${-H / 2 + 2} Q${-W / 2 + 8} ${-H / 2 - 30} ${-W / 2 + 30} ${-H / 2 - 36}" fill="none" stroke="${o.ink}" stroke-width="5" stroke-linecap="round"/><circle cx="${-W / 2 + 32}" cy="${-H / 2 - 38}" r="8" fill="${trim}" stroke="${o.ink}" stroke-width="3.5"/><circle cx="${-W / 2 + 34}" cy="${-H / 2 - 40}" r="2.4" fill="#fff"/>`);
    h.push(`<rect x="${-W / 2 - 10}" y="-17" width="14" height="34" rx="6" fill="${trim}" stroke="${o.ink}" stroke-width="${o.lw}"/><rect x="${W / 2 - 4}" y="-17" width="14" height="34" rx="6" fill="${trim}" stroke="${o.ink}" stroke-width="${o.lw}"/>`);
    h.push(`<radialGradient id="bg${uid}" cx="${f1(0.5 + 0.18 * o.lsl)}" cy="0.3" r="0.8"><stop offset="0" stop-color="${sh(casing, 0.4)}"/><stop offset="0.6" stop-color="${casing}"/><stop offset="1" stop-color="${sh(casing, -0.16)}"/></radialGradient><path d="${hd}" fill="url(#bg${uid})"/>`);
    if (o.rimCol) h.push(rim(hd, `bh${uid}`, o.rimCol, -o.lsl * 6, 4, 0.6));
    h.push(`<path d="${hd}" fill="none" stroke="${o.ink}" stroke-width="${f1(o.lw * 1.1)}"/>`);
    const sw = W - 26, sh2 = H - 26;
    h.push(`<clipPath id="sc${uid}"><rect x="${-sw / 2}" y="${-sh2 / 2}" width="${sw}" height="${sh2}" rx="22"/></clipPath><rect x="${-sw / 2}" y="${-sh2 / 2}" width="${sw}" height="${sh2}" rx="22" fill="${screen}" stroke="${o.ink}" stroke-width="3.5"/>`);
    const fg = []; const fx = 8, ey = -6, dx = 24;
    const gl = `stroke="${glow}" stroke-linecap="round" stroke-linejoin="round"`;
    let blink = 0; if (live) { const ph = (tt + 0.7) % 3.7; if (ph < 0.12) blink = 1 - Math.abs(ph - 0.06) / 0.06; }
    [-1, 1].forEach(side => {
      const x = fx + side * dx;
      const by2 = ey - 24 - (ex.browUp || 0) * 0.8, ba = (ex.brow || 0) * side;
      if (ex.brow || ex.browUp) fg.push(`<path d="M${x - 10} ${f1(by2 + Math.tan(ba * D) * 5)} L${x + 10} ${f1(by2 - Math.tan(ba * D) * 5)}" ${gl} stroke-width="4.5" fill="none"/>`);
      if (ex.xEyes) { fg.push(`<path d="M${x - 8} ${ey - 8} L${x + 8} ${ey + 8} M${x + 8} ${ey - 8} L${x - 8} ${ey + 8}" ${gl} stroke-width="5" fill="none"/>`); return; }
      if (ex.eyesClosed === 'happy' || (ex.lowLid && ex.lowLid > 0.2)) { fg.push(`<path d="M${x - 11} ${ey + 4} Q${x} ${ey - 11} ${x + 11} ${ey + 4}" ${gl} stroke-width="5.5" fill="none"/>`); return; }
      if (ex.hearts) { fg.push(`<path d="M${x} ${ey + 11} C${x - 18} ${ey - 2} ${x - 7} ${ey - 15} ${x} ${ey - 5} C${x + 7} ${ey - 15} ${x + 18} ${ey - 2} ${x} ${ey + 11} Z" fill="#ff6b8a"/>`); return; }
      if (ex.pupil < 0.8) { fg.push(`<circle cx="${x}" cy="${ey}" r="13" fill="none" ${gl} stroke-width="4.5"/><circle cx="${x}" cy="${ey}" r="3.5" fill="${glow}"/>`); return; }
      const lid = Math.max(ex.lid || 0, blink); const hh = Math.max(3, 28 * (ex.eyeY || 1) * (1 - lid));
      fg.push(`<rect x="${x - 7}" y="${f1(ey - hh / 2 + (28 - hh) * 0.3)}" width="14" height="${f1(hh)}" rx="7" fill="${glow}"/>`);
    });
    const mx = fx, my = 24, m = ex.mouth;
    const vis = s.vis != null ? s.vis : (talking ? 1 : -1);
    const mouths = { flat: `<path d="M${mx - 11} ${my} L${mx + 11} ${my}" ${gl} stroke-width="4.5" fill="none"/>`, smile: `<path d="M${mx - 15} ${my - 4} Q${mx} ${my + 11} ${mx + 15} ${my - 4}" ${gl} stroke-width="4.5" fill="none"/>`, grin: `<path d="M${mx - 17} ${my - 5} Q${mx} ${my + 19} ${mx + 17} ${my - 5} Z" fill="${glow}"/>`, laugh: `<path d="M${mx - 17} ${my - 5} Q${mx} ${my + 22} ${mx + 17} ${my - 5} Z" fill="${glow}"/>`, smirk: `<path d="M${mx - 11} ${my + 2} Q${mx + 4} ${my + 4} ${mx + 15} ${my - 6}" ${gl} stroke-width="4.5" fill="none"/>`, side: `<path d="M${mx} ${my} L${mx + 13} ${my - 2}" ${gl} stroke-width="4.5" fill="none"/>`, frown: `<path d="M${mx - 13} ${my + 6} Q${mx} ${my - 6} ${mx + 13} ${my + 6}" ${gl} stroke-width="4.5" fill="none"/>`, o: `<ellipse cx="${mx}" cy="${my + 3}" rx="7" ry="9" fill="none" ${gl} stroke-width="4.5"/>`, wavy: `<path d="M${mx - 15} ${my} l6 -5 l6 5 l6 -5 l6 5 l6 -5" ${gl} stroke-width="4" fill="none"/>`, teeth: `<rect x="${mx - 14}" y="${my - 5}" width="28" height="11" rx="3" fill="none" ${gl} stroke-width="4"/>`, cry: `<path d="M${mx - 13} ${my + 8} Q${mx} ${my - 8} ${mx + 13} ${my + 8} Z" fill="${glow}"/>` };
    fg.push(vis > 0 || (vis === 0 && !CH.TALK_REST.includes(m)) ? CH.talkMouth(vis, mx, my, 20, glow, '', null, false) : (mouths[m] || mouths.flat));
    if (['smile', 'grin', 'laugh'].includes(m)) fg.push(`<rect x="${fx - dx - 19}" y="${ey + 16}" width="13" height="6" rx="3" fill="#ff8fa3" opacity="0.9"/><rect x="${fx + dx + 6}" y="${ey + 16}" width="13" height="6" rx="3" fill="#ff8fa3" opacity="0.9"/>`);
    h.push(`<g clip-path="url(#sc${uid})"><rect x="${-sw / 2}" y="${-sh2 / 2}" width="${sw}" height="${sh2}" fill="url(#bs${uid})"/><radialGradient id="bs${uid}" cx="0.5" cy="0.4" r="0.7"><stop offset="0" stop-color="${sh(screen, 0.12)}"/><stop offset="1" stop-color="${screen}"/></radialGradient><g transform="scale(${f} 1)"><g opacity="0.35" filter="url(#glowSmall)">${fg.join('')}</g>${fg.join('')}</g>`);
    for (let y = -sh2 / 2 + 3; y < sh2 / 2; y += 5) h.push(`<path d="M${-sw / 2} ${y} L${sw / 2} ${y}" stroke="#ffffff" stroke-width="1" opacity="0.05"/>`);
    h.push(`<path d="M${-sw / 2 + 10} ${-sh2 / 2 + 24} Q${-sw / 2 + 12} ${-sh2 / 2 + 9} ${-sw / 2 + 30} ${-sh2 / 2 + 8}" fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round" opacity="0.3"/></g>`);
    g.push(`<g transform="translate(${P(headC)}) rotate(${f1(tilt)})">${h.join('')}</g>`);
    g.push(aF.svg);
    const tx = actor._x || 0, ty = actor._y || 0, lift = actor.lift || 0;
    const tr = `translate(${f1(tx)} ${f1(ty)}) scale(${f1(S * 1000) / 1000}) translate(0 ${f1(-lift)})`;
    let svg = `<g transform="${tr}"${actor.opacity != null ? ` opacity="${actor.opacity}"` : ''}>${g.join('')}</g>`;
    if (actor.silhouette) svg = `<g filter="url(#silhouette)">${svg}</g>`;
    const toW = (p) => [tx + p[0] * S, ty + (p[1] - lift) * S];
    return { svg, anchors: { handF: toW(aF.hand), handB: toW(aB.hand), head: toW(headC), headTop: toW([0, headC[1] - H / 2 - 44]), mouth: toW([f * 10, headC[1] + 24]), chest: toW([0, by + 30]), feet: [tx, ty], scale: S, facing: f } };
  }

  // v2 pose adjustments (the shared pose table was made for the thin round-1 rig):
  // - feet a little apart so the legs don't read as one stiff tube
  // - a longer, bouncier walk (bigger stride, knee bends on the passing leg, arms swing with a bent elbow)
  // - gestures keep the far hand in view: it comes forward past the chest and is drawn in front of the torso
  // - arms_crossed really crosses (front forearm across the chest)
  // trip and strain are posed BY their legs (preview2: the clean build cut the trip leg from 62 to 22 deg, the foot never
  // showed and the bully read as shoving with his arm), so they keep their leg angles too
  const NO_STANCE = new Set(['sit', 'sitThink', 'sitTalk', 'sitDoze', 'sitFloor', 'kneel', 'type', 'jot', 'lie', 'fly', 'fall', 'crouch', 'scared', 'sneak', 'run', 'jump', 'walk', 'float', 'trip', 'strain', 'holdUp', 'fallFwd', 'lieFwd', 'catch', 'push', 'shove', 'lean',
    'ouchFoot', 'hop', 'plunge', 'sitPinch', 'sitLookDown', 'sitChest', 'sitBlow', 'sitPaint', 'sitBreathe',
    'sitKnee', 'sitGrip', 'sitFloorHold', 'sitPlay', 'sitFloorBreathe', 'sitLean', 'sitShrug', 'sitWrite', 'sitHeadDown', 'sitClap', 'sitReach', 'sitFloorLookDown', 'sitFloorNod']);   // crush 2026-12-13: posed by their legs (a foot snatched up, hopping, bent over a sink) or seated
  function adaptV2(name, p, t, c) {
    const q = Object.assign({}, p);
    const s = Math.sin;
    const clean = c && (c.shape2 === 'clean' || c.narrowStance);
    if (clean && !NO_STANCE.has(name)) { // clean build: legs stay straight and parallel, resting arms hang by the sides
      q.bl1 = p.bl1 * 0.35; q.fl1 = p.fl1 * 0.35; q.bl2 = 0; q.fl2 = 0;
      if (p.ba1 === -10 && p.ba2 === 12) { q.ba1 = -6 - 1.2 * s(t * 1.3); q.ba2 = 5; } // slight A-shape, gentle sway
      if (p.fa1 === 10 && p.fa2 === 14) { q.fa1 = 5 + 1.2 * s(t * 1.3 + 1); q.fa2 = 4; }
    } else if (!NO_STANCE.has(name)) { q.bl1 -= 6; q.fl1 += 6; q.bl2 = (q.bl2 || 0) + 3; q.fl2 = (q.fl2 || 0) + 3;
      if (!p.backFront && p.ba1 > -16 && p.ba1 < 8 && Math.abs(p.ba2 || 0) < 30) { q.ba1 = -26 - 1.2 * s(t * 1.3); q.ba2 = 10; } // 3/4 view: a resting far arm hangs a little behind so its hand still shows
    }
    q.front = ['walk', 'run', 'sneak'].includes(name) ? 0 : 1;
    switch (name) {
      case 'walk': {
        const ph = t * 2 * Math.PI * 1.05;
        Object.assign(q, { bl1: -30 * s(ph) - 2, fl1: 30 * s(ph) + 2, bl2: 6 + Math.max(0, -52 * Math.cos(ph)), fl2: 6 + Math.max(0, 52 * Math.cos(ph)),
          ba1: 30 * s(ph), fa1: -30 * s(ph), ba2: 22 + 12 * Math.max(0, s(ph)), fa2: 22 + 12 * Math.max(0, -s(ph)), lean: 5, bob: Math.abs(Math.cos(ph)) * 9 });
        if (clean) { // shorter, lighter steps for the front-facing box body
        const W = c.walkAmp || 1; // springy step: the passing knee lifts, the arms swing with a bent elbow, the body bobs twice a cycle
        Object.assign(q, { bl1: W * -24 * s(ph), fl1: W * 24 * s(ph), bl2: 6 + W * Math.max(0, -48 * Math.cos(ph)), fl2: 6 + W * Math.max(0, 48 * Math.cos(ph)),
          ba1: W * 26 * s(ph) - 4, fa1: W * -26 * s(ph) + 4, ba2: 16 + 22 * Math.max(0, s(ph)), fa2: 16 + 22 * Math.max(0, -s(ph)),
          lean: 4, tilt: 2.5 * s(ph), bob: Math.abs(Math.cos(ph)) * 9 });
        }
        break;
      }
      case 'talk': // talkhands: both hands up and open, one each side of the body (Miko-style explaining)
        q.ba1 = -(22 + 10 * s(t * 2.6 + 1)); q.ba2 = -(58 + 16 * s(t * 3.7)); break;
      case 'sitTalk': // seated talk: the front hand up and open, moving with the words; legs stay on the seat
        q.backFront = 1; q.fa1 = 58 + 8 * s(t * 2.6); q.fa2 = 64 + 14 * s(t * 3.7); break;
      case 'arms_crossed':
        Object.assign(q, { fa1: 22, fa2: -118, ba1: 34, ba2: 82, backFront: 1, fist: 1 }); break;
      case 'think': case 'sitThink': // hand on the chin, other arm folded under the elbow, head tilted, a slow stroke of the chin
        q.backFront = 1;
        if (clean) Object.assign(q, { fa1: 96 + 3 * s(t * 1.6), fa2: 124 + 4 * s(t * 1.6), ba1: 46, ba2: 96, tilt: 9 + 2 * s(t * 0.9), fist: 1 });
        break;
      case 'hands_hips': Object.assign(q, { ba1: -34, ba2: 110, fa1: 34, fa2: -110, fist: 1 }); break;
      // gate 3 (2026-12-08): two-handed actions bring the far arm across the body so both hands read in front view
      case 'catch': Object.assign(q, { backFront: 1, fa1: 112, fa2: 12, ba1: 96, ba2: 26 }); break;
      case 'push': Object.assign(q, { backFront: 1, fa1: 88, fa2: 2, ba1: 80, ba2: 10 }); break;
      case 'carry': Object.assign(q, { backFront: 1, fa1: 54, fa2: 40, ba1: 44, ba2: 52 }); break;
      case 'lean': Object.assign(q, { fa1: 74, fa2: 4, lean: 15, tilt: 6, fl1: -10, fl2: 8 }); break;   // palm flat on the thing beside them, ankles crossed
      case 'sneeze': { const ph = (t / 1.2) % 1, up = ph < 0.6 ? ph / 0.6 : 0, snap = ph >= 0.6 ? 1 - (ph - 0.6) / 0.4 : 0;
        Object.assign(q, { backFront: 1, fa1: 100 + 4 * snap, fa2: 128, ba1: 40, ba2: 92, tilt: -10 * up + 14 * snap, lean: -4 * up + 10 * snap }); break; }
      case 'trip': // arms really crossed (no hand held out), leaning back, the front leg shot out low across the path
        Object.assign(q, { fa1: 22, fa2: -118, ba1: 34, ba2: 82, backFront: 1, fist: 1, lean: -12, bl1: -10, bl2: 20, fl1: 48, fl2: 2 }); break;   // owner 2026-12-08: 72 deg was a kick at knee height, never on the faller's ankle; 48 deg sweeps low across the path (the foot shows)
    }
    return q;
  }
  rigV2.adapt = adaptV2;

  CH.RIGS.v2 = rigV2;
  CH.RIGS.v2bot = rigV2Bot;
  if (!HAIR2.sidepart) HAIR2.sidepart = HAIR2.sweep;      /* Dad's 3D hair had no 2D twin: he was bald in thought bubbles (2026-12-16) */
  CH.BODY2 = BODY2; CH.HAIR2 = HAIR2;
})();
