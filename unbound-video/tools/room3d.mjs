// node tools/room3d.mjs <room> [outDir]
// Renders a 3D-room background (locations/w3d/rooms/<room>.js) in headless Chromium (the graphics chip; ROOM_GPU=0 = SwiftShader software) and writes
//   <outDir>/plate.jpg          the background picture (4800x2700, covers the frame with 25% overscan)
//   <outDir>/occ_<id>.png       a cut-out of each piece of furniture, drawn over people standing behind it
//   <outDir>/room.json          the stage map: projection, floor, doors, furniture footprints, marks, occluders
// Default outDir: assets/library/rooms/<room>/  (use in an episode as  "set": "@classroom"  or  {"room": "classroom"}).
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL, fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const W3D = path.join(ROOT, 'locations', 'w3d');
const room = process.argv[2]; if (!room) { console.log('usage: node tools/room3d.mjs <room>[@left|@right] [outDir]'); process.exit(2); }
// <room>@left / <room>@right (owner 2026-12-11): the angled (Miko three-quarter) view of the room, its own folder
const [roomFile, view] = room.split('@');
const outDir = process.argv[3] || path.join(ROOT, 'assets', 'library', 'rooms', room); fs.mkdirSync(outDir, { recursive: true });
// shared-piece check (owner 2026-12-12 "fix it in the builder so it never makes these mistakes again"): rows of houses come
// from miko.terrace (flat or hill, any direction) and cars from miko.car (the rounded Miko car). A place that writes about
// houses / cars but builds its own gets a FAIL line here, before anything is drawn.
{ const own = path.join(W3D, 'rooms', roomFile + '.js'), src = fs.readFileSync(fs.existsSync(own) ? own : path.join(ROOT, 'kit3d', 'rooms', roomFile + '.js'), 'utf8'), code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, ''), bad = [];
  const onBase = /import\s*\{[^}]*\bbuild\s+as\s+\w+[^}]*\}\s*from\s*'\.\/\w+\.js'/.test(code);   // built on another place (garage_street on street): its houses come from there
  if (/\bhouses\b|terraced/i.test(src) && !onBase && !/\bterrace\s*\(/.test(code) && !/\.terrace\s*\(/.test(code)) bad.push('houses are hand-built: use miko.terrace (o.ry turns the row, o.ground steps it up a hill)');
  if (/\b(const|let|function)\s+car\b\s*(=|\()/.test(code) && !/mikoCar|miko\.car\b/.test(code)) bad.push('a car is hand-built: use miko.car (the rounded Miko car)');
  if (bad.length) { console.log(`${roomFile}: FAIL shared pieces - ${bad.join('; ')}`); process.exitCode = 1; } }
const { MIKO_PLUS } = await import(pathToFileURL(path.join(ROOT, 'kit3d/page.mjs')).href);
const { chromium } = await import(pathToFileURL(path.join(ROOT, 'engine', 'node_modules', 'playwright', 'index.mjs')).href);
// owner 2026-12-12: "from next time use 3" - a room build uses at most 3 of the PC's 4 threads (the browser it starts
// inherits this limit), so the PC stays usable. ROOM_CORES=n changes it.
if (process.platform === 'win32') { const n = Math.max(1, Math.min(+(process.env.ROOM_CORES || 3), 4)); try { (await import('node:child_process')).execSync(`powershell -NoProfile -Command "(Get-Process -Id ${process.pid}).ProcessorAffinity = ${(1 << n) - 1}"`, { stdio: 'ignore' }); } catch {} }
// graphics chip (owner 2026-12-12 "why is it taking so long"): the laptop's own graphics draw the room; ROOM_GPU=0 = the old
// software drawing (SwiftShader). Same picture within run-to-run shading noise (kitchen test: mean 0.3 of 255).
const b = await chromium.launch({ args: process.env.ROOM_GPU === '0' ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : ['--use-gl=angle', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
// every browser part that slipped the inherited limit (a test showed one at all 4 threads) gets it set directly
if (process.platform === 'win32') { const n = Math.max(1, Math.min(+(process.env.ROOM_CORES || 3), 4)); try { (await import('node:child_process')).execSync(`powershell -NoProfile -Command "$k=@(${process.pid}); $all=Get-CimInstance Win32_Process; for($i=0;$i -lt 4;$i++){ $k+=($all | Where-Object { $k -contains $_.ParentProcessId }).ProcessId; $k=$k | Select-Object -Unique }; $k | ForEach-Object { try { (Get-Process -Id $_ -ErrorAction Stop).ProcessorAffinity=${(1 << n) - 1} } catch {} }"`, { stdio: 'ignore' }); } catch {} }
p.on('console', x => console.log('page:', x.text())); let died; const dead = new Promise((_, no) => { died = no; }); dead.catch(() => {}); p.on('pageerror', e => { console.log('page error:', e.message); died(new Error(room + ': ' + e.message)); });   // a broken room stops at once, not after 3 minutes
await p.route('http://local/**', r => { const f = decodeURIComponent(new URL(r.request().url()).pathname.slice(1));
  if (f.startsWith('rooms/') && !fs.existsSync(path.join(W3D, f)) && fs.existsSync(path.join(ROOT, 'kit3d', f))) return r.fulfill({ body: `export { default } from 'http://local/kit3d/${f}';`, contentType: 'text/javascript' });   // a room written as a short list
  const fp = f.startsWith('w3d/') ? path.join(W3D, f.slice(4)) : /^(kit3d|assets|engine)\//.test(f) ? path.join(ROOT, f) : (f.endsWith('.html') || f === 'kit.js' || f === 'miko.js' || f === 'house_style.js' || f.startsWith('rooms/')) ? path.join(W3D, f) : f.startsWith('jsm/') ? path.join(W3D, 'node_modules/three/examples', f) : path.join(W3D, 'node_modules/three/build', f);
  if (/^w3d\/(miko|kit|house_style)\.js$/.test(f)) return r.fulfill({ body: `export * from 'http://local/${f.slice(4)}';`, contentType: 'text/javascript' });      // one kit in the page, not two copies that do not know each other
  if (f === 'miko.js') return r.fulfill({ body: fs.readFileSync(fp, 'utf8') + MIKO_PLUS, contentType: 'text/javascript' });
  if (!fs.existsSync(fp)) return r.fulfill({ status: 404, body: 'missing ' + f });
  r.fulfill({ body: fs.readFileSync(fp), contentType: f.endsWith('.html') ? 'text/html' : f.endsWith('.json') ? 'application/json' : /\.(glb|png|jpg)$/.test(f) ? 'application/octet-stream' : 'text/javascript' }); });
const t0 = Date.now();
const QUICK = process.argv.includes('--quick');   // quick look test: the picture only, half size, never into the library
if (QUICK && !process.argv[3]) { console.log('--quick needs an outDir'); process.exit(2); }
await p.goto('http://local/render.html?room=' + encodeURIComponent(roomFile) + (view ? '&view=' + view : '') + (QUICK ? '&quick=1' : '') + (process.env.RQ ? '&' + process.env.RQ : '')); await Promise.race([dead, p.waitForFunction('window.READY===true', null, { timeout: 180000 })]);
const res = await p.evaluate(() => window.render());
await b.close();
if (res.quick) { fs.writeFileSync(path.join(outDir, 'plate.jpg'), Buffer.from(res.plate.split(',')[1], 'base64')); console.log(room + ': quick ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s, fill ' + (res.fill * 100).toFixed(0) + '%'); process.exit(0); }
const save = (file, url) => fs.writeFileSync(path.join(outDir, file), Buffer.from(url.split(',')[1], 'base64'));
for (const f of fs.readdirSync(outDir)) if (/^(occ|spr)_.*\.png$|^plate_no_.*\.jpg$/.test(f)) fs.unlinkSync(path.join(outDir, f));
save('plate.jpg', res.plate);
const rel = (f) => `rooms/${room}/${f}`;
res.stage.plate.src = rel('plate.jpg');
res.stage.occluders = res.occluders.map(o => { save(`occ_${o.id}.png`, o.png); return { id: o.id, src: rel(`occ_${o.id}.png`), rect: o.rect, ySort: o.ySort }; });
// movable pieces: a whole sprite + a plate without the piece (use "hide": ["<id>"] on the set, and a "sprite" prop)
res.stage.sprites = {}; for (const s of res.sprites || []) { save(`spr_${s.id}.png`, s.png); save(`plate_no_${s.id}.jpg`, s.without);
  res.stage.sprites[s.id] = { src: rel(`spr_${s.id}.png`), plateWithout: rel(`plate_no_${s.id}.jpg`), rect: s.rect, feet: s.feet, ySort: s.ySort }; }
if (res.doorsOpen) { save('plate_doors_open.jpg', res.doorsOpen); res.stage.plateDoorsOpen = rel('plate_doors_open.jpg'); }   // someone walks in / out: the doors stand open
if (res.withoutAll) { save('plate_no_all.jpg', res.withoutAll); res.stage.plateNoMovables = rel('plate_no_all.jpg'); }
fs.writeFileSync(path.join(outDir, 'room.json'), JSON.stringify(res.stage, null, 1));
// fog check (owner 2026-12-07: "the classroom looks foggy"): lifted darks or a flat range read as haze
const T = res.stage.tone, fog = [];
if (T.p5 > 0.19) fog.push(`the darkest 5% is ${(T.p5 * 100).toFixed(0)}% grey (max 19%): shadows are lifted`);
if (T.p95 - T.p5 < 0.5) fog.push(`the tonal range is ${((T.p95 - T.p5) * 100).toFixed(0)}% (min 50%): flat`);
if (T.sat < 0.2) fog.push(`mean saturation ${(T.sat * 100).toFixed(0)}% (min 20%): washed out`);
console.log(`${room}: tone p5 ${(T.p5 * 100).toFixed(0)}%  p50 ${(T.p50 * 100).toFixed(0)}%  p95 ${(T.p95 * 100).toFixed(0)}%  saturation ${(T.sat * 100).toFixed(0)}%`);
if (fog.length) { console.log(`${room}: FAIL fog - ${fog.join('; ')}. Darken the kit's low toon steps or the hemisphere light, cut screen glows.`); process.exitCode = 1; }
// frame-edge cut (owner 2026-12-11, living-room test: a blocky armchair half out of the frame): a big piece of furniture
// (over 10% of the frame wide or 15% high) with more than 15% of it outside the frame reads as a lump; move it in or out
for (const o of res.stage.occluders || []) { const [x, y, w, h] = o.rect, out = Math.max(0, -x) + Math.max(0, x + w - 1920), outY = Math.max(0, y + h - 1080);
  if ((w > 192 || h > 162) && (out > 0.15 * w || outY > 0.15 * h)) console.log(`${room}: NOTE edge - ${o.id} is ${Math.round(100 * Math.max(out / w, outY / h))}% outside the frame (a cut-off lump): move it fully in or fully out`); }
// Miko recipe (owner 2026-12-11 "make it generic"): say whether the room is built with the Miko room kit (miko.js);
// episodes with style.look 'miko' warn on rooms that are not (scripts/unbound.py)
console.log(`${room}: recipe ${res.stage.recipe || 'none (not built with the Miko room kit, locations/w3d/miko.js)'}`);
if ((res.stage.floaters || []).length) { console.log(`${room}: FAIL structure - ${res.stage.floaters.length} floating solid(s), nothing holds them up (a seat with no legs, a lamp over a desk): ` +
  res.stage.floaters.map(f => `${f.in} at x ${f.at[0]} y ${f.at[1]} z ${f.at[2]} (${f.size.join('x')} m)`).join('; ') + '. Give it legs / a stand, or rest it on the surface below.'); process.exitCode = 1; }
if ((res.stage.unblocked || []).length) { console.log(`${room}: FAIL walk - ${res.stage.unblocked.length} solid(s) on the walkable floor are not furniture, so people walk through them: ` +
  res.stage.unblocked.map(u => `x ${u.at[0]}..${u.at[2]} z ${u.at[1]}..${u.at[3]} (${u.h} m tall)`).join('; ') + '. Build it with k.furniture(id, { occlude: false }, ...) so the stage map blocks it.'); process.exitCode = 1; }
console.log(`${room}: plate +${res.occluders.length} occluders + room.json -> ${outDir} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
