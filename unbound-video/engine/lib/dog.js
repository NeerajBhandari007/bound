// Dog rig (what-if-bunker 2026-12-09: Biscuit, young + ten years older). cast.rig = 'dog'. Side view, same ink line and
// dot-eye language as the v2 people. Actions come from actor.pose:
//   idle | sit | walk | run | bark | wag | limp | scratch (paws at something up and in front) | lie
// Look (cast): coat, coat2 (patch / ear colour), muzzle, ear: 'flop' | 'fold' | 'up', patch: true (patch over the eye),
//   collar, tag, old: true (grey muzzle + brows, duller coat, lower tail, sagging back)
(function () {
  const CH = window.Character; if (!CH || !CH.RIGS) return;
  const D = Math.PI / 180, f1 = (n) => Math.round(n * 10) / 10, sh = (c, a) => U.shade(c, a);
  const LINE = '#272238';
  const DOG_POSES = ['idle', 'sit', 'walk', 'run', 'bark', 'wag', 'limp', 'scratch', 'lie'];   // read by unbound.py engine_vocab
  CH.RIG_POSES = Object.assign(CH.RIG_POSES || {}, { dog: DOG_POSES });
  const mix = (a, b, k) => { const A = U.hex2rgb(a), B = U.hex2rgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };

  function rigDog(actor, t, ctx, s) {
    const { c, f, tt } = s, S = s.S * (c.size || 1.5);   // size: a medium dog's head comes to a person's hip at the same actor scale
    const name = s.poseName || actor.pose || 'idle';
    const ink = c.line || LINE, lw = c.lineW || 3.4, old = !!c.old;
    let coat = c.coat || '#c98d4e';
    if (old) coat = mix(coat, '#a8a29a', 0.35);
    const coat2 = old ? mix(c.coat2 || sh(coat, -0.25), '#9a948c', 0.3) : (c.coat2 || sh(coat, -0.25));
    const muz = old ? '#e4e0d8' : (c.muzzle || sh(coat, 0.28));
    const live = s.live === false ? 0 : 1;
    const T = tt * live;
    // ---- gait / pose parameters ----
    const legH = 46, bodyL = 112, bodyH = 60;   // chunky cartoon proportions: big head, short thick legs
    let sp = 0, amp = 0, bob = 0, tailA = -40, tailWag = 0, tailHz = 0, mouth = 0, tongue = false, headDy = 0, headRot = 0, bodyRot = 0, sit = false, lie = false, lifted = -1, scratch = 0, bodyWig = 0, barking = -1;
    switch (name) {
      case 'run': sp = 3.2; amp = 40; bob = 7; tailA = -12; tongue = true; mouth = 0.45; headDy = 10; bodyRot = 3; break;
      case 'walk': sp = 1.7; amp = 22; bob = 2.5; tailA = -38; tailWag = 10; tailHz = 4; break;
      case 'limp': sp = 1.1; amp = 16; bob = 0; tailA = -10; tailWag = 18; tailHz = 6; lifted = 1; headDy = 6; mouth = 0.3; tongue = true; break;
      case 'bark': { // 2026-12-09 board review c01 ("frozen, content dog"): a woof-woof rhythm (1.3 s, not a 0.7 s beat that the
        // board strips sample at one phase), the jaw snaps wide, an alarmed brow + sound strokes while it is open
        const ph = (T % 1.3) / 1.3, pulse = (a, b) => ph > a && ph < b ? Math.sin((ph - a) / (b - a) * Math.PI) : 0;
        const b = Math.max(pulse(0, 0.2), pulse(0.27, 0.47)); mouth = b * 1.15; headRot = -10 * b; tailA = -50; tailWag = 6; tailHz = 8; headDy = -4; barking = b; break; }
      case 'wag': tailA = -45; tailWag = 34; tailHz = 9; mouth = 0.4; tongue = true; bodyWig = 4; break;
      case 'sit': sit = true; tailA = 4; tailWag = 10; tailHz = 4; break;
      case 'lie': lie = true; tailA = 40; break;
      case 'scratch': scratch = 1; tailA = -30; tailWag = 8; tailHz = 5; break;
      default: tailWag = 6; tailHz = 3; break;
    }
    if (old) { tailA += 18; headDy += 6; tailWag *= 0.8; }
    const ph = T * sp * Math.PI * 2;
    const by = -legH - bodyH / 2 - (sp ? Math.abs(Math.sin(ph)) * bob : 0) + (lie ? legH - 8 : 0);
    const g = [];
    if (!actor.noShadow) g.push(`<ellipse cx="0" cy="2" rx="${f1(bodyL * 0.62)}" ry="9" fill="#140f24" opacity="0.26"/>`);
    // ---- legs ----
    const leg = (hx, hy, a, k, back, far, len1, len2, w) => { // a: swing (deg, + = forward), k: lower bend (deg)
      const col = far ? sh(coat, -0.16) : coat;
      const kn = [hx + Math.sin(a * D) * len1, hy + Math.cos(a * D) * len1];
      const b2 = (a + (back ? -k : k)) * D, ft = [kn[0] + Math.sin(b2) * len2, kn[1] + Math.cos(b2) * len2];
      const d = `M${f1(hx)} ${f1(hy)} L${f1(kn[0])} ${f1(kn[1])} L${f1(ft[0])} ${f1(ft[1])}`;
      return `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${f1(w + lw * 2)}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>` +
        `<ellipse cx="${f1(ft[0] + 5)}" cy="${f1(ft[1] + 1)}" rx="11" ry="6.5" fill="${far ? sh(c.paw || coat2, -0.12) : (c.paw || coat2)}" stroke="${ink}" stroke-width="${lw}"/>`;
    };
    const fx = bodyL / 2 - 14, bx = -bodyL / 2 + 16, hy = by + bodyH * 0.2;
    const L1 = legH * 0.55, L2 = legH * 0.5 + bodyH * 0.3;
    const legs = [], legsNear = [];
    const swing = (o) => sp ? Math.sin(ph + o) * amp : 0;
    const lift = (o) => sp ? Math.max(0, Math.cos(ph + o)) * amp * 0.9 : 0;
    if (sit) {
      legs.push(leg(fx - 6, hy, -4, 0, false, true, L1, L2, 19));
      legsNear.push(`<ellipse cx="${f1(bx + 30)}" cy="-6" rx="20" ry="8" fill="${c.paw || coat2}" stroke="${ink}" stroke-width="${lw}"/><ellipse cx="${f1(bx + 8)}" cy="-30" rx="30" ry="30" fill="${coat}" stroke="${ink}" stroke-width="${lw}"/><path d="M${f1(bx + 8)} -54 Q${f1(bx + 34)} -36 ${f1(bx + 26)} -10" fill="none" stroke="${sh(coat, -0.18)}" stroke-width="3" opacity="0.6"/>`, leg(fx + 4, hy, 2, 0, false, false, L1, L2, 21));
    } else if (lie) {
      legs.push(leg(fx, by + 10, 84, 6, false, true, 30, 34, 14));
      legsNear.push(leg(bx + 20, by + 12, 70, 150, true, false, 30, 26, 16), leg(fx + 8, by + 14, 86, 4, false, false, 30, 36, 15));
    } else {
      const gal = name === 'run';
      const oFb = 0, oFn = gal ? 0.5 : Math.PI, oBb = gal ? Math.PI : Math.PI, oBn = gal ? Math.PI + 0.5 : 0;
      legs.push(leg(bx, hy, -swing(oBb), 18 + lift(oBb), true, true, L1, L2, 20), leg(fx, hy, swing(oFb), lift(oFb) * 0.8, false, true, L1, L2, 19));
      // near front leg: the limp keeps it up and tucked; scratch paws up and down at something in front
      const nf = lifted === 1 ? leg(fx + 8, hy, 44 + Math.sin(T * 6) * 4, 70, false, false, L1, L2 * 0.8, 21)
        : scratch ? leg(fx + 8, hy - 6, 120 + Math.sin(T * 14) * 22, 30, false, false, L1, L2, 21)
        : leg(fx + 8, hy, swing(oFn), lift(oFn) * 0.8, false, false, L1, L2, 21);
      legsNear.push(leg(bx + 10, hy, -swing(oBn), 18 + lift(oBn), true, false, L1, L2, 22), nf);
    }
    // ---- tail ----
    const wa = (tailA + (tailHz ? Math.sin(T * tailHz * Math.PI * 2) * tailWag : 0)) * D;
    const tb = sit ? [bx - 16, -10] : [-bodyL / 2 + 4, by - bodyH * 0.2], tl = old ? 46 : 54;
    const te = [tb[0] - Math.cos(wa) * tl, tb[1] + Math.sin(wa) * tl], tm = [tb[0] - Math.cos(wa) * tl * 0.5 - 6, tb[1] + Math.sin(wa) * tl * 0.5 - 8];
    const tailD = `M${f1(tb[0])} ${f1(tb[1])} Q${f1(tm[0])} ${f1(tm[1])} ${f1(te[0])} ${f1(te[1])}`;
    const tail = `<path d="${tailD}" fill="none" stroke="${ink}" stroke-width="${f1(13 + lw * 2)}" stroke-linecap="round"/><path d="${tailD}" fill="none" stroke="${coat}" stroke-width="13" stroke-linecap="round"/>` +
      (c.tailTip ? `<circle cx="${f1(te[0])}" cy="${f1(te[1])}" r="6" fill="${c.tailTip}"/>` : '');
    // ---- body ----
    const sag = old ? 7 : 0, bt = by - bodyH / 2, bb = by + bodyH / 2;
    const bodyD = sit
      ? `M${f1(bx - 20)} -4 Q${f1(bx - 26)} ${f1(by - 10)} ${f1(fx - 26)} ${f1(bt - 30)} Q${f1(fx + 6)} ${f1(bt - 44)} ${f1(fx + 16)} ${f1(bt - 8)} Q${f1(fx + 20)} ${f1(by + 10)} ${f1(fx + 2)} ${f1(by + 26)} Q${f1(bx + 30)} -2 ${f1(bx - 20)} -4 Z`
      : `M${f1(bx - 12)} ${f1(by)} Q${f1(bx - 14)} ${f1(bt)} ${f1(bx + 14)} ${f1(bt + 1)} Q${f1(0)} ${f1(bt + 4 + sag)} ${f1(fx - 6)} ${f1(bt - 4)} Q${f1(fx + 24)} ${f1(bt - 2)} ${f1(fx + 22)} ${f1(by + 6)} Q${f1(fx + 18)} ${f1(bb + 4)} ${f1(fx - 10)} ${f1(bb)} Q${f1(0)} ${f1(bb - 10 + sag)} ${f1(bx + 6)} ${f1(bb)} Q${f1(bx - 12)} ${f1(bb)} ${f1(bx - 12)} ${f1(by)} Z`;
    let body = `<path d="${bodyD}" fill="${coat}" stroke="${ink}" stroke-width="${lw}" stroke-linejoin="round"/>`;
    if (c.patch) body += `<clipPath id="dgb${s.uid}"><path d="${bodyD}"/></clipPath><g clip-path="url(#dgb${s.uid})"><ellipse cx="${f1(bx + 22)}" cy="${f1(bt + 4)}" rx="30" ry="20" fill="${coat2}"/></g><path d="${bodyD}" fill="none" stroke="${ink}" stroke-width="${lw}" stroke-linejoin="round"/>`;
    body += `<path d="M${f1(fx - 4)} ${f1(bb - 4)} Q${f1(fx - 20)} ${f1(by + 2)} ${f1(fx - 36)} ${f1(bb - 2)}" fill="none" stroke="${sh(coat, -0.18)}" stroke-width="3" opacity="0.5"/>`;
    // ---- head ----
    const HR = 42, hx = (sit ? fx + 6 : fx + 16), hyc = (sit ? bt - 52 : bt - 26) + headDy + (lie ? 10 : 0);
    const hg = [];
    const upEar = (x, col, inner) => `<path d="M${f1(x - HR * 0.36)} ${f1(-HR * 0.62)} L${f1(x - HR * 0.2)} ${f1(-HR * 1.42)} L${f1(x + HR * 0.3)} ${f1(-HR * 0.8)} Z" fill="${col}" stroke="${ink}" stroke-width="${lw}" stroke-linejoin="round"/>` +
      (inner ? `<path d="M${f1(x - HR * 0.22)} ${f1(-HR * 0.76)} L${f1(x - HR * 0.17)} ${f1(-HR * 1.18)} L${f1(x + HR * 0.12)} ${f1(-HR * 0.84)} Z" fill="#e89a9a" opacity="0.8"/>` : '');
    const earBack = c.ear === 'up' ? upEar(-HR * 0.3, sh(coat2, -0.15), false) : '';
    hg.push(earBack);
    hg.push(`<circle cx="0" cy="0" r="${HR}" fill="${coat}" stroke="${ink}" stroke-width="${lw}"/>`);
    if (c.patch) hg.push(`<clipPath id="dgh${s.uid}"><circle cx="0" cy="0" r="${HR}"/></clipPath><g clip-path="url(#dgh${s.uid})"><ellipse cx="${f1(HR * 0.3)}" cy="${f1(-HR * 0.3)}" rx="${f1(HR * 0.42)}" ry="${f1(HR * 0.38)}" fill="${coat2}"/></g><circle cx="0" cy="0" r="${HR}" fill="none" stroke="${ink}" stroke-width="${lw}"/>`);
    // snout + jaw (mouth opens by rotating the lower jaw)
    const jaw = mouth * 26;
    hg.push(`<g transform="rotate(${f1(jaw)} ${f1(HR * 0.5)} ${f1(HR * 0.42)})"><path d="M${f1(HR * 0.46)} ${f1(HR * 0.36)} Q${f1(HR * 0.9)} ${f1(HR * 0.38)} ${f1(HR * 1.0)} ${f1(HR * 0.44)} Q${f1(HR * 0.9)} ${f1(HR * 0.64)} ${f1(HR * 0.52)} ${f1(HR * 0.6)} Z" fill="${sh(muz, -0.08)}" stroke="${ink}" stroke-width="${lw}" stroke-linejoin="round"/></g>`);
    if (mouth > 0.08) hg.push(`<path d="M${f1(HR * 0.55)} ${f1(HR * 0.38)} L${f1(HR * 1.1)} ${f1(HR * 0.4)} L${f1(HR * 0.6 + Math.cos(jaw * D) * HR * 0.5)} ${f1(HR * 0.42 + Math.sin(jaw * D) * HR * 0.8)} Z" fill="#7a2a36" stroke="${ink}" stroke-width="2"/>`);
    if (tongue && mouth > 0.08) hg.push(`<path d="M${f1(HR * 0.8)} ${f1(HR * 0.5)} Q${f1(HR * 0.86)} ${f1(HR * 0.5 + 26 * mouth + 6)} ${f1(HR * 1.0)} ${f1(HR * 0.5 + 24 * mouth + 6)} Q${f1(HR * 1.08)} ${f1(HR * 0.5)} ${f1(HR * 1.02)} ${f1(HR * 0.46)} Z" fill="#ef7f8f" stroke="${ink}" stroke-width="2.4"/>`);
    hg.push(`<path d="M${f1(HR * 0.34)} ${f1(HR * 0.02)} Q${f1(HR * 1.02)} ${f1(-HR * 0.12)} ${f1(HR * 1.2)} ${f1(HR * 0.2)} Q${f1(HR * 1.22)} ${f1(HR * 0.5)} ${f1(HR * 0.56)} ${f1(HR * 0.46)} Z" fill="${muz}" stroke="${ink}" stroke-width="${lw}" stroke-linejoin="round"/>`);
    hg.push(`<ellipse cx="${f1(HR * 1.16)}" cy="${f1(HR * 0.08)}" rx="9" ry="7" fill="${ink}"/><circle cx="${f1(HR * 1.13)}" cy="${f1(HR * 0.02)}" r="2" fill="#fff" opacity="0.7"/>`);
    // eye (dot + highlight, like the people), blink
    const ex = HR * 0.42, ey = -HR * 0.2, blink = live && (T % 3.7) < 0.12;
    hg.push(blink ? `<path d="M${f1(ex - 6)} ${f1(ey)} Q${f1(ex)} ${f1(ey + 4)} ${f1(ex + 6)} ${f1(ey)}" fill="none" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>`
      : `<ellipse cx="${f1(ex)}" cy="${f1(ey)}" rx="5.5" ry="7" fill="${ink}"/><circle cx="${f1(ex + 1.5)}" cy="${f1(ey - 2.5)}" r="2" fill="#fff"/>`);
    if (old) hg.push(`<path d="M${f1(ex - 9)} ${f1(ey - 11)} q5 -5 10 -2 q4 -4 9 0" fill="none" stroke="#efece6" stroke-width="4.5" stroke-linecap="round"/><path d="M${f1(ex - 7)} ${f1(ey - 2)} q7 -3 13 0" fill="none" stroke="${ink}" stroke-width="2.4" stroke-linecap="round"/>`);
    if (barking >= 0) hg.push(`<path d="M${f1(ex - 10)} ${f1(ey - 8)} L${f1(ex + 9)} ${f1(ey - 15)}" fill="none" stroke="${ink}" stroke-width="4" stroke-linecap="round"/>`);   // alarmed brow
    if (barking > 0.3) [[-0.5, 26], [0, 32], [0.5, 26]].forEach(([k, L]) => { const a = k * 0.6, x0 = HR * 1.35, y0 = HR * 0.3; hg.push(`<path d="M${f1(x0 + Math.cos(a) * 8)} ${f1(y0 + Math.sin(a) * 8)} L${f1(x0 + Math.cos(a) * (8 + L * barking))} ${f1(y0 + Math.sin(a) * (8 + L * barking))}" stroke="${ink}" stroke-width="4" stroke-linecap="round"/>`); });   // sound strokes
    // ear in front
    if (c.ear === 'up') hg.push(upEar(HR * 0.12, coat, true));
    else if (c.ear === 'fold') hg.push(`<path d="M${-HR * 0.5} ${-HR * 0.7} Q${HR * 0.1} ${-HR * 1.2} ${HR * 0.3} ${-HR * 0.7} Q${HR * 0.1} ${-HR * 0.42} ${-HR * 0.2} ${-HR * 0.28} Z" fill="${coat2}" stroke="${ink}" stroke-width="${lw}" stroke-linejoin="round"/>`);
    else if (c.ear !== 'up') { const flap = sp ? Math.sin(ph * 2) * 10 : 0;
      hg.push(`<g transform="rotate(${f1(flap)} ${f1(-HR * 0.3)} ${f1(-HR * 0.7)})"><path d="M${-HR * 0.62} ${-HR * 0.62} Q${-HR * 0.1} ${-HR * 0.98} ${HR * 0.04} ${-HR * 0.6} Q${HR * 0.02} ${HR * 0.3} ${-HR * 0.34} ${HR * 0.56} Q${-HR * 0.8} ${HR * 0.3} ${-HR * 0.62} ${-HR * 0.62} Z" fill="${coat2}" stroke="${ink}" stroke-width="${lw}" stroke-linejoin="round"/></g>`); }
    const head = `<g transform="translate(${f1(hx)} ${f1(hyc)}) rotate(${f1(headRot)})">${hg.join('')}</g>`;
    // collar between the head and the body
    const cx0 = hx - HR * 0.55, cy0 = hyc + HR * 0.55;
    const collar = `<path d="M${f1(cx0 - 6)} ${f1(cy0 - 14)} Q${f1(cx0 + 4)} ${f1(cy0 + 10)} ${f1(cx0 + 22)} ${f1(cy0 + 12)}" fill="none" stroke="${ink}" stroke-width="13" stroke-linecap="round"/><path d="M${f1(cx0 - 6)} ${f1(cy0 - 14)} Q${f1(cx0 + 4)} ${f1(cy0 + 10)} ${f1(cx0 + 22)} ${f1(cy0 + 12)}" fill="none" stroke="${c.collar || '#d6304a'}" stroke-width="7" stroke-linecap="round"/>` +
      `<circle cx="${f1(cx0 + 10)}" cy="${f1(cy0 + 16)}" r="5.5" fill="${c.tag || '#e3b341'}" stroke="${ink}" stroke-width="2"/>`;
    g.push(`<g transform="rotate(${f1(bodyRot + (bodyWig ? Math.sin(T * 9 * Math.PI * 2 / 2) * bodyWig : 0))} 0 ${f1(by)})">${legs.join('')}${tail}${body}${legsNear.join('')}${collar}${head}</g>`);
    const tx = actor._x || 0, ty = actor._y || 0, up = (actor.lift || 0);
    const svg = `<g transform="translate(${f1(tx)} ${f1(ty)}) scale(${f1(S * 1000) / 1000}) translate(0 ${f1(-up)}) scale(${f} 1)"${actor.opacity != null ? ` opacity="${actor.opacity}"` : ''}>${g.join('')}</g>`;
    const toW = (p) => [tx + p[0] * f * S, ty + (p[1] - up) * S];
    return { svg, anchors: { head: toW([hx, hyc]), headTop: toW([hx, hyc - HR - 10]), mouth: toW([hx + HR * 1.2, hyc + HR * 0.4]), chest: toW([fx, by]), feet: [tx, ty], scale: S, facing: f } };
  }
  CH.RIGS.dog = rigDog;
})();
