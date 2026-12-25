// node shoot.mjs <engineDir>
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL, fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const { chromium } = await import(pathToFileURL(path.join(process.argv[2], 'node_modules/playwright/index.mjs')).href);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
p.on('console', x => { if (x.text().startsWith('ERR')) console.log(x.text()); }); p.on('pageerror', e => console.log('err:', e.message));
await p.route('http://local/**', r => { const f = r.request().url().replace('http://local/', '');
  const fp = f.endsWith('.html') ? path.join(here, f) : f.startsWith('jsm/') ? path.join(here, 'node_modules/three/examples', f) : f.startsWith('vrm/') ? path.join(here, 'node_modules/@pixiv/three-vrm/lib', f.slice(4)) : f.startsWith('models/') ? path.join(here, f) : path.join(here, 'node_modules/three/build', f);
  r.fulfill({ body: fs.readFileSync(fp), contentType: f.endsWith('.html') ? 'text/html' : f.endsWith('.vrm') ? 'application/octet-stream' : 'text/javascript' }); });
await p.goto('http://local/' + (process.argv[3] || 'room') + '.html'); await p.waitForFunction('window.READY===true', null, { timeout: 120000 });

for (const n of (process.argv[4] || 'wide,board,low').split(',')) { const t0 = Date.now(); const gpu = await p.evaluate(n => shoot(n), n);
  await p.screenshot({ path: path.join(here, (process.argv[3] || 'room') + '_' + n + '.jpg'), type: 'jpeg', quality: 85 }); console.log(n, 'render ms', Math.round(gpu), 'total ms', Date.now() - t0); }
await b.close();
