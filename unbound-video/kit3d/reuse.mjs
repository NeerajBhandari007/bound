// REUSE (2026-12-15): a shot that did not change is not drawn or measured again. Shared by chapter.mjs (pictures), camera.mjs (the camera's plan) and checktouch.mjs (touch numbers).
// 1 the same shot data and every file its page read is the same: kept, nothing is opened.
// 2 (2026-12-16) something changed, but every frame would get the same picture (kit3d/print.js fingerprint): the finished shot is kept. Only for pictures.
// 3 anything else, any doubt = drawn again.
// A file counts by what is IN it at the moment the page READ it: saving it again without a change throws nothing away, and a file edited while a shot is being drawn can never pass an old picture off as new.
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { fileURLToPath } from 'node:url';
const sha = x => createHash('sha1').update(typeof x === 'string' ? x : JSON.stringify(x)).digest('hex').slice(0, 20), SOUND = ['sfx', 'ambience', 'ambienceDb'], NOTES = ['shots', 'problems', 'musts', 'waive', 'pipeline', 'src', 'keepCam'];      // the same lists as scripts/unbound.py pic_key
/** the mark of a file's content (a Buffer already read, or read now); 0 = there is no such file */
export const markOf = body => 's:' + createHash('sha1').update(body).digest('hex').slice(0, 20); export const mark = f => { try { return markOf(fs.readFileSync(f)); } catch { return 0; } };
const now = new Map(), same = (f, m) => { if (!now.has(f)) { let s = 0; try { const q = fs.statSync(f); s = q.size + ':' + Math.round(q.mtimeMs); } catch { } now.set(f, { stat: s, c: s === 0 ? 0 : null }); } const n = now.get(f); if (typeof m === 'string' && !m.startsWith('s:')) return n.stat === m; /* a mark from before 2026-12-16: size and date */ if (n.c === null) n.c = mark(f); return n.c === m; };
/** the files that turn the fingerprint's numbers into a picture: one of them changed = every picture is drawn again */
export const DRAWS = /[\\/](kit3d[\\/](fast3d|onlychanged|stage3d|mirror|print)\.js|kit3d[\\/]page\.mjs|kit3d[\\/]chapter\.html|w3d[\\/]miko\.js|node_modules[\\/]three[\\/].*|engine[\\/]fonts.*)$/;
const HOME = path.dirname(fileURLToPath(import.meta.url)), ours = o => o.files.some(([p]) => path.dirname(p) === HOME);      // a test copy of the builder never takes the live builder's pictures, nor the other way round
const NAME = /^([a-z]+)_(\d{3})_([0-9a-f]{20})(\.old)?\.(json|mp4)$/;
export function reuse(TL, dir, kind) {
  const S = TL.shots, all = Object.fromEntries(Object.entries(TL).filter(([k]) => !NOTES.includes(k))), drawn = s => s && Object.fromEntries(Object.entries(s).filter(([k]) => !SOUND.includes(k))), base = sha(all);
  const talk = who => S.flatMap(s => (s.actors || []).filter(a => who.has(a.who) && Array.isArray(a.talk)).map(a => [s.start, a.who, a.talk]));      // small life (blinks, breath) follows everything this person says in the chapter
  const used = new Set(), at = (i, k) => path.join(dir, `${kind}_${String(i).padStart(3, '0')}_${k}`), read = n => { try { return JSON.parse(fs.readFileSync(n, 'utf8')); } catch { return null; } }; let kept = 0, fresh = 0, alike = 0, shelf = null;
  return {
    key: (i, extra) => sha([base, i, drawn(S[i]), S[i + 1] ? [S[i + 1].start, S[i + 1].transition] : null, talk(new Set((S[i].actors || []).map(a => a.who))), extra]),
    /** the saved file (or data) for this shot, or null. The version before the last one is kept too: a change that is taken back costs nothing */
    get(i, k, ext) { const f = at(i, k); used.add(path.basename(f)); for (const g of [f, f + '.old']) { if (ext && !fs.existsSync(g + ext)) continue; const o = read(g + '.json'); if (!o || !o.files.length || !ours(o) || o.files.some(([p, m]) => !same(p, m))) continue; kept++; return ext ? g + ext : o.data; } fresh++; return null; },
    /** where a new result goes; the one that is there now steps back */
    file(i, k, ext) { fs.mkdirSync(dir, { recursive: true }); const f = at(i, k); if (fs.existsSync(f + '.json')) for (const e of [ext, '.json']) if (fs.existsSync(f + e)) fs.renameSync(f + e, f + '.old' + e); return f + ext; },
    /** files = the page's own list, each with the mark of what it READ */
    put(i, k, files, data) { fs.mkdirSync(dir, { recursive: true }); if (!(files instanceof Map)) throw new Error('reuse.put needs the files with their marks (page.files)'); fs.writeFileSync(at(i, k) + '.json', JSON.stringify({ files: [...files], data })); },
    /** finished pictures of exactly these frames, whatever shot data or builder files they were made with; the drawing files must be the same */
    like(want) { if (!shelf) shelf = !fs.existsSync(dir) ? [] : fs.readdirSync(dir).filter(f => NAME.test(f) && f.startsWith(kind + '_') && f.endsWith('.json')).map(f => ({ f: path.join(dir, f.slice(0, -5)), o: read(path.join(dir, f)) })).filter(x => x.o && ours(x.o) && x.o.data && x.o.data.print && fs.existsSync(x.f + '.mp4')); const w = JSON.stringify(want); return shelf.filter(x => JSON.stringify(x.o.data.want) === w && x.o.files.every(([p, m]) => !DRAWS.test(p) || same(p, m))); },
    /** a finished picture whose fingerprint is the same becomes this shot's picture */
    adopt(x, i, k, files) { const f = at(i, k), tmp = f + '.new'; fs.copyFileSync(x.f + '.mp4', tmp); this.file(i, k, '.mp4'); fs.renameSync(tmp, f + '.mp4'); this.put(i, k, files, x.o.data); alike++; fresh--; return f + '.mp4'; },
    /** older versions go, one step back stays: only files this module wrote, only for the shots of this run */
    tidy(shots) { if (!fs.existsSync(dir)) return; const mine = new Set(shots.map(i => String(i).padStart(3, '0'))), old = new Map(); for (const f of fs.readdirSync(dir)) { const m = f.match(NAME); if (!m || m[1] !== kind || !(mine.has(m[2]) || +m[2] >= S.length)) continue; const b = `${m[1]}_${m[2]}_${m[3]}`; if (used.has(b)) continue; if (!old.has(m[2])) old.set(m[2], new Map()); const g = old.get(m[2]); if (!g.has(b)) g.set(b, { t: 0, L: [] }); const e = g.get(b); e.t = Math.max(e.t, fs.statSync(path.join(dir, f)).mtimeMs); e.L.push(f); }
      for (const [n, g] of old) [...g.values()].sort((a, b) => b.t - a.t).slice(+n >= S.length ? 0 : 1).forEach(e => e.L.forEach(f => fs.unlinkSync(path.join(dir, f)))); },
    said: () => `${kept} reused, ${alike ? alike + ' kept (a file changed, the picture did not), ' : ''}${fresh} new` }; }
