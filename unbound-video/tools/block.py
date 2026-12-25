"""NEXT BLOCK: the only way to stage (owner 2026-12-19: the steps were skipped again and again, because nothing stopped it).

    python -I tools/block.py episodes/<ep> cXX

A block = one "# N. ..." part of episodes/<ep>/stage/cXX.py. Write ONE, run this, open build/peek_cXX.jpg, then write the next.
It refuses: rules not read again since the chat was shortened; a spot typed by hand; a camera set by hand on a line that is
not about a place or a thing; a name the kit does not have; two new blocks at once; a new block while the last one has not
passed or its picture was not opened; and a THIRD run of the same block (passed or not) without its cause written in the block:
    # cause: <what is really wrong> | copy: cXX <the earlier picture that works>      or      | builder: <what is fixed there>
One such line per run after the second (owner 2026-12-19: block 5 of c09 took 6 runs of guessing).
From the chapter in config/block_gate.json "strict" on (new episodes always; owner 2026-12-20, "add 1 3 4"): the third run counts only
"| builder: <file>" with a file that really was repaired since the block's first run; a changed builder file needs a new line with its name in
references/builder-mistakes.md; and `gates` does not close a chapter while a new pose, face or prop is on no sheet for the owner. Then it runs timeline, stagecheck and peek for the shots that changed, in that order.
It is no check of the video: the look at the picture stays a person's job. `timeline` refuses blocks that did not come through here
(config/block_gate.json says from which chapter; new episodes always).
"""
import ast, datetime, hashlib, json, os, pathlib, re, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
RULES = ('SKILL.md', 'staging-checklist.md', 'full-3d.md', 'HANDOFF.md')
sys.stdout.reconfigure(encoding='utf-8')


def load(p, d=None):
    p = pathlib.Path(p); return json.loads(p.read_text(encoding='utf-8')) if p.exists() else d


def digest(ch):
    return hashlib.sha1(json.dumps([ch.get('blocks') or [], ch.get('shots') or []], sort_keys=True, ensure_ascii=False).encode()).hexdigest()


def start(ep):
    """where the rule begins in this episode: None = not at all, else {"chapter", "block"}"""
    c = load(ROOT / 'config/block_gate.json', {}); n = pathlib.Path(ep).name
    return None if n in c.get('off', []) else c.get('from', {}).get(n, {'chapter': '', 'block': 1})


def refuse_timeline(ep, ch):
    """for unbound.py timeline: why these blocks may not be used, or None"""
    s = start(ep)
    if s is None or ch['id'] < s['chapter'] or not ch.get('blocks'):
        return None
    st = load(pathlib.Path(ep) / 'build' / f'block_{ch["id"]}.json', {})
    return None if st.get('hash') == digest(ch) else f'{ch["id"]}: these blocks did not come through tools/block.py (python -I tools/block.py {ep} {ch["id"]})'


def chat():
    """(time the chat was last shortened, [(time, tool, what it opened)]) from this chat's own log"""
    base = pathlib.Path.home() / '.claude' / 'projects'; sid = os.environ.get('CLAUDE_CODE_SESSION_ID') or ''
    logs = list(base.glob(f'*/{sid}.jsonl')) if sid else []
    if not logs:
        return None, []
    cut, seen = '', []
    raw, mark = b'', re.compile(rb'"subtype": ?"compact_boundary"')      # from the end, only what came after the last shortening (the whole log took 9 s)
    with open(logs[0], 'rb') as f:
        pos = f.seek(0, 2)
        while pos:
            n = min(1 << 23, pos); pos -= n; f.seek(pos); part = f.read(n); raw = part + raw
            if mark.search(part + raw[n:n + 64]):
                break
    at = max((m.start() for m in mark.finditer(raw)), default=0)
    for line in raw[raw.rfind(b'\n', 0, at) + 1 if at else 0:].decode('utf-8', 'replace').splitlines():
        if '"compact_boundary"' in line or '"tool_use"' in line:
            try:
                d = json.loads(line)
            except ValueError:
                continue
            if not d.get('timestamp'):
                continue
            if d.get('subtype') == 'compact_boundary':
                cut = d['timestamp']; continue
            m = (d.get('message') or {}).get('content')
            for c in m if isinstance(m, list) else []:
                if c.get('type') == 'tool_use' and c.get('name') in ('Read', 'Bash', 'PowerShell'):
                    i = c['input']; seen.append((d['timestamp'], c['name'], i.get('file_path') or i.get('command') or ''))
    return cut, seen


def stamp(t):
    return datetime.datetime.fromisoformat(t.replace('Z', '+00:00')).timestamp()


def unread(cut, seen, ep=None):
    """the rule files not opened since the chat was shortened; HANDOFF.md only when the episode has one (CLAUDE.md: "if it has one")"""
    rules = [r for r in RULES if r != 'HANDOFF.md' or ep is None or (pathlib.Path(ep) / 'HANDOFF.md').exists()]
    opened = [w for t, n, w in seen if t > cut and (n == 'Read' or re.search(r'\b(cat|head|tail|sed|Get-Content)\b', w))]
    return [r for r in rules if not any(re.search(r'(^|[\\/\s"\'])' + re.escape(r), w) for w in opened)]


def groups(src):
    """{number: text} of the "# N. ..." parts"""
    m = list(re.finditer(r'(?m)^# (\d+)\. ', src)); end = src.rfind('\nsave('); end = len(src) if end < 0 else end
    g = {}
    for i, x in enumerate(m):
        n = int(x[1]); g[n] = g.get(n, '') + src[x.start():m[i + 1].start() if i + 1 < len(m) else end].strip() + '\n'
    return g


def names():
    out = subprocess.run([sys.executable, '-I', str(ROOT / 'scripts/unbound.py'), 'vocab'], capture_output=True, text=True, encoding='utf-8').stdout
    get = lambda k: set(re.split(r'[,\s]+', next((l.split(':', 1)[1] for l in out.splitlines() if l.startswith(k + ':')), '').strip()))
    acts = (load(ROOT / 'assets/library/moves3d/actions.json', {}).get('actions') or {})
    return {'pose': get('poses') | set(acts), 'face': get('faces'), 'hold': get('props')}


def by_hand(n, text, kit):
    bad, tree = [], ast.parse(text)
    num = lambda v: isinstance(v, (ast.List, ast.Tuple)) and v.elts and all(isinstance(e, (ast.Constant, ast.UnaryOp)) and not isinstance(getattr(e, 'value', None), str) for e in v.elts)
    for x in ast.walk(tree):
        pairs = []
        if isinstance(x, ast.Call):
            f = getattr(x.func, 'id', ''); pairs = [(k.arg, k.value) for k in x.keywords]
            if f == 'xz':
                bad.append(f'block {n}: a spot typed by hand, xz(...): use spot(...), seat(...) or a mark of the room')
        elif isinstance(x, ast.Dict):
            pairs = [(k.value, v) for k, v in zip(x.keys, x.values) if isinstance(k, ast.Constant)]
        for k, v in pairs:
            if k in ('mark', 'to') and num(v):
                bad.append(f'block {n}: "{k}" is typed numbers: use spot(...) or a mark of the room')
            if k in kit and isinstance(v, ast.Constant) and isinstance(v.value, str) and '/' not in v.value and v.value not in kit[k]:
                bad.append(f'block {n}: the kit has no {k} "{v.value}"')
    return bad


def hand_cameras(tl, touched):
    bad = []
    for k in touched:
        s = tl['shots'][k]; c = s.get('camera') or {}
        if not (c.get('item') or c.get('plan') is False) or c.get('motive') == 'place':
            continue
        if not any(s['start'] - 0.4 <= m['t'] <= s['end'] and m['target'].split(':')[0] not in ('face', 'act') for m in tl.get('musts') or []):
            bad.append(f'shot {k + 1} ("{s.get("at")}"): a camera set by hand, but the line is not about a place or a thing: use cam(...)')
    return bad


def tries(runs, changed, G, stages):
    """two tries, then stop guessing: runs = {block: how often it was run}; the third run needs a cause, the fourth a second one"""
    bad = []
    for n in changed:
        k = runs.get(n, 0)
        if k < 2:
            continue
        ok = [m for m in re.finditer(r'(?m)^\s*# cause: (.{15,}?) \| (?:copy: (c\d+)\b.*|builder: .{10,})$', G[int(n)]) if not m[2] or m[2] in stages]
        if len({m[0].strip() for m in ok}) < k - 1:
            bad.append(f'block {n} was already run {k} times: stop guessing. Find the cause, then write in the block "# cause: <what is really wrong> | copy: cXX <earlier picture that works>" or "| builder: <what is fixed there>" ({k - 1} different line(s) needed)')
    return bad


def strict(ep, cid):
    """the three checks the owner asked for on 2026-12-20 ("add 1 3 4"): on from the chapter named in config/block_gate.json "strict"; new episodes always"""
    c = load(ROOT / 'config/block_gate.json', {}); n = pathlib.Path(ep).name
    return n not in c.get('off', []) and cid >= c.get('strict', {}).get(n, '')


def builder_files():
    out = [*(ROOT / 'kit3d').glob('*.js'), *(ROOT / 'kit3d').glob('*.mjs'), *(ROOT / 'engine/lib').glob('*.js'), *(ROOT / 'scripts').glob('*.py'), *(ROOT / 'scripts/gates').glob('*.py'), ROOT / 'tools/place.py']
    return {p.relative_to(ROOT).as_posix(): hashlib.sha1(p.read_bytes()).hexdigest() for p in out if '.pre_' not in p.name}


def third_try(runs, changed, G, first, files):
    """check 1: from the third run of a block on, only a repair in the builder counts. first = {block: the builder files as they were at its first run}"""
    bad = []
    for n in changed:
        k = runs.get(n, 0)
        if k < 2:
            continue
        was = first.get(n) or {}; moved = {pathlib.PurePath(f).name for f in files if files[f] != was.get(f)}
        ok = {m[0].strip() for m in re.finditer(r'(?m)^\s*# cause: .{15,}? \| builder: (.{10,})$', G[int(n)]) if any(f in m[1] for f in moved)}
        if len(ok) < k - 1:
            bad.append(f'block {n} was already run {k} times: no third try in the scene. Repair the cause in the builder, then write in the block "# cause: <what is really wrong> | builder: <file that was repaired>: <what>" ({k - 1} different line(s) needed; repaired since its first run: {", ".join(sorted(moved)) or "nothing"})')
    return bad


def unlogged(files, lines, was):
    """check 3: builder files changed since the last accepted run whose name is in no NEW line of references/builder-mistakes.md"""
    new = ' '.join(l for l in lines if hashlib.sha1(l.encode()).hexdigest() not in set(was['log']))
    return sorted(f for f in files if files[f] != was['files'].get(f) and pathlib.PurePath(f).name not in new)


def log_lines():
    return [l.strip() for l in (ROOT / 'references/builder-mistakes.md').read_text(encoding='utf-8').splitlines() if l.strip()]


SEEN = ROOT / 'config/builder_seen.json'


def remember(files, lines, was=None):
    SEEN.write_text(json.dumps({**(was or {}), 'files': files, 'log': [hashlib.sha1(l.encode()).hexdigest() for l in lines]}), encoding='utf-8')


def no_sheet(have, kit, shown):
    """check 4: poses, faces and props that are new in the kit and stand on no sheet for the owner. shown = {name: picture that exists}"""
    return sorted(f'{k} {n}' for k in kit for n in kit[k] - set(have.get(k, [])) if n and n not in shown)


def refuse_close(ep, cid):
    """for unbound.py gates: why this chapter may not be closed yet"""
    was = load(SEEN, {})
    if not strict(ep, cid) or 'kit' not in was:
        return []
    shown = {}
    for p in (ROOT / 'episodes').glob('*/review/new_pieces.json'):
        shown.update({n: s for n, s in load(p, {}).items() if (p.parent / s).is_file()})
    miss = no_sheet(was['kit'], names(), shown)
    return [f'new in the kit and on no sheet for the owner: {", ".join(miss)}. Draw them on one sheet in {ep}/review, show it to the owner, then list them in review/new_pieces.json {{"<name>": "<picture>"}}'] if miss else []


def sig(s):
    return hashlib.sha1(json.dumps({k: v for k, v in s.items() if k not in ('start', 'end')}, sort_keys=True).encode()).hexdigest()[:12]



SOUND = ('sfx', 'ambience', 'ambienceDb', 'bed', 'mute')   # heard, never drawn (SKILL: a sound-only change needs no drawing; the same rule as render's .pic)


def pic(s):
    return json.dumps({k: v for k, v in s.items() if k not in ('start', 'end', *SOUND)}, sort_keys=True)


def stop(lines):
    print('REFUSED:\n  ' + '\n  '.join(dict.fromkeys(lines))); sys.exit(1)


def main(ep, cid):
    b = pathlib.Path(ep) / 'build'; sp = b / f'block_{cid}.json'; src = (pathlib.Path(ep) / 'stage' / f'{cid}.py').read_text(encoding='utf-8')
    G, st, beg = groups(src), load(sp), start(ep) or {'chapter': '', 'block': 1}
    if not G:
        stop(['no "# 1. ..." part found in the stage file'])
    if st is None:      # the first run here; blocks before the start of the rule are taken as they are
        old = {n: t for n, t in G.items() if cid == beg['chapter'] and n < beg['block']}; st = {'done': {str(n): hashlib.sha1(t.encode()).hexdigest() for n, t in old.items()}, 'sigs': {}, 'seed': bool(old), 'ok': True, 'drawn': 0}
    cut, seen = chat(); bad = []
    miss = unread(cut or '', seen, ep)
    if miss:
        bad.append('read again first (the chat was shortened or is new): ' + ', '.join(miss))
    h = {str(n): hashlib.sha1(t.encode()).hexdigest() for n, t in G.items()}
    new = [n for n in h if n not in st['done']]; changed = [n for n in h if h[n] != st['done'].get(n)]
    if len(new) > 1:
        bad.append(f'{len(new)} new blocks at once ({", ".join(new)}): write one')
    if new and not st['ok']:
        bad.append('the block before has not passed its checks: fix that one first')
    if new and st['drawn'] and not any(n == 'Read' and pathlib.PurePath(w.replace('\\', '/')).name == f'peek_{cid}.jpg' and stamp(t) > st['drawn'] for t, n, w in seen):
        bad.append(f'the picture of the block before was not opened: look at {b / f"peek_{cid}.jpg"}')
    kit = names()
    for n in changed:
        bad += by_hand(n, G[int(n)], kit)
    runs = {} if new else dict(st.get('runs') or {})      # a new block begins: the ones before are closed, a later fix of them counts from 0
    files = builder_files(); first = {n: f for n, f in (st.get('first') or {}).items() if n in runs}
    if strict(ep, cid):
        lines, was = log_lines(), load(SEEN)
        bad += third_try(runs, changed, G, first, files); ul = unlogged(files, lines, was) if was else []
        if ul:
            bad.append('the builder was changed but no new line in references/builder-mistakes.md names: ' + ', '.join(ul))
    else:
        bad += tries(runs, changed, G, {p.stem for p in (pathlib.Path(ep) / 'stage').glob('c*.py')})
    if bad:
        stop(bad)
    if strict(ep, cid):
        remember(files, lines, was)
    for n in changed:
        runs[n] = runs.get(n, 0) + 1; first.setdefault(n, files)
    st['first'] = first
    r = subprocess.run([sys.executable, str(pathlib.Path(ep) / 'stage' / f'{cid}.py')], capture_output=True, text=True, encoding='utf-8')
    print(r.stdout.strip())
    if r.returncode:
        stop([r.stderr.strip()[-600:]])
    ch = next(c for c in load(pathlib.Path(ep) / 'episode.json')['chapters'] if c['id'] == cid)
    st.update(hash=digest(ch), ok=False, runs=runs, done={**st['done'], **h}); st['done'] = {k: v for k, v in st['done'].items() if k in h}; sp.write_text(json.dumps(st), encoding='utf-8')
    unb = [sys.executable, '-I', str(ROOT / 'scripts/unbound.py')]; log = b / f'log_tl_{cid}.txt'
    old = {str(s.get('at')): s for s in (load(b / f'{cid}.timeline.json') or {}).get('shots', [])}      # the plan as it was last checked and drawn
    r = subprocess.run([*unb, 'timeline', ep, '--chapter', cid], capture_output=True, text=True, encoding='utf-8', errors='replace'); out = r.stdout + r.stderr; log.write_text(out, encoding='utf-8')
    tp = b / f'{cid}.timeline.json'; tl = load(tp)
    if 'Traceback' in out or not tl or tp.stat().st_mtime < sp.stat().st_mtime - 1:
        stop(['timeline did not finish:', out.strip()[-800:]])
    S = tl['shots'][:-1] if re.search(r'(?m)^save\(.*\brest=', src) else tl['shots']
    if st.pop('seed', False):
        first = re.search(r"'at': (['\"])(.*?)\1[,}]", G[beg['block']])[2] if beg['block'] in G else None
        at = next((k for k, s in enumerate(S) if s.get('at') == first), len(S)); st['sigs'] = {str(S[k].get('at')): sig(S[k]) for k in range(at)}
    only_heard = lambda s: (o := old.get(str(s.get('at')))) is not None and st['sigs'].get(str(s.get('at'))) == sig(o) and pic(o) == pic(s)
    touched = [k for k, s in enumerate(S) if st['sigs'].get(str(s.get('at'))) != sig(s) and not only_heard(s)]
    for p in tl.get('problems') or []:
        print('  PLAN FAILS: ' + p[:300])      # PASSED below speaks only of the pictures (2026-12-21: four chapters stood open behind it)
    if not touched:
        st['ok'] = True; st['sigs'].update({str(s.get('at')): sig(s) for s in S}); sp.write_text(json.dumps(st), encoding='utf-8'); print('nothing changed in the pictures'); return 0
    cams = hand_cameras(tl, touched)
    if cams:
        stop(cams)
    nums = ','.join(str(k + 1) for k in touched); want = {str(k + 1) for k in touched}
    plan = [l.strip() for l in out.splitlines() if '! plan' in l and (m := re.search(r'shot (\d+)\b', l)) and m[1] in want]
    print(f'shots {nums}: checking and drawing')
    peek = subprocess.Popen([sys.executable, '-I', str(ROOT / 'tools/peek.py'), ep, '--chapter', cid, '--shots', nums], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding='utf-8', errors='replace')
    chk = subprocess.run([*unb, 'stagecheck', ep, '--chapter', cid, '--shots', nums], capture_output=True, text=True, encoding='utf-8', errors='replace'); po = peek.communicate()[0]
    co = chk.stdout + chk.stderr; (b / f'log_sc_{cid}.txt').write_text(co, encoding='utf-8')
    for l in plan + [l.strip() for l in co.splitlines() if re.search(r'FAIL|ERROR|warn |NOT SMOOTH|REACH|CAMERA:|SIDEWAYS', l)]:
        print('  ' + l[:300])
    if peek.returncode:
        stop(['the picture was not drawn:', po[-600:]])
    st['ok'] = chk.returncode == 0 and not plan
    st['drawn'] = (b / f'peek_{cid}.jpg').stat().st_mtime
    if st['ok']:
        st['sigs'] = {str(s.get('at')): sig(s) for s in S}
    sp.write_text(json.dumps(st), encoding='utf-8')
    print(('PASSED' if st['ok'] else 'NOT PASSED: fix this block, then run again') + f'. Now open {b / f"peek_{cid}.jpg"}'); return 0 if st['ok'] else 1


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    sys.exit(main(sys.argv[1].rstrip('/\\'), sys.argv[2]))
