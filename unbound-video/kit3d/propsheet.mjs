// node kit3d/propsheet.mjs [out folder] [--only key,ball] : every prop of engine/lib/props.js as a solid, from the front and turned. Run it after adding a prop, and LOOK at it.
import fs from 'node:fs'; import path from 'node:path'; import { ROOT, browser, open } from './page.mjs';
const A = process.argv.slice(2), only = A.includes('--only') ? A[A.indexOf('--only') + 1] : '', out = path.resolve(A[0] && !A[0].startsWith('--') ? A[0] : path.join(ROOT, 'build/propsheet')), per = 32; fs.mkdirSync(out, { recursive: true });
const b = await browser(); try { const p = await open(b, path.join(ROOT, 'kit3d/propsheet.html'), only ? 'only=' + only : ''), n = await p.evaluate('NAMES.length');
  for (let i = 0; i < n; i += per) { await p.evaluate(([i, per]) => drawProps(i, per), [i, per]); await p.screenshot({ path: path.join(out, `props${String(i / per).padStart(2, '0')}.png`) }); }
  console.log(n + ' props, ' + (await p.evaluate('ms') / n).toFixed(0) + ' ms each to make; pictures in the air: ' + (await p.evaluate('AIR.join(", ")'))); for (const x of await p.evaluate('bad')) console.log('LOOK:', x); } finally { await b.close(); }
