// opens one of our 3D pages on the graphics chip and records it: shared by kit3d/run.mjs (any page) and kit3d/chapter.mjs (whole chapters)
import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { fileURLToPath, pathToFileURL } from 'node:url'; import { mark, markOf } from './reuse.mjs';
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'); const W3D = path.join(ROOT, 'locations', 'w3d');
export const MIKO_PLUS = '\nexport const housePastel = k => pastel(k, false);\nexport const houseState = () => ST;\nexport const houseTarget = () => deepen(ST.outN ? Object.assign({}, OUT_NIGHT, { C: TARGET.night.C }) : ST.night ? TARGET.night : ST.out ? OUT_DAY : TARGET.day, ST.deep);\n';      // added to miko.js when it is served (tools/room3d.mjs uses the same lines)
export async function browser() { const { chromium } = await import(pathToFileURL(path.join(ROOT, 'engine/node_modules/playwright/index.mjs')).href);
  return chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu-rasterization', '--ignore-gpu-blocklist', '--disable-gpu-vsync', '--force-color-profile=srgb', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--unsafely-treat-insecure-origin-as-secure=http://local'] }); }
const ME = fileURLToPath(import.meta.url), MINE = mark(ME), SNAP = new Map();
/** a timeline is read once: what was read first is what every page of this run draws, also when the file is written again meanwhile */
export const snap = f => { const k = path.resolve(f); if (!SNAP.has(k)) SNAP.set(k, fs.readFileSync(k)); return SNAP.get(k); };
/** http://local/x = a file next to the page; kit3d/, assets/, engine/, w3d/, three/ = the shared ones; extra = { 'timeline.json': path } */
export async function open(b, PAGE, q = '', extra = {}, size = [1920, 1080]) {
  const T = path.dirname(PAGE), page = await b.newPage({ viewport: { width: size[0], height: size[1] } }); page.setDefaultTimeout(0); page.files = new Map([[ME, MINE]]);      // every file this page opened, with the mark of what it READ then (kit3d/reuse.mjs): a file edited while the shots are drawn no longer counts as the new one (2026-12-16)
 
  page.on('console', m => { if (['error', 'warning'].includes(m.type())) console.error('PAGE:', m.text().slice(0, 900)); });
  let broke; page.dead = new Promise((_, no) => { broke = no; }); page.dead.catch(() => {}); page.on('pageerror', e => { console.error('PAGE ERROR:', e.message, (e.stack || '').split('\n').slice(1, 3).join(' ')); broke(new Error('the page broke: ' + e.message)); });   // a broken page stops at once, not after 3 minutes
  await page.route('http://local/**', r => {
    const p = decodeURIComponent(new URL(r.request().url()).pathname.slice(1));
    const f = extra[p] || (/^three(-mesh-bvh)?\//.test(p) ? path.join(W3D, 'node_modules', p) : /^(engine|kit3d|assets)\//.test(p) ? path.join(ROOT, p) : p.startsWith('root/') ? path.join(ROOT, p.slice(5)) : p.startsWith('w3d/') ? path.join(W3D, p.slice(4)) : path.join(T, p)); const note = m => { const k = path.resolve(f); if (!extra[p] && !page.files.has(k)) page.files.set(k, m); };
    if (/^w3d\/rooms\//.test(p) && !fs.existsSync(f) && fs.existsSync(path.join(ROOT, 'kit3d', p.slice(4)))) return note(0), r.fulfill({ body: `export { default } from 'http://local/kit3d/${p.slice(4)}';`, contentType: 'text/javascript' });      // "@name" of a short-list room (kit3d/rooms)
    if (!fs.existsSync(f)) return note(0), r.fulfill({ status: 404, body: 'missing ' + p });
    let body = p === 'timeline.json' && extra[p] ? snap(f) : fs.readFileSync(f); note(markOf(body));
    if (p === 'w3d/miko.js') body = body.toString('utf8') + MIKO_PLUS;      // lets the fast finish read the room's measured colours
    const type = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json' }[path.extname(f)] || 'application/octet-stream';
    r.fulfill({ body, contentType: type }); });
  await page.goto('http://local/' + encodeURIComponent(path.basename(PAGE)) + '?' + q);
  await Promise.race([page.dead, page.waitForFunction('window.READY===true', null, { timeout: 240000 })]); return page; }
/** the video straight from the graphics chip: no picture files, no screenshots. frames from..to-1; o: { audio, qp, force (shot), crf } */
export async function record(page, out, from, to, o = {}) {
  const snd = o.audio ? ['-i', path.resolve(o.audio), '-map', '0:v', '-map', '1:a', '-af', 'apad', '-c:a', 'aac', '-b:a', '192k'] : [];
  // the chip's recording goes straight into the final file (30 frames a second counted by frame number, TV colour range)
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'h264', '-framerate', '30', '-i', '-', ...snd, '-vf', 'setpts=N/(30*TB),scale=in_range=pc:out_range=tv,format=yuv420p', '-r', '30', '-c:v', 'libx264', '-preset', o.preset || 'veryfast', '-crf', String(o.crf || 14), '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-t', String((to - from) / 30), '-movflags', '+faststart', path.resolve(out)], { stdio: ['pipe', 'inherit', 'inherit'] });
  page.sink = ff; if (!page.hasSink) { page.hasSink = true; await page.exposeFunction('sendChunk', s => { page.sink.stdin.write(Buffer.from(s, 'base64')); }); }
  const t1 = Date.now();
  const info = await Promise.race([page.dead, page.evaluate(async ([from, to, Q, force]) => {
    const cv = document.querySelector('body > canvas:last-of-type'), base = { codec: 'avc1.640033', width: cv.width, height: cv.height, framerate: 30, bitrate: 60e6, bitrateMode: Q ? 'quantizer' : 'constant', latencyMode: 'quality', avc: { format: 'annexb' } };
    let hw = 'prefer-hardware'; if (!(await VideoEncoder.isConfigSupported({ ...base, hardwareAcceleration: hw })).supported) hw = 'prefer-software'; if (Q) { delete base.bitrate; if (!(await VideoEncoder.isConfigSupported({ ...base, hardwareAcceleration: hw })).supported) { Q = 0; base.bitrateMode = 'constant'; base.bitrate = 60e6; } }      // 2026-12-15: asked for 60 Mbit/s the chip gave 4.4 and blurred fine lines; a fixed quality (quantizer) is kept as asked
   
    let chain = Promise.resolve(), err = null, bytes = 0; const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); };
    const enc = new VideoEncoder({ output: c => { const u = new Uint8Array(c.byteLength); c.copyTo(u); bytes += u.length; chain = chain.then(() => sendChunk(b64(u))); }, error: e => { err = e; } });
    enc.configure({ ...base, hardwareAcceleration: hw });
    for (let f = from; f < to; f++) { const w = renderFrame(f, force == null ? undefined : force); if (w && w.then) await w; const v = new VideoFrame(cv, { timestamp: Math.round(f * 1e6 / 30), duration: 33333 }); enc.encode(v, Object.assign({ keyFrame: (f - from) % 30 === 0 }, Q ? { avc: { quantizer: Q } } : {})); v.close(); while (enc.encodeQueueSize > 2) await new Promise(r => setTimeout(r, 1)); if (f % 10 === 0) await new Promise(r => setTimeout(r, 0)); if (err) throw err; }
    await enc.flush(); await chain; enc.close(); return { hw, MB: +(bytes / 1e6).toFixed(1), frames: to - from }; }, [from, to, +(o.qp != null ? o.qp : (o.crf || 14) > 20 ? 25 : 20), o.force == null ? null : o.force])]);
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); return { ...info, sec: (Date.now() - t1) / 1000 };
}
