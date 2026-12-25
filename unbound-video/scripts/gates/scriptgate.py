"""GATE 1 - the script makes sense to a viewer (runs before voice, timeline and render; exit 1 = stop).

Code checks on the narration in episode.json (owner 2026-12-08, the laugh video: "how does this script make sense"):
  NAME      one short name per person: "Zara", "Mike", never "Zara Shah" (narration, dialogue and on-screen text)
  NONAME    a speaking cast member without a "name" in the cast (the checks below need it)
  LEADIN    a {who}"line" must be set up: the speaker is named (name, alias or he/she) in the ~30 words before it.
            Mum does not start a joke out of nowhere.
  WRITTEN   a note / letter / message / text is read, not spoken: a {who}"line" right after the narration mentions a
            written thing is that person TALKING. The narrator reads it, or it is shown on screen.
  COUNTER   the story's number (the power counter) follows its own rule. Every reading ("one point zero two",
            "three times stronger") is checked against the laughs narrated since the last reading:
              a crowd laughs but the number barely moves ("the whole corridor laughs" ... "one point zero one")
              the number rises with no laugh narrated in between
              the number rises far more or less than the stated rule gives (1% per laugh, compounding)
              the number falls with no cause stated (lose / drop / fade / wrong way)
            A rule example ("seventy laughs, and you're twice as strong") is checked against the rule itself.
  READ      a fresh-reader review exists for THIS script (review/script_read.json, hash-matched) and every problem in
            it is closed: "fixed" or "kept" (kept = the owner said keep it, with their words in "owner").
  LOCK      the owner approved THIS script (review/script.lock.json, written by `unbound.py gate1 --approve` only after
            the owner's yes). If the narration changes after that, every later step refuses to run.

Waivers: episode.json "waive": [{"gate": "LEADIN", "where": "c01", "text": "Somebody do something", "why": "..."}]
A waiver needs the owner's reason in "why" (8+ characters); every waiver is printed so the owner sees it.
"""
import hashlib
import json
import os
import re
import sys

SENT = re.compile(r'(?<=[.!?])\s+(?=[A-Z"{])')
QUOTE = re.compile(r'(\{(\w+)\})?"([^"]+)"')
WRITTEN = re.compile(r"\b(note|notes|letter|message|text|card|sign|written|writes|wrote|post-it|postcard)\b", re.I)
LAUGH = re.compile(r"\b(laugh|laughs|laughed|laughing|giggle|giggles|giggled|cracks? up)\b", re.I)
NEG = re.compile(r"\b(not|n't|nobody|no one|never|none|stops?|won't|without|except|doesn't|don't|didn't|isn't)\b", re.I)
HYPO = re.compile(r"\b(if|would|could|imagine|what if|whenever|every time|each time|every laugh|they laugh at people|people don't)\b", re.I)
GROUP = re.compile(r"\b(whole|everyone|everybody|crowd|hall|all|class|school|people|they)\b", re.I)
DECAY = re.compile(r"\b(lose|loses|losing|drop|drops|dropping|fade|fades|faded|fading|wrong way|goes down|going down|shrinks?|slips?|slipped|slipping|drains?|drained|draining)\b", re.I)
ONE_PCT = 1.01

UNITS = {w: i for i, w in enumerate('zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen '
                                    'sixteen seventeen eighteen nineteen'.split())}
TENS = {w: 10 * i for i, w in enumerate('_ _ twenty thirty forty fifty sixty seventy eighty ninety'.split()) if w != '_'}


def words_to_num(ws):
    """['one','hundred','and','forty','four'] -> 144; ['one','point','zero','two'] -> 1.02; None if not a number."""
    ws = [w.lower().strip(",.!?") for w in ws if w]
    if not ws:
        return None
    if 'point' in ws:
        i = ws.index('point')
        whole = words_to_num(ws[:i])
        dec = ''.join(str(UNITS[w]) for w in ws[i + 1:] if w in UNITS and UNITS[w] < 10)
        return None if whole is None or not dec else float(f'{int(whole)}.{dec}')
    total, cur, seen = 0, 0, False
    for w in ws:
        if re.fullmatch(r'\d+(\.\d+)?', w):
            cur += float(w); seen = True
        elif w in UNITS:
            cur += UNITS[w]; seen = True
        elif w in TENS:
            cur += TENS[w]; seen = True
        elif w == 'hundred':
            cur = max(cur, 1) * 100; seen = True
        elif w == 'thousand':
            total += max(cur, 1) * 1000; cur = 0; seen = True
        elif w in ('and', 'a') and seen:
            continue
        else:
            return None
    return total + cur if seen else None


NUMW = r"(?:\d+(?:\.\d+)?|zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|" \
       r"seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|and|a|point)"
NUMRUN = re.compile(r"\b(" + NUMW + r"(?:[\s-]+" + NUMW + r")*)\b", re.I)


def numbers_in(s):
    out = []
    for m in NUMRUN.finditer(s):
        ws = re.split(r'[\s-]+', m.group(1).strip())
        while ws and ws[0].lower() in ('and', 'a', 'point'):
            ws = ws[1:]
        while ws and ws[-1].lower() in ('and', 'a', 'point'):
            ws = ws[:-1]
        v = words_to_num(ws)
        if v is not None:
            out.append((v, m.start(), m.end(), ' '.join(ws)))
    return out


_NLP = None


class _Span:
    def __init__(self, a, b):
        self.a, self.b = a, b

    def start(self):
        return self.a

    def end(self):
        return self.b


def laugh_verb(s):
    """the first finite 'laugh' VERB in a sentence (not the noun "real laughs", not "to laugh" / "don't laugh" base forms)"""
    global _NLP
    if not LAUGH.search(s):
        return None
    if _NLP is None:
        import spacy
        _NLP = spacy.load('en_core_web_sm', disable=['ner'])
    doc = _NLP(s)
    for t in doc:
        # spaCy reads "the whole corridor laughs" as a plural noun: a noun subject right before it makes it the verb
        nounverb = t.tag_ == 'NNS' and t.i > 0 and (doc[t.i - 1].pos_ in ('NOUN', 'PROPN') or doc[t.i - 1].dep_ == 'compound') and doc[t.i - 1].tag_ != 'NNS'
        if t.lower_.startswith(('laugh', 'giggl')) and (t.pos_ in ('VERB', 'AUX') and t.tag_ != 'VB' or nounverb):
            if t.dep_ in ('amod', 'acl') and t.head.lemma_ in ('time', 'thing'):
                continue
            if any(c.lower_ in ('likely', 'than') for c in t.head.subtree) and t.dep_ == 'xcomp':
                continue
            return _Span(t.idx, t.idx + len(t.text))
    return None


def segments(narr):
    """narration -> [(kind, who, text)] with kind 'narr' | 'quote' (who None = 'you' / narrator voice in quotes)."""
    narr = re.sub(r'\{pause[^}]*\}', ' ', narr)
    out, pos = [], 0
    for m in QUOTE.finditer(narr):
        if m.start() > pos:
            out.append(('narr', None, narr[pos:m.start()]))
        out.append(('quote', m.group(2), m.group(3)))
        pos = m.end()
    if pos < len(narr):
        out.append(('narr', None, narr[pos:]))
    return out


def sentences(text):
    return [s.strip() for s in SENT.split(text.replace('\n', ' ')) if s.strip()]


def cast_names(cast):
    """who -> (short name, [aliases], pronoun regex)"""
    out = {}
    for who, c in (cast or {}).items():
        c = c or {}
        nm = c.get('name')
        al = [a for a in ([nm] if nm else []) + list(c.get('aliases') or [])]
        g = (c.get('group') or '').lower()
        pron = r"\b(she|her|hers)\b" if g in ('girl', 'woman', 'female') or who == 'mum' else r"\b(he|him|his)\b"
        if who == 'pike':   # the hero is the narration's "you" (2026-12-11): "You stare at her." brings Mike in
            pron = r"\b(you|your|he|him|his)\b"
        out[who] = (nm, al, pron)
    return out


def sha(ep):
    return hashlib.sha256(json.dumps([c.get('narration', '') for c in ep['chapters']], ensure_ascii=False).encode('utf-8')).hexdigest()[:16]


def waived(ep, gate, cid, text):
    for w in ep.get('waive') or []:
        if w.get('gate') == gate and w.get('where') in (cid, None, '*') and (w.get('text') or '') .lower() in text.lower() and len(w.get('why') or '') >= 8:
            return w
    return None


def check(ep, ep_dir, use_review=True):
    """-> (fails, notes). fails: [(gate, chapter, text, message)]"""
    fails, notes = [], []
    cast = ep.get('cast') or {}
    names = cast_names(cast)
    first_names = {nm.split()[-1] if nm.lower().startswith(('coach ', 'mr ', 'mrs ', 'ms ', 'miss ', 'dr ')) else nm.split()[0]
                   for nm, _, _ in names.values() if nm}
    voiced = set()
    for ch in ep['chapters']:
        for k, who, _ in segments(ch.get('narration', '')):
            if k == 'quote' and who:
                voiced.add(who)
    for who in sorted(voiced):
        if who in cast and not names.get(who, (None,))[0]:
            fails.append(('NONAME', '-', who, f'cast "{who}" speaks but has no "name" in the cast (e.g. "name": "Mike"); the name checks need it'))

    def fail(gate, cid, text, msg):
        w = waived(ep, gate, cid, text)
        if w:
            notes.append(f'waived {gate} {cid} "{text[:50]}": {w["why"]}')
        else:
            fails.append((gate, cid, text, msg))

    # ---- NAME: "Zara Shah" in narration, dialogue or on-screen text
    full = re.compile(r"\b(" + '|'.join(map(re.escape, sorted(first_names))) + r")\s+([A-Z][a-z]{2,})\b") if first_names else None
    for ch in ep['chapters']:
        cid = ch['id']
        txt = ch.get('narration', '')
        if full:
            for m in full.finditer(txt):
                nxt = m.group(2)
                if nxt.lower() in ('is', 'and', 'the', 'was', 'has', 'rolls', 'asks', 'laughs', 'sits', 'says'):
                    continue
                fail('NAME', cid, m.group(0), f'"{m.group(0)}": use one short name ("{m.group(1)}") - full names read as a stranger, not a friend')
        on_screen = []
        for s in ch.get('shots') or []:
            for o in s.get('overlays') or []:
                for k in ('text', 'label', 'title', 'name', 'sub'):
                    if isinstance(o.get(k), str):
                        on_screen.append(o[k])
        for B in ch.get('blocks') or []:
            for o in B.get('overlays') or []:
                for k in ('text', 'label', 'title', 'name', 'sub'):
                    if isinstance(o.get(k), str):
                        on_screen.append(o[k])
        if full:
            for t in on_screen:
                for m in re.finditer(r"\b(" + '|'.join(map(re.escape, sorted(first_names))) + r")\s+([A-Z][A-Za-z]{2,})\b", t, re.I):
                    fail('NAME', cid, m.group(0), f'on-screen text "{t}": one short name only ("{m.group(1).title()}")')

    # ---- LEADIN + WRITTEN
    for ch in ep['chapters']:
        cid = ch['id']
        segs = segments(ch.get('narration', ''))
        before = ''
        for i, (k, who, text) in enumerate(segs):
            if k == 'narr':
                before = (before + ' ' + text)[-2000:]
                continue
            if not who:
                before = (before + ' "' + text + '"')[-2000:]
                continue
            nm, al, pron = names.get(who, (None, [], r'\b(he|she)\b'))
            prev_words = ' '.join(before.split()[-30:])
            last_sent = sentences(before)[-1] if sentences(before) else ''
            named = any(re.search(r'\b' + re.escape(a) + r"\b", prev_words, re.I) for a in al if a) or re.search(pron, prev_words, re.I) \
                or prev_words.rstrip().endswith(':')
            if not named:
                fail('LEADIN', cid, text, f'{who} says "{text[:40]}" but the {len(prev_words.split())} words before it never bring '
                     f'{nm or who} in ("{last_sent[-70:]}"). Set it up: who turns to whom, and why they speak.')
            if WRITTEN.search(last_sent):
                fail('WRITTEN', cid, text, f'"{last_sent[-60:]}" -> {who} then SPEAKS "{text[:40]}". A note is read, not said: '
                     f'show it on screen and/or let the narrator read it, in the narrator\'s voice')
            before = (before + f' {nm or who} says "' + text + '"')[-2000:]

    # ---- COUNTER ledger (narration only; dialogue is someone talking about it)
    value, src, events, many, decay_known, last_cid = 1.0, 'the start (1.0)', 0, [], False, None
    group_est, ticking, tick_base, tick_src = 0, False, None, None
    COUNT = re.compile(r"^(" + NUMW + r"(?:[\s-]+" + NUMW + r")*)\s+(?:more\s+)?(?:people|laughs|kids)\b", re.I)
    TICK = re.compile(r"\b(climbs|ticks up|goes up|counts up) with every laugh\b", re.I)
    for ch in ep['chapters']:
        cid = ch['id']
        for k, who, text in segments(ch.get('narration', '')):
            if k != 'narr':
                continue
            prev_s = ''
            for s in sentences(text):
                low = s.lower()
                if DECAY.search(low):
                    decay_known = True
                if re.search(r"\bback to normal\b|\breset\b", low):
                    value, src, events, many = 1.0, f'{cid} "{s[:40]}"', 0, []
                    continue
                # a rule example: "N laughs, and you're X times / twice as strong"
                mr = re.search(r"(.+?)\blaughs?\b.*?\byou'?re\b(.*)", s, re.I) or \
                    re.match(r"(" + NUMW + r"(?:[\s-]+" + NUMW + r")*),\s+and you'?re\b(.*)", s, re.I)
                if mr and not re.search(r'\bpoint\b', low):
                    n = numbers_in(mr.group(1)); tgt = 2.0 if re.search(r'\btwice\b', mr.group(2), re.I) else (numbers_in(mr.group(2)) or [(None,)])[0][0]
                    if n and tgt:
                        exp = ONE_PCT ** n[-1][0]
                        if abs(exp - tgt) / tgt > 0.15:
                            fail('COUNTER', cid, s, f'rule example "{s}": {int(n[-1][0])} laughs at 1% compounding gives x{exp:.1f}, not x{tgt:g}')
                    continue
                # "...and it climbs with every laugh": the number ticks up during one laugh; readings in between are
                # the tick, and the stated count closes it ("eighteen laughs, and it says one point two")
                if TICK.search(s):
                    ticking, tick_base, tick_src, events, many, group_est = True, value, f'{cid} "{s[:40]}"', 0, [], 0
                # a stated count ("Thirty people." "Fifty more laughs." "eighteen laughs, and...") is the number of laughs;
                # it replaces the rough crowd estimate of the laugh it describes
                mc = COUNT.search(re.sub(r'^(?:by [^,]*,\s*)', '', s.strip(), flags=re.I)) or \
                    re.search(r",\s*(" + NUMW + r"(?:[\s-]+" + NUMW + r")*)\s+laughs\b", s, re.I)
                # "Six hundred people." alone is an audience, not a laugh: a count only closes a laugh just narrated
                # (a crowd estimate or a tick), or laughs itself ("Six hundred people, laughing at you")
                if mc and not (group_est or ticking or 'laughs' in mc.group(0).lower() or
                               (LAUGH.search(s) and not NEG.search(low))):
                    mc = None
                if mc:
                    nn = numbers_in(mc.group(1))
                    if nn and nn[-1][0] >= 2:
                        events = events - group_est + int(nn[-1][0]); group_est = 0; many = []
                        if ticking:
                            value, src, ticking = tick_base, tick_src, False
                lm = laugh_verb(s)
                if lm is not None and not HYPO.search(low) and not mc:
                    neg = NEG.search(low[:lm.start()] + ' ' + low[lm.start():lm.end() + 6])
                    if not neg:
                        nums = [v for v, a, b, w in numbers_in(s[:lm.start()]) if v >= 2 and float(v).is_integer()]
                        if nums:
                            events += int(nums[-1]); group_est += int(nums[-1])   # "the first three rows laugh": a later stated count replaces it
                        elif GROUP.search(low[:lm.start()]):
                            many.append(s)
                            events += 10; group_est += 10
                        else:
                            events += 1
                # readings
                reading = None
                m = re.search(r"\b((?:" + NUMW + r"[\s-]+)*" + NUMW + r")\s+times\s+(?:stronger|as strong)", s, re.I)
                if m:
                    reading = numbers_in(m.group(1))
                    reading = reading[-1][0] if reading else None
                if reading is None and re.search(r'\bpoint\b', low):
                    for v, a, b, w in numbers_in(s):
                        if 'point' in w.split():
                            reading = v
                # "Day nineteen. Five." - a bare number right after a day marker is a reading
                # "faded all the way back to one" is a reading
                mf = re.search(r"\b(?:faded|fades|dropped|drops|fallen|falls)\b.*?\bto\s+(" + NUMW + r"(?:[\s-]+" + NUMW + r")*)\b", s, re.I)
                if reading is None and mf and numbers_in(mf.group(1)):
                    reading = numbers_in(mf.group(1))[-1][0]
                if reading is None and (prev_s.lower().startswith('day ') or COUNT.search(prev_s) or
                                        re.search(r'\btwice as strong\b', prev_s, re.I)) and len(s.split()) <= 3:
                    nn = numbers_in(s)
                    if nn and nn[0][0] < 100 and words_to_num(re.split(r'[\s-]+', s.strip('.!? '))) is not None:
                        reading = nn[0][0]
                prev_s = s
                if reading is None:
                    continue
                if ticking:   # a reading during the tick: must climb by 1% steps from where the tick started
                    if reading < value or reading > tick_base * ONE_PCT ** 60:
                        fail('COUNTER', cid, s, f'during the tick the number goes {value:g} -> {reading:g}')
                    value = reading
                    continue
                if reading > value * 1.005:
                    if events == 0:
                        fail('COUNTER', cid, s, f'the number goes {value:g} -> {reading:g} ("{s}") but no laugh is narrated since {src}. '
                             f'Say who laughed (or show it), or keep the number')
                    else:
                        exp = value * ONE_PCT ** events
                        if many and reading < value * 1.05:
                            fail('COUNTER', cid, s, f'"{many[-1][:60]}" - a whole crowd laughs, yet the number only goes {value:g} -> {reading:g}. '
                                 f'A viewer asks why it isn\'t higher: make it one laugh, or a bigger number, or say why the earlier laughs didn\'t count')
                        elif not many and abs(reading - exp) / exp > 0.12:
                            fail('COUNTER', cid, s, f'{events} laugh(s) since {src} at 1% each give {exp:.2f}, but the script says {reading:g}')
                elif reading < value * 0.995 and not decay_known:
                    fail('COUNTER', cid, s, f'the number falls {value:g} -> {reading:g} with no cause stated (lose / drop / fade)')
                value, src, events, many, group_est = reading, f'{cid} "{s[:40]}"', 0, [], 0

    # ---- VOICE (owner draft 1, crush 2026-12-14: Kofi had a British Edge voice; Mr Doyle came back with an older voice)
    for f_ in voice_problems(ep, ep_dir):
        fails.append(('VOICE',) + f_)

    # ---- READ (fresh-reader review) and LOCK (owner approval)
    h = sha(ep)
    if use_review:
        rp = os.path.join(ep_dir, 'review', 'script_read.json')
        if not os.path.exists(rp):
            fails.append(('READ', '-', '', 'no fresh-reader review of this script: run the viewer read (SKILL.md, Gate 1) -> review/script_read.json'))
        else:
            R = json.load(open(rp, encoding='utf-8'))
            if R.get('script') != h:
                fails.append(('READ', '-', '', f'review/script_read.json is for another version of the script ({R.get("script")} != {h}); read it again'))
            for it in R.get('items') or []:
                st = it.get('status', 'open')
                if st == 'kept' and len(it.get('owner') or '') >= 4:
                    notes.append(f'kept by owner: {it.get("where", "")} "{it.get("line", "")[:50]}" ({it.get("owner")})')
                elif st != 'fixed':
                    fails.append(('READ', it.get('where', '-'), it.get('line', ''), f'viewer read: {it.get("problem")} (status {st}; '
                                  'propose a fix to the owner, then mark fixed, or kept with the owner\'s words)'))
        lp = os.path.join(ep_dir, 'review', 'script.lock.json')
        if not os.path.exists(lp) or json.load(open(lp, encoding='utf-8')).get('script') != h:
            fails.append(('LOCK', '-', '', 'the owner has not approved THIS script; show it (with the problems above) and wait for a yes'))
    return fails, notes


def voice_problems(ep, ep_dir):
    """cast voices: never British (owner rule, no British voices for anyone); a character who was in an earlier episode
    (same cast key and name) keeps the voice the owner picked there (the most recent real episode wins)."""
    import glob
    root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    try:
        vc = json.load(open(os.path.join(root, 'config', 'brand.json'), encoding='utf-8')).get('voice', {}).get('cast', {})
    except Exception:
        vc = {}
    def british(key):
        # the voice itself: its id and the first sentence of its note (later sentences tell history)
        v = vc.get(key, {}) if isinstance(key, str) else {}
        txt = (str(v.get('voice', '')) + ' ' + str(v.get('_note') or v.get('note') or '').split('. ')[0] + ' ' + str(key)).lower()
        return 'en-gb' in txt or 'british' in txt and 'rejected' not in txt

    out = []
    me = os.path.abspath(ep_dir)
    others = []
    for p_ in glob.glob(os.path.join(root, 'episodes', '*', 'episode.json')):
        d_ = os.path.dirname(os.path.abspath(p_)); slug = os.path.basename(d_)
        if d_ == me or re.match(r'(test|demo|sample)', slug):
            continue
        try:
            others.append((os.path.getmtime(p_), slug, json.load(open(p_, encoding='utf-8')).get('cast', {})))
        except Exception:
            pass
    others.sort(reverse=True)
    for who, c in (ep.get('cast') or {}).items():
        if not isinstance(c, dict) or not c.get('voice'):
            continue
        v = vc.get(c['voice'], {}) if isinstance(c['voice'], str) else {}
        # the voice itself: its id and the first sentence of its note (the voice's own description); later sentences tell
        # history ("replacing British Ryan") and must not fail an American voice (crush 2026-12-14, Kofi Ryan Quin)
        note = str(v.get('_note') or v.get('note') or '').split('. ')[0]
        txt = (str(v.get('voice', '')) + ' ' + note + ' ' + str(c['voice'])).lower()
        if 'en-gb' in txt or 'british' in txt and 'rejected' not in txt:
            out.append((who, c['voice'], f'{who} has a British voice ({v.get("voice") or c["voice"]}): no British voices for anyone; pick an American one with the owner'))
        for _, slug, oc in others:
            o = oc.get(who)
            if isinstance(o, dict) and o.get('voice') and (o.get('name') or who) == (c.get('name') or who):
                # an old British voice can't be asked back: no British voices for anyone (trained-secret 2026-12-15, Dad)
                if o['voice'] != c['voice'] and not british(o['voice']):
                    out.append((who, c['voice'], f'{who} was voiced "{o["voice"]}" in {slug}; a returning character keeps their voice (ask the owner before changing it)'))
                break
    return out


def report(ep, ep_dir, use_review=True, out=print):
    fails, notes = check(ep, ep_dir, use_review)
    for n in notes:
        out('  note  ' + n)
    for g, cid, text, msg in fails:
        out(f'  FAIL  {g:8s} {cid:4s} {msg}')
    out(f'  gate 1 (script): {"PASS" if not fails else f"{len(fails)} problem(s)"}')
    return not fails


if __name__ == '__main__':
    d = sys.argv[1]
    ep = json.load(open(os.path.join(d, 'episode.json'), encoding='utf-8'))
    sys.exit(0 if report(ep, d, '--code-only' not in sys.argv) else 1)
