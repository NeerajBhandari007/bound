"""SOUND SHEET: what the viewer should hear, checked from the timeline (pipeline fix 8, owner 2026-12-09 root-cause review).
Before this only loudness was checked, so a hall with no murmur, a fall with no thud and a crowd laughing in silence
were all found by ear after the render (owner sound list: murmur, crowd laugh, hall murmur, fall sounds, corridor laugh).

  bed       a crowded shot (4+ extras) in a public room has no murmur bed
  bedplace  the bed is for another place (a canteen bed in the gym)
  hit       a fall / trip / shove / punch / crash, a door, a tipping or snapping prop has no sound within -0.3..+0.6 s
  laugh     three or more people laugh in a shot and no laugh sound plays near it
  said      the narration names a sound (horn, alarm, bang, bark, cough, radio crackle, click, beep, thump, slam, scratch,
            scream...) and nothing like it plays within -0.6..+0.8 s of the word (owner 2026-12-09 bunker draft: "truck comes,
            no horn"; what-if-every-laugh had the same misses: "a bolt snaps", "somebody coughs"). A word that is not a
            sound here ("since you last shouted", "no hiss") is waived with its why.
  breath    a story character (not a dog, not an extra) runs 1.2 s or more and no breath / pant / voice plays during the run
  cut       a sound's "len" ends before (or just at) the file's loudest moment, so it is never heard (owner 2026-12-09: the
            geiger counter cut at 1.2 s when its clicks start at 1.8 s played silence)
At the mix step (unbound.py cmd_mix, masked_hits) a sound the narration names (named(), as in said) or an environment sound
(musicplan.is_env) that sits more than 12 dB (environment: 8 dB, owner 2026-12-09) under the mix at its peak is a fail
"buried:", gate "sound"; other buried sounds (footsteps, cloth) stay LISTEN notes.
A shot's sound can be waived like any check: episode "waive": [{"gate": "sound", "where": "c03 s7", "text": "<part of the
message, e.g. shot 7 12.3s>", "why": "<owner>"}] (the "text" is what matches: a waiver without it never applies).
"""
import re

BED_FOR = {'hall': 'auditorium', 'corridor': 'corridor', 'canteen': 'canteen', 'gym': 'gym', 'classroom': 'class'}
HIT_POSES = {'fall', 'fallFwd', 'trip', 'shove', 'push', 'punch', 'crash', 'land', 'slam', 'knock'}
SOUNDISH = ('impact', 'thud', 'hit', 'crash', 'fall', 'door', 'latch', 'oof', 'effort', 'snap', 'whoosh', 'woosh',
            'swish', 'creak', 'metal', 'body', 'punch', 'slam', 'pop', 'swoosh', 'cloth', 'tap')   # tap: a light thing put down (crush c04 brush, 2026-12-14)


def _room(shot):
    from continuity import room_of
    return room_of(shot)


def check(shots, cast=None):
    probs = []
    for i, s in enumerate(shots):
        room = _room(s) or ''
        fam = next((v for k, v in BED_FOR.items() if room.startswith(k)), None)
        extras = sum(1 for a in s.get('actors') or [] if a.get('extra'))
        bed = str(s.get('ambience') or '')
        if fam and extras >= 4 and not bed:
            probs.append(f'bed: shot {i + 1} ({s["start"]:.1f}s) {room} with {extras} people and no murmur bed: '
                         f'give it the {fam} bed (crowded places get their bed; music is off under it)')
        elif fam and bed and fam not in bed and 'murmur' not in bed:
            probs.append(f'bedplace: shot {i + 1} ({s["start"]:.1f}s) {room} plays the bed "{bed}", which is not a {fam} bed')
        dur = s.get('end', s['start'] + 3) - s['start']
        sfx = [(float(x.get('t', 0)), str(x.get('name', '')).lower()) for x in s.get('sfx') or []]
        near = lambda t, pre=0.3, post=0.6: any(t - pre <= st <= t + post and any(w in nm for w in SOUNDISH) for st, nm in sfx)
        events = []
        for a in s.get('actors') or []:
            P = a.get('poses') or []
            for k, p in enumerate(P):
                t = p.get('t') or 0
                if 0 <= t < dur and p.get('pose') in HIT_POSES and (k == 0 or P[k - 1].get('pose') != p.get('pose')):
                    events.append((t, f'{a.get("who")} {p.get("pose")}'))
            for d in a.get('doors') or []:
                if 0 <= (d.get('t') or 0) < dur:
                    events.append((d.get('t') or 0, f'{a.get("who")} door'))
        for p in s.get('props') or []:
            t = p.get('t')
            if isinstance(t, (int, float)) and 0 <= t < dur and (p.get('anim') in ('tip', 'fall', 'crash', 'drop') or p.get('at') == 'snaps'):
                events.append((t + (0.4 if p.get('anim') == 'tip' else max(0, p['fallTime'] - 0.6) if p.get('fallTime') and p.get('anim') in ('drop', 'fall') else 0), f'{p.get("of") or p.get("type")} {p.get("anim") or p.get("at")}'))
        for a in s.get('actors') or []:   # breath: people who run are heard (owner 2026-12-09 bunker draft: "no panting")
            if a.get('extra') or ((cast or {}).get(a.get('who')) or {}).get('rig') == 'dog':
                continue
            P = a.get('poses') or []
            for k, p in enumerate(P):
                t0 = p.get('t') or 0
                t1 = P[k + 1].get('t', dur) if k + 1 < len(P) else dur
                if p.get('pose') == 'run' and 0 <= t0 < dur and min(t1, dur) - t0 >= 1.2 and (k == 0 or P[k - 1].get('pose') != 'run') \
                        and not any(t0 - 0.3 <= st <= t1 and re.search(r'voc_|breath|pant', nm) for st, nm in sfx):
                    probs.append(f'breath: shot {i + 1} {s["start"] + t0:.1f}s: {a.get("who")} runs {min(t1, dur) - t0:.1f}s and is not '
                                 f'heard breathing: add a voc_pant / voc_effort sound on the run')
        for t, what in events:
            if not near(t):
                probs.append(f'hit: shot {i + 1} {s["start"] + t:.1f}s: {what} makes no sound (nothing in -0.3..+0.6 s)')
        laughers = [(min((p.get('t') or 0) for p in a.get('poses') or [] if p.get('pose') == 'laugh'), a.get('who'))
                    for a in s.get('actors') or [] if any(p.get('pose') == 'laugh' and 0 <= (p.get('t') or 0) < dur for p in a.get('poses') or [])]
        if len(laughers) >= 3:
            t0 = sorted(t for t, _ in laughers)[len(laughers) // 2]
            if not any(abs(st - t0) <= 1.2 and 'laugh' in nm for st, nm in sfx):
                probs.append(f'laugh: shot {i + 1} {s["start"] + t0:.1f}s: {len(laughers)} people laugh and no laugh sound plays')
    return probs


# sound words the narration names -> sfx name parts that count as that sound (said)
SAID = {r'horns?|honk\w*': 'horn|honk', r'alarms?|sirens?': 'alarm|siren',
        r'bang(s|ed|ing)?|boom(s|ed|ing)?|explo(de|des|ded|sion|sions)|blasts?': 'bang|boom|explo|blast|impact|thump|metal|applau|cheer',   # applau/cheer: 'the hall explodes' into clapping (crush c07 2026-12-14)
        r'bark(s|ed|ing)?': 'bark', r'cough(s|ed|ing)?': 'cough', r'crackl\w*|static|hiss(es|ed|ing)?': 'static|crackle|radio|hiss',
        r'click(s|ed|ing)?': 'click|geiger|tick', r'beeps?|beeping': 'beep', r'whin(e|es|ed|ing)|hum(s|med|ming)?': 'whine|hum|drone',
        r'thumps?|heartbeats?': 'heart|thump', r'slam(s|med|ming)?': 'slam|door|metal|impact|clang', r'scratch(es|ed|ing)?': 'scratch',
        r'knock(s|ed|ing)?': 'knock', r'scream(s|ed|ing)?|shout(s|ed|ing)?|yell(s|ed|ing)?': 'voc_|scream|shout|yell',
        r'gasp(s|ed|ing)?': 'gasp|voc_', r'crash(es|ed|ing)?': 'crash|impact|smash', r'snaps?': 'snap|crack', r'clang\w*': 'clang|metal'}
NOT_W = {'no', 'not', 'never', 'without', "isn't", "wasn't", "didn't", "doesn't", "don't", 'nobody', 'last'}


def cut(shots, peaks):
    """a sound trimmed ("len") before its loudest moment plays silence -> ['cut: ...']"""
    out = []
    for i, s in enumerate(shots):
        for x in s.get('sfx') or []:
            n = str(x.get('name', '')).lower(); ln = float(x.get('len', 0) or 0); pk = float(peaks.get(n, 0) or 0)
            if ln and not x.get('loop') and pk > 0.1 and ln < pk + 0.1:
                out.append(f'cut: shot {i + 1} {s["start"] + float(x.get("t", 0) or 0):.1f}s "{n}" is cut at {ln:.2f} s but its loudest '
                           f'moment is {pk:.2f} s into the file (the last 0.4 s fades out): barely or never heard. Make "len" at least {pk + 0.3:.1f}, or drop "len"')
    return out


def named(shots, words):
    """{(shot index, sfx index)} of the sounds the narration names (the cues said() looks for)"""
    import re as _re
    low = [_re.sub(r"[^a-z']", '', w['w'].lower()).replace("'", '') for w in words if not w.get('who')]
    ws = [w for w in words if not w.get('who')]
    out = set()
    for i, s in enumerate(shots):
        for k, x in enumerate(s.get('sfx') or []):
            t = s['start'] + float(x.get('t', 0) or 0); n = str(x.get('name', '')).lower()
            for w, lw in zip(ws, low):
                if w['s'] - 0.8 <= t <= w['e'] + 0.6 and any(_re.fullmatch(p, lw) and _re.search(ok, n) for p, ok in SAID.items() if not ok.startswith('voc_')):
                    out.add((i, k)); break
    return out


def said(shots, words):
    """every sound the narration names is heard near its word -> ['said: ...']. Character lines are skipped (the line is
    the sound); so is a voice word right before a character's line ("Mike shouts. 'Somebody...'"), and a negated word."""
    import re as _re
    cues = [(s['start'] + float(x.get('t', 0) or 0), str(x.get('name', '')).lower()) for s in shots for x in s.get('sfx') or []]
    low = [_re.sub(r"[^a-z']", '', w['w'].lower().replace('\u2019', "'")) for w in words]
    out = []
    for j, w in enumerate(words):
        if w.get('who'):
            continue
        x = low[j].replace("'", '')
        for pat, ok in SAID.items():
            if not _re.fullmatch(pat, x):
                continue
            if j and low[j - 1] in NOT_W:
                break
            if ok.startswith('voc_') and any(v.get('who') for v in words[j + 1:j + 5]):
                break
            if not any(w['s'] - 0.6 <= t <= w['e'] + 0.8 and _re.search(ok, n) for t, n in cues):
                out.append(f'said: {w["s"]:.1f}s the narration says "{w["w"].strip(".,!?;:")}" and nothing like it is heard '
                           f'(-0.6..+0.8 s): add the sound at its word (sfx "at" the word)')
            break
    return out
