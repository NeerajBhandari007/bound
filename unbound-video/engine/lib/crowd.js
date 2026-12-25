// Unbound crowds: background people as full characters, each with their own look, idle phase, facing and reaction.
// shot.crowd = { n, x0, x1, y, rows, rowGap, z, scale, seed, base: ['idle',...], faces: [...], facing: 'center'|'left'|'right'|'mixed',
//               look: {outfit:'uniform', top:'#3f5f8a', ...} (forced on everyone, e.g. soldiers), kids: 0..1,
//               react: { t: seconds (or "at": phrase), kind: 'laugh'|'gasp'|'cheer'|'shock'|'point'|'boo'|'scared'|'mixed', from: x, spread: 0.6, hold: 1.8 } }
// A reaction ripples out from an instigator (nearest to `from`), each person on their own beat, then they recover.
(function () {
  const SKIN = ['#f2c49b', '#e0a97e', '#c98d63', '#a86f4a', '#7a4b32', '#f6d3b3', '#5a3826', '#d9a07a'];
  const HAIRC = ['#2b211c', '#4a3020', '#1a1412', '#8a5a2b', '#c9a15a', '#9a9a9a', '#e8e6e0', '#6b2f1f', '#3a2418', '#b5653a'];
  const HAIR = ['short', 'long', 'bob', 'bun', 'afro', 'curly', 'ponytail', 'spiky', 'mohawk', 'slick', 'sidepart', 'wavy', 'messy', 'buzz', 'bald', 'balding'];
  const HEAD = ['round', 'oval', 'square', 'pear', 'egg', 'big', 'long'];
  const BODYS = ['slim', 'average', 'average', 'broad', 'round', 'tall'];
  const OUTFIT = ['tshirt', 'hoodie', 'suit', 'coat', 'dress', 'jersey', 'tank', 'apron', 'tshirt', 'hoodie'];
  const TOPS = ['#e05a3a', '#3f6fb5', '#3a8f5c', '#e2a72e', '#7d4fa8', '#d6506b', '#33475b', '#c96b3a', '#5a7a9e', '#8a5a35', '#2f5f3a', '#b0413e', '#f1e6d2', '#555a66'];
  const PANTS = ['#34405a', '#2a2a33', '#5a4a3a', '#3a3f5c', '#6b5a3a', '#222', '#4a5e3a'];
  const FH = ['mustache', 'beard', 'goatee', 'stubble', 'handlebar', 'chinstrap'];
  const HATS = ['cap', 'beanie', 'bowler', 'headband'];
  const REACT = {
    laugh: [['laugh', 'laugh'], ['laugh', 'grin'], ['celebrate', 'laugh']],
    gasp: [['shock', 'shock'], ['scared', 'shock'], ['shock', 'scared']],
    shock: [['shock', 'shock'], ['fall', 'shock'], ['scared', 'scared']],
    cheer: [['celebrate', 'happy'], ['jump', 'grin'], ['wave', 'happy'], ['celebrate', 'laugh']],
    point: [['point', 'angry'], ['point', 'shock'], ['pointUp', 'suspicious']],
    boo: [['arms_crossed', 'angry'], ['point', 'angry'], ['facepalm', 'sad']],
    scared: [['scared', 'scared'], ['shiver', 'scared'], ['run', 'scared']],
    awe: [['reach', 'love'], ['idle', 'shock'], ['pointUp', 'happy']],
    doubt: [['arms_crossed', 'suspicious'], ['shrug', 'confused'], ['think', 'suspicious']],
  };
  const pick = (r, a) => a[Math.floor(r() * a.length)];

  function randomLook(r, opt) {
    const kid = r() < (opt.kids || 0);
    const hs = pick(r, HAIR);
    const look = {
      skin: pick(r, SKIN), hair: pick(r, HAIRC), hairStyle: hs, head: pick(r, HEAD), body: kid ? 'kid' : pick(r, BODYS),
      outfit: pick(r, OUTFIT), top: pick(r, TOPS), top2: pick(r, ['#ffffff', '#f3e7cf', '#222', '#d9b44a']), pants: pick(r, PANTS),
      nose: pick(r, ['button', 'button', 'big']), age: kid ? 'kid' : 'adult', height: kid ? 0.8 : 0.92 + r() * 0.16,
      lashes: ['long', 'bob', 'bun', 'ponytail', 'wavy'].includes(hs) && r() < 0.7,
    };
    if (!kid && r() < 0.28) look.facialHair = pick(r, FH);
    if (r() < 0.15) look.glasses = pick(r, ['round', 'round', 'sun']);
    if (r() < 0.12) { look.hat = pick(r, HATS); look.hatColor = pick(r, TOPS); }
    return Object.assign(look, opt.look || {});
  }

  const cache = {};
  function expand(shot, si) {
    const C = shot.crowd; if (!C) return [];
    const key = si + '|' + JSON.stringify(C);
    if (cache[key]) return cache[key];
    const r = U.rng('crowd' + (C.seed != null ? C.seed : si));
    const n = C.n || 8, rows = C.rows || 1, x0 = C.x0 != null ? C.x0 : -150, x1 = C.x1 != null ? C.x1 : 2070;
    const y0 = C.y != null ? C.y : 900, gap = C.rowGap || 70;
    const out = [];
    const R = C.react || null;
    // reaction order: instigator first, then outward
    const people = [];
    for (let i = 0; i < n; i++) {
      const row = i % rows, k = Math.floor(i / rows), per = Math.ceil(n / rows);
      const x = x0 + (k + 0.5 + (r() - 0.5) * 0.55) * (x1 - x0) / per + row * 40;
      people.push({ i, row, x, y: y0 - row * gap + (r() - 0.5) * 16 });
    }
    const from = R && R.from != null ? R.from : (people[Math.floor(r() * people.length)] || { x: 960 }).x;
    const order = people.map(p => ({ p, d: Math.abs(p.x - from) + r() * 120 })).sort((a, b) => a.d - b.d).map(o => o.p.i);
    people.forEach(p => {
      const look = randomLook(r, C);
      const base = pick(r, C.base || ['idle', 'idle', 'idle', 'arms_crossed', 'hands_hips', 'stand']);
      const face0 = pick(r, C.faces || ['neutral', 'neutral', 'happy', 'suspicious', 'think', 'grin']);
      let facing = C.facing || 'center';
      if (facing === 'center') facing = p.x > 960 ? 'left' : 'right';
      else if (facing === 'mixed') facing = r() < 0.5 ? 'left' : 'right';
      const a = { who: 'extra', id: `x${si}_${p.i}`, look, x: p.x, y: p.y, z: C.z != null ? C.z : 0.985, facing, pose: base, face: face0, extra: true };
      if (C.scale != null) a.scale = C.scale * (look.height || 1);
      if (C.hold) a.hold = C.hold;   // C.hold: everyone holds this prop (smarter c08: the street with its phones out)
      if (R && R.t != null) {
        const rank = order.indexOf(p.i);
        const start = R.t + rank / Math.max(1, n - 1) * (R.spread != null ? R.spread : 0.6) * n / 4 + r() * 0.15;
        const kinds = R.kind === 'mixed' || !R.kind ? Object.keys(REACT) : [R.kind];
        const [pose, face] = pick(r, REACT[pick(r, kinds)] || REACT.gasp);
        const hold = (R.hold || 1.8) * (0.7 + r() * 0.6);
        a.poses = [{ t: 0, pose: base }, { t: start, pose }];
        a.faces = [{ t: 0, face: face0 }, { t: start - 0.03, face }];
        if (!R.stay) { a.poses.push({ t: start + hold, pose: base }); a.faces.push({ t: start + hold + 0.2, face: pick(r, ['neutral', 'grin', 'happy', 'suspicious']) }); }
        a.poseTime = 0.28 + r() * 0.15;
      }
      out.push(a);
    });
    cache[key] = out;
    return out;
  }

  window.Crowd = { expand, randomLook, REACT };
})();
