// node kit3d/castsheet.mjs [cast.json] [out folder] [--only a,b] [--sit] : every character of a cast list in 3D from the front, the side and behind.
// cast.json = { name: settings } or a timeline / episode file with "cast". Run it after adding a character, a hair style, an outfit or a thing worn, and LOOK at it.
import fs from 'node:fs'; import path from 'node:path'; import { ROOT, browser, open } from './page.mjs';
const A = process.argv.slice(2), F = A.filter((a, i) => !a.startsWith('--') && A[i - 1] !== '--only'), only = A.includes('--only') ? A[A.indexOf('--only') + 1].split(',') : null;
const src = path.resolve(F[0] || path.join(ROOT, 'build/cast_all.json')), out = path.resolve(F[1] || path.join(ROOT, 'build/castsheet')), per = 6;      // 6 on a page: nobody covers anybody
let C = JSON.parse(fs.readFileSync(src, 'utf8')); if (C.cast) C = C.cast; if (only) C = Object.fromEntries(Object.entries(C).filter(([k]) => only.includes(k)));
fs.mkdirSync(out, { recursive: true }); for (const f of fs.readdirSync(out)) if (/^cast\d+\.png$/.test(f)) fs.unlinkSync(path.join(out, f)); const tmp = path.join(out, 'cast.json'); fs.writeFileSync(tmp, JSON.stringify(C));
const b = await browser();
try { const p = await open(b, path.join(ROOT, 'kit3d/castsheet.html'), '', { 'cast.json': tmp }), n = await p.evaluate('NAMES.length');
  for (let i = 0; i < n; i += per) { const calls = await p.evaluate(([i, per, sit]) => drawCast(i, [0.35, 1.3, 3.5], per, sit), [i, per, A.includes('--sit')]); await p.screenshot({ path: path.join(out, `cast${String(i / per).padStart(2, '0')}.png`) }); if (!i) console.log('drawings on the first page', calls); }
  console.log(await p.evaluate('NAMES.map((n, i) => i + " " + n).join(", ")')); for (const [k, v] of Object.entries(await p.evaluate('warn'))) console.log('LOOK:', k, v.join('; '));
} finally { await b.close(); }
