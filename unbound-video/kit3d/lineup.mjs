// node kit3d/lineup.mjs <cast.json = { "label": settings }> <out.png> : people side by side at their real heights (options for the owner, ages, a family)
import fs from 'node:fs'; import path from 'node:path'; import { ROOT, browser, open } from './page.mjs';
const [src, out] = process.argv.slice(2).map(a => path.resolve(a)), b = await browser(); fs.mkdirSync(path.dirname(out), { recursive: true });
try { const p = await open(b, path.join(ROOT, 'kit3d/lineup.html'), '', { 'cast.json': src }); await p.screenshot({ path: out }); for (const [k, v] of Object.entries(await p.evaluate('warn'))) console.log('LOOK:', k, v.join('; ')); } finally { await b.close(); }
