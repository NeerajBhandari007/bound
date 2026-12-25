// Shared helpers for the Unbound engine. Everything here is deterministic:
// the same frame number always draws the same picture.
(function () {
  const U = {};
  U.clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  U.lerp = (a, b, t) => a + (b - a) * t;
  U.ease = {
    linear: t => t,
    in: t => t * t * t,
    out: t => 1 - Math.pow(1 - t, 3),
    inOut: t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    back: t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
    elastic: t => (t === 0 || t === 1) ? t : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI) / 3) + 1,
    // HyperFrames motion.md (Apache-2.0) "ease by role": arrivals decelerate hard, springs settle by damping ratio
    outQuart: t => 1 - Math.pow(1 - t, 4),
    outExpo: t => t >= 1 ? 1 : 1 - Math.pow(2, -10 * t),
    spring: t => U.springAt(t, 0.8),      // premium settle (damping 0.7-0.85)
    springPlay: t => U.springAt(t, 0.5),  // playful overshoot (damping 0.4-0.6)
  };
  // closed-form damped spring 0 -> 1 over t in [0,1] (settles by t = 1)
  U.springAt = (t, zeta = 0.8) => {
    if (t <= 0) return 0; if (t >= 1) return 1;
    const w = 9 / Math.max(0.3, zeta), x = w * t;   // ~settled at t = 1
    if (zeta >= 1) return 1 - (1 + x) * Math.exp(-x);
    const wd = w * Math.sqrt(1 - zeta * zeta);
    return 1 - Math.exp(-zeta * x) * (Math.cos(wd * t) + (zeta / Math.sqrt(1 - zeta * zeta)) * Math.sin(wd * t));
  };
  // HyperFrames camera-shake (registry/components/camera-shake, Cinemachine-derived, Apache-2.0): 3 octaves, each axis
  // with its own seed and time offset so the shake never collapses into a diagonal line. Returns x, y, roll in about [-1, 1].
  U.SHAKE = {
    mild: [[[7, 0.15], [5, 0.1], [2, 0.12]], [[4, 0.8], [2, 0.75], [1.5, 0.7]], [[1, 1.2], [0.8, 1.5], [0.5, 1.3]]],
    strong: [[[10, 0.4], [10, 0.06], [4, 0.3]], [[5, 1.44], [3, 0.73], [2, 1.1]], [[3, 2.49], [1, 2.0], [1, 2.2]]],
  };
  U.shake3 = (t, profile = 'mild', freq = 1) => {
    const P = U.SHAKE[profile] || U.SHAKE.mild, out = [0, 0, 0], tot = [0, 0, 0];
    P.forEach((oct, o) => oct.forEach((ch, a) => { const seed = o * 3 + a; out[a] += U.noise(ch[1] * freq * t + seed * 7.13, 40 + seed) * ch[0]; tot[a] += ch[0]; }));
    return { x: out[1] / tot[1], y: out[0] / tot[0], roll: out[2] / tot[2] };
  };
  U.e = (name, t) => (U.ease[name] || U.ease.inOut)(U.clamp(t));
  // progress of t through [start, start+dur]
  U.prog = (t, start, dur) => (dur <= 0 ? (t >= start ? 1 : 0) : U.clamp((t - start) / dur));
  U.hash = (s) => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  U.rng = (seed) => { let a = (typeof seed === 'number' ? seed : U.hash(seed)) >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  // smooth pseudo-noise in [-1,1]
  U.noise = (x, seed = 0) => { const i = Math.floor(x), f = x - i; const r = n => (U.rng(n * 9973 + seed * 131)() * 2 - 1); const u = f * f * (3 - 2 * f); return U.lerp(r(i), r(i + 1), u); };
  U.esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  U.hex2rgb = (h) => { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  U.rgb2hex = (r, g, b) => '#' + [r, g, b].map(v => Math.round(U.clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
  U.mix = (a, b, t) => { const A = U.hex2rgb(a), B = U.hex2rgb(b); return U.rgb2hex(U.lerp(A[0], B[0], t), U.lerp(A[1], B[1], t), U.lerp(A[2], B[2], t)); };
  U.shade = (c, amt) => amt >= 0 ? U.mix(c, '#ffffff', amt) : U.mix(c, '#000000', -amt);
  // value that can be a constant or [from, to] animated over the shot
  U.anim = (v, p, easeName = 'inOut') => Array.isArray(v) && v.length === 2 && typeof v[0] === 'number' ? U.lerp(v[0], v[1], U.e(easeName, p)) : v;
  // keyed timeline: [{t, ...}] -> {prev, next, k} where k is blend 0..1
  U.keyed = (list, t, blend = 0.22) => {
    if (!list || !list.length) return null;
    let i = 0; while (i + 1 < list.length && t >= (list[i + 1].t || 0)) i++;
    const cur = list[i];
    if (i === 0) return { prev: cur, next: cur, k: 1 };
    const k = U.clamp((t - (cur.t || 0)) / blend);
    return { prev: list[i - 1], next: cur, k: U.e('inOut', k) };
  };
  window.U = U;
})();
