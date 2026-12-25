// Unbound scene transitions: hand one shot to the next without a plain cut or crossfade.
// Studied from parallax-doc's transition list (seam pass, boom, object wipe, handheld paper, zoom-through, drop away,
// dive, cover pass, red line). The outgoing shot keeps playing underneath while the incoming one takes over.
// shot.transition = one of KINDS (or the older cut|fade|flash|whip|zoom|iris); shot.transitionDur overrides the length;
// zoomThrough/dive aim at shot.transitionAt = [x, y] in frame pixels (default: centre). Rule: never the same kind twice
// in a row; "auto" (resolved by the pipeline) picks one for you. HyperFrames rule: use only 3-5 kinds in one film.
(function () {
  const f1 = (n) => Math.round(n * 100) / 100;
  const E = (n, p) => U.e(n, p);
  const tf = (s, cx, cy, ex) => `transform="translate(${f1(cx)} ${f1(cy)}) ${ex || ''} scale(${f1(s * 10000) / 10000}) translate(${f1(-cx)} ${f1(-cy)})"`;
  const DARK = '#0b0910';

  // every kind: dur (s) and draw(out, inn, p, W, H, shot) -> svg. p runs 0..1 over the transition.
  const KINDS = {
    // a dark soft object (pillar, passer-by) sweeps across; the new scene is behind it
    wipe: {
      dur: 0.7, draw(o, i, p, W, H, s) {
        const dir = s.transitionDir === 'left' ? -1 : 1;           // 1: object travels right -> left
        const x = dir > 0 ? U.lerp(W * 1.25, -W * 0.25, E('inOut', p)) : U.lerp(-W * 0.25, W * 1.25, E('inOut', p));
        const clip = dir > 0 ? `<rect x="${f1(x)}" y="0" width="${W * 2}" height="${H}"/>` : `<rect x="${-W}" y="0" width="${f1(x + W)}" height="${H}"/>`;
        const ow = W * 0.3;
        return o + `<clipPath id="trw">${clip}</clipPath><g clip-path="url(#trw)">${i}</g>` +
          `<g filter="url(#trSoft)"><rect x="${f1(x - ow / 2)}" y="${-H * 0.1}" width="${f1(ow)}" height="${H * 1.2}" rx="${ow * 0.35}" fill="${DARK}"/></g>`;
      }
    },
    // the camera passes a wall edge: both scenes slide sideways with a dark seam between them
    seam: {
      dur: 0.8, draw(o, i, p, W, H, s) {
        const dir = s.transitionDir === 'right' ? -1 : 1;
        const q = E('inOut', p); const dx = -dir * q * W;
        const sx = dir > 0 ? W + dx : -W + dx + W;                  // seam position on screen
        const blur = Math.sin(Math.PI * p) > 0.7 ? ' filter="url(#trBlurX)"' : '';
        return `<g${blur}><g transform="translate(${f1(dx)} 0)">${o}</g><g transform="translate(${f1(dx + dir * W)} 0)">${i}</g></g>` +
          `<g filter="url(#trSoft)"><rect x="${f1(sx - W * 0.06)}" y="${-H * 0.1}" width="${f1(W * 0.12)}" height="${H * 1.2}" fill="${DARK}"/></g>`;
      }
    },
    // boom up (or down): the camera rises past a floor/ceiling slab into the next scene
    boom: {
      dur: 0.8, draw(o, i, p, W, H, s) {
        const dir = s.transitionDir === 'down' ? -1 : 1;            // 1: camera goes up, picture moves down
        const q = E('inOut', p); const dy = dir * q * H;
        const blur = Math.sin(Math.PI * p) > 0.7 ? ' filter="url(#trBlurY)"' : '';
        const sy = dir > 0 ? dy : H + dy;
        return `<g${blur}><g transform="translate(0 ${f1(dy)})">${o}</g><g transform="translate(0 ${f1(dy - dir * H)})">${i}</g></g>` +
          `<g filter="url(#trSoft)"><rect x="${-W * 0.1}" y="${f1(sy - H * 0.07)}" width="${W * 1.2}" height="${f1(H * 0.14)}" fill="${DARK}"/></g>`;
      }
    },
    // push into a spot in the old scene (a window, a screen, a photo); the new scene grows out of it
    zoomThrough: {
      dur: 0.9, draw(o, i, p, W, H, s) {
        const [cx, cy] = s.transitionAt || [W / 2, H / 2];
        const q = E('inOut', p);
        const so = Math.pow(5, q);                                  // old scene: x1 -> x5 into the spot
        const si = U.lerp(0.2, 1, q);                               // new scene: a small frame that fills the screen
        const ix = U.lerp(cx, W / 2, q), iy = U.lerp(cy, H / 2, q);
        const fw = W * si, fh = H * si;
        const border = si < 0.97 ? `<rect x="${f1(ix - fw / 2 - 6)}" y="${f1(iy - fh / 2 - 6)}" width="${f1(fw + 12)}" height="${f1(fh + 12)}" fill="#fff6e0" opacity="${f1(1 - q)}"/>` : '';
        return `<g ${tf(so, cx, cy)}>${o}</g>` + border +
          `<clipPath id="trz"><rect x="${f1(ix - fw / 2)}" y="${f1(iy - fh / 2)}" width="${f1(fw)}" height="${f1(fh)}"/></clipPath>` +
          `<g clip-path="url(#trz)"><g transform="translate(${f1(ix - W * si / 2)} ${f1(iy - H * si / 2)}) scale(${f1(si * 10000) / 10000})">${i}</g></g>`;
      }
    },
    // dive: push hard into the old scene with a blur; the new one is already settling as it clears
    dive: {
      dur: 0.7, draw(o, i, p, W, H, s) {
        const [cx, cy] = s.transitionAt || [W / 2, H / 2];
        const so = U.lerp(1, 2.6, E('in', Math.min(1, p / 0.6)));
        const a = U.clamp((p - 0.35) / 0.4);
        const si = U.lerp(1.25, 1, E('out', U.clamp((p - 0.35) / 0.65)));
        const bl = p > 0.15 && p < 0.85 ? ' filter="url(#trDive)"' : '';
        return `<g${bl}><g ${tf(so, cx, cy)}>${o}</g><g opacity="${f1(a)}" ${tf(si, W / 2, H / 2)}>${i}</g></g>`;
      }
    },
    // drop away: the old picture falls out of frame, revealing the new one underneath
    drop: {
      dur: 0.65, draw(o, i, p, W, H, s) {
        const q = E('in', p);
        const si = U.lerp(1.06, 1, E('out', p));
        return `<g ${tf(si, W / 2, H / 2)}>${i}</g>` +
          `<g transform="translate(${f1(W / 2)} ${f1(H / 2 + q * H * 1.15)}) rotate(${f1(q * 7 * (s.transitionDir === 'left' ? -1 : 1))}) translate(${-W / 2} ${-H / 2})">` +
          `<rect x="12" y="24" width="${W}" height="${H}" fill="#000" opacity="0.45" filter="url(#trSoft)"/>${o}</g>`;
      }
    },
    // handheld paper: the old scene becomes a printed sheet that is pulled away
    paper: {
      dur: 0.85, draw(o, i, p, W, H, s) {
        const a = E('out', U.clamp(p / 0.3));                       // shrink into a sheet
        const b = E('in', U.clamp((p - 0.3) / 0.7));                // then pulled off up-right
        const sc = U.lerp(1, 0.86, a), rot = U.lerp(0, -3, a) + b * 14;
        const tx = W / 2 + b * W * 1.1, ty = H / 2 - b * H * 0.5;
        const m = 22;
        return i + `<g transform="translate(${f1(tx)} ${f1(ty)}) rotate(${f1(rot)}) scale(${f1(sc * 1000) / 1000}) translate(${-W / 2} ${-H / 2})">` +
          `<rect x="${-m + 16}" y="${-m + 26}" width="${W + 2 * m}" height="${H + 2 * m}" fill="#000" opacity="${f1(0.5 * a)}" filter="url(#trSoft)"/>` +
          `<rect x="${-m}" y="${-m}" width="${W + 2 * m}" height="${H + 2 * m}" fill="#f4ecd8" opacity="${f1(a)}"/>${o}</g>`;
      }
    },
    // cover pass: something dark crosses right in front of the lens; the scene changes while the frame is covered
    cover: {
      dur: 0.6, draw(o, i, p, W, H, s) {
        const dir = s.transitionDir === 'left' ? -1 : 1;
        const q = E('inOut', p);
        const cx = dir > 0 ? U.lerp(-W * 0.9, W * 1.9, q) : U.lerp(W * 1.9, -W * 0.9, q);
        return (p < 0.5 ? o : i) +
          `<g filter="url(#trSoft)"><ellipse cx="${f1(cx)}" cy="${H * 0.62}" rx="${W * 0.95}" ry="${H * 0.95}" fill="${DARK}"/></g>`;
      }
    },
    // red line: a red line draws itself across, then the frame splits along it to show the new scene
    redline: {
      dur: 0.95, draw(o, i, p, W, H, s) {
        const y = (s.transitionAt || [0, H * 0.52])[1];
        const d = E('inOut', U.clamp(p / 0.45));
        const sp = E('inOut', U.clamp((p - 0.45) / 0.55)) * H * 0.62;
        const lw = 10 * (H / 1080);
        return i + `<clipPath id="trrt"><rect x="0" y="0" width="${W}" height="${f1(y)}"/></clipPath><clipPath id="trrb"><rect x="0" y="${f1(y)}" width="${W}" height="${f1(H - y)}"/></clipPath>` +
          `<g transform="translate(0 ${f1(-sp)})"><g clip-path="url(#trrt)">${o}</g><rect x="0" y="${f1(y - lw / 2)}" width="${f1(W * d)}" height="${f1(lw)}" fill="#e0262f"/></g>` +
          `<g transform="translate(0 ${f1(sp)})"><g clip-path="url(#trrb)">${o}</g><rect x="0" y="${f1(y - lw / 2)}" width="${f1(W * d)}" height="${f1(lw)}" fill="#e0262f"/></g>`;
      }
    },
    // HyperFrames motion.md (Apache-2.0) "transitions with a cause":
    // dip: the picture darkens ~40% for a few frames, then cuts (a breath between two beats)
    dip: {
      dur: 0.22, draw(o, i, p, W, H, s) {
        const a = 0.42 * (p < 0.5 ? E('in', p / 0.5) : 1 - E('out', (p - 0.5) / 0.5));
        return (p < 0.5 ? o : i) + `<rect x="0" y="0" width="${W}" height="${H}" fill="#000" opacity="${f1(a)}"/>`;
      }
    },
    // irisFrom: the new scene opens as a circle from a point (shot.transitionAt, default centre): a reveal from an object
    irisFrom: {
      dur: 0.6, draw(o, i, p, W, H, s) {
        const [x, y] = s.transitionAt || [W / 2, H / 2];
        const rmax = Math.hypot(Math.max(x, W - x), Math.max(y, H - y)) * 1.02;
        const r = rmax * E('inOut', p);
        return o + `<clipPath id="trir"><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(Math.max(0.5, r))}"/></clipPath><g clip-path="url(#trir)">${i}</g>`;
      }
    },
    // blurSwap: the old scene goes out of focus, the new one comes into focus (a daze, a memory, waking up)
    blurSwap: {
      dur: 0.5, draw(o, i, p, W, H, s) {
        const b = Math.sin(Math.PI * p) * 14 * (H / 1080);
        return `<filter id="trBs" filterUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><feGaussianBlur stdDeviation="${f1(b)}"/></filter>` +
          `<g filter="url(#trBs)">${p < 0.5 ? o : i}</g>`;
      }
    },
  };
  // the old "zoom-through" name from parallax-doc
  KINDS.zoomthrough = KINDS.zoomThrough;

  function compose(kind, outSvg, inSvg, p, W, H, shot) {
    const k = KINDS[kind]; if (!k) return inSvg;
    const s = H / 1080;
    const defs = `<defs><filter id="trSoft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="${f1(18 * s)}"/></filter>` +
      `<filter id="trBlurX" filterUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><feGaussianBlur stdDeviation="${f1(18 * s)} 0"/></filter>` +
      `<filter id="trBlurY" filterUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><feGaussianBlur stdDeviation="0 ${f1(18 * s)}"/></filter>` +
      `<filter id="trDive" filterUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><feGaussianBlur stdDeviation="${f1(9 * s)}"/></filter></defs>`;
    // each scene is clipped to its own frame: they draw beyond the edges, which must not show when a scene moves
    const clip = `<clipPath id="trF"><rect x="0" y="0" width="${W}" height="${H}"/></clipPath>`;
    const o = `<g clip-path="url(#trF)">${outSvg}</g>`, i = `<g clip-path="url(#trF)">${inSvg}</g>`;
    return defs + clip + `<rect x="0" y="0" width="${W}" height="${H}" fill="#000"/>` + k.draw(o, i, U.clamp(p), W, H, shot || {});
  }

  window.Transitions = { KINDS, compose, NAMES: ['wipe', 'seam', 'boom', 'zoomThrough', 'dive', 'drop', 'paper', 'cover', 'redline', 'dip', 'irisFrom', 'blurSwap'] };
})();
