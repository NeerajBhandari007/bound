// node tlframes.mjs <engineDir> <timeline.json> <outDir> <t1,t2,...>
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const [eng, tlp, out, ts] = process.argv.slice(2); const tl = JSON.parse(fs.readFileSync(tlp, 'utf8'));
const { chromium } = await import(pathToFileURL(path.join(eng, 'node_modules/playwright/index.mjs')).href);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
await p.goto(pathToFileURL(path.join(eng, 'player.html')).href); await p.waitForFunction('window.UNBOUND_READY===true');
await p.evaluate(async t => { await window.loadTimeline(t); }, tl);
fs.mkdirSync(out, { recursive: true }); let i = 0;
for (const t of ts.split(',').map(Number)) { await p.evaluate(f => { window.renderFrame(f); return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); }, Math.round(t * tl.fps)); await p.screenshot({ path: path.join(out, String(i++).padStart(3, '0') + '.jpg'), type: 'jpeg', quality: 80 }); }
await b.close(); console.log('frames', i);
