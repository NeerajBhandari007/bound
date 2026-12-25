"""GATE 2 - every thing the narration names is shown (runs before staging, again in timeline; exit 1 = stop).

Owner 2026-12-08 (the laugh video): "you try the dog - I don't see any dog"; "no lunchbox, no note"; "Mike trips you,
the lunch flies, but nothing happens on screen"; "she hands the napkin - there is no napkin". The fix is a table,
written BEFORE staging, that says for every sentence what the viewer sees, and a check that it really is on screen.

Each chapter in episode.json gets "show": rows in narration order
    {"say": "You try the dog.",                       the sentence(s) this row covers (exact text, from a sentence start)
     "see": {"dog": "prop:dog", "try": "act:you.crouch"},   word -> what shows it
     "skip": {"word": "why it needs no picture"}}       only for words that truly need none (owner sees every skip)

Targets (closed vocabulary - anything else is MISSING: build it into the engine or stop and ask the owner):
    anim:<prop>.<motion>  the object moves that way (drop, spin, shake...; room furniture cannot move)
    cast:<who>            that person on screen               act:<who>.<pose>[|pose2]   they do it (a pose)
    face:<who>.<face>     their face shows it                 prop:<name>                the object on screen (free or held)
    fx:<type>             an effect                           item:<furniture id>        a piece of the room, in frame
    set:@<room>           we are in that place                overlay:<type>             an on-screen graphic (counter...)
    bubble:<content>      a memory / thought bubble with that content in it

The code finds the words that need a picture itself (spaCy + WordNet): concrete nouns (people, animals, objects, food,
body parts, places) and physical action verbs (move, touch, eat, give, fall, wear, make...), in narration only
(dialogue is a character talking), not negated, not hypothetical ("if", "would", "imagine").
Fails:
    ROW       a sentence no row covers
    WORD      a word that needs a picture is neither in "see" nor in "skip"
    MISSING   a target the engine cannot draw (unknown prop / pose / fx / overlay / room item / cast) -> the gap list
    SKIP      a skip with no real reason (< 12 characters), or more than a third of a chapter's words skipped
    TARGET    a malformed target
Then the timeline turns each "see" into a must: the target has to be on screen while its word is spoken
(tools/stagecheck.mjs 'must', -0.4 s .. +1.6 s around the word; at least 0.4 s of it).
"""
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import verbs as _verbs  # noqa: E402
_ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

ACTION_LEX = {'verb.motion', 'verb.contact', 'verb.consumption', 'verb.body', 'verb.possession', 'verb.creation', 'verb.weather'}
CONCRETE_LEX = {'noun.artifact', 'noun.animal', 'noun.food', 'noun.body', 'noun.person', 'noun.plant', 'noun.object', 'noun.substance'}
# words WordNet calls physical that a viewer does not need drawn (time, amounts, generic)
NOUN_STOP = set('''thing things way time times day days week weeks morning night year years minute minutes hour hours second seconds
percent kilo kilos people person someone somebody anyone anybody everyone everybody nobody one ones lot bit piece side part end
idea fact plan joke jokes secret life world record number corner rule word words reason point kind sort couple half rest top
scientist scientists home'''.split())
VERB_STOP = set('''be have do go get make let keep start stop need want know think try use take give mean say tell ask feel seem
become turn come put find see look hear check spend find guess pick hope'''.split())
# always need a picture, whatever WordNet's first sense says (a note is paper, not "a musical note")
NOUN_ALWAYS = set('''note notes letter card lunchbox lunch tray spaghetti napkin napkins jumper sweater bolt light lights bucket paint
steel rig needle meter phone sign poster box shoebox handle jar pickles watch microphone ladder locker door doors lift bag drink sandwich
dog cat crowd stage hall corridor canteen gym kitchen bedroom mirror bed desk chair table vending machine'''.split())
VERB_ALWAYS = set('''catch tip trip snap fold flicker spill sneeze hand give throw drop break pull push lift wear open read knit shake fall
jam swing crack slide hit kick punch grab hold carry eat drink write tear rip bend crush squeeze knock spin roll climb crouch duck hide
point wave hug kiss sit stand lie run walk jump dance cry laugh giggle grin smile stare glare'''.split())
HYPO = re.compile(r"\b(if|would|could|imagine|what if|whenever|wo?n't|will|unless|might|maybe|supposed)\b", re.I)
NEG = re.compile(r"\b(not|n't|never|nobody|no one|without)\b", re.I)
KINDS = ('cast', 'act', 'face', 'prop', 'anim', 'fx', 'item', 'set', 'overlay', 'bubble', 'look')
LOOKS = (('knit', 'reindeer'), ('mess', 'spaghetti'), ('legStrap', 'true'))
PROP_ANIMS = ('float', 'spin', 'pop', 'drop', 'bounce', 'fadeIn', 'shake', 'pulse', 'tip', 'slide', 'swing', 'fall', 'lift', 'slam', 'bang')

_NLP = None


def nlp():
    global _NLP
    if _NLP is None:
        import spacy
        _NLP = spacy.load('en_core_web_sm', disable=['ner'])
    return _NLP


def _lex(lemma, pos):
    """lexnames of the first two senses; {'?'} when WordNet does not know the word (then it needs a picture)"""
    from nltk.corpus import wordnet as wn
    ss = wn.synsets(lemma, pos=wn.NOUN if pos == 'n' else wn.VERB)
    return {x.lexname() for x in ss[:2]} if ss else {'?'}


# the same sentence always gives the same answer, so it is worked out once and kept (2026-12-15: every timeline loaded spaCy and WordNet
# again for ~15 s). A change in this file empties the store.
_KEPT = None
_KEPT_AT = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'build', 'words_kept.json')


def _keep(key, work):
    global _KEPT
    import hashlib, json, atexit
    if _KEPT is None:
        me = hashlib.sha1(open(os.path.abspath(__file__), 'rb').read()).hexdigest()
        try:
            _KEPT = json.load(open(_KEPT_AT, encoding='utf-8'))
        except (OSError, ValueError):
            _KEPT = {}
        if _KEPT.get('me') != me:
            _KEPT = {'me': me}
        n0 = len(_KEPT)

        def save():
            if len(_KEPT) != n0:
                os.makedirs(os.path.dirname(_KEPT_AT), exist_ok=True); tmp = f'{_KEPT_AT}.{os.getpid()}'
                with open(tmp, 'w', encoding='utf-8') as f:
                    json.dump(_KEPT, f)
                os.replace(tmp, _KEPT_AT)
        atexit.register(save)
    if key not in _KEPT:
        _KEPT[key] = work()
    return _KEPT[key]


def needs_picture(sentence, cast_words=()):
    """see _needs_picture; kept between runs"""
    return [tuple(x) for x in _keep('p|' + sentence + '|' + ' '.join(sorted(cast_words)), lambda: _needs_picture(sentence, cast_words))]


def lemmas(k):
    return set(_keep('l|' + k, lambda: sorted({t.lemma_.lower() for t in nlp()(k)})))


def _needs_picture(sentence, cast_words=()):
    """-> [(lemma, surface, kind 'noun'|'verb')] the words in this narration sentence that need something on screen"""
    out, seen = [], set()
    low = sentence.lower()
    if HYPO.search(low) or sentence.rstrip().endswith('?'):
        hypo = True
    else:
        hypo = False
    doc = nlp()(sentence)
    for t in doc:
        lem = t.lemma_.lower()
        if t.text.lower() in cast_words or lem in cast_words:
            continue
        # spaCy reads "the kid trips" / "the lift jams" as nouns: a noun right before a plural "noun" makes it the verb
        nounverb = t.tag_ in ('NNS', 'NN') and t.i > 0 and (doc[t.i - 1].pos_ in ('NOUN', 'PROPN', 'PRON') or doc[t.i - 1].dep_ == 'compound')             and doc[t.i - 1].tag_ != 'NNS' and (lem.rstrip('s') in VERB_ALWAYS or lem in VERB_ALWAYS)
        if nounverb:
            lem = lem.rstrip('s') if lem.rstrip('s') in VERB_ALWAYS else lem
        if t.pos_ in ('NOUN', 'PROPN') and not nounverb and lem not in NOUN_STOP and len(lem) > 2:
            lx = _lex(lem, 'n')
            if (lem in NOUN_ALWAYS or lx & (CONCRETE_LEX | {'?'})) and lem not in seen:
                seen.add(lem); out.append((lem, t.text, 'noun'))
        elif (t.pos_ == 'VERB' or nounverb) and lem not in VERB_STOP and not hypo:
            neg = any(c.dep_ == 'neg' for c in t.children) or NEG.search(' '.join(w.text for w in doc[max(0, t.i - 3):t.i]))
            if neg:
                continue
            lx = _lex(lem, 'v')
            if (lem in VERB_ALWAYS or lx & ACTION_LEX) and lem not in seen:
                seen.add(lem); out.append((lem, t.text, 'verb'))
    return out


QUOTE = re.compile(r'(\{(\w+)\})?"([^"]+)"')
SENT = re.compile(r'(?<=[.!?])\s+(?=[A-Z"{])')


def narration_sentences(narr):
    """-> [(start, end, sentence)] for narration only (quotes removed), positions in the cleaned narration text"""
    clean = re.sub(r'\{pause[^}]*\}', ' ', narr)
    parts, pos = [], 0
    for m in QUOTE.finditer(clean):
        parts.append(clean[pos:m.start()]); parts.append(' ' * (m.end() - m.start())); pos = m.end()
    parts.append(clean[pos:])
    body = ''.join(parts)
    out = []
    for para in re.finditer(r'[^\n]+', body):
        seg = para.group(0)
        off = para.start()
        for m in re.finditer(r'\S.*?(?:[.!?](?=\s|$)|$)', seg):
            s = m.group(0).strip()
            if s and re.search(r'[A-Za-z]', s):
                out.append((off + m.start(), off + m.start() + len(m.group(0)), s))
    return clean, out


def norm(s):
    return re.sub(r'\s+', ' ', re.sub(r'[^a-z0-9 ]', ' ', s.lower())).strip()


_CLIPS = None


def clips():
    """every clip of the 3D move libraries as 'library/Clip' (scripts/unbound.py move_clips)"""
    global _CLIPS
    if _CLIPS is None:
        import sys
        U = sys.modules.get('unbound') or sys.modules.get('__main__')
        if not hasattr(U, 'move_clips'):
            sys.path.insert(0, os.path.join(_ROOT, 'scripts')); import unbound as U
        _CLIPS = U.move_clips()
    return _CLIPS


def vocab_ok(target, V, cast, items, rooms):
    if not isinstance(target, str) or ':' not in target:
        return 'TARGET', f'"{target}" is not kind:value ({", ".join(KINDS)})'
    kind, val = target.split(':', 1)
    if kind not in KINDS:
        return 'TARGET', f'"{target}": kind must be one of {", ".join(KINDS)}'
    if kind == 'look':   # look:<who>.<key>=<value>  (engine looks: knit=reindeer, mess=spaghetti, outfit2=...)
        who, _, kv = val.partition('.'); k, _, v = kv.partition('=')
        if who not in cast and who != 'you':
            return 'MISSING', f'"{who}" is not in the cast'
        if k == 'look':   # look:<who>.look=<name>: a designed look in the cast (cast.<who>.looks, locked at gate 3: ages, suits)
            return (None, None) if v in ((cast.get(who) or {}).get('looks') or {}) else ('MISSING', f'"{who}" has no designed look "{v}" (cast.{who}.looks)')
        return (None, None) if (k, v) in LOOKS or k in ('outfit2', 'top', 'jacket') else ('MISSING', f'the engine has no look {k}={v} (it has: {", ".join(f"{a}={b}" for a, b in LOOKS)})')
    if kind == 'cast':
        return (None, None) if val in cast or val == 'you' else ('MISSING', f'"{val}" is not in the cast')
    if kind in ('act', 'face'):
        who, _, what = val.partition('.')
        if who not in cast and who != 'you':
            return 'MISSING', f'"{who}" is not in the cast'
        pool = V['poses'] if kind == 'act' else V['exprs']
        bad = [w for w in what.split('|') if w not in pool and not (kind == 'act' and '/' in w and w in clips())]   # a clip of the move libraries, as it is (3D)
        return ('MISSING', f'the engine has no {"pose" if kind == "act" else "face"} "{"|".join(bad)}"') if bad or not what else (None, None)
    if kind == 'prop':
        fid = in_room_3d(val, items)
        if fid:
            return 'TARGET', f'"{val}" is already in the 3D room ("{fid}"): show it as item:{fid}, or anim:{fid}.<motion> if it moves; never a 2D copy'
        return (None, None) if val in V['props'] else ('MISSING', f'the engine has no prop "{val}"')
    if kind == 'anim':   # an object that moves: anim:<prop>.<motion>, or anim:<room piece>.<motion> (its 3D sprite moves)
        obj, _, mo = val.partition('.')
        fid = in_room_3d(obj, items)
        if fid:
            if mo in getattr(items, 'motions', {}).get(fid, ()):   # a motion built for this very piece (kit.js motion)
                return None, None
            if fid not in getattr(items, 'movable', set()):
                return 'MISSING', (f'"{fid}" is a 3D piece of the room and is baked into its picture: mark it {{movable: true}} in '
                                   f'locations/w3d/rooms/<room>.js and rebuild (node tools/room3d.mjs <room>); it then moves as its 3D sprite '
                                   f'(set "hide": ["{fid}"], prop {{"type": "sprite", "of": "{fid}", "anim": "{mo}"}}). Never a 2D copy.')
            return (None, None) if mo in PROP_ANIMS + tuple(V.get('propAnims', ())) else ('MISSING', f'props cannot "{mo}" (they can: {", ".join(PROP_ANIMS)})')
        if obj not in V['props']:
            return 'MISSING', f'the engine has no prop "{obj}" (to {mo})'
        if mo == 'break':   # only what really has a broken state: the phone's cracks, or a broken_<name> twin in the 3D library
            return (None, None) if obj == 'phone' or 'broken_' + obj in V['props'] else ('MISSING', f'"{obj}" has no broken state: add broken_{obj}.glb to assets/library/props3d, or draw it in engine/lib/props.js')
        return (None, None) if mo in PROP_ANIMS + tuple(V.get('propAnims', ())) else ('MISSING', f'props cannot "{mo}" (they can: {", ".join(PROP_ANIMS)})')
    if kind == 'fx':
        return (None, None) if val in V['fx'] else ('MISSING', f'the engine has no fx "{val}"')
    if kind == 'overlay':
        return (None, None) if val in V['overlays'] else ('MISSING', f'the engine has no overlay "{val}"')
    if kind == 'item':
        return (None, None) if val in items else ('MISSING', f'no room in this chapter has an item "{val}" (has: {", ".join(sorted(items))})')
    if kind == 'set':
        return (None, None) if val.lstrip('@') in rooms else ('MISSING', f'no room "{val}" in the library')
    if kind == 'bubble':
        return (None, None) if 'memory' in V.get('bubbles', set()) else ('MISSING', 'the engine has no memory bubble with a picture in it yet')
    return 'TARGET', target


def chapter_rooms(ch, room_dir):
    """furniture ids of the rooms this chapter uses (blocks' / shots' "@room" sets)"""
    items = RoomItems()
    sets = [B.get('set') for B in ch.get('blocks') or []] + [s.get('set') for s in ch.get('shots') or []]
    if not any(sets):   # not staged yet (gate 2 runs before staging): the rooms the show table itself names, "place" and "set:@room" (2026-12-17: every room piece read as missing)
        for r in ch.get('show') or []:
            sets += ['@' + x for x in (r['place'] if isinstance(r['place'], list) else [r['place']])] if r.get('place') else []   # a row may name two places (2026-12-18: it crashed)
            for v in (r.get('see') or {}).values():
                sets += [t[4:] for t in (v if isinstance(v, list) else [v]) if isinstance(t, str) and t.startswith('set:@')]
    for st in sets:
        name = st[1:] if isinstance(st, str) and st.startswith('@') else st.get('location') if isinstance(st, dict) else None
        if name:
            rp = os.path.join(room_dir, name, 'room.json')
            if os.path.exists(rp):
                R = json.load(open(rp, encoding='utf-8'))
                items |= {f['id'] for f in R.get('furniture') or []}
                items.movable |= set((R.get('sprites') or {}).keys())
                for d in R.get('doors') or []:   # a door is a piece of the room too, and it really turns on its hinge (kit3d/doors.js)
                    items.add(d['id']); items.motions.setdefault(d['id'], set()).add('swing')
                for fid, names in (R.get('motions') or {}).items():
                    items.motions.setdefault(fid, set()).update(names)
    return items


class RoomItems(set):
    """furniture ids of a chapter's rooms; .movable = the pieces built {movable: true} (a 3D sprite that can move)"""
    def __init__(self, *a):
        super().__init__(*a); self.movable = set(); self.motions = {}   # .motions = a piece's own 3D motions (kit.js motion)


def kind_of(fid):
    """furniture id -> what it is: tableL1 -> table, chair1.05 -> chair, deskL1_seata -> desk, vending -> vending"""
    m = re.match(r'[a-z]+', fid)
    return m.group(0) if m else fid


_READY = None


def ready_made(fid):
    """'school_chair3' -> 'school_chair' when that is a ready-made 3D piece (assets/library/props3d), else None"""
    global _READY
    if _READY is None:
        p = os.path.join(_ROOT, 'assets', 'library', 'props3d', 'facts.json')
        _READY = set(json.load(open(p, encoding='utf-8'))) if os.path.exists(p) else set()
    b = re.sub(r'\d+$', '', fid)
    return b if b in _READY else None


def in_room_3d(name, items):
    """3D FIRST (owner 2026-12-08: "why is it not in the rule to animate whatever we could in 3D"): a thing the room
    already has in 3D is never redrawn as a 2D prop; it moves as its own 3D sprite. -> the furniture id, or None"""
    if name in items:   # the piece with exactly this name wins; the order of a set is random, so another street's "street_mailbox1" could be taken for "mailbox" (2026-12-20)
        return name
    for fid in sorted(items):
        # an egg tray is a tray, not an egg: a piece named <thing><Container> holds the thing (2026-12-16, secret c04)
        if fid != name and re.match(r'[a-z]+(Tray|Box|Bag|Crate|Basket|Rack|Carton|Jar|Case)\d*$', fid):
            continue
        rm = ready_made(fid)   # a ready-made piece is what the words of its name say: school_chair1 is a chair (2026-12-16)
        if fid == name or (name.lower() in [rm.lower()] + rm.lower().split('_') if rm else kind_of(fid) == name.lower()):
            return fid
    return None


def _board_waived(ep, cid, text):
    for w in (ep or {}).get('waive') or []:
        t = (w.get('text') or '').strip().lower()
        if w.get('gate') == 'board' and (w.get('where') or '').split()[:1] == [cid] and t and t in text.lower()                 and len(w.get('why') or '') >= 4:
            return True
    return False


def check_chapter(ch, V, cast, room_dir, rooms, ep=None):
    fails, skips = [], []
    cid = ch['id']
    clean, sents = narration_sentences(ch.get('narration', ''))
    rows = ch.get('show')
    if rows is None:
        return [('ROW', cid, '', f'{cid} has no "show" table; write it (every sentence -> what the viewer sees) before staging')], []
    items = chapter_rooms(ch, room_dir)
    cast_words = set()
    for who, c in cast.items():
        for a in [who] + list((c or {}).get('aliases') or []) + ([c['name']] if (c or {}).get('name') else []):
            cast_words |= set(norm(a).split())
    cast_words |= {'you', 'your', 'mum', 'mom'}
    # map rows to sentences
    nclean = [norm(s) for _, _, s in sents]
    covered = [None] * len(sents)
    i0 = 0
    for ri, r in enumerate(rows):
        say = norm(r.get('say', ''))
        if not say:
            fails.append(('ROW', cid, '', f'row {ri + 1} has no "say"')); continue
        hit = None
        for i in range(i0, len(sents)):
            joined = ''
            for j in range(i, len(sents)):
                joined = (joined + ' ' + nclean[j]).strip()
                if joined.startswith(say) or say.startswith(joined) and j == len(sents) - 1:
                    if len(say) <= len(joined):
                        hit = (i, j); break
                if not say.startswith(joined):
                    break
            if hit:
                break
        if not hit:
            fails.append(('ROW', cid, r.get('say', ''), f'row "{r.get("say", "")[:50]}" does not match a narration sentence (in order)')); continue
        for k in range(hit[0], hit[1] + 1):
            covered[k] = ri
        i0 = hit[1] + 1
        r['_span'] = hit
    for k, (a, b, s) in enumerate(sents):
        if covered[k] is None:
            fails.append(('ROW', cid, s, f'no row shows "{s[:70]}"'))
    need_total, skipped_total = 0, 0
    for ri, r in enumerate(rows):
        if '_span' not in r:
            continue
        i, j = r.pop('_span')
        text = ' '.join(s for _, _, s in sents[i:j + 1])
        see, skip = r.get('see') or {}, r.get('skip') or {}
        for w, tgt in see.items():
            for t in (tgt if isinstance(tgt, list) else [tgt]):
                code, msg = vocab_ok(t, V, cast, items, rooms)
                if code:
                    fails.append((code, cid, text, f'"{w}" -> {msg}  [line: "{text[:60]}"]'))
            if norm(w) and norm(w) not in norm(text):
                fails.append(('TARGET', cid, text, f'"see" word "{w}" is not in the line "{text[:60]}"'))
        # verb -> pose (references/kit_verbs.json; 2026-12-08 post-mortem): owner-accepted board lines pass
        # staging-time only: once the chapter has a board review, the review owns its lines (rules frozen per episode)
        if ep is not None and ep.get('_verbs') and cid not in ep['_verbs'].get('reviewed', ()) and not _board_waived(ep, cid, text):
            canshow = {norm(k): v for k, v in (ep.get('canshow') or {}).items()}
            fails += _verbs.row_fails(_ROOT, cid, text, see, canshow)
        for w, why in skip.items():
            skips.append((cid, w, why, text))
            if len((why or '').strip()) < 12:
                fails.append(('SKIP', cid, text, f'skip "{w}" needs a real reason (why no picture is needed), got "{why}"'))
        keys = {norm(k) for k in list(see) + list(skip)}
        lemma_keys = set()
        for k in keys:
            lemma_keys |= lemmas(k) | {k}
        for _, _, s in sents[i:j + 1]:
            for lem, surf, kind in needs_picture(s, cast_words):
                need_total += 1
                if norm(surf) in keys or lem in lemma_keys:
                    if norm(surf) in {norm(k) for k in skip} or lem in {norm(k) for k in skip}:
                        skipped_total += 1
                    continue
                fails.append(('WORD', cid, s, f'"{surf}" ({kind}) in "{s[:70]}" has no picture: add it to "see" (what shows it) '
                              f'or "skip" (why none is needed)'))
    if need_total and skipped_total > need_total / 3:
        fails.append(('SKIP', cid, '', f'{skipped_total} of {need_total} named things are skipped: more than a third of the chapter is only told, not shown'))
    return fails, skips


def check(ep, V, room_dir, chapter=None):
    rooms = {d for d in os.listdir(room_dir) if os.path.isdir(os.path.join(room_dir, d))} if os.path.isdir(room_dir) else set()
    fails, skips = [], []
    for ch in ep['chapters']:
        if chapter and ch['id'] != chapter:
            continue
        f, s = check_chapter(ch, V, ep.get('cast') or {}, room_dir, rooms, ep)
        fails += f; skips += s
    return fails, skips


def musts(ch, words, toks, resolve=None):
    """the timeline's must-see list: [{t, kind, who, what, word, line, target}] (t = when the word is said, chapter audio)"""
    tk = lambda w: re.sub(r"[^a-z0-9']", '', w.lower().replace('’', "'"))
    out, cur = [], 0
    for r in ch.get('show') or []:
        seq = [x for x in (tk(w) for w in r.get('say', '').split()[:6]) if x]
        hit = next((i for i in range(cur, len(toks) - len(seq) + 1) if toks[i:i + len(seq)] == seq), None)
        if hit is None:
            continue
        n = len([w for w in r['say'].split() if tk(w)])
        cur = hit + 1
        for w, tgt in (r.get('see') or {}).items():
            ws = [x for x in (tk(q) for q in w.split()) if x]
            k = next((i for i in range(hit, min(len(toks), hit + n + 2)) if toks[i:i + len(ws)] == ws or (len(ws) == 1 and toks[i].startswith(ws[0][:4]))), hit)
            tw = words[k]['s']
            for t in (tgt if isinstance(tgt, list) else [tgt]):
                kind, val = t.split(':', 1)
                who, what = (val.split('.', 1) + [''])[:2] if kind in ('act', 'face', 'anim', 'look') else ((val, '') if kind == 'cast' else ('', val))
                out.append({'t': round(tw, 3), 'kind': kind, 'who': who, 'what': what, 'word': w, 'line': r['say'][:80], 'target': t})
    return out


def report(ep, V, room_dir, chapter=None, out=print):
    fails, skips = check(ep, V, room_dir, chapter)
    for cid, w, why, text in skips:
        out(f'  skip  {cid} "{w}": {why}')
    missing = [f for f in fails if f[0] == 'MISSING']
    for g, cid, text, msg in fails:
        out(f'  FAIL  {g:8s} {cid:4s} {msg}')
    if missing:
        out('  missing from the engine (build it into the library, or stop and ask the owner; never a stand-in):')
        for m in sorted({f[3].split('->', 1)[-1].split('  [')[0].strip() for f in missing}):
            out('     - ' + m)
        out('  (vocabulary: python scripts/unbound.py vocab)')
    out(f'  gate 2 (show table): {"PASS" if not fails else f"{len(fails)} problem(s)"}')
    return not fails


if __name__ == '__main__':
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
    import unbound
    d = sys.argv[1]
    ch = sys.argv[2] if len(sys.argv) > 2 else None
    ep = json.load(open(os.path.join(d, 'episode.json'), encoding='utf-8'))
    sys.exit(0 if report(ep, unbound.engine_vocab(), os.path.join(unbound.ASSETS, 'library', 'rooms'), ch) else 1)
