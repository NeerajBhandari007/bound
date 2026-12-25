"""Claude Code Stop hook (owner 2026-12-08: "yes" to a hook that blocks "done" while a gate fails).

Reads every episode's gates.state.json (written by the gates). If an episode worked on in the last 3 days has a failing
gate, Claude may not end its turn: exit 2 sends the list back to it. Allowed to stop only when
  - every recorded gate passes, or
  - <episode>/HOLD.md is newer than the gate state and says what the owner is being asked (a decision only the owner
    can make: a script change, a design, a missing asset). HOLD.md is deleted once the owner answers.
stop_hook_active (already blocked once this turn) -> let it stop, so it can never loop.
Scope (workflow review 2026-12-09): only the episodes THIS session ran pipeline commands on (found in the tail of its
transcript) are checked; a chat that never touched an episode is not blocked by another chat's half-done chapter.
HOLD.md stays valid while the failing gates are the same ones it was written for (a later command touching the state
file no longer voids it); a NEW failure needs a new HOLD.md.
Busy (owner 2026-12-08, option 1): while a pipeline job runs in the background (unbound.py, engine/render.mjs), gate
state is mid-rewrite and the turn is only a status answer -> let it stop; the check applies once everything is idle.
"""
import json
import os
import sys
import subprocess
import time

BUSY = ('unbound.py', 'render.mjs', 'stagecheck', 'peek.py')


def busy():
    try:
        out = subprocess.run(['powershell', '-NoProfile', '-Command',
                              "Get-CimInstance Win32_Process -Filter \"Name='python.exe' or Name='node.exe'\" | "
                              "ForEach-Object { $_.CommandLine }"],
                             capture_output=True, text=True, timeout=15).stdout
    except Exception:
        return False
    return any(k in out for k in BUSY)

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'episodes')
CMDS = r'unbound[.]py\s+(?:timeline|stagecheck|board|gates|render|gate1|canshow|designs|draft|voice|mix|assemble|qa|issues|sfx|seams|storyboard)\s+\S*?episodes/+([A-Za-z0-9_-]+)'


def session_episodes(ev):
    """episode slugs this session RAN pipeline commands on (its own tool calls in the tail of its transcript; text it only
    read or quoted does not count), or None when it cannot tell (then every episode is checked, as before)"""
    import re
    tp = ev.get('transcript_path')
    if not tp or not os.path.exists(tp):
        return None
    try:
        with open(tp, 'rb') as f:
            f.seek(max(0, os.path.getsize(tp) - 8 * 2 ** 20))
            lines = f.read().decode('utf-8', 'replace').split(chr(10))[1:]   # the first line may be cut
    except OSError:
        return None
    out = set()
    for ln in lines:
        if '"tool_use"' not in ln:
            continue
        try:
            d = json.loads(ln)
        except ValueError:
            continue
        if d.get('type') != 'assistant' or d.get('isSidechain'):
            continue
        try:   # only recent work counts (3 h): this morning's script lock does not tie a chat to the episode all day
            from datetime import datetime, timezone
            if (datetime.now(timezone.utc) - datetime.fromisoformat(d['timestamp'].replace('Z', '+00:00'))).total_seconds() > 3 * 3600:
                continue
        except (KeyError, ValueError):
            pass
        for b in (d.get('message') or {}).get('content') or []:
            if isinstance(b, dict) and b.get('type') == 'tool_use':
                cmd = str((b.get('input') or {}).get('command') or '')
                out |= set(re.findall(CMDS, cmd.replace(chr(92), '/')))
    return out


def hold_ok(ep_dir, keys):
    """HOLD.md answers these failing keys: newer than the state, or written for a set of fails that still covers them"""
    hold, sp, ack = os.path.join(ep_dir, 'HOLD.md'), os.path.join(ep_dir, 'gates.state.json'), os.path.join(ep_dir, '.hold_ack.json')
    if not os.path.exists(hold) or os.path.getsize(hold) <= 40:
        return False
    hm = os.path.getmtime(hold)
    if hm >= os.path.getmtime(sp):
        try:
            json.dump({'hold': hm, 'fails': sorted(keys)}, open(ack, 'w', encoding='utf-8'))
        except OSError:
            pass
        return True
    try:
        A = json.load(open(ack, encoding='utf-8'))
    except (OSError, ValueError):
        return False
    return A.get('hold') == hm and set(keys) <= set(A.get('fails') or [])


def main():
    try:
        ev = json.load(sys.stdin)
    except Exception:
        ev = {}
    if ev.get('stop_hook_active'):
        return 0
    bad = []
    mine = session_episodes(ev)
    for ep in sorted(os.listdir(ROOT)) if os.path.isdir(ROOT) else []:
        if mine is not None and ep not in mine:
            continue
        sp = os.path.join(ROOT, ep, 'gates.state.json')
        if not os.path.exists(sp) or time.time() - os.path.getmtime(sp) > 3 * 86400:
            continue
        try:
            S = json.load(open(sp, encoding='utf-8'))
        except (OSError, ValueError):
            continue   # mid-write by another process: judge it next time
        keys = [f'{g} {w}' for g, ws in S.items() for w, r in ws.items() if not r.get('ok')]
        if not keys or hold_ok(os.path.join(ROOT, ep), keys):
            continue
        fails = [f'{g} {w}' + (f' ({r.get("detail")})' if r.get('detail') else '') for g, ws in S.items() for w, r in ws.items() if not r.get('ok')]
        bad.append(f'{ep}: ' + '; '.join(fails[:12]))
    if not bad or busy():
        return 0
    sys.stderr.write('Gates are failing - the work is not done:\n  ' + '\n  '.join(bad) +
                     '\nFix them (python -I scripts/unbound.py gates <episode>), or if only the owner can decide, write '
                     '<episode>/HOLD.md with the exact question you are asking them, then stop.\n')
    return 2


if __name__ == '__main__':
    sys.exit(main())
