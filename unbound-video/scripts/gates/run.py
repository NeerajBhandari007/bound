"""The gates, run in order by scripts/unbound.py (owner 2026-12-08: rules that nothing checks are not rules).

  GATE 1  script     scriptgate.py   names, lead-ins, notes read not said, the counter's logic, fresh-reader review, owner lock
  GATE 2  show       showgate.py     every sentence -> what the viewer sees; every named thing in the engine's vocabulary
  GATE 3  build      (the MISSING list of gate 2: build it into the library, or stop and ask the owner)
  GATE 4  staging    timeline problems + tools/stagecheck.mjs (incl. 'must': named things on screen while said; 'air')
  GATE 5  board      one frame per sentence with the line under it; a fresh reviewer answers per line; render needs all yes
  GATE 6  final      contact sheet every 2 s, loudness, flash/pop scan, laugh-over-bed level

Every gate writes its result to <episode>/gates.state.json; the Stop hook (.claude/settings.json) reads it and will not
let the work be called done while a gate fails, unless <episode>/HOLD.md says what the owner is being asked.
"""
import hashlib
import json
import os
import re
import subprocess
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import scriptgate  # noqa: E402
import showgate    # noqa: E402
import canshow as _canshow  # noqa: E402
import continuity  # noqa: E402  pipeline fix 3
import soundcheck  # noqa: E402  pipeline fix 8
import issues  # noqa: E402  pipeline fix 10
import cards  # noqa: E402  pipeline 3: the shot card


def state_path(ep_dir):
    return os.path.join(ep_dir, 'gates.state.json')


def record(ep_dir, gate, where, ok, detail=''):
    p = state_path(ep_dir)
    S = json.load(open(p, encoding='utf-8')) if os.path.exists(p) else {}
    S.setdefault(gate, {})[where] = {'ok': bool(ok), 'at': time.strftime('%Y-%m-%d %H:%M:%S'), 'detail': detail[:400]}
    tmp = f'{p}.{os.getpid()}.tmp'   # write whole, then swap: a reader never sees half a file
    json.dump(S, open(tmp, 'w', encoding='utf-8'), indent=1)
    for _ in range(20):
        try:
            os.replace(tmp, p); return
        except PermissionError:   # Windows: another process has it open for a moment
            time.sleep(0.1)
    os.replace(tmp, p)


def gate1(ep, ep_dir, code_only=False):
    print('GATE 1 - script')
    ok = scriptgate.report(ep, ep_dir, use_review=not code_only)
    record(ep_dir, 'gate1', 'episode', ok)
    return ok


def canshow(ep, ep_dir, V, room_dir, chapter=None):
    ok = _canshow.report(ep, V, room_dir, chapter)
    record(ep_dir, 'kit', chapter or 'episode', ok)
    return ok


def approve(ep, ep_dir, owner_words):
    """Lock the script after the owner's yes (their words are stored with it)."""
    if len((owner_words or '').strip()) < 2:
        raise SystemExit('give the owner\'s words: --approve "yes go ahead"')
    os.makedirs(os.path.join(ep_dir, 'review'), exist_ok=True)
    json.dump({'script': scriptgate.sha(ep), 'owner': owner_words, 'at': time.strftime('%Y-%m-%d %H:%M')},
              open(os.path.join(ep_dir, 'review', 'script.lock.json'), 'w', encoding='utf-8'), indent=1)
    print('  script locked:', scriptgate.sha(ep))


def pipeline(ep):
    """episode.json "pipeline": 2 turns on the 2026-12-09 root-cause fixes (rules are frozen per episode: older episodes
    keep 1 and see the new checks only as info)"""
    return int((ep or {}).get('pipeline', 1))


def designs_ok(ep_dir):
    p = os.path.join(ep_dir, 'review', 'designs.lock.json')
    return os.path.exists(p) and len(json.load(open(p, encoding='utf-8')).get('owner') or '') >= 2


def approve_designs(ep_dir, owner_words, what):
    """gate 3 lock (pipeline fix 12): every new look / room / overlay of the episode approved BEFORE staging"""
    if len((owner_words or '').strip()) < 2:
        raise SystemExit('give the owner’s words: designs <ep> --approve "<their words>" --what "<the designs shown>"')
    os.makedirs(os.path.join(ep_dir, 'review'), exist_ok=True)
    json.dump({'owner': owner_words, 'what': what or '', 'at': time.strftime('%Y-%m-%d %H:%M')},
              open(os.path.join(ep_dir, 'review', 'designs.lock.json'), 'w', encoding='utf-8'), indent=1)
    record(ep_dir, 'gate3', 'episode', True, what or '')
    print('  designs locked')


def preflight(ep, ep_dir, V, room_dir, cid):
    """pipeline 2: staging (timeline) does not start until the script is locked (fix 1: the first-time-viewer read is part
    of gate 1), the kit check passes (fix 2), the designs are locked (fix 12) and the waivers are proper (fix 7)"""
    if pipeline(ep) < 2:
        return []
    out = []
    lp = os.path.join(ep_dir, 'review', 'script.lock.json')
    if not os.path.exists(lp) or json.load(open(lp, encoding='utf-8')).get('script') != scriptgate.sha(ep):
        out.append('preflight: the script is not locked (gate 1 incl. the first-time-viewer read, then the owner’s yes)')
    gaps, bad = _canshow.check(ep, V, room_dir, cid)
    if gaps or bad:
        out.append(f'preflight: kit check: {len(gaps) + len(bad)} words nothing can draw (run canshow)')
    if not designs_ok(ep_dir):
        out.append('preflight: designs not locked: show the owner every new look, then  designs <ep> --approve "<words>"')
    return out + waiver_problems(ep)


def waiver_problems(ep):
    """pipeline fix 7 (2026-12-09: 56 board "no"s were waived in batches from one reply): a waiver names one place (and a
    board waiver one line), carries the owner's own words, and no more than 3 waivers share the same words"""
    if pipeline(ep) < 2:
        return []
    out, seen = [], {}
    for w in ep.get('waive') or []:
        seen.setdefault((w.get('why') or '').strip().lower(), []).append(w)
        if not (w.get('where') or '').strip():
            out.append(f'waiver: {w.get("gate")} "{(w.get("text") or "")[:40]}" names no place ("where": "c03" or "c03 s7")')
        if w.get('gate') == 'board' and len((w.get('text') or '').strip()) < 6:
            out.append(f'waiver: a board waiver in {w.get("where")} names no line ("text": part of the line)')
    for why, ws in seen.items():
        if len(ws) > 3:
            out.append(f'waiver: {len(ws)} waivers share the words "{why[:50]}": a batch accept; ask the owner about each one')
    return out


def gate2(ep, ep_dir, V, room_dir, chapter=None):
    print('GATE 2 - show table' + (f' ({chapter})' if chapter else ''))
    rv = os.path.join(ep_dir, 'review')
    reviewed = {f.split('.')[0] for f in os.listdir(rv) if f.endswith('.board.json')} if os.path.isdir(rv) else set()
    ok = showgate.report(dict(ep, _verbs={'reviewed': reviewed}), V, room_dir, chapter)
    record(ep_dir, 'gate2', chapter or 'episode', ok)
    return ok


def waivers_for(ep, cid):
    """episode "waive" entries for stagecheck: [{check, shot, why}] (where = "c02" or "c02 s14")"""
    out = []
    for w in ep.get('waive') or []:
        where = (w.get('where') or '').split()
        if not where or where[0] != cid:
            continue
        shot = int(where[1][1:]) if len(where) > 1 and where[1][1:].isdigit() else None
        out.append({'check': w.get('gate'), 'shot': shot, 'why': w.get('why', '')})
    return out


def waived_text(ep, gate, text):
    for w in ep.get('waive') or []:
        if w.get('gate') == gate and (w.get('text') or '\0') in text and len(w.get('why') or '') >= 8:
            return w
    return None


def file_hash(p):
    return hashlib.sha256(open(p, 'rb').read()).hexdigest()[:16]


def tl_hash(p):
    """the timeline's content hash WITHOUT its "waive" list (2026-12-08 robustness: editing a waiver in episode.json used
    to change every timeline's file hash, so every board review read as "for an older timeline")"""
    T = json.load(open(p, encoding='utf-8')); T.pop('waive', None)
    return hashlib.sha256(json.dumps(T, sort_keys=True).encode()).hexdigest()[:16]


def ep_src_hash(ep, cid):
    """what a chapter's timeline is built from: the episode minus waivers and upload metadata (staleness by content,
    not by episode.json's mtime)"""
    E = {k: v for k, v in ep.items() if k not in ('waive', 'description', 'tags', 'altTitles', 'thumbnails', 'sources', 'title')}
    E['chapters'] = [c for c in ep.get('chapters') or [] if c.get('id') == cid]
    return hashlib.sha256(json.dumps(E, sort_keys=True, default=str).encode()).hexdigest()[:16]


# ---------------------------------------------------------------- gate 5: the captioned board + fresh review
def board_lines(ch, tl, long_rows=False):
    """[(t, sentence, musts)] one entry per show row (or per narration sentence when there is no table), timed"""
    import re
    words = tl.get('words') or []
    toks = [re.sub(r"[^a-z0-9']", '', w['w'].lower()) for w in words]
    out = []
    musts = tl.get('musts') or []
    rows = ch.get('show') or [{'say': s} for _, _, s in showgate.narration_sentences(ch.get('narration', ''))[1]]
    cur = 0
    for r in rows:
        seq = [re.sub(r"[^a-z0-9']", '', w.lower()) for w in r['say'].split()[:6]]
        seq = [s for s in seq if s]
        hit = None
        for i in range(cur, len(toks) - len(seq) + 1):
            if toks[i:i + len(seq)] == seq:
                hit = i; break
        if hit is None:
            continue
        n = len([w for w in r['say'].split() if re.sub(r"[^a-z0-9']", '', w.lower())])
        a, b = words[hit]['s'], words[min(len(words) - 1, hit + max(1, n) - 1)]['e']
        cur = hit + 1
        # a must belongs to its own row (c02 2026-12-09: "Push" starts where "seven." ends, and the 0.05 s slack put it on
        # the Breakfast line too)
        # long_rows (pipeline 3, found in the workflow review): a must stores its line cut to 80 characters, so a row longer than
        # that lost every must here (no board check, no question). Older chapters keep the old matching (reviews stay valid).
        key = r['say'][:80] if long_rows else r['say']
        mm = [m for m in musts if a - 0.05 <= m['t'] <= b + 0.05 and m.get('line', key) == key]
        out.append((a + 0.6 * (b - a), r['say'], mm))
    return out


# musts that code proves at the board moment (stagecheck board*: probeMust + head size + crops), so the reviewer is not
# asked about them (owner 2026-12-08 "optimise 3": "is the school visible" on a hall still has no answer)
CODE_PROVEN = ('set', 'cast', 'overlay')
# a still cannot show motion (owner 2026-12-08 root-cause review: a flicker, a fade, a swing, a run came back "unsure"
# every round). Lines whose musts or words are motion get a 3-frame strip (before / at / after) in
# build/board_<cid>_motion.jpg, and their questions say to judge them from the strip.
MOTION_POSES = {'walk', 'run', 'fall', 'fallFwd', 'trip', 'push', 'shove', 'punch', 'jump', 'wave', 'catch', 'reach',
                'throw', 'sneak', 'dance', 'shiver', 'celebrate', 'climb', 'float', 'fly', 'give', 'strain', 'twistCap', 'tow', 'towed'}
MOTION_WORDS = (r'\b(flicker|fade|swing|sway|snap|run|ran|rush|fall|fell|drop|tip|spin|roll|slide|slid|shake|wobble|crash|'
                r'collapse|grow|shrink|climb|jump|throw|groan|creak|flash|blink|burst|drag|lift|pull|push|shove|trip)\w*')


def is_motion(say, mm):
    import re
    if any(m.get('kind') in ('anim', 'fx') or (m.get('kind') == 'act' and m.get('what') in MOTION_POSES) for m in mm):
        return True
    return bool(re.search(MOTION_WORDS, say.lower()))
def motion_changes(tl, t, before=0.7, after=1.5):
    """does anything MOVE around chapter time t? (2026-12-08 robustness: motion lines whose before/at/after frames were
    identical were only found by the board reviewer). From the timeline data, no rendering: a pose change, a walk (path
    point), a contact, a door, a prop / set item / fx / bubble / counter event inside [t - before, t + after]."""
    for s in tl.get('shots') or []:
        if not (s['start'] <= t < s['end']):
            continue
        a, b = t - s['start'] - before, t - s['start'] + after
        inw = lambda x: isinstance(x, (int, float)) and a <= x <= b
        for ac in s.get('actors') or []:
            P = ac.get('poses') or []
            if any(inw(p.get('t')) and (k == 0 or p.get('pose') != P[k - 1].get('pose')) for k, p in enumerate(P)):
                return True
            pts = ac.get('path') or []
            if any(inw(q.get('t')) and k and (q['x'], q['y']) != (pts[k - 1]['x'], pts[k - 1]['y']) for k, q in enumerate(pts)):
                return True
            if any(inw(c.get('t')) for key in ('contacts', 'doors') for c in ac.get(key) or []):
                return True
        evs = list(s.get('fx') or []) + list(s.get('bubbles') or []) + list(s.get('props') or []) +             [o for o in s.get('overlays') or [] if o.get('type') == 'counter'] +             [i for i in ((s.get('set') or {}).get('items') or []) if isinstance(i, dict) and i.get('anim')]
        for e in evs:   # an event counts while it RUNS: [t, t + dur] overlapping the window (a lift that started earlier)
            an = e.get('anim')
            ts = [e.get('t')] + ([an.get('t')] if isinstance(an, dict) else []) + [k.get('t') for k in (e.get('keys') or []) if isinstance(k, dict)]
            d = e.get('dur') or (an.get('dur') if isinstance(an, dict) else 0) or 0
            if any(isinstance(x, (int, float)) and x <= b and x + d >= a for x in ts):
                return True
        return False
    return True


FIXED_QS = ['Does the picture show what the line says, at this moment (not just people standing)?',
            'Does everyone look physically right: nobody floating or sitting on nothing, nobody inside a wall, a piece of '
            'furniture or another person, nothing covering a main character’s face? (Anyone cut by a frame edge is FINE: '
            'that is framing, not an error; owner 2026-12-09.)',
            'Do faces read as the right emotion (nothing creepy or wrong)?']
# the question before 2026-12-09 failed edge cuts, which the owner allows: a review answered under it still carries
OLD_QS = {'Does everyone look physically right: nobody floating or sitting on nothing, nobody cut by the SIDE or TOP edge? '
          '(Legs cut by the bottom edge in a medium or close shot are fine.)': FIXED_QS[1]}
# config/allowed.json: KINDS of imperfection the owner accepts in every chapter of every episode (owner 2026-12-09, "make
# it generic"). An owner "keep" is written here as a kind ("a small on-screen label that is still readable"), never as
# one chapter's frame, so the reviewer stops asking it in the next chapter and the next episode.
ALLOWED = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'config', 'allowed.json')


def allowed():
    try:
        return [x['rule'] if isinstance(x, dict) else str(x) for x in json.load(open(ALLOWED, encoding='utf-8'))]
    except (OSError, ValueError, KeyError, TypeError):
        return []


# one thing asked once per line (what-if-bunker c04 "You grow.": the age-19 look was asked for 'You' and for 'grow'; one
# miss came back as several "no"s). Same target, same question -> one question naming every word.
_MQ = re.compile(r"^Is (.+?) \((['\"].*['\"])\) (clearly visible and readable|there in the picture \(set dressing: it may be small\))\?$")


def merge_questions(L):
    out, seen = [], {}
    for q in L['questions']:
        m = _MQ.match(q)
        if not m:
            out.append(q)
            continue
        k = (m.group(1), m.group(3))
        if k in seen:
            seen[k][1].append(m.group(2))
            seen[k][2].append(q)
        else:
            seen[k] = [len(out), [m.group(2)], [q]]
            out.append(q)
    merged = {}
    for (tgt, tail), (i, words, qs) in seen.items():
        if len(qs) > 1:
            out[i] = f'Is {tgt} ({", ".join(words)}) {tail}?'
            merged[out[i]] = qs
    L['questions'] = out
    if merged:
        L['merged'] = merged   # a review answered before the merge still carries: it answered every part


def still_hash(png):
    """a small perceptual hash of a board still: unchanged staging gives the same hash even if encoding noise differs"""
    from PIL import Image
    im = Image.open(png).convert('L').resize((48, 27))
    return hashlib.sha256(bytes(v // 8 for v in im.getdata())).hexdigest()[:16]


def todo_lines(ep_dir, EP, cid, lines, tl=None, strict=None, tagged=None):
    """the board todo's lines with their questions. Pure (reads, writes nothing): scripts/tests/test_questions.py rebuilds
    every reviewed chapter with it. A strict chapter (cards.strict) gets the plain-English set (strict_questions); every
    other chapter keeps exactly the questions it was reviewed under (a carried answer carries only for the same text)."""
    if strict is None:
        strict = cards.strict(ep_dir, EP, cid)
    if strict:
        ch = next((c for c in EP.get('chapters') or [] if c.get('id') == cid), {})
        reads, names = cards.reviewer_reads(ch), cast_names(EP)
        out = []
        for i, (t, say, mm) in enumerate(lines):
            mot = is_motion(say, mm)
            qt = two_questions(cid, mot, reads.get(say))
            if tagged is not None:
                tagged.append(qt)
            if EP.get('reviewSound'):
                # the line's own span, from its first spoken word to the next line's first word (2026-12-13: the still time
                # was used, so each line was asked about the next line's sounds and place)
                t0 = line_start(tl, t, say)
                nt = line_start(tl, lines[i + 1][0], lines[i + 1][1]) if i + 1 < len(lines) else t + 4.0
                qt.append((sound_q(tl, t0, nt), {'sound', 'finish'}))
            out.append({'n': i + 1, 't': round(t, 2), 'say': say, **({'motion': True} if mot else {}), 'questions': [q for q, _ in qt]})
        return out
    out = [{'n': i + 1, 't': round(t, 2), 'say': say, **({'motion': True} if is_motion(say, mm) else {}),
            'questions': [f'Is {m["target"]} ({m["word"]!r}) clearly visible and readable?' for m in mm if m.get('kind') not in CODE_PROVEN] + FIXED_QS}
           for i, (t, say, mm) in enumerate(lines)]
    if pipeline(EP) >= 2:   # pipeline fix 6: questions made from the line itself, not only "does it look right"
        for L, (t, say, mm) in zip(out, lines):
            L['questions'][0:0] = specific_questions(say, mm)
    for L in out:
        if L.get('motion'):
            L['questions'][-3] = motion_q(cid)
    if cards.p3(ep_dir, EP, cid):   # pipeline 3: the card's "reads" is the question; a key thing must read, set dressing only be there
        ch = next((c for c in EP.get('chapters') or [] if c.get('id') == cid), {})
        reads = cards.reviewer_reads(ch)
        for L, (t, say, mm) in zip(out, lines):
            Q = L['questions']
            if reads.get(say):   # replaces the generic "does it show the line" (a motion line keeps its strip question too)
                rq = reads_q(reads[say])
                if FIXED_QS[0] in Q:
                    Q[Q.index(FIXED_QS[0])] = rq
                else:
                    Q.insert(0, rq)
            for m in mm:
                if m.get('kind') in ('prop', 'item') and not m.get('key'):
                    q = f'Is {m["target"]} ({m["word"]!r}) clearly visible and readable?'
                    if q in Q:
                        Q[Q.index(q)] = f'Is {m["target"]} ({m["word"]!r}) there in the picture (set dressing: it may be small)?'
    for L in out:
        merge_questions(L)
    return out


def motion_q(cid):
    return ('Does the MOTION STRIP for this line (before / at / after, in board_' + cid + '_motion.jpg) show '
            'what the line says happening (judge the movement from the strip, not the single still)?')


def reads_q(reads):
    return f'A stranger must understand: "{reads}". Does the picture make that clear (not just people standing)?'


# ---- strict chapters (2026-12-09 question review, 1,807 questions measured): code proves, the reviewer judges meaning.
# One question per distinct thing (never per word, words never in the question), plain English, cast display names.
# Presence / size / position of props and items is proven by stagecheck (probeMust, boardmust, boardkey): never asked.
CATCH_ALL = ('Does everything look right: no face wrong for the moment (creepy, smug, sleepy), no body broken or inside '
             'something (a wall, furniture, another person), nobody sitting on nothing? (Anyone cut by a frame edge is FINE: '
             'that is framing, not an error.)')
POSE_WORDS = {'climb': 'climbing', 'walk': 'walking', 'run': 'running', 'phone': 'on the phone', 'shock': 'jolting back in shock',
              'tow': 'towing', 'towed': 'being towed', 'bark': 'barking', 'talk': 'talking', 'write': 'writing',
              'laugh': 'laughing', 'pushup': 'doing push-ups', 'push': 'pushing', 'reach': 'reaching out',
              'lookUp': 'looking up', 'sitTalk': 'sitting and talking', 'hold': 'holding something', 'sit': 'sitting',
              'scratch': 'scratching or pawing at something', 'shiver': 'shaking', 'carry': 'carrying or dragging', 'crouch': 'crouching',
              'lie': 'lying down', 'trip': 'tripping', 'fall': 'falling', 'fallFwd': 'falling forward', 'lieFwd': 'lying face down',
              'think': 'thinking', 'sitThink': 'sitting, thinking', 'shrug': 'shrugging', 'sneeze': 'sneezing',
              'pointUp': 'pointing up', 'point': 'pointing', 'strain': 'straining hard', 'give': 'handing something over',
              'sad': 'slumped, sad', 'power': 'in a power pose', 'lean': 'leaning', 'catch': 'catching',
              'punch': 'punching', 'wave': 'waving', 'shove': 'shoving', 'celebrate': 'celebrating', 'jump': 'jumping',
              'sneak': 'sneaking', 'dance': 'dancing', 'float': 'floating', 'fly': 'flying', 'type': 'typing', 'cry': 'crying',
              'facepalm': 'face-palming', 'hug': 'hugging', 'pull': 'pulling', 'lift': 'lifting', 'shake': 'shaking',
              'idle': 'standing', 'stand': 'standing', 'arms_crossed': 'standing with arms crossed', 'kneel': 'kneeling',
              'take': 'taking something', 'grab': 'grabbing something', 'slide': 'sliding something across', 'limp': 'limping', 'ride': 'riding',
              'wag': 'wagging', 'strain2': 'straining', 'twistCap': 'trying to twist the cap off', 'talkhands': 'talking with the hands'}
FACE_WORDS = {'scared': 'scared', 'shock': 'shocked', 'confused': 'confused', 'neutral': 'calm', 'angry': 'angry',
              'suspicious': 'suspicious', 'think': 'thoughtful', 'sleepy': 'sleepy', 'determined': 'determined', 'sad': 'sad',
              'laugh': 'laughing', 'grin': 'grinning', 'happy': 'happy', 'cry': 'crying', 'smug': 'smug', 'worried': 'worried', 'savour': 'eyes shut, smiling'}
_FRONT = {'spare', 'old', 'new', 'big', 'small', 'inner', 'outer', 'dead', 'open', 'broken'}
_DROP = {'leaf', 'l', 'r'}
WEAR = ('suit', 'knit', 'coat', 'jacket', 'helmet', 'costume', 'uniform', 'hoodie', 'pyjamas', 'jumper', 'dress', 'gloves')


def plain(code):
    """hatchWheel -> hatch wheel, suitSpare -> spare suit, lamp4.2 -> lamp, innerDoorLeaf -> inner door, age25 -> age 25"""
    code = re.sub(r'\d+\.\d+$', '', str(code))
    ws = [w.lower() for w in re.findall(r'[A-Z]?[a-z]+|[A-Z]+(?![a-z])|\d+', code)]
    ws = [w for w in ws if w not in _DROP] or ws
    if len(ws) == 2 and ws[1] in _FRONT:
        ws = ws[::-1]
    return ' '.join(ws)


def cast_names(EP):
    """cast key -> the name the viewer knows (cast "name"; pike is shown as Mike); "you" -> the cast member with
    "isYou", else "the main character" """
    names = {}
    for k, c in (EP.get('cast') or {}).items():
        nm = (c or {}).get('name') if isinstance(c, dict) else None
        nm = nm or plain(k)
        names[k] = nm if (nm[:1].isupper() or nm[-1:].isdigit()) else 'the ' + nm
    hero = next((k for k, c in (EP.get('cast') or {}).items() if isinstance(c, dict) and c.get('isYou')), None)
    names['you'] = names[hero] if hero else 'the main character'
    return names


def _name(names, who):
    if names.get(who):
        return names[who]
    w = plain(who) if who else ''
    return 'someone' if not w else (w if w[-1:].isdigit() else 'the ' + w)


def _poss(nm):
    return nm + ("'" if nm.endswith('s') else "'s")


def pose_words(pose):
    parts = list(dict.fromkeys(p for p in str(pose).split('|') if p))
    ph = list(dict.fromkeys(POSE_WORDS.get(p) or plain(p) for p in parts))
    return ', then '.join(ph)


def look_q(nm, what):
    key, _, val = str(what).partition('=')
    if key == 'look':
        w = plain(val)
        m = re.fullmatch(r'age (\d+)', w)
        if m:
            return f'Does {nm} look about {m.group(1)} years old?'
        m = re.fullmatch(r'year (\d+)', w)
        if m:
            return f'Does {nm} look the age of a Year {m.group(1)} student?'
        if w.split()[-1:] and w.split()[-1] in WEAR:
            return f'Is {nm} wearing the {w}?'
        return f'Does {nm} look right for "{w}"?'
    if val in ('true', ''):
        return f'Can you tell {nm} has the {plain(key)}?'
    return f'Does {nm} have the {plain(val)} {plain(key)}?'


def _a(w):
    return ('an ' if w[:1].lower() in 'aeiou' else 'a ') + w


def bubble_words(what, names):
    w = re.sub(r'\s*\([^)]*\)', '', str(what)).strip()
    for k, nm in names.items():
        if k != 'you':
            w = re.sub(r'\b' + re.escape(k) + r'\b', nm, w)
    return w if ' ' in w or w.isupper() else plain(w)


def room_time_at(tl, t):
    """the room.json "time" of the room on screen at chapter time t ('any' = windowless), or None"""
    for s in (tl or {}).get('shots') or []:
        if s['start'] <= t < (s.get('end') or 1e9):
            room = continuity.room_of(s)
            return continuity.room_time(ROOMS, room) if room else None
    return None


ROOMS = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(continuity.__file__)))), 'assets', 'library', 'rooms')


def _plain_sound(name):
    """a sound file name in plain words for the reviewer: footstep_concrete_003 -> footstep concrete"""
    n = re.sub(r'^(owlish_home_202_|antum_|kresiek_|looneybits_|supergeek_)', '', str(name).lower())
    n = re.sub(r'(_\d+|\d+)$', '', n).replace('_', ' ').strip()
    return re.sub(r'\b(\w+) \1\b', r'\1', n)


def line_start(tl, t, say):
    """when a narration line starts: the last spoken word before the still time t that matches the line's first word"""
    norm = lambda x: re.sub(r"[^a-z0-9']", '', str(x).lower())
    first = norm((str(say).split() or [''])[0])
    best = None
    for w in (tl or {}).get('words') or []:
        if w.get('who'):
            continue
        if float(w['s']) <= t + 0.01 and norm(w.get('w')) == first:
            best = float(w['s'])
    return best if best is not None else t


def sound_q(tl, t0, t1):
    """owner 2026-12-13 (weakest draft 2: no whistle, no fire, a paper sound on a roof crash, a boy still lying after he
    crawls out): the board review also reads what is HEARD under each line, and checks that every action finishes on
    screen. The reviewer cannot hear, so it gets the list of sounds that play from this line to the next."""
    heard, bed = [], None
    for s in (tl or {}).get('shots') or []:
        if s.get('start', 0) < t1 and s.get('end', 0) > t0:
            bed = bed or s.get('ambience')
            for c in s.get('sfx') or []:
                at = s['start'] + float(c.get('t', 0) or 0)
                if t0 - 0.3 <= at < t1 and c.get('name'):
                    w = _plain_sound(c['name'])
                    if w not in heard:
                        heard.append(w)
    return ('SOUND AND FINISH: from this line to the next the viewer hears: ' + (', '.join(heard) or 'no sound') +
            '; the place sound is ' + (_plain_sound(bed) if bed else 'none') + '. Is every action, every said sound and the place '
            'heard with a fitting sound, nothing heard that does not fit, and does every action finish on screen: someone who '
            'leaves goes out of frame, what tips or is lifted comes back down or is put down, hands touch what they lift or push?')


def two_questions(cid, motion, reads):
    """owner 2026-12-09 time review: one review, two questions. (1) is the thing the line is about there and happening (the
    card's reads; a motion line is judged from the strip), (2) is anything broken. Everything else is proven by code or seen
    by the owner at the draft (28 reviewer runs gave ~400 "no"s for ~26 real problems in bunker c01-c06)."""
    q1 = reads_q(reads) if reads else FIXED_QS[0]
    if motion:
        q1 += f' Judge the action from the MOTION STRIP (before / at / after, in board_{cid}_motion.jpg).'
    return [(q1, {'reads'}), (CATCH_ALL, {'body', 'face'})]


def strict_questions(say, mm, names, room_t, cid, motion, reads):
    """-> [(question, {targets it covers})]; the first is the line's meaning (card reads, or the motion strip, or "does the
    picture show the line"), the last the one catch-all"""
    out = []

    def add(q, tg):
        for q0, t0 in out:
            if q0 == q:
                t0 |= set(tg); return
        out.append((q, set(tg)))
    mot_t = {m['target'] for m in mm if m.get('kind') in ('anim', 'fx') or (m.get('kind') == 'act' and str(m.get('what', '')).split('|')[0] in MOTION_POSES)}
    if reads:
        add(reads_q(reads), {'reads'})
    elif not motion:
        add(FIXED_QS[0], {'reads'})
    if motion:   # a motion line without a card: the strip question is its meaning question too
        add(motion_q(cid), {'motion'} | mot_t | (set() if reads else {'reads'}))
    when, word = continuity.said_time([{'w': w, 's': 0} for w in say.split()], -1, 1)
    if when:
        if room_t == 'any':   # a windowless room (c06 2026-12-09: "no: no dark window" in a bunker)
            look = {'day': 'is the room lit normally (not darkened)?', 'dusk': 'is the room a little dimmer than in day shots?',
                    'night': 'is the room darker / night-tinted compared with day shots?'}[when]
            add(f'The line says "{word}": {look}', {'light'})
        else:
            look = {'day': 'daylight (bright window, day light)', 'dusk': 'evening light', 'night': 'night (dark window, lamps)'}[when]
            add(f'The line says "{word}": is the room lit for {look}?', {'light'})
    for m in mm:
        k, who, what = m.get('kind'), m.get('who') or '', m.get('what') or ''
        if k in CODE_PROVEN or k in ('anim', 'fx'):   # anim / fx: judged from the motion strip
            continue
        nm = _name(names, who)
        if k == 'act' and who:
            parts = str(what).split('|')
            if any(p in CONTACT_POSES for p in parts):
                q = f'Is {nm} clearly {pose_words(what)}, with the hand (or foot) actually touching what the line says (no gap)?'
            else:
                q = f'Is {nm} clearly {pose_words(what)}?'
        elif k == 'face' and who:
            q = f'Does {_poss(nm)} face read as {FACE_WORDS.get(what) or plain(what)}?'
        elif k == 'look' and who:
            q = look_q(nm, what)
        elif k in ('prop', 'item'):
            if not m.get('key'):   # set dressing: there, in frame, the right size: stagecheck proves it
                continue
            q = f'Can you tell it is {_a(plain(what))}?'
        elif k == 'bubble':
            bw = bubble_words(what, names)
            q = (f'Does the thought/memory bubble clearly show "{bw}"?' if bw.isupper() else
                 f'Does the thought/memory bubble clearly show {_a(bw)}?' if ' ' not in bw else f'Does the thought/memory bubble clearly show: {bw}?')
        else:
            continue
        add(q, {m['target']})
    add(CATCH_ALL, {'face', 'body'})
    return out


def board_todo(ep_dir, cid, tl_path, lines, stills=None):
    os.makedirs(os.path.join(ep_dir, 'review'), exist_ok=True)
    tp = os.path.join(ep_dir, 'review', f'{cid}.board.todo.json')
    rp = os.path.join(ep_dir, 'review', f'{cid}.board.json')
    try:
        _EP = json.load(open(os.path.join(ep_dir, 'episode.json'), encoding='utf-8'))
    except (OSError, ValueError):
        _EP = {}
    try:
        _TL = json.load(open(tl_path, encoding='utf-8'))
    except (OSError, ValueError):
        _TL = {}
    todo = {'chapter': cid, 'timeline': tl_hash(tl_path), 'lines': todo_lines(ep_dir, _EP, cid, lines, _TL)}
    P3 = cards.p3(ep_dir, _EP, cid)
    if P3:
        pp = os.path.join(ep_dir, 'review', f'{cid}.precedents.json')
        if os.path.exists(pp):
            todo['precedents'] = json.load(open(pp, encoding='utf-8'))
    al = allowed()
    if al:
        todo['precedents'] = [f'Allowed in every episode (owner): {x}' for x in al] + list(todo.get('precedents') or [])
    if stills:
        for L, png in zip(todo['lines'], stills):
            if os.path.exists(png):
                L['still'] = still_hash(png)
    # optimise 2: a line whose still, words and questions did not change keeps its passed review; only changed lines go
    # back to a reviewer. Needs the old todo and the old review to belong together (same timeline hash).
    if P3 and _EP.get('reviewReset'):   # a new review round the owner asked for (episode "reviewReset": "<date + owner words>")
        rp_ = os.path.join(ep_dir, 'review', f'{cid}.rounds.json')
        R_ = json.load(open(rp_, encoding='utf-8')) if os.path.exists(rp_) else {'reviews': 0, 'last': None}
        if R_.get('reset') != _EP['reviewReset']:
            R_.update({'reviews': 0, 'last': None, 'reset': _EP['reviewReset']}); json.dump(R_, open(rp_, 'w', encoding='utf-8'), indent=1)
            print(f'  {cid}: new review round ({_EP["reviewReset"]})')
    if P3:   # count first: the carry step below rewrites review/<cid>.board.json (c04/c05 2026-12-09: 2 reviews counted as 0)
        count_review(ep_dir, cid)
        if at_cap(ep_dir, cid):   # one review done: no second review, no owner stop. Its open "no"s go on the draft list
            todo['round_cap'] = True
            todo['open_after'] = open_after_review(ep_dir, cid, _EP)
            print(f'  {cid}: one review done: no second review ({len(todo["open_after"])} open "no"). Fix every "no" whose '
                  f'picture does not show the line, and write review/{cid}.fixes.json {{"<line>": "fixed: what changed" | '
                  f'"cant: why"}}; face/body "no"s may wait. All go on the final list, checked before the draft (gate 5).')
            json.dump(todo, open(tp, 'w', encoding='utf-8'), indent=1)
            return todo
    carried = []
    try:
        OT, OR = json.load(open(tp, encoding='utf-8')), json.load(open(rp, encoding='utf-8'))
        if OT.get('timeline') == OR.get('timeline'):
            old = {}
            got = {l.get('n'): l for l in OR.get('lines') or []}
            try:   # a line the owner accepted in episode.json ("waive", gate "board") keeps its review too
                EP = json.load(open(os.path.join(ep_dir, 'episode.json'), encoding='utf-8'))
            except (OSError, ValueError):
                EP = {}
            for L in OT['lines']:
                r = got.get(L['n'])
                if L.get('still') and r and (board_waiver(EP, cid, L['say']) or all(x.get('a') in ('yes', 'unsure') or len(x.get('owner') or '') >= 4 for x in r.get('answers') or [])):
                    old[(L['still'], L['say'])] = r
            for L in todo['lines']:
                r = old.get((L.get('still'), L['say']))
                got = {OLD_QS.get(x.get('q'), x.get('q')) for x in r.get('answers') or []} if r else set()
                if r and all(q in got or all(c in got for c in (L.get('merged') or {}).get(q, [None])) for q in L['questions']):
                    carried.append(dict(r, n=L['n'], carried=True))
    except (OSError, ValueError, KeyError):
        pass
    if carried:
        todo['review_only'] = [L['n'] for L in todo['lines'] if L['n'] not in {c['n'] for c in carried}]
        json.dump({'timeline': todo['timeline'], 'reviewer': 'carried from the last passed review (unchanged stills)',
                   'lines': carried}, open(rp, 'w', encoding='utf-8'), indent=1)
        print(f'  {cid}: {len(carried)} unchanged lines keep their passed review; review only lines {todo["review_only"]} '
              f'(add them to review/{cid}.board.json, keep the carried ones)')
    if P3:
        rounds(ep_dir, cid, todo)
    json.dump(todo, open(tp, 'w', encoding='utf-8'), indent=1)
    return todo


ROUND_CAP = 1   # owner 2026-12-09 time review: one review per chapter; the builder fixes its "no"s, which then go on the draft list


def at_cap(ep_dir, cid):
    p = os.path.join(ep_dir, 'review', f'{cid}.rounds.json')
    try:
        return json.load(open(p, encoding='utf-8')).get('reviews', 0) >= ROUND_CAP
    except (OSError, ValueError):
        return False


def open_after_review(ep_dir, cid, EP):
    """the "no"s of the last review, as lines for the draft list (kept from the first capped todo, so a later board run
    does not lose them)"""
    try:
        OT = json.load(open(os.path.join(ep_dir, 'review', f'{cid}.board.todo.json'), encoding='utf-8'))
    except (OSError, ValueError):
        OT = {}
    if OT.get('round_cap'):
        return OT.get('open_after') or []
    try:
        OR = json.load(open(os.path.join(ep_dir, 'review', f'{cid}.board.json'), encoding='utf-8'))
    except (OSError, ValueError):
        OR = {}
    got, out = {l.get('n'): l for l in OR.get('lines') or []}, []
    for L in OT.get('lines') or []:
        if board_waiver(EP, cid, L['say']):
            continue
        for x in (got.get(L['n']) or {}).get('answers') or []:
            if x.get('a') == 'no' and len(x.get('owner') or '') < 4:
                out.append(f'{cid} line {L["n"]} "{L["say"][:40]}": {x.get("q", "")[:60]} -> no ({x.get("note", "")})')
    return out


OLD_LABEL = ' [fixed by the builder after the one review; check it in the draft]'   # was false: nobody checked (2026-12-09)
SMALL_Q = 'Does everything look right'   # the face/body catch-all: a "no" here is small and may wait for the final list


def sort_after(ep_dir, cid, items):
    """owner 2026-12-09: sort the one review's "no"s. Small (face/body look) -> the final list as LEFT OVER. Every other "no"
    means the picture does not show what the line says: it must be fixed. The builder writes review/<cid>.fixes.json
    {"<line n>": "fixed: what changed" | "cant: why"}; fixed -> the final list as FIXED - VERIFY (a fresh reviewer checks it
    before the draft), cant -> the final list for the owner. No entry: gate 5 fails."""
    try:
        # utf-8-sig: a fixes file saved with a BOM (PowerShell / editors) was silently read as empty (crush c03 2026-12-14)
        F = {str(k): str(v).strip() for k, v in json.load(open(os.path.join(ep_dir, 'review', f'{cid}.fixes.json'), encoding='utf-8-sig')).items()}
    except (OSError, ValueError, AttributeError):
        F = {}
    probs, glance = [], []
    for s in items:
        s = s.replace(OLD_LABEL, '')
        m = re.match(r'\S+ line (\d+) ', s)
        n = m.group(1) if m else ''
        e = F.get(n, '')
        if SMALL_Q in s:
            glance.append('LEFT OVER: ' + s)
        elif e.lower().startswith('fixed:') and len(e) >= 12:
            glance.append(f'FIXED - VERIFY: {s} [builder: {e[6:].strip()}]')
        elif e.lower().startswith('fine:') and len(e) >= 12 and re.search(r'\d+(\.\d+)? s\b', e):   # owner 2026-12-21 ("right fine and just recheck in final review"): nothing changed, the still caught another moment; the second is named and a fresh reviewer checks it on the final list
            glance.append(f'FINE - RECHECK: {s} [builder, nothing changed: {e[5:].strip()}]')
        elif e.lower().startswith('cant:') and len(e) >= 12:
            glance.append(f"CAN'T FIX - OWNER: {s} [builder: {e[5:].strip()}]")
        else:
            probs.append(f'{s}  MUST FIX (the picture does not show what the line says): fix it, then write review/{cid}.fixes.json '
                         f'{{"{n}": "fixed: what changed"}}, "fine: <second> s, what is seen there" if nothing had to change, or "cant: why" if the rig cannot (it goes to the owner)')
    return probs, glance


def count_review(ep_dir, cid):
    """a review counts when board runs again after a reviewer answered the last todo: same timeline, and at least one
    line answered by a reviewer (not only lines carried from an earlier review)"""
    p = os.path.join(ep_dir, 'review', f'{cid}.rounds.json')
    R = json.load(open(p, encoding='utf-8')) if os.path.exists(p) else {'reviews': 0, 'last': None}
    try:
        OT = json.load(open(os.path.join(ep_dir, 'review', f'{cid}.board.todo.json'), encoding='utf-8'))
        OR = json.load(open(os.path.join(ep_dir, 'review', f'{cid}.board.json'), encoding='utf-8'))
        done = OT.get('timeline') == OR.get('timeline') and any(not l.get('carried') and l.get('answers') for l in OR.get('lines') or [])
        if done and OT.get('timeline') != R.get('last'):
            R['reviews'] += 1; R['last'] = OT.get('timeline')
    except (OSError, ValueError):
        pass
    json.dump(R, open(p, 'w', encoding='utf-8'), indent=1)


def rounds(ep_dir, cid, todo):
    """pipeline 3: the review number shown in the todo (one review per chapter: ROUND_CAP, at_cap in board_todo)"""
    p = os.path.join(ep_dir, 'review', f'{cid}.rounds.json')
    R = json.load(open(p, encoding='utf-8')) if os.path.exists(p) else {'reviews': 0, 'last': None}
    todo['round'] = R['reviews'] + 1


def owner_reset(ep_dir, cid, words):
    if len((words or '').strip()) < 2:
        raise SystemExit('give the owner’s words: board <ep> --chapter cXX --owner "<their words>"')
    p = os.path.join(ep_dir, 'review', f'{cid}.rounds.json')
    R = json.load(open(p, encoding='utf-8')) if os.path.exists(p) else {'reviews': 0, 'last': None}
    R.setdefault('owner', []).append({'words': words, 'after': R['reviews'], 'at': time.strftime('%Y-%m-%d %H:%M')})
    R['reviews'] = max(R.get('reviews', 0), ROUND_CAP)   # the owner answered: no more reviews; the fixes are checked in the draft
    try:   # the capped todo was never meant for a reviewer: it never counts as a review
        R['last'] = json.load(open(os.path.join(ep_dir, 'review', f'{cid}.board.todo.json'), encoding='utf-8')).get('timeline')
    except (OSError, ValueError):
        pass
    json.dump(R, open(p, 'w', encoding='utf-8'), indent=1)


CONTACT_POSES = {'trip', 'push', 'shove', 'catch', 'give', 'punch', 'reach', 'lean', 'pull', 'lift', 'hug', 'shake'}


def specific_questions(say, mm):
    """pipeline fix 6 (DSG / TIFA: one small yes/no question per fact the line states, generated from the breakdown):
    the light the line implies, every touch, every named prop, and who is doing what"""
    qs = []
    when, word = continuity.said_time([{'w': w, 's': 0} for w in say.split()], -1, 1)
    if when:
        look = {'day': 'daylight (bright window, day light)', 'dusk': 'evening light', 'night': 'night (dark window, lamps)'}[when]
        qs.append(f'The line says "{word}": is the room lit for {look}?')
    for m in mm:
        if m.get('kind') == 'act' and m.get('what') in CONTACT_POSES and m.get('who'):
            qs.append(f'Is {m["who"]} actually touching what they {m["what"]} (no gap between hand/foot and it)?')
        elif m.get('kind') == 'act' and m.get('who'):
            qs.append(f'Can you see that it is {m["who"]} who does "{m.get("word", m.get("what"))}"?')
        if m.get('kind') in ('prop', 'item'):
            qs.append(f'Is the {m.get("what", m.get("target"))} where the line puts it (not missing, not floating, not too small)?')
    return list(dict.fromkeys(qs))


def board_waiver(ep, cid, say):
    """episode "waive" {"gate": "board", "where": "c07", "text": "<part of the line>", "why": "<owner's words>"}: the owner
    accepted this line as it is, once, and it stays accepted through re-reviews (it does not live in the review file)"""
    for w in (ep or {}).get('waive') or []:
        if w.get('gate') == 'board' and (w.get('where') or '').split()[:1] == [cid] and (w.get('text') or '').lower() in say.lower()                 and len(w.get('why') or '') >= 4 and (w.get('text') or '').strip():
            return w['why']
    return None


def gate5(ep_dir, cid, tl_path):
    """review/<cid>.board.json: {"timeline": hash, "reviewer": "fresh agent", "lines": [{"n", "blind": "what I see before
    reading the line", "answers": [{"q", "a": "yes"|"no"|"unsure", "note"}]}]}. Render needs no "no" left: a "no" is fixed, or
    accepted by the owner ("owner" on the answer, or a "board" waiver in episode.json). "unsure" does not block: it goes on
    review/<cid>.glance.txt, the frames the owner glances at before delivery (owner 2026-12-08 root-cause review)."""
    # owner 2026-12-10 ("after I am satisfied I ask it to build the final, but it runs extra steps"): once the owner approved
    # the draft of exactly this timeline, their eyes on the moving draft replace the board review. No new boards, no
    # reviewer re-check before the final. The code gates (timeline, stagecheck, sound) still run.
    dl = os.path.join(ep_dir, 'review', 'draft.lock.json')
    if os.path.exists(dl):
        try:
            c_ = (json.load(open(dl, encoding='utf-8')).get('chapters') or {}).get(cid)
        except ValueError:
            c_ = None
        if c_ and c_.get('timeline') == tl_hash(tl_path):
            print(f'  {cid}: the owner approved the draft of this timeline ("{(c_.get("owner") or "")[:60]}"): no board review needed')
            record(ep_dir, 'gate5', cid, True, 'owner approved the draft')
            return True
    rp = os.path.join(ep_dir, 'review', f'{cid}.board.json')
    tp = os.path.join(ep_dir, 'review', f'{cid}.board.todo.json')
    probs, glance = [], []
    try:
        EP = json.load(open(os.path.join(ep_dir, 'episode.json'), encoding='utf-8'))
    except (OSError, ValueError):
        EP = {}
    if not os.path.exists(tp):
        probs.append(f'{cid}: no board yet: run  unbound.py board <ep> --chapter {cid}')
    elif not os.path.exists(rp):
        probs.append(f'{cid}: the board has not been reviewed: a fresh reviewer fills review/{cid}.board.json (SKILL.md gate 5)')
    else:
        R = json.load(open(rp, encoding='utf-8'))
        T = json.load(open(tp, encoding='utf-8'))
        if T.get('round_cap'):   # one review done: no second review. Its "no"s are sorted (owner 2026-12-09): must-fix / small
            p2, g2 = sort_after(ep_dir, cid, T.get('open_after') or [])
            probs += p2; glance += g2
            T = {'lines': []}
        hs = {tl_hash(tl_path), file_hash(tl_path)}   # file_hash: reviews written before 2026-12-08 keep counting
        if T['lines'] and (R.get('timeline') not in hs or T.get('timeline') not in hs):
            probs.append(f'{cid}: the board review is for an older timeline; run board again and review it again')
        got = {l.get('n'): l for l in R.get('lines') or []}
        for L in T['lines']:
            r = got.get(L['n'])
            if not r or not (r.get('blind') or '').strip():
                probs.append(f'{cid} line {L["n"]}: no review (blind description first, then the answers) "{L["say"][:50]}"'); continue
            ans = r.get('answers') or []
            if len(ans) < len(L['questions']):
                probs.append(f'{cid} line {L["n"]}: {len(ans)} of {len(L["questions"])} questions answered')
            wv = board_waiver(EP, cid, L['say'])
            for x in ans:
                if x.get('a') == 'yes' or len(x.get('owner') or '') >= 4:
                    continue
                msg = f'{cid} line {L["n"]} "{L["say"][:40]}": {x.get("q", "")[:60]} -> {x.get("a")} ({x.get("note", "")})'
                if wv:
                    print(f'  waived board {msg}  [owner: {wv}]')
                elif x.get('a') == 'unsure':
                    glance.append(msg)     # owner 2026-12-08: only a clear "no" blocks; unsure goes on the owner's glance list
                else:
                    probs.append(msg)
    for p in probs:
        print('  FAIL  board ', p)
    for g in glance:
        print('  GLANCE board', g)
    if glance:
        with open(os.path.join(ep_dir, 'review', f'{cid}.glance.txt'), 'w', encoding='utf-8') as f:
            f.write('Reviewer was unsure (the owner glances at these frames before delivery):' + chr(10) + chr(10).join(glance) + chr(10))
    record(ep_dir, 'gate5', cid, not probs, '; '.join(probs[:3]))
    return not probs


# ---------------------------------------------------------------- gate 6 helper: laugh over the bed
_MEAN = {}


def mean_db(path):
    if path in _MEAN:
        return _MEAN[path]
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af', 'volumedetect', '-f', 'null', '-'], capture_output=True, text=True)
    import re
    m = re.search(r'mean_volume:\s*(-?[\d.]+) dB', r.stderr)
    _MEAN[path] = float(m.group(1)) if m else None
    return _MEAN[path]


def laugh_levels(tl, lib, limit_db):
    """crowd laughs vs the murmur bed under them (owner 2026-12-08: "the crowd laugh is louder than the murmur").
    The bed sits at its ambienceDb (mean); a laugh at its file's mean + 20 log10(vol). -> problems"""
    import math
    out = []
    for i, s in enumerate(tl['shots']):
        bed = s.get('ambienceDb') if s.get('ambience') else None
        for x in s.get('sfx') or []:
            nm = str(x.get('name', ''))
            if not nm.startswith('crowd_laugh') or nm not in lib or bed is None:
                continue
            md = mean_db(lib[nm])
            if md is None:
                continue
            lv = md + 20 * math.log10(max(1e-3, float(x.get('vol', 1))))
            if lv - bed > limit_db:
                out.append(f'shot {i + 1} {s["start"] + float(x.get("t", 0)):.1f}s: crowd laugh "{nm}" sits {lv - bed:.0f} dB over the murmur bed '
                           f'(limit {limit_db:g} dB, episode "laughOverBedDb"): lower its vol to {10 ** ((bed + limit_db - md) / 20):.2f}')
    return out


def counter_sync(tl):
    """The power counter on screen agrees with the narrated number, AS it is said (owner 2026-12-08 board: the voice says
    "one point five" while the counter still reads 1.21). -> problems"""
    import re
    words = tl.get('words') or []
    out = []
    for i, s in enumerate(tl['shots']):
        for o in s.get('overlays') or []:
            if o.get('type') != 'counter' or o.get('to') is None:
                continue
            t0 = s['start'] + float(o.get('t', 0)) + float(o.get('delay', 0))
            t_full = t0 + float(o.get('dur', 1.6))
            near = [k for k, w in enumerate(words) if t0 - 3 <= w['s'] <= t0 + 4]
            best = None
            for k in near:
                for L in range(2, 7):
                    ws = [re.sub(r"[^a-z]", '', w['w'].lower()) for w in words[k:k + L]]
                    if 'point' not in ws and 'times' not in ws:
                        continue
                    ws2 = ws[:ws.index('times')] if 'times' in ws else ws
                    v = scriptgate.words_to_num(ws2)
                    if v is not None and (best is None or abs(words[k]['s'] - t0) < abs(best[1] - t0)):
                        best = (v, words[k]['s'], words[k + L - 1]['e'])
            if not best:
                continue
            v, ws_, we_ = best
            to = float(o['to'])
            if abs(to - v) / max(v, 1e-6) > 0.02:
                out.append(f'shot {i + 1} {t0:.1f}s: the counter shows {to:g} but the voice says {v:g}')
            elif t_full > we_ + 0.35:
                out.append(f'shot {i + 1} {t0:.1f}s: the counter reaches {to:g} at {t_full:.1f}s, {t_full - we_:.1f}s after the voice says it '
                           f'({we_:.1f}s): start it earlier or shorten "dur" so it lands with the word')
    return out


# ---------------------------------------------------------------- pipeline fix 9: the owner reviews a draft first
def glance_lines(ep_dir):
    out = []
    for f in sorted(glob_(os.path.join(ep_dir, 'review', 'c*.glance.txt'))):
        out += [l.strip() for l in open(f, encoding='utf-8') if l.strip() and not l.startswith('Reviewer was unsure')]
    return out


def glob_(p):
    import glob
    return glob.glob(p)


def draft_lock(ep_dir, ep, owner_words, chapters):
    """the owner watched the draft (half size, fast) and the glance list, and said yes: their words + every chapter's
    timeline hash. A final render of a chapter whose timeline changed since needs a new draft of it."""
    if len((owner_words or '').strip()) < 2:
        raise SystemExit('give the owner\'s words: draft <ep> --approve "<their words>"')
    p = os.path.join(ep_dir, 'review', 'draft.lock.json')
    L = json.load(open(p, encoding='utf-8')) if os.path.exists(p) else {'chapters': {}}
    for cid in chapters:
        tp = os.path.join(ep_dir, 'build', cid + '.timeline.json')
        if os.path.exists(tp):
            L['chapters'][cid] = {'timeline': tl_hash(tp), 'owner': owner_words, 'at': time.strftime('%Y-%m-%d %H:%M')}
    L['glance'] = hashlib.sha256('\n'.join(glance_lines(ep_dir)).encode()).hexdigest()[:16]
    os.makedirs(os.path.dirname(p), exist_ok=True)
    json.dump(L, open(p, 'w', encoding='utf-8'), indent=1)
    record(ep_dir, 'draft', 'episode', True, owner_words)


def draft_ok(ep_dir, ep, cid):
    """-> problem string or None (pipeline 2 only)"""
    if pipeline(ep) < 2:
        return None
    p = os.path.join(ep_dir, 'review', 'draft.lock.json')
    tp = os.path.join(ep_dir, 'build', cid + '.timeline.json')
    L = json.load(open(p, encoding='utf-8')) if os.path.exists(p) else {'chapters': {}}
    c = L['chapters'].get(cid)
    if not c:
        return f'{cid}: the owner has not seen a draft: render --preview, then  draft <ep>  and wait for their yes'
    if c['timeline'] != tl_hash(tp):
        return f'{cid}: the timeline changed after the owner\'s draft yes: show them the new draft of {cid}'
    return None


def glance_seen(ep_dir, ep):
    """pipeline fix 7: the reviewer's "unsure" frames reach the owner (2026-12-09: they never did)"""
    if pipeline(ep) < 2:
        return None
    p = os.path.join(ep_dir, 'review', 'draft.lock.json')
    L = json.load(open(p, encoding='utf-8')) if os.path.exists(p) else {}
    if glance_lines(ep_dir) and L.get('glance') != hashlib.sha256('\n'.join(glance_lines(ep_dir)).encode()).hexdigest()[:16]:
        return 'the owner has not seen the current glance list (the reviewer\'s "unsure" frames): it is shown with the draft'
    return None
