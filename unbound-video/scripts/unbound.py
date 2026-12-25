#!/usr/bin/env python3
"""Unbound production pipeline.

One command per stage; every stage reads/writes files inside the episode folder, so any
stage can be re-run on its own after an edit.

  python scripts/unbound.py doctor
  python scripts/unbound.py new <slug> --title "What If You Had Infinite IQ?"
  python scripts/unbound.py validate  episodes/<slug>
  python scripts/unbound.py voice     episodes/<slug> [--provider cast|elevenlabs|kokoro|own|draft] [--chapter c01]
  python scripts/unbound.py timeline  episodes/<slug>
  python scripts/unbound.py storyboard episodes/<slug> [--chapter c01]
  python scripts/unbound.py sfx       episodes/<slug>
  python scripts/unbound.py render    episodes/<slug> [--chapter c01] [--workers 6]
  python scripts/unbound.py mix       episodes/<slug>
  python scripts/unbound.py assemble  episodes/<slug>
  python scripts/unbound.py shorts    episodes/<slug>
  python scripts/unbound.py thumb     episodes/<slug>
  python scripts/unbound.py meta      episodes/<slug>
  python scripts/unbound.py qa        episodes/<slug>
  python scripts/unbound.py all       episodes/<slug>   (timeline -> sfx -> render -> mix -> assemble -> shorts -> meta -> qa)
  (thumb and captions are optional extras, off by default)
"""
import argparse, base64, copy, difflib, glob, hashlib, json, math, os, pathlib, re, shutil, subprocess, sys, time, urllib.request, urllib.error

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ENGINE = os.path.join(ROOT, 'engine')
ASSETS = os.path.join(ROOT, 'assets')
BRAND_PATH = os.path.join(ROOT, 'config', 'brand.json')

# ---------------------------------------------------------------- helpers
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'gates'))
import run as G  # noqa: E402  the gates (scripts/gates/)

def log(*a):
    print('[unbound]', *a, flush=True)

def die(msg):
    print('[unbound] ERROR:', msg, file=sys.stderr, flush=True)
    sys.exit(1)

def load_json(p):
    with open(p, encoding='utf-8') as f:
        return json.load(f)

def save_json(p, obj):
    os.makedirs(os.path.dirname(p) or '.', exist_ok=True)
    with open(p, 'w', encoding='utf-8') as f:
        json.dump(obj, f, ensure_ascii=False, indent=1)

def run(cmd, **kw):
    r = subprocess.run(cmd, **kw)
    if r.returncode != 0:
        die('command failed: ' + ' '.join(str(c) for c in cmd))
    return r

def ffmpeg_eta(cmd, total_s, label, every=60):
    """run ffmpeg printing progress with an ETA (pipeline fix 13: "ETAs kept slipping" on the 30-min master)"""
    import time
    p = subprocess.Popen(cmd[:1] + ['-progress', 'pipe:1', '-nostats'] + cmd[1:], stdout=subprocess.PIPE, text=True)
    t0 = last = time.time()
    for line in p.stdout:
        if line.startswith('out_time_us=') and line.strip()[12:].isdigit() and time.time() - last >= every:
            last = time.time(); done = int(line.strip()[12:]) / 1e6
            if done > 1:
                rate = done / (last - t0); left = (total_s - done) / max(rate, 1e-6)
                log(f'{label}: {100 * done / total_s:.0f}%  about {left / 60:.0f} min left (ends ~{time.strftime("%H:%M", time.localtime(last + left))})')
    if p.wait() != 0:
        die('command failed: ' + ' '.join(str(c) for c in cmd))


def ffprobe_duration(p):
    r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', p], capture_output=True, text=True)
    try:
        return float(r.stdout.strip())
    except ValueError:
        die('cannot read duration of ' + p)

def load_env():
    """Read KEY=VALUE lines from .env at the project root (never printed)."""
    p = os.path.join(ROOT, '.env')
    if os.path.exists(p):
        for line in open(p, encoding='utf-8'):
            line = line.strip()
            if line and not line.startswith('#') and '=' in line:
                k, v = line.split('=', 1)
                os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))

def brand():
    return load_json(BRAND_PATH) if os.path.exists(BRAND_PATH) else {}

def episode(ep_dir):
    p = os.path.join(ep_dir, 'episode.json')
    if not os.path.exists(p):
        die('no episode.json in ' + ep_dir)
    return load_json(p)

def chapters_of(ep, only=None):
    chs = ep.get('chapters', [])
    if only:
        chs = [c for c in chs if c['id'] == only]
        if not chs:
            die('no chapter ' + only)
    return chs

NORM_RE = re.compile(r"[^a-z0-9$%']+")
def norm(w):
    return NORM_RE.sub('', w.lower().replace('’', "'"))

def tokens(text):
    return [t for t in (norm(x) for x in re.split(r'\s+', clean_narration(text))) if t]

# Dialogue in narration: {who}"quoted line" is said by who's voice (a cast name with "voice": "<role>", or a role
# name from brand voice.cast such as female1). The {who} tag is never read aloud; everything else is the narrator.
TAG_RE = re.compile(r'\{(\w+)\}\s*')
LINE_RE = re.compile(r'\{(\w+)\}\s*(["“][^"”]*["”][.,!?;:]*)')
# {pause 1.3}: that many seconds of silence in the voice track (a crash, a held beat). Never read aloud; `fit` keeps it.
PAUSE_RE = re.compile(r'\{pause\s+(\d+(?:\.\d+)?)\}\s*')
def clean_narration(text):
    return TAG_RE.sub('', PAUSE_RE.sub('', text or ''))

def split_lines(text):
    """narration -> [(tag or None, text)] in order; None = narrator; ('__pause__', seconds) for {pause N}."""
    out = []
    parts = PAUSE_RE.split(text or '')
    for k, part in enumerate(parts):
        if k % 2:
            out.append(('__pause__', float(part)))
        else:
            out += _split_said(part)
    return out

def _split_said(text):
    out, pos = [], 0
    for m in LINE_RE.finditer(text):
        pre = text[pos:m.start()].strip()
        if pre:
            out.append((None, clean_narration(pre)))
        out.append((m.group(1), m.group(2).strip())); pos = m.end()
    rest = text[pos:].strip()
    if rest:
        out.append((None, clean_narration(rest)))
    return out

def voice_role(tag, vcast, cast):
    """Speaker tag -> role name in brand voice.cast (None = narrator). Returns (role, error)."""
    if tag is None:
        return 'narrator', None
    if tag in vcast:
        return tag, None
    role = (cast.get(tag) or {}).get('voice')
    if not role:
        return None, f'{{{tag}}}: give cast "{tag}" a "voice" (one of {", ".join(k for k in vcast if not k.startswith("_"))})'
    if role not in vcast:
        return None, f'{{{tag}}}: voice "{role}" is not in brand voice.cast'
    return role, None

# ---------------------------------------------------------------- doctor
def cmd_doctor(a):
    ok = True
    def chk(name, cond, fix):
        nonlocal ok
        print(('  OK   ' if cond else '  MISSING ') + name + ('' if cond else '  ->  ' + fix))
        ok = ok and cond
    chk('ffmpeg', shutil.which('ffmpeg') is not None, 'install FFmpeg (see references/setup.md)')
    chk('ffprobe', shutil.which('ffprobe') is not None, 'comes with FFmpeg')
    chk('node', shutil.which('node') is not None, 'install Node.js 18+')
    pw = os.path.exists(os.path.join(ENGINE, 'node_modules', 'playwright')) or bool(os.environ.get('PLAYWRIGHT_MODULE')) or os.path.exists('/opt/npm-tools/node_modules/playwright')
    chk('playwright (engine/node_modules)', pw, 'cd engine && npm install && npx playwright install chromium')
    chk('fonts', os.path.exists(os.path.join(ENGINE, 'fonts', 'Display.ttf')), 'engine/fonts/Display.ttf missing')
    chk('brand config', os.path.exists(BRAND_PATH), 'config/brand.json missing')
    try:
        import PIL  # noqa
        chk('python Pillow', True, '')
    except ImportError:
        chk('python Pillow', False, 'pip install pillow')
    load_env()
    b = brand(); prov = b.get('voice', {}).get('provider', 'own')
    print('  voice provider:', prov)
    if prov == 'elevenlabs':
        chk('ELEVENLABS_API_KEY in .env', bool(os.environ.get('ELEVENLABS_API_KEY')), 'add ELEVENLABS_API_KEY=... to .env')
        chk('voice_id in brand.json', bool(b.get('voice', {}).get('voice_id')), 'set voice.voice_id')
    if prov == 'cast':
        for role, sp in (b.get('voice', {}).get('cast') or {}).items():
            if not role.startswith('_') and not role.startswith('backup'):
                print(f'    {role}: {sp.get("engine")} {sp.get("voice")}')
        try:
            import edge_tts  # noqa
            chk('edge-tts', True, '')
        except ImportError:
            chk('edge-tts', False, 'pip install edge-tts')
    if prov in ('kokoro', 'cast'):
        try:
            import kokoro  # noqa
            chk('kokoro', True, '')
        except ImportError:
            chk('kokoro', False, 'pip install kokoro soundfile')
    if prov in ('own', 'kokoro', 'cast'):
        try:
            import faster_whisper  # noqa
            chk('faster-whisper (word timing)', True, '')
        except ImportError:
            chk('faster-whisper (word timing)', prov == 'kokoro', 'pip install faster-whisper')
    K3 = os.path.join(ROOT, 'kit3d'); k3 = lambda *p: os.path.exists(os.path.join(K3, *p))   # full 3D kit (references/full-3d.md)
    chk('3D kit: Mike, faces, moves', k3('mike3d.js') and k3('face2d.js') and os.path.exists(os.path.join(ASSETS, 'library', 'moves3d', 'quaternius.glb')), 'python -I kit3d/build_mike.py; python -I kit3d/build_face.py; moves: assets/library/moves3d/quaternius.glb')
    chk('3D kit: prop search + Sculta', k3('data', 'polyfork.json') and k3('data', 'sozai', 'index.sqlite') and k3('bin', 'sculta.exe'), 'see references/setup.md 5b')
    chk('3D kit: mouth times (Rhubarb)', k3('bin', 'rhubarb', 'rhubarb.exe') or bool(glob.glob(os.path.join(K3, 'bin', 'rhubarb', '**', 'rhubarb*'), recursive=True)), 'kit3d/bin/rhubarb is missing')
    n_sfx = len(glob.glob(os.path.join(ASSETS, 'sfx', '*.*')))
    n_mus = len([p for p in glob.glob(os.path.join(ASSETS, 'music', '**', '*.*'), recursive=True) if p.lower().endswith(('.mp3', '.wav', '.m4a', '.ogg', '.flac'))])
    print(f'  sfx library: {n_sfx} files   music library: {n_mus} files')
    print('READY' if ok else 'NOT READY')
    sys.exit(0 if ok else 1)

# ---------------------------------------------------------------- new
def cmd_new(a):
    slug = re.sub(r'[^a-z0-9-]+', '-', a.slug.lower()).strip('-')
    d = os.path.join(ROOT, 'episodes', slug)
    if os.path.exists(os.path.join(d, 'episode.json')) and not a.force:
        die(d + ' already exists (use --force)')
    for sub in ('audio', 'build', 'final'):
        os.makedirs(os.path.join(d, sub), exist_ok=True)
    tpl = load_json(os.path.join(ROOT, 'templates', 'episode.template.json'))
    tpl['title'] = a.title or tpl['title']
    tpl['slug'] = slug
    tpl['pipeline'] = 3   # pipeline 2 root-cause fixes + pipeline 3 shot cards (2026-12-09) for every new episode
    save_json(os.path.join(d, 'episode.json'), tpl)
    log('created', d)

# ---------------------------------------------------------------- validate
ACTIONS_JSON = os.path.join(ASSETS, 'library', 'moves3d', 'actions.json')
def action_moves():
    """The 3D action moves by name (kick, roll, powerBlast ...): one line each in actions.json, read by kit3d/actions.js too."""
    try:
        return load_json(ACTIONS_JSON)['actions']
    except (OSError, KeyError, ValueError):
        return {}

def ready_things():
    """the ready-made 3D pieces by file name (kit3d/props.py add): usable as a prop, held, standing or moving, in a 3D episode"""
    d = os.path.join(ASSETS, 'library', 'props3d')
    try:
        return {n for n, f in load_json(os.path.join(d, 'facts.json')).items() if f.get('size') and os.path.exists(os.path.join(d, n + '.glb'))}
    except (OSError, ValueError):
        return set()

def move_clips():
    """every clip of every move library as "library/Clip": usable as a pose as it is, before it has a line of its own"""
    import struct
    out = set()
    for lib, (file, _) in load_json(ACTIONS_JSON)['libs'].items():
        if not file.endswith('.glb'):
            out |= {lib + '/' + os.path.splitext(f)[0] for f in os.listdir(os.path.join(os.path.dirname(ACTIONS_JSON), file)) if f.endswith('.bvh')}
            continue
        with open(os.path.join(os.path.dirname(ACTIONS_JSON), file), 'rb') as f:
            f.read(12); n, _t = struct.unpack('<II', f.read(8)); out |= {lib + '/' + x['name'] for x in json.loads(f.read(n)).get('animations', [])}
    return out

def bad_pose(p, V, people3d, clips=[]):
    """None, or what is wrong with this pose name"""
    if people3d and '/' in p:
        if not clips:
            clips.append(move_clips())
        near = [c for c in clips[0] if p.split('/')[-1].lower()[:5] in c.lower()][:6]
        return None if p in clips[0] else f'no clip "{p}" in the move libraries' + (f' (near: {", ".join(sorted(near))})' if near else '')
    if p not in V['poses']:
        import difflib
        near = difflib.get_close_matches(p, V['poses'], 4, 0.5)
        return f'unknown pose "{p}"' + (f' (near: {", ".join(near)})' if near else '') + ('; a new move = kit3d/getmove.py "<words>"' if people3d else '')
    if not people3d and p in V['only3d']:
        return f'pose "{p}" exists only for 3D people (episode style "people": "3d")'
    return None


def engine_vocab():
    """Read the names the engine understands straight from the JS sources."""
    def names(path, pattern):
        s = open(os.path.join(ENGINE, path), encoding='utf-8').read()
        return set(re.findall(pattern, s))
    lib = 'lib/'
    sets_src = open(os.path.join(ENGINE, lib + 'sets.js'), encoding='utf-8').read()
    presets = set(re.findall(r'^\s{4}([a-z_]+): \{ time:', sets_src, re.M))
    elements = set(re.findall(r'^\s*E\.([A-Za-z]+) = ', sets_src, re.M))
    char_src = open(os.path.join(ENGINE, lib + 'character.js'), encoding='utf-8').read()
    pblock = char_src.split('const POSES = {', 1)[1].split('\n  };', 1)[0]
    poses = set(re.findall(r'(?:^|[\s,{])([a-zA-Z_]+): (?:P\(|\')', pblock, re.M))
    exprs = set(re.findall(r'^\s{4}([a-zA-Z_]+): X\(', char_src, re.M))
    for rig in ('dog.js',):   # rig-only poses (the dog's bark, wag, limp...): engine/lib/<rig>.js const DOG_POSES = [...]
        rp = os.path.join(ENGINE, lib + rig)
        if os.path.exists(rp):
            m = re.search(r"const [A-Z]+_POSES = \[([^\]]*)\]", open(rp, encoding='utf-8').read())
            poses |= set(re.findall(r"'([a-zA-Z_]+)'", m.group(1))) if m else set()
    only3d = set(action_moves()) - poses; poses |= only3d   # owner 2026-12-15: fight / power / any action by name (3D people)
    props_src = open(os.path.join(ENGINE, lib + 'props.js'), encoding='utf-8').read()
    dblock = props_src.split('const D = {', 1)[1].split('\n  };', 1)[0]
    fblock = props_src.split('const FX = {', 1)[1].split('\n  };', 1)[0]
    props = set(re.findall(r'^\s{4}([a-zA-Z]+): \(o', dblock, re.M))
    fx = set(re.findall(r'^\s{4}([a-zA-Z]+): \(o', fblock, re.M)) | {'shake', 'freeze', 'flash', 'tint'}
    try:
        fx3d = set(load_json(ACTIONS_JSON).get('effects', {})) - fx
    except (OSError, ValueError):
        fx3d = set()
    fx |= fx3d; only3d |= fx3d
    ready = ready_things() - props; props |= ready; only3d |= ready   # owner 2026-12-16: every ready-made 3D piece is a prop by its file name (kit3d/things.js)
    ov_src = open(os.path.join(ENGINE, lib + 'overlays.js'), encoding='utf-8').read()
    overlays = set(re.findall(r'^\s*O\.([a-z]+) = ', ov_src, re.M))
    overlays -= set(re.findall(r"^\s*O\.([a-z]+) = \([^)]*\) => '';", ov_src, re.M))   # a reserved stub draws nothing: not drawable (crush c01 2026-12-13, 'split' passed the show gate)
    pl = open(os.path.join(ENGINE, 'player.js'), encoding='utf-8').read()
    frames = set(re.findall(r'(\w+): \{ zoom:', pl))
    moves = set(m for m in re.findall(r'(\w+): \{ (?:z|x|y): \[', pl) if m) | {'static'}
    tr_src = open(os.path.join(ENGINE, lib + 'transitions.js'), encoding='utf-8').read()
    scene_tr = re.findall(r"^\s{4}([a-zA-Z]+): \{\s*$", tr_src, re.M)
    transitions = set(scene_tr) | {'cut', 'whip', 'fade', 'flash', 'zoom', 'iris', 'auto'}
    bubbles = set(re.findall(r"o\.kind === '([a-z]+)'", ov_src))   # picture bubbles the engine draws (memory, thought)
    return dict(only3d=only3d, presets=presets, elements=elements, poses=poses, exprs=exprs, props=props, fx=fx, overlays=overlays, frames=frames, moves=moves,
                transitions=transitions, scene_transitions=scene_tr, bubbles=bubbles, ready=ready)

def cmd_validate(a, quiet=False):
    ep = episode(a.ep); V = engine_vocab(); b = brand(); p3 = {**b.get('style', {}), **(ep.get('style') or {})}.get('people') == '3d'
    cast = dict(b.get('cast', {})); cast.update(ep.get('cast', {}))
    errs, warns = [], []
    words_total = 0
    last_tr = [None]
    for ch in ep.get('chapters', []):
        cid = ch.get('id', '?')
        if not ch.get('narration'):
            errs.append(f'{cid}: no narration')
        words_total += len(tokens(ch.get('narration', '')))
        shots = ch.get('shots', [])
        if not shots:
            errs.append(f'{cid}: no shots')
        ntoks = tokens(ch.get('narration', ''))
        for i, s in enumerate(shots):
            w = f'{cid} shot {i + 1}'
            st = s.get('set')
            loc, lerr = location_set(ep, st)
            if lerr:
                errs.append(f'{w}: {lerr}')
            if loc:
                for it in loc['spec']['items']:
                    if it.get('type') not in V['elements']:
                        errs.append(f'{w}: unknown set element "{it.get("type")}"')
                    if it.get('type') == 'image' and not find_image(a.ep, it.get('src') or ''):
                        errs.append(f'{w}: picture not found: {it.get("src")}')
                st = None
            if isinstance(st, str) and not st.startswith('@') and st not in V['presets']:
                errs.append(f'{w}: unknown set "{st}" (known: {", ".join(sorted(V["presets"]))})')
            if isinstance(st, dict):
                if st.get('preset') and st['preset'] not in V['presets']:
                    errs.append(f'{w}: unknown preset "{st["preset"]}"')
                for it in (st.get('items') or []) + (st.get('add') or []):
                    if it.get('type') not in V['elements']:
                        errs.append(f'{w}: unknown set element "{it.get("type")}"')
            if i > 0 and 'at' not in s:
                errs.append(f'{w}: needs "at" (a phrase from the narration, or "+seconds")')
            at = s.get('at')
            if isinstance(at, str) and not at.startswith('+'):
                tk = tokens(at)
                if not tk or not find_seq(ntoks, tk, 0)[0] >= 0:
                    errs.append(f'{w}: "at" phrase not in narration: "{at}"')
            for act in s.get('actors', []):
                if act.get('who') not in cast:
                    errs.append(f'{w}: actor who="{act.get("who")}" not in cast')
                if 'id' not in act:
                    act['id'] = act.get('who')
                p = act.get('pose')
                if isinstance(p, str) and bad_pose(p, V, p3):
                    errs.append(f'{w}: {bad_pose(p, V, p3)}')
                for k in act.get('poses', []):
                    if isinstance(k.get('pose'), str) and bad_pose(k['pose'], V, p3):
                        errs.append(f'{w}: {bad_pose(k["pose"], V, p3)}')
                f = act.get('face')
                if f and f not in V['exprs']:
                    errs.append(f'{w}: unknown face "{f}"')
                for k in act.get('faces', []):
                    if k.get('face') not in V['exprs']:
                        errs.append(f'{w}: unknown face "{k.get("face")}"')
                h = act.get('hold')
                hn = h if isinstance(h, str) else (h or {}).get('type')
                if hn and hn not in V['props']:
                    errs.append(f'{w}: unknown held prop "{hn}"')
                elif hn in V['only3d'] and not p3:
                    errs.append(f'{w}: held prop "{hn}" is a ready-made 3D piece (episode style "people": "3d")')
            for p in s.get('props', []):
                if p.get('type') not in V['props']:
                    errs.append(f'{w}: unknown prop "{p.get("type")}"')
                elif p.get('type') in V['only3d'] and not p3:
                    errs.append(f'{w}: prop "{p.get("type")}" is a ready-made 3D piece (episode style "people": "3d")')
            for f in s.get('fx', []):
                if f.get('type') not in V['fx']:
                    errs.append(f'{w}: unknown fx "{f.get("type")}"')
                elif f.get('type') in V['only3d'] and not p3:
                    errs.append(f'{w}: fx "{f.get("type")}" exists only in 3D (episode style "people": "3d")')
            for o in s.get('overlays', []):
                if o.get('type') not in V['overlays']:
                    errs.append(f'{w}: unknown overlay "{o.get("type")}"')
            cr = s.get('crowd')
            if cr:
                rk = (cr.get('react') or {}).get('kind')
                if rk and rk not in ('laugh', 'gasp', 'shock', 'cheer', 'point', 'boo', 'scared', 'awe', 'doubt', 'mixed'):
                    errs.append(f'{w}: unknown crowd reaction "{rk}"')
                for k in cr.get('base', []):
                    if k not in V['poses']:
                        errs.append(f'{w}: unknown crowd pose "{k}"')
            trn = s.get('transition')
            if trn and trn not in V['transitions']:
                errs.append(f'{w}: unknown transition "{trn}" (known: {", ".join(sorted(V["transitions"]))})')
            elif trn and trn not in ('cut', 'auto'):
                if trn == last_tr[0]:
                    warns.append(f'{w}: transition "{trn}" twice in a row; use another kind (or "auto")')
                last_tr[0] = trn
            cam = s.get('camera', {})
            if cam.get('frame') and cam['frame'] not in V['frames']:
                errs.append(f'{w}: unknown camera frame "{cam["frame"]}"')
            if cam.get('move') and cam['move'] not in V['moves']:
                errs.append(f'{w}: unknown camera move "{cam["move"]}"')
        # camera grammar lint: never frozen; vary shot sizes
        sizes = [(sh.get('camera') or {}).get('frame', 'ws') for sh in shots]
        for k in range(1, len(sizes)):
            if sizes[k] == sizes[k - 1] and (shots[k].get('set') == shots[k - 1].get('set')):
                warns.append(f'{cid} shot {k + 1}: same size ({sizes[k]}) and set as the shot before; change the size or angle')
        for k, sh in enumerate(shots):
            if (sh.get('camera') or {}).get('move') == 'static' and not p3:   # 3D: the camera stands still unless the action asks for a move (owner 2026-12-15)
                warns.append(f'{cid} shot {k + 1}: static camera; the frame should always move a little (drop "move" for auto)')
        if shots and len(ntoks) / max(1, len(shots)) > 22:
            warns.append(f'{cid}: only {len(shots)} shots for {len(ntoks)} words; aim for a new shot every 8-15 words')
    mins = words_total / 170.0
    # script spine: ends on a question for the comments; no stage directions read aloud
    chs_ = ep.get('chapters', [])
    if chs_ and not (chs_[-1].get('narration') or '').strip().endswith('?'):
        warns.append('the last line should be one open question for the comments ("Would you keep it?")')
    for ch in chs_:
        if re.search(r'\((?:beat|pause|sfx|music)[^)]*\)|\[[^\]]*\]', ch.get('narration') or '', re.I):
            errs.append(f'{ch.get("id")}: narration contains a stage direction in brackets; it would be read aloud')
        vcast_ = dict(b.get('voice', {}), **ep.get('voice', {})).get('cast') or {}
        cast_ = dict(b.get('cast', {})); cast_.update(ep.get('cast', {}))
        for tag in re.findall(r'\{(\w+)\}', ch.get('narration') or ''):
            if vcast_:
                _, e_ = voice_role(tag, vcast_, cast_)
                if e_:
                    errs.append(f'{ch.get("id")}: {e_}')
        if len(re.findall(r'\{\w+\}', ch.get('narration') or '')) != len(LINE_RE.findall(ch.get('narration') or '')):
            errs.append(f'{ch.get("id")}: a {{who}} tag must sit right before a quoted line: {{mom}}"Who ate the cake?"')
    ret_info = []
    if not errs:
        try:
            rw, ret_info = retention_check(estimate_chapters(ep, b))
            warns += [w + '  (estimated timing)' for w in rw]
        except Exception as ex:  # never block validation on the estimate
            warns.append(f'retention check skipped: {ex}')
    if not quiet:
        for e in errs:
            print('  ERROR', e)
        for w in warns:
            print('  warn ', w)
        for l in ret_info:
            print('  ' + l + '  (estimated)')
        print(f'  {len(ep.get("chapters", []))} chapters, {words_total} words, about {mins:.1f} min of narration')
        print('VALID' if not errs else f'{len(errs)} ERRORS')
    if errs:
        sys.exit(1)
    return True

# ---------------------------------------------------------------- word matching
def find_seq(toks, seq, start):
    """Find token sequence seq in toks at or after start. Exact first, then fuzzy."""
    n = len(seq)
    for i in range(start, len(toks) - n + 1):
        if toks[i:i + n] == seq:
            return i, 1.0
    best, bi = 0.0, -1
    for i in range(start, len(toks) - n + 1):
        r = difflib.SequenceMatcher(None, ' '.join(toks[i:i + n]), ' '.join(seq)).ratio()
        if r > best:
            best, bi = r, i
    return (bi, best) if best >= 0.72 else (-1, best)

# ---------------------------------------------------------------- voice
def chars_to_words(al):
    chars, st, en = al['characters'], al['character_start_times_seconds'], al['character_end_times_seconds']
    words, cur, cs, ce = [], '', None, None
    for c, s, e in zip(chars, st, en):
        if c.isspace():
            if cur:
                words.append({'w': cur, 's': round(cs, 3), 'e': round(ce, 3)})
            cur, cs = '', None
            continue
        if cs is None:
            cs = s
        cur += c; ce = e
    if cur:
        words.append({'w': cur, 's': round(cs, 3), 'e': round(ce, 3)})
    return words

def tts_elevenlabs(text, out_mp3, prev_text, next_text, vcfg):
    key = os.environ.get('ELEVENLABS_API_KEY')
    if not key:
        die('ELEVENLABS_API_KEY missing in .env')
    vid = vcfg.get('voice_id') or die('brand.json voice.voice_id missing')
    body = {'text': text, 'model_id': vcfg.get('model_id', 'eleven_multilingual_v2')}
    if vcfg.get('voice_settings'):
        body['voice_settings'] = vcfg['voice_settings']
    if prev_text:
        body['previous_text'] = prev_text[-600:]
    if next_text:
        body['next_text'] = next_text[:600]
    url = f'https://api.elevenlabs.io/v1/text-to-speech/{vid}/with-timestamps?output_format=' + vcfg.get('output_format', 'mp3_44100_128')
    req = urllib.request.Request(url, data=json.dumps(body).encode(), headers={'xi-api-key': key, 'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(req, timeout=300) as r:
            res = json.load(r)
    except urllib.error.HTTPError as e:
        die(f'ElevenLabs error {e.code}: {e.read()[:400]!r}')
    with open(out_mp3, 'wb') as f:
        f.write(base64.b64decode(res['audio_base64']))
    al = res.get('alignment') or res.get('normalized_alignment')
    return chars_to_words(al) if al else None

_KOKORO = {}
def tts_kokoro(text, out_wav, vcfg):
    try:
        from kokoro import KPipeline
        import soundfile as sf
        import numpy as np
    except ImportError:
        die('pip install kokoro soundfile  (and espeak-ng on Linux/Windows, see references/setup.md)')
    voice = vcfg.get('kokoro_voice', 'am_michael')
    pipe = _KOKORO.get(voice[0]) or _KOKORO.setdefault(voice[0], KPipeline(lang_code=voice[0]))   # loaded once, not once a line (2026-12-15)
    audio, words, offset = [], [], 0.0
    for res in pipe(text, voice=voice, speed=vcfg.get('speed', 1.0)):
        a = res.audio.numpy() if hasattr(res.audio, 'numpy') else res.audio
        for tk in (getattr(res, 'tokens', None) or []):
            if getattr(tk, 'start_ts', None) is not None and tk.text.strip() and re.search(r'\w', tk.text):
                words.append({'w': tk.text, 's': round(offset + tk.start_ts, 3), 'e': round(offset + (tk.end_ts or tk.start_ts + 0.2), 3)})
        audio.append(a)
        offset += len(a) / 24000.0
    sf.write(out_wav, np.concatenate(audio), 24000)
    return words or None

_WHISPER = []
def whisper_words(audio_path, lang='en'):
    try:
        from faster_whisper import WhisperModel
    except ImportError:
        die('pip install faster-whisper  (needed to time your own voice recording)')
    if not _WHISPER:
        _WHISPER.append(WhisperModel(os.environ.get('WHISPER_MODEL', 'small.en'), device='auto', compute_type='int8'))
    model = _WHISPER[0]
    segs, _ = model.transcribe(audio_path, word_timestamps=True, language=lang, vad_filter=True)
    out = []
    for s in segs:
        for w in s.words or []:
            out.append({'w': w.word.strip(), 's': round(w.start, 3), 'e': round(w.end, 3)})
    return out

def snap_words_to_script(words, script):
    """Replace recognised words with the script's spelling where they line up (keeps timings)."""
    st = re.split(r'\s+', script.strip())
    a = [norm(w['w']) for w in words]; b = [norm(x) for x in st]
    sm = difflib.SequenceMatcher(None, a, b, autojunk=False)
    out = []
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag in ('equal', 'replace') and (i2 - i1) == (j2 - j1):
            for k in range(i2 - i1):
                out.append(dict(words[i1 + k], w=st[j1 + k]))
        elif tag == 'replace' and i2 > i1 and j2 > j1:
            # 2026-12-09: "three hundred and sixty five" heard as "365", "thick inner" as "thickener": the script words
            # share the heard words' time span by length, so show rows that start on a number still find their time
            s0, e0 = words[i1]['s'], words[i2 - 1]['e']; ln = [max(len(norm(x)), 1) for x in st[j1:j2]]; tot = sum(ln); t = s0
            for k, x in enumerate(st[j1:j2]):
                d = (e0 - s0) * ln[k] / tot
                nw = dict(words[i1] if k == 0 else words[i2 - 1], w=x, s=round(t, 3), e=round(t + d, 3))
                if k < j2 - j1 - 1:
                    nw.pop('hold', None)
                out.append(nw); t += d
        else:
            out.extend(dict(w) for w in words[i1:i2])
    return out

def speakable(text):
    """What the voice is given to say (the captions keep the script's spelling). A shouted little word in capitals was read
    letter by letter: "OW" came out as O, W (owner 2026-12-16). It is written as a word with an exclamation mark."""
    return re.sub(r'\b(OW+|OUCH|AH+|OH+|UH|UGH|OOF|HEY|HA|NO|YES|WOW|AAH+|EEK|HUH|SHH)\b(?![\'’-])([.!?,"”]*)',
                  lambda m: m.group(1).capitalize() + (m.group(2) if re.match(r'[.!?,]', m.group(2)) else '!' + m.group(2)), text)

def tts_edge(text, out_wav, voice, rate='+0%', pitch='+0Hz'):
    """-> the word times the voice service itself gives (2026-12-15: exact, also on numbers, where Whisper was up to 0.5 s off,
    and no listening pass); None when it sends none (then Whisper listens as before)"""
    try:
        import asyncio, edge_tts
    except ImportError:
        die('pip install edge-tts')
    import inspect
    text = speakable(text); mp3 = out_wav[:-4] + '.mp3'
    kw = {'boundary': 'WordBoundary'} if 'boundary' in inspect.signature(edge_tts.Communicate.__init__).parameters else {}
    async def take():
        W = []
        with open(mp3, 'wb') as f:
            async for x in edge_tts.Communicate(text, voice, rate=rate, pitch=pitch, **kw).stream():
                if x['type'] == 'audio':
                    f.write(x['data'])
                elif x['type'] == 'WordBoundary':
                    W.append({'w': x['text'], 's': round(x['offset'] / 1e7, 3), 'e': round((x['offset'] + x['duration']) / 1e7, 3)})
        return W
    for k in range(5):  # the free service sometimes drops a request (ConnectionClosedBeforeAudio): wait and retry
        try: W = asyncio.run(take()); break
        except Exception as e:
            if k == 4: raise
            print('  edge-tts dropped, retrying:', type(e).__name__); import time; time.sleep(8 * (k + 1))
    run(['ffmpeg', '-y', '-loglevel', 'error', '-i', mp3, '-ar', '24000', '-ac', '1', out_wav]); os.remove(mp3)
    return W or None

def free_line(text, out_wav, what, make):
    """A line by a free voice is made once and kept in assets/voice_cache with its word times, as the paid ones are (2026-12-15:
    one changed word fetched and timed the whole chapter again). what = everything that changes the sound."""
    import hashlib, shutil
    cdir = os.path.join(ROOT, 'assets', 'voice_cache'); os.makedirs(cdir, exist_ok=True)
    h = hashlib.sha1(json.dumps([what, text], sort_keys=True).encode()).hexdigest()[:16]
    cw = os.path.join(cdir, f'free_{what[0]}_{h}.wav'); cj = cw[:-4] + '.words.json'
    if not (os.path.exists(cw) and os.path.exists(cj)):
        ww = make(out_wav); ww = ww or whisper_words(out_wav)
        shutil.copy(out_wav, cw); save_json(cj, ww)
    else:
        shutil.copy(cw, out_wav)
    return load_json(cj)

def tts_eleven_cast(text, out_wav, vcfg, spec):
    """A cast voice on ElevenLabs (owner 2026-12-07: Pike = voice ujcXHLWtGPYXnqBoMBgg). Cached per (model, voice,
    settings, text) in assets/voice_cache/ with its word timings, so a re-run never spends credits twice."""
    import hashlib, shutil
    cfg = dict(vcfg, voice_id=spec['voice'], model_id=spec.get('model', vcfg.get('model_id', 'eleven_multilingual_v2')))
    if spec.get('settings'):
        cfg['voice_settings'] = dict(vcfg.get('voice_settings') or {}, **spec['settings'])
    cdir = os.path.join(ROOT, 'assets', 'voice_cache'); os.makedirs(cdir, exist_ok=True)
    h = hashlib.sha1(json.dumps([cfg['model_id'], cfg['voice_id'], cfg.get('voice_settings'), text], sort_keys=True).encode()).hexdigest()[:16]
    cw = os.path.join(cdir, f'eleven_{spec["voice"][:8]}_{h}.wav'); cj = cw[:-4] + '.words.json'
    if not os.path.exists(cw):
        mp3 = cw[:-4] + '.mp3'
        ww = tts_elevenlabs(text, mp3, None, None, cfg)
        run(['ffmpeg', '-y', '-loglevel', 'error', '-i', mp3, '-ar', '24000', '-ac', '1', cw]); os.remove(mp3)
        json.dump(ww or [], open(cj, 'w', encoding='utf-8'))
    shutil.copy(cw, out_wav)
    ww = json.load(open(cj, encoding='utf-8')) if os.path.exists(cj) else []
    return ww or None


def tts_gemini(text, out_wav, spec):
    """Gemini TTS (owner 2026-12-07: Pike = Gemini "Puck"). A prebuilt voice plus a plain-words style ("a cocky guy
    around 20, mocking"). Each line is cached by (model, voice, style, text) in assets/voice_cache/, so a re-run never
    spends the owner's Gemini quota twice. Needs GEMINI_API_KEY in .env."""
    import base64, hashlib, json as _j, urllib.request, shutil
    model = spec.get('model', 'gemini-3.8-flash-tts'); voice = spec['voice']; style = spec.get('style', '')
    cdir = os.path.join(ROOT, 'assets', 'voice_cache'); os.makedirs(cdir, exist_ok=True)
    h = hashlib.sha1(f'{model}|{voice}|{style}|{text}'.encode('utf-8')).hexdigest()[:16]
    cached = os.path.join(cdir, f'gemini_{voice}_{h}.wav')
    if not os.path.exists(cached):
        key = os.environ.get('GEMINI_API_KEY') or die('GEMINI_API_KEY missing in .env')
        url = f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={key}'
        want = len(re.findall(r"[A-Za-z0-9']+", text))
        # "Say <how>: <line>" is the documented style form; a longer instruction gets READ ALOUD (first Pike take
        # opened with "Read this as a cocky ..."). A take with extra words is thrown away; the last try drops the style.
        for attempt, pr in enumerate([f'Say {style}: {text}' if style else text, f'Say {style}: {text}' if style else text, text]):
            body = {'contents': [{'parts': [{'text': pr}]}],
                    'generationConfig': {'responseModalities': ['AUDIO'],
                                         'speechConfig': {'voiceConfig': {'prebuiltVoiceConfig': {'voiceName': voice}}}}}
            req = urllib.request.Request(url, _j.dumps(body).encode(), {'Content-Type': 'application/json'})
            try:
                r = _j.load(urllib.request.urlopen(req, timeout=180))
            except urllib.error.HTTPError as e:
                die(f'Gemini TTS {e.code}: {e.read().decode()[:300]}')
            part = r['candidates'][0]['content']['parts'][0]['inlineData']
            rate = int(part['mimeType'].split('rate=')[1].split(';')[0]) if 'rate=' in part.get('mimeType', '') else 24000
            tmpw = cached[:-4] + '._try.wav'; pcm = cached[:-4] + '.pcm'
            open(pcm, 'wb').write(base64.b64decode(part['data']))
            # trim the model's lead-in / tail silence so the line sits tight in the edit
            run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(rate), '-ac', '1', '-i', pcm, '-af',
                 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse',
                 '-ar', '24000', '-ac', '1', tmpw]); os.remove(pcm)
            got = len(whisper_words(tmpw))
            if got <= want + 1:
                os.replace(tmpw, cached); break
            print(f'  gemini {voice}: take {attempt + 1} has {got} words for {want} (read the style aloud?): retry')
            os.remove(tmpw)
        else:
            die(f'Gemini {voice} kept adding words to: {text}')
    shutil.copy(cached, out_wav)


def tts_cast(narration, out_wav, vcfg, cast):
    """Narrator + character voices (brand voice.cast): each {who}"line" in that character's voice, the rest by the
    narrator, joined into one 24 kHz mono track. Dialogue words carry 'who' so only that actor's mouth moves."""
    import soundfile as sf, numpy as np
    vcast = vcfg.get('cast') or die('brand.json voice.cast missing')
    parts, words, t = [], [], 0.0
    segs = split_lines(narration)
    for k, (tag, text) in enumerate(segs):
        if tag == '__pause__':
            parts.append(np.zeros(int(text * 24000), dtype='float32')); t += text
            if words:
                words[-1]['hold'] = round(text + 0.35, 2)   # fitvoice keeps this pause
            continue
        role, err = voice_role(tag, vcast, cast)
        if err:
            die(err)
        spec = vcast[role]; tmp = f'{out_wav[:-4]}._seg{k}.wav'
        if spec['engine'] == 'edge':
            es = [spec['voice'], spec.get('rate', '+0%'), spec.get('pitch', '+0Hz')]; ww = free_line(text, tmp, ['edge'] + es, lambda o: tts_edge(text, o, *es))
        elif spec['engine'] == 'kokoro':
            kc = dict(vcfg, kokoro_voice=spec['voice'], speed=spec.get('speed', 1.0)); ww = free_line(text, tmp, ['kokoro', spec['voice'], kc['speed']], lambda o: tts_kokoro(text, o, kc))
        elif spec['engine'] == 'gemini':
            tts_gemini(text, tmp, spec); ww = None
        elif spec['engine'] == 'elevenlabs':
            ww = tts_eleven_cast(text, tmp, vcfg, spec)
        else:
            die(f'voice.cast.{role}: engine "{spec["engine"]}" not supported (edge, kokoro, gemini or elevenlabs)')
        ww = snap_words_to_script(ww or whisper_words(tmp), text)
        if spec.get('semitones'):
            # owner 2026-12-07 ("can't you modulate the voice by changing pitch to make it a teenager"): any voice can be
            # made younger/older by a pitch shift (rubberband, formants shifted with it, tempo kept so word times stay true)
            sh = f'{tmp[:-4]}._sh.wav'
            run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp, '-af', f"rubberband=pitch={2 ** (float(spec['semitones']) / 12):.5f}:formant={spec.get('formant', 'shifted')}", '-ar', '24000', '-ac', '1', sh])
            os.replace(sh, tmp)
        if spec.get('raise'):
            # trained-secret 2026-12-15 (Tyler at 12, owner pick "b"): same actor, younger: played faster (higher), then
            # slowed to "tempo". No rubberband (it vibrated). Word times follow the new length; the paid take is reused.
            up = 2 ** (float(spec['raise']) / 12); tempo = float(spec.get('tempo', 1.0)); sh = f'{tmp[:-4]}._up.wav'
            run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp, '-af', f'asetrate={round(24000 * up)},aresample=24000,atempo={tempo}', '-ar', '24000', '-ac', '1', sh])
            os.replace(sh, tmp)
            ww = [dict(w, s=w['s'] / (up * tempo), e=w['e'] / (up * tempo)) for w in ww]
        if tag is not None and ww:
            ww[0]['w'] = ww[0]['w'] if ww[0]['w'][:1] in '"“' else '"' + ww[0]['w']
            ww[-1]['w'] = ww[-1]['w'] if re.search(r'["”][.,!?;:]*$', ww[-1]['w']) else ww[-1]['w'] + '"'
        audio, sr = sf.read(tmp, dtype='float32'); os.remove(tmp)
        if audio.ndim > 1:
            audio = audio.mean(axis=1)
        if sr != 24000:
            die(f'{role}: expected 24 kHz audio, got {sr}')
        if tag is not None and len(audio):
            # 2026-12-09: ElevenLabs lines came in 5-9 dB under the narrator (Mum -28 vs narrator -19 dBFS speech RMS):
            # level every character line to the narrator's speech level, peak kept under -1 dBFS
            fr = audio[:len(audio) // 480 * 480].reshape(-1, 480)
            rms = np.sqrt((fr ** 2).mean(axis=1)); act = fr[rms > 10 ** (-45 / 20)]
            if len(act):
                g = 10 ** (vcfg.get('cast_level_db', -19.0) / 20) / max(np.sqrt((act ** 2).mean()), 1e-6)
                g = min(g, 10 ** (-1 / 20) / max(np.abs(audio).max(), 1e-6))
                audio = audio * g
        gap =0.0 if k == 0 or segs[k - 1][0] == '__pause__' else (0.35 if (tag is None) != (segs[k - 1][0] is None) or tag is not None else 0.2)
        parts.append(np.zeros(int(gap * 24000), dtype='float32')); t += gap
        for w in ww:
            nw = {'w': w['w'], 's': round(w['s'] + t, 3), 'e': round(w['e'] + t, 3)}
            if tag is not None:
                nw['who'] = tag
            words.append(nw)
        parts.append(audio); t += len(audio) / 24000.0
    sf.write(out_wav, np.concatenate(parts), 24000)
    return words

def cmd_voice(a):
    load_env(); ep = episode(a.ep); b = brand()
    vcfg = dict(b.get('voice', {})); vcfg.update(ep.get('voice', {}))
    prov = a.provider or vcfg.get('provider', 'own')
    if prov in ('cast', 'elevenlabs') and not G.gate1(ep, a.ep):
        die('voice costs credits: the script must pass gate 1 and be approved by the owner first')
    adir = os.path.join(a.ep, 'audio'); os.makedirs(adir, exist_ok=True)
    chs = ep['chapters']
    if prov == 'own':
        full = sorted(glob.glob(os.path.join(adir, 'full.*')))
        if full and not any(glob.glob(os.path.join(adir, c['id'] + '.*')) for c in chs if not c['id'].endswith('words')):
            split_full_recording(full[0], chs, adir)
    for i, ch in enumerate(chs):
        if a.chapter and ch['id'] != a.chapter:
            continue
        cid = ch['id']; wpath = os.path.join(adir, cid + '.words.json')
        if os.path.exists(wpath) and not a.again:
            log(cid, 'voice exists (use --force to redo)'); continue
        text = clean_narration(ch['narration'])
        if prov == 'cast':
            out = os.path.join(adir, cid + '.wav')
            for old in glob.glob(os.path.join(adir, cid + '.*')):
                if not old.endswith('.json') and old != out:
                    os.remove(old)  # one voice file per chapter (voice_file picks the first it finds)
            log(cid, 'narrator + character voices (free) ...')
            cast = dict(b.get('cast', {})); cast.update(ep.get('cast', {}))
            for who, role in (ch.get('voices') or {}).items():   # a person younger/older in this chapter: "voices": {"tyler": "<role>"}
                cast[who] = dict(cast.get(who) or {}, voice=role)
            words = tts_cast(ch['narration'], out, vcfg, cast)
        elif prov == 'draft':
            out = os.path.join(adir, cid + '.wav')
            words = draft_words(text, vcfg.get('wpm', 170))
            run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=mono', '-t', f'{words[-1]["e"] + 0.3:.3f}', out])
            log(cid, 'DRAFT voice (silent, timed at %d wpm) - replace before publishing' % vcfg.get('wpm', 170))
        elif prov == 'elevenlabs':
            out = os.path.join(adir, cid + '.mp3')
            prev_t = clean_narration(chs[i - 1]['narration']) if i > 0 else None
            next_t = clean_narration(chs[i + 1]['narration']) if i + 1 < len(chs) else None
            log(cid, 'ElevenLabs TTS ...')
            words = tts_elevenlabs(text, out, prev_t, next_t, vcfg)
        elif prov == 'kokoro':
            out = os.path.join(adir, cid + '.wav')
            log(cid, 'Kokoro TTS (local, free) ...')
            words = tts_kokoro(text, out, vcfg)
            if not words:
                words = snap_words_to_script(whisper_words(out), text)
        else:
            cands = [p for p in glob.glob(os.path.join(adir, cid + '.*')) if not p.endswith('.json')]
            if not cands:
                die(f'own voice: put your recording for {cid} at audio/{cid}.wav (or .mp3/.m4a), or one file audio/full.wav for the whole video')
            out = cands[0]
            log(cid, 'timing your recording with Whisper ...')
            words = snap_words_to_script(whisper_words(out), text)
        if not words:
            die(cid + ': no word timings produced')
        save_json(wpath, words)
        log(cid, f'{len(words)} words, {ffprobe_duration(out):.1f}s')

def draft_words(text, wpm=170):
    """Estimated timings for a silent draft track (storyboard/animatic before the real voice)."""
    t, out = 0.25, []
    base = 60.0 / wpm
    for w in re.split(r'\s+', text.strip()):
        if not w:
            continue
        d = base * (0.55 + 0.09 * len(re.sub(r'\W', '', w)))
        out.append({'w': w, 's': round(t, 3), 'e': round(t + d * 0.92, 3)})
        t += d
        if re.search(r'[.!?]$', w):
            t += 0.38
        elif re.search(r'[,;:]$', w):
            t += 0.16
    return out

def split_full_recording(path, chs, adir):
    log('splitting one full recording into chapters ...')
    words = whisper_words(path)
    toks = [norm(w['w']) for w in words]
    starts, cursor = [], 0
    for ch in chs:
        seq = tokens(ch['narration'])[:6]
        i, sc = find_seq(toks, seq, cursor)
        if i < 0:
            die(f'could not find the start of {ch["id"]} in the recording ("{" ".join(seq)}")')
        starts.append(max(0.0, words[i]['s'] - 0.15)); cursor = i + 1
    total = ffprobe_duration(path)
    for k, ch in enumerate(chs):
        s = starts[k]; e = starts[k + 1] if k + 1 < len(chs) else total
        run(['ffmpeg', '-y', '-loglevel', 'error', '-i', path, '-ss', f'{s:.3f}', '-to', f'{e:.3f}', '-ac', '1', '-ar', '44100', os.path.join(adir, ch['id'] + '.wav')])

def voice_file(ep_dir, cid):
    for ext in ('mp3', 'wav', 'm4a', 'flac', 'ogg'):
        p = os.path.join(ep_dir, 'audio', f'{cid}.{ext}')
        if os.path.exists(p):
            return p
    return None

# ---------------------------------------------------------------- timeline
# Owner rule: nobody walks on the spot. A walk/run/sneak pose with no path (or move/entrance) gets a path in the
# direction it faces, at a natural speed, ending at the actor's x (it walks in and arrives where it was placed).
WALK_SPEED = {'walk': 260, 'sneak': 130, 'run': 560, 'tow': 560, 'towed': 560}
def auto_walk_path(a_, dur, smap=None):
    if a_.get('path') or isinstance(a_.get('x'), list) or a_.get('enter') in ('left', 'right') or a_.get('extra'):
        return False
    keys = a_.get('poses') or [{'t': 0, 'pose': a_.get('pose', 'idle')}]
    keys = sorted(keys, key=lambda k: k.get('t', 0))
    spans = []  # (t0, t1, speed) for each moving stretch
    for j, k in enumerate(keys):
        sp = WALK_SPEED.get(k.get('pose')) if isinstance(k.get('pose'), str) else None
        if sp:
            t1 = keys[j + 1].get('t', 0) if j + 1 < len(keys) else dur
            if t1 > k.get('t', 0):
                spans.append((k.get('t', 0), t1, sp))
    if not spans:
        return False
    sign = -1 if a_.get('facing') == 'left' else 1
    x_end = a_.get('x', 960)
    total = sum((t1 - t0) * sp for t0, t1, sp in spans)
    if smap and smap.get('kind') == 'room':
        # the walk must start on the floor: shorten it to fit, and stand still (idle) for the time it no longer needs
        q = SM.uw_of(smap, x_end, a_.get('y', 880))
        if q:
            lo = SM.stand(smap, 0.05, q[1])['x']; hi = SM.stand(smap, 0.95, q[1])['x']
            room = (x_end - lo) if sign > 0 else (hi - x_end)
            if total > room > 0:
                k = room / total; t_walk = spans[0][0] + (spans[0][1] - spans[0][0]) * k
                spans = [(spans[0][0], t_walk, spans[0][2])]; total = room
                a_['poses'] = ([p for p in keys if p.get('t', 0) < t_walk] + [{'t': round(t_walk, 3), 'pose': 'idle'}]
                               + [p for p in keys if p.get('t', 0) > t_walk and p.get('pose') not in WALK_SPEED])
    x, path = x_end - sign * total, []
    for t0, t1, sp in spans:
        path.append({'t': round(t0, 3), 'x': round(x)})
        x += sign * (t1 - t0) * sp
        path.append({'t': round(t1, 3), 'x': round(x), 'ease': 'linear'})
    a_['path'] = path
    a_.setdefault('facing', 'left' if sign < 0 else 'right')
    return True

# Owner: "you say mom walks in but mom is already there". When the narration in a shot says a character in it
# walks/comes/steps/runs in (or enters, arrives), that character walks in from off screen on those words,
# unless the shot already directs their entrance (path, from, enter, a walk pose).
ENTER_RE = re.compile(r"^(?:walks|walk|comes|come|steps|step|runs|run|bursts|storms|rushes|enters|enter|arrives|arrive|barges)$")
def auto_entrance(a_, sw, s0, dur, smap=None):
    who = (a_.get('who') or '').lower()
    if who in ('you', '') or a_.get('extra') or a_.get('path') or a_.get('from') is not None or a_.get('enter') or isinstance(a_.get('x'), list):
        return None
    if any(k.get('pose') in WALK_SPEED for k in (a_.get('poses') or [])) or a_.get('pose') in WALK_SPEED:
        return None
    low = [norm(w['w']) for w in sw]
    for j, x in enumerate(low):
        if ENTER_RE.match(x) and who in low[max(0, j - 4):j] and not sw[j].get('who'):
            nxt = low[j + 1] if j + 1 < len(low) else ''
            if x.startswith(('enter', 'arrive')) or nxt in ('in', 'into', 'inside', 'through'):
                x_end = a_.get('x', 960); fac = a_.get('facing') or ('left' if x_end > 960 else 'right')
                sp = 560 if x.startswith(('run', 'rush', 'storm', 'burst', 'barge')) else 300
                t0 = max(0.0, sw[j]['s'] - s0 - 0.6)
                own = [w['s'] - s0 for w in sw if w.get('who') == a_.get('who')]
                route = None
                if smap and smap.get('kind') == 'room' and smap.get('doors'):
                    # a room: in through the nearest door (never through a wall); the doorway hides them until they step in
                    y_end = a_.get('y', 880); dest = SM.uw_of(smap, x_end, y_end)
                    route = [SM.stand(smap, *q) for q in SM.door_route(smap, SM.nearest_door(smap, dest), dest)]
                elif smap and smap.get('kind') == 'room':
                    return None  # a room with no door: the planner cannot invent a way in (stagecheck will flag a pop-in)
                else:
                    off = 2150 if fac == 'left' else -230      # open ground: from the side behind them
                    route = [{'x': off, 'y': a_.get('y'), 'scale': 1}, {'x': x_end, 'y': a_.get('y'), 'scale': 1}]
                legs = [math.hypot(b['x'] - a['x'], (b['y'] or 0) - (a['y'] or 0)) / (sp * max(0.3, (a['scale'] + b['scale']) / 2)) for a, b in zip(route, route[1:])]
                d = sum(legs)
                if own and t0 + d > own[0] - 0.4:      # arrive before their own line starts
                    t0 = max(0.0, own[0] - 0.4 - d)
                    if t0 + d > own[0] - 0.4:
                        k = max(0.8, own[0] - 0.4 - t0) / d; legs = [L * k for L in legs]; d = sum(legs)
                key = lambda t, q, **e: dict({'t': round(t, 3), 'x': round(q['x'], 1), **({'y': round(q['y'], 1)} if q.get('y') is not None else {})}, **e)
                path = [key(0, route[0]), key(t0, route[0])]; tt = t0
                for q, L in zip(route[1:], legs):
                    tt += L; path.append(key(tt, q, ease='linear'))
                a_['path'] = path
                a_['facing'] = 'auto'; a_['faceEnd'] = fac  # face the way they walk, then turn to the scene
                rest = a_.get('poses') or [{'t': 0, 'pose': a_.get('pose', 'idle')}]
                later = [k for k in rest if k.get('t', 0) > t0 + d]
                settle = [k for k in rest if k.get('t', 0) <= t0 + d]
                a_['poses'] = [{'t': 0, 'pose': 'idle'}, {'t': round(t0, 3), 'pose': 'run' if sp > 400 else 'walk'},
                               {'t': round(t0 + d, 3), 'pose': (settle[-1] if settle else rest[0]).get('pose', 'idle')}] + later
                return f'{x} {nxt}'.strip()
    return None

TIMED_LISTS = ('poses', 'faces', 'overlays', 'props', 'fx', 'bubbles', 'sfx')

# ---------------------------------------------------------------- locations (painted plates)
MAX_SIDE = 4800  # px; bigger pictures get a cached, downscaled copy
def find_image(ep_dir, rel):
    """Resolve a picture path: episode folder, then assets/library, assets/, skill root."""
    if os.path.isabs(rel):
        return rel if os.path.exists(rel) else None
    for base in (ep_dir, os.path.join(ASSETS, 'library'), ASSETS, ROOT):
        p = os.path.join(base, rel)
        if os.path.exists(p):
            return os.path.abspath(p)
    return None

_ROOMS = {}
def room3d(name):
    """The stage data of a built 3D room (assets/library/rooms/<name>/room.json) or None."""
    if name not in _ROOMS:
        p = os.path.join(ASSETS, 'library', 'rooms', name, 'room.json')
        _ROOMS[name] = load_json(p) if os.path.exists(p) else None
    return _ROOMS[name]

def scene_view(ep, st, B):
    """The camera angle of a scene block in a Miko-look episode (owner 2026-12-11: "position according to the focus:
    plain straight where it fits, angled where it is needed, like Miko"). Miko's rule, from 58 of its shots:
      - a place being shown, a group (3+), a class, anyone walking in / out / across -> the ANGLED view: the camera from
        one side looking across the room (depth, the room's light), on the side where the people are
      - one or two people talking, thinking, reacting, sitting                     -> STRAIGHT, the room's own view
    Rechecked on all 10 Miko sheets 2026-12-12: a door in the BACK wall stays straight, a long corridor is always
    straight, someone falling / lying on the floor and an empty place being shown are angled.
    "set": {"location": "kitchen", "view": "straight" | "left" | "right"} overrides. The angled view is a room of its
    own (assets/library/rooms/<room>@left|@right), built here the first time it is needed. Rooms built with the Miko
    room kit (recipe 'miko') have their angle built in and are left alone."""
    if isinstance(st, str) and st.startswith('@'):
        st = {'location': st[1:]}
    if not isinstance(st, dict) or 'location' not in st:
        return st
    loc = (ep.get('locations') or {}).get(st['location']) or {'room': st['location']}
    name = loc.get('room')
    R3 = room3d(name) if name else None
    if not R3 or R3.get('recipe') == 'miko':
        return st
    view = st.get('view')
    opener = False
    if view is None:
        # owner 2026-12-12 (all 17 Miko clips, then "the focus never shifts from where the MC sits"): ONE view per scene.
        # A scene in a room (not a corridor, not outdoors) is ANGLED for the whole scene, its close shots are closer
        # views from that same angle (Miko's kitchen fall, bedroom "1,000"). The direction changes only when the focus
        # moves: a class / crowd scene opens angled on the whole room, then turns straight to the front (the board).
        # People are placed for the angle: of the two sides the one where nobody overlaps and nobody is cut at the
        # frame edge wins; if neither works the scene stays straight.
        fl = R3.get('floor') or {}
        indoor = bool(fl) and fl.get('zF') is not None and (fl.get('h') or 9) <= 4.5
        corridor = indoor and (fl['zF'] - fl.get('zB', 0)) >= 1.4 * max(0.1, fl.get('xR', 0) - fl.get('xL', 0))   # deeper than wide (school corridor 6 x 9 m = 1.5; no other library room over 1.21)
        view = 'straight'
        if indoor and not corridor and R3.get('camera'):
            view = _best_angle(R3, B) or 'straight'
            # NOT the number of people (owner 2026-12-12: "there is no such rule that a lot of people means an angle"):
            # the FOCUS. If the people who act (the story cast, not extras) stay in one part of the room, the angle holds
            # for the whole scene; if the focus moves to another part (a teacher at the board and the listener at a desk
            # far off, someone crossing to the door), the scene opens angled and then turns to the new focus (straight)
            opener = view != 'straight' and _focus_moves(R3, B)
    if view not in ('left', 'right'):
        return st
    vname = f'{name}@{view}'
    if room3d(vname) is None:
        print(f'  building the {view} view of {name} (scene view, once): node tools/room3d.mjs {vname}')
        subprocess.run(['node', os.path.join(ROOT, 'tools', 'room3d.mjs'), vname], cwd=ROOT)
        _ROOMS.pop(vname, None)
        if room3d(vname) is None:
            return st
    fl = (room3d(vname) or {}).get('floor') or {}
    if fl and (fl['zF'] - fl['zB'] < 0.35 * (R3['floor']['zF'] - R3['floor']['zB']) or fl['xR'] - fl['xL'] < 0.5):
        return st   # this angle looks at a wall with hardly any floor (2026-12-16: the cellar from the right, nobody could be placed in it): straight stays
    return dict(st, _room=vname, _opener=opener)


_CHAR_TONE = {}
def char_tone(R3):
    """The room's light for the characters (owner 2026-12-12: "keep my designs, make them crispier, colours like Miko"):
    from the room picture: the colour of its mid-tones (the tint everyone takes), the colour of its brightest light (the
    lit edge), which side the light comes from (+1 right, -1 left) and whether it is a dark (night) room."""
    src = ((R3 or {}).get('plate') or {}).get('src')
    if not src:
        return None
    if src in _CHAR_TONE:
        return _CHAR_TONE[src]
    try:
        from PIL import Image
        im = Image.open(os.path.join(ASSETS, 'library', src)).convert('RGB'); im.thumbnail((240, 135))
        px = list(im.getdata()); W_, H_ = im.size
        lum = [0.2126 * r + 0.7152 * g + 0.0722 * b for r, g, b in px]
        order = sorted(range(len(px)), key=lambda i: lum[i])
        mid = [px[i] for i in order[int(len(px) * 0.3):int(len(px) * 0.9)]]
        top = [px[i] for i in order[int(len(px) * 0.97):]]
        avg = lambda L: [sum(c[k] for c in L) / max(1, len(L)) for k in range(3)]
        m, t = avg(mid), avg(top)
        third = W_ // 3
        side_l = sum(lum[y * W_ + x] for y in range(H_) for x in range(third)); side_r = sum(lum[y * W_ + x] for y in range(H_) for x in range(W_ - third, W_))
        hx = lambda c: '#%02x%02x%02x' % tuple(int(max(0, min(255, v))) for v in c)
        out = {'tint': hx(m), 'light': hx(t), 'side': 1 if side_r >= side_l else -1, 'night': sorted(lum)[len(lum) // 2] < 0.16 * 255}
    except Exception:
        out = None
    _CHAR_TONE[src] = out
    return out


def _focus_moves(R3, B):
    """True when the scene's acting people are spread over different parts of the room: their marks and the places they
    walk to are further apart than 40% of the room's width or 45% of its depth (extras never count)"""
    marks = R3.get('marks') or {}; fl = R3['floor']
    pts = [marks[c['mark']] for c in (B.get('cast') or {}).values()
           if isinstance(c, dict) and not c.get('extra') and isinstance(c.get('mark'), str) and c['mark'] in marks]
    pts += [marks[b['to']] for b in B.get('beats') or [] if isinstance(b.get('to'), str) and b['to'] in marks]
    if len(pts) < 2:
        return False
    W = fl['xR'] - fl['xL']; D = fl['zF'] - fl['zB']
    return (max(p[0] for p in pts) - min(p[0] for p in pts)) > 0.4 * W or (max(p[1] for p in pts) - min(p[1] for p in pts)) > 0.45 * D


def _angle_cam(c, fl, sgn):
    """locations/w3d/miko.js angled(): the angled camera of a room (sgn +1 = from the right, -1 = from the left)"""
    W = fl['xR'] - fl['xL']; cx = (fl['xL'] + fl['xR']) / 2
    x = max(fl['xL'] + 0.6, min(fl['xR'] - 0.6, cx + sgn * 0.33 * W))
    dz = c['at'][2] - c['pos'][2]; t = math.tan(math.radians(32))
    return {'pos': [x, c['pos'][1] + 0.45, c['pos'][2]], 'at': [x - sgn * t * abs(dz), c['at'][1] - 0.65, c['pos'][2] + dz], 'fov': c['fov'] + 4}


def _cam_px(cam, p):
    """a world point -> pixel (1920 x 1080 frame) through a look-at camera with a vertical fov; None behind it"""
    f = [cam['at'][i] - cam['pos'][i] for i in range(3)]; n = math.sqrt(sum(v * v for v in f)); f = [v / n for v in f]
    r = [-f[2], 0.0, f[0]]; rn = math.sqrt(r[0] ** 2 + r[2] ** 2) or 1; r = [v / rn for v in r]   # right = f x up
    u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]]
    d = [p[i] - cam['pos'][i] for i in range(3)]; z = sum(d[i] * f[i] for i in range(3))
    if z <= 0.1:
        return None
    k = 1.25 * 540 / math.tan(math.radians(cam['fov']) / 2)   # the frame shows the plate at 1.25x (plate rect -240..2160)
    return 960 + k * sum(d[i] * r[i] for i in range(3)) / z, 540 - k * sum(d[i] * u[i] for i in range(3)) / z


def _best_angle(R3, B):
    """'left' / 'right': the angled side where the scene's people (their marks and where they walk to) stand apart and
    whole in the frame; None if neither side does (then the scene stays straight)"""
    marks = R3.get('marks') or {}; fl = R3['floor']; c = R3['camera']
    spots = []
    for who, cc in (B.get('cast') or {}).items():
        if isinstance(cc, dict) and not cc.get('extra') and isinstance(cc.get('mark'), str) and cc['mark'] in marks:
            spots.append((who, marks[cc['mark']]))
    for b in B.get('beats') or []:
        if isinstance(b.get('to'), str) and b['to'] in marks:
            spots.append((b.get('who'), marks[b['to']]))
    best = None
    for side, sgn in (('right', 1), ('left', -1)):
        cam = _angle_cam(c, fl, sgn); pts = []
        ok = True
        for who, (mx, mz) in spots:
            a, h = _cam_px(cam, (mx, 0.0, mz)), _cam_px(cam, (mx, 1.6, mz))
            if not a or not h:
                ok = False; break
            H = abs(a[1] - h[1]); pts.append((who, a[0], H))
            if a[0] - 0.25 * H < 0 or a[0] + 0.25 * H > 1920 or h[1] < 0:   # someone cut at the frame edge
                ok = False
        if not ok:
            continue
        sep = min([abs(p[1] - q[1]) / max(1.0, 0.45 * (p[2] + q[2]) / 2) for i, p in enumerate(pts) for q in pts[i + 1:] if p[0] != q[0]] or [9.0])
        if sep >= 1.0 and (best is None or sep > best[0]):   # nobody standing behind someone else
            best = (sep, side)
    return best and best[1]

def pin_props(s, m=None):
    """A prop with "on": <who> stands beside that person in this shot (dx/dy in body px, scaled; default beside the
    chest on the side they face), so it moves with the framing (owner 2026-12-13: a badge/cash at a fixed x fell off
    screen once the camera followed the hero)."""
    A = {a.get('id'): a for a in s.get('actors') or []}
    for p in s.get('props') or []:
        a = A.get(p.get('on'))
        if not a or a.get('x') is None:
            continue
        x = a['x'][-1] if isinstance(a['x'], list) else a['x']; y = a['y'][-1] if isinstance(a['y'], list) else a['y']
        k = a.get('scale')
        if k is None and m and m.get('kind') == 'room':   # the person's size at their feet, from the stage map
            uw = SM.uw_of(m, x, y); k = SM.stand(m, *uw)['scale'] if uw else None
        k = (k[-1] if isinstance(k, list) else k) or 1
        f = ((a.get('facings') or [{}])[-1].get('facing')) or 'right'
        p['x'] = round(x + p.get('dx', 150 if f == 'right' else -150) * k, 1); p['y'] = round(y + p.get('dy', -240) * k, 1)
        p.setdefault('ySort', round(y + 2, 1))   # drawn in front of their person, not behind whoever stands upstage


def location_set(ep, st):
    """A shot's set that names a location ({"location": "bedroom", ...} or "@bedroom") -> engine set spec."""
    if isinstance(st, str) and st.startswith('@'):
        st = {'location': st[1:]}
    if not isinstance(st, dict) or 'location' not in st:
        return None, None
    loc = (ep.get('locations') or {}).get(st['location'])
    if loc is None and room3d(st['location']):
        loc = {'room': st['location']}
    if loc is None:
        return None, f'unknown location "{st["location"]}" (define it in episode.json "locations", or build the 3D room: node tools/room3d.mjs {st["location"]})'
    if loc.get('room'):   # a 3D room: plate + furniture cut-outs + its stage map (tools/room3d.mjs)
        R3 = room3d(st.get('_room') or loc['room'])   # _room: the block's view of it (scene_view)
        if R3 is None:
            return None, f'3D room "{loc["room"]}" is not built: node tools/room3d.mjs {loc["room"]}'
        x0, y0, x1, y1 = R3['plate']['rect']
        items = [{'type': 'image', 'src': R3['plate']['src'], 'x': x0, 'y': y0, 'w': x1 - x0, 'h': y1 - y0, 'z': 1, 'bz': loc.get('plateBz', 0.93), 'bounds': True, 'plate': True}]
        hide = set(st.get('hide', []) or [])   # movable pieces taken out of the plate (their sprite moves instead)
        if hide:
            spr = R3.get('sprites', {}); bad = [h for h in hide if h not in spr]
            if bad or (len(hide) > 1 and not R3.get('plateNoMovables')):
                return None, f'"hide" {sorted(hide)}: unknown movable piece, or several hidden in a room with one ({sorted(spr)} in {loc["room"]}; mark it {{movable: true}} in the room and rebuild)'
            # several hidden: the plate without every movable piece (each is drawn back as its sprite prop)
            items[0]['src'] = R3['plateNoMovables'] if len(hide) > 1 else spr[next(iter(hide))]['plateWithout']
            if len(hide) > 1:
                items[0]['gone'] = sorted(hide)   # in 3D only these go; the rest (the car's doors) stays (2026-12-20)
        for o in R3.get('occluders', []):   # drawn over anyone standing behind the furniture (sorted by feet height)
            if o['id'] in hide:
                continue
            items.append({'type': 'image', 'src': o['src'], 'x': o['rect'][0], 'y': o['rect'][1], 'w': o['rect'][2], 'h': o['rect'][3], 'z': 1, 'bz': loc.get('plateBz', 0.93), 'ySort': o['ySort']})
        items += [dict(x) for x in loc.get('add', [])] + [dict(x) for x in st.get('add', [])]
        spec = {'items': items, 'time': st.get('time', loc.get('time', 'day')), 'rim': st.get('rim', loc.get('rim', '#fff0c8')), 'room3d': R3}
        _ct = char_tone(R3)
        if _ct:
            spec['charTone'] = _ct   # Miko-look characters take the room's light (engine/lib/character.js mikoLook)
        for k in ('grade', 'veil', 'dust', 'marks'):
            if k in st or k in loc:
                spec[k] = st.get(k, loc.get(k))
        return {'spec': spec, 'floor': None, 'actorScale': loc.get('actorScale')}, None
    items = []
    if loc.get('plate'):
        items.append({'type': 'image', 'src': loc['plate'], 'fit': 'cover', 'z': loc.get('plateZ', 0.92), 'overscan': loc.get('overscan', 1.18)})
    for L in loc.get('layers', []):
        it = dict(L); it['type'] = 'image'; it['src'] = it.pop('image', it.get('src')); items.append(it)
    for L in loc.get('lights', []):  # light sources painted into the plate: [x, y, radius]
        items.append({'type': 'light', 'x': L[0], 'y': L[1], 'r': L[2] if len(L) > 2 else 380, 'z': loc.get('plateZ', 0.92)})
    items += [dict(x) for x in loc.get('add', [])] + [dict(x) for x in st.get('add', [])]
    spec = {'items': items, 'time': st.get('time', loc.get('time', 'dusk')), 'rim': st.get('rim', loc.get('rim', '#ffcf8a'))}
    if 'grade' in st or 'grade' in loc:
        spec['grade'] = st.get('grade', loc.get('grade'))
    for k in ('veil', 'dust'):
        if k in st or k in loc:
            spec[k] = st.get(k, loc.get(k))
    return {'spec': spec, 'floor': loc.get('floor'), 'actorScale': loc.get('actorScale')}, None

def collect_images(ep_dir, shots):
    """Every picture a timeline uses -> {key: {url, w, h}}; the engine preloads these once."""
    from PIL import Image
    imgs, missing = {}, []
    def visit(items):
        for it in items or []:
            if it.get('type') == 'image' and it.get('src') and it['src'] not in imgs:
                p = find_image(ep_dir, it['src'])
                if not p:
                    missing.append(it['src']); continue
                with Image.open(p) as im:
                    w, h = im.width, im.height
                    # very large pictures slow every frame down: use a cached copy no bigger than MAX_SIDE
                    if max(w, h) > MAX_SIDE:
                        k = MAX_SIDE / max(w, h)
                        cdir = os.path.join(ASSETS, '.cache'); os.makedirs(cdir, exist_ok=True)
                        st = os.stat(p)
                        cp = os.path.join(cdir, hashlib.sha1(f'{p}|{st.st_size}|{int(st.st_mtime)}'.encode()).hexdigest()[:16] + f'_{MAX_SIDE}.png')
                        if not os.path.exists(cp):
                            im.convert('RGBA').resize((round(w * k), round(h * k)), Image.LANCZOS).save(cp, optimize=False)
                        p = cp
                    # the engine places pictures by their ORIGINAL size, so x/y/w/h/scale in episode.json don't change
                    imgs[it['src']] = {'url': pathlib.Path(p).as_uri(), 'w': w, 'h': h}
    for s in shots:
        visit([{'type': 'image', 'src': b['pic']} for b in s.get('bubbles') or [] if b.get('pic')])   # a finished 3D picture inside a memory cloud
        visit([{'type': 'image', 'src': p} for o in s.get('overlays') or [] for p in [o.get('pic'), *(o.get('pics') or [])] if p])   # and inside an overlay: picture, recap, wanted (2026-12-20)
        st = s.get('set')
        if isinstance(st, dict):
            visit(st.get('items')); visit(st.get('add'))
            # sprite props ({"type": "sprite", "of": "vending"}): the real 3D piece of this shot's room, pivot on a floor corner
            spr = (st.get('room3d') or {}).get('sprites', {})
            for p in s.get('props', []) or []:
                if p.get('type') == 'sprite' and p.get('of') in spr:
                    S = spr[p['of']]; side = p.get('pivot') or ('left' if (p.get('tipTo') or 0) < 0 else 'right')
                    if side == 'bottom':   # the bottom centre of its picture: a piece that grows (rolls toward us) stays on the road (2026-12-13: scaled from its floor corner the coach floated up)
                        r_ = S['rect']; fp = (r_[0] + r_[2] / 2, r_[1] + r_[3])
                    else:
                        fp = S['feet'][side]
                    p.update({'src': S['src'], 'rect': S['rect'], '_px': fp[0], '_py': fp[1]})
                    p.setdefault('x', fp[0]); p.setdefault('y', fp[1]); p.setdefault('ySort', S['ySort'])
                    # lifted or held: drawn in front of the furniture it rested on (owner 2026-12-13: the barbell held up
                    # over the rack was cut by the rack's uprights)
                    held = p.get('anim') == 'lift' or any(c.get('to') == p['of'] for a_ in s.get('actors') or [] for c in a_.get('contacts') or [])
                    if held and 'ySort' not in (p.get('_set') or {}):
                        r0 = S['rect']; over = [o['ySort'] for o in (st.get('room3d') or {}).get('occluders', []) if o.get('id') != p['of']
                                                and o['rect'][0] < r0[0] + r0[2] and r0[0] < o['rect'][0] + o['rect'][2] and o['rect'][1] < r0[1] + r0[3] and r0[1] < o['rect'][1] + o['rect'][3]]
                        if over:
                            p['ySort'] = max(p['ySort'], max(over) + 1)
                    visit([{'type': 'image', 'src': S['src']}])
                elif p.get('type') == 'sprite' and p.get('anim') in ((st.get('room3d') or {}).get('motions') or {}).get(p.get('of'), ()):
                    pass   # a 3D motion of its own needs no picture: the piece is hidden until it moves, or stands outside the room's first view (2026-12-20: mailbox, bleachers, boot lines)
                elif p.get('type') == 'sprite':
                    missing.append(f'sprite of "{p.get("of")}" (not a movable piece of this room)')
    return imgs, missing

def resolve_at(at, words, toks, cursor, prev_start, chapter_start_tok=0):
    if isinstance(at, (int, float)):
        return float(at), cursor
    if isinstance(at, str) and at.startswith('+'):
        return prev_start + float(at[1:]), cursor
    seq = tokens(at)
    i, sc = find_seq(toks, seq, cursor)
    if i < 0:
        i, sc = find_seq(toks, seq, 0)
    if i < 0:
        return None, cursor
    if at.rstrip().endswith('>'):   # "save Priya >": just after those words end (a cut into a {pause}, a crash)
        return words[min(len(words) - 1, i + max(1, len(seq)) - 1)]['e'] + 0.05, i
    return words[i]['s'], i

def retention_check(chapters):
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import retention
    return retention.analyze(chapters)

def estimate_chapters(ep, b):
    """Shot timings estimated from the script (draft voice pace), for retention checks before any recording."""
    wpm = dict(b.get('voice', {}), **ep.get('voice', {})).get('wpm', 170)
    out = []
    for ch in ep.get('chapters', []):
        words = draft_words(clean_narration(ch.get('narration', '')) or '-', wpm); toks = [norm(w['w']) for w in words]
        dur = words[-1]['e'] + float(ep.get('chapterTail', 0.6))
        shots, cursor, prev = [], 0, 0.0
        for i, s0 in enumerate(ch.get('shots', [])):
            s = copy.deepcopy(s0)
            st = 0.0 if i == 0 else resolve_at(s.get('at'), words, toks, cursor, prev)[0]
            if i:
                _, cursor = resolve_at(s.get('at'), words, toks, cursor, prev)
            st = prev + 2.0 if st is None else max(st, prev + 0.4) if i else 0.0
            s['start'] = st; shots.append(s); prev = st
        for i, s in enumerate(shots):
            s['end'] = shots[i + 1]['start'] if i + 1 < len(shots) else dur
            blk = s.pop('_block', None)
            if blk:
                s['actors'] = blocking.shot_actors(blk['cast'], blk['map'], s['start'], s['end'], s.get('acting'))
                pin_props(s, blk['map'])
            def rel(it):
                if isinstance(it.get('at'), str) and not it['at'].startswith('+'):
                    t_abs, _ = resolve_at(it['at'], words, toks, 0, s['start'])
                    if t_abs is not None:
                        it['t'] = max(0.0, t_abs - s['start'])
            for key in TIMED_LISTS:
                for it in s.get(key, []) or []:
                    rel(it)
            R = (s.get('crowd') or {}).get('react')
            if R:
                rel(R)
            for a_ in s.get('actors', []) or []:
                for key in ('poses', 'faces'):
                    for k in a_.get(key, []) or []:
                        rel(k)
        out.append({'id': ch.get('id', '?'), 'dur': dur, 'shots': shots})
    return out

def set_key(st):
    return json.dumps(st, sort_keys=True) if not isinstance(st, str) else st

CARTOON_FX = {'sparkles', 'impact', 'dizzy', 'hearts', 'zzz', 'anger', 'questionMarks', 'speedlines'}
COLD_W = re.compile(r"^(cold|colder|cool|cools|ice|icy|freezing|frozen|chill|chilled)$")
def glow_follows_words(ch, shots, words):
    """owner 2026-12-13 draft 1 ("hands glow while it says cold"): a warm glow (handGlow / aura, hot colours) belongs to the
    hot words, not to the shot: it ends where the narration says cold / cool / ice in that shot, and a glow that would start
    after that word is dropped."""
    for i, s in enumerate(shots):
        cw = [w['s'] - s['start'] for w in words if s['start'] - 0.05 <= w['s'] < s['end'] and COLD_W.match(norm(w['w']))]
        if not cw or not s.get('fx'):
            continue
        keep = []
        for f in s['fx']:
            col = str(f.get('color') or '#ff8a3a').lower()
            rgb = [int(col[k:k + 2], 16) for k in (1, 3, 5)] if re.fullmatch(r'#[0-9a-f]{6}', col) else [255, 138, 58]
            warm = f.get('type') in ('handGlow', 'aura') and rgb[0] > rgb[2] + 40   # orange/red, not a cold blue glow
            if f.get('type') in ('handGlow', 'aura') and not warm:   # cold hands are plain hands: no blue glow (owner: glow on "cold" is wrong)
                print(f'  {ch["id"]} shot {i + 1}: cold {f["type"]} dropped (cold hands do not glow)'); continue
            if not warm:
                keep.append(f); continue
            t0 = f.get('t') or 0; cut = [c for c in cw if c > t0 - 0.05]
            if not cut:
                keep.append(f); continue
            if cut[0] <= t0 + 0.2:
                print(f'  {ch["id"]} shot {i + 1}: {f["type"]} dropped (the line says cold here)'); continue
            u = min(f.get('until', 1e9), cut[0]); f = dict(f, until=round(u, 2))
            if f.get('dur'): f['dur'] = min(f['dur'], round(u - t0, 2))
            keep.append(f)
        s['fx'] = keep

IDEA_ICONS = {'heroBadge', 'cashStack'}


def icons_to_thought(ch, shots):
    """draft 1 2026-12-13 (owner: "the Hero Office shield floats beside his head"): a symbol prop pinned to a person
    (a badge, a stack of cash: an idea, not a thing in the room) is drawn inside a thought bubble over their head, never
    loose in the air. Several on one person in a shot share one bubble, side by side."""
    for i, s in enumerate(shots):
        keep, by = [], {}
        for p in s.get('props') or []:
            if p.get('type') in IDEA_ICONS and p.get('on') and not p.get('hold'):
                by.setdefault(p['on'], []).append(p)
            else:
                keep.append(p)
        if not by:
            continue
        s['props'] = keep
        dur = s['end'] - s['start'] if 'end' in s and 'start' in s else None
        for who, ps in by.items():
            t0 = min(float(p.get('t') or 0) for p in ps); n = len(ps)
            pics = [{k: v for k, v in p.items() if k in ('type', 'color', 'label')} | {'scale': round(min(1.0, float(p.get('scale') or 1)) * (0.9 if n > 1 else 1.1), 2), 'x': round((j - (n - 1) / 2) * 150), 'y': -10}
                    for j, p in enumerate(sorted(ps, key=lambda p: float(p.get('t') or 0)))]
            b = {'kind': 'thought', 'on': who, 't': round(t0, 3), 'props': pics, 'w': 260 + 150 * (n - 1), 'h': 220}
            if dur:
                b['dur'] = round(dur - t0, 3)
            s.setdefault('bubbles', []).append(b)
            print(f'  {ch["id"]} shot {i + 1}: {"+".join(p["type"] for p in ps)} on {who} drawn in a thought bubble (not loose in the air)')


def real_fx(ch, shots, style, words=None):
    """owner 2026-12-13 draft 1: a real-toned story (Miko look, or sfxTone 'real') gets no cartoon effects - no sparkles on a
    hum, no star on a hit, no white smoke balls. Sparkles/stars/etc. are dropped (the shake and the sound stay), smoke becomes
    smokeReal (a soft grey plume). A shot can keep one with "cartoon": true on the effect."""
    if words:
        glow_follows_words(ch, shots, words)
    if not (style.get('look') == 'miko' or style.get('sfxTone') == 'real'):
        return
    for i, s in enumerate(shots):
        keep = []
        for f in s.get('fx') or []:
            ty = f.get('type')
            if f.get('cartoon'):
                keep.append(f); continue
            if ty in CARTOON_FX:
                print(f'  {ch["id"]} shot {i + 1}: {ty} dropped (real story: no cartoon effects)'); continue
            if ty == 'smoke':
                f = dict(f, type='smokeReal', w=f.get('w', 240), h=f.get('h', 380), dur=f.get('dur', 2.5))
            keep.append(f)
        if s.get('fx') is not None:
            s['fx'] = keep

def resolve_transitions(ep, ch, shots, style, V, last_tr):
    """'auto' -> a scene transition that differs from the last one used. A change of place with no transition named
    gets one too (style.autoTransitions: "scenes" (default) | "off")."""
    pool0 = V['scene_transitions']
    # owner 2026-12-13 draft 1 ("check every frame"): automatic place-change transitions (dark cover/wipe passes, blur swaps,
    # irises) read as black bars and blobs; the approved Miko-look episode used plain cuts. Miko look: a change of place is a
    # plain cut unless the shot names a transition.
    auto_scenes = style.get('autoTransitions', 'off' if style.get('look') == 'miko' else 'scenes') == 'scenes'
    src = ch['shots']
    sx = [s.pop('_srci', i) for i, s in enumerate(shots)]   # an angled opener and the shot it was split from share a source
    for i, s in enumerate(shots):
        tr = s.get('transition')
        if tr is None and i > 0 and auto_scenes and set_key(src[min(sx[i], len(src) - 1)].get('set')) != set_key(src[min(sx[i - 1], len(src) - 1)].get('set')):
            tr = 'auto'
        if tr == 'auto':
            if i == 0:
                s.pop('transition', None); continue
            pool = [k for k in pool0 if k != last_tr[0]]
            h = int(hashlib.sha1(f'{ep.get("slug", "")}|{ch["id"]}|{i}'.encode()).hexdigest(), 16)
            tr = pool[h % len(pool)]
            s['transition'] = tr
        if tr and tr != 'cut':
            last_tr[0] = tr

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import stagemap as SM
import plancheck as PC
import random
import blocking
import camplan
import narrlint
import musicplan

ECHO_TYPES = ('headline', 'big', 'title')   # 'later' time cards are an approved convention
_STOP = set('a an the of to in on at by for and or but is are was you your it its this that with'.split())
def _num_words(t):
    try:
        from num2words import num2words
    except ImportError:
        return [t]
    m = re.fullmatch(r'(\d+)(?:\.(\d+))?', t)
    if not m:
        return [t]
    out = num2words(int(m.group(1))).replace('-', ' ').replace(',', '').split()
    if m.group(2):
        out += ['point'] + [num2words(int(c)) for c in m.group(2)]
    return out

def text_echo_lint(shots, words):
    """Overlay text whose every word is spoken within 3 s of it: it repeats the narration instead of adding to it."""
    out = []
    for i, s in enumerate(shots):
        for o in s.get('overlays') or []:
            if o.get('type') not in ECHO_TYPES or o.get('t') is None or o.get('echoOk'):
                continue
            ta = s['start'] + o['t']
            near = {norm(w['w'])[:5] for w in words if ta - 3.0 <= w['s'] <= ta + 3.0}
            ot = []
            for x in re.split(r'[\s/×x]+', str(o.get('text', '')).lower()):
                x = re.sub(r"[^a-z0-9.%']", '', x).strip('.')
                for y in _num_words(x):
                    if y and y not in _STOP and y != 'and':
                        ot.append(y)
            if len(ot) >= 2 and all(y[:5] in near for y in ot):   # one punch word over its spoken word is emphasis, not echo
                out.append(f'shot {i + 1} {o["type"]} "{o.get("text")}": repeats the narration word for word. Fine for a key '
                           f'number the viewer already understands ("94 CALLS"); a number with no meaning yet reads as random '
                           f'(owner on "144 LAUGHS"). "echoOk": true to keep')
    return out

def hook_event_lint(shots, blocks, words, toks, win=5.0):
    """The opening must show an event in its first seconds: a second shot, a camera cut, an effect, or a cast beat."""
    if not shots:
        return []
    ev = sum(1 for s in shots[1:] if s['start'] < win)
    s0 = shots[0]
    ev += sum(1 for f in (s0.get('fx') or []) if f.get('t', 99) < win)
    ev += sum(1 for c in (s0.get('camera') or {}).get('cuts', []) or [] if c.get('t', 99) < win)
    for Bk in blocks:
        if isinstance(Bk, dict):
            bt, B = Bk.get('t0', 0.0), Bk.get('spec') or {}
        else:
            bt, B = Bk
        for be in B.get('beats') or []:
            t_abs = resolve_at(be.get('at'), words, toks, 0, bt)[0] if be.get('at') is not None else None
            if t_abs is not None and t_abs < win and (be.get('pose') or be.get('to') or be.get('enter') or be.get('exit')):
                ev += 1
    return [] if ev else [f'hook: nothing happens on screen in the first {win:.0f} s (no cut, move, pose or effect); '
                          f'open on an event, not a still of the aftermath']

def lift_lint(shots):
    """Nobody stands on nothing (owner 2026-12-08 root-cause review, c07: the rig fell and the two kids crouched on it
    stayed 3.2 m up in the air). Someone lifted (liftM) needs a room piece at least that high, and when the piece they
    could be standing on falls in the shot, they must be gone (or brought down) by the time it starts falling."""
    out = []
    for i, s in enumerate(shots):
        st = s.get('set'); R = st.get('room3d') if isinstance(st, dict) else None
        if not isinstance(R, dict):
            continue
        loc = R.get('room', 'the room')
        # a piece you can stand on: at least 0.8 m across (a bucket on the rig is not what holds the kids up)
        # (a ladder is narrow but made to stand on: what-if-bunker 2026-12-09, Mike at the top of the airlock ladder)
        tops = {f['id']: f.get('top') or 0 for f in R.get('furniture') or [] if (f.get('box') or [0, 9])[1] - (f.get('box') or [0, 9])[0] >= 0.8
                or str(f.get('id', '')).startswith('ladder')}
        for a_ in s.get('actors') or []:
            L = a_.get('liftM') or 0
            if L < 0.3 or a_.get('until') == 0:
                continue
            under = [fid for fid, top in tops.items() if top >= L - 0.3]
            if not under:
                out.append(f'shot {i + 1}: {a_.get("who")} stands {L} m up, and nothing in {loc} is that high: they stand on nothing')
                continue
            for p in s.get('props') or []:
                if p.get('type') == 'sprite' and p.get('of') in under and p.get('anim') == 'fall':
                    t = p.get('t', 0); gone = a_.get('until')
                    if gone is None or gone > t + 0.1:
                        out.append(f'shot {i + 1}: {a_.get("who")} stands {L} m up and the {p["of"]} under them falls at '
                                   f'"{p.get("at", t)}": they would hang in the air; bring them down first or take them out of the shot')
    return out


def cmd_timeline(a):
    ep = episode(a.ep); b = brand()
    cast = dict(b.get('cast', {})); cast.update(ep.get('cast', {}))
    style = dict(b.get('style', {})); style.update(ep.get('style', {}))
    camplan.FLOOR_FRAME = bool(style.get('floorFrame'))   # frame floor-sitters / kneelers at their lower height (camplan POSE_SINK)
    is3d = style.get('people') == '3d'; SM.THREE_D = is3d
    camplan.MOTIVE = bool(style.get('cameraMotive'))   # owner 2026-12-11: every camera move has a reason (camplan.py)
    bdir = os.path.join(a.ep, 'build'); os.makedirs(bdir, exist_ok=True)
    tail = float(ep.get('chapterTail', 0.6))
    summary = []
    V = engine_vocab(); last_tr = [None]; sfx_lib = sfx_library(); n_auto = 0; timed = []; plan_bad = {}
    if style.get('people') == '3d':   # owner 2026-12-15: the action moves and 3D effects bring their words and sounds
        import soundplan
        import blocking as _bl; _bl.ACTIONS = {k: v for k, v in action_moves().items() if k in V['only3d'] or v.get('far')}
        narrlint.use_actions(action_moves()); soundplan.use_actions(load_json(ACTIONS_JSON))
    for ch in ep['chapters']:
        cid = ch['id']
        if getattr(a, 'chapter', None) and cid != a.chapter:
            continue   # one chapter at a time (owner 2026-12-08)
        if os.path.join(ROOT, 'tools') not in sys.path: sys.path.append(os.path.join(ROOT, 'tools'))
        import block as _block; nb = _block.refuse_timeline(a.ep, ch)   # blocks are staged with tools/block.py only (owner 2026-12-19)
        if nb: die(nb)
        pf = G.preflight(ep, a.ep, V, os.path.join(ASSETS, 'library', 'rooms'), cid)
        if pf:   # pipeline 2: no staging before the script, the kit check and the designs are settled
            die(f'{cid}: staging cannot start:\n  ' + '\n  '.join(pf))
        wp = os.path.join(a.ep, 'audio', cid + '.words.json'); vf = voice_file(a.ep, cid)
        if not os.path.exists(wp) or not vf:
            die(f'{cid}: run the voice step first (missing audio/{cid}.words.json or audio)')
        words = load_json(wp); toks = [norm(w['w']) for w in words]
        dur = ffprobe_duration(vf) + tail
        shots, cursor, prev = [], 0, 0.0
        problems = []
        # scene blocks (scripts/blocking.py): a persistent cast per place; shots without "actors" are views of the block
        blocking.configure(ep.get('cast'))
        blocks, bnotes = [], []
        for bi, B in enumerate(ch.get('blocks') or []):
            bt = 0.0 if bi == 0 else resolve_at(B.get('at'), words, toks, 0, 0)[0]
            if bt is None:
                problems.append(f'block {bi + 1}: cannot find "{B.get("at")}" in the voice track'); continue
            if bi and B.get('delay'):   # a place that begins a little before or after its word, like a beat or a shot (it was ignored without a word, villain c08 2026-12-21)
                bt = max(blocks[-1][0] + 0.05, bt + float(B['delay']))
            blocks.append([bt, B])
        for k, (bt, B) in enumerate(blocks):
            # Miko camera pattern (owner 2026-12-12, all 17 Miko clips checked): a scene that wants the angled view gets it for
            # its OPENING wide shot only; the rest of the scene (cut-ins, talk) is the straight room, closer
            avset = scene_view(ep, B.get('set'), B) if style.get('look') == 'miko' else None
            avset = avset if isinstance(avset, dict) and avset.get('_room') else None
            bset = B.get('set')
            if avset and not avset.get('_opener'):   # the whole scene from the angle (the focus stays where it is)
                bset, avset = avset, None
            loc, lerr = location_set(ep, bset)
            spec = loc['spec'] if loc else B.get('set', 'void')
            bend = blocks[k + 1][0] if k + 1 < len(blocks) else dur
            bmap = SM.without(SM.map_for(spec), bset.get('free') if isinstance(bset, dict) else None)
            if bmap and is3d and style.get('realCamera') is not False:
                bmap = {**bmap, 'freeCam': True}   # the camera goes anywhere: a table between the room's old view and somebody hides nobody (stagemap.hidden_by)
            # 3D episodes: a phrase said twice means the one inside this block, not the first in the chapter (crush c07 "In for five")
            cur0 = next((i_ for i_, w_ in enumerate(words) if w_['s'] >= bt - 0.3), 0) if is3d else 0
            res = lambda at, cur0=cur0: resolve_at(at, words, toks, cur0, 0)[0] if isinstance(at, str) else (float(at) if at is not None else bt)
            B2 = dict(B); B2['beats'] = [dict(b) for b in B.get('beats') or []]
            # "class": true | n -> students on the room's seats (seat_* marks), sitting facing the board, seen from
            # behind (owner 2026-12-07: "a crowd of students, the desks are empty"; "they should face the board")
            if B.get('class') and bmap and bmap.get('marks'):
                B2['cast'] = dict(B.get('cast') or {})
                seats = [mk for mk in bmap['marks'] if mk.startswith('seat_')]
                # only seats the room camera fully shows: a student off the frame edge leaves a stray hand/knee
                # in the shot (owner rule: nobody half-cropped)
                PR = bmap.get('proj'); PM = PR and PR.get('P')
                def _seen(mk):
                    if not PM: return True
                    u_, w_ = bmap['marks'][mk]   # marks are room fractions: u across, w front-back
                    x_, z_ = PR['xL'] + u_ * (PR['xR'] - PR['xL']), PR['zB'] + w_ * (PR['zF'] - PR['zB'])
                    def pr(y_):
                        h_ = [r_[0] * x_ + r_[1] * y_ + r_[2] * z_ + r_[3] for r_ in PM]; return h_[0] / h_[2], h_[1] / h_[2]
                    (fx, fy), (hx, hy) = pr(0), pr(1.3)
                    r_ = 0.16 * abs(fy - hy)   # about a head radius: the head stays in frame; a background crowd may lose a
                    return r_ <= hx <= 1920 - r_ and hy >= 0 and fy <= 1080 + 0.15 * abs(fy - hy)   # shoulder at the edge (Miko)
                if B.get('classAll') is not True and not (is3d and style.get('realCamera') is not False):   # a camera that goes anywhere sees every chair (2026-12-17). classAll (owner 2026-12-09: the hall audience came and went between
                    seats = [mk for mk in seats if _seen(mk)]   # shots): every seat filled, the same kids in every shot
                # "classPose": "sitClap" seats the whole class in one seated pose (crush c07 2026-12-14: the hall claps)
                # "classSkip": ["seat_L0", "seat_R0"] leaves those seats empty (a crash at the stage: the front rows backed away,
                # and their heads would hide whoever is on the stage floor)
                seats = [mk for mk in seats if not any(mk.startswith(p_) and not (p_[-1:].isdigit() and mk[len(p_):len(p_) + 1].isdigit()) for p_ in (B.get('classSkip') or []))]   # chair1 is not chair10
                taken_ = {str(c_.get('seatOn')) for c_ in (B.get('cast') or {}).values() if isinstance(c_, dict) and c_.get('seatOn')}   # a story person's own chair is taken (two bodies in one chair, taxi c02 2026-12-19)
                seats = [mk for mk in seats if mk[5:] not in taken_]
                if is3d:   # nobody of the class sits in front of a story person (crush 2026-12-14: seats were skipped by hand in five chapters)
                    sp_ = story_spots(B, bmap, cast); n0_ = len(seats)
                    seats = [mk for mk in seats if not any(seat_hides(bmap, bmap['marks'][mk], q_, low_) for q_, low_ in sp_)]
                    if B.get('classAll') is not True:   # and the two halves of the room stay alike (stagecheck crowdside)
                        sx_ = lambda mk: SM.stand(bmap, *bmap['marks'][mk])['x']
                        while len(seats) >= 6:
                            L_, R_ = [mk for mk in seats if sx_(mk) < 960], [mk for mk in seats if sx_(mk) >= 960]
                            if min(len(L_), len(R_)) >= 0.5 * max(len(L_), len(R_)):
                                break
                            seats.remove(max(max(L_, R_, key=len), key=lambda mk: bmap['marks'][mk][1]))
                    if len(seats) < n0_:
                        bnotes.append(f'block {k + 1}: {n0_ - len(seats)} seats stay empty so the story people are seen')
                nseat = B['class'] if isinstance(B['class'], int) and not isinstance(B['class'], bool) else len(seats)
                rng = random.Random(f"{ep.get('slug', '')}|{cid}|{k}")
                for i, seat in enumerate(seats[:nseat]):
                    sid = f'student{i + 1}'
                    if sid not in B2['cast']:
                        # Miko's seated crowds (owner 2026-12-07, "Last period on Friday" 7:09): drawn from the SIDE / 3-4,
                        # face showing, thighs on the seat, shins down, hands on the knees; turned toward the front of
                        # the room: the left column faces right, the right column faces left (both toward the board).
                        side = 'right' if bmap['marks'][seat][0] < 0.5 else 'left'   # u = 0.5 is the middle of the room (the board)
                        B2['cast'][sid] = {'mark': seat, 'pose': (B['classPose'][i % len(B['classPose'])] if isinstance(B.get('classPose'), list) else B.get('classPose')) or 'sit', 'extra': True, 'seat': True, 'facing': side, **({'eyesOn': B['classEyes']} if B.get('classEyes') else {}), **({'face': B['classFace'] if isinstance(B['classFace'], str) else B['classFace'][i % len(B['classFace'])]} if B.get('classFace') else {})}
                        cast.setdefault(sid, student_look(rng, cast))
                if not seats:
                    bnotes.append(f'block {k + 1}: "class" asked, but the set has no seat_* marks')
            # a beat for "class" is a beat for every classmate, each a moment apart (the whole room jumps, 2026-12-17)
            if any(bb.get('who') == 'class' for bb in B2['beats']):
                cls_ = [w_ for w_ in B2['cast'] if re.match(r'student\d+$', w_)]
                B2['beats'] = [x_ for bb in B2['beats'] for x_ in ([{**bb, 'who': w_, 'delay': round((bb.get('delay') or 0) + 0.05 * (i_ * 7 % 5), 2)} for i_, w_ in enumerate(cls_)] if bb.get('who') == 'class' else [bb])]
            if B.get('crowd') and bmap and bmap.get('proj'):
                crowd_extras(B, B2, bmap, cast, random.Random(f"crowd|{ep.get('slug', '')}|{cid}|{k}"), bt, bend, bnotes, k)
            # owner draft 1 (crush 2026-12-14, "there are no students in the classroom"): a lesson room is never empty; seated
            # classmates ("class": true), a standing class ("crowd": {...}) or "empty": "<why the script says it is empty>"
            _rn = (bset.get('location') or bset.get('room') or '') if isinstance(bset, dict) else str(bset or '')
            if re.match(r'@?(classroom|lab|artroom|canteen|hall_|gym|school_field)', _rn) and not (B.get('empty') or B.get('class') or B.get('crowd')):
                _nx = sum(1 for c_ in (B2.get('cast') or {}).values() if isinstance(c_, dict) and c_.get('extra'))
                if _nx < 3:
                    problems.append(f'block {k + 1}: {_rn} with {_nx} classmates: a lesson is never empty: add "class": true (seats), '
                                    f'"crowd": {{...}} (standing), or "empty": "<why>" when the script says nobody is there')
            # doors (owner 2026-12-12): rooms show their doors CLOSED like Miko; a block where anyone (story cast or crowd)
            # walks in or out through a door uses the room's doors-open plate (the lit hallway shows); applied per shot below
            _dids = {d.get('id') for d in (bmap or {}).get('doors', [])}
            _dopen = bool(_dids) and any(bb.get(x_) for bb in B2['beats'] for x_ in ('enter', 'exit'))   # any name: blocking.py sends "door" / "left" / True through the room's first door too, and it stood shut in front of them (2026-12-17, Gus walked through it)
            B2['voices'] = {w: (cast.get(w) or {}).get('voice') for w in B.get('cast', {})}
            # step 5: turns / reactions / gestures the narration names become beats unless the block directs them
            if ep.get('narrationBeats', True) is not False:
                narrlint.autofill(B2, words, bt, bend, cast, res, bnotes)
            for bb in B.get('beats') or []:
                B2['voices'].setdefault(bb.get('who'), (cast.get(bb.get('who')) or {}).get('voice'))
            _aloc = location_set(ep, avset)[0] if avset else None
            blocks[k] = {'t0': bt, 't1': bend, 'set': B.get('set'), 'vset': bset, 'map': bmap, 'spec': B2, 'doorsOpen': _dopen,
                         'aspec': _aloc['spec'] if _aloc else None, 'amap': SM.map_for(_aloc['spec']) if _aloc else None,
                         'cast': blocking.compile_block(B2, bt, bend, bmap, words, res, problems, f'block {k + 1}', bnotes)}
            if blocks[k]['amap']:   # the angled opener places the same people in the angled room (its own map: sizes, seats)
                blocks[k]['acast'] = blocking.compile_block(copy.deepcopy(B2), bt, bend, blocks[k]['amap'], words, res, [], f'block {k + 1}', [])
        # a walk-out (or any move) the narration starts near the end is seen to its end: the chapter waits for it
        # (owner 2026-12-07: the video ended while mom was still storming out)
        if blocks:
            lastmove = max([w1 for A in blocks[-1]['cast'].values() for w0, w1 in getattr(A, 'walks', [])] + [0.0])
            if lastmove + 0.5 > dur:
                bnotes.append(f'chapter runs on {lastmove + 0.5 - dur:.1f}s after the voice so the last move is seen to its end')
                dur = lastmove + 0.5; blocks[-1]['t1'] = dur
        for i, s0 in enumerate(ch['shots']):
            s = copy.deepcopy(s0); s['_srci'] = i   # its script shot (an angled opener is split off a shot: same source)
            if i == 0:
                start = 0.0
            else:
                start, cursor = resolve_at(s.get('at'), words, toks, cursor, prev)
                if start is None:
                    problems.append(f'shot {i + 1}: cannot find "{s.get("at")}" in the voice track'); start = prev + 2.0
                start = max(start + float(s.get('lead', s.get('delay', -0.08))), prev + 0.4)  # cut a hair before the word
            s['start'] = round(start, 3)
            # a shot cut a hair before the word that starts a block belongs to that block: start it exactly at the
            # block (cutting 0.08 s early left the shot in the old place, then a 0.05 s sliver at the block start)
            blk = next((B for B in reversed(blocks) if B['t0'] <= start + 0.15), None) if blocks else None
            if blk and blk['t0'] > start:
                start = blk['t0']; s['start'] = round(start, 3)
            if blk and 'actors' not in s0:
                own = s0.get('set') if isinstance(s0.get('set'), dict) else None
                bset = blk['set']
                # a shot that hides a movable piece of the block's room keeps its "hide" (2026-12-08: the rig and truss
                # moved as sprites but the plate still showed them, the block's set replaced the shot's)
                if own and own.get('hide') and isinstance(bset, str) and bset.startswith('@') and own.get('location') == bset[1:]:
                    bset = dict(own)
                elif s0.get('set') is not None and set_key(s0.get('set')) != set_key(bset):
                    # pipeline fix 4 (owner 2026-12-09 root-cause review): the Monday-morning shot asked for @bedroom_day,
                    # the block's @bedroom silently won, and the "fix" never reached the video. A conflict is an error.
                    problems.append(f'shot {i + 1}: its set {set_key(s0.get("set"))} is overridden by its block\'s set '
                                    f'{set_key(bset)} (block at {blk["t0"]:.1f}s). Start a new block at this line with the '
                                    f'set you want, or remove the shot\'s "set"')
                if bset is blk['set'] and blk.get('vset') is not None:
                    bset = blk['vset']   # the scene's chosen view (scene_view: one angle for the whole scene)
                s['set'] = bset; s['_block'] = blk
            # owner 2026-12-13 (garage roof "does not move"): a movable piece the shot moves as a sprite is taken out of the
            # plate automatically - else the sprite slides over its own painted copy and nothing seems to move
            _mv = {p.get('of') for p in s.get('props') or [] if p.get('type') == 'sprite' and p.get('of')}
            if _mv and isinstance(s.get('set'), dict) and s['set'].get('location'):
                _R = room3d(s['set'].get('_room') or ((ep.get('locations') or {}).get(s['set']['location']) or {}).get('room') or s['set']['location'])
                _mv &= set((_R or {}).get('sprites', {}))
                if _mv - set(s['set'].get('hide') or []):
                    s['set'] = dict(s['set'], hide=sorted(set(s['set'].get('hide') or []) | _mv))
            loc, lerr = location_set(ep, s.get('set'))
            if lerr:
                problems.append(f'shot {i + 1}: {lerr}')
            elif loc:
                s['set'] = loc['spec']
                _R3 = loc['spec'].get('room3d') if isinstance(loc['spec'], dict) else None
                if (s.get('_block') or {}).get('doorsOpen') and _R3 and _R3.get('plateDoorsOpen'):   # someone walks through a door
                    _pl = next((it for it in loc['spec']['items'] if it.get('plate')), None)
                    if _pl and _pl['src'] == _R3['plate']['src']: _pl['src'] = _R3['plateDoorsOpen']   # (a plate with a piece hidden keeps its doors closed)
                if loc['actorScale']:
                    s.setdefault('actorScale', loc['actorScale'])
                if loc['floor'] is not None:
                    for a_ in s.get('actors', []):
                        if a_.get('y') is None and not a_.get('path'):
                            a_['y'] = loc['floor']
            for a_ in s.get('actors', []):
                a_.setdefault('id', a_.get('who'))
            shots.append(s); prev = start
        for n_ in bnotes:
            log(cid, n_)
        # the conversation camera (scripts/camplan.py) plans each block's shots from the block itself
        for i, s in enumerate(shots):
            s['end'] = shots[i + 1]['start'] if i + 1 < len(shots) else dur
        for blk in blocks:
            sh = [s for s in shots if s.get('_block') is blk]
            if not sh:   # 2026-12-21: a shot ran on over two blocks and everything the second one asked for was lost without a word
                problems.append(f'block at "{blk["spec"].get("at")}": no shot starts on it, so its people and beats never show. Fix: put its beats into the block of the running shot, or give it a shot')
            if sh and (ep.get('camera', style.get('camera', 'plan')) == 'plan'):
                segs, whys = camplan.plan_block(blk, sh, blk['t0'], blk['t1'], log=lambda x: log(cid, x))
                log(cid, f'camera plan: {sum(1 for w in whys if w[2] == "cut")} cuts, {sum(1 for w in whys if w[2] == "blend")} blends over {blk["t1"] - blk["t0"]:.1f}s')
        # the angled opener: the block's first shot is split at its first cut; the part before it shows the angled room
        for blk in blocks:
            if not blk.get('aspec'):
                continue
            sh = sorted([s for s in shots if s.get('_block') is blk], key=lambda x: x['start'])
            if not sh:
                continue
            s1_ = sh[0]; tr = (s1_.get('camera') or {}).get('track') or []
            if not tr:
                continue
            dur_ = s1_['end'] - s1_['start']
            if tr[0].get('zoom', 1) > 1.12:   # the scene opens on a close shot: a short angled wide comes first (Miko opens wide)
                tcut = min(2.0, dur_ * 0.5)
            else:
                tcut = next((kk['t'] for kk in tr if kk.get('cut') and kk['t'] > 0.5), None)
                tcut = min(tcut if tcut is not None else 3.0, 4.0, dur_)   # Miko's openers: 1-4 s
            A_ = copy.deepcopy({k_: v_ for k_, v_ in s1_.items() if k_ != '_block' and k_ not in TIMED_LISTS}); A_['_block'] = blk; A_['_angled'] = True   # sounds / overlays stay on the shot after (never twice)
            A_['set'] = copy.deepcopy(blk['aspec'])
            _R3a = A_['set'].get('room3d') if isinstance(A_['set'], dict) else None
            if blk.get('doorsOpen') and _R3a and _R3a.get('plateDoorsOpen'):
                _pl = next((it for it in A_['set']['items'] if it.get('plate')), None)
                if _pl: _pl['src'] = _R3a['plateDoorsOpen']
            A_['camera'] = {k_: v_ for k_, v_ in (A_.get('camera') or {}).items() if k_ not in ('on', 'frame', 'item', 'with')}
            A_['camera'].update(track=[{'t': 0, 'cx': 960, 'cy': 540, 'zoom': 1.0}, {'t': round(tcut, 3), 'cx': 960, 'cy': 540, 'zoom': 1.03}],
                                why=['angled opener (Miko: a scene opens with one wide angled shot, then cuts in)'])
            if tcut >= dur_ - 0.05:
                shots[shots.index(s1_)] = A_
            else:
                nk = [dict(kk, t=round(kk['t'] - tcut, 3)) for kk in tr if kk['t'] >= tcut - 1e-6]
                if nk:
                    nk[0] = dict(nk[0], t=0.0); nk[0].pop('cut', None)
                s1_['camera'] = dict(s1_['camera'], track=nk or [dict(tr[-1], t=0.0)])
                s1_['start'] = round(s1_['start'] + tcut, 3); s1_.pop('transition', None)   # the scene's way in is on the opener
                shots.insert(shots.index(s1_), A_)
        for i, s in enumerate(shots):
            s['end'] = shots[i + 1]['start'] if i + 1 < len(shots) else dur
            blk = s.pop('_block', None)
            if blk:
                _ang = s.pop('_angled', False)
                s['actors'] = blocking.shot_actors(blk['acast'] if _ang else blk['cast'], blk['amap'] if _ang else blk['map'], s['start'], s['end'], s.get('acting'))
                pin_props(s, blk['amap'] if _ang else blk['map'])
                # onFloor runs on over the cut while the old pose still eases out into sitFloor: he half stood up for a moment (2026-12-21)
                was = {x.get('id'): x for x in (shots[i - 1].get('actors') or [])} if i else {}
                for x in s['actors']:
                    if not x.get('onFloor') and (was.get(x.get('id')) or {}).get('onFloor') and any(-0.05 <= q.get('t', 0) <= 1.0 and str(q.get('pose')).startswith('sitFloor') for q in x.get('poses') or []):
                        x['onFloor'] = True
            # resolve inner "at" anchors to shot-relative t
            for key in TIMED_LISTS:
                for it in s.get(key, []) or []:
                    if isinstance(it.get('at'), str) and not it['at'].startswith('+'):
                        t_abs, _ = resolve_at(it['at'], words, toks, 0, s['start'])
                        if t_abs is None:
                            problems.append(f'shot {i + 1} {key}: cannot find "{it["at"]}"')
                        else:
                            it['t'] = round(max(0.0, t_abs - s['start']), 3)
                            if t_abs > s['end'] - 0.05 and key in ('overlays', 'fx', 'sfx', 'props', 'bubbles'):
                                # owner 2026-12-07 preview2 prep: a fact card timed after its shot ended never showed
                                problems.append(f'shot {i + 1} {key}: "{it["at"]}" is at {t_abs:.1f}s, after the shot ends '
                                                f'({s["end"]:.1f}s): it would never show; move it to the shot that is up then')
            for it in (s.get('camera') or {}).get('cuts', []) or []:
                if isinstance(it.get('at'), str) and not it['at'].startswith('+'):
                    t_abs, _ = resolve_at(it['at'], words, toks, 0, s['start'])
                    if t_abs is None:
                        problems.append(f'shot {i + 1} camera cut: cannot find "{it["at"]}"')
                    else:
                        it['t'] = round(max(0.0, t_abs - s['start'] - 0.08), 3)
                elif isinstance(it.get('at'), str):
                    it['t'] = float(it['at'][1:])
                it.setdefault('t', 0)
            # owner draft 1 (crush 2026-12-14, "what is this chibi version of characters"): the flat crowd.js sprite layer is
            # drawn small and flat over a 3D room; rooms get real extras (block "crowd" / "class") instead
            if isinstance(s.get('crowd'), dict) and s['crowd'].get('n') and (s.get('set') or {}).get('room3d'):
                problems.append(f'shot {i + 1}: a flat sprite crowd ("crowd" with "n" on a shot) in a 3D room reads as chibi '
                                'kids: use the block\'s "crowd": {"pairs", "solo"} or "class": true (real extras at room scale)')
            R = (s.get('crowd') or {}).get('react')
            if R and isinstance(R.get('at'), str):
                t_abs, _ = resolve_at(R['at'], words, toks, 0, s['start'])
                if t_abs is None:
                    problems.append(f'shot {i + 1} crowd react: cannot find "{R["at"]}"')
                else:
                    R['t'] = round(max(0.0, t_abs - s['start']), 3)
            for a_ in s.get('actors', []):
                # named looks (2026-12-09, what-if-bunker): "look": "age25" or {"look": "year10+suit"} -> the fields of
                # cast.<who>.looks.<name> (gate 3 designs: ages, suits), merged left to right, explicit keys on top
                L = a_.get('look')
                L = {'look': L} if isinstance(L, str) else L
                if isinstance(L, dict) and isinstance(L.get('look'), str):
                    names, M = L['look'].split('+'), {}
                    for n in names:
                        got = ((ep.get('cast') or {}).get(a_.get('who')) or {}).get('looks', {}).get(n)
                        if got is None:
                            problems.append(f'shot {i + 1}: {a_.get("who")} has no designed look "{n}" (cast.{a_.get("who")}.looks)')
                        else:
                            M.update(json.loads(json.dumps(got)))
                    M.update({k: v for k, v in L.items() if k != 'look'})
                    M['look'], M['looks'] = names[0], names
                    a_['look'] = M
            smap = SM.map_for(s.get('set') or 'void')
            for a_ in s.get('actors', []):
                # marks -> x, y (lib/stage.js): blocking is written as places, never pixels
                q = SM.place(smap, a_.get('mark')) if a_.get('mark') is not None and a_.get('x') is None else None
                if q:
                    a_['x'] = round(q['x'], 1); a_.setdefault('y', round(q['y'], 1))
                elif a_.get('mark') is not None and a_.get('x') is None:
                    problems.append(f'shot {i + 1}: {a_.get("who")}: unknown mark {a_["mark"]!r} (marks: {", ".join((smap or {}).get("marks", {}))})')
                for k in a_.get('path') or []:
                    if k.get('mark') is not None:
                        q = SM.place(smap, k['mark'])
                        if q:
                            k['x'] = round(q['x'], 1); k['y'] = round(q['y'], 1)
                for key in ('poses', 'faces'):
                    for k in a_.get(key, []) or []:
                        if isinstance(k.get('at'), str):
                            t_abs, _ = resolve_at(k['at'], words, toks, 0, s['start'])
                            if t_abs is not None:
                                k['t'] = round(max(0.0, t_abs - s['start']), 3)
                        k.setdefault('t', 0)
                if a_.get('block'):
                    ent = None
                else:
                  ent = auto_entrance(a_, [w for w in words if s['start'] <= w['s'] < s['end']], s['start'], s['end'] - s['start'], smap)
                if ent:
                    log(cid, f'shot {i + 1}: narration says {a_.get("who")} {ent}: they walk in from off screen')
                if not a_.get('block') and auto_walk_path(a_, s['end'] - s['start'], smap):
                    log(cid, f'shot {i + 1}: {a_.get("who")} walks with no path: added one (no walking on the spot)')
                if isinstance(a_.get('talk'), str) and a_['talk'] == 'auto':
                    sw = [w for w in words if s['start'] <= w['s'] < s['end']]
                    if any(w.get('who') for w in words):  # tagged dialogue ({who}"line"): only that speaker's lines, never narration
                        me = {a_.get('who'), (cast.get(a_.get('who')) or {}).get('voice')} - {None, '', 'narrator'}
                        sw = [w for w in sw if w.get('who') and w.get('who') in me]  # untagged words are the narrator's: nobody's mouth
                    # narration is not the character talking: when the shot's text has quotes, only quoted words move the mouth
                    QQ = '"“”'
                    # a chapter with no tagged dialogue at all is pure narration: no mouth moves unless the words are quoted
                    # (what-if-bunker c05, 2026-12-09: both mouths ran under the narrator)
                    if not any(w.get('who') for w in words) and not any(ch in w['w'] for w in sw for ch in QQ):
                        sw = []
                    if any(ch in w['w'] for w in sw for ch in QQ):
                        # a cut inside a long speech: the first quote mark of this shot is the CLOSING one, so he was already talking (mouth stayed shut, 2026-12-20)
                        q0 = next(w['w'] for w in sw if any(ch in w['w'] for ch in QQ)); inq, keep = not any(q0.startswith(ch) for ch in QQ), []
                        for w in sw:
                            opens = any(w['w'].startswith(ch) for ch in QQ)
                            if opens:
                                inq = True
                            if inq:
                                keep.append(w)
                            if inq and any(w['w'].rstrip('.,!?;:').endswith(ch) for ch in QQ) and (len(w['w']) > 1 or not opens):
                                inq = False
                        sw = keep
                    a_['talk'] = [[max(0, w['s'] - s['start']), w['e'] - s['start']] for w in sw]
        # the real mouth shapes of the voice (kit3d/lips.py, 2026-12-17): the spoken line moves the mouth, not a set pattern; only where that person talks on screen
        lipf = os.path.join(a.ep, 'audio', f'{cid}.lips.json')
        if os.path.exists(lipf) and style.get('people') == '3d':
            cues = json.load(open(lipf, encoding='utf-8'))
            for s in shots:
                for a_ in s.get('actors') or []:
                    T = a_.get('talk')
                    if isinstance(T, list) and T:
                        lo, hi = min(x[0] for x in T) + s['start'], max(x[1] for x in T) + s['start']
                        a_['lips'] = [[round(c[0] - s['start'], 3), round(c[1] - s['start'], 3), c[2]] for c in cues if c[1] > lo - 0.1 and c[0] < hi + 0.1]
        icons_to_thought(ch, shots)
        real_fx(ch, shots, style, words)
        resolve_transitions(ep, ch, shots, style, V, last_tr)
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
        import autodirect
        n_cuts = autodirect.plan(shots, words, style)
        if n_cuts:
            print(f'  {cid}: camera added {n_cuts} cuts from the story (reactions, named objects, entrances); "why" in build/{cid}.timeline.json')
        if ep.get('sound', style.get('sound', 'auto')) == 'auto':
            sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
            import soundplan
            rep = soundplan.plan(shots, sfx_lib, ch['shots'], f'{ep.get("slug", "")}|{cid}', {'ambienceBeds': ep.get('ambienceBeds', b.get('ambienceBeds', False)),
                                 'doorSounds': ep.get('doorSounds') or {}, 'groups': soundplan.voice_groups(ep.get('cast') or {}, ep.get('heroGroup') or b.get('heroGroup') or 'boy'),
                                 'laughs': {k: v['laugh'] for k, v in (ep.get('cast') or {}).items() if isinstance(v, dict) and v.get('laugh')},
                                 'vocs': {k: v['vocs'] for k, v in (ep.get('cast') or {}).items() if isinstance(v, dict) and v.get('vocs')},
                                 'stepSounds': {k: v['steps'] for k, v in (ep.get('cast') or {}).items() if isinstance(v, dict) and isinstance(v.get('steps'), dict)},
                                 'extras': [k for k, v in (ep.get('cast') or {}).items() if isinstance(v, dict) and (v.get('extra') or v.get('crowd'))],
                                 'look': (ep.get('style') or {}).get('look'), 'sfxTone': (ep.get('style') or {}).get('sfxTone'), 'approvedSounds': (ep.get('style') or {}).get('approvedSounds'), 'words': words,
                                 'footfalls': json.load(open(_ff, encoding='utf-8')) if os.path.exists(_ff := os.path.join(a.ep, 'build', cid + '.steps.json')) else None})
            n_auto = sum(len(k) for *_, k in rep)
            # episode "bedSwap": {"<bed>": "<owner's pick>"} (crush 2026-12-14, owner: "use the ElevenLabs one ... every
            # murmur"): the owner's chosen bed replaces the picked one everywhere in the episode
            for s_ in shots:
                if s_.get('ambience') in (ep.get('bedSwap') or {}):
                    s_['ambience'] = ep['bedSwap'][s_['ambience']]
            # owner 2026-12-08 ("the crowd laugh is louder than the murmur"): the murmur was turned down four times but the
            # laughs never followed it. Every laugh now sits at most laughOverBedDb over the bed under it, automatically.
            import math as _m
            lim = float(ep.get('laughOverBedDb', 12))
            for s_ in shots:
                bdb = s_.get('ambienceDb') if s_.get('ambience') else None
                for x in s_.get('sfx') or []:
                    nm = str(x.get('name', ''))
                    if bdb is None or not nm.startswith('crowd_laugh') or nm not in sfx_lib:   # one person's laugh is foreground, like a line
                        continue
                    md = G.mean_db(sfx_lib[nm])
                    if md is None:
                        continue
                    cap = 10 ** ((bdb + lim - 0.5 - md) / 20)
                    if float(x.get('vol', 1)) > cap:
                        x['vol'] = round(cap, 3); x['why'] = (x.get('why') or '') + f' (capped {lim:g} dB over the murmur)'
        # owner draft 1 (crush 2026-12-14, "check if every action has its action voice"): a told vocal action (yelps, spits
        # out, jumps, trips, gasping, catches fire, dizzy) with no voice under it played silent; every one needs a voc_/crowd_ cue
        # from 0.3 s before its sentence to 1.5 s after it. A heart that "jumps" is not a voice.
        _VACT = re.compile(r"\b(yelps?|yell(?:s|ing)?|screams?|shrieks?|gasp(?:s|ing)?|laugh(?:s|ing)|giggl\w+|sighs?|groans?|grunts?|"
                           r"cough(?:s|ing)?|chok\w+|spits?|sputter\w*|sneez\w+|cries|crying|sobs?|whimper\w*|winces?|jumps|trips|"
                           r"falls|slaps|catches fire|dizzy|pain|bangs?|stubs?|pant\w*|hiccup\w*|explodes)\b", re.I)
        _sent, _cur = [], []
        for w_ in words:
            _cur.append(w_)
            if re.search(r'[.!?]["\u201d\']?$', w_['w']):
                _sent.append(_cur); _cur = []
        if _cur:
            _sent.append(_cur)
        _vt = [s_['start'] + float(x.get('t', 0)) for s_ in shots for x in (s_.get('sfx') or [])
               if str(x.get('name', '')).startswith(('voc_', 'crowd_'))]
        for sn in _sent:
            txt = ' '.join(w_['w'] for w_ in sn)
            m_ = _VACT.search(txt)
            if not m_ or (m_.group(1).lower() == 'jumps' and re.search(r'\b(heart|it)\s+jumps', txt, re.I)):
                continue
            if re.search(r"\b(?:not|never|without|\w+n['\u2019]t)\s+$", txt[:m_.start()], re.I):   # "She doesn't gasp.": there is nothing to hear (secret c06)
                continue
            a_, b_ = sn[0]['s'] - 0.3, sn[-1]['e'] + 1.5
            if not any(a_ <= t_ <= b_ for t_ in _vt):
                p_ = (f'{sn[0]["s"]:.1f}s "{txt[:70]}": "{m_.group(1)}" has no voice sound (voc_/crowd_): give the '
                      'doer their own voc (cast vocs) or a crowd cue')
                wv = 'voice' in (ep.get('reasonsFor') or []) and G.waived_text(ep, 'sound', p_)   # owner 2026-12-21, only an episode that lists it: a written reason per proven false alarm
                if wv and (wv.get('where') or '').split()[:1] == [cid]:
                    print(f'  {cid} waived {p_}  [{wv["why"]}]')
                else:
                    problems.append(p_)
        # craft lints (warnings, owner 2026-12-07 after preview1): on-screen text that only repeats what is being said
        # ("144 LAUGHS" over "one hundred and forty four ... laugh") adds nothing; and the video's first 5 s must show
        # something HAPPEN (a cut, a move, a pose, an effect), not a still of the aftermath
        tl_warns = text_echo_lint(shots, words)
        if ch is ep['chapters'][0]:
            tl_warns += hook_event_lint(shots, blocks, words, toks)
        # step 5: what the narration says happens must happen on screen
        if ep.get('narrationLint', True) is not False:
            for p_ in narrlint.check(shots, words, cast):
                # a proven check mistake (wrong person, a past memory, a verb used in general) is waived with the owner's
                # reason in episode.json "waive" (gate "narration", where, text = part of the message); printed, never silent
                wv = G.waived_text(ep, 'narration', p_)
                if wv and (wv.get('where') or '').split()[0:1] == [cid]:
                    print(f'  {cid} waived {p_}  [{wv["why"]}]')
                else:
                    problems.append(p_)
        problems += lift_lint(shots)
        images, missing = collect_images(a.ep, shots)
        for m in missing:
            problems.append(f'picture not found: {m}')
        # GATE 2 (owner 2026-12-08): the show table - every named thing in "see", in the vocabulary; its musts go to stagecheck
        P3 = G.cards.p3(a.ep, ep, cid)   # pipeline 3 also turns the constant handheld wobble off (owner 2026-12-09); fx shake stays
        if P3:   # pipeline 3 (workflow review 2026-12-09): the verb check runs while staging, not first at gates/render
            _rv = os.path.join(a.ep, 'review')
            _reviewed = {f.split('.')[0] for f in os.listdir(_rv) if f.endswith('.board.json')} if os.path.isdir(_rv) else set()
            g2f, _ = G.showgate.check(dict(ep, chapters=[ch], cast=cast, _verbs={'reviewed': _reviewed}), V, os.path.join(ASSETS, 'library', 'rooms'))
        else:
            g2f, _ = G.showgate.check({'chapters': [ch], 'cast': cast}, V, os.path.join(ASSETS, 'library', 'rooms'))
        problems += [f'gate 2 {g} {m}' for g, _c, _t, m in g2f]
        musts = G.showgate.musts(ch, words, toks, lambda at, frm: resolve_at(at, words, toks, 0, 0)[0])
        if style.get('look') == 'miko' or style.get('sfxTone') == 'real':   # real story (draft 1 fix 2026-12-13): the show check follows real_fx
            _m2 = []
            for m_ in musts:
                if m_.get('kind') == 'fx' and m_.get('what') in CARTOON_FX:
                    continue   # dropped on purpose: no cartoon effects in a real story
                if m_.get('kind') == 'fx' and m_.get('what') == 'handGlow' and any(COLD_W.match(norm(w_)) for w_ in re.findall(r"[A-Za-z']+", m_.get('line', ''))):
                    continue   # the glow ends on the cold words (glow_follows_words)
                if m_.get('kind') == 'fx' and m_.get('what') == 'smoke':
                    m_ = dict(m_, what='smokeReal')
                _m2.append(m_)
            musts = _m2
        if style.get('people') == '3d':
            PC.settle_places(musts, sorted(shots, key=lambda s_: s_['start']))   # owner 2026-12-17: the room at night / with the light off / its next floor is the same place
        problems += G.laugh_levels({'shots': shots}, sfx_lib, float(ep.get('laughOverBedDb', 12)))
        problems += G.counter_sync({'shots': shots, 'words': words})
        # pipeline fixes 3 + 8 (2026-12-09): continuity (the breakdown: day/night, place, props across cuts) and the sound
        # sheet (beds, hit sounds, crowd laughs). Pipeline 2 episodes fail on them; older ones see them as info.
        for sh_ in shots:
            sh_.setdefault('end', None)
        for k_, sh_ in enumerate(shots):
            if sh_['end'] is None:
                sh_['end'] = shots[k_ + 1]['start'] if k_ + 1 < len(shots) else dur
        if style.get('people') == '3d':
            PC.fit_named(musts, sorted(shots, key=lambda s_: s_['start']))   # 2026-12-21: a still view opens up until the named piece is in it
        cs = G.continuity.check(ch, shots, words, os.path.join(ASSETS, 'library', 'rooms'), strict=G.pipeline(ep) >= 2) + G.soundcheck.check(shots, cast) + G.soundcheck.said(shots, words) + G.soundcheck.cut(shots, PEAKS)
        for p_ in cs:
            wv = G.waived_text(ep, p_.split(':')[0] in ('bed', 'bedplace', 'hit', 'laugh', 'said', 'breath', 'cut') and 'sound' or 'continuity', p_)
            if wv:
                print(f'  {cid} waived {p_}  [{wv["why"]}]')
            elif G.pipeline(ep) >= 2:
                problems.append(p_)
            else:
                print(f'  {cid} info (pipeline 2 check) {p_}')
        if P3:   # pipeline 3: the shot card (reads / light / key / change), from the data, before any board
            for p_ in G.cards.check(a.ep, ep, ch, shots, words, musts, G.board_lines(ch, {'words': words, 'musts': musts}, long_rows=True),
                                    os.path.join(ASSETS, 'library', 'rooms')):
                wv = 'card' in (ep.get('reasonsFor') or []) and G.waived_text(ep, 'card', p_)   # owner 2026-12-21, see above
                if wv and (wv.get('where') or '').split()[:1] == [cid]:
                    print(f'  {cid} waived {p_[:150]}  [{wv["why"]}]')
                else:
                    problems.append(p_)
        tl = {'fps': ep.get('fps', b.get('fps', 30)), 'width': 1920, 'height': 1080, 'duration': round(dur, 3), 't0': 0,
              'cast': cast, 'style': (dict(style, handheld=0) if P3 else style), **({'p3': True} if P3 else {}), 'words': words, 'shots': shots, 'chapter': cid, 'images': images,
              'captions': ch.get('captions', ep.get('captions', b.get('captions', 'off'))), 'captionStyle': b.get('captionStyle', {}),
              'watermark': b.get('watermark'), 'musts': musts, 'waive': G.waivers_for(ep, cid), 'src': G.ep_src_hash(ep, cid), 'problems': problems, 'pipeline': G.pipeline(ep),
              'lines': [list(l) for B in blocks if isinstance(B, dict) for l in B['spec'].get('_lines', [])]}   # stagecheck: who each line is said to
        seen_ = os.path.join(bdir, cid + '.seen.angles.json')   # the camera angles of the last draft the owner watched stay (kit3d/director.js keepCam)
        if os.path.exists(seen_):
            tl['keepCam'] = load_json(seen_)
        save_json(os.path.join(bdir, cid + '.timeline.json'), tl)
        if style.get('people') == '3d':   # owner 2026-12-17: what the plan alone shows to be wrong is told now, with its fix, not by the 3D check two minutes later
            plan_bad[cid] = PC.check(tl)
        timed.append({'id': cid, 'dur': dur, 'shots': shots})
        G.record(a.ep, 'gate4', cid + ' timeline', not problems, '; '.join(problems[:2]))
        summary.append((cid, len(shots), dur, problems, tl_warns))
        if n_auto:
            print(f'  {cid}: sound plan added {n_auto} cues (foley, beats; no room bed unless asked); see build/{cid}.timeline.json "sfx" with "why"')
            n_auto = 0
    total = 0
    for cid, n, d, probs, tw in summary:
        if cid == 'retention':
            continue
        total += d
        print(f'  {cid}: {n} shots, {d:.1f}s, {60 * n / max(d, 1):.0f} cuts/min')
        for p in probs:
            print('     !', p)
        for k_, no_, t_, m_ in plan_bad.get(cid, []):
            print(f'     {"note" if m_.startswith("(if ") else "!"} plan {k_} shot {no_} {t_:.1f}s  {m_}'.encode(sys.stdout.encoding or 'utf-8', 'replace').decode(sys.stdout.encoding or 'utf-8'))
        for w in tw:   # owner 2026-12-08: a warning blocks like an error unless the owner waived it ("waive": gate "lint")
            wv = G.waived_text(ep, 'lint', w)
            print(('     waived ' if wv else '     ! lint ') + w.encode(sys.stdout.encoding or 'utf-8', 'replace').decode(sys.stdout.encoding or 'utf-8'))
            if not wv:
                probs.append(w)
    print(f'  total {total / 60:.2f} min')
    if style.get('look') == 'miko':   # owner 2026-12-11 "make it generic": every room of a Miko-look episode is built with the Miko room kit
        for rn, st in sorted(_ROOMS.items()):
            if st and st.get('recipe') not in ('miko', 'house'):   # 'house' = the automatic house style (render.html, 2026-12-11)
                print(f'  NOTE room {rn} is in the old look; rebuild it: node tools/room3d.mjs <room> (every room gets the house style automatically)')
    if not a.chapter if hasattr(a, 'chapter') else True:
        rw, ri = retention_check(timed)
        for w in rw:
            wv = G.waived_text(ep, 'retention', w)
            print(('  waived ' if wv else '  FAIL  retention ') + w + (f'  [{wv["why"]}]' if wv else ''))
            if not wv:
                summary.append(('retention', 0, 0, [w], []))
        for l in ri:
            print('  ' + l)
    if any(p for *_, p in summary) or any(c == 'retention' for c, *_ in summary) or any(PC.sure(R_) for R_ in plan_bad.values()):
        sys.exit(1)

# ---------------------------------------------------------------- render helpers
def node_render(args):
    run(['node', os.path.join(ENGINE, 'render.mjs')] + args)

SOUND_ONLY = ('sfx', 'ambience', 'ambienceDb')   # shot keys engine/render.mjs never reads
NOT_DRAWN = ('problems', 'musts', 'waive', 'pipeline', 'keepCam')   # timeline keys engine/ never reads

def pic_key(tp):
    """the picture part of a timeline: everything but the sound keys (2026-12-13: a sound-only change made the
    draft gate ask for 5 chapters to be re-rendered with no change on screen)"""
    import hashlib
    tl = load_json(tp)
    for k in NOT_DRAWN:   # check results and notes: their text names sounds (2026-12-13: a renamed TV sound changed it)
        tl.pop(k, None)
    tl['shots'] = [{k: v for k, v in s.items() if k not in SOUND_ONLY} for s in tl.get('shots') or []]
    return hashlib.sha1(json.dumps(tl, sort_keys=True).encode()).hexdigest()

def pic_fresh(video, tp):
    """a video is up to date when its timeline's picture part has not changed since it was rendered
    (video.pic beside it, written by render); with no .pic file, the file times decide as before"""
    if not os.path.exists(video):
        return False
    side = video + '.pic'
    if os.path.exists(side):
        return open(side).read().strip() == pic_key(tp)
    return os.path.getmtime(video) >= os.path.getmtime(tp)

def contact_sheet(pngs, labels, out, cols=4, w=480):
    from PIL import Image, ImageDraw
    ims = [Image.open(p) for p in pngs]
    h = int(w * ims[0].height / ims[0].width)
    rows = math.ceil(len(ims) / cols)
    sheet = Image.new('RGB', (cols * w, rows * (h + 28)), (24, 22, 28))
    d = ImageDraw.Draw(sheet)
    for i, (im, lab) in enumerate(zip(ims, labels)):
        x, y = (i % cols) * w, (i // cols) * (h + 28)
        sheet.paste(im.resize((w, h)), (x, y + 28))
        d.text((x + 6, y + 6), lab, fill=(255, 230, 160))
    sheet.save(out, quality=86)

def cmd_storyboard(a):
    """One still per shot (middle of the shot) -> numbered contact sheets for review."""
    ep = episode(a.ep)
    for ch in chapters_of(ep, a.chapter):
        tp = os.path.join(a.ep, 'build', ch['id'] + '.timeline.json')
        if not os.path.exists(tp):
            die('run timeline first')
        tl = load_json(tp); fps = tl['fps']
        frames, labels = [], []
        for i, s in enumerate(tl['shots']):
            mid = s['start'] + min(1.2, (s['end'] - s['start']) * 0.55)
            frames.append(int(mid * fps)); labels.append(f"{ch['id']} #{i + 1}  {s['start']:.1f}s  {str(s.get('set', ''))[:24]}")
        sd = os.path.join(a.ep, 'build', 'stills', ch['id'])
        shutil.rmtree(sd, ignore_errors=True)
        node_render(['--timeline', tp, '--stills', ','.join(map(str, frames)), '--stills-dir', sd, '--scale', '0.5'])
        pngs = [os.path.join(sd, f'f{f:06d}.png') for f in frames]
        for k in range(0, len(pngs), 12):
            out = os.path.join(a.ep, 'build', f'storyboard_{ch["id"]}_{k // 12 + 1}.jpg')
            contact_sheet(pngs[k:k + 12], labels[k:k + 12], out)
            print('  sheet', out)

def cmd_seams(a):
    """Cut check (HyperFrames snapshotReview.ts + references/review.md s1, Apache-2.0): stills 0.2 s before, at and 0.2 s
    after every cut, one row per cut -> build/seams_<cid>_N.jpg; plus every shot's middle at phone width (360 px wide)
    -> build/phone_<cid>.jpg, to see if text and faces still read on a phone. Stills only, no full render."""
    ep = episode(a.ep)
    for ch in chapters_of(ep, a.chapter):
        tp = os.path.join(a.ep, 'build', ch['id'] + '.timeline.json')
        if not os.path.exists(tp):
            die('run timeline first')
        tl = load_json(tp); fps = tl['fps']; last = int(tl['duration'] * fps) - 1
        rows, mids = [], []
        for i, s in enumerate(tl['shots']):
            mids.append((int((s['start'] + min(1.2, (s['end'] - s['start']) * 0.55)) * fps), f"#{i + 1}"))
            if i == 0:
                continue
            c = s['start']
            rows.append([(max(0, min(last, int(round((c + d) * fps)))), f"cut {i}>{i + 1} {c:.1f}s {lab} ({s.get('transition', 'cut')})")
                         for d, lab in ((-0.2, '-0.2'), (0.0, 'at'), (0.2, '+0.2'))])
        frames = sorted({f for r in rows for f, _ in r} | {f for f, _ in mids})
        sd = os.path.join(a.ep, 'build', 'stills', ch['id'] + '_seams')
        shutil.rmtree(sd, ignore_errors=True)
        node_render(['--timeline', tp, '--stills', ','.join(map(str, frames)), '--stills-dir', sd, '--scale', '0.5'])
        P = lambda f: os.path.join(sd, f'f{f:06d}.png')
        for k in range(0, len(rows), 6):
            part = [x for r in rows[k:k + 6] for x in r]
            out = os.path.join(a.ep, 'build', f'seams_{ch["id"]}_{k // 6 + 1}.jpg')
            contact_sheet([P(f) for f, _ in part], [l for _, l in part], out, cols=3, w=480)
            print('  seams', out)
        out = os.path.join(a.ep, 'build', f'phone_{ch["id"]}.jpg')
        contact_sheet([P(f) for f, _ in mids], [l for _, l in mids], out, cols=6, w=360)
        print('  phone', out)

def cmd_board(a):
    """GATE 5: one frame per show-table line with the line printed under it, + review/<cid>.board.todo.json for the reviewer."""
    ep = episode(a.ep)
    if getattr(a, 'owner', None):   # pipeline 3: the owner answered the open lines after the review round cap
        if not a.chapter:
            die('board --owner needs --chapter')
        G.owner_reset(a.ep, a.chapter, a.owner); print(f'  {a.chapter}: owner answer stored, review rounds start again')
    for ch in chapters_of(ep, a.chapter):
        tp = os.path.join(a.ep, 'build', ch['id'] + '.timeline.json')
        if not os.path.exists(tp):
            die('run timeline first')
        tl = load_json(tp); fps = tl['fps']
        lines = G.board_lines(ch, tl, long_rows=G.cards.p3(a.ep, ep, ch['id']))
        if not lines:
            die(f'{ch["id"]}: no line found in the voice track')
        frames = [int(t * fps) for t, _, _ in lines]
        # motion lines also get a before / after frame (G.is_motion): a still cannot show a swing or a fade
        mot = [i for i, (t, say, mm) in enumerate(lines) if G.is_motion(say, mm)]
        for i in mot:   # 2026-12-08 robustness: warn BEFORE the reviewer sees it (a warning, not a block: some are words only)
            t, say, mm = lines[i]
            if not G.motion_changes(tl, t):
                print(f'  WARN  motion {ch["id"]} line {i + 1} "{say[:60]}": nothing changes in the data around it (no pose, '
                      f'walk, contact, prop anim, fx or counter within -0.7/+1.5 s): fix the staging, or it is a word only')
        dur_f = int(tl.get('duration', 1e9) * fps) - 1
        extra = sorted({max(0, min(dur_f, frames[i] + d)) for i in mot for d in (-int(0.7 * fps), int(0.7 * fps))} - set(frames))
        sd = os.path.join(a.ep, 'build', 'board', ch['id'])
        shutil.rmtree(sd, ignore_errors=True)
        node_render(['--timeline', tp, '--stills', ','.join(map(str, sorted(set(frames) | set(extra)))), '--stills-dir', sd, '--scale', '0.5'])
        pngs = [os.path.join(sd, f'f{f:06d}.png') for f in frames]
        from PIL import Image, ImageDraw
        import textwrap
        for k in range(0, len(pngs), 6):
            ims = [Image.open(p) for p in pngs[k:k + 6]]
            w = 960; h = int(w * ims[0].height / ims[0].width); cap = 74  # full rendered size: faces must read (optimise 4)
            sheet = Image.new('RGB', (2 * w, 3 * (h + cap)), (20, 18, 24)); d = ImageDraw.Draw(sheet)
            for i, (im, (t, say, mm)) in enumerate(zip(ims, lines[k:k + 6])):
                x, y = (i % 2) * w, (i // 2) * (h + cap)
                sheet.paste(im.resize((w, h)), (x, y))
                txt = f'{k + i + 1}. {t:.1f}s  ' + say
                d.text((x + 8, y + h + 4), '\n'.join(textwrap.wrap(txt, 92)[:3]), fill=(255, 236, 170))
                if mm:
                    d.text((x + 8, y + h + 50), 'must see: ' + ', '.join(m['target'] for m in mm)[:150], fill=(150, 220, 255))
            out = os.path.join(a.ep, 'build', f'board_{ch["id"]}_{k // 6 + 1}.jpg'); sheet.save(out, quality=88)
            print('  board', out)
        if mot:
            from PIL import Image, ImageDraw
            w3 = 640; im0 = Image.open(pngs[0]); h3 = int(w3 * im0.height / im0.width); cap = 40
            for k in range(0, len(mot), 8):
                rows = mot[k:k + 8]
                sheet = Image.new('RGB', (3 * w3, len(rows) * (h3 + cap)), (20, 18, 24)); d = ImageDraw.Draw(sheet)
                for r, i in enumerate(rows):
                    f0 = frames[i]
                    for c, f in enumerate((max(0, f0 - int(0.7 * fps)), f0, min(dur_f, f0 + int(0.7 * fps)))):
                        p_ = os.path.join(sd, f'f{f:06d}.png')
                        if os.path.exists(p_):
                            sheet.paste(Image.open(p_).resize((w3, h3)), (c * w3, r * (h3 + cap)))
                    d.text((8, r * (h3 + cap) + h3 + 4), f'{i + 1}. before / at / after (0.7 s):  ' + lines[i][1][:150], fill=(255, 236, 170))
                out = os.path.join(a.ep, 'build', f'board_{ch["id"]}_motion' + (f'{k // 8 + 1}' if len(mot) > 8 else '') + '.jpg')
                sheet.save(out, quality=88); print('  board', out, '(motion strips)')
        todo = G.board_todo(a.ep, ch['id'], tp, lines, pngs)
        if G.cards.p3(a.ep, ep, ch['id']) and todo.get('review_only') and not todo.get('round_cap'):
            # pipeline 3 (what-if-bunker c02: the same "no" came back 3 rounds running): the lines going back to the reviewer
            # on one sheet, for the builder to LOOK at first
            from PIL import Image, ImageDraw
            sel = [n for n in todo['review_only'] if 1 <= n <= len(pngs) and os.path.exists(pngs[n - 1])]
            if sel:
                w = 640; im0 = Image.open(pngs[sel[0] - 1]); h = int(w * im0.height / im0.width); cap = 40
                rows_ = (len(sel) + 2) // 3
                sheet = Image.new('RGB', (3 * w, rows_ * (h + cap)), (20, 18, 24)); d = ImageDraw.Draw(sheet)
                for j, n in enumerate(sel):
                    x, y = (j % 3) * w, (j // 3) * (h + cap)
                    sheet.paste(Image.open(pngs[n - 1]).resize((w, h)), (x, y))
                    d.text((x + 6, y + h + 4), f'{n}. ' + lines[n - 1][1][:80], fill=(255, 236, 170))
                out = os.path.join(a.ep, 'build', f'board_{ch["id"]}_changed.jpg'); sheet.save(out, quality=88)
                print(f'  LOOK FIRST: {out} (the {len(sel)} changed lines): is every earlier "no" really fixed? Only then send them to the reviewer')
        print(f'  review: a FRESH reviewer (no plan, no script first) fills review/{ch["id"]}.board.json; see SKILL.md gate 5')

def cmd_gates(a):
    """Run every gate that can run now and print one summary (also what the Stop hook reads)."""
    ep = episode(a.ep)
    ok = G.gate1(ep, a.ep)
    V = engine_vocab()
    ok = G.gate2(ep, a.ep, V, os.path.join(ASSETS, 'library', 'rooms'), a.chapter) and ok
    for ch in chapters_of(ep, a.chapter):
        tp = os.path.join(a.ep, 'build', ch['id'] + '.timeline.json')
        if os.path.exists(tp):
            print(f'GATE 5 - board review ({ch["id"]})'); ok = G.gate5(a.ep, ch['id'], tp) and ok
    if a.chapter:      # owner 2026-12-20: a new pose or prop is on a sheet for the owner before the chapter closes
        if os.path.join(ROOT, 'tools') not in sys.path: sys.path.append(os.path.join(ROOT, 'tools'))
        import block as _block
        for l in _block.refuse_close(a.ep, a.chapter): print('  FAIL ' + l); ok = False
    print('ALL GATES PASS' if ok else 'GATES FAIL')
    sys.exit(0 if ok else 1)

def cmd_gate1(a):
    ep = episode(a.ep)
    print('KIT CHECK - can we draw it')
    kit = G.canshow(ep, a.ep, engine_vocab(), os.path.join(ASSETS, 'library', 'rooms'))
    if a.approve:
        if not kit:
            die('the script cannot be locked while the kit check has undecided words (decide them in "canshow" first)')
        G.approve(ep, a.ep, a.approve)
    sys.exit(0 if G.gate1(ep, a.ep, code_only=a.code_only) and kit else 1)

def cmd_issues(a):
    """pipeline fix 10: the owner's points, each in their words, closed only with a frame from the new render"""
    if a.add:
        print('  added', G.issues.add(a.ep, a.add, a.where or 'all', a.scope or 'engine'))
    elif a.close:
        G.issues.close(a.ep, a.close, a.proof, a.fix or '', a.t, a.render, a.why_shot); print('  closed', a.close)
    elif a.keep:
        G.issues.keep(a.ep, a.keep, a.owner); print('  kept by owner', a.keep)
    for l in G.issues.table(a.ep):
        print('  ' + l)
    pr = G.issues.problems(a.ep)
    print(f'  {len(pr)} issue problem(s)' if pr else '  every issue closed with proof')

def cmd_designs(a):
    """pipeline fix 12: gate 3, every new look of the episode approved before staging"""
    if a.approve:
        G.approve_designs(a.ep, a.approve, a.what)
    print('  designs locked' if G.designs_ok(a.ep) else '  designs NOT locked: show the owner every new look, then --approve "<their words>"')

def cmd_draft(a):
    """pipeline fix 9: one fast, half-size draft of the whole video (or the chapters given) for the owner, with the
    reviewer's "unsure" list, BEFORE the full render. --approve "<their words>" records the yes per chapter."""
    ep = episode(a.ep); slug = ep.get('slug') or os.path.basename(os.path.abspath(a.ep))
    chs = chapters_of(ep, a.chapter)
    if a.approve:
        G.draft_lock(a.ep, ep, a.approve, [c['id'] for c in chs]); print('  draft approved for', ', '.join(c['id'] for c in chs)); return
    parts = []
    for ch in chs:
        cid = ch['id']; v = os.path.join(a.ep, 'build', cid + '.preview.video.mp4'); au = os.path.join(a.ep, 'build', cid + '.audio.wav')
        tp = os.path.join(a.ep, 'build', cid + '.timeline.json')
        if not pic_fresh(v, tp):
            die(f'{cid}: no up-to-date draft: render {a.ep} --chapter {cid} --preview')
        if not os.path.exists(au) or os.path.getmtime(au) < os.path.getmtime(tp):
            # 2026-12-13: a mix that stopped on one chapter left the others' old sound in the draft, unseen
            die(f'{cid}: mix first, its sound is older than its timeline (the draft has the real sound, so the owner hears it too)')
        if os.path.exists(au + '.bad'):   # 2026-12-13: a mix that failed its checks still wrote its sound and the draft took it
            die(f'{cid}: its last mix failed its checks (' + open(au + '.bad', encoding='utf-8').read().strip()[:300] + '): fix and mix again')
        mp = os.path.join(a.ep, 'build', cid + '.draft.mp4')
        run(['ffmpeg', '-y', '-loglevel', 'error', '-i', v, '-i', au, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-shortest', mp])
        an_ = os.path.join(a.ep, 'build', cid + '.angles.json')
        if os.path.exists(an_):   # the owner sees these angles now: they stay until that shot itself is changed
            shutil.copy(an_, os.path.join(a.ep, 'build', cid + '.seen.angles.json'))
        parts.append(mp)
    lst = os.path.join(a.ep, 'build', 'draft_concat.txt')
    open(lst, 'w').write('\n'.join(f"file '{os.path.abspath(p)}'" for p in parts))
    out = os.path.join(a.ep, 'final', f'{slug}.DRAFT.mp4'); os.makedirs(os.path.dirname(out), exist_ok=True)
    run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', out])
    print('  DRAFT for the owner (half size, not final):', out)
    gl = G.glance_lines(a.ep)
    if gl:
        print(f'  show the owner these {len(gl)} frames the reviewer was unsure about too:')
        for l in gl: print('   ', l)
    print('  open owner issues:', len([i for i in G.issues.load(a.ep)['issues'] if i['status'] == 'open']))
    print('  then: draft <ep> [--chapter cXX] --approve "<their words>"; new points go in  issues <ep> --add')

def cmd_breakdown(a):
    """pipeline fix 3: the breakdown sheet (room and its light, the show table's when/place/day, cast) for each shot"""
    ep = episode(a.ep)
    for ch in chapters_of(ep, a.chapter):
        tp = os.path.join(a.ep, 'build', ch['id'] + '.timeline.json')
        if not os.path.exists(tp):
            print(f'  {ch["id"]}: no timeline yet'); continue
        T = load_json(tp)
        for l in G.continuity.sheet(ch, T['shots'], T['words'], os.path.join(ASSETS, 'library', 'rooms')):
            print('  ' + l)

def cmd_handoff(a):
    """pipeline fix 11: a short note that starts the next phase in a NEW session (2026-12-09: one huge session was
    compacted again and again, and rules and fixes were lost). Written to <ep>/HANDOFF.md."""
    ep = episode(a.ep); st = load_json(G.state_path(a.ep)) if os.path.exists(G.state_path(a.ep)) else {}
    L = [f'# Handoff: {ep.get("title", "")}  ({time.strftime("%Y-%m-%d %H:%M")})', '',
         f'Phase just finished: {a.phase or "?"}. Next: {a.next or "?"}.', '',
         'Start the next session with: read SKILL.md, then this file, then run `gates <ep>`. Do not trust memory of the',
         'last session for what is fixed: issues.json and gates.state.json are the record.', '', '## Gates']
    for g, d in sorted(st.items()):
        bad = [w for w, r in d.items() if not r.get('ok')]
        L.append(f'- {g}: ' + ('all pass' if not bad else 'FAIL at ' + ', '.join(bad)))
    L += ['', '## Owner issues (issues.json)'] + ['- ' + l for l in G.issues.table(a.ep) if ' open ' in l or 'fixed' not in l] + ['']
    hp = os.path.join(a.ep, 'HOLD.md')
    if os.path.exists(hp):
        L += ['## Waiting on the owner (HOLD.md, last entry)', open(hp, encoding='utf-8').read().strip().split('\n## ')[-1], '']
    L += ['## Locks', f'- script: {"locked" if os.path.exists(os.path.join(a.ep, "review", "script.lock.json")) else "NOT locked"}',
          f'- designs: {"locked" if G.designs_ok(a.ep) else "NOT locked"}',
          f'- draft yes: {", ".join(sorted((load_json(os.path.join(a.ep, "review", "draft.lock.json")) if os.path.exists(os.path.join(a.ep, "review", "draft.lock.json")) else {"chapters": {}})["chapters"])) or "none"}']
    if a.note:
        L += ['', '## Notes', a.note]
    open(os.path.join(a.ep, 'HANDOFF.md'), 'w', encoding='utf-8').write('\n'.join(L) + '\n')
    print('\n'.join(L))

def cmd_canshow(a):
    ep = episode(a.ep)
    sys.exit(0 if G.canshow(ep, a.ep, engine_vocab(), os.path.join(ASSETS, 'library', 'rooms'), a.chapter) else 1)

def stagecheck(ep_dir, cid, shots=None):
    """tools/stagecheck.mjs on one chapter timeline: True when it passes (see the script for the checks)."""
    tp = os.path.join(ep_dir, 'build', cid + '.timeline.json')
    # the board still times, so stagecheck can prove at THOSE frames what the reviewer would otherwise be asked (owner
    # 2026-12-08 "optimise 1-4")
    try:
        _ep = episode(ep_dir)
        ch = next(c for c in _ep['chapters'] if c['id'] == cid)
        bl = G.board_lines(ch, load_json(tp), long_rows=G.cards.p3(ep_dir, _ep, cid))
        json.dump([{'n': i + 1, 't': t, 'say': say, 'musts': mm} for i, (t, say, mm) in enumerate(bl)],
                  open(tp[:-5] + '.boardtimes.json', 'w', encoding='utf-8'))
    except Exception as e:  # no voice track yet: the board-moment checks are skipped
        print(f'  {cid}: board-moment checks skipped ({e})')
    r = subprocess.run(['node', os.path.join(ROOT, 'tools', 'stagecheck.mjs'), os.path.join(ROOT, 'engine'), tp] + (['--shots', shots] if shots else []))
    return r.returncode == 0

def cmd_stagecheck(a):
    ep = episode(a.ep); bad = []
    if a.shots:   # owner 2026-12-17: the quick check while fixing; nothing is recorded, the gate stays as it was
        if not a.chapter:
            die('--shots needs --chapter')
        if not stagecheck(a.ep, a.chapter, a.shots):
            die(f'quick check: shots {a.shots} of {a.chapter} still have faults')
        return
    for ch in chapters_of(ep, a.chapter):
        ok = stagecheck(a.ep, ch['id']); G.record(a.ep, 'gate4', ch['id'], ok)
        tp = os.path.join(a.ep, 'build', ch['id'] + '.timeline.json')
        if (load_json(tp).get('style') or {}).get('people') == '3d':   # owner 2026-12-15, 3D episodes: the real bodies measured too (notes to look at, never a stop)
            r = subprocess.run(['node', os.path.join(ROOT, 'kit3d', 'checktouch.mjs'), tp], capture_output=True, text=True, encoding='utf-8')
            L = (r.stdout or '').strip().splitlines(); print(f'  3D bodies {ch["id"]}: ' + (L[0].split(': ', 1)[-1] if L and not r.returncode else 'NOT measured: ' + (r.stderr or '')[-300:]))
            for l in L[1:]: print('  NOTE  3D', l.strip())
        if not ok:
            bad.append(ch['id'])
    if bad:
        die('stagecheck failed: ' + ', '.join(bad) + ' (details in build/<chapter>.timeline.stagecheck.json)')

def render_gates(a, ep, chs):
    """Every gate before a frame is rendered (owner 2026-12-08). No --force: a gate passes, or the owner waived it in writing."""
    ok = G.gate1(ep, a.ep)
    V = engine_vocab()
    for ch in chs:
        cid = ch['id']; tp = os.path.join(a.ep, 'build', cid + '.timeline.json')
        if not os.path.exists(tp):
            print(f'  FAIL  {cid}: no timeline; run timeline'); ok = False; continue
        tl = load_json(tp)
        # stale by CONTENT (2026-12-08): what the chapter is built from changed; a waiver edit alone is not a change
        if (tl['src'] != G.ep_src_hash(ep, cid)) if 'src' in tl else os.path.getmtime(tp) < os.path.getmtime(os.path.join(a.ep, 'episode.json')):
            print(f'  FAIL  {cid}: the episode changed since this timeline was built; run timeline'); ok = False; continue
        if tl.get('waive') != G.waivers_for(ep, cid):   # waivers are refreshed in place: stagecheck reads them from here
            st = os.stat(tp); tl['waive'] = G.waivers_for(ep, cid); save_json(tp, tl)
            os.utime(tp, (st.st_atime, st.st_mtime))   # not a new timeline: the rendered video stays up to date
        if tl.get('problems') and G.pipeline(ep) >= 2 and not G.draft_ok(a.ep, ep, cid):
            # owner 2026-12-11 ("yes go ahead"): notes the owner saw on an approved draft are listed, not a stop
            # (the draft yes itself is checked below: a changed timeline needs a new draft yes)
            print(f'  note  {cid}: {len(tl["problems"])} draft note(s), the owner approved the draft with them')
        elif tl.get('problems'):
            print(f'  FAIL  {cid}: the timeline has {len(tl["problems"])} problem(s) (run timeline to see them)'); ok = False
        if G.pipeline(ep) >= 2 and not G.draft_ok(a.ep, ep, cid):
            # owner 2026-12-22 ("why cheking when i aprioved the darft", "i told yoiu to stop rining chek"): the timeline is exactly
            # the one the owner watched and approved in the draft, so the show table and stage checks are not run again (like gate 5)
            print(f'  note  {cid}: exactly the approved draft: show table and stage checks skipped (owner 2026-12-22)')
        else:
            ok = G.gate2(ep, a.ep, V, os.path.join(ASSETS, 'library', 'rooms'), cid) and ok
            print(f'GATE 4 - staging ({cid})')
            sc = stagecheck(a.ep, cid); G.record(a.ep, 'gate4', cid, sc); ok = sc and ok
        print(f'GATE 5 - board review ({cid})')
        ok = G.gate5(a.ep, cid, tp) and ok
    return ok

def cmd_render(a):
    ep = episode(a.ep)
    chs = chapters_of(ep, a.chapter)
    if not a.preview and not render_gates(a, ep, chs):
        die('a gate failed: nothing is rendered (fix it, or ask the owner; SKILL.md "The gates")')
    if not a.preview:   # pipeline fix 9: the full-quality render only after the owner's yes on the draft
        dp = [m for m in (G.draft_ok(a.ep, ep, ch['id']) for ch in chs) if m]
        if dp:
            die('\n'.join(dp))
    for ch in chs:
        tp = os.path.join(a.ep, 'build', ch['id'] + '.timeline.json')
        out = os.path.join(a.ep, 'build', ch['id'] + ('.preview' if a.preview else '') + '.video.mp4')
        # 3D (owner 2026-12-16): never skipped here. kit3d/reuse.mjs draws again only the shots whose own data OR builder files changed, so a builder fix reaches chapters that were finished before it
        if os.path.exists(out) and not a.again and not a.preview and (load_json(tp).get('style') or {}).get('people') != '3d':
            if pic_fresh(out, tp):
                log(ch['id'], 'video up to date'); continue
        log(ch['id'], 'rendering ...')
        args = ['--timeline', tp, '--out', out] + (['--fresh'] if a.again else [])   # 3D: unchanged shots are reused (kit3d/reuse.mjs); --again draws them all
        if a.workers:
            args += ['--workers', str(a.workers)]
        if os.environ.get('RENDER_GPU', '1') != '0':   # owner 2026-12-13 ("it was fast earlier"): draw with the graphics chip; the
            args += ['--gpu']                         # miko glow/blur in software ran 2.3x slower, same picture (mean diff 1.8/255)
        if a.preview:
            args += ['--scale', '0.5', '--crf', '26']
        key = pic_key(tp)   # read before rendering, so a timeline rewritten meanwhile is not taken as rendered
        node_render(args)
        with open(out + '.pic', 'w') as f:
            f.write(key)

# ---------------------------------------------------------------- sound
PEAKS = (json.load(open(os.path.join(ASSETS, 'sfx', 'peaks.json'))) if os.path.exists(os.path.join(ASSETS, 'sfx', 'peaks.json')) else {})


def cue_len(c, s, tl, at):
    """owner 2026-12-10 ("check every sound, it should only be in its frame"): a sound stops at the cut of the shot its
    moment is in (0.15 s tail, faded), not at the end of its file; "carry": true lets one run on over the cut."""
    ln = float(c.get('len', 0)) or None
    if c.get('carry'):
        return ln
    t0 = s['start'] + float(c.get('t', 0)) + float(c.get('offset', 0))
    own = next((x for x in tl['shots'] if x['start'] - 1e-3 <= t0 < x['end']), tl['shots'][-1] if t0 >= tl['shots'][-1]['end'] else s)
    cut = own['end'] - at   # owner 2026-12-13 ("sound only where its frame is"): no tail into the next shot; the fade ends at the cut
    return min(ln, cut) if ln else cut


_CLIP = {}
def _clip_len(path):
    """a sound file's length in seconds (cached)"""
    if path not in _CLIP:
        r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path], capture_output=True, text=True)
        try:
            _CLIP[path] = float(r.stdout.strip())
        except ValueError:
            _CLIP[path] = 1.0
    return _CLIP[path]


def cue_place(c, s, tl, shifted=True):
    """where a one-shot cue starts in the mix, and how much of its file's quiet start is skipped: (at, skip).
    One place for the mix and its buried check (2026-12-13: they placed cues differently).
    HyperFrames sound.md s4: the loudest moment lands one frame after the picture, moving the start at most 0.4 s.
    The peak shift never starts a sound in the shot before its own ("pre" / "carry" may).
    2026-12-13 (c05 cough, TV): a file that peaks late (cough 1.16 s in) still peaked after the cut and was chopped
    silent; then its quiet start is skipped instead, so the loud part lands on the moment, inside its own shot."""
    t0 = s['start'] + float(c.get('t', 0)) + float(c.get('offset', 0))
    at = max(0.0, t0)
    if not shifted:
        return at, 0.0
    pk = PEAKS.get(c['name'].lower(), 0.0)
    moved = (pk > 1 / 30 and 'offset' not in c and not c.get('loop') and not c.get('pre') and not c.get('noPeak')
             and not re.match(r'(amb|bed|music|riser|rise|drone|room|tone)', c['name'].lower()))
    if moved:
        at = max(0.0, at - min(pk, 0.4) + 1 / 30)
    own = next((x for x in tl['shots'] if x['start'] - 1e-3 <= t0 < x['end']), s)
    if not c.get('pre') and not c.get('carry'):
        at = max(at, own['start'])
    skip = 0.0
    if moved and not c.get('carry') and at + pk > own['end'] - 0.05:
        target = max(at, min(t0 + 1 / 30, own['end'] - 0.1))
        skip = round(min(pk, max(0.0, at + pk - target)), 3)
    return at, skip


def masked_hits(wav, tl, lib, shifted=True, must=None):
    """HyperFrames audio/read/effects.ts idea (Apache-2.0): after the mix, a one-shot sound whose own level at its peak
    is under -12 dB of the whole mix there (voice + music + other sounds) is buried. Returns lines to LISTEN to (no block).
    shifted=False reads a mix made before the peak shift (sound placed at its file start).
    must: a list that gets the FAIL lines ("buried: ...", owner 2026-12-09): an environment sound (musicplan.is_env) more than
    8 dB under, or a sound the narration names (soundcheck.named) more than 12 dB under. The rest stay LISTEN lines."""
    key = G.soundcheck.named(tl['shots'], tl.get('words') or [])
    import numpy as np
    def pcm(path):
        r = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', '8000', '-f', 's16le', '-'], capture_output=True)
        return np.frombuffer(r.stdout, dtype=np.int16).astype(np.float32)
    x = pcm(wav)
    if not x.size:
        return []
    rms = lambda a, s0, s1: float(np.sqrt(np.mean(a[max(0, int(s0 * 8000)):max(1, int(s1 * 8000))] ** 2) + 1e-9))
    vol0 = brand().get('mix', {}).get('sfx', 0.7)
    out = []
    for i, s in enumerate(tl['shots']):
        for k, c in enumerate(s.get('sfx') or []):
            n = c['name'].lower()
            if c.get('loop') or re.match(r'(amb|bed|music|riser|rise|drone|room|tone)', n) or n not in lib:
                continue
            pk = PEAKS.get(n, 0.0)
            at, skip = cue_place(c, s, tl, shifted)
            hit = at + pk - skip
            y = pcm(lib[n])
            if not y.size or hit < 0.05:
                continue
            ln = cue_len(c, s, tl, at)
            own = rms(y, pk - 0.03, pk + 0.12) * float(c.get('vol', vol0)) * (1 if not ln or pk - skip < ln else 0)
            rel = 20 * math.log10(max(own, 1e-6) / rms(x, hit - 0.03, hit + 0.12))
            env = musicplan.is_env(n)
            if must is not None and (env or (i, k) in key) and rel < (-8 if env else -12):
                must.append(f'buried: shot {i + 1} {hit:.1f}s "{c["name"]}" is {"silent (cut before its loud part)" if rel < -60 else format(-rel, ".0f") + " dB under the mix at its peak"} (limit '
                            f'{8 if env else 12} dB, {"an environment sound" if env else "the narration names it"}): raise its "vol", '
                            f'move it off a word, or check its "len" reaches its loud part')
            elif rel < -12:
                out.append(f'shot {i + 1} {hit:.1f}s "{c["name"]}" is {rel:.0f} dB under the mix at its peak: buried (louder, or move it off a word)')
    return out


def sfx_library():
    lib = {}
    for p in glob.glob(os.path.join(ASSETS, 'sfx', '*.*')):
        if p.endswith('.json'):
            continue
        lib[os.path.splitext(os.path.basename(p))[0].lower()] = p
    return lib

def sfx_prompts():
    p = os.path.join(ASSETS, 'sfx', 'prompts.json')
    return load_json(p) if os.path.exists(p) else {}

def cmd_sfx(a):
    """Make sure every sound cue used in the episode exists in assets/sfx (generate missing ones)."""
    load_env(); ep = episode(a.ep); lib = sfx_library(); prompts = sfx_prompts()
    needed = set()
    for ch in ep['chapters']:
        for s in ch.get('shots') or []:
            for c in s.get('sfx', []):
                if c.get('name'):   # some cues carry a file instead of a library name
                    needed.add(c['name'].lower())
            if s.get('ambience'):
                needed.add(s['ambience'].lower())
    missing = sorted(n for n in needed if n not in lib)
    if not missing:
        log(f'all {len(needed)} sound cues found in assets/sfx'); return
    key = os.environ.get('ELEVENLABS_API_KEY')
    if not key:
        print('  missing sound files (add them to assets/sfx/<name>.mp3, or add ELEVENLABS_API_KEY to generate):')
        for n in missing:
            print('   -', n, ' prompt:', prompts.get(n, n.replace('_', ' ')))
        sys.exit(1)
    for n in missing:
        pr = prompts.get(n, {'text': n.replace('_', ' ')})
        if isinstance(pr, str):
            pr = {'text': pr}
        body = {'text': pr['text'], 'model_id': 'eleven_text_to_sound_v3', 'prompt_influence': pr.get('influence', 0.45)}
        if pr.get('dur'):
            body['duration_seconds'] = pr['dur']
        if pr.get('loop'):
            body['loop'] = True
        req = urllib.request.Request('https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128', data=json.dumps(body).encode(), headers={'xi-api-key': key, 'Content-Type': 'application/json'})
        try:
            with urllib.request.urlopen(req, timeout=180) as r:
                data = r.read()
        except urllib.error.HTTPError as e:
            die(f'sound generation failed for {n}: {e.code} {e.read()[:300]!r}')
        with open(os.path.join(ASSETS, 'sfx', n + '.mp3'), 'wb') as f:
            f.write(data)
        log('generated sfx', n)

def pick_music(ep, ch, b):
    m = ch.get('music', ep.get('music'))
    if m is None:
        return None
    if isinstance(m, dict):   # an explicit "vol" wins; otherwise music_gain levels it against the voice
        f = m.get('file'); vol = m.get('vol')
    else:
        f, vol = m, None
    if not f:
        return None
    cands = [os.path.join(ASSETS, 'music', f)] + glob.glob(os.path.join(ASSETS, 'music', '**', f + '*'), recursive=True)
    for c in cands:
        if os.path.isfile(c):
            return c, vol
    mood_dir = os.path.join(ASSETS, 'music', f)
    if os.path.isdir(mood_dir):
        files = sorted(p for p in glob.glob(os.path.join(mood_dir, '*.*')) if p.lower().endswith(('.mp3', '.wav', '.m4a', '.ogg', '.flac')))
        if files:
            h = int(hashlib.sha1((ep.get('slug', '') + ch['id']).encode()).hexdigest(), 16)
            return files[h % len(files)], vol
    log(f'warning: music "{f}" not found in assets/music; chapter {ch["id"]} has no music')
    return None

def music_plan(ep_dir, ep, write=True):
    """The episode-wide mood music plan (scripts/musicplan.py) over every chapter's timeline, or None."""
    chs = chapters_of(ep, None)
    if not any(musicplan.music_mode(ep, c)[0] == 'mood' for c in chs):
        return None
    tls = {}
    for c in chs:
        tp = os.path.join(ep_dir, 'build', c['id'] + '.timeline.json')
        if not os.path.exists(tp):
            die(f'{c["id"]}: no timeline (the music plan spans every chapter): run timeline first')
        tls[c['id']] = load_json(tp)
    p = musicplan.plan(ep, chs, tls, ASSETS, log=log)
    if write:
        save_json(os.path.join(ep_dir, 'build', 'music.plan.json'), p)
    return p

def cmd_mix(a):
    chs_ = chapters_of(episode(a.ep), a.chapter)
    if len(chs_) > 1:
        # 2026-12-13: one chapter's problem stopped the whole mix, so the problems came one run at a time.
        # Mix every chapter (each writes its sound before its checks), then fail once with every problem listed.
        bad_ = []
        for ch_ in chs_:
            try:
                cmd_mix(argparse.Namespace(**dict(vars(a), chapter=ch_['id'])))
            except SystemExit as e_:
                if e_.code:
                    bad_.append(ch_['id'])
        if bad_:
            die(f'mix problems in {", ".join(bad_)} (every chapter is mixed; each ERROR line above says what and where)')
        return
    ep = episode(a.ep); b = brand(); lib = sfx_library(); mixcfg = dict(b.get('mix', {}), **(ep.get('mix') or {}))   # an episode's own "mix" levels win
    # 2026-12-13: new voice sounds (voc_strain_mike...) had no peaks.json entry, so they were placed and checked at their
    # silent file start (buried check read -64 dB). A sound missing from the peak table is measured before mixing.
    if any(n not in PEAKS for n, p_ in lib.items() if not p_.endswith(('.txt', '.tsv', '.md'))):
        subprocess.run([sys.executable, '-I', os.path.join(ROOT, 'tools', 'sfx_peaks.py')])
        PEAKS.clear(); PEAKS.update(json.load(open(os.path.join(ASSETS, 'sfx', 'peaks.json'))))
    # owner 2026-12-22 draft 2 ("the walk and the sound of the walk are out of step"): kit3d/footfalls.mjs, which measures when the feet really land,
    # was never run for the villain episode, so every step played on a made-up rhythm. The mix now measures any chapter whose landing times are
    # missing or belong to other shot times, and plans its sound again with them.
    if (dict(b.get('style', {}), **(ep.get('style') or {}))).get('people') == '3d':
        for ch in chapters_of(ep, a.chapter):
            tp_ = os.path.join(a.ep, 'build', ch['id'] + '.timeline.json'); sp_ = tp_.replace('.timeline.json', '.steps.json'); tl_ = load_json(tp_)
            moves_ = lambda x: sum(abs((p[i].get('x') or 0) - (p[i - 1].get('x') or 0)) + abs((p[i].get('y') or 0) - (p[i - 1].get('y') or 0)) for p in [sorted(x.get('path') or [], key=lambda q: q.get('t') or 0)] for i in range(1, len(p)))
            ff_ = load_json(sp_) if os.path.exists(sp_) else None
            need_ = {str(i + 1): s for i, s in enumerate(tl_['shots']) if any(not x.get('extra') and moves_(x) >= 3 for x in s.get('actors') or [])}
            # also when the walking itself changed (2026-12-22: the stone man's walk and every stop were rebuilt in walker.js, the old landing times stayed)
            stale_ = ff_ is not None and os.path.getmtime(sp_) < max(os.path.getmtime(os.path.join(ROOT, 'kit3d', f_)) for f_ in ('walker.js', 'people.js', 'actions.js', 'moves.js') if os.path.exists(os.path.join(ROOT, 'kit3d', f_)))
            if ff_ is None or stale_ or any(k not in ff_ or abs(ff_[k]['start'] - s['start']) > 0.02 or abs(ff_[k]['end'] - s['end']) > 0.02 for k, s in need_.items()):
                log(f'{ch["id"]}: measuring where the feet land (kit3d/footfalls.mjs), then the sound plan again')
                subprocess.run(['node', os.path.join(ROOT, 'kit3d', 'footfalls.mjs'), tp_, sp_], check=True, stdout=subprocess.DEVNULL)
                cmd_timeline(argparse.Namespace(**dict(vars(a), chapter=ch['id'])))
    mplan = music_plan(a.ep, ep)
    if mplan:
        musicplan.describe(mplan, log)
    for ch in chapters_of(ep, a.chapter):
        cid = ch['id']
        tl = load_json(os.path.join(a.ep, 'build', cid + '.timeline.json'))
        dur = tl['duration']; vf = voice_file(a.ep, cid)
        inputs = ['-i', vf]; filters = []; mixes = []
        voice_gain = mixcfg.get('voice', 1.0)
        filters.append(f'[0:a]aresample=48000,aformat=channel_layouts=stereo,volume={voice_gain},apad=whole_dur={dur:.3f}[v]')
        filters.append('[v]asplit=2[vout][vkey]')
        mixes.append('[vout]')
        n = 1
        dips = [(s_['start'] + s_['musicDip'][0], s_['start'] + s_['musicDip'][0] + s_['musicDip'][1]) for s_ in tl['shots'] if s_.get('musicDip')]
        mode, _ = musicplan.music_mode(ep, ch)
        mus = pick_music(ep, ch, b) if mode == 'forced' else None
        # owner 2026-12-07 + reference study (MikoIf, IFOLOGY, What If Effect, IFNation, IF Animations, Kiko; demucs
        # stems): no noise bed anywhere; the "constant very low sound" is the music, under ~95%+ of the runtime at
        # ~20 dB under the voice, mixed dark (little above 2 kHz). So: level each track by its own loudness against
        # the voice (musicUnderVoiceDb, default 20), cut the top (-10 dB shelf at 2 kHz), duck only gently.
        # owner 2026-12-07 ("when the environment noise is there, there's no need for music"): under an environment
        # bed (class murmur, crowd, rain...) the music is OFF, faded out / back in over ~1 s (bedMusicRamp).
        # owner 2026-12-07 ("change the music according to the video ... on throughout but according to the mood"):
        # the track follows the story's mood (scripts/musicplan.py); {"file": ...} still forces one track.
        ramp = float(mixcfg.get('bedMusicRamp', musicplan.BED_RAMP))
        gr = None
        if mode == 'mood' and mplan:
            _gains = {}
            def _gain(q):   # level the part of the track this piece plays (intros are often quieter than the whole)
                k_ = (q['file'], q['src'], q['g1'] - q['g0'])
                if k_ not in _gains:
                    _gains[k_] = music_gain(q['file'], vf, mixcfg, q['src'], q['g1'] - q['g0'])
                return _gains[k_]
            gr = musicplan.chapter_graph(mplan, cid, dur, n, _gain, dips, ramp)
            if gr:
                inputs += gr[0]; filters += gr[1]; n = gr[3]
                for (f_, s_, l_), g_ in _gains.items():
                    log(f'{cid}: music {os.path.basename(f_)} [{s_:.1f}-{s_ + l_:.1f}s of the track] at volume {g_} (~{mixcfg.get("musicUnderVoiceDb", 20)} dB under the voice, dark)')
                filters.append('[mus][vkey]sidechaincompress=threshold=0.06:ratio=2.5:attack=40:release=500:makeup=1[duck]')
                mixes.append('[duck]')
        elif mus:
            inputs += ['-stream_loop', '-1', '-i', mus[0]]
            dip = ''
            if dips:  # AUDIO CUT: the music drops out for a moment before a twist
                cond = '+'.join(f'between(t,{max(0, a0):.3f},{b0:.3f})' for a0, b0 in dips)
                dip = f",volume='if({cond},0.06,1)':eval=frame"
            beds = musicplan._merge_beds([(s_['start'], s_['end']) for s_ in tl['shots'] if s_.get('ambience') or s_.get('hush')] + musicplan.env_beds(tl, ASSETS))
            if beds:
                terms = '*'.join(f"(1-clip(min((t-{a0 - ramp:.3f})/{ramp:.3f},({b0 + ramp:.3f}-t)/{ramp:.3f}),0,1))" for a0, b0 in beds)
                dip += f",volume='{terms}':eval=frame"
            mvol = mus[1] if mus[1] is not None else music_gain(mus[0], vf, mixcfg)
            filters.append(f'[{n}:a]aresample=48000,aformat=channel_layouts=stereo,atrim=0:{dur:.3f},highshelf=f=2000:g=-10,volume={mvol},asetnsamples=n=480{dip},afade=t=in:d=1.2,afade=t=out:st={max(0, dur - 1.5):.3f}:d=1.5[m{n}]')
            filters.append(f'[m{n}][vkey]sidechaincompress=threshold=0.06:ratio=2.5:attack=40:release=500:makeup=1[duck]')
            log(f'{cid}: music {os.path.basename(mus[0])} (forced single track) at volume {mvol} (~{mixcfg.get("musicUnderVoiceDb", 20)} dB under the voice, dark)')
            mixes.append('[duck]'); n += 1
        if '[duck]' not in mixes:
            log(f'{cid}: no music in this chapter' + (' (all under environment beds)' if mode == 'mood' else f' (music {mode})'))
            filters.append('[vkey]anullsink')
        # beds (owner 2026-12-07, preview2: "why does the auditorium not have a buzzing murmur"): one continuous bed per
        # run of shots in the same place, not one per shot (each shot restarted the loop from 0 and faded it out 0.4 s
        # before every cut); it starts at the run's chapter time into the file, so a new run does not repeat the same bit
        runs = []; bed_used = {}; quiet_beds = []
        for s in tl['shots']:
            if s.get('ambience'):
                key = (s['ambience'], s.get('ambienceDb'))
                if runs and runs[-1]['key'] == key and abs(runs[-1]['end'] - s['start']) < 0.05:
                    runs[-1]['end'] = s['end']
                else:
                    runs.append({'key': key, 'start': s['start'], 'end': s['end']})
        for x_, y_ in zip(runs, runs[1:]):   # the music stays off in a gap this short, so the place's sound runs on through it (2026-12-20: 0.8 s of dead silence)
            if 0.05 <= y_['start'] - x_['end'] < musicplan.BED_GAP:
                x_['end'] = y_['start']
        for r_ in runs:
            bn, bdb = r_['key']; bp = lib.get(bn.lower())
            if not bp:
                log(f'{cid}: missing ambience "{bn}" (run sfx step)'); continue
            if mixcfg.get('ambienceUnderVoiceDb') is not None:
                # owner 2026-12-11 ("place sound 15"): a place sound sits a set number of dB under the voice, measured as heard
                # (after the room softening), like the music; it replaces the per-shot absolute levels
                vm_ = _mean_db(vf, 'silenceremove=stop_periods=-1:stop_duration=0.3:stop_threshold=-45dB') or -20.0
                g_ = round(min(6.0, 10 ** ((vm_ - float(mixcfg['ambienceUnderVoiceDb']) - (_mean_db(bp, BED_LP) or -40.0)) / 20)), 4)
            else:
                g_ = bed_gain(bp, dict(mixcfg, ambienceDb=bdb) if bdb is not None else mixcfg)
            g_ = round(g_ * 10 ** (float((mixcfg.get('bedTrimDb') or {}).get(bn, 0)) / 20), 4)   # owner 2026-12-14: per-bed trim ("decrease the gym murmur")
            bed_used[bn] = max(g_, bed_used.get(bn, 0))
            # owner 2026-12-13 ("no murmur in the gym, the classroom, the park"): beds sat 24-33 dB under the voice and no
            # check said so. A bed heard more than 20 dB under the voice blocks the draft.
            vh_ = _mean_db(vf, 'silenceremove=stop_periods=-1:stop_duration=0.3:stop_threshold=-45dB') or -20.0
            hb_ = (_mean_db(bp, BED_LP) or -40.0) + 20 * math.log10(max(g_, 1e-6)) - float((mixcfg.get('bedTrimDb') or {}).get(bn, 0))   # an owner trim is chosen by ear, not a fault
            lim_ = max(20.0, float(mixcfg.get('ambienceUnderVoiceDb') or 0) + 1)   # 1 dB past the owner's own level (19 -> 20; owner 2026-12-17 "enviorntal voice 22 db everywher" -> 23)
            if vh_ - hb_ > lim_:
                quiet_beds.append(f'bed "{bn}" {r_["start"]:.1f}-{r_["end"]:.1f}s is heard {vh_ - hb_:.0f} dB under the voice (limit {lim_:.0f}): '
                                  f'raise the file (it peaks too low for its volume cap) or pick a louder bed')
            # it fades out just after the cut, while the next sound fades in: no dip between the two (2026-12-20)
            ln = min(dur, r_['end'] + 0.35) - r_['start']; fi = 0.0 if r_['start'] < 0.05 else 0.35
            fo_ = 0.35 if r_['end'] + 0.35 <= dur or ch is chapters_of(ep, None)[-1] else 0.03   # the next chapter's sound goes straight on
            flen = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', bp], capture_output=True, text=True).stdout.strip() or 60)
            off = r_['start'] % max(1.0, flen - 1.0)
            inputs += ['-stream_loop', '-1', '-i', bp]; ms = int(r_['start'] * 1000)
            filters.append(f'[{n}:a]aresample=48000,aformat=channel_layouts=stereo,{BED_LP},atrim=start={off:.3f}:duration={ln:.3f},asetpts=PTS-STARTPTS'
                           + (f',afade=t=in:d={fi}' if fi else '') + f',afade=t=out:st={max(0, ln - fo_):.3f}:d={fo_},volume={g_},adelay={ms}|{ms}[s{n}]')
            mixes.append(f'[s{n}]'); n += 1
            log(f'{cid}: bed {bn} {r_["start"]:.1f}-{r_["end"]:.1f}s at volume {g_}')
        placed_ = []   # (name, moment) of cues already in the mix
        for s in tl['shots']:
            cues = list(s.get('sfx', []))
            for c in cues:
                p = lib.get(c['name'].lower())
                if not p:
                    log(f'{cid}: missing sfx "{c["name"]}" (run sfx step)'); continue
                # owner 2026-12-13 ("some voice while pulling the lorry"): a pose held over a cut gave every shot its own
                # copy of the same strain (37.4 s twice): the same sound at the same moment plays once
                # a voice clip (voc_*) never starts again while the same clip still plays: overlapping copies of Mike's
                # strain read as someone talking (owner 2026-12-13, the lorry pull: 6 strains in 6 s)
                m_ = s['start'] + float(c.get('t', 0)) + float(c.get('offset', 0))
                win_ = 0.25
                if c['name'].lower().startswith('voc_'):
                    win_ = max(win_, min(float(c.get('len') or 9), _clip_len(p), 4.0))
                if any(nm == c['name'] and abs(tm - m_) < win_ for nm, tm in placed_):
                    continue
                placed_.append((c['name'], m_))
                at, skip = cue_place(c, s, tl)   # peak shift, own-shot start, late-peak skip (one place, see cue_place)
                if at >= dur:
                    continue
                # the length is asked BEFORE the file joins the inputs: a cue too short to play used to leave its file
                # behind, and every later cue of the chapter played the sound before its own (owner 2026-12-16: the laugh
                # came while he sat with Mom)
                ln = cue_len(c, s, tl, at)
                if ln is not None and ln < 0.08:
                    continue
                if c.get('loop'):
                    inputs += ['-stream_loop', '-1', '-i', p]
                else:
                    inputs += ['-i', p]
                fo = min(0.4, ln / 2) if ln else 0.4
                trim = f',atrim=0:{ln:.3f},afade=t=out:st={max(0, ln - fo):.3f}:d={fo:.3f}' if ln else ''
                if skip:   # the file's quiet start, skipped so a late peak lands before the cut (cue_place)
                    trim = f',atrim=start={skip:.3f},asetpts=PTS-STARTPTS,afade=t=in:d=0.02' + trim
                ms = int(at * 1000)
                # a heartbeat is nearly all under 100 Hz: phones and laptops play nothing of it (owner 2026-12-20 "there is no
                # heartbeat"). The same recording gets its own overtones, which small speakers do play.
                over = (f',asplit[ha{n}][hb{n}];[hb{n}]volume=10,asoftclip=type=tanh,highpass=f=110,lowpass=f=900,volume=0.5[hc{n}];'
                        f'[ha{n}][hc{n}]amix=inputs=2:normalize=0') if 'heartbeat' in c['name'].lower() else ''
                filters.append(f'[{n}:a]aresample=48000,aformat=channel_layouts=stereo{trim}{over},volume={c.get("vol", mixcfg.get("sfx", 0.7))},adelay={ms}|{ms}[s{n}]')
                mixes.append(f'[s{n}]'); n += 1
        if inputs.count('-i') != n:
            die(f'{cid}: the mix has {inputs.count("-i")} sound files for {n} places: sounds would play at the wrong cue')
        filters.append(f'{"".join(mixes)}amix=inputs={len(mixes)}:normalize=0:dropout_transition=0,atrim=0:{dur:.3f},alimiter=limit=0.95[out]')
        out = os.path.join(a.ep, 'build', cid + '.audio.wav')
        fc_path = os.path.join(a.ep, 'build', cid + '.filter.txt')
        with open(fc_path, 'w') as f:
            f.write(';\n'.join(filters))
        save_json(os.path.join(a.ep, 'build', cid + '.mix.inputs.json'), inputs)   # with filter.txt: re-run / stem the mix
        run(['ffmpeg', '-y', '-loglevel', 'error'] + inputs + ['-filter_complex_script', fc_path, '-map', '[out]', '-ar', '48000', '-c:a', 'pcm_s16le', out])
        log(cid, f'mixed ({len(mixes) - 1} music/sfx layers)')
        open(out + '.bad', 'w', encoding='utf-8').write('checks did not finish')   # removed when every check below passes
        must_ = []
        for m_ in masked_hits(out, tl, lib, must=must_):
            log(cid, 'LISTEN ' + m_)
        bur_ = []
        for m_ in must_:
            wv = G.waived_text(ep, 'sound', m_)
            if wv:
                log(cid, f'waived {m_}  [{wv["why"]}]')
            elif G.pipeline(ep) >= 2:
                bur_.append(m_)
            else:
                log(cid, 'info (pipeline 2 check) ' + m_)
        # owner 2026-12-13: a generated stand-in sound reached the draft unheard. Every sound used needs a SOURCES.txt line
        # (the owner's approval or its licence), else the draft is blocked.
        src_ = {'room_door_'}   # the credits step's SFX_CREDITS prefixes
        if os.path.exists(os.path.join(ASSETS, 'sfx', 'SOURCES.txt')):
            src_ |= {l_.split('\t', 1)[0].strip().lower() for l_ in open(os.path.join(ASSETS, 'sfx', 'SOURCES.txt'), encoding='utf-8') if '\t' in l_}
        used_ = {c['name'].lower() for s in tl['shots'] for c in (s.get('sfx') or []) if c.get('name')} | {s['ambience'].lower() for s in tl['shots'] if s.get('ambience')}
        nosrc_ = sorted(n_ for n_ in used_ if n_ in lib and not any(n_.startswith(k_) for k_ in src_))
        # owner 2026-12-16 ("who approved it"): 62 of 86 sounds of a draft had a source line but had never been played to the
        # owner. A sound counts as approved when its SOURCES.txt line names the owner, or it is in config/sounds_approved.json.
        ap_ = load_json(os.path.join(ROOT, 'config', 'sounds_approved.json')) if os.path.exists(os.path.join(ROOT, 'config', 'sounds_approved.json')) else {}
        if os.path.basename(os.path.abspath(a.ep)) not in (ap_.get('olderEpisodes') or []):
            ok_ = {k_.lower() for k_ in (ap_.get('approved') or {})} | {re.split(r'[\t|]', l_, maxsplit=1)[0].strip().lower().replace('.mp3', '') for l_ in open(os.path.join(ASSETS, 'sfx', 'SOURCES.txt'), encoding='utf-8') if 'owner' in l_.lower()}
            new_ = sorted(n_ for n_ in used_ if n_ in lib and n_ not in ok_)
            no_ = sorted(n_ for n_ in used_ if n_ in {k_.lower() for k_ in (ap_.get('refused') or {})})
            if no_:
                bur_.append('the owner said no to: ' + ', '.join(no_))
            if new_:
                bur_.append(f'{len(new_)} sound(s) the owner never heard: ' + ', '.join(new_) + ' (play them, then write the yes in config/sounds_approved.json)')
        for q_ in quiet_beds:
            bur_.append(q_)
        for n_ in nosrc_:
            bur_.append(f'sound "{n_}" has no line in assets/sfx/SOURCES.txt: play it to the owner, then record source or approval')
        if bur_:
            die(f'{cid}: ' + str(len(bur_)) + ' sound problem(s) (the mix is written, listen to it):' + ''.join('\n  ' + x for x in bur_))
        # static checks (owner 2026-12-07): the two places static comes from. Music top end (cymbals) is not static,
        # so the whole mix is not judged: the voice track's pauses, and each ambience bed at the level it plays.
        bad = gap_noise(vf, tl.get('words') or [], tl.get('t0') or 0)
        if bad:
            die(f'{cid}: the voice track hisses in its pauses (TTS noise): ' + bad)
        for bn in sorted({s['ambience'] for s in tl['shots'] if s.get('ambience')}):
            bp = lib.get(bn.lower())
            if bp:
                hf = bed_hf(bp) + 20 * math.log10(max(1e-6, bed_used.get(bn) or bed_gain(bp, mixcfg)))   # at the level it plays
                if hf > -60:
                    die(f'{cid}: ambience "{bn}" hisses at {hf:.1f} dB above 5 kHz in the mix (limit -60): pick a cleaner bed')
        os.remove(out + '.bad')

# ---------------------------------------------------------------- background loudness (owner 2026-12-07: "static noise")
_BED = {}
def story_spots(B, m, cast):
    """where the people of the story stand, sit and walk to in a block"""
    import stagemap as SM
    out = []
    for who, c in (B.get('cast') or {}).items():
        if isinstance(c, dict) and not c.get('offstage') and not c.get('extra'):
            q = SM.mark_uw(m, c.get('mark')); low = bool(c.get('seat') or c.get('seatOn') or re.match(r'sit|lie|kneel|crouch', str(c.get('pose') or '')))
            out.append((q, low) if q else None)
    for bb in B.get('beats') or []:
        if bb.get('to') is not None and not isinstance(bb['to'], dict):
            q = SM.mark_uw(m, bb['to']); out.append((q, False) if q else None)
    return [q for q in out if q]


def seat_hides(m, seat, q, low=False):
    """a seated classmate at `seat` is on, or on screen in front of, the story person at q"""
    import stagemap as SM
    pr = m['proj']; dx, dz = (seat[0] - q[0]) * (pr['xR'] - pr['xL']), (seat[1] - q[1]) * (pr['zF'] - pr['zB'])
    if dx * dx + dz * dz < 0.6 ** 2:
        return True
    if seat[1] <= q[1] + 0.01 or not SM.screen_overlap(m, seat, q, 0.25):
        return False
    a, b = SM.stand(m, *seat), SM.stand(m, *q)   # a seated head is about 0.78 of the standing height: lower than their chest hides nothing that matters
    return a['y'] - 0.78 * SM.BODY_PX * a['scale'] < b['y'] - (0.2 if low else 0.45) * SM.BODY_PX * b['scale']


def crowd_extras(B, B2, m, cast, rng, t0, t1, notes, k):
    """"crowd": true | {"pairs": 3, "solo": ["locker", "phone"], "arrive": 2, "leave": 1} on a block: background people
    doing what people do in that place (owner 2026-12-07: "add more people ... like a real school corridor"; "subtle
    animation that makes sense, like Miko, not nonsense"). Every one of them has a reason to be there:
      pairs  - two friends standing together against a wall, chatting (background_life gives them turns at talking hands)
      solo   - 'locker' (at a locker/wall, opening it now and then, with the latch sound), 'phone' (looking at a phone),
               'wait' (leaning, glancing up and down the room)
      arrive - someone comes in through a door and joins the room; leave - someone heads out through a door
    They stand along the walls, keep the middle lane free, and never where they would cover a story character
    (the block's people at their marks and their walk targets). Mouths stay shut (only quoted lines move a mouth)."""
    import stagemap as SM
    cw = B['crowd'] if isinstance(B['crowd'], dict) else {}
    npair, solos = int(cw.get('pairs', 3)), list(cw.get('solo', ['locker', 'phone']))
    narr, nleave = int(cw.get('arrive', 2)), int(cw.get('leave', 1))
    B2['cast'] = dict(B2.get('cast') or {}); B2['beats'] = list(B2.get('beats') or [])
    # where the story people will be: their marks, every walk target, the doors they use, and points along each walk
    # story people: the hero, anyone with a voice, anyone the block moves or poses (people who only change faces are
    # background themselves and need no protecting)
    story = {w for w, c in (B.get('cast') or {}).items() if w == 'you' or (cast.get(w) or {}).get('voice')}
    story |= {bb.get('who') for bb in B.get('beats') or [] if any(bb.get(x) for x in ('to', 'pose', 'enter', 'exit', 'contact'))}
    route, doors_in = {}, []
    for who, c in (B.get('cast') or {}).items():
        q = SM.mark_uw(m, c.get('mark')) if isinstance(c, dict) and not c.get('offstage') else None
        if q and who in story: route.setdefault(who, []).append(q)
    for bb in B.get('beats') or []:
        if bb.get('who') not in story:
            continue
        if bb.get('enter') and isinstance(bb['enter'], str):
            d = next((d for d in m.get('doors', []) if d['id'] == bb['enter']), None)
            if d and d.get('inside'): route.setdefault(bb.get('who'), []).append(tuple(d['inside'])); doors_in.append(tuple(d['inside']))
        q = SM.mark_uw(m, bb.get('to')) if bb.get('to') is not None and not isinstance(bb.get('to'), dict) else None
        if q: route.setdefault(bb.get('who'), []).append(q)
    main, passing = [], []       # where they stand (marks, walk ends) / points they only walk through
    for pts in route.values():
        main += [q for q in pts if q not in doors_in]; passing += [q for q in pts if q in doors_in]
        for a_, b_ in zip(pts, pts[1:]):
            passing += [(a_[0] + (b_[0] - a_[0]) * f, a_[1] + (b_[1] - a_[1]) * f) for f in (0.25, 0.5, 0.75)]
    busy = [p for who, pts in route.items() for p in pts if any(bb.get('who') == who and re.match(r'fall|lie|trip|knock|roll|kick|punch|throw|sword|power|drop', str(bb.get('pose') or '')) for bb in B.get('beats') or [])]
    taken = []
    all_doors = [tuple(d['inside']) for d in m.get('doors', []) if d.get('inside')]
    def ok(q, partner=None):
        if not SM.standable(m, q): return False
        # never in front of a story person (it would hide them); behind one, only a small overlap (people in a real
        # corridor stand behind each other, but a story person's silhouette stays clean)
        if any(abs(q[0] - d[0]) < 0.14 and abs(q[1] - d[1]) < 0.14 for d in doors_in + all_doors): return False   # doorways stay clear
        if any(SM.screen_overlap(m, q, p, 0.0 if q[1] > p[1] - 0.02 else 0.5) for p in main): return False
        # where somebody falls, fights or lies, the floor in front stays free for two bodies' width (crush c03 stairs: a pair stood over Nia's fall)
        if SM.THREE_D and any(q[1] > p[1] - 0.02 and abs(SM.stand(m, *q)['x'] - SM.stand(m, *p)['x']) < 1.1 * SM.BODY_PX * SM.stand(m, *p)['scale'] for p in busy): return False
        # a walk may pass behind a background person, never so they hide most of the walker
        if any(q[1] > p[1] - 0.02 and SM.screen_overlap(m, q, p, 0.5) for p in passing): return False
        # background people may partly overlap each other (a real crowd); partners stand close
        return all(not SM.screen_overlap(m, q, p, 0.6 if p is partner else 0.35) for p in taken)
    # wall-side spots first (people stand along walls and lockers; the middle lane is for walking)
    # not in the front band: someone right by the camera is huge, hides the story and gets cut in half by any closer
    # shot (owner rule: nobody half-cropped; c04 2026-12-08 a front-row extra was cut at the frame edge)
    # "front": a room whose floor is only near the camera (a stairs landing, crush draft 1 2026-12-14: the landing got
    # 0 people, so a flat sprite crowd was drawn instead) lets the crowd stand closer: crowd {"front": 0.95}
    FRONT = float(cw.get('front', 0.7))
    cands = [(u / 100, w / 100) for u in range(6, 95, 3) for w in range(3, int(FRONT * 100) + 1, 4)]
    rng.shuffle(cands)
    cands.sort(key=lambda q: -abs(q[0] - 0.5))
    if cw.get('near') and main:   # an open place (a sports field, crush draft 1): no walls to stand along, so the class
        cu, cw_ = sum(q[0] for q in main) / len(main), sum(q[1] for q in main) / len(main)   # stands around the story people
        cands.sort(key=lambda q: abs(q[0] - cu) + 1.5 * abs(q[1] - cw_))
    def spot(excl=()):
        # "even": true: the half with fewer people is filled first (secret c05 2026-12-16: 1 left, 5 right in the opening picture)
        order = cands
        if cw.get('even'):
            sx = lambda q: SM.stand(m, *q)['x'] >= 960; right = sum(sx(q) for q in taken); want = right < len(taken) - right
            order = sorted(cands, key=lambda q: sx(q) != want)
        for q in order:
            if q not in excl and ok(q):
                taken.append(q); return q
        return None
    made = []; n = 0
    def new_extra(q, facing):
        nonlocal n
        n += 1; sid = f'bg{k + 1}_{n}'
        cast.setdefault(sid, student_look(rng, cast))
        B2['cast'][sid] = {'mark': [round(q[0], 3), round(q[1], 3)], 'extra': True, 'bg': True, 'facing': facing}
        made.append(sid); return sid
    made_pairs = 0
    nopair = set()   # a spot too tight for a pair is still free for one person (crush 2026-12-14: the narrow stairs landing
                     # lost every spot to failed pairs and got 0 people)
    while made_pairs < npair:
        q = spot(nopair)
        if not q: break
        nopair.add(q)                        # tried for a pair: never offered for a pair again
        side = -1 if q[0] < 0.5 else 1      # the partner stands beside them (toward the middle, else along the wall)
        q2 = next((c for c in ((q[0] - side * 0.09, q[1]), (q[0] - side * 0.07, q[1] + 0.04), (q[0], q[1] + 0.08), (q[0], q[1] - 0.08))
                   if ok(c, q)), None)
        if not q2:
            taken.remove(q); continue
        taken.append(q2); made_pairs += 1
        new_extra(q, 'right' if q2[0] > q[0] else 'left'); new_extra(q2, 'right' if q[0] > q2[0] else 'left')
    # spots right at a locker bank (the furniture's open face), for someone using their locker
    lk = []
    for f in m.get('furniture') or []:
        if 'locker' in str(f.get('id', '')).lower() and f.get('u') and f.get('w'):
            u_ = f['u'][1] + 0.05 if f['u'][0] < 0.5 else f['u'][0] - 0.05
            lk += [(round(u_, 3), round(f['w'][0] + (f['w'][1] - f['w'][0]) * x, 3)) for x in (0.2, 0.4, 0.6, 0.8)]
    lk = [q for q in lk if q[1] <= FRONT]
    rng.shuffle(lk)
    for job in solos:
        if job == 'locker':
            q = next((c for c in lk if ok(c)), None)
            if q: taken.append(q)
            else: job = 'wait'       # no free locker: they just wait, leaning on the wall
        if job != 'locker':
            q = spot()
        if not q: break
        wall = 'left' if q[0] < 0.5 else 'right'
        sid = new_extra(q, wall if job == 'locker' else ('right' if wall == 'left' else 'left'))
        B2['cast'][sid]['life'] = job
        if job == 'phone':
            B2['cast'][sid]['pose'] = 'phone'
    doors = [d['id'] for d in m.get('doors', []) if d.get('inside') and not any(
        SM.screen_overlap(m, tuple(d['inside']), p, 0.0 if d['inside'][1] > p[1] - 0.02 else 0.5) for p in main)]
    span = max(1.0, t1 - t0)
    for j in range(narr if doors else 0):
        q = spot()
        if not q: break
        sid = new_extra(q, 'left' if q[0] < 0.5 else 'right'); B2['cast'][sid]['offstage'] = True
        B2['beats'].append({'at': round(t0 + span * (0.15 + 0.4 * j) + rng.uniform(0, 0.8), 2), 'who': sid, 'enter': rng.choice(doors), 'to': [round(q[0], 3), round(q[1], 3)]})
    leavers = [s for s in made if not B2['cast'][s].get('offstage') and not B2['cast'][s].get('life')][-nleave:] if doors and nleave else []
    for j, sid in enumerate(leavers):
        B2['beats'].append({'at': round(t0 + span * (0.55 + 0.2 * j) + rng.uniform(0, 0.8), 2), 'who': sid, 'exit': rng.choice(doors)})
    # "react": [{"at": "the corridor laughs", "face": "laugh", "turn": "you", "for": 2.0}]: the room reacts together
    # (staggered 0-0.5 s, each turning to look first), then goes back to what they were doing
    for r in cw.get('react') or []:
        for sid in made:
            if B2['cast'][sid].get('offstage'):
                continue
            dl = round(float(r.get('delay', 0)) + rng.uniform(0, 0.5), 2)
            if r.get('turn'):
                B2['beats'].append({'at': r['at'], 'who': sid, 'turn': r['turn'], 'delay': dl})
            if r.get('run'):   # "run": 0.12 -> they flee to their own side by that share of the room (secret c05 2026-12-16: the crowd stood calmly while people screamed)
                u_, w_ = B2['cast'][sid]['mark']; u2 = u_ + (1 if u_ >= 0.5 else -1) * float(r['run'])
                B2['beats'].append({'at': r['at'], 'who': sid, 'to': [round(min(1.1, max(-0.1, u2)), 3), w_], 'run': True, 'delay': dl})
            if r.get('face'):
                B2['beats'].append({'at': r['at'], 'who': sid, 'face': r['face'], 'delay': round(dl + 0.15, 2)})
                if r.get('for'):
                    B2['beats'].append({'at': r['at'], 'who': sid, 'face': 'neutral', 'delay': round(dl + 0.15 + float(r['for']) + rng.uniform(0, 0.6), 2)})
    notes.append(f'block {k + 1}: crowd: {len(made)} background people ({npair} pairs asked, solos {solos}, {narr} arriving, {len(leavers)} leaving)')


def student_look(rng, cast):
    """A background student for a seated class (seen from behind: hair, hairstyle, top and skin carry the variety)."""
    base = next((dict(v) for v in cast.values() if isinstance(v, dict) and v.get('rig') == 'v2' and v.get('build', 'hero') == 'hero'), {'rig': 'v2'})
    for k_ in ('cap2', 'glasses2', 'mustache2', 'beard2', 'badge', 'tie', 'voice', 'hood2', 'beanie2'):
        base.pop(k_, None)
    base.update({
        'skin': rng.choice(['#f2c49b', '#e0a97e', '#c98d63', '#a86f4a', '#7a4b32', '#f6d3b3']),
        'hair': rng.choice(['#2b211c', '#4a3020', '#1a1412', '#8a5a2b', '#c9a15a', '#6b2f1f', '#3a2418']),
        'hairStyle2': rng.choice(['short', 'messy', 'spiky', 'sidepart', 'bun', 'ponytail', 'long', 'curly', 'buzz', 'bob']),
        'top': rng.choice(['#e05a3a', '#3f6fb5', '#3a8f5c', '#e2a72e', '#7d4fa8', '#d6506b', '#33475b', '#5a7a9e', '#b0413e', '#f1e6d2']),
        'pants': rng.choice(['#2f3b55', '#3a4660', '#4a4038', '#2b2b30', '#5b6b7d', '#6b5a48']),   # shins show under the seat
        'shoes': rng.choice(['#2c2a33', '#f1ede4', '#7a3b2e', '#3b4a6b', '#d9d4c8']),
    })
    base['dims'] = dict(base.get('dims') or {}); base['dims']['R'] = round((base['dims'].get('R') or 66) * rng.uniform(0.94, 1.04), 1)
    return base

def bed_gain(path, mixcfg):
    """Volume for an ambience bed so it sits at mixcfg['ambienceDb'] (default -52 dB mean) whatever the file's own
    loudness: one hot loop (an outdoor recording at -22 dB) at the old fixed 0.18 hissed only ~17 dB under the voice."""
    if path not in _BED:
        r = subprocess.run(['ffmpeg', '-hide_banner', '-i', path, '-af', 'volumedetect', '-f', 'null', '-'], capture_output=True, text=True)
        m = re.search(r'mean_volume:\s*(-?[\d.]+) dB', r.stderr)
        _BED[path] = float(m.group(1)) if m else -40.0
    want = float(mixcfg.get('ambienceDb', -52))
    return round(min(6.0, 10 ** ((want - _BED[path]) / 20)), 4)   # cap 6 (was 1.5: a quiet murmur file never reached its level)

def _mean_db(path, af=None):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', path] + (['-af', af + ',volumedetect'] if af else ['-af', 'volumedetect']) + ['-f', 'null', '-'], capture_output=True, text=True)
    m = re.search(r'mean_volume:\s*(-?[\d.]+) dB', r.stderr)
    return float(m.group(1)) if m else None

def music_gain(path, voice, mixcfg, start=None, length=None):
    """Volume that puts the (dark-shelved) music track musicUnderVoiceDb (default 20) under the voice's level.
    start/length: level only that part of the track (the mood plan's piece), by its own loudness."""
    vm = _mean_db(voice, 'silenceremove=stop_periods=-1:stop_duration=0.3:stop_threshold=-45dB') or -20.0
    trim = f'atrim=start={start:.3f}:duration={max(1.0, length):.3f},' if start is not None and length else ''
    mm = _mean_db(path, trim + 'highshelf=f=2000:g=-10') or -20.0
    want = vm - float(mixcfg.get('musicUnderVoiceDb', 20))
    return round(min(2.0, 10 ** ((want - mm) / 20)), 4)

# A room bed is heard through the room: its top end is softened (preview3: a recorded walla's "s" sounds read as hiss
# above 5 kHz, -51 dB in the mix; real murmur across a hall is muffled anyway, and it keeps the bed under the voice).
BED_LP = 'lowpass=f=3500,lowpass=f=3500,lowpass=f=3500'
_HF = {}
def bed_hf(path):
    """Mean level above 5 kHz of a bed at full volume (dB), after the bed's own softening (BED_LP)."""
    if path not in _HF:
        r = subprocess.run(['ffmpeg', '-hide_banner', '-i', path, '-af', BED_LP + ',highpass=f=5000,highpass=f=5000,volumedetect', '-f', 'null', '-'], capture_output=True, text=True)
        m = re.search(r'mean_volume:\s*(-?[\d.]+) dB', r.stderr)
        _HF[path] = float(m.group(1)) if m else -90.0
    return _HF[path]

def gap_noise(wav, words, t0=0, limit_db=-56.0):
    """Hiss check: in every pause between words (> 0.35 s) the typical (median of 50 ms windows) level above 5 kHz,
    where static lives. Footsteps are short clicks and music has little top end, so neither trips it; a hissy bed
    (the outdoor loop indoors: -51 dB) does. Used on the voice track (TTS hiss); beds are checked by bed_hf. Returns a message when the worst pause is above limit_db, else ''."""
    import array
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', wav, '-af', 'highpass=f=5000,highpass=f=5000', '-ac', '1', '-ar', '48000', '-f', 's16le', '-'], capture_output=True)
    a = array.array('h', r.stdout); sr = 48000; W = int(0.05 * sr)
    ws = sorted(words, key=lambda x: x['s']); worst = None
    for x, y in zip(ws, ws[1:]):
        # 2026-12-13: word end times run ~0.2 s early on a final 's' ("metres." 92.68, the s till 92.90), so the
        # sibilant read as hiss in short pauses; skip 0.3 s after a word (steady TTS hiss fills the whole pause)
        g0, g1 = x['e'] - t0 + 0.30, y['s'] - t0 - 0.08
        if g1 - g0 <= 0.35:
            continue
        lv = []
        for i in range(int(g0 * sr), int(g1 * sr) - W, W):
            seg = a[i:i + W:3]
            rms = (sum(v * v for v in seg) / max(1, len(seg))) ** 0.5 / 32768
            lv.append(20 * math.log10(max(rms, 1e-9)))
        if lv:
            db = sorted(lv)[len(lv) // 2]
            if worst is None or db > worst[0]:
                worst = (db, g0, g1)
    if worst and worst[0] > limit_db:
        return f'hiss {worst[0]:.1f} dB above 5 kHz at {worst[1]:.1f}-{worst[2]:.1f}s (limit {limit_db:.0f} dB), in the voice file itself: listen there; clean or re-make that line.'
    return ''

# ---------------------------------------------------------------- assemble
def srt_time(t):
    h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60
    return f'{h:02d}:{m:02d}:{int(s):02d},{int(round((s - int(s)) * 1000)):03d}'

GLUE = set(('a an the of to in on at by for with from into onto about as and or but nor so than that my your his her its our '
             'their this these those is are was were be been am will would can could should must not no very more most just only '
             'every each some any one two three four five six seven eight nine ten if when where who what which how why up out '
             'over under after before like').split())

def caption_lines(words, max_words=7, max_chars=42, gap_break=0.15):
    """Same line breaking as the on-screen captions (engine/lib/overlays.js groupLines): break at punctuation and
    pauses, never right after a joining word, so phrases stay together. -> [(start, end, text)]"""
    lines, g = [], []
    bare = lambda w: re.sub(r"[^a-z0-9']", '', w['w'].lower())
    for i, w in enumerate(words):
        g.append(w)
        nxt = words[i + 1] if i + 1 < len(words) else None
        chars = len(' '.join(x['w'] for x in g)) + (len(nxt['w']) + 1 if nxt else 0)
        strong = re.search(r"""[.!?]["'’)]?$""", w['w']); soft = re.search(r"""[,;:—–-]["'’)]?$""", w['w'])
        gap = nxt['s'] - w['e'] if nxt else 9
        glue = bare(w) in GLUE and not strong and not soft
        brk = (not nxt) or strong or (soft and len(g) >= 2) or (gap >= gap_break and len(g) >= 2 and not glue)
        if not brk and (len(g) >= max_words or chars > max_chars):
            brk = (not glue) or len(g) >= max_words + 2 or chars > max_chars + 10
        if brk:
            lines.append(g); g = []
    if g:
        lines.append(g)
    for k in range(len(lines) - 1, 0, -1):
        if len(lines[k]) == 1 and not re.search(r'[.!?]$', lines[k - 1][-1]['w']) and len(lines[k - 1]) < max_words:
            lines[k - 1] = lines[k - 1] + lines[k]; del lines[k]
    out = []
    for k, L in enumerate(lines):
        s, e0 = L[0]['s'], L[-1]['e']
        nxt = lines[k + 1][0]['s'] if k + 1 < len(lines) else float('inf')
        e = min(nxt - 0.02, max(e0 + 0.15, s + 0.5 + 0.3 * len(L)))
        out.append((s, e, re.sub(r'\s+([,.!?;:])', r'\1', ' '.join(x['w'] for x in L))))
    return out

def build_srt(chunks):
    out, k = [], 1
    for words, off in chunks:
        for s, e, t in caption_lines(words):
            out.append(f'{k}\n{srt_time(s + off)} --> {srt_time(e + off)}\n{t}\n'); k += 1
    return '\n'.join(out)

def cmd_assemble(a):
    ep = episode(a.ep); b = brand(); slug = ep.get('slug') or os.path.basename(os.path.abspath(a.ep))
    fdir = os.path.join(a.ep, 'final'); os.makedirs(fdir, exist_ok=True)
    parts, chunks, marks, off = [], [], [], 0.0
    grain = b.get('style', {}).get('grain', 4)
    miko = ep.get('look') == 'miko' or (ep.get('style') or {}).get('look') == 'miko'
    if miko:
        grain = min(grain, 1.5)   # Miko look: crisp lines, little film grain (owner 2026-12-12)
    for ch in ep['chapters']:
        cid = ch['id']
        v = os.path.join(a.ep, 'build', cid + '.video.mp4'); au = os.path.join(a.ep, 'build', cid + '.audio.wav')
        if not os.path.exists(v) or not os.path.exists(au):
            die(f'{cid}: render and mix first')
        mp = os.path.join(a.ep, 'build', cid + '.mp4')
        run(['ffmpeg', '-y', '-loglevel', 'error', '-i', v, '-i', au, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-shortest', mp])
        parts.append(mp)
        tl = load_json(os.path.join(a.ep, 'build', cid + '.timeline.json'))
        chunks.append((tl['words'], off)); marks.append((off, ch.get('title', cid)))
        off += ffprobe_duration(mp)
    lst = os.path.join(a.ep, 'build', 'concat.txt')
    with open(lst, 'w') as f:
        f.write('\n'.join(f"file '{os.path.abspath(p)}'" for p in parts))
    joined = os.path.join(a.ep, 'build', 'joined.mp4')
    run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', joined])
    final = os.path.join(fdir, slug + '.mp4')
    vf = f'noise=alls={grain}:allf=t' if grain else 'null'
    if miko:   # Miko look: fast moves blur a little (two-frame mix: invisible on slow moves; owner 2026-12-12)
        vf = "tmix=frames=2:weights='1 2'," + vf
    log('mastering: film grain + loudness -14 LUFS ...')
    # pipeline fix 13: x264 "fast" (about 1.6x faster than "medium" at the same crf, a few % bigger) + an ETA in the log;
    # brand style.x264preset overrides it
    ffmpeg_eta(['ffmpeg', '-y', '-loglevel', 'error', '-i', joined, '-vf', vf, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-c:v', 'libx264', '-preset', b.get('style', {}).get('x264preset', 'fast'), '-crf', '19', '-maxrate', '12M', '-bufsize', '24M', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-movflags', '+faststart', final], off, 'mastering')
    if b.get('subtitlesFile', False):
        with open(os.path.join(fdir, slug + '.srt'), 'w', encoding='utf-8') as f:
            f.write(build_srt(chunks))
    with open(os.path.join(fdir, 'chapters.txt'), 'w', encoding='utf-8') as f:
        for t, title in marks:
            f.write(f'{int(t // 60)}:{int(t % 60):02d} {title}\n')
    log('final video', final, f'({off / 60:.2f} min)')

# ---------------------------------------------------------------- shorts
def cmd_shorts(a):
    ep = episode(a.ep); b = brand(); slug = ep.get('slug') or os.path.basename(os.path.abspath(a.ep))
    sdir = os.path.join(a.ep, 'final', 'shorts'); os.makedirs(sdir, exist_ok=True)
    for k, sh in enumerate(ep.get('shorts', [])):
        cid = sh['chapter']
        tl = load_json(os.path.join(a.ep, 'build', cid + '.timeline.json'))
        words = tl['words']; toks = [norm(w['w']) for w in words]
        def at(x, default):
            if x is None:
                return default
            if isinstance(x, (int, float)):
                return float(x)
            i, _ = find_seq(toks, tokens(x), 0)
            if i < 0:
                die(f'short {k + 1}: cannot find "{x}"')
            return words[i]['s']
        t0 = max(0.0, at(sh.get('from'), 0.0) - 0.15)
        t1 = at(sh.get('to'), tl['duration'])
        if sh.get('to') is not None:  # include the "to" phrase to its last word
            i, _ = find_seq(toks, tokens(sh['to']), 0); n = len(tokens(sh['to']))
            t1 = words[min(len(words) - 1, i + n - 1)]['e'] + 0.35
        if t1 - t0 > 179:
            die(f'short {k + 1} is {t1 - t0:.0f}s; Shorts must be under 3 minutes')
        vt = copy.deepcopy(tl)
        vt.update({'width': 1080, 'height': 1920, 't0': t0, 'duration': round(t1 - t0, 3), 'captions': b.get('shortsCaptions', 'off'), 'captionStyle': b.get('shortsCaptionStyle', {'maxWords': 2, 'mode': 'pop'})})
        if sh.get('hookText'):
            first = next(s for s in vt['shots'] if s['start'] <= t0 < s['end'])
            first.setdefault('overlays', []).append({'type': 'big', 'text': sh['hookText'], 't': t0 - first['start'], 'dur': 2.2, 'y': 380, 'size': 96})
        tp = os.path.join(a.ep, 'build', f'short{k + 1}.timeline.json'); save_json(tp, vt)
        vid = os.path.join(a.ep, 'build', f'short{k + 1}.video.mp4')
        node_render(['--timeline', tp, '--out', vid] + (['--workers', str(a.workers)] if a.workers else []))
        au = os.path.join(a.ep, 'build', cid + '.audio.wav')
        out = os.path.join(sdir, f'{slug}-short{k + 1}.mp4')
        grain = b.get('style', {}).get('grain', 4)
        if (vt.get('style') or {}).get('look') == 'miko':
            grain = min(grain, 1.5)   # Miko look: crisp lines
        run(['ffmpeg', '-y', '-loglevel', 'error', '-i', vid, '-ss', f'{t0:.3f}', '-t', f'{t1 - t0:.3f}', '-i', au, '-map', '0:v', '-map', '1:a',
             '-vf', ("tmix=frames=2:weights='1 2'," if (vt.get('style') or {}).get('look') == 'miko' else '') + (f'noise=alls={grain}:allf=t' if grain else 'null'), '-af', 'afade=t=out:st=%.3f:d=0.4,loudnorm=I=-14:TP=-1.5' % max(0, t1 - t0 - 0.4),
             '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-maxrate', '10M', '-bufsize', '20M', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out])
        log('short', out, f'{t1 - t0:.1f}s')

# ---------------------------------------------------------------- thumbnail
def cmd_thumb(a):
    ep = episode(a.ep); b = brand(); slug = ep.get('slug') or os.path.basename(os.path.abspath(a.ep))
    cast = dict(b.get('cast', {})); cast.update(ep.get('cast', {}))
    thumbs = ep.get('thumbnails') or ([ep['thumbnail']] if ep.get('thumbnail') else [])
    if not thumbs:
        die('episode.json has no "thumbnails"')
    for k, th in enumerate(thumbs):
        shot = copy.deepcopy(th['shot']); shot['start'] = 0; shot['end'] = 2
        for a_ in shot.get('actors', []):
            a_.setdefault('id', a_.get('who'))
        shot.setdefault('camera', {}).setdefault('move', 'static')
        shot['camera'].setdefault('handheld', 0)
        ov = shot.setdefault('overlays', [])
        if th.get('text'):
            ov.append({'type': 'big', 'text': th['text'], 'x': th.get('x', 1380), 'y': th.get('y', 230), 'size': th.get('size', 150), 'rot': th.get('rot', -4), 'color': th.get('color', '#ffd84a'), 't': -5})
        style = dict(b.get('style', {})); style.update({'vignette': 0.45, 'handheld': 0})
        tl = {'fps': 30, 'width': 1280, 'height': 720, 'duration': 2, 'cast': cast, 'style': style, 'shots': [shot], 'captions': 'off'}
        tp = os.path.join(a.ep, 'build', f'thumb{k + 1}.json'); save_json(tp, tl)
        sd = os.path.join(a.ep, 'build', 'thumbs'); node_render(['--timeline', tp, '--stills', str(int(th.get('frame', 45))), '--stills-dir', sd])
        src = os.path.join(sd, f'f{int(th.get("frame", 45)):06d}.png')
        dst = os.path.join(a.ep, 'final', f'{slug}-thumb{k + 1}.png'); shutil.copy(src, dst)
        log('thumbnail', dst)

# ---------------------------------------------------------------- metadata
def cmd_meta(a):
    ep = episode(a.ep); b = brand(); slug = ep.get('slug') or os.path.basename(os.path.abspath(a.ep))
    fdir = os.path.join(a.ep, 'final'); chp = os.path.join(fdir, 'chapters.txt')
    lines = [ep.get('description', '').strip(), '']
    if os.path.exists(chp):
        lines += ['Chapters:', open(chp, encoding='utf-8').read().strip(), '']
    if ep.get('sources'):
        # sources print as readable lines; one still marked TO VERIFY is left out (2026-12-14: raw dicts were printed)
        def _src(x):
            if isinstance(x, dict):
                if re.match(r'\s*TO VERIFY', str(x.get('source', '')), re.I):
                    return None
                return f"- {x.get('fact', '').strip()} ({str(x.get('source', '')).strip()})"
            return f'- {x}'
        lines += ['Sources:'] + [l for l in map(_src, ep['sources']) if l] + ['']
    # music credits (CC BY / CC BY-SA tracks need them; owner 2026-12-07: the credits of the tracks actually used):
    # the mood plan's tracks (build/music.plan.json, as mixed) + any forced single track. Credit lines come from
    # assets/music/CREDITS.json and the SOURCES.md next to the mood folders (musicplan.credit_lines).
    credits = musicplan.credit_lines(ASSETS)
    files = []
    pp = os.path.join(a.ep, 'build', 'music.plan.json')
    mp = load_json(pp) if os.path.exists(pp) else None
    if mp is None:
        try:
            mp = music_plan(a.ep, ep, write=False)
        except SystemExit:
            mp = None
    for sg in (mp or {}).get('segments', []):
        if sg.get('track'):
            files.append(sg['track'])
    for ch in chapters_of(ep, None):
        if musicplan.music_mode(ep, ch)[0] == 'forced':
            m = pick_music(ep, ch, b)
            if m:
                files.append(m[0])
    used = []
    for f_ in files:
        c = credits.get(os.path.basename(f_))
        if not c:
            log(f'warning: no credit line for music {os.path.basename(f_)} (add it to SOURCES.md / CREDITS.json)')
        elif c not in used:
            used.append(c)
    if used:
        lines += ['Music:'] + [x for c in used for x in (c, '')]
    # sound-effect credits (CC BY sounds actually used in the mix; owner-sourced 2026-12-07 room doors)
    SFX_CREDITS = {'room_door_': 'Door sounds: Google "Actions on Google" Sound Library, CC BY 4.0 - https://developers.google.com/assistant/tools/sound-library'}
    names = set()
    for tlp in glob.glob(os.path.join(a.ep, 'build', '*.timeline.json')):
        for s_ in (load_json(tlp).get('shots') or []):
            names.update(c.get('name', '') for c in (s_.get('sfx') or []))
    sx = [c for k, c in SFX_CREDITS.items() if any(n.startswith(k) for n in names)]
    # every other CC BY sound used gets its own line from assets/sfx/SOURCES.txt (2026-12-10: the bunker's car alarm and
    # geiger counter are CC BY 3.0 and this list only knew the doors). A used sound with no SOURCES line is a warning.
    src_, lib_ = {}, sfx_library()
    if os.path.exists(os.path.join(ASSETS, 'sfx', 'SOURCES.txt')):
        for l_ in open(os.path.join(ASSETS, 'sfx', 'SOURCES.txt'), encoding='utf-8'):
            if '\t' in l_:
                k_, v_ = l_.rstrip('\n').split('\t', 1); src_[k_.strip().lower()] = v_.strip()
    for n_ in sorted({x.lower() for x in names if x}):
        if any(n_.startswith(k) for k in SFX_CREDITS):
            continue
        v_ = src_.get(n_)
        if v_ is None:
            if n_ in lib_:
                log(f'warning: sound "{n_}" has no line in assets/sfx/SOURCES.txt (its licence is unknown)')
            continue
        if re.search(r'CC[- ]?BY', v_, re.I):
            l_ = re.sub(r'\s*-\s*credit required.*$', '', re.sub(r'\s*\((imported|credit)[^)]*\)\s*$', '', v_)).strip()
            if l_ not in sx:
                sx.append(l_)
    if sx:
        lines += ['Sound effects:'] + sx + ['']
    # credits the episode names itself (ready-made 3D things under CC BY: episode.json "credits"), 2026-12-20
    if ep.get('credits'):
        lines += ['3D models:'] + list(ep['credits']) + ['']
    foot = b.get('descriptionFooter', '').strip()
    if not ep.get('sources'):   # a story without facts must not claim sources
        foot = foot.replace('Stories are dramatised; facts are sourced above.', 'Stories are made up.')
    lines += [foot]
    with open(os.path.join(fdir, 'description.txt'), 'w', encoding='utf-8') as f:
        f.write('\n'.join(l for l in lines if l is not None).strip() + '\n')
    meta = {'title': ep.get('title'), 'altTitles': ep.get('altTitles', []), 'tags': ep.get('tags', []),
            'madeForKids': False, 'containsSyntheticMedia': ep.get('alteredContent', False)}
    save_json(os.path.join(fdir, 'upload.json'), meta)
    log('wrote description.txt and upload.json')

# ---------------------------------------------------------------- qa
def cmd_qa(a):
    ep = episode(a.ep); slug = ep.get('slug') or os.path.basename(os.path.abspath(a.ep))
    final = os.path.join(a.ep, 'final', slug + '.mp4')
    if not os.path.exists(final):
        die('no final video yet')
    d = ffprobe_duration(final)
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', final, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True)
    m = re.findall(r'I:\s+(-?[\d.]+) LUFS', r.stderr)
    lufs = float(m[-1]) if m else None
    bd = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', final, '-vf', 'blackdetect=d=0.5:pix_th=0.08', '-an', '-f', 'null', '-'], capture_output=True, text=True)
    blacks = re.findall(r'black_start:([\d.]+)', bd.stderr)
    sd = os.path.join(a.ep, 'build', 'qa'); shutil.rmtree(sd, ignore_errors=True); os.makedirs(sd)
    step = 2   # owner rule: a contact sheet every 2 s, looked at in full before showing
    run(['ffmpeg', '-y', '-loglevel', 'error', '-i', final, '-vf', f'fps=1/{step},scale=480:-1', os.path.join(sd, 'q%03d.png')])
    pngs = sorted(glob.glob(os.path.join(sd, 'q*.png')))
    if pngs:
        contact_sheet(pngs, [f'{i * step // 60}:{i * step % 60:02d}' for i in range(len(pngs))], os.path.join(a.ep, 'build', 'qa_sheet.jpg'), cols=6, w=320)
    print(f'  duration {d / 60:.2f} min | loudness {lufs} LUFS (target -14) | black gaps: {blacks or "none"}')
    # the first frame is the preview frame on many players: it must not be black
    f0 = os.path.join(sd, 'first.png')
    run(['ffmpeg', '-y', '-loglevel', 'error', '-i', final, '-frames:v', '1', '-vf', 'scale=320:-1', f0])
    from PIL import Image, ImageStat
    with Image.open(f0) as im:
        lum = ImageStat.Stat(im.convert('L')).mean[0]
    print(f'  first frame brightness {lum:.0f}/255' + ('  WARNING: almost black; open on a picture' if lum < 25 else ''))
    print('  frame sheet:', os.path.join(a.ep, 'build', 'qa_sheet.jpg'))
    notes = motion_scan(final)
    open(os.path.join(a.ep, 'build', 'qa', 'motion.txt'), 'w').write(chr(10).join(notes) + chr(10))
    bad = [n for n in notes if ' FLASH ' in n or ' POP ' in n]
    qw = G.waived_text(ep, 'qa', 'motion')   # owner-accepted motion flags: they stop blocking; the big ones are still listed to look at
    if bad and qw:
        import re as _re
        big = [n for n in bad if ' FLASH ' in n or float((_re.search(r'([\d.]+)% of the frame', n) or [0, 0])[1]) >= 8]
        print(f'  motion: {len(bad)} flash/pop accepted by the owner ({qw["why"][:60]}...); LOOK at these {len(big)} big ones:')
        for n in big: print('   ', n)
        bad = []
    print(f'  motion scan of the final video: {len(bad)} flash/pop' + (':' if bad else ' (clean)'))
    for n in bad[:12]: print('   ', n)
    # pipeline fixes 7 + 10: every point the owner raised is closed with a frame from the new render, and the owner saw
    # the reviewer's "unsure" frames (both block delivery from pipeline 2; older episodes get them listed)
    ip = G.issues.problems(a.ep) + [m for m in [G.glance_seen(a.ep, ep)] if m]
    for m in ip:
        print(('  FAIL  ' if G.pipeline(ep) >= 2 else '  info  ') + m)
    hard = bool(ip) and G.pipeline(ep) >= 2
    G.record(a.ep, 'gate6', 'final', not bad and not hard and lum >= 25 and (lufs is None or abs(lufs + 14) <= 1.5), f'flash/pop {len(bad)}, lufs {lufs}, issues {len(ip)}')
    if hard: die('owner issues still open, unproven, or the glance list unseen: see above (issues <ep>)')
    if bad: die('the final video has flash frames or pops (build/qa/motion.txt); fix before showing')
    if lum < 25: die('the first frame is almost black')

def motion_scan(video):
    """Watch the FINISHED video (after mix, grain and encode) at full frame rate (reference/animated-shorts-kit sheet.py,
    owner 2026-12-07 "flicker around 6 s"): CUT = a one-frame jump of the whole picture; FLASH = two cuts < 1.5 s apart
    (a flash shot); POP = a small part of the frame jumps in one frame inside a shot (someone/something appears);
    FREEZE = no motion for 2 s. Independent of the timeline, so it also catches what the camera plan or render adds."""
    import numpy as np
    w, h = 96, 54
    pr = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', video, '-vf', f'scale={w}:{h}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
    fr = []
    while True:
        b_ = pr.stdout.read(w * h * 3)
        if len(b_) < w * h * 3: break
        fr.append(np.frombuffer(b_, np.uint8).reshape(h, w, 3).astype(np.int16))
    fps = 30.0
    g = [0.0] + [float(np.abs(fr[i] - fr[i - 1]).mean()) for i in range(1, len(fr))]
    loc = [0.0] + [float((np.abs(fr[i] - fr[i - 1]).mean(axis=2) > 50).mean()) for i in range(1, len(fr))]
    out, cuts, still = [], [], 0
    for i in range(2, len(g) - 2):
        nb = float(np.median(g[max(1, i - 4):i] + g[i + 1:i + 5])); nl = float(np.median(loc[max(1, i - 4):i] + loc[i + 1:i + 5])); t = i / fps
        if g[i] > 18 and g[i] > 3 * nb + 4:
            out.append(f'{t:7.2f}s CUT    change {g[i]:.0f} (around {nb:.0f})')
            if cuts and t - cuts[-1] < 1.5: out.append(f'{cuts[-1]:7.2f}s FLASH  a shot of only {t - cuts[-1]:.2f} s ({cuts[-1]:.2f}-{t:.2f})')
            cuts.append(t)
        elif loc[i] > 0.01 and loc[i] > 4 * nl + 0.006 and g[i] < 3 * nb + 4:
            out.append(f'{t:7.2f}s POP    {loc[i] * 100:.1f}% of the frame jumped in one frame')
        still = still + 1 if g[i] < 0.3 else 0
        if still == 60: out.append(f'{t - 2:7.2f}s FREEZE no motion for 2 s')
    return sorted(out)

def cmd_vocab(a):
    V = engine_vocab()
    labels = [('presets', 'set presets'), ('elements', 'set elements (for custom sets / "add")'), ('poses', 'poses'), ('exprs', 'faces'),
              ('props', 'props'), ('fx', 'fx'), ('overlays', 'overlays'), ('frames', 'camera frames'), ('moves', 'camera moves')]
    for k, lab in labels:
        print(f'{lab}: ' + ', '.join(sorted(V[k])))
    print('transitions:', ', '.join(sorted(V['transitions'])), '  |   out: fade, iris')
    print('hair: short messy spiky sidepart slick buzz bald balding curly afro mohawk long wavy bob bun ponytail victorian')
    print('heads: round oval square pear egg big long | noses: button big long hook none | bodies: slim average broad round kid tall')
    print('outfits: tshirt hoodie suit prison uniform labcoat dress coat tank robe jersey apron')
    print('hats: cap tophat bowler cowboy crown helmet hardhat police chef grad beanie headband tricorn wig')
    print('facialHair: mustache handlebar beard chinstrap goatee stubble muttonchops | glasses: rect round sun')
    print('accessory: scarf cape medal badge backpack')
    lib = sorted(sfx_library().keys()); print('sfx in library: ' + ', '.join(lib))
    print('sfx with generation prompts: ' + ', '.join(sorted(sfx_prompts().keys())))

# no 'all' (owner 2026-12-08): one chapter at a time, every gate looked at, never a whole video in one unattended go

# ---------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser(description='Unbound video pipeline')
    sp = ap.add_subparsers(dest='cmd', required=True)
    sp.add_parser('doctor'); sp.add_parser('vocab')
    p = sp.add_parser('new'); p.add_argument('slug'); p.add_argument('--title'); p.add_argument('--force', action='store_true')
    for name in ('validate', 'voice', 'timeline', 'stagecheck', 'storyboard', 'seams', 'board', 'gates', 'canshow', 'sfx', 'render', 'mix', 'assemble', 'shorts', 'thumb', 'meta', 'qa'):
        p = sp.add_parser(name); p.add_argument('ep')
        p.add_argument('--chapter'); p.add_argument('--again', action='store_true', help='render / regenerate even if up to date'); p.add_argument('--workers', type=int)
        p.add_argument('--provider', choices=['cast', 'elevenlabs', 'kokoro', 'own', 'draft']); p.add_argument('--preview', action='store_true')
        if name == 'stagecheck':
            p.add_argument('--shots', help='quick check of these shots only (3,7) while fixing; never closes the chapter')
        if name == 'board':
            p.add_argument('--owner', help='the owner’s words after the review round cap (pipeline 3)')
    p = sp.add_parser('gate1', help='the script gate; --approve "owner words" locks the script after the owner said yes')
    p.add_argument('ep'); p.add_argument('--approve'); p.add_argument('--code-only', action='store_true')
    p = sp.add_parser('fit', help='shorten long pauses in the narration; --target MIN also nudges the pace (0.85-1.25x)')
    p.add_argument('ep'); p.add_argument('--chapter'); p.add_argument('--target', type=float, help='target length in minutes')
    p.add_argument('--pause-scale', type=float, default=1.0, help='1 = default pause caps; 0.8 = tighter, 1.3 = looser')
    # pipeline fixes 9-12 (2026-12-09 root-cause review)
    p = sp.add_parser('issues', help="the owner's points: --add \"<their words>\" --where c02 | --close I3 --proof frame.jpg --fix ... | --keep I3 --owner ...")
    p.add_argument('ep'); p.add_argument('--add'); p.add_argument('--where'); p.add_argument('--scope', choices=['engine', 'shot'])
    p.add_argument('--close'); p.add_argument('--proof'); p.add_argument('--fix'); p.add_argument('--t', type=float); p.add_argument('--render')
    p.add_argument('--why-shot'); p.add_argument('--keep'); p.add_argument('--owner')
    p = sp.add_parser('designs', help='gate 3: --approve "<owner words>" --what "<designs shown>" before staging')
    p.add_argument('ep'); p.add_argument('--approve'); p.add_argument('--what')
    p = sp.add_parser('draft', help='the half-size draft for the owner before the full render; --approve "<their words>"')
    p.add_argument('ep'); p.add_argument('--chapter'); p.add_argument('--approve')
    p = sp.add_parser('breakdown', help='the breakdown sheet: room and light, when/place/day, cast, per shot')
    p.add_argument('ep'); p.add_argument('--chapter')
    p = sp.add_parser('handoff', help='write HANDOFF.md to start the next phase in a new session')
    p.add_argument('ep'); p.add_argument('--phase'); p.add_argument('--next'); p.add_argument('--note')
    a = ap.parse_args()
    if a.cmd == 'fit':
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
        import fitvoice
        fitvoice.fit(a.ep, episode(a.ep), voice_file, ffprobe_duration, a.chapter, a.target, a.pause_scale, log=print)
        print('  now run: timeline (shot times follow the new word timings)')
        return
    if hasattr(a, 'chapter') and a.cmd in ('assemble', 'shorts', 'thumb', 'meta', 'qa', 'sfx', 'validate', 'timeline'):
        a.chapter = None if a.cmd != 'timeline' else a.chapter
    t_start = time.time()
    try:
        _dispatch(a)
    finally:
        ep_dir = getattr(a, 'ep', None)
        if ep_dir and os.path.isdir(str(ep_dir)):
            try:
                with open(os.path.join(ep_dir, 'phase.log'), 'a', encoding='utf-8') as f:
                    f.write(chr(9).join([time.strftime('%Y-%m-%d %H:%M:%S'), a.cmd, getattr(a, 'chapter', '') or '', f'{time.time() - t_start:.1f}s']) + chr(10))
            except OSError:
                pass


def _dispatch(a):
    {'doctor': cmd_doctor, 'vocab': cmd_vocab, 'new': cmd_new, 'validate': cmd_validate, 'voice': cmd_voice, 'timeline': cmd_timeline, 'stagecheck': cmd_stagecheck,
     'storyboard': cmd_storyboard, 'seams': cmd_seams, 'sfx': cmd_sfx, 'render': cmd_render, 'mix': cmd_mix, 'assemble': cmd_assemble,
     'shorts': cmd_shorts, 'thumb': cmd_thumb, 'meta': cmd_meta, 'qa': cmd_qa, 'board': cmd_board, 'gates': cmd_gates, 'canshow': cmd_canshow, 'gate1': cmd_gate1,
     'issues': cmd_issues, 'designs': cmd_designs, 'draft': cmd_draft, 'breakdown': cmd_breakdown, 'handoff': cmd_handoff}[a.cmd](a)

if __name__ == '__main__':
    main()
