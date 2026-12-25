"""A long step that can never be waited on in vain (owner 2026-12-17: nine minutes lost waiting for a picture whose step had
already failed). The waiting looks at the program itself, not at the file it should make.

    python -I tools/job.py run  <name> -- <command ...>     # starts it, returns at once, output in build/jobs/<name>.log
    python -I tools/job.py wait <name> [seconds]            # returns the moment it ends, well or badly, with its last lines
    python -I tools/job.py                                  # every job: running / done / FAILED

wait ends with the job's own exit code; 124 = still running after [seconds] (default 540).
"""
import json, os, pathlib, subprocess, sys, time

D = pathlib.Path(__file__).resolve().parent.parent / 'build' / 'jobs'


def state(name):
    """(state, exit code, seconds); a program that is gone without leaving its result has FAILED too"""
    f = D / f'{name}.json'
    if not f.exists():
        return 'unknown', 2, 0
    for _ in range(5):
        try:
            j = json.loads(f.read_text(encoding='utf-8')); break
        except (ValueError, OSError):
            time.sleep(0.05)
    else:
        return 'running', None, 0
    if 'code' in j:
        return ('done' if j['code'] == 0 else 'FAILED'), j['code'], j['end'] - j['start']
    if time.time() - f.stat().st_mtime > 12:      # the keeper touches the file every 2 s
        return 'FAILED', 3, time.time() - j['start']
    return 'running', None, time.time() - j['start']


def keep(name, cmd):
    f = D / f'{name}.json'; j = {'start': time.time(), 'cmd': cmd}; f.write_text(json.dumps(j), encoding='utf-8')
    with open(D / f'{name}.log', 'wb') as log:
        try:
            p = subprocess.Popen(cmd, stdout=log, stderr=subprocess.STDOUT, stdin=subprocess.DEVNULL, creationflags=0x08000000 if os.name == 'nt' else 0)   # no window: one that popped up and was closed took the job with it (2026-12-17)
            while p.poll() is None:
                try:
                    p.wait(2)
                except subprocess.TimeoutExpired:
                    os.utime(f)
            code = p.returncode
        except OSError as e:
            log.write(str(e).encode()); code = 127
    j.update(code=code, end=time.time()); t = f.with_suffix('.tmp'); t.write_text(json.dumps(j), encoding='utf-8'); os.replace(t, f)


def main(a):
    D.mkdir(parents=True, exist_ok=True)
    if not a:
        for f in sorted(D.glob('*.json')):
            s, c, n = state(f.stem); print(f'{f.stem:20s} {s} {n:.0f}s')
        return 0
    if a[0] == 'keep':
        keep(a[1], a[2:]); return 0
    if a[0] == 'run' and len(a) > 3 and a[2] == '--':
        if state(a[1])[0] == 'running':
            print(f'{a[1]} is still running: wait for it, or use another name'); return 2
        (D / f'{a[1]}.json').write_text(json.dumps({'start': time.time(), 'cmd': a[3:]}), encoding='utf-8')
        flags = {'creationflags': 0x00000008 | 0x00000200} if os.name == 'nt' else {'start_new_session': True}
        subprocess.Popen([sys.executable, '-I', __file__, 'keep', a[1], *a[3:]], stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, **flags)
        print(f'{a[1]} started'); return 0
    if a[0] == 'wait' and len(a) > 1:
        end = time.time() + float(a[2] if len(a) > 2 else 540)
        while True:
            s, c, n = state(a[1])
            if s != 'running' or time.time() > end:
                break
            time.sleep(0.5)
        log = D / f'{a[1]}.log'
        if log.exists():
            print('\n'.join(log.read_text(encoding='utf-8', errors='replace').splitlines()[-15:]))
        print(f'{a[1]}: {s} after {n:.0f}s'); return 124 if s == 'running' else c if 0 <= c < 256 else 1
    print(__doc__); return 2


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
