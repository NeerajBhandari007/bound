// Screen-space overlays: captions, title/date cards, name labels, fact cards, counters,
// meters, lists, big punch text, stamps. Bubbles are world-space (attached to actors).
// All positions are in screen pixels of the output frame (W x H).
(function () {
  const INK = '#1d1612';
  const f1 = (n) => Math.round(n * 10) / 10;
  const esc = (s) => U.esc(s);
  const DISP = 'var(--ub-display)', BODY = 'var(--ub-body)';

  function txt(x, y, s, size, o = {}) {
    return `<text x="${f1(x)}" y="${f1(y)}" font-family="${o.font || DISP}" font-size="${f1(size)}" text-anchor="${o.anchor || 'middle'}" fill="${o.fill || '#fff'}" stroke="${o.stroke || INK}" stroke-width="${o.sw != null ? o.sw : size * 0.14}" stroke-linejoin="round" paint-order="stroke" letter-spacing="${o.ls || 0}"${o.opacity != null ? ` opacity="${f1(o.opacity * 100) / 100}"` : ''}>${esc(s)}</text>`;
  }
  // wrap text into lines of ~n chars
  function wrap(s, n) { const w = String(s).split(/\s+/); const out = []; let cur = ''; w.forEach(x => { if ((cur + ' ' + x).trim().length > n) { if (cur) out.push(cur); cur = x; } else cur = (cur + ' ' + x).trim(); }); if (cur) out.push(cur); return out; }

  // real text measurement with the loaded font (falls back to an estimate)
  let _ctx = null;
  function measure(text, size, family) {
    try { if (!_ctx) _ctx = document.createElement('canvas').getContext('2d'); _ctx.font = `${size}px ${family || 'UBDisplay, "Arial Black", sans-serif'}`; return _ctx.measureText(text).width; } catch (e) { return text.length * size * 0.75; }
  }
  // ---------- word-by-word captions ----------
  // words: [{w, s, e}] chapter-local seconds. Groups of up to maxWords, max ~1.1 s.
  function groupWords(words, maxWords = 3, maxDur = 1.15) {
    const groups = []; let g = [];
    words.forEach((w, i) => {
      g.push(w);
      const dur = g[g.length - 1].e - g[0].s;
      const punct = /[.!?,;:]$/.test(w.w);
      const gap = words[i + 1] ? words[i + 1].s - w.e : 1;
      if (g.length >= maxWords || dur > maxDur || punct || gap > 0.35) { groups.push(g); g = []; }
    });
    if (g.length) groups.push(g);
    return groups;
  }
  // ---------- line captions (default): one line at a time, broken at meaning ----------
  // Rules studied from stickman-video-director and HyperFrames: break at punctuation and at pauses (150 ms+), never
  // after a small joining word ("the", "of", "to"...), so noun phrases, verb+object and number+unit stay together;
  // 2-6 words a line; each line stays up long enough to read (0.5 s + 0.3 s a word) unless the next one starts.
  const GLUE = new Set(('a an the of to in on at by for with from into onto about as and or but nor so than that ' +
    'my your his her its our their this these those is are was were be been am will would can could should must ' +
    'not no very more most just only every each some any one two three four five six seven eight nine ten if when ' +
    'where who what which how why up out over under after before like').split(' '));
  function groupLines(words, o = {}) {
    const maxW = o.maxWords || 6, maxC = o.maxChars || 32, gapBreak = o.gapBreak || 0.15;
    const lines = []; let g = [];
    const bare = (w) => w.w.toLowerCase().replace(/[^a-z0-9']/g, '');
    words.forEach((w, i) => {
      g.push(w);
      const nxt = words[i + 1];
      const chars = g.map(x => x.w).join(' ').length + (nxt ? nxt.w.length + 1 : 0);
      const strong = /[.!?]["'’)]?$/.test(w.w), soft = /[,;:—–-]["'’)]?$/.test(w.w);
      const gap = nxt ? nxt.s - w.e : 9;
      const glue = GLUE.has(bare(w)) && !strong && !soft;
      let brk = !nxt || strong || (soft && g.length >= 2) || (gap >= gapBreak && g.length >= 2 && !glue);
      if (!brk && (g.length >= maxW || chars > maxC)) brk = !glue || g.length >= maxW + 2 || chars > maxC + 10;
      if (brk) { lines.push(g); g = []; }
    });
    if (g.length) lines.push(g);
    // a lone last word joins the line before it when they belong to one sentence
    for (let k = lines.length - 1; k > 0; k--) if (lines[k].length === 1 && !/[.!?]$/.test(lines[k - 1][lines[k - 1].length - 1].w) && lines[k - 1].length < maxW) { lines[k - 1] = lines[k - 1].concat(lines[k]); lines.splice(k, 1); }
    return lines.map((L, k) => {
      const s = L[0].s, e0 = L[L.length - 1].e, next = lines[k + 1] ? lines[k + 1][0].s : Infinity;
      const need = 0.5 + 0.3 * L.length;
      return { words: L, s, e: Math.min(next - 0.02, Math.max(e0 + 0.15, s + need)) };
    });
  }
  let _linesCache = null, _linesKey = null;
  function captionLine(t, words, W, H, style) {
    const key = words.length + ':' + (style.maxWords || 6) + ':' + words[0].s;
    if (_linesKey !== key) { _linesCache = groupLines(words, style); _linesKey = key; }
    const L = _linesCache.find(l => t >= l.s - 0.03 && t < l.e);
    if (!L) return '';
    const vertical = H > W;
    const size = (style.size || (vertical ? 74 : 56)) * (vertical ? 1 : H / 1080);
    const y = style.y != null ? style.y : (vertical ? H * 0.78 : H * 0.88);
    const text = L.words.map(w => w.w).join(' ').replace(/\s+([,.!?;:])/g, '$1');
    const a = U.clamp((t - L.s + 0.03) / 0.08);                     // quick fade in, hard hide at the end
    const fill = style.color || '#fff6e0', ink = style.outline || '#1d1612';
    const sw = size * (style.outlineWidth || 0.14);
    // soft shadow: a blurred dark copy just below
    let out = `<defs><filter id="capSh" x="-10%" y="-40%" width="120%" height="180%"><feGaussianBlur stdDeviation="${f1(size * 0.09)}"/></filter></defs>`;
    out += `<g opacity="${f1(a * 100) / 100}">`;
    out += `<text x="${f1(W / 2)}" y="${f1(y + size * 0.08)}" font-family="${DISP}" font-size="${f1(size)}" text-anchor="middle" fill="#000" stroke="#000" stroke-width="${f1(sw)}" stroke-linejoin="round" opacity="0.55" filter="url(#capSh)">${esc(text)}</text>`;
    if (style.highlightActive) {
      // the spoken word in the accent colour (tspans keep one line)
      let spans = '';
      L.words.forEach((w, i) => { const on = t >= w.s && t <= w.e + 0.05; spans += `<tspan fill="${on ? (style.highlight || '#ffd84a') : fill}">${esc(w.w)}${i < L.words.length - 1 ? ' ' : ''}</tspan>`; });
      out += `<text x="${f1(W / 2)}" y="${f1(y)}" font-family="${DISP}" font-size="${f1(size)}" text-anchor="middle" fill="${fill}" stroke="${ink}" stroke-width="${f1(sw)}" stroke-linejoin="round" paint-order="stroke">${spans}</text>`;
    } else out += txt(W / 2, y, text, size, { fill, stroke: ink, sw });
    return out + '</g>';
  }

  let _groupsCache = null, _groupsKey = null;
  function captions(t, words, W, H, style = {}) {
    if (!words || !words.length) return '';
    if ((style.mode || 'line') === 'line') return captionLine(t, words, W, H, style);
    const key = words.length + ':' + (style.maxWords || 3);
    if (_groupsKey !== key) { _groupsCache = groupWords(words, style.maxWords || 3); _groupsKey = key; }
    const g = _groupsCache.find(gr => t >= gr[0].s - 0.05 && t <= gr[gr.length - 1].e + 0.12);
    if (!g) return '';
    const vertical = H > W;
    const size = style.size || (vertical ? 86 : 64);
    const y = style.y != null ? style.y : (vertical ? H * 0.80 : H * 0.86);
    const words_ = g.map(w => w.w.replace(/^[^\w$£€'’]+|[^\w%$'’!?]+$/g, ''));
    const upper = style.upper !== false;
    const full = words_.map(w => upper ? w.toUpperCase() : w);
    // measure approx: 0.6em per char
    const widths = full.map(w => measure(w, size * 1.06) + size * 0.5);
    const total = widths.reduce((a, b) => a + b, 0);
    let x = W / 2 - total / 2;
    const age = t - g[0].s;
    const pop = 0.85 + 0.15 * U.e('back', U.clamp(age / 0.18));
    let out = `<g transform="translate(${f1(W / 2)} ${f1(y)}) scale(${f1(pop * 1000) / 1000}) translate(${f1(-W / 2)} ${f1(-y)})">`;
    g.forEach((w, i) => {
      const active = t >= w.s && t <= w.e + 0.05;
      const col = active ? (style.highlight || '#ffd84a') : (style.color || '#ffffff');
      out += txt(x + widths[i] / 2, y, full[i], size * (active ? 1.06 : 1), { fill: col, sw: size * 0.2 });
      x += widths[i];
    });
    return out + '</g>';
  }

  // ---------- overlay types (o.t = start, o.until = end, local to shot) ----------
  const O = {};
  O.title = (o, tl, W, H) => { const p = U.prog(tl, 0, 0.5), q = o.dur ? 1 - U.prog(tl, o.dur - 0.4, 0.4) : 1; const a = U.e('out', p) * q; return `<rect x="0" y="0" width="${W}" height="${H}" fill="#000" opacity="${f1(0.35 * a)}"/>` + txt(W / 2, H * 0.47 + (1 - U.e('back', p)) * 40, o.text, o.size || (H > W ? 96 : 110), { fill: o.color || '#fff6e0', opacity: a, sw: 14 }) + (o.sub ? txt(W / 2, H * 0.47 + 80, o.sub, 44, { font: BODY, fill: '#ffd84a', opacity: a, sw: 8, ls: 3 }) : ''); };
  O.date = (o, tl, W, H) => { const s = String(o.text); const n = Math.floor(U.clamp(tl / Math.max(0.3, s.length * 0.045)) * s.length); const q = o.dur ? 1 - U.prog(tl, o.dur - 0.3, 0.3) : 1; const x = o.x != null ? o.x : 70, y = o.y != null ? o.y : H - 90; return `<g opacity="${f1(q)}"><rect x="${x - 24}" y="${y - 58}" width="${f1(s.length * 33 + 70)}" height="80" fill="#1d1612" opacity="0.72" rx="6"/>` + txt(x, y, s.slice(0, n) + (tl % 0.8 < 0.4 && n < s.length ? '▌' : ''), 46, { anchor: 'start', font: BODY, fill: '#fff6e0', sw: 0, ls: 4 }) + '</g>'; };
  O.label = (o, tl, W, H, ctx) => { // name tag pointing at an actor's head
    // a sign label at a fixed screen spot (x, y = its centre; no actor, no pointer line): "SCIENCE BLOCK LIFT", "ART ROOM"
    // (2026-12-08: a label without "on" drew nothing, so the c04 lift sign never showed)
    if (!o.on && o.x != null) { const p0 = U.e('back', U.prog(tl, 0, 0.35)), q0 = o.dur ? 1 - U.prog(tl, o.dur - 0.3, 0.3) : 1, w0 = o.text.length * 31 + 60;
      return `<g opacity="${f1(q0)}" transform="translate(${f1(o.x)} ${f1(o.y)}) scale(${f1(p0)}) translate(${f1(-o.x)} ${f1(-o.y)})"><rect x="${f1(o.x - w0 / 2)}" y="${f1(o.y - 35)}" width="${f1(w0)}" height="70" rx="8" fill="${o.bg || '#fff6e0'}" stroke="${INK}" stroke-width="5"/>` + txt(o.x, o.y + 12, o.text, 40, { fill: o.color || INK, sw: 0 }) + '</g>'; }
    const a = ctx.anchorsScreen[o.on]; if (!a) return '';
    const p = U.e('back', U.prog(tl, 0, 0.35)); const q = o.dur ? 1 - U.prog(tl, o.dur - 0.3, 0.3) : 1;
    const side = o.side || (a.head[0] > W * 0.55 ? -1 : 1);
    const bx = a.head[0] + side * (o.dist || 220), by = Math.max(110, a.headTop[1] - 40);
    const lines = [o.text, o.sub].filter(Boolean);
    const w = Math.max(...lines.map(l => l.length * (l === o.text ? 31 : 19))) + 60;
    const x0 = side > 0 ? bx : bx - w;
    return `<g opacity="${f1(q)}" transform="translate(${f1(bx)} ${f1(by)}) scale(${f1(p)}) translate(${f1(-bx)} ${f1(-by)})"><path d="M${f1(a.headTop[0] + side * 40)} ${f1(a.headTop[1] + 30)} L${f1(bx)} ${f1(by + 30)}" stroke="#fff6e0" stroke-width="5"/><circle cx="${f1(a.headTop[0] + side * 40)}" cy="${f1(a.headTop[1] + 30)}" r="8" fill="#fff6e0" stroke="${INK}" stroke-width="3"/><rect x="${f1(x0)}" y="${f1(by - 34)}" width="${f1(w)}" height="${o.sub ? 104 : 70}" rx="8" fill="${o.bg || '#fff6e0'}" stroke="${INK}" stroke-width="5"/>` + txt(x0 + w / 2, by + 12, o.text, 40, { fill: o.color || INK, sw: 0 }) + (o.sub ? txt(x0 + w / 2, by + 52, o.sub, 26, { font: BODY, fill: '#7a1f2b', sw: 0 }) : '') + '</g>';
  };
  // ---- pictures inside the picture (what-if-crush-secret-villain 2026-12-20). o.pic / o.pics = finished pictures of our own 3D scenes ("pics/<name>.webp" in the episode); without one a plain dark sheet is drawn
  const still = (key, x, y, w, h, id, look = '') => { const im = key && window.Sets && Sets.IMAGES[key]; if (!im) return `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" fill="#3a3550"/>`; const s = Math.max(w / im.w, h / im.h), W1 = im.w * s, H1 = im.h * s; return `<clipPath id="${id}"><rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}"/></clipPath><g clip-path="url(#${id})"${look}><use href="#${im.id}" transform="translate(${f1(x + (w - W1) / 2)} ${f1(y + (h - H1) / 2)}) scale(${s.toFixed(4)})"/></g>`; };
  const baby = () => `<rect x="-300" y="-230" width="600" height="460" fill="#f7cf9a"/><circle cx="-210" cy="-150" r="70" fill="#fbe0b8"/><circle cx="226" cy="-96" r="46" fill="#fbe0b8"/><path d="M-178 230 Q-190 60 -70 52 L70 52 Q190 60 178 230 Z" fill="#8fc3e8" stroke="${INK}" stroke-width="7"/><ellipse cx="-128" cy="-52" rx="24" ry="30" fill="#e0a17c" stroke="${INK}" stroke-width="6"/><ellipse cx="128" cy="-52" rx="24" ry="30" fill="#e0a17c" stroke="${INK}" stroke-width="6"/><circle cx="0" cy="-62" r="130" fill="#efb48e" stroke="${INK}" stroke-width="7"/><path d="M-22 -186 q-6 -34 22 -36 q26 2 14 26 q-10 14 -20 4" fill="none" stroke="#5b3a2a" stroke-width="10" stroke-linecap="round"/><circle cx="-46" cy="-62" r="15" fill="${INK}"/><circle cx="46" cy="-62" r="15" fill="${INK}"/><circle cx="-41" cy="-68" r="5" fill="#fff"/><circle cx="51" cy="-68" r="5" fill="#fff"/><path d="M-44 -22 Q0 36 44 -22 Z" fill="#8c2f3f" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><rect x="-12" y="-21" width="24" height="13" rx="3" fill="#fff"/><path d="M-92 58 Q0 108 92 58 L98 160 Q0 208 -98 160 Z" fill="#fffaf0" stroke="${INK}" stroke-width="6"/><g transform="rotate(-6)">${txt(-8, 152, 'MIKE', 66, { fill: '#c0283a', sw: 0 })}</g>`;
  /** kind 'photo' (a print that pops in; draw: 'baby') | 'camera' (a blurry security picture over the whole frame; stamp = its words) */
  O.picture = (o, tl, W, H) => { const q = o.dur ? 1 - U.prog(tl, o.dur - 0.2, 0.2) : 1, k = W / 1920;
    if (o.kind === 'camera') { const a = U.prog(tl, 0, 0.12), n = Math.floor(tl * 15), r = U.rng ? U.rng(n + 7) : (() => { let z = n * 16807 + 7; return () => (z = (z * 16807 + 11) % 2147483647) / 2147483647; })(), y = ((tl * 0.35) % 1) * H; let g = `<g opacity="${f1(q * a)}"><rect width="${W}" height="${H}" fill="#0d0b16"/>` + still(o.pic, 0, 0, W, H, 'pcam'); for (let i = 0; i < 5; i++) { const h = 4 + r() * 12; g += `<rect x="0" y="${f1(r() * H)}" width="${W}" height="${f1(h)}" fill="#cfd8ff" opacity="${(0.05 + r() * 0.09).toFixed(2)}"/>`; }
      let l = ''; for (let i = 0; i < H; i += 8) l += `M0 ${i}H${W}`; g += `<path d="${l}" stroke="#05040c" stroke-width="3" opacity="0.28"/><rect x="0" y="${f1(y)}" width="${W}" height="${f1(90 * k)}" fill="#dfe6ff" opacity="0.06"/>`; if (Math.floor(tl * 1.6) % 2 === 0) g += `<circle cx="${f1(120 * k)}" cy="${f1(104 * k)}" r="${f1(15 * k)}" fill="#e8364f"/>`; return g + txt(152 * k, 120 * k, 'REC', 44 * k, { anchor: 'start', fill: '#f4f1ff', sw: 0 }) + (o.stamp ? txt(W - 110 * k, 120 * k, o.stamp, 44 * k, { anchor: 'end', fill: '#f4f1ff', sw: 0 }) : '') + '</g>'; }
    const p = U.e('back', U.prog(tl, 0, 0.35)), rot = (o.tilt != null ? o.tilt : -4) + 8 * (1 - p); if (p <= 0) return ''; return `<g opacity="${f1(q)}" transform="translate(${f1(o.x != null ? o.x : W * 0.5)} ${f1(o.y != null ? o.y : H * 0.46)}) rotate(${f1(rot)}) scale(${(p * k * (o.size || 1.25)).toFixed(3)})"><rect x="-322" y="-242" width="660" height="572" rx="8" fill="#000" opacity="0.3"/><rect x="-330" y="-260" width="660" height="572" rx="8" fill="#fffaf0" stroke="${INK}" stroke-width="7"/>${o.pic ? still(o.pic, -300, -230, 600, 460, 'pphoto') : baby()}<rect x="-300" y="-230" width="600" height="460" fill="none" stroke="${INK}" stroke-width="5"/>${o.caption ? txt(0, 288, o.caption, 46, { fill: INK, sw: 0 }) : ''}</g>`; };
  /** four quick pictures that land one after another: pics [..], at [seconds of each], words [..] */
  O.recap = (o, tl, W, H) => { const k = W / 1920, q = o.dur ? 1 - U.prog(tl, o.dur - 0.2, 0.2) : 1, P = o.pics || [], at = o.at || P.map((_, i) => i * 0.6), w = 860, h = 470, spot = [[500, 285, -2.5], [1420, 300, 2], [510, 800, 1.8], [1410, 790, -2]]; let g = `<g opacity="${f1(q)}"><rect width="${W}" height="${H}" fill="#171226" opacity="${(0.86 * U.prog(tl, 0, 0.18)).toFixed(2)}"/>`; P.slice(0, 4).forEach((p, i) => { const u = U.e('out', U.prog(tl, at[i], 0.16)); if (u <= 0) return; const [x, y, r] = spot[i]; g += `<g transform="translate(${f1(x * k)} ${f1(y * k)}) rotate(${r}) scale(${((1.35 - 0.35 * u) * k).toFixed(3)})" opacity="${f1(Math.min(1, u * 1.6))}"><rect x="${-w / 2 - 14}" y="${-h / 2 - 14}" width="${w + 28}" height="${h + 28}" rx="6" fill="#fffaf0" stroke="${INK}" stroke-width="6"/>${still(p, -w / 2, -h / 2, w, h, 'prec' + i)}</g>`; }); return g + '</g>'; };
  /** a television that lost its camera: grey noise, worked out from the time alone */
  O.nosignal = (o, tl, W, H) => { let z = (Math.floor(tl * 15) * 48271 + 12345) % 2147483647; const r = () => (z = (z * 48271) % 2147483647) / 2147483647, k = W / 1920, c = 48, C = ['', '', '', '']; for (let y = 0; y < H; y += c / 2) for (let x = 0; x < W; x += c) { const v = Math.floor(r() * 4); C[v] += `M${f1(x - r() * 20)} ${f1(y)}h${f1(c + 8)}v${c / 2}h${f1(-c - 8)}z`; } const b = ((tl * 0.6) % 1.2 - 0.1) * H, on = U.prog(tl, 0.12, 0.15);
    return `<g><rect width="${W}" height="${H}" fill="#4b4760"/>${['#39354c', '#5a556f', '#757089', '#918ca4'].map((f, i) => `<path d="${C[i]}" fill="${f}"/>`).join('')}<rect x="0" y="${f1(b)}" width="${W}" height="${f1(120 * k)}" fill="#e8e4f4" opacity="0.14"/><g opacity="${f1(on)}" transform="translate(${W / 2} ${H / 2}) scale(${k.toFixed(3)})"><rect x="-430" y="-115" width="860" height="230" rx="14" fill="#171226" stroke="#fbf2e4" stroke-width="7"/>${txt(0, 46, o.text || 'NO SIGNAL', 136, { fill: '#fbf2e4', sw: 0 })}</g></g>`; };
  /** two faces on every screen: pics [a, b], names [a, b] */
  O.wanted = (o, tl, W, H) => { if (o.onPiece) { const { onPiece, box, ...r } = o; return `<svg data-piece="${onPiece}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><rect width="${W}" height="${H}" fill="#2a2140"/>${O.wanted({ ...r, dim: 0 }, tl, W, H)}</svg>`; }      /* on a screen of the room: chapter.js finds its edges in the picture (2026-12-21) */ if (o.box) { const [x0, y0, x1, y1] = o.box.map(v => v * W / 1920), { box, ...r } = o; return `<svg x="${f1(x0)}" y="${f1(y0)}" width="${f1(x1 - x0)}" height="${f1(y1 - y0)}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><rect width="${W}" height="${H}" fill="#2a2140"/>${O.wanted({ ...r, dim: 0 }, tl, W, H)}</svg>`; }      /* on a real screen in the place: box = its four edges in the picture (2026-12-21) */ const k = W / 1920, q = o.dur ? 1 - U.prog(tl, o.dur - 0.2, 0.2) : 1, p = U.e('out', U.prog(tl, 0, 0.3)), P = o.pics || [], N = o.names || []; let g = `<g opacity="${f1(q * Math.min(1, p * 1.5))}"><rect width="${W}" height="${H}" fill="#151022" opacity="${o.dim ?? 0.9}"/><rect x="0" y="${f1(64 * k)}" width="${W}" height="${f1(190 * k)}" fill="#b3202c"/>` + txt(W / 2, 212 * k, o.title || 'WANTED', 170 * k, { fill: '#fffaf0', sw: 0 }); [0, 1].forEach(i => { const u = U.e('back', U.prog(tl, (o.come || [])[i] != null ? o.come[i] : 0.12 + i * 0.16, 0.32)); if (u <= 0) return; g += `<g transform="translate(${f1(W * (i ? 0.7 : 0.3))} ${f1(650 * k)}) scale(${(u * k).toFixed(3)})"><rect x="-330" y="-330" width="660" height="690" rx="10" fill="#fffaf0" stroke="${INK}" stroke-width="7"/>${still(P[i], -300, -300, 600, 530, 'pwant' + i)}${txt(0, 326, N[i] || '', 88, { fill: INK, sw: 0 })}</g>`; }); return g + '</g>'; };
  O.fact = (o, tl, W, H) => { // REAL FACT card that slides in
    const p = U.e('out', U.prog(tl, 0, 0.45)); const q = o.dur ? 1 - U.prog(tl, o.dur - 0.35, 0.35) : 1;
    const vertical = H > W; const cw = vertical ? W - 120 : o.narrow ? 660 : 820; const lines = wrap(o.text, vertical ? 30 : o.narrow ? 30 : 40);   // narrow: beside a face in the middle of the picture
    const ch = 110 + lines.length * 48 + (o.source ? 40 : 0);
    const x = vertical ? 60 : o.side === 'left' ? 84 - (1 - p) * (cw + 120) : W - cw - 84 + (1 - p) * (cw + 120), y = vertical ? H * 0.12 : 90;   // side: 'left' keeps it off a face (stagecheck textface)
    let g = `<g opacity="${f1(q)}" transform="translate(${f1(vertical ? (1 - p) * W : 0)} 0)"><rect x="${f1(x + 8)}" y="${f1(y + 10)}" width="${cw}" height="${ch}" rx="14" fill="#000" opacity="0.35"/><rect x="${f1(x)}" y="${f1(y)}" width="${cw}" height="${ch}" rx="14" fill="#fff6e0" stroke="${INK}" stroke-width="6"/><rect x="${f1(x)}" y="${f1(y)}" width="${cw}" height="64" rx="14" fill="${o.color || '#d6304a'}" stroke="${INK}" stroke-width="6"/>` + txt(x + 30, y + 46, o.title || 'REAL FACT', 38, { anchor: 'start', sw: 0, ls: 3 });
    lines.forEach((l, i) => { g += txt(x + 30, y + 120 + i * 48, l, 36, { anchor: 'start', font: BODY, fill: INK, sw: 0 }); });
    if (o.source) g += txt(x + 30, y + ch - 22, 'Source: ' + o.source, 28, { anchor: 'start', font: BODY, fill: '#6b5a4a', sw: 0 });
    return g + '</g>';
  };
  O.counter = (o, tl, W, H) => { const p = U.e(o.ease || 'out', U.prog(tl, o.delay || 0, o.dur || 1.6)); const v = U.lerp(o.from || 0, o.to, p); const s = (o.prefix || '') + (o.decimals ? v.toFixed(o.decimals) : Math.round(v).toLocaleString('en-US')) + (o.suffix || ''); const x = o.x != null ? o.x : W / 2, y = o.y != null ? o.y : H * 0.22; const pop = 1 + (p >= 1 ? Math.max(0, 0.15 - (tl - (o.delay || 0) - (o.dur || 1.6)) * 0.6) : 0); return `<g transform="translate(${f1(x)} ${f1(y)}) scale(${f1(pop * 1000) / 1000})">` + (o.label ? txt(0, -86, o.label, 38, { font: BODY, fill: '#fff6e0', sw: 7, ls: 2 }) : '') + txt(0, 0, s, o.size || 110, { fill: o.color || '#ffd84a', sw: 16 }) + '</g>'; };
  O.big = (o, tl, W, H) => { const p = U.prog(tl, 0, 0.3); const s = U.e('back', p); const q = o.dur ? 1 - U.prog(tl, o.dur - 0.2, 0.2) : 1; const x = o.x != null ? o.x : W / 2, y = o.y != null ? o.y : H * 0.45; return `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${o.rot || -4}) scale(${f1(s * 1000) / 1000})" opacity="${f1(q)}">` + txt(0, 0, o.text, o.size || 150, { fill: o.color || '#ffd84a', sw: 22 }) + '</g>'; };
  O.stamp = (o, tl, W, H) => { const p = U.prog(tl, 0, 0.22); const s = 2.2 - 1.2 * U.e('out', p); const x = o.x != null ? o.x : W / 2, y = o.y != null ? o.y : H / 2; const c = o.color || '#d6304a'; const w = String(o.text).length * 48 + 80; return `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${o.rot || -12}) scale(${f1(s)})" opacity="${f1(U.clamp(p * 3) * 0.92)}"><rect x="${f1(-w / 2)}" y="-62" width="${f1(w)}" height="110" rx="10" fill="none" stroke="${c}" stroke-width="12"/>` + txt(0, 22, o.text, 78, { fill: c, sw: 0, ls: 4 }) + '</g>'; };
  O.meter = (o, tl, W, H) => { const v = U.lerp(o.from != null ? o.from : 0, o.to != null ? o.to : 1, U.e('inOut', U.prog(tl, o.delay || 0, o.dur || 1.2))); const x = o.x != null ? o.x : 80, y = o.y != null ? o.y : 80, w = o.w || 520; const c = o.color || '#4ee08a'; return `<rect x="${x}" y="${y}" width="${w}" height="44" rx="22" fill="#1d1612" opacity="0.75"/><rect x="${x + 6}" y="${y + 6}" width="${f1(Math.max(0, (w - 12) * v))}" height="32" rx="16" fill="${c}"/><rect x="${x}" y="${y}" width="${w}" height="44" rx="22" fill="none" stroke="#fff6e0" stroke-width="4"/>` + txt(x + 20, y - 14, (o.label || '') + (o.showValue !== false ? '  ' + Math.round(v * (o.scale || 100)) + (o.unit || '%') : ''), 32, { anchor: 'start', font: BODY, sw: 6 }); };
  O.list = (o, tl, W, H) => { const items = o.items || []; const x = o.x != null ? o.x : 90, y = o.y != null ? o.y : 160; let g = o.title ? txt(x, y, o.title, 52, { anchor: 'start', fill: '#ffd84a', sw: 9 }) : ''; items.forEach((it, i) => { const at = o.times ? o.times[i] : (o.gap || 0.7) * i + 0.2; /* o.times: each item lands on its own word (c02 rules) */ const p = U.e('back', U.prog(tl, at, 0.3)); if (p <= 0) return; const yy = y + 80 + i * 74; const done = o.check && tl > at + 0.4; g += `<g transform="translate(${x} ${yy}) scale(${f1(p)})"><rect x="0" y="-38" width="46" height="46" rx="8" fill="#fff6e0" stroke="${INK}" stroke-width="4"/>${done ? `<path d="M8 -16 L20 -2 L42 -34" fill="none" stroke="#2e9e4f" stroke-width="8" stroke-linecap="round"/>` : `<text x="23" y="-2" font-size="30" text-anchor="middle" font-family="${DISP}" fill="${INK}">${i + (o.n0 || 1)}</text>`}</g>` + txt(x + 70, yy, it, 42, { anchor: 'start', font: BODY, sw: 8, opacity: U.clamp(p), fill: i === o.hi ? '#ffd84a' : undefined }); const sk = (o.strike || {})[i]; if (sk != null && tl > sk) { const w = String(it).length * 27 + 20, sp = U.e('out', U.prog(tl, sk, 0.35)); g += `<path d="M${x + 60} ${yy - 14} L${f1(x + 60 + w * sp)} ${yy - 18}" stroke="#d6304a" stroke-width="9" stroke-linecap="round"/>`; } }); return g; };   /* o.n0: first number (a register from name 11); o.hi: index of the item lit up (crush c04 2026-12-14); o.strike: {index: seconds} a red line drawn through that item from then (crush c05: MIKE crossed off) */
  O.letterbox = (o, tl, W, H) => { const p = U.e('inOut', U.prog(tl, 0, 0.5)); const h = (o.h || 110) * p; return `<rect x="0" y="0" width="${W}" height="${f1(h)}" fill="#000"/><rect x="0" y="${f1(H - h)}" width="${W}" height="${f1(h)}" fill="#000"/>`; };
  O.split = (o) => ''; // reserved
  // the official number app on a phone, held up to the camera (what-if-smarter 2026-12-10, c02): o.screen = 'new' (the
  // app's launch screen + a NEW badge), 'puzzle' (two minutes of puzzles: shapes + a timer bar), 'number' (TODAY + o.num,
  // big); slides up from the bottom; o.x / o.y = the phone's centre (default right third), o.scale
  O.app = (o, tl, W, H) => {
    const p = U.e('back', U.prog(tl, 0, 0.4)), q = o.dur ? 1 - U.prog(tl, o.dur - 0.3, 0.3) : 1;
    const x = o.x != null ? o.x : W * 0.72, y = (o.y != null ? o.y : H * 0.5) + (1 - p) * H * 0.7, s = o.scale || 1, pw = 300, ph = 560, scr = o.screen || 'number';
    let body = `<rect x="${-pw / 2}" y="${-ph / 2}" width="${pw}" height="${ph}" rx="40" fill="#22232a" stroke="${INK}" stroke-width="6"/><rect x="${-pw / 2 + 16}" y="${-ph / 2 + 40}" width="${pw - 32}" height="${ph - 80}" rx="12" fill="#f4f6fa"/>` +
      `<rect x="-36" y="${-ph / 2 + 16}" width="72" height="10" rx="5" fill="#3a3b44"/><rect x="${-pw / 2 + 16}" y="${-ph / 2 + 40}" width="${pw - 32}" height="70" rx="12" fill="#2f6fdc"/>` +
      `<g transform="translate(${-pw / 2 + 42} ${-ph / 2 + 75}) scale(0.3)">${window.Props ? window.Props.D.brain({ color: '#ffb3c8' }) : ''}</g>` + txt(28, -ph / 2 + 87, 'MY NUMBER', 27, { font: BODY, fill: '#fff', sw: 0, ls: 2 });
    if (scr === 'new') body += `<g transform="translate(0 10) scale(1.2)">${window.Props ? window.Props.D.brain({ color: '#ff9ab8' }) : ''}</g>` +
      `<g transform="rotate(-10 70 -90)"><rect x="20" y="-124" width="104" height="52" rx="10" fill="#e8364f" stroke="${INK}" stroke-width="4"/>` + txt(72, -84, 'NEW', 36, { fill: '#fff', sw: 0 }) + '</g>' +
      `<rect x="-90" y="130" width="180" height="56" rx="28" fill="#2f6fdc"/>` + txt(0, 168, 'START', 30, { font: BODY, fill: '#fff', sw: 0, ls: 2 });
    else if (scr === 'puzzle') { const sh = ['#e2574c', '#2f6fdc', '#f4c542', '#4ee08a'];
      for (let i = 0; i < 6; i++) { const cx = -70 + (i % 3) * 70, cy = -70 + Math.floor(i / 3) * 80, c = sh[(i * 3) % 4];
        body += i === 5 ? `<rect x="${cx - 28}" y="${cy - 28}" width="56" height="56" rx="8" fill="#fff" stroke="${INK}" stroke-width="4" stroke-dasharray="8 6"/>` + txt(cx, cy + 16, '?', 44, { fill: INK, sw: 0 })
          : i % 2 ? `<circle cx="${cx}" cy="${cy}" r="26" fill="${c}" stroke="${INK}" stroke-width="4"/>` : `<path d="M${cx} ${cy - 28} L${cx + 28} ${cy + 24} L${cx - 28} ${cy + 24} Z" fill="${c}" stroke="${INK}" stroke-width="4"/>`; }
      const v = 1 - U.clamp(tl / Math.max(1, o.dur || 3)); body += `<rect x="-110" y="120" width="220" height="22" rx="11" fill="#d9dce4"/><rect x="-110" y="120" width="${f1(220 * v)}" height="22" rx="11" fill="#4ee08a"/>`; }
    else if (scr === 'chat') {   // a group chat (what-if-weakest c04, 2026-12-13; awaiting the owner's yes): o.group, o.text, o.photo ('map'), o.seen climbing to o.seenTo
      const g = o.group || 'GROUP CHAT', msg = o.text || '', seen = Math.round(U.lerp(o.seen || 0, o.seenTo != null ? o.seenTo : (o.seen || 0), U.e('inOut', U.prog(tl, 0.6, Math.max(0.5, (o.dur || 3) - 1.2)))));
      body += `<rect x="${-pw / 2 + 16}" y="${-ph / 2 + 40}" width="${pw - 32}" height="70" rx="12" fill="#2f6fdc"/>` + txt(0, -ph / 2 + 87, g, 24, { font: BODY, fill: '#fff', sw: 0, ls: 1 });
      if (o.photo) body += `<rect x="-118" y="-150" width="236" height="170" rx="14" fill="#e9edf5" stroke="${INK}" stroke-width="3"/>`;
      if (o.photo === 'map') { body += `<rect x="-104" y="-138" width="208" height="146" rx="6" fill="#e8dcc0"/>`;
        for (let i = 0; i < 5; i++) body += `<path d="M-104 ${-120 + i * 30} L104 ${-130 + i * 34}" stroke="#bfae8a" stroke-width="3"/>`;
        body += `<circle cx="0" cy="-64" r="52" fill="none" stroke="#e0262f" stroke-width="3" stroke-dasharray="7 6"/>`;
        const R = U.rng(41); for (let i = 0; i < 41; i++) { const a = R() * 6.283, rr = 12 + R() * 40; body += `<circle cx="${f1(Math.cos(a) * rr)}" cy="${f1(-64 + Math.sin(a) * rr)}" r="3.4" fill="#e0262f"/>`; } }
      if (o.photo) body += `<rect x="-118" y="40" width="236" height="64" rx="18" fill="#2f6fdc"/>` + txt(0, 84, msg, 30, { fill: '#fff', sw: 0 });
      else {   // a plain text message (crush c03 2026-12-14): no photo box; the message wraps inside a taller bubble
        const ml = wrap(msg, 11), bh = ml.length * 38 + 30;
        body += `<rect x="-118" y="${-110}" width="236" height="${bh}" rx="18" fill="#2f6fdc"/>`;
        ml.forEach((l, i) => { body += txt(0, -110 + 44 + i * 38, l, 30, { fill: '#fff', sw: 0 }); }); }
      if (o.seenTo != null || o.seen != null) body += txt(0, 150, 'Seen by ' + seen, 26, { font: BODY, fill: '#5a6070', sw: 0, ls: 1 }); }
    else body += txt(0, -80, 'TODAY', 40, { font: BODY, fill: '#5a6070', sw: 0, ls: 6 }) + txt(0, 60, String(o.num != null ? o.num : 100), 140, { fill: o.color || '#2f6fdc', sw: 0 }) +
      (o.sub ? txt(0, 140, o.sub, 30, { font: BODY, fill: '#5a6070', sw: 0, ls: 2 }) : '');
    return `<g opacity="${f1(q)}" transform="translate(${f1(x)} ${f1(y)}) scale(${s})">${body}</g>`;
  };
  // ---- what-if-trained-secret 2026-12-16 (awaiting the owner's yes): a live stream on a phone, a subscribe button, a channel page, a choice
  const clip = (x, y, s, r) => `<g transform="translate(${f1(x)} ${f1(y)}) scale(${s})">${window.Props ? window.Props.D.clipThumb({ r }) : ''}</g>`, big = n => Math.round(n).toLocaleString('en-US');
  // a live stream held up to the viewer. o.from -> o.to viewers (climbs over o.climb s), o.lines = comments in order (they come faster and faster, o.every s apart at first),
  // o.flood = a word everybody types from o.floodAt on, o.flipAt + o.flip: the flood turns into this word, hearts rise. o.followers, o.views (number under the picture), o.live false = a clip, not live. o.x, o.y, o.scale
  O.stream = (o, tl, W, H) => {
    const p = o.still ? 1 : U.e('back', U.prog(tl, 0, 0.35)), q = o.dur ? 1 - U.prog(tl, o.dur - 0.25, 0.25) : 1, s = (o.scale || 1) * W / 1920, x = o.x != null ? o.x : W * 0.74, y = (o.y != null ? o.y : H * 0.5) + (1 - p) * H * 0.8, pw = 420, ph = 800, T = tl + (o.ahead || 0);
    const rnd = i => { const v = Math.sin(i * 91.7 + (o.seed || 3) * 17.3) * 43758.5453; return v - Math.floor(v); }, ws = o.lines || [], every = o.every || 0.55, fa = o.floodAt != null ? o.floodAt : (o.flood ? ws.length * every * 0.7 : 1e9), fl = o.flipAt != null ? o.flipAt : 1e9, cols = ['#ffb347', '#7fd0ff', '#b8f07a', '#ff9ac1', '#c9a6ff', '#ffe27a'];
    // the moments at which comments come: the written ones, then the flood, quicker and quicker
    const C = []; let at = 0.15; ws.forEach((w, i) => { if (at < fa) C.push([at, w, i]); at += every * Math.max(0.35, 1 - i * 0.07); }); if (o.flood) for (let k = 0, a = fa; k < 160 && a < T + 0.2; k++) { C.push([a, a >= fl ? o.flip : o.flood, C.length]); a += Math.max(0.085, 0.3 - k * 0.03); }
    const on = C.filter(c => c[0] <= T), L = 46; let chat = ''; const push = on.slice(-1).map(c => U.e('out', U.prog(T, c[0], 0.12)))[0]; on.slice(-9).reverse().forEach(([a, w, i], k) => { const yy = 300 - (k - (1 - (push == null ? 1 : push))) * L, wet = a >= fl && w === o.flip, flood = w === o.flood, r0 = rnd(i), up = flood || wet ? (r0 < 0.4 ? w : r0 < 0.7 ? w + '!!' : w.toLowerCase()) : w;
      chat += `<g opacity="${f1(Math.max(0, 1 - k * 0.1))}"><circle cx="-168" cy="${f1(yy - 9)}" r="15" fill="${cols[i % 6]}" stroke="${INK}" stroke-width="3"/>` + `<text x="-144" y="${f1(yy)}" font-family="${flood || wet ? DISP : BODY}" font-size="${flood || wet ? 33 : 27}" fill="${wet ? '#9dff8a' : flood ? '#ff8a8a' : '#fff'}" stroke="${INK}" stroke-width="5" paint-order="stroke" stroke-linejoin="round">${U.esc(up)}</text></g>`; });
    let hearts = ''; const h0 = o.heartsAt != null ? o.heartsAt : fl; if (T > h0) for (let i = 0; i < 46; i++) { const b = h0 + i * 0.09, u = (T - b) / 1.7; if (u <= 0 || u >= 1) continue; const hx = 130 + (rnd(i) - 0.5) * 90 + Math.sin(u * 7 + i) * 14, hy = 330 - u * 560, k = (0.7 + rnd(i + 50) * 0.8) * Math.min(1, u * 8); hearts += `<path transform="translate(${f1(hx)} ${f1(hy)}) scale(${k.toFixed(2)})" d="M0 14 C-26 -6 -14 -24 0 -10 C14 -24 26 -6 0 14 Z" fill="${['#ff5d78', '#ff8fb0', '#ffd84a'][i % 3]}" stroke="${INK}" stroke-width="3" opacity="${(1 - u * u).toFixed(2)}"/>`; }
    const v = U.lerp(o.from || 0, o.to != null ? o.to : (o.from || 0), U.e('inOut', U.prog(T, 0.2, o.climb || Math.max(0.6, (o.dur || 3) - 0.6)))), live = o.live !== false, pulse = 0.65 + 0.35 * Math.sin(tl * 6);
    let b = `<rect x="${-pw / 2}" y="${-ph / 2}" width="${pw}" height="${ph}" rx="52" fill="#22232a" stroke="${INK}" stroke-width="8"/><svg x="-194" y="-376" width="388" height="752" viewBox="-194 -376 388 752"><rect x="-194" y="-376" width="388" height="752" rx="36" fill="#2a2342"/>` + (o.picture === false ? `<circle cx="0" cy="-120" r="230" fill="#3d3260"/><circle cx="0" cy="-120" r="140" fill="#4d3f78"/>` : o.pics ? still(o.pics[Math.floor(T * (o.fps || 8)) % o.pics.length], -194, -376, 388, o.tall ? 752 : 430, 'pstream') /* pics: frames of our own scene, played as a clip (2026-12-20) */ : clip(0, -130, 4.3, 0)) + `<path d="M-194 -40 H194 V376 H-194 Z" fill="${o.tall ? 'none' : 'url(#ubStreamShade)'}"/><defs><linearGradient id="ubStreamShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#130f22" stop-opacity="0"/><stop offset="0.35" stop-color="#130f22" stop-opacity="0.82"/><stop offset="1" stop-color="#130f22" stop-opacity="0.95"/></linearGradient></defs>${chat}${hearts}`;
    b += live ? `<rect x="-174" y="-352" width="104" height="46" rx="12" fill="#e8304a" stroke="${INK}" stroke-width="4"/><circle cx="-154" cy="-329" r="7" fill="#fff" opacity="${pulse.toFixed(2)}"/>` + txt(-112, -318, 'LIVE', 29, { fill: '#fff', sw: 0 }) : '';
    if (o.from != null || o.to != null) b += `<rect x="${live ? -60 : -174}" y="-352" width="${live ? 234 : 348}" height="46" rx="12" fill="#130f22" opacity="0.85"/>` + txt(live ? 57 : 0, -319, big(v) + (o.word ? ' ' + o.word : live ? ' watching' : ' views'), live ? Math.min(25, 25 * 15 / (big(v) + (o.word ? ' ' + o.word : ' watching')).length) /* seven digits ran under the LIVE sign (2026-12-16) */ : 32, { font: BODY, fill: '#fff', sw: 0 });
    if (o.followers) b += txt(0, -272, (typeof o.followers === 'number' ? big(o.followers) : o.followers) + ' followers', 28, { font: BODY, fill: '#ffd84a', sw: 5 });
    b += `</svg><rect x="-46" y="-392" width="92" height="10" rx="5" fill="#3a3b44"/>`;
    return `<g opacity="${q.toFixed(2)}" transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(o.rot != null ? o.rot : -3)}) scale(${s.toFixed(3)})">${b}</g>`; };
  // the subscribe button: o.pressAt = the moment a finger presses it (it gives in softly, then says SUBSCRIBED)
  // ---- what-if-scariest-girl 2026-12-17 (awaiting the owner's yes): phone messages, a ringing phone, heart lines and the heart drawings
  const inOut = (o, tl, W, H, w, h, dx, dy) => { const p = o.still ? 1 : U.e('back', U.prog(tl, 0, 0.35)), q = o.dur ? 1 - U.prog(tl, o.dur - 0.25, 0.25) : 1, s = (o.scale || 1) * W / 1920; return { q, s, x: o.x != null ? o.x : W * dx, y: (o.y != null ? o.y : H * dy) + (1 - p) * H * 0.7 }; };
  const phoneBody = (pw, ph, screen, body, id) => `<rect x="${-pw / 2}" y="${-ph / 2}" width="${pw}" height="${ph}" rx="50" fill="#22232a" stroke="${INK}" stroke-width="7"/><clipPath id="${id}"><rect x="${-pw / 2 + 16}" y="${-ph / 2 + 18}" width="${pw - 32}" height="${ph - 36}" rx="36"/></clipPath><g clip-path="url(#${id})"><rect x="${-pw / 2}" y="${-ph / 2}" width="${pw}" height="${ph}" fill="${screen}"/>${body}</g><rect x="-48" y="${-ph / 2 + 30}" width="96" height="16" rx="8" fill="#22232a"/>`;
  const faceDisc = (who, r) => { const c = { pike: ['#f4f4f7', '#1d1b26'], ivy: ['#f3cfc0', '#3a2358'], mom: ['#f3cfc0', '#4a2d4d'], taxi: ['#f4c542', '#1d1b26'], ruby: ['#f6d3ba', '#d8ab5c'] }[who] || ['#c9cede', '#7a8096'];
    if (who === 'taxi') return `<circle r="${r}" fill="${c[0]}" stroke="${INK}" stroke-width="5"/><path d="M${-r * 0.55} ${r * 0.25} L${-r * 0.55} 0 L${-r * 0.3} ${-r * 0.05} L${-r * 0.15} ${-r * 0.35} L${r * 0.25} ${-r * 0.35} L${r * 0.4} ${-r * 0.05} L${r * 0.58} 0 L${r * 0.58} ${r * 0.25} Z" fill="${c[1]}"/><circle cx="${-r * 0.28}" cy="${r * 0.28}" r="${r * 0.13}" fill="${c[1]}" stroke="${c[0]}" stroke-width="4"/><circle cx="${r * 0.3}" cy="${r * 0.28}" r="${r * 0.13}" fill="${c[1]}" stroke="${c[0]}" stroke-width="4"/>`;
    const hair = who === 'pike' ? `<path d="M${-r * 0.62} ${-r * 0.1} L${-r * 0.72} ${-r * 0.5} L${-r * 0.45} ${-r * 0.42} L${-r * 0.4} ${-r * 0.85} L${-r * 0.1} ${-r * 0.55} L${r * 0.1} ${-r * 0.92} L${r * 0.25} ${-r * 0.52} L${r * 0.55} ${-r * 0.75} L${r * 0.55} ${-r * 0.4} L${r * 0.74} ${-r * 0.42} L${r * 0.62} ${-r * 0.1} Q0 ${-r * 0.5} ${-r * 0.62} ${-r * 0.1} Z" fill="${c[1]}"/>`
      : who === 'mom' ? `<circle cy="${-r * 0.62}" r="${r * 0.24}" fill="${c[1]}"/><path d="M${-r * 0.62} ${r * 0.1} Q${-r * 0.72} ${-r * 0.62} 0 ${-r * 0.62} Q${r * 0.72} ${-r * 0.62} ${r * 0.62} ${r * 0.1} Q${r * 0.5} ${-r * 0.22} 0 ${-r * 0.24} Q${-r * 0.5} ${-r * 0.22} ${-r * 0.62} ${r * 0.1} Z" fill="${c[1]}"/>`
      : `<path d="M${-r * 0.62} ${r * 0.75} L${-r * 0.66} ${-r * 0.1} Q${-r * 0.6} ${-r * 0.68} 0 ${-r * 0.68} Q${r * 0.6} ${-r * 0.68} ${r * 0.66} ${-r * 0.1} L${r * 0.62} ${r * 0.75} L${r * 0.42} ${r * 0.7} L${r * 0.46} ${-r * 0.12} L${-r * 0.46} ${-r * 0.12} L${-r * 0.42} ${r * 0.7} Z" fill="${c[1]}"/>`;
    return `<circle r="${r}" fill="#b9b3d9" stroke="${INK}" stroke-width="5"/><ellipse cy="${r * 0.06}" rx="${r * 0.52}" ry="${r * 0.56}" fill="${c[0]}" stroke="${INK}" stroke-width="3.5"/><ellipse cx="${-r * 0.2}" cy="${r * 0.08}" rx="${r * 0.06}" ry="${r * 0.1}" fill="${INK}"/><ellipse cx="${r * 0.2}" cy="${r * 0.08}" rx="${r * 0.06}" ry="${r * 0.1}" fill="${INK}"/><path d="M${-r * 0.13} ${r * 0.34} Q0 ${r * (who === 'mom' ? 0.46 : 0.36)} ${r * 0.13} ${r * 0.34}" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>${hair}`; };
  // text messages on a phone held up to the viewer: o.name (top), o.photo (pike | ivy | mom | taxi), o.lines = [{ text, me: true = typed by the phone's owner, at: seconds }]; o.hide = [index...] are already there. o.buzz: the phone shakes when a line comes
  O.message = (o, tl, W, H) => { const { q, s, x, y } = inOut(o, tl, W, H, 0, 0, 0.5, 0.5), pw = 520, ph = 900, L = o.lines || [{ text: o.text || '', at: 0.4 }]; let yy = -ph / 2 + 210, g = '', shake = 0;
    L.forEach((l, i) => { const at = l.at != null ? l.at : 0.4 + i * 1.2, ls = wrap(l.text, 17), bw = Math.min(pw - 90, Math.max(...ls.map(a => a.length)) * 23 + 56), bh = ls.length * 50 + 34, k = U.prog(tl, at, 0.22); if (k > 0) { const e = U.e('back', k), bx = l.me ? pw / 2 - 34 : -pw / 2 + 34; if (!l.me && o.buzz !== false && tl - at < 0.5) shake = Math.sin(tl * 95) * 6 * (1 - (tl - at) / 0.5);
        g += `<g transform="translate(${bx} ${yy}) scale(${f1(e)})"><rect x="${l.me ? -bw : 0}" y="0" width="${bw}" height="${bh}" rx="28" fill="${l.me ? '#7a4fd0' : '#ffffff'}" stroke="${INK}" stroke-width="4"/>` + ls.map((a, j) => txt(l.me ? -bw / 2 : bw / 2, 52 + j * 50, a, 40, { font: BODY, fill: l.me ? '#fff' : INK, sw: 0 })).join('') + '</g>'; } yy += bh + 26; });
    const body = `<rect x="${-pw / 2}" y="${-ph / 2}" width="${pw}" height="172" fill="#cfc6ea"/><g transform="translate(${-pw / 2 + 92} ${-ph / 2 + 108})">${faceDisc(o.photo, 44)}</g>` + txt(-pw / 2 + 156, -ph / 2 + 123, o.name || '', 42, { font: BODY, fill: INK, sw: 0, anchor: 'start' }) + g + `<rect x="${-pw / 2 + 34}" y="${ph / 2 - 108}" width="${pw - 68}" height="60" rx="30" fill="#fff" stroke="#a9a2c4" stroke-width="4"/>`;
    return `<g opacity="${f1(q)}" transform="translate(${f1(x + shake * s)} ${f1(y)}) scale(${f1(s * 1000) / 1000})">${phoneBody(pw, ph, '#ebe6f7', body, 'msg' + Math.round(x))}</g>`; };
  // a phone that rings, or one that could call: o.name, o.photo (or o.letter = a contact with no picture), o.heart = a red heart after the name, o.sub (small line). o.mode 'ring' (shakes, green button pulses) | 'contact' (nobody calls: a quiet contact page)
  O.call = (o, tl, W, H) => { const { q, s, x, y } = inOut(o, tl, W, H, 0, 0, 0.5, 0.5), pw = 520, ph = 900, ring = (o.mode || 'ring') === 'ring', on = ring && (tl % 1.5) < 0.95, sh = on ? Math.sin(tl * 80) * 5 : 0, pu = on ? 1 + 0.08 * Math.sin(tl * 14) : 1;
    const horn = (cx, c, rot, k) => `<g transform="translate(${cx} ${ph / 2 - 170}) scale(${f1(k * 100) / 100})"><circle r="62" fill="${c}" stroke="${INK}" stroke-width="5"/><path transform="rotate(${rot})" d="M-34 -8 Q0 -30 34 -8 L34 10 Q24 16 14 10 L12 0 Q0 -5 -12 0 L-14 10 Q-24 16 -34 10 Z" fill="#fff"/></g>`;
    const rings = on ? [0, 0.5].map(d => { const k = ((tl * 1.1 + d) % 1); return `<circle cy="-120" r="${f1(128 + k * 70)}" fill="none" stroke="#fff" stroke-width="6" opacity="${f1((1 - k) * 0.5 * 10) / 10}"/>`; }).join('') : '';
    const body = rings + `<g transform="translate(0 -120)">${o.letter ? `<circle r="124" fill="#b9b3d9" stroke="${INK}" stroke-width="5"/>` + txt(0, 48, o.letter, 140, { font: BODY, fill: '#4b3a78', sw: 0 }) : faceDisc(o.photo, 124)}</g>` + txt(o.heart ? -34 : 0, 86, o.name || '', Math.min(62, 700 / Math.max(1, (o.name || '').length)) /* a long name gets smaller letters (2026-12-21) */, { font: BODY, fill: '#fff', sw: 0 }) + (o.heart ? `<path transform="translate(${Math.round((o.name || '').length * 17 + 12)} 66) scale(0.62)" d="M0 34 C-60 -6 -38 -46 0 -16 C38 -46 60 -6 0 34 Z" fill="#e8304a"/>` : '') + txt(0, 142, o.sub != null ? o.sub : ring ? 'is calling' : '', 34, { font: BODY, fill: '#d9d0f2', sw: 0 }) + (ring ? horn(-120, '#e0455a', 135, 1) + horn(120, '#3fbf6f', 0, pu) : horn(0, '#3fbf6f', 0, 1));
    return `<g opacity="${f1(q)}" transform="translate(${f1(x + sh * s)} ${f1(y)}) scale(${f1(s * 1000) / 1000}) rotate(${f1(sh * 0.25)})">${phoneBody(pw, ph, '#4b3a78', body, 'call' + Math.round(x))}${o.thumb ? `<g transform="translate(${f1(34 + 3 * Math.sin(tl * 9))} ${f1(ph / 2 - 128 + 5 * Math.sin(tl * 5.3))}) rotate(-52)"><path d="M-46 0 C-46 -62 46 -62 46 0 L62 250 C64 330 -64 330 -62 250 Z" fill="${o.thumb}" stroke="${INK}" stroke-width="7"/><path d="M-24 -6 C-24 -36 24 -36 24 -6 L22 22 C12 32 -12 32 -22 22 Z" fill="#fff" opacity="0.65" stroke="${INK}" stroke-width="3"/></g>` : '' /* thumb: a colour = the owner's thumb waits over the button (2026-12-21) */}</g>`; };
  // the height of a heart line u seconds after its beat began: a small hill, the sharp beat, a round hill
  const beatY = u => { const g = (c, w, a) => a * Math.exp(-(((u - c) / w) ** 2)); return u < 0 || u > 0.7 ? 0 : g(0.1, 0.028, 0.12) + g(0.185, 0.012, -0.14) + g(0.215, 0.014, 1) + g(0.248, 0.013, -0.26) + g(0.44, 0.05, 0.22); };
  // one line that runs along: at = seconds -> is there a beat? n counts from 0; skip = the numbers of the beats that are missing; flat = from this second on nothing; wake = from this second on it beats again
  const strip = (o, tl, w, h, c, id) => { const per = 60 / (o.bpm || 66), win = o.win || 4, skip = new Set(o.skip || []), off = o.off || 0, n0 = 160, P = []; let gap = '';
    const val = t => { const k = Math.floor((t - off) / per), st = k * per + off; if (k < 0 && !o.early) return 0; if (skip.has(k) || (o.every && k > 0 && (k + 1) % o.every === 0) || (o.flat != null && st + 0.05 > o.flat && !(o.wake != null && st >= o.wake - 0.01))) return 0; return beatY(t - st); };
    const t1 = tl, t0 = tl - win; for (let i = 0; i <= n0 * 3; i++) { const t = t0 + (t1 - t0) * i / (n0 * 3); P.push(`${f1(-w / 2 + w * i / (n0 * 3))} ${f1(-val(t) * h * 0.8)}`); }
    if (o.ring) for (const k of skip) { const m = k * per + off + 0.215, a = U.prog(tl, m + 0.12, 0.25); if (a > 0 && m > t0) gap += `<ellipse cx="${f1(-w / 2 + w * (m - t0) / win)}" cy="${f1(-h * 0.2)}" rx="${f1(h * 0.34 * U.e('back', a))}" ry="${f1(h * 0.5 * U.e('back', a))}" fill="none" stroke="#f4c542" stroke-width="6" stroke-dasharray="14 10"/>`; }
    const e = P[P.length - 1].split(' ');
    return `<linearGradient id="${id}" x1="0" x2="1"><stop offset="0" stop-color="${c}" stop-opacity="0"/><stop offset="0.25" stop-color="${c}"/></linearGradient><clipPath id="${id}c"><rect x="${-w / 2}" y="${-h * 1.2}" width="${w + 20}" height="${h * 2}"/></clipPath><g clip-path="url(#${id}c)"><polyline points="${P.join(' ')} " fill="none" stroke="${c}" stroke-width="20" opacity="0.16" stroke-linejoin="round"/><path d="M${P.join(' L')}" fill="none" stroke="${c}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/><path d="M${P.slice(0, Math.ceil(P.length * 0.22)).join(' L')}" fill="none" stroke="${o.bg || '#1b1730'}" stroke-width="9" opacity="0.55"/></g>${gap}<circle cx="${e[0]}" cy="${e[1]}" r="11" fill="#fff" stroke="${c}" stroke-width="5"/>`; };
  const panel = (w, h) => `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="34" fill="#1b1730" opacity="0.9" stroke="${INK}" stroke-width="6"/>`;
  // one heart line low in the picture: o.skip = [numbers of the missing beats], o.ring marks the gap, o.flat / o.wake = seconds, o.bpm, o.color, o.bare = no panel (over black)
  O.heartline = (o, tl, W, H) => { const { q, s, x, y } = inOut(o, tl, W, H, 0, 0, 0.5, 0.82), w = o.w || 1100, h = 190, k = (tl - (o.off || 0)) % (60 / (o.bpm || 66)), hs = 1 + (o.flat != null && tl > o.flat && !(o.wake != null && tl > o.wake) ? 0 : 0.16 * beatY(k + 0.06)); return `<g opacity="${f1(q * (o.faint || 1) * 100) / 100}" transform="translate(${f1(x)} ${f1(y)}) scale(${f1(s * 1000) / 1000})">${o.bare ? '' : panel(w + 90, h + 60)}<g transform="translate(${o.bare ? 0 : 50} 50)">${strip(o, tl, o.bare ? w : w - 110, h, o.color || '#ff5f86', 'hl' + Math.round(x + y))}</g>${o.bare ? '' : `<g transform="translate(${-w / 2 + 20} 4) scale(${f1(hs * 100) / 100})"><path d="M0 34 C-60 -6 -38 -46 0 -16 C38 -46 60 -6 0 34 Z" fill="${o.color || '#ff5f86'}" stroke="${INK}" stroke-width="5"/></g>`}</g>`; };
  // two heart lines, his (orange) and hers (violet). o.mode 'meet' = out of step, then in step from o.meetAt on; 'apart' = hers is flat, wakes at o.wake with a new beat and they part. o.names = [above, below]
  O.heartlines = (o, tl, W, H) => { const { q, s, x, y } = inOut(o, tl, W, H, 0, 0, 0.5, 0.5), w = 1300, h = 170, N = o.names || ['YOU', 'HER'], per = 60 / (o.bpm || 62), m = o.meetAt != null ? o.meetAt : 2, meet = (o.mode || 'meet') === 'meet';
    // out of step: every beat of hers comes a little nearer to his, and stays there
    const k = meet ? U.e('inOut', U.prog(tl, m - 1.4, 1.4)) : 0, two = meet && k > 0.99, dy = meet ? 118 * (1 - 0.0 * k) : 118;
    const A = { bpm: o.bpm || 62, early: true, win: 4.5 }, B = meet ? { bpm: o.bpm || 62, early: true, win: 4.5, off: per * 0.46 * (1 - k) } : { bpm: o.newBpm || 74, win: 4.5, off: o.wake != null ? o.wake : 1.2 };
    const glow = two ? `<g opacity="${f1(0.25 + 0.5 * beatY(tl % per)) }"><rect x="${-w / 2 + 150}" y="${-h - 70}" width="${w - 190}" height="${h * 2 + 130}" rx="26" fill="none" stroke="#f4c542" stroke-width="7"/></g>` : '';
    return `<g opacity="${f1(q)}" transform="translate(${f1(x)} ${f1(y)}) scale(${f1(s * 1000) / 1000})">${panel(w + 70, h * 2 + 190)}${glow}<g transform="translate(70 ${-dy + 62})">${strip(A, tl, w - 260, h, '#ff9a3c', 'hlA' + Math.round(x))}</g><g transform="translate(70 ${dy + 48})">${strip(B, tl, w - 260, h, '#b98cff', 'hlB' + Math.round(x))}</g>` + txt(-w / 2 + 82, -dy + 58, N[0], 44, { font: BODY, fill: '#ff9a3c', sw: 0 }) + txt(-w / 2 + 82, dy + 44, N[1], 44, { font: BODY, fill: '#b98cff', sw: 0 }) + '</g>'; };
  const bigHeart = (beat, body = '') => `<g transform="scale(${f1(beat * 1000) / 1000})"><path d="M0 190 C-330 -30 -220 -270 0 -95 C220 -270 330 -30 0 190 Z" fill="#ff5f86" stroke="${INK}" stroke-width="11" stroke-linejoin="round"/><path d="M-150 -120 Q-185 -85 -178 -35" fill="none" stroke="#ffc2d0" stroke-width="18" stroke-linecap="round"/>${body}</g>`;
  // the simple heart with a small hole; at o.closeAt a patch closes it
  O.hearthole = (o, tl, W, H) => { const { q, s, x, y } = inOut(o, tl, W, H, 0, 0, 0.5, 0.48), ca = o.closeAt != null ? o.closeAt : 1e9, k = U.e('back', U.prog(tl, ca, 0.45)), r = 40, beat = 1 + 0.06 * beatY(tl % 0.95);
    const hole = `<circle cx="34" cy="-18" r="${r}" fill="#3a1230" stroke="${INK}" stroke-width="9"/><circle cx="34" cy="-18" r="${r + 22}" fill="none" stroke="#fff" stroke-width="6" stroke-dasharray="16 12" opacity="${f1(1 - U.clamp(k))}"/>` + (k > 0 ? `<g transform="translate(34 -18) scale(${f1(k * 100) / 100}) rotate(-14)"><rect x="-54" y="-54" width="108" height="108" rx="22" fill="#ffd0a8" stroke="${INK}" stroke-width="8"/><path d="M-30 -30 L30 30 M30 -30 L-30 30" stroke="${INK}" stroke-width="0"/><path d="M-54 -22 h16 M-54 22 h16 M54 -22 h-16 M54 22 h-16 M-22 -54 v16 M22 -54 v16 M-22 54 v-16 M22 54 v-16" stroke="${INK}" stroke-width="7" stroke-linecap="round"/></g>` : '');
    return `<g opacity="${f1(q)}" transform="translate(${f1(x)} ${f1(y)}) scale(${f1(s * 1000) / 1000})">${panel(820, 620)}<g transform="translate(0 30)">${bigHeart(beat, hole)}</g></g>`; };
  // the heart slows down and stands still at o.stopAt; a small machine beside it turns and pushes the blood round
  O.heartmachine = (o, tl, W, H) => { const { q, s, x, y } = inOut(o, tl, W, H, 0, 0, 0.5, 0.48), sa = o.stopAt != null ? o.stopAt : 1.6, beat = tl < sa ? 1 + 0.06 * beatY(tl % 0.95) : 1, run = Math.max(0, tl - sa + 0.2), a = run * 200, cold = U.prog(tl, sa, 0.5);
    const tube = (d, c, dir) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="34" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="22" stroke-linecap="round"/>` + (run > 0 ? `<path d="${d}" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-dasharray="20 46" stroke-dashoffset="${f1(-dir * run * 130)}" opacity="0.75"/>` : '');
    const mach = `<g transform="translate(300 20)"><rect x="-135" y="-150" width="270" height="320" rx="30" fill="#e9edf5" stroke="${INK}" stroke-width="10"/><circle cy="-18" r="88" fill="#8fa0c4" stroke="${INK}" stroke-width="9"/><g transform="translate(0 -18) rotate(${f1(a)})"><path d="M0 -70 L0 70 M-70 0 L70 0" stroke="${INK}" stroke-width="13"/>${[0, 90, 180, 270].map(d => `<circle transform="rotate(${d})" cy="-62" r="19" fill="#ff5f86" stroke="${INK}" stroke-width="7"/>`).join('')}<circle r="17" fill="#fff" stroke="${INK}" stroke-width="7"/></g><circle cx="-80" cy="122" r="15" fill="${run > 0 ? '#4ee08a' : '#7a8096'}" stroke="${INK}" stroke-width="6"/><rect x="-44" y="108" width="140" height="28" rx="10" fill="#1b1730" stroke="${INK}" stroke-width="5"/></g>`;
    return `<g opacity="${f1(q)}" transform="translate(${f1(x)} ${f1(y)}) scale(${f1(s * 1000) / 1000})">${panel(1120, 640)}${tube('M-190 -120 C-120 -260 170 -280 250 -140', '#c23a5e', 1)}${tube('M-190 190 C-90 270 150 280 230 190', '#ff5f86', -1)}<g transform="translate(-255 20) scale(0.92)">${bigHeart(beat)}<path d="M0 190 C-330 -30 -220 -270 0 -95 C220 -270 330 -30 0 190 Z" fill="#8fa0c4" opacity="${f1(cold * 0.55 * 100) / 100}"/></g>${mach}</g>`; };
  // a hundred small people: they turn green one after another (o.at, o.over seconds), the last one stays grey
  O.hundred = (o, tl, W, H) => { const { q, s, x, y } = inOut(o, tl, W, H, 0, 0, 0.5, 0.48), at = o.at != null ? o.at : 0.5, over = o.over || 1.8, good = o.good != null ? o.good : 99, n = Math.round(good * U.e('inOut', U.prog(tl, at, over))); let g = '';
    for (let i = 0; i < 100; i++) { const on = i < n, px = (i % 20 - 9.5) * 62, py = (Math.floor(i / 20) - 2) * 112 - 18, pop = on ? 1 + 0.25 * Math.max(0, 1 - (n - 1 - i) / 4) * (n < good ? 1 : 0) : 1; g += `<g transform="translate(${f1(px)} ${f1(py)}) scale(${f1(pop * 100) / 100})" fill="${on ? '#4ee08a' : '#8a90a6'}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"><path d="M-19 40 L-19 8 Q-19 -8 0 -8 Q19 -8 19 8 L19 40 Z"/><circle cy="-25" r="15"/></g>`; }
    return `<g opacity="${f1(q)}" transform="translate(${f1(x)} ${f1(y)}) scale(${f1(s * 1000) / 1000})">${panel(1360, 760)}${g}` + txt(0, 336, n + ' of 100', 62, { font: BODY, fill: '#fff', sw: 0 }) + '</g>'; };
  // the eyes of the one who looks: two lids over the whole picture. o.mode 'close' (shut over o.over s, stay shut) | 'open' (heavy at first, a half blink, then open) | 'blink' (shut, then open: the cut lies at o.over). A thin violet light runs along the lids: the switch
  O.switchblink = (o, tl, W, H) => { const m = o.mode || 'blink', ov = o.over || 0.45, e = U.e, shut = t => e('inOut', U.prog(t, 0, ov)), open = t => { const a = e('out', U.prog(t, 0.05, 0.22)) * 0.42, b = e('inOut', U.prog(t, 0.27, 0.14)) * 0.3, c = e('inOut', U.prog(t, 0.45, 0.4)); return 1 - Math.max(0, Math.min(1, a - b + c * (1 - 0.12))); };
    const k = m === 'close' ? shut(tl) : m === 'open' ? open(tl) : tl < ov + 0.06 ? shut(tl) : open(tl - ov - 0.06); if (k <= 0.005) return '';
    const mid = H * 0.54, up = -H * 0.28 + (mid + H * 0.28) * k, lo = H * 1.28 - (H * 1.28 - mid) * k, b = H * 0.26 * (1 - k * 0.55), c = '#0d0a18', line = f1(Math.max(0, Math.sin(Math.PI * Math.min(1, k * 1.02))) * 100) / 100;
    const U1 = `M${-W * 0.1} ${f1(up + b)} Q${W / 2} ${f1(up - b)} ${W * 1.1} ${f1(up + b)}`, L1 = `M${-W * 0.1} ${f1(lo - b)} Q${W / 2} ${f1(lo + b)} ${W * 1.1} ${f1(lo - b)}`;
    return `<path d="${U1} L${W * 1.1} ${-H} L${-W * 0.1} ${-H} Z" fill="${c}"/><path d="${L1} L${W * 1.1} ${H * 2} L${-W * 0.1} ${H * 2} Z" fill="${c}"/>${k > 0.97 ? `<rect width="${W}" height="${H}" fill="${c}"/>` : ''}<g fill="none" stroke="#b98cff" stroke-linecap="round" opacity="${line}"><path d="${U1}" stroke-width="22" opacity="0.18"/><path d="${L1}" stroke-width="22" opacity="0.18"/><path d="${U1}" stroke-width="5"/><path d="${L1}" stroke-width="5"/></g>`; };
  O.subscribe = (o, tl, W, H) => { const k = W / 1920, p = U.e('back', U.prog(tl, 0, 0.35)), q = o.dur ? 1 - U.prog(tl, o.dur - 0.25, 0.25) : 1, a = o.pressAt != null ? o.pressAt : 1, d = U.e('inOut', U.prog(tl, a, 0.35)) * (1 - U.e('inOut', U.prog(tl, a + 0.45, 0.3))), done = tl > a + 0.4, x = o.x != null ? o.x : W * 0.5, y = o.y != null ? o.y : H * 0.8, w = 460, h = 118, r = U.prog(tl, a + 0.4, 0.5);
    return `<g opacity="${q.toFixed(2)}" transform="translate(${f1(x)} ${f1(y)}) scale(${(p * k * (o.scale || 1)).toFixed(3)})">${r > 0 && r < 1 ? `<rect x="${f1(-w / 2 - r * 40)}" y="${f1(-h / 2 - r * 40)}" width="${f1(w + r * 80)}" height="${f1(h + r * 80)}" rx="${f1(h / 2 + r * 40)}" fill="none" stroke="#fff" stroke-width="8" opacity="${(1 - r).toFixed(2)}"/>` : ''}<rect x="${-w / 2}" y="${-h / 2 + 14}" width="${w}" height="${h}" rx="${h / 2}" fill="${done ? '#4d4a58' : '#8f1428'}" stroke="${INK}" stroke-width="7"/><g transform="translate(0 ${f1(d * 13)})"><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="${h / 2}" fill="${done ? '#7c7889' : '#e8304a'}" stroke="${INK}" stroke-width="7"/><rect x="${-w / 2 + 34}" y="${-h / 2 + 13}" width="${w - 68}" height="12" rx="6" fill="#fff" opacity="0.28"/>` + txt(0, 21, done ? 'SUBSCRIBED' : 'SUBSCRIBE', 60, { fill: '#fff', sw: 9 }) + '</g></g>'; };
  // a channel page: o.name flips to o.newName at o.flipAt; the round picture grows at o.growAt; o.subs = the small line
  O.channel = (o, tl, W, H) => { const k = W / 1920, p = U.e('back', U.prog(tl, 0, 0.4)), q = o.dur ? 1 - U.prog(tl, o.dur - 0.25, 0.25) : 1, fa = o.flipAt != null ? o.flipAt : 1, f = U.prog(tl, fa, 0.4), now = f < 0.5 ? o.name || '' : o.newName || o.name || '', sy = Math.abs(Math.cos(f * Math.PI)), g = o.growAt != null ? U.e('back', U.prog(tl, o.growAt, 0.45)) : 0, w = 1180, h = 560, r = 118 + 62 * g, size = Math.min(88, 1180 / Math.max(8, now.length) * 1.05);
    return `<g opacity="${q.toFixed(2)}" transform="translate(${f1(o.x != null ? o.x : W / 2)} ${f1((o.y != null ? o.y : H * 0.46) + (1 - p) * H * 0.7)}) scale(${(k * (o.scale || 1)).toFixed(3)})"><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="34" fill="#f7f4fb" stroke="${INK}" stroke-width="9"/><path d="M${-w / 2 + 5} ${-h / 2 + 34} q0 -29 29 -29 H${w / 2 - 34} q29 0 29 29 V${-h / 2 + 190} H${-w / 2 + 5} Z" fill="#6a4fa3"/><path d="M${-w / 2 + 5} ${-h / 2 + 190} L-250 ${-h / 2 + 60} L60 ${-h / 2 + 190} L300 ${-h / 2 + 90} L${w / 2 - 5} ${-h / 2 + 190} Z" fill="#8467c4"/><circle cx="-390" cy="${-30}" r="${f1(r + 12)}" fill="#f7f4fb" stroke="${INK}" stroke-width="7"/><svg x="${f1(-390 - r)}" y="${f1(-30 - r)}" width="${f1(2 * r)}" height="${f1(2 * r)}" viewBox="-50 -50 100 100"><g transform="scale(1)">${window.Props ? window.Props.D.clipThumb({ r: 50 }) : ''}</g></svg><g transform="translate(${f1(-170 + 60 * g)} 30) scale(1 ${Math.max(0.03, sy).toFixed(3)})"><text x="0" y="28" font-family="${DISP}" font-size="${f1(Math.min(size, size * (w / 2 + 130 - 60 * g) / Math.max(1, measure(now, size))))}" fill="${f >= 0.5 ? '#e8304a' : INK}">${U.esc(now)}</text></g><text x="${f1(-170 + 60 * g)}" y="120" font-family="${BODY}" font-size="34" fill="#6d6880">${U.esc(o.subs || '2M subscribers')}</text><rect x="${f1(-170 + 60 * g)}" y="160" width="250" height="66" rx="33" fill="#1d1826"/><text x="${f1(-45 + 60 * g)}" y="204" text-anchor="middle" font-family="${BODY}" font-size="32" fill="#fff">Subscribe</text></g>`; };
  // two big buttons: o.a / o.b, the second comes o.gap s later (said one after the other)
  O.choice = (o, tl, W, H) => { const k = W / 1920, q = o.dur ? 1 - U.prog(tl, o.dur - 0.25, 0.25) : 1, h = 190, wide = (word) => Math.max(470, measure(word, 118) + 110), one = (word, x0, c, dk, at) => { const w = wide(word), m = w / 2 * k + W * 0.04, x = Math.min(W - m, Math.max(m, x0)), p = U.e('back', U.prog(tl, at, 0.35)), b = 1 + 0.025 * Math.sin((tl - at) * 4.4); return p <= 0 ? '' : `<g transform="translate(${f1(x)} ${f1(o.y != null ? o.y : H * 0.74)}) scale(${(p * b * k).toFixed(3)})"><rect x="${-w / 2}" y="${-h / 2 + 18}" width="${w}" height="${h}" rx="44" fill="${dk}" stroke="${INK}" stroke-width="9"/><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="44" fill="${c}" stroke="${INK}" stroke-width="9"/><rect x="${-w / 2 + 36}" y="${-h / 2 + 18}" width="${w - 72}" height="16" rx="8" fill="#fff" opacity="0.3"/>` + txt(0, 42, word, 118, { fill: '#fff', sw: 15 }) + '</g>'; };
    return `<g opacity="${q.toFixed(2)}">${one(o.a || 'HIDE', W * 0.2, '#6a4fa3', '#3c2b66', 0)}${one(o.b || 'TELL', W * 0.8, '#ef8a2c', '#97500f', o.gap != null ? o.gap : 0.5)}</g>`; };
  O.vs = (o, tl, W, H) => { const p = U.e('back', U.prog(tl, 0, 0.35)); return `<g transform="translate(${W / 2} ${H * 0.45}) scale(${f1(p)})">` + txt(0, 30, 'VS', 160, { fill: '#ffd84a', sw: 24 }) + '</g>'; };
  O.caption = (o, tl, W, H) => { // a manual caption line (lower third)
    const p = U.prog(tl, 0, 0.25); const q = o.dur ? 1 - U.prog(tl, o.dur - 0.2, 0.2) : 1; return txt(W / 2, o.y || H * 0.86, o.text, o.size || 58, { opacity: p * q, sw: 10 }); };


  // ===================== SAMPLE overlays (2026-12-07, awaiting the owner's yes) =====================
  // timer / headline / daystamp / later + the punch bubble (bubble style 'punch'). Specs: references/overlay-research.md
  // section 2, items 1-4. All drawn in a 1920x1080 design space and scaled to the output (k = H/1080).
  const HEAVY = 'var(--ub-heavy)', HEAVY_FAM = 'UBHeavy, UBDisplay, "Arial Black", sans-serif';
  try { if (document.fonts && document.fonts.load) { document.fonts.load('64px UBHeavy'); document.fonts.load('64px UBDisplay'); document.fonts.load('64px UBBody'); } } catch (e) { }
  const r3 = (n) => Math.round(n * 1000) / 1000;
  const backOver = (t, s = 2.4) => { t = U.clamp(t); const c3 = s + 1; return 1 + c3 * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2); }; // back-out, ~1.1 peak
  function htxt(x, y, s, size, o = {}) { // heavy text, optional outline (paint-order stroke)
    return `<text x="${f1(x)}" y="${f1(y)}" font-family="${HEAVY}" font-size="${f1(size)}" text-anchor="${o.anchor || 'middle'}" fill="${o.fill || '#fff'}"${o.sw ? ` stroke="${o.stroke || '#111'}" stroke-width="${f1(o.sw)}" stroke-linejoin="round" paint-order="stroke"` : ''}${o.ls ? ` letter-spacing="${o.ls}"` : ''}${o.opacity != null ? ` opacity="${r3(o.opacity)}"` : ''}${o.filter ? ` filter="${o.filter}"` : ''}>${esc(s)}</text>`;
  }
  const mmss = (v) => { v = Math.max(0, Math.round(v)); return Math.floor(v / 60) + ':' + String(v % 60).padStart(2, '0'); };

  // ---------- 1. timer pill: {"type":"timer","from":40,"to":37} (counts down; from<to counts up) ----------
  // x/y = pill top-left (default 48,40). warnAt: seconds left when it turns red (default 5). color: border/glow.
  // Without dur it stays |from-to| + 0.9 s, then pops out. icon: clock | none.
  O.timer = (o, tl, W, H) => {
    const k = H / 1080;
    const from = o.from != null ? +o.from : 40, to = o.to != null ? +o.to : 0, down = to <= from;
    const run = Math.abs(from - to), rate = o.rate || 1;
    const dur = o.dur || (run / rate + 0.9);
    if (tl > dur) return '';
    const el = tl * rate, step = Math.min(run, Math.floor(el + 1e-6));
    const v = down ? from - step : from + step;
    const left = down ? v : to - v;                              // seconds left on the clock (count-up: to the target)
    const tickAge = step >= 1 ? el - step : 9;                    // time since the last tick
    const warn = left <= (o.warnAt != null ? o.warnAt : 5);
    const done = step >= run && run > 0 && left <= 0;
    const text = mmss(v), prev = step >= 1 ? mmss(down ? v + 1 : v - 1) : text;
    // layout (design space)
    const x = o.x != null ? o.x : 48, y = o.y != null ? o.y : 40, h = 84;
    const fs = 56, digitW = fs * 0.64, colonW = fs * 0.3;
    const slots = text.split('').map(c => c === ':' ? colonW : digitW);
    const tw = slots.reduce((a, b) => a + b, 0);
    const w = 96 + tw + 36;
    const pink = o.color || '#FF4F9A', red = '#FF3B3B';
    const edge = warn ? red : pink;
    // motion: pop in (left-centre origin), red pulse, quick out
    const pin = U.prog(tl, 0, 0.3), sIn = pin < 1 ? Math.max(0, backOver(pin, 2.2)) : 1;
    const pout = U.prog(tl, dur - 0.2, 0.2), sOut = 1 - 0.1 * U.e('out', pout);
    const pulse = warn && !done ? 1 + 0.05 * Math.sin(2 * Math.PI * tl * 2) : 1;
    const shake = warn && !done && tickAge < 0.1 ? 2 * Math.sin(tickAge * 120) : 0;
    const op = U.clamp(tl / 0.1) * (1 - pout);
    const sc = sIn * sOut * pulse;
    const ox = x, oy = y + h / 2;
    let g = `<g transform="scale(${r3(k)})"><g opacity="${r3(op)}" transform="translate(${f1(ox + shake)} ${f1(oy)}) scale(${r3(sc)}) translate(${f1(-ox)} ${f1(-oy)})">`;
    g += `<defs><filter id="ubTmGlow" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="8"/></filter></defs>`;
    g += `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${h}" rx="${h / 2}" fill="none" stroke="${edge}" stroke-width="6" opacity="${warn ? 0.75 : 0.6}" filter="url(#ubTmGlow)"/>`;
    g += `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${h}" rx="${h / 2}" fill="#14101C" fill-opacity="0.88" stroke="${warn ? red : (o.color || '#FF6FAE')}" stroke-width="3"/>`;
    // clock icon: the long hand turns once a minute of shown time, the short one slowly
    if (o.icon !== 'none') {
      const cx = x + 46, cy = y + h / 2 + 2, ic = warn ? '#FFD9D9' : '#fff';
      const secA = ((down ? from - el : from + el) % 60) / 60 * 360, hrA = secA / 12 + 40;
      const hand = (a, L) => { const r = (a - 90) * Math.PI / 180; return `<path d="M${f1(cx)} ${f1(cy)} L${f1(cx + Math.cos(r) * L)} ${f1(cy + Math.sin(r) * L)}" stroke="${ic}" stroke-width="4" stroke-linecap="round"/>`; };
      g += `<rect x="${f1(cx - 5)}" y="${f1(cy - 31)}" width="10" height="6" rx="2" fill="${ic}"/><circle cx="${f1(cx)}" cy="${f1(cy)}" r="20" fill="none" stroke="${ic}" stroke-width="5"/>` + hand(secA, 13) + hand(hrA, 8) + `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="2.6" fill="${ic}"/>`;
    }
    // digits in fixed slots; the ones that changed on this tick bump 1.12 -> 1 over 0.12 s
    let cx0 = x + 84;
    const bump = tickAge < 0.12 ? 1 + 0.12 * (1 - U.e('out', tickAge / 0.12)) : 1;
    const flash = done && tl - (run / rate) < 0.48 && tl - (run / rate) > 0.4;
    const dc = flash ? '#fff' : (warn ? '#FF5A5A' : '#fff');
    text.split('').forEach((c, i) => {
      const sw = slots[i], cxm = cx0 + sw / 2, by = y + 62;
      const changed = c !== prev[i];
      const s = changed ? bump : 1;
      g += `<g transform="translate(${f1(cxm)} ${f1(by - fs * 0.36)}) scale(${r3(s)}) translate(${f1(-cxm)} ${f1(-(by - fs * 0.36))})">` + htxt(cxm, by, c, fs, { fill: dc }) + '</g>';
      cx0 += sw;
    });
    return g + '</g></g>';
  };

  // ---------- 3. headline (IFOLOGY "94 CALLS"): {"type":"headline","text":"94 CALLS","accent":"94"} ----------
  // Max 3 words, top centre. accent: a word (or its index) drawn yellow. quote:true wraps it in quote marks.
  // tilt:true gives the slight perspective tilt + extrude. y: baseline (default 150). dur default 2.6.
  O.headline = (o, tl, W, H, ctx) => {
    const k = H / 1080, dur = o.dur || 2.6;
    if (tl > dur) return '';
    let words = String(o.text || '').toUpperCase().split(/\s+/).filter(Boolean);
    if (o.quote) { words[0] = '“' + words[0]; words[words.length - 1] += '”'; }
    const bare = (s) => s.replace(/[^A-Z0-9$£€%:.\-]/gi, '');
    const acc = o.accent == null ? null : (typeof o.accent === 'number' ? o.accent : String(o.accent).toUpperCase());
    const isAcc = (wd, i) => acc != null && (typeof acc === 'number' ? i === acc : bare(wd) === bare(acc) || bare(wd).replace(/:$/, '') === bare(acc));
    const chars = words.join(' ').length;
    let size = o.size || (chars > 12 ? 84 : 110);
    let cx = o.x != null ? o.x : 960;
    let y = o.y != null ? o.y : 150;
    // keep clear of heads under it (hair included): first lift/shrink the line (down to 96 px, never into the 48 px
    // safe margin); if a head still reaches it, slide the line sideways off that head (towards the roomier side)
    if (o.y == null && o.x == null && ctx && ctx.anchorsScreen) {
      const heads = Object.values(ctx.anchorsScreen).map(a => { const r = (a.head[1] - a.headTop[1]) / k; return { x: a.head[0] / k, top: a.headTop[1] / k - 0.45 * r, r }; });
      const half = () => measure(words.join(' '), size, HEAVY_FAM) / 2;
      const clash = () => heads.filter(h => Math.abs(h.x - cx) < half() + h.r + 20 && h.top - 30 < y + size * 0.085);
      let c = clash();
      if (c.length) {
        const top = Math.min(...c.map(h => h.top));
        size = Math.max(96, Math.min(size, (top - 30 - 48) / 0.81));
        y = Math.max(48 + size * 0.72, Math.min(y, top - 30 - size * 0.085));
        c = clash();
        if (c.length) {
          const lo = Math.min(...c.map(h => h.x - h.r)), hi = Math.max(...c.map(h => h.x + h.r)), hw = half();
          const left = lo - 30 - hw, right = hi + 30 + hw;
          const okL = left - hw >= 60, okR = right + hw <= 1860;
          if (okL && (!okR || cx - left <= right - cx)) cx = left; else if (okR) cx = right;
        }
      }
    }
    const space = size * 0.26;
    const ws = words.map(wd => measure(wd, size, HEAVY_FAM));
    const total = ws.reduce((a, b) => a + b, 0) + space * (words.length - 1);
    const sw = size * 0.17;
    const q = 1 - U.prog(tl, dur - 0.15, 0.15);
    let x = cx - total / 2;
    let g = `<g transform="scale(${r3(k)})"><g opacity="${r3(q)}"${o.tilt ? ` transform="translate(${cx} ${y}) rotate(-3) skewX(-6) translate(${-cx} ${-y})"` : ''}>`;
    words.forEach((wd, i) => {
      const t0 = i * (o.stagger || 0.07), p = U.prog(tl, t0, 0.16);
      if (tl < t0) { x += ws[i] + space; return; }
      const s = 1.35 - 0.35 * U.e('out', p), a = U.clamp((tl - t0) / 0.05);
      const wx = x + ws[i] / 2, wy = y - size * 0.35;
      const col = isAcc(wd, i) ? (o.color || '#FFD43B') : '#FFFFFF';
      let w1 = '';
      if (o.tilt) for (let j = 6; j >= 1; j--) w1 += htxt(wx + j, y + j * 1.5, wd, size, { fill: '#2A2A2A', sw, stroke: '#2A2A2A' });
      w1 += htxt(wx, y + 8, wd, size, { fill: '#000', sw, stroke: '#000', opacity: 0.45 });   // hard drop shadow, no blur
      w1 += htxt(wx, y, wd, size, { fill: col, sw, stroke: '#111' });
      g += `<g opacity="${r3(a)}" transform="translate(${f1(wx)} ${f1(wy)}) scale(${r3(s)}) translate(${f1(-wx)} ${f1(-wy)})">${w1}</g>`;
      x += ws[i] + space;
    });
    return g + '</g></g>';
  };

  // ---------- 4. day stamp (Miko "DAY 22"): {"type":"daystamp","day":3,"of":30} ----------
  // Bottom-left. label (default "DAY"), from: an earlier day to roll up from, of: days on the track (default 30).
  // dur default 2.8. variant:"later" -> the centred time-skip card (same as type "later").
  O.daystamp = (o, tl, W, H) => {
    if (o.variant === 'later') return O.later(o, tl, W, H);
    const k = H / 1080, dur = o.dur || 2.8;
    if (tl > dur) return '';
    const day = o.day != null ? +o.day : 1, of = o.of || 30, d0 = o.from != null ? +o.from : day;
    const roll = U.e('inOut', U.prog(tl, 0.35, 0.5)), mv = U.e('inOut', U.prog(tl, 0.35, 0.6));
    const shown = Math.round(U.lerp(d0, day, roll));
    const frac = U.clamp(U.lerp(d0, day, mv) / of);
    const pin = U.e('out', U.prog(tl, 0, 0.35)), q = 1 - U.prog(tl, dur - 0.4, 0.4);
    const x = o.x != null ? o.x : 60, y = o.y != null ? o.y : 880;    // panel top-left
    const pw = o.w || 430, ph = 116, tx = x + 26, trackY = y + 92, trackL = pw - 70;
    let g = `<g transform="scale(${r3(k)})"><g opacity="${r3(pin * q)}" transform="translate(0 ${f1((1 - pin) * 14)})">`;
    g += `<defs><filter id="ubDsGlow" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="4"/></filter><filter id="ubDsSh" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="4"/></filter></defs>`;
    g += `<rect x="${x}" y="${y}" width="${pw}" height="${ph}" rx="14" fill="#0E0B14" fill-opacity="0.55"/>`;
    g += `<text x="${tx}" y="${y + 40}" font-family="${BODY}" font-size="27" letter-spacing="5" fill="#fff" fill-opacity="0.78">${esc(o.label || 'DAY')}</text>`;
    const nx = tx + measure(o.label || 'DAY', 27, 'UBBody, sans-serif') + 5 * (o.text ? (o.label || 'DAY').length : 3) + 14, said = o.text || String(shown);   // text: words instead of the number ("8 A.M.")
    g += htxt(nx, y + 68, said, 70, { anchor: 'start', fill: '#000', opacity: 0.4, filter: 'url(#ubDsSh)' });
    g += htxt(nx, y + 66, said, 70, { anchor: 'start', fill: '#FFF6E0' });
    // dotted track: passed dots bright, future dots dim, a pink ring at the end, a glowing pink marker at "now"
    const n = Math.floor(trackL / 13), mx = tx + trackL * frac;
    for (let i = 0; i <= n; i++) { const dx = tx + i * 13; g += `<circle cx="${f1(dx)}" cy="${trackY}" r="2.9" fill="#fff" fill-opacity="${dx <= mx ? 0.95 : 0.4}"/>`; }
    g += `<circle cx="${f1(tx + trackL + 8)}" cy="${trackY}" r="8" fill="none" stroke="#FF5A8A" stroke-width="2.6"/><circle cx="${f1(tx + trackL + 8)}" cy="${trackY}" r="2.4" fill="#FF5A8A"/>`;
    const glow = 0.5 + 0.15 * Math.sin(tl * 6);
    g += `<circle cx="${f1(mx)}" cy="${trackY}" r="14" fill="#FF5A8A" opacity="${r3(glow)}" filter="url(#ubDsGlow)"/><circle cx="${f1(mx)}" cy="${trackY}" r="6.5" fill="#FF5A8A"/><circle cx="${f1(mx)}" cy="${trackY}" r="2.2" fill="#fff"/>`;
    return g + '</g></g>';
  };
  // time-skip card: {"type":"later","text":"3 HOURS LATER","sub":"..."}; dims the frame, in 0.3 / out 0.3, dur default 2.0
  O.later = (o, tl, W, H) => {
    const k = H / 1080, dur = o.dur || 2.0;
    if (tl > dur) return '';
    const pin = U.prog(tl, 0, 0.3), q = 1 - U.e('in', U.prog(tl, dur - 0.3, 0.3));
    const a = U.e('out', pin) * q;
    const s = 1.08 - 0.08 * U.e('out', pin);
    const size = o.size || 124, y = (o.y != null ? o.y : 540) + size * 0.3 - (o.sub ? 20 : 0);   // o.y: off a face (stagecheck textface)
    let g = `<rect x="0" y="0" width="${W}" height="${H}" fill="#000" opacity="${r3((o.dim != null ? o.dim : 0.42) * a)}"/>`;
    g += `<g transform="scale(${r3(k)})"><g opacity="${r3(a)}" transform="translate(960 540) scale(${r3(s)}) translate(-960 -540)">`;
    const txt0 = String(o.text || '3 HOURS LATER').toUpperCase();
    g += htxt(960, y + 7, txt0, size, { fill: '#000', sw: size * 0.15, stroke: '#000', opacity: 0.4, ls: 2 });
    g += htxt(960, y, txt0, size, { fill: '#fff', sw: size * 0.15, stroke: '#111', ls: 2 });
    if (o.sub) g += `<text x="960" y="${f1(y + 62)}" font-family="${BODY}" font-size="32" letter-spacing="6" text-anchor="middle" fill="#FFD43B" stroke="#111" stroke-width="6" stroke-linejoin="round" paint-order="stroke">${esc(String(o.sub).toUpperCase())}</text>`;
    return g + '</g></g>';
  };

  // ---------- 2. punch speech bubble (world space): bubble {"style":"punch"} ----------
  // Bold heavy text ~64 px (52 for 3-4 words), whole text at once (no typewriter), tail to the speaker's mouth,
  // 0.22 s pop with overshoot from the tail tip, quick out (0.15 s). side: 1 / -1 to force the side.
  function punchBubble(o, tl, A) {
    const dur = o.dur || 0;
    const words = String(o.text).split(/\s+/).filter(Boolean);
    const S = A.scale || 1, hc = A.head, R = Math.max(30, (hc[1] - A.headTop[1]) - 14 * S);
    // world-space size follows the head (the camera zoom then makes it ~64 px on a speaker two-shot); size overrides
    const size = o.size || R * (words.length >= 3 ? 0.62 : 0.74), u = size / 64;
    const lines = String(o.text).length > 14 ? wrap(o.text, 14) : [String(o.text)];
    const lw = lines.map(l => measure(l, size, HEAVY_FAM));
    const w = Math.max(...lw) + 72 * u, lh = size * 1.08, h = lines.length * lh + 40 * u;
    const side = o.side || (A.facing > 0 ? 1 : -1);
    // body: ABOVE the speaker's head (so it never sits on the listener in a two-shot), shifted a little to the
    // front; its bottom 26+ px clear of the head top; the tail runs down the front of the face to the mouth
    const bottom = A.headTop[1] - 26 * u;
    const by = bottom - h / 2;
    const bx = hc[0] + side * (R * 0.55 + w * 0.12);
    const baseX = hc[0] + side * (R * 0.95);
    // tail tip: on the line from the tail base to the speaker's mouth, stopped just outside the head outline
    const m = A.mouth || [hc[0] + side * R * 0.3, hc[1] + R * 0.45];
    const ux = m[0] - baseX, uy = m[1] - bottom, ul = Math.hypot(ux, uy) || 1, ex = ux / ul, ey = uy / ul;
    const fx = baseX - hc[0], fy = bottom - hc[1], rr = R + 14 * u;
    const bq = fx * ex + fy * ey, cq = fx * fx + fy * fy - rr * rr, disc = bq * bq - cq;
    const along = disc > 0 ? Math.max(30 * u, -bq - Math.sqrt(disc)) : Math.min(ul * 0.7, 70 * u);
    const tip = [baseX + ex * along, bottom + ey * along];
    const INK_W = 6 * u;
    // pop from the tail tip: 0 -> 1.1 in 0.15 s, settles to 1 by 0.35 s, rotate -4 -> 0; out: 1 -> 0.92 + fade over 0.15 s
    const p = U.prog(tl, 0, 0.22), sIn = tl < 0.2 ? 0.2 + 0.9 * U.e('out', tl / 0.2) : 1.1 - 0.1 * U.e('inOut', (tl - 0.2) / 0.2), rot = -4 * side * (1 - U.e('inOut', U.prog(tl, 0, 0.3)));   // 0.2 -> 1.1 by 0.2 s, soft settle to 1 by 0.4 s (no end jolt)
    const po = dur ? U.prog(tl, dur - 0.15, 0.15) : 0, sOut = 1 - 0.08 * po, op = U.clamp(tl / 0.22) * (1 - po);   // a linear 0.22 s fade under the pop: no one-frame jump (qa motion scan)
    const sc = sIn * sOut;
    const INK2 = '#1D1612', fill = '#FFFFFF';
    const b0 = bottom - 3 * u, bl = baseX - 22 * u, br = baseX + 22 * u;
    const cxm = (baseX + tip[0]) / 2 + side * 10 * u, cym = (b0 + tip[1]) / 2;   // a slight outward bow
    const tail = (ins) => `M${f1(bl + ins)} ${f1(b0 - ins)} Q${f1(cxm - 8 * u)} ${f1(cym)} ${f1(tip[0])} ${f1(tip[1])} Q${f1(cxm + 8 * u)} ${f1(cym)} ${f1(br - ins)} ${f1(b0 - ins)} Z`;
    const rx = Math.min(36 * u, h / 2);
    const body = (dy0, col, extra) => `<path d="${tail(0)}" transform="translate(0 ${dy0})" fill="${col}"${extra}/><rect x="${f1(bx - w / 2)}" y="${f1(by - h / 2 + dy0)}" width="${f1(w)}" height="${f1(h)}" rx="${f1(rx)}" fill="${col}"${extra}/>`;
    let g = `<g opacity="${r3(op)}" transform="translate(${f1(tip[0])} ${f1(tip[1])}) rotate(${r3(rot)}) scale(${r3(sc)}) translate(${f1(-tip[0])} ${f1(-tip[1])})">`;
    g += `<g opacity="0.22">${body(6 * u, '#000', '')}</g>`;                                     // hard shadow
    g += body(0, fill, ` stroke="${INK2}" stroke-width="${f1(INK_W)}" stroke-linejoin="round"`);
    g += `<rect x="${f1(baseX - 13 * u)}" y="${f1(bottom - 6 * u)}" width="${f1(26 * u)}" height="${f1(11 * u)}" fill="${fill}"/>`;                 // hide the joint line
    lines.forEach((l, i) => { g += htxt(bx, by - h / 2 + 20 * u + size * 0.86 + i * lh, l, size, { fill: '#111' }); });
    return g + '</g>';
  }

  // o.until (end, local to the shot) wins over o.dur: a counter's dur is its count-up time, not its lifetime
  // (preview2: the corner HUD, dur 0.6, until 99, showed for 0.6 s after each cut and then vanished)
  // mark: a hand-drawn pointer that draws itself on (HyperFrames registry hw-underline / hw-callout-circle / hw-arrow /
  // marker-highlight + hw-boil, Apache-2.0; maths only, no GSAP). o.kind: underline | circle | arrow | highlight;
  // o.box = [x0, y0, x1, y1] in 1920x1080 frame pixels (what it points at); arrow comes from o.from = [x, y] (default
  // up-left of the box). o.color (default red), o.draw (s to draw, 0.45). The line boils at 12 fps like a felt pen.
  O.mark = (o, tl, W, H) => {
    const k = W / 1920, b = (o.box || [860, 440, 1060, 640]).map(v => v * k), [x0, y0, x1, y1] = b, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    const col = o.color || '#e0262f', lw = (o.width || 9) * k, kind = o.kind || 'underline';
    const p = U.springAt(U.clamp(tl / (o.draw || 0.45)), 0.9);               // pen stroke eases out and settles
    const q = o.dur ? 1 - U.prog(tl, o.dur - 0.25, 0.25) : 1;
    const bf = Math.floor(tl * 12), r = U.rng((o.seed || 7) * 1000 + bf), j = () => (r() - 0.5) * 3.2 * k;   // boil
    let d;
    if (kind === 'circle') {
      const rx = (x1 - x0) / 2 + 18 * k, ry = (y1 - y0) / 2 + 14 * k, pts = [];
      for (let i = 0; i <= 40; i++) { const a = -2.2 + (i / 40) * Math.PI * 2.15; pts.push([cx + Math.cos(a) * rx * (1 + 0.04 * Math.sin(i)) + j(), cy + Math.sin(a) * ry + j()]); }
      d = 'M' + pts.map(q2 => q2.map(v => f1(v)).join(' ')).join(' L');
    } else if (kind === 'arrow') {
      const [fx, fy] = (o.from || [(x0 - 220) / k, (y0 - 160) / k]).map(v => v * k), tx = x0 + (x1 - x0) * 0.15, ty = y0 + (y1 - y0) * 0.15;
      const mx = (fx + tx) / 2 + (ty - fy) * 0.18, my = (fy + ty) / 2 - (tx - fx) * 0.18, ang = Math.atan2(ty - my, tx - mx), h = 34 * k;
      d = `M${f1(fx + j())} ${f1(fy + j())} Q${f1(mx)} ${f1(my)} ${f1(tx + j())} ${f1(ty + j())} M${f1(tx - Math.cos(ang - 0.5) * h)} ${f1(ty - Math.sin(ang - 0.5) * h)} L${f1(tx)} ${f1(ty)} L${f1(tx - Math.cos(ang + 0.5) * h)} ${f1(ty - Math.sin(ang + 0.5) * h)}`;
    } else if (kind === 'highlight') {
      const w = (x1 - x0) * p;
      return `<rect x="${f1(x0 - 6 * k + j())}" y="${f1(y0 + j())}" width="${f1(Math.max(0, w + 12 * k))}" height="${f1(y1 - y0)}" rx="${f1(6 * k)}" fill="${o.color || '#ffd84a'}" opacity="${f1(0.45 * q)}" style="mix-blend-mode:multiply"/>`;
    } else {
      const yy = y1 + 10 * k;
      d = `M${f1(x0 - 8 * k + j())} ${f1(yy + j())} Q${f1(cx)} ${f1(yy + 8 * k + j())} ${f1(x1 + 10 * k + j())} ${f1(yy - 4 * k + j())}`;
    }
    return `<path d="${d}" pathLength="1" fill="none" stroke="${col}" stroke-width="${f1(lw)}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1 1" stroke-dashoffset="${(1 - p).toFixed(3)}" opacity="${f1(q)}"/>`;
  };
  function overlay(o, tl, W, H, ctx) { const fn = O[o.type]; if (!fn) return ''; if (tl < 0) return ''; if (o.until != null ? tl > o.until : (o.dur && tl > o.dur)) return ''; return fn(o, tl, W, H, ctx); }

  // ---------- picture bubble (gate 3, owner 2026-12-08: "the shoebox could have been a memory bubble") ----------
  // {kind: 'memory'|'thought', on: actor, t, dur, props: [{type, x, y, scale, ...prop options}], w, h, caption}
  // A cloud over the head with a picture drawn from the prop library. Memory = warm sepia wash + soft edge, so it
  // reads as the past; thought = plain white. Props are placed in bubble space (0,0 = centre, size ~ w x h).
  function pictureBubble(o, tl, anchor, ctx) {
    const p = U.e('back', U.prog(tl, 0, 0.3)); const q = o.dur ? 1 - U.prog(tl, o.dur - 0.25, 0.25) : 1;
    let w = o.w || 380, h = o.h || 240, k = 1; const side = o.side || (anchor.facing > 0 ? 1 : -1);
    const hx = anchor.headTop[0], hy = anchor.headTop[1];
    // a close shot has no room for a full cloud: it shrinks to the biggest space beside or above the head, so it never
    // covers the face (draft 1 fix 2026-12-13: c01 close-up, the cloud sat on Mike's head)
    if (ctx && ctx.view) { const V0 = ctx.view, up = hy - 70 - V0.y0 - 16, sd = (o.side ? (o.side > 0 ? V0.x1 - hx : hx - V0.x0) : Math.max(hx - V0.x0, V0.x1 - hx)) - 90;   // told which side: the room on THAT side counts, or it lies over the head (2026-12-17)
      const kk = Math.min(1, Math.max(up / (h * 1.3), sd / (w * 1.3))); if (kk < 1) { k = Math.max(0.4, kk); w *= k; h *= k; } }
    let bx = hx + side * (o.dx != null ? o.dx : w * 0.42), by = hy - h / 2 - (o.dy != null ? o.dy : 70);
    // keep the whole cloud in the picture (draft 1 2026-12-13: in a medium shot it ran off the top): no room above the head
    // -> beside the head; no room on that side -> the other side
    let tight = false; /* the edge of the picture pushed the cloud back towards the head */ const V = ctx && ctx.view;
    if (V) { const m = 16;
      if (by - h * 0.62 < V.y0 + m) { by = V.y0 + m + h * 0.62;
        if (by + h * 0.62 > hy - 20) { let sd = o.side || side; if (!o.side && (hx + sd * (w * 1.15) > V.x1 - m || hx + sd * (w * 1.15) < V.x0 + m)) sd = -sd; /* o.side -1 | 1: stays on that side for the whole shot (it jumped across when the head turned, 2026-12-17) */ bx = hx + sd * (w * 0.62 + 60 + (o.push || 0)); } }   // push: further out, clear of a big head in a close shot (2026-12-16)
      const bx0 = bx; bx = Math.min(V.x1 - m - w * 0.6, Math.max(V.x0 + m + w * 0.6, bx)); tight = Math.abs(bx - bx0) > 30; }
    const mem = o.kind === 'memory', fill = mem ? '#f6ead0' : '#ffffff';
    let cloud = ''; const n = 14;
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; cloud += `<circle cx="${f1(bx + Math.cos(a) * w * 0.45)}" cy="${f1(by + Math.sin(a) * h * 0.42)}" r="${f1(Math.min(w, h) * 0.2)}" fill="${fill}" stroke="${INK}" stroke-width="5"/>`; }
    cloud += `<ellipse cx="${f1(bx)}" cy="${f1(by)}" rx="${f1(w * 0.47)}" ry="${f1(h * 0.44)}" fill="${fill}"/>`;
    const out = o.push ? Math.sign(bx - hx) || 1 : 0;   // a cloud pushed clear of the face: its dots stand just beside the cloud, not on the cheek (2026-12-21)
    const tail = [[0.25, 12], [0.5, 18]].map(([k, r]) => `<circle cx="${f1(out && tight ? bx - out * (w * 0.4 + (k < 0.4 ? 44 : 0)) : out ? bx - out * (w * 0.65 + (k < 0.4 ? 62 : 26)) : hx + (bx - hx) * k * 0.6)}" cy="${f1(out && tight ? by + h * 0.62 + (k < 0.4 ? 48 : 14) /* no room beside the cloud: they go under its near corner, not over his eye (2026-12-21) */ : out ? by + h * (k < 0.4 ? 0.16 : 0.1) : hy - 10 + (by + h * 0.4 - hy) * k)}" r="${r}" fill="${fill}" stroke="${INK}" stroke-width="4"/>`).join('');
    // type 'person' draws a cast member (c03 2026-12-09: Mum in a memory bubble): {type: 'person', who, pose, face, facing, look, scale}
    const person = (pr) => { if (!window.Character || !ctx) return ''; const a = Object.assign({ pose: 'idle', face: 'happy', facing: 'right', act: false, still: true }, pr, { x: 0, y: 0, _x: 0, _y: 0, scale: 1, type: undefined });
      try { return Character.drawActor(a, tl, Object.assign({ tg: tl }, ctx)).svg; } catch (e) { return ''; } };
    const pics = (o.props || []).map(pr => `<g transform="translate(${f1(bx + (pr.x || 0) * k)} ${f1(by + (pr.y || 0) * k)}) rotate(${pr.rot || 0}) scale(${f1((pr.scale || 1) * k)})">${pr.type === 'person' ? person(pr) : Props.draw(pr.type, pr)}</g>`).join('');
    // "pic": a finished 3D picture (bubbles/<name>.webp) fills the whole cloud, its edge soft into the cloud's own colour (2026-12-17); "picAt": [x, y] = the point of the picture (0..1) in the middle, "picZoom"
    const im = o.pic && window.Sets && Sets.IMAGES[o.pic]; let pic = ''; if (im) { const id = 'bpic' + String(o.pic).replace(/\W/g, ''), s = Math.max(w * 0.94 / im.w, h * 0.88 / im.h) * (o.picZoom || 1), [ax, ay] = o.picAt || [0.5, 0.5], tx = Math.min(bx - w * 0.47, Math.max(bx + w * 0.47 - im.w * s, bx - im.w * s * ax)), ty = Math.min(by - h * 0.44, Math.max(by + h * 0.44 - im.h * s, by - im.h * s * ay));
      pic = `<defs><radialGradient id="${id}g"><stop offset="0.86" stop-color="#fff"/><stop offset="1" stop-color="#000"/></radialGradient><mask id="${id}m" maskUnits="userSpaceOnUse" x="${f1(bx - w)}" y="${f1(by - h)}" width="${f1(w * 2)}" height="${f1(h * 2)}"><ellipse cx="${f1(bx)}" cy="${f1(by)}" rx="${f1(w * 0.47)}" ry="${f1(h * 0.44)}" fill="url(#${id}g)"/></mask></defs><g mask="url(#${id}m)"><use href="#${im.id}" transform="translate(${f1(tx)} ${f1(ty)}) scale(${Math.round(s * 10000) / 10000})"/></g>`; }
    const wash = mem ? `<ellipse cx="${f1(bx)}" cy="${f1(by)}" rx="${f1(w * 0.47)}" ry="${f1(h * 0.44)}" fill="#c9a46a" opacity="0.16"/>` : '';
    // a long caption wraps (2026-12-08, c09: a remembered line overflowed the cloud); with no pictures it sits in the middle
    const capL = o.caption ? wrap(o.caption, o.capWrap || 22) : [], capY0 = (o.props && o.props.length) ? by + h * 0.36 : by - (capL.length - 1) * 17;
    const cap = capL.map((l, i) => txt(bx, capY0 + i * 34, l, o.capSize || 28, { font: DISP, fill: INK, sw: 0 })).join('');
    return `<g opacity="${f1(q)}" transform="translate(${f1(bx)} ${f1(by)}) scale(${f1(p)}) translate(${f1(-bx)} ${f1(-by)})">${tail}${cloud}${pic}${pics}${wash}${cap}</g>`;
  }

  // ---------- speech / thought bubbles (world space) ----------
  function bubble(o, tl, anchor, ctx) {
    if (!anchor || tl < 0 || (o.dur && tl > o.dur)) return '';
    if (o.style === 'punch' || o.kind === 'punch') return punchBubble(o, tl, anchor);
    if (o.kind === 'memory' || (o.kind === 'thought' && (o.props || o.pic))) return pictureBubble(o, tl, anchor, ctx);
    const p = U.e('back', U.prog(tl, 0, 0.25)); const q = o.dur ? 1 - U.prog(tl, o.dur - 0.2, 0.2) : 1;
    const lines = wrap(o.text, o.wrap || 18); const size = o.size || 40;
    const w = Math.max(...lines.map(l => l.length)) * size * 0.56 + 60, h = lines.length * size * 1.15 + 40;
    const side = o.side || (anchor.facing > 0 ? 1 : -1);
    const hx = anchor.headTop[0], hy = anchor.headTop[1];
    const bx = hx + side * (60 + w / 2) * 0.7, by = hy - h / 2 - 30;
    const kind = o.kind || 'speech';
    let shape;
    if (kind === 'thought') shape = `<ellipse cx="${f1(bx)}" cy="${f1(by)}" rx="${f1(w / 2 + 16)}" ry="${f1(h / 2 + 14)}" fill="#fff" stroke="${INK}" stroke-width="5"/><circle cx="${f1(hx + side * 40)}" cy="${f1(hy - 10)}" r="12" fill="#fff" stroke="${INK}" stroke-width="4"/><circle cx="${f1(hx + side * 70)}" cy="${f1(hy - 40)}" r="18" fill="#fff" stroke="${INK}" stroke-width="4"/>`;
    else if (kind === 'shout') { let d = ''; const n = 18; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, r = i % 2 ? 1 : 1.22; d += (i ? 'L' : 'M') + f1(bx + Math.cos(a) * (w / 2 + 10) * r) + ' ' + f1(by + Math.sin(a) * (h / 2 + 10) * r); } shape = `<path d="${d}Z" fill="#fff6b0" stroke="${INK}" stroke-width="5"/>`; }
    else shape = `<path d="M${f1(hx + side * 20)} ${f1(hy - 10)} L${f1(bx - side * 10)} ${f1(by + h / 2 - 4)} L${f1(bx + side * 40)} ${f1(by + h / 2 - 4)} Z" fill="#fff" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><rect x="${f1(bx - w / 2)}" y="${f1(by - h / 2)}" width="${f1(w)}" height="${f1(h)}" rx="${f1(Math.min(40, h / 2))}" fill="#fff" stroke="${INK}" stroke-width="5"/><path d="M${f1(hx + side * 26)} ${f1(hy - 16)} L${f1(bx - side * 4)} ${f1(by + h / 2 - 6)} L${f1(bx + side * 34)} ${f1(by + h / 2 - 6)} Z" fill="#fff"/>`;
    const n = o.typewriter === false ? 9999 : Math.floor(tl / 0.03);
    let used = 0;
    const tlines = lines.map(l => { const s = l.slice(0, Math.max(0, n - used)); used += l.length; return s; });
    let g = `<g opacity="${f1(q)}" transform="translate(${f1(bx)} ${f1(by)}) scale(${f1(p)}) translate(${f1(-bx)} ${f1(-by)})">${shape}`;
    tlines.forEach((l, i) => { g += txt(bx, by - h / 2 + 20 + size * 0.95 + i * size * 1.15, l, size, { font: o.font === 'display' ? DISP : BODY, fill: INK, sw: 0 }); });
    return g + '</g>';
  }

  window.Overlays = { captions, overlay, bubble, punchBubble, groupWords, groupLines, O, wrap };
})();
