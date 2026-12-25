"""Token log for an episode: who used how many tokens, with which model, when.

Runs by itself from the Stop and SubagentStop hooks (.claude/settings.json):
    python -I tools/toklog.py --hook          (hook JSON on stdin)
By hand:
    python tools/toklog.py --session <main transcript .jsonl> [--since ISO-UTC]

Where it writes: the episode named in unbound-video/tokens.target (one line,
e.g. episodes/what-if-bunker). No target file = does nothing.
Per session it keeps <episode>/tokens/<session>.json (read offsets + totals),
so each run reads only the new part of the transcripts. <episode>/tokens.log is
rebuilt from all sessions each time. Labels you edit in the last column of
tokens.log are kept.
Never raises: a hook must not break a turn.
"""
import json, sys, os, glob, datetime, time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # unbound-video
KEEP_IDS = 300


def target_dir():
    p = os.path.join(ROOT, 'tokens.target')
    if not os.path.exists(p):
        return None
    rel = open(p, encoding='utf-8').read().strip()
    d = os.path.join(ROOT, rel)
    if rel and not os.path.isdir(d) and os.path.isdir(os.path.join(ROOT, 'episodes', rel)):
        d = os.path.join(ROOT, 'episodes', rel)   # a bare episode name works too (2026-12-11: the log was silently never written)
    return d if rel and os.path.isdir(d) else None


def new_stat():
    return dict(offset=0, ids=[], inp=0, cw=0, cr=0, out=0, n=0, first=None, last=None, model=[], prompt='')


def read_new(path, st, since):
    """Add usage from the bytes after st['offset'] (complete lines only)."""
    size = os.path.getsize(path)
    if size < st['offset']:            # file replaced: start over
        st.update(new_stat())
    if size == st['offset']:
        return
    with open(path, 'rb') as f:
        f.seek(st['offset'])
        data = f.read()
    end = data.rfind(b'\n')
    if end < 0:
        return
    st['offset'] += end + 1
    seen = set(st['ids'])
    for raw in data[:end].split(b'\n'):
        try:
            d = json.loads(raw)
        except Exception:
            continue
        t = d.get('type')
        if t == 'user' and not st['prompt']:
            c = d.get('message', {}).get('content', '')
            txt = c if isinstance(c, str) else ' '.join(x.get('text', '') for x in c if isinstance(x, dict))
            st['prompt'] = ' '.join(txt.split())[:70]
        if t != 'assistant':
            continue
        ts = d.get('timestamp', '')
        if since and ts < since:
            continue
        m = d.get('message', {})
        u, mid = m.get('usage'), m.get('id')
        if not u or mid in seen:
            continue
        seen.add(mid)
        st['ids'].append(mid)
        mod = m.get('model')
        if mod and mod != '<synthetic>' and mod not in st['model']:
            st['model'].append(mod)
        st['inp'] += u.get('input_tokens', 0)
        st['cw'] += u.get('cache_creation_input_tokens', 0)
        st['cr'] += u.get('cache_read_input_tokens', 0)
        st['out'] += u.get('output_tokens', 0)
        st['n'] += 1
        st['first'] = st['first'] or ts
        st['last'] = ts
    st['ids'] = st['ids'][-KEEP_IDS:]


def update(transcript, since=None):
    ep = target_dir()
    if not ep or not transcript or not os.path.exists(transcript):
        return
    sid = os.path.basename(transcript)[:-6]
    tdir = os.path.join(ep, 'tokens')
    os.makedirs(tdir, exist_ok=True)
    lock = os.path.join(tdir, '.lock')
    for _ in range(50):                # Stop and SubagentStop can fire together
        try:
            fd = os.open(lock, os.O_CREAT | os.O_EXCL)
            os.close(fd)
            break
        except FileExistsError:
            if time.time() - os.path.getmtime(lock) > 120:
                os.remove(lock)
            time.sleep(0.2)
    else:
        return
    try:
        sp = os.path.join(tdir, sid + '.json')
        S = json.load(open(sp, encoding='utf-8')) if os.path.exists(sp) else {'since': since, 'files': {}}
        if since and not S.get('since'):
            S['since'] = since
        since = S.get('since')
        base = transcript[:-6]
        paths = [transcript] + sorted(glob.glob(base + '/subagents/*.jsonl'), key=os.path.getmtime)
        for p in paths:
            key = 'MAIN SESSION (me)' if p == transcript else os.path.basename(p)[:-6]
            st = S['files'].setdefault(key, new_stat())
            read_new(p, st, since if p == transcript else None)
        tmp = sp + '.tmp'
        json.dump(S, open(tmp, 'w', encoding='utf-8'))
        os.replace(tmp, sp)
        write_log(ep, tdir)
    finally:
        try:
            os.remove(lock)
        except OSError:
            pass


def write_log(ep, tdir):
    logp = os.path.join(ep, 'tokens.log')
    old = {}
    if os.path.exists(logp):
        for ln in open(logp, encoding='utf-8'):
            f = ln.rstrip().split(' | ')
            if len(f) == 11 and f[10].strip():
                old[f[0]] = f[10]

    def dur(a, b):
        A = datetime.datetime.fromisoformat(a.replace('Z', '+00:00'))
        B = datetime.datetime.fromisoformat(b.replace('Z', '+00:00'))
        return int((B - A).total_seconds())

    L = ['# tokens.log - token use per session for this episode (updated by itself after every turn)',
         f'# written {datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds")}',
         '# columns: who | model | calls | input(new) | cache_write | cache_read | output | total | first..last (UTC) | wall s | task',
         '# cache_read is cheap (re-reading earlier context); input+cache_write+output is the costly part.', '']
    G = dict(inp=0, cw=0, cr=0, out=0, n=0)
    for sp in sorted(glob.glob(os.path.join(tdir, '*.json')), key=os.path.getmtime):
        S = json.load(open(sp, encoding='utf-8'))
        sid = os.path.basename(sp)[:-5]
        main = S['files'].get('MAIN SESSION (me)', {})
        start = S.get('since') or main.get('first')
        rows = []
        for who, st in S['files'].items():
            if not st.get('first') or (start and who != 'MAIN SESSION (me)' and st['first'] < start):
                continue
            rows.append((who, st))
        rows.sort(key=lambda r: (r[0] != 'MAIN SESSION (me)', r[1]['first']))
        T = dict(inp=0, cw=0, cr=0, out=0, n=0)
        L.append(f'## session {sid}  (from {start})')
        for who, st in rows:
            tot = st['inp'] + st['cw'] + st['cr'] + st['out']
            for k in T:
                T[k] += st[k]
            auto = 'me: chat + work' if who == 'MAIN SESSION (me)' else st.get('prompt', '')
            L.append(f"{who} | {','.join(st['model'])} | {st['n']} | {st['inp']:,} | {st['cw']:,} | {st['cr']:,} | {st['out']:,} | {tot:,} | "
                     f"{st['first'][11:19]}..{st['last'][11:19]} | {dur(st['first'], st['last'])} | {old.get(who) or auto}")
        costly = T['inp'] + T['cw'] + T['out']
        L.append(f"session total | calls {T['n']} | all {T['inp']+T['cw']+T['cr']+T['out']:,} | costly {costly:,}")
        L.append('')
        for k in G:
            G[k] += T[k]
    L.append(f"TOTAL | calls {G['n']} | input {G['inp']:,} | cache_write {G['cw']:,} | cache_read {G['cr']:,} | output {G['out']:,} | "
             f"all {G['inp']+G['cw']+G['cr']+G['out']:,} | costly {G['inp']+G['cw']+G['out']:,}")
    tmp = logp + '.tmp'
    open(tmp, 'w', encoding='utf-8').write('\n'.join(L) + '\n')
    os.replace(tmp, logp)


def main():
    a = sys.argv[1:]
    try:
        if '--hook' in a:
            d = json.loads(sys.stdin.read() or '{}')
            update(d.get('transcript_path'))
        elif '--session' in a:
            since = a[a.index('--since') + 1] if '--since' in a else None
            update(a[a.index('--session') + 1], since)
            print('ok')
        else:
            print(__doc__)
    except Exception as e:              # never break the turn
        if '--hook' not in a:
            raise
        sys.stderr.write(f'toklog: {e}\n')
    sys.exit(0)


if __name__ == '__main__':
    main()
