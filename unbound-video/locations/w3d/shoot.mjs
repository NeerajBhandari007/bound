// node shoot.mjs <engineDir>
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL, fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const { chromium } = await import(pathToFileURL(path.join(process.argv[2], 'node_modules/playwright/index.mjs')).href);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
p.on('console', m => console.log('console:', m.text())); p.on('pageerror', e => console.log('err:', e.message));
await p.route('http://local/**', r => { const f = r.request().url().replace('http://local/', '');
  const fp = f === 'room.html' ? path.join(here, 'room.html') : path.join(here, 'node_modules/three/build', f);
  r.fulfill({ body: fs.readFileSync(fp), contentType: f.endsWith('.html') ? 'text/html' : 'text/javascript' }); });
await p.goto('http://local/room.html'); await p.waitForFunction('window.READY===true', null, { timeout: 60000 });
console.log('renderer', await p.evaluate('info()'));
for (const n of ['wide', 'board', 'low']) { const t0 = Date.now(); const gpu = await p.evaluate(n => shoot(n), n);
  await p.screenshot({ path: path.join(here, n + '.jpg'), type: 'jpeg', quality: 85 }); console.log(n, 'render ms', Math.round(gpu), 'total ms', Date.now() - t0); }
await b.close();
