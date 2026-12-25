// draws any 3D page of ours on the graphics chip: node kit3d/run.mjs --page <page.html> [--prof] [--stills 15,60,h35,t90 --out dir] [--q "ss=1.5&ao=0.5"]
import fs from 'node:fs'; import path from 'node:path'; import { browser, open, record } from './page.mjs';
process.on('uncaughtException', e => { console.error(String(e.message).slice(0, 1200)); process.exit(1); });
const A = process.argv.slice(2), opt = k => { const i = A.indexOf(k); return i < 0 ? null : A[i + 1] && !A[i + 1].startsWith('--') ? A[i + 1] : true; };
if (!opt('--page')) { console.error('--page <page.html> is needed'); process.exit(2); }
const PAGE = path.resolve(opt('--page')), b = await browser();      // http://local/x = a file next to the page
try {
  const t0 = Date.now(), page = await open(b, PAGE, (opt('--q') || '') + (opt('--prof') ? '&prof=1' : ''));
  console.log('ready', Date.now() - t0, 'ms; joined', JSON.stringify(await page.evaluate(() => window.BAKE)), 'focus', JSON.stringify(await page.evaluate(() => window.FOCUS)), 'VideoEncoder', await page.evaluate(() => typeof VideoEncoder));
  console.log('lights', JSON.stringify(await page.evaluate(() => window.LIGHTS)));
  if (opt('--prof')) {
    await page.evaluate(() => { for (let f = 0; f < 285; f += 40) renderFrame(f); for (const k of Object.keys(window.PT || {})) delete window.PT[k]; });
    const r = await page.evaluate(() => { const a = performance.now(); let n = 0; for (let f = 0; f < 285; f += 15) { renderFrame(f); n++; } return { n, ms: (performance.now() - a) / n, PT: window.PT }; });
    console.log('per frame', r.ms.toFixed(0), 'ms'); for (const k in r.PT) console.log('  ' + k.padEnd(18), (r.PT[k] / r.n).toFixed(1));
  }
  if (opt('--eval')) { const j = JSON.parse(fs.readFileSync(opt('--eval'), 'utf8')); for (const [name, fn, arg] of j) { await page.evaluate(([f, a]) => window[f](a), [fn, arg]); await page.screenshot({ path: path.resolve(name) }); } if (await page.evaluate(() => !!window.CLIPS)) console.log(JSON.stringify(await page.evaluate(() => window.CLIPS))); }
  if (opt('--stills')) {
    const d = path.resolve(opt('--out')); fs.mkdirSync(d, { recursive: true });
    for (const f of String(opt('--stills')).split(',')) { await page.evaluate(x => x[0] === 'h' ? renderTurn(+x.slice(1), true) : x[0] === 't' ? renderTurn(+x.slice(1)) : renderFrame(+x), f); await page.screenshot({ path: path.join(d, `f${f.padStart(4, '0')}.png`) }); }
  }
  if (opt('--video')) { const r = await record(page, opt('--video'), +(opt('--from') || 0), +(opt('--to') || await page.evaluate(() => window.FRAMES)), { audio: opt('--audio'), qp: opt('--qp') }); console.log('video', JSON.stringify(r), (r.sec * 1000 / r.frames).toFixed(0) + ' ms per frame'); }
} finally { await b.close(); }
