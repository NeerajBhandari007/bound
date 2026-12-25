// node tools/stagemap.mjs <engineDir>   (stdin: JSON list of set specs; stdout: JSON list of stage maps, null for none)
// The stage maps the engine uses (engine/lib/stage.js), for the Python planner: marks, doors, exits, room geometry.
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm';
const eng = process.argv[2];
const ctx = { console, Math, JSON, Object, Array, Number, String, Set, Map };
ctx.window = ctx; ctx.globalThis = ctx; vm.createContext(ctx);
for (const f of ['lib/util.js', 'lib/stage.js', 'lib/sets.js']) vm.runInContext(fs.readFileSync(path.join(eng, f), 'utf8'), ctx, { filename: f });
const specs = JSON.parse(fs.readFileSync(0, 'utf8') || '[]');
process.stdout.write(JSON.stringify(specs.map(s => { try { return ctx.Stage.of(s); } catch (e) { return { error: e.message }; } })));
