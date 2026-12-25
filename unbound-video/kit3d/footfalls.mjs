// When do the feet really land?  node kit3d/footfalls.mjs <timeline.json> [out.json]
// Owner 2026-12-17 "check if the sound is at the correct frame": step sounds followed a made-up rhythm. This reads the feet of everybody who walks, frame by frame,
// and writes the moment each foot comes down: { "<shot number>": { start, end, who: { <id>: { sig, t: [seconds in the chapter] } } } }. scripts/soundplan.py puts the step sounds there.
import path from 'node:path'; import fs from 'node:fs'; import { ROOT, browser, open } from './page.mjs';
const file = path.resolve(process.argv[2]), TL = JSON.parse(fs.readFileSync(file)), fps = TL.fps || 30, outF = process.argv[3] || file.replace('.timeline.json', '.steps.json');
const moves = a => { const p = [...(a.path || [])].sort((x, y) => (x.t || 0) - (y.t || 0)); let d = 0; for (let i = 1; i < p.length; i++) d += Math.abs((p[i].x || 0) - (p[i - 1].x || 0)) + Math.abs((p[i].y || 0) - (p[i - 1].y || 0)); return d; };
const out = {}, B = await browser();
try {
  for (let s = 0; s < TL.shots.length; s++) {
    const S = TL.shots[s], W = (S.actors || []).filter(a => !a.extra && moves(a) >= 3).map(a => a.who || a.id); if (!W.length) continue;
    const page = await open(B, path.join(ROOT, 'kit3d/chapter.html'), `size=320x180&shots=${s}`, { 'timeline.json': file }, [320, 180]), T = {};
    for (let f = Math.ceil(S.start * fps); f < Math.floor(S.end * fps) - 1; f++) for (const [id, l, r] of await page.evaluate(f => window.feet(f), f)) (T[id] = T[id] || [{}, {}]).forEach((o, k) => { o[f] = [l, r][k]; });
    const who = {};
    for (const [id, two] of Object.entries(T)) { const hits = [];
      for (const o of two) { const F = Object.keys(o).map(Number).sort((a, b) => a - b), v = {}, low = Math.min(...F.map(f => o[f][1]));
        for (const f of F) if (o[f - 1]) v[f] = Math.hypot(o[f][0] - o[f - 1][0], o[f][2] - o[f - 1][2]) * fps;
        let swing = false; for (const f of F) { if (v[f] == null) continue; if (v[f] > 0.7) swing = true; else if (swing && v[f] < 0.3) { hits.push(f / fps); swing = false; } } }
      who[id] = hits.sort((a, b) => a - b).map(t => +t.toFixed(3)); }
    out[s + 1] = { start: S.start, end: S.end, who }; await page.close(); console.log('shot', s + 1, JSON.stringify(who));
  }
} finally { await B.close(); }
fs.writeFileSync(outF, JSON.stringify(out)); console.log('steps ->', outF);
