#!/usr/bin/env node
// Unbound renderer: timeline JSON -> MP4 (video only) or PNG stills.
// usage:
//   node render.mjs --timeline build/c01.timeline.json --out build/c01.video.mp4 [--workers 4] [--from 0 --to 300] [--scale 0.5]
//   node render.mjs --timeline t.json --stills 0,45,90 --stills-dir build/stills [--scale 0.5]
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import os from 'node:os';

const here = path.dirname(fileURLToPath(import.meta.url));
async function loadPlaywright() {
  const tries = [process.env.PLAYWRIGHT_MODULE, path.join(here, 'node_modules/playwright/index.mjs'), 'playwright', '/opt/npm-tools/node_modules/playwright/index.mjs'].filter(Boolean);
  for (const t of tries) { try { return await import(t.startsWith('/') ? pathToFileURL(t).href : t); } catch (e) { } }
  throw new Error('Playwright not found. Run: cd engine && npm install && npx playwright install chromium');
}
const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, arr) => { if (a.startsWith('--')) acc.push([a.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : true]); return acc; }, []));
if (!args.timeline) { console.error('need --timeline'); process.exit(2); }
const tl = JSON.parse(fs.readFileSync(args.timeline, 'utf8'));
// style.people = "3d" (owner 2026-12-15, every new episode): the same command, the same files, drawn by the 3D builder (kit3d/chapter.mjs). --2d = this shot has no 3D room
if (tl.style && tl.style.people === '3d' && !args['2d']) {
  const { spawnSync } = await import('node:child_process'), f = tl.fps || 30, a = [path.join(here, '..', 'kit3d', 'chapter.mjs'), args.timeline];
  for (const k of ['stills', 'stills-dir', 'out', 'scale', 'crf']) if (args[k] != null) a.push('--' + k, String(args[k])); if (args.stills && !args['stills-dir']) a.push('--stills-dir', 'stills'); if (args.fresh) a.push('--fresh');
  for (const k of ['from', 'to']) if (args[k] != null) a.push('--' + k, String(args[k] / f));
  process.exit(spawnSync(process.execPath, a, { stdio: 'inherit' }).status ?? 1);
}
const scale = parseFloat(args.scale || '1');
const W = Math.round((tl.width || 1920) * scale / 2) * 2, H = Math.round((tl.height || 1080) * scale / 2) * 2;
const fps = tl.fps || 30;
const total = Math.round((tl.duration || 0) * fps);
const from = parseInt(args.from || '0'), to = parseInt(args.to || String(total));
const { chromium } = await loadPlaywright();
const playerUrl = pathToFileURL(path.join(here, 'player.html')).href;

async function openPage(browser) {
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  page.on('pageerror', e => console.error('[page error]', e.message));
  page.on('console', m => { if (m.type() === 'error') console.error('[console]', m.text()); });
  await page.goto(playerUrl);
  await page.waitForFunction('window.UNBOUND_READY === true');
  await page.evaluate(async (t) => { await document.fonts.ready; await window.loadTimeline(t); }, Object.assign({}, tl, { width: W, height: H }));
  if (scale !== 1) await page.evaluate((s) => { /* scaled preview: world coordinates scale with H automatically */ }, scale);
  // warm-up: paint one throwaway frame so large pictures are decoded and on the GPU before the first real frame
  if (tl.images && Object.keys(tl.images).length) { await page.evaluate((fr) => window.renderFrame(fr), Math.min(from, Math.max(0, total - 1))); await page.screenshot({ type: 'jpeg', quality: 10 }); }
  return page;
}

// video packing: --enc qsv (or RENDER_ENC=qsv) packs on the Intel graphics chip (2026-12-14 action test: 2.8x faster
// than x264 and frees the processor for drawing); default stays x264 until the owner approves the switch
const ENC_NAME = String(args.enc || process.env.RENDER_ENC || 'x264');
const ENC = ENC_NAME === 'qsv'
  ? ['-c:v', 'h264_qsv', '-preset', 'veryfast', '-global_quality', String(args.q || '18'), '-pix_fmt', 'nv12']
  : ['-c:v', 'libx264', '-preset', args.preset || 'veryfast', '-crf', args.crf || '17', '-pix_fmt', 'yuv420p'];

async function renderRange(browser, a, b, outFile) {
  const page = await openPage(browser);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
    ...ENC, '-r', String(fps), outFile], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  // HyperFrames capture (packages/engine/src/services/screenshotService.ts, Apache-2.0): one direct CDP screenshot,
  // no rAF wait and no Playwright screenshot overhead. --capture legacy keeps the old path (double rAF + page.screenshot).
  const cdp = args.capture === 'legacy' ? null : await page.context().newCDPSession(page);
  let lastBuf = null, dedup = 0;
  for (let f = a; f < b; f++) {
    let buf;
    if (cdp) {
      const info = await page.evaluate((fr) => window.renderFrame(fr), f);
      if (info && info.same && lastBuf) { buf = lastBuf; dedup++; }
      else {
        const r = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 92, optimizeForSpeed: true, fromSurface: true, captureBeyondViewport: false });
        buf = Buffer.from(r.data, 'base64');
      }
      lastBuf = buf;
    } else {
      await page.evaluate((fr) => { window.renderFrame(fr); return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); }, f);
      buf = await page.screenshot({ type: 'jpeg', quality: 92 });
    }
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if ((f - a) % 150 === 0 && f > a) { const r = (f - a) / ((Date.now() - t0) / 1000);   // pipeline fix 13: an ETA in the log
      process.stderr.write(`  frames ${f - a}/${b - a} (${r.toFixed(1)} fps, ${Math.round(100 * (f - a) / (b - a))}%, about ${Math.ceil((b - f) / r / 60)} min left, ends ~${new Date(Date.now() + (b - f) / r * 1000).toTimeString().slice(0, 5)})\n`); }
  }
  if (dedup) process.stderr.write(`  ${dedup} unchanged frames reused
`);
  ff.stdin.end();
  await new Promise((res, rej) => ff.on('close', c => c === 0 ? res() : rej(new Error('ffmpeg exited ' + c))));
  await page.close();
}

const gpuArgs = args.gpu ? ['--use-angle=d3d11', '--enable-gpu-rasterization', '--ignore-gpu-blocklist'] : [];
const browser = await chromium.launch({ args: ['--disable-gpu-vsync', '--font-render-hinting=none',
  // HyperFrames browserManager.ts: no throttled worker tabs, exact colours
  '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--force-color-profile=srgb', '--disable-lcd-text', ...gpuArgs], ...(args.gpu ? { channel: 'chromium', headless: true } : {}) });
try {
  if (args.stills) {
    const dir = args['stills-dir'] || 'stills'; fs.mkdirSync(dir, { recursive: true });
    const page = await openPage(browser);
    const frames = String(args.stills).split(',').map(Number);
    await page.evaluate(() => { window.__NOBLINK = true; });  // stills (board, contact sheets) never land mid-blink
    for (const f of frames) { const info = await page.evaluate((fr) => { const i = window.renderFrame(fr); return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(i)))); }, f); await page.screenshot({ path: path.join(dir, `f${String(f).padStart(6, '0')}.png`) }); }
    console.log(JSON.stringify({ stills: frames.length, dir }));
  } else {
    if (!args.out) throw new Error('need --out');
    const workers = Math.max(1, Math.min(parseInt(args.workers || String(Math.max(1, Math.floor(os.cpus().length / 2)))), 8));
    const n = to - from; const per = Math.ceil(n / workers);
    const parts = [];
    const tmpDir = args.out + '.parts'; fs.mkdirSync(tmpDir, { recursive: true });
    const jobs = [];
    for (let i = 0; i < workers; i++) { const a = from + i * per, b = Math.min(to, a + per); if (a >= b) break; const pf = path.join(tmpDir, `p${i}.mp4`); parts.push(pf); jobs.push(renderRange(browser, a, b, pf)); }
    const t0 = Date.now();
    await Promise.all(jobs);
    const list = path.join(tmpDir, 'list.txt'); fs.writeFileSync(list, parts.map(p => `file '${path.resolve(p)}'`).join('\n'));
    await new Promise((res, rej) => spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', args.out], { stdio: 'inherit' }).on('close', c => c === 0 ? res() : rej(new Error('concat failed'))));
    fs.rmSync(tmpDir, { recursive: true, force: true });
    console.log(JSON.stringify({ out: args.out, frames: n, seconds: ((Date.now() - t0) / 1000).toFixed(1), workers }));
  }
} finally { await browser.close(); }
