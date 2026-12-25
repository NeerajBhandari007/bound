"""Retention checks for long videos (~10 min). Warnings, not errors: they point at the minutes viewers leave.

Rules gathered from OpenMontage (long-form.md), HyperFrames (review.md), stickman-video-director (production QA),
hbg-life-simulation (storyboard density) and vox-director (anti-monotony):
  - the hook (premise + promise) is finished by 0:30; nothing starts on a black or empty frame
  - a first payoff before 2:00, a pattern interrupt around 1:30-2:30, then a re-hook at least every 4 minutes
  - something pays off or turns in the 55-65% stretch (the second big drop-off)
  - the picture changes at least every 3.5 s in the first 30 s and every 7 s after (cuts, poses, props, overlays...)
  - no shot held longer than 12 s; no layout (same place, framing, people and poses) used 3+ times
  - chapters of 2-4 minutes, never over 6
Beats come from each shot's "beat": hook | payoff | reveal | twist | rehook | joke | interrupt | cliffhanger | ending.
"""
import json

TURNS = ('payoff', 'reveal', 'twist', 'rehook', 'cliffhanger')
INTERRUPTS = ('interrupt', 'joke', 'twist', 'reveal')


def fmt(t):
    return f'{int(t // 60)}:{int(t % 60):02d}'


def events_of(s):
    """Times (shot-relative) at which the picture visibly changes inside a shot."""
    ev = [0.0]
    for a in s.get('actors', []) or []:
        for k in (a.get('poses') or []) + (a.get('faces') or []):
            if k.get('t') is not None:
                ev.append(float(k['t']))
        for key in ('from', 'exitAt'):
            if a.get(key) is not None:
                ev.append(float(a[key]))
        for p in a.get('path') or []:
            ev.append(float(p.get('t', 0)))
    for key in ('props', 'fx', 'overlays', 'bubbles'):
        for it in s.get(key, []) or []:
            if it.get('t') is not None:
                ev.append(float(it['t']))
    R = (s.get('crowd') or {}).get('react')
    if R and R.get('t') is not None:
        ev.append(float(R['t']))
    cam = s.get('camera') or {}
    if cam.get('burst') not in (None, False):
        ev.append(0.0 if cam['burst'] is True else float(cam['burst']))
    if isinstance(cam.get('dof'), list):
        ev.append(float(cam.get('dofStart', 0)))
    for k in cam.get('track') or []:   # the planned camera (camplan): a cut is a change
        if k.get('cut'):
            ev.append(float(k['t']))
    # block tracks carry keys from before the shot (negative t): they are not changes inside this shot
    return sorted(set(round(e, 2) for e in ev if e >= 0))


def layout_key(s):
    st = s.get('set')
    st = st if isinstance(st, str) else json.dumps(st, sort_keys=True)[:200]
    cam = s.get('camera') or {}
    people = sorted((a.get('who', ''), a.get('pose', '') if isinstance(a.get('pose'), str) else '') for a in s.get('actors', []) or [])
    fr = cam.get('frame') or ('item:' + cam['item'] if cam.get('item') else 'ws')   # an item close-up is not a wide
    on = cam.get('on') or cam.get('with') or []
    on = tuple(sorted(on if isinstance(on, list) else [on]))   # a close-up of Mike is not the same picture as one of you
    return (st, fr, on, tuple(people), tuple(sorted(o.get('type', '') for o in s.get('overlays', []) or [])))


def analyze(chapters):
    """chapters: [{'id', 'dur', 'shots': [shot with 'start', 'end' (chapter-relative) and resolved inner 't']}].
    Returns (warnings, summary lines)."""
    W, info = [], []
    off, all_shots = 0.0, []
    for ch in chapters:
        for i, s in enumerate(ch['shots']):
            all_shots.append((ch['id'], i, off + s['start'], off + s['end'], s))
        if ch['dur'] > 360:
            W.append(f'{ch["id"]}: chapter is {ch["dur"] / 60:.1f} min; split it (2-4 min chapters hold attention best)')
        off += ch['dur']
    total = off
    if not all_shots:
        return W, info
    beats = [(a, b, cid, i, s.get('beat')) for cid, i, a, b, s in all_shots if s.get('beat')]
    where = lambda cid, i: f'{cid} shot {i + 1}'
    # opening
    cid, i, a, b, s = all_shots[0]
    if s.get('transition') in ('fade', 'iris') or s.get('set') in (None, 'void') and not s.get('actors'):
        W.append(f'{where(cid, i)}: the first frame is black or empty; open on a picture (frame 0 is the preview frame)')
    if not beats:
        W.append('no shot has a "beat"; tag hook / payoff / reveal / twist / rehook / joke so retention can be checked')
    else:
        hooks = [x for x in beats if x[4] == 'hook']
        if not hooks:
            W.append('no "hook" beat: the premise and its promise should be tagged in the first 30 s')
        else:
            last = max(hooks, key=lambda x: x[0])
            if last[1] > 30.5:
                W.append(f'{where(last[2], last[3])}: the hook runs to {fmt(last[1])}; finish the premise + promise by 0:30')
        turns = [x for x in beats if x[4] in TURNS]
        first = min((x[0] for x in turns), default=None)
        if total > 150 and (first is None or first > 120):
            W.append(f'first payoff/reveal at {fmt(first) if first is not None else "never"}; deliver one before 2:00')
        if total > 180 and not any(90 <= x[0] <= 150 for x in beats if x[4] in INTERRUPTS):
            W.append('no pattern interrupt (joke / twist / reveal / interrupt) between 1:30 and 2:30')
        marks = [0.0] + sorted(x[0] for x in turns) + [total]
        for p, q in zip(marks, marks[1:]):
            if q - p > 240:
                W.append(f'{fmt(p)}-{fmt(q)}: {((q - p) / 60):.1f} min without a payoff, twist or re-hook; add one every 3-4 min')
        if total > 240 and not any(0.55 * total - 15 <= x[0] <= 0.65 * total + 15 for x in turns):
            W.append(f'nothing turns or pays off around {fmt(0.55 * total)}-{fmt(0.65 * total)} (the second big drop-off); put a twist or re-hook there')
    # dead time and long holds
    for cid, i, a, b, s in all_shots:
        ev = [a + e for e in events_of(s) if e < b - a] + [b]
        for p, q in zip(ev, ev[1:]):
            lim = 3.5 if p < 30 else 7.0
            if q - p > lim + 0.05:
                W.append(f'{where(cid, i)} at {fmt(p)}: nothing changes on screen for {q - p:.1f}s (limit {lim:g}s here); add a pose, prop, reaction or cut')
                break
        if b - a > 12:
            W.append(f'{where(cid, i)}: held {b - a:.1f}s; split it (4-8 s per picture, 12 s at most)')
    # repeated layouts anywhere in the video
    seen = {}
    for cid, i, a, b, s in all_shots:
        seen.setdefault(layout_key(s), []).append(where(cid, i))
    for k, lst in seen.items():
        if len(lst) >= 3:
            W.append(f'same layout used {len(lst)} times ({", ".join(lst[:4])}); change the framing, poses or place')
    # adjacent identical camera moves (auto moves already vary)
    for (c1, i1, _, _, s1), (c2, i2, _, _, s2) in zip(all_shots, all_shots[1:]):
        m1, m2 = (s1.get('camera') or {}).get('move'), (s2.get('camera') or {}).get('move')
        if (s2.get('camera') or {}).get('planned'):
            continue   # the conversation camera (camplan.py) holds on purpose: ~80% of frames hold
        if m1 and m1 == m2 and m1 not in ('auto',):
            W.append(f'{where(c2, i2)}: same camera move "{m1}" as the shot before')
    n = len(all_shots)
    info.append(f'retention: {fmt(total)} long, {n} pictures ({total / max(n, 1):.1f}s each; aim 4-8), '
                f'{len(beats)} tagged beats' + (f': ' + ' '.join(f'{x[4]}@{fmt(x[0])}' for x in beats[:14]) if beats else ''))
    return W, info
