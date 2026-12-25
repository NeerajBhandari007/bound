"""Narration-to-beat lint (staging plan step 5): what the narrator says happens must happen on screen.

The narrator says "the guard steps in behind you", "your friend whispers", "you turn around". If nobody wrote the
matching beat, the picture shows something else. This module:

  autofill(block, words, t0, t1, cast, resolve)   before a block is compiled: the simple, safe actions the narration
        names (turn, a reaction face, a gesture pose) become beats when the block does not already direct them.
        Entrances, exits and walks are NOT invented here (they need a destination): the lint reports them.
  check(shots, words, cast)                        after the timeline is built: every action phrase in the narration
        is matched against what that character actually does on screen near those words (paths, from/until, poses,
        faces, facings, their own lines). -> list of problems; the timeline step fails on any.

Only narration counts (dialogue lines, {who}"..." words, are characters talking). Hypotheticals and questions are
skipped ("if you walk in", "would you turn around?"), and so are negations ("you don't turn").
Subjects: a cast name (or its "aliases"), "you", or he/she/they = the last third-person character named.
"""
import re

NORM = re.compile(r"[^a-z0-9']")


def _n(w):
    return NORM.sub('', w.lower().replace('’', "'"))


IN_P = ('in', 'into', 'inside', 'through')
OUT_P = ('out', 'away', 'off')
MOVE_P = ('over', 'to', 'toward', 'towards', 'up', 'closer', 'behind', 'forward', 'across', 'back', 'around', 'beside', 'next')
GO = r'(?:walk|walks|walked|come|comes|came|step|steps|stepped|run|runs|ran|burst|bursts|storm|storms|stormed|rush|rushes|rushed|' \
     r'barge|barges|wander|wanders|stroll|strolls|march|marches|sneak|sneaks|creep|creeps|hurry|hurries|go|goes|went)'
# (regex on the verb token, kind, value): value = the poses / faces that show it
LEX = [
    (r'(?:enter|enters|entered|arrive|arrives|arrived)', 'enter', None),
    (r'(?:leave|leaves|left|exit|exits|exited)', 'exit', None),
    (GO, 'go', None),                       # enter / exit / move, decided by the particle that follows
    (r'(?:lean|leans|leaned|approach|approaches|approached|move|moves|moved|head|heads|headed|follow|follows|followed)', 'move', None),
    (r'(?:turn|turns|turned|spin|spins|spun|whirl|whirls)', 'turn', None),
    (r'(?:point|points|pointed)', 'pose', ('point', 'pointUp')),
    (r'(?:sit|sits|sat)', 'pose', ('sit', 'sitThink', 'sitTalk', 'sitFloor', 'sitFloorBreathe', 'sitFloorHold', 'sitFloorLookDown', 'sitFloorNod')),   # a floor sit is a sit (crush c07 2026-12-14)
    (r'(?:wave|waves|waved)', 'pose', ('wave',)),
    (r'(?:jump|jumps|jumped|leap|leaps|leaped)', 'pose', ('jump',)),
    (r'(?:fall|falls|fell|trip|trips|tripped|collapse|collapses|collapsed)', 'pose', ('fall', 'lie', 'fallFwd', 'lieFwd')),
    (r'(?:shrug|shrugs|shrugged)', 'pose', ('shrug',)),
    (r'(?:facepalm|facepalms)', 'pose', ('facepalm',)),
    (r'(?:dance|dances|danced)', 'pose', ('dance',)),
    (r'(?:crouch|crouches|crouched|duck|ducks|ducked|hide|hides|hid)', 'pose', ('crouch', 'sneak')),
    (r'(?:reach|reaches|reached|grab|grabs|grabbed)', 'pose', ('reach', 'hold', 'sitKnee', 'sitGrip', 'sitReach')),   # sitKnee: the seated knee grab (crush c02 2026-12-14); sitGrip: a seated grab of a desk edge (crush c05)
    (r'(?:punch|punches|punched)', 'pose', ('punch',)),
    (r'(?:cheer|cheers|cheered|celebrate|celebrates|celebrated)', 'pose', ('celebrate', 'jump')),
    (r'(?:shiver|shivers|shivered|tremble|trembles|trembled)', 'pose', ('shiver', 'scared')),
    (r'(?:cross|crosses|crossed)', 'arms', ('arms_crossed',)),
    (r'(?:cry|cries|cried|sob|sobs|sobbed)', 'react', ('cry', 'sad')),
    (r'(?:laugh|laughs|laughed|giggle|giggles|giggled)', 'react', ('laugh', 'happy', 'grin')),
    (r'(?:smile|smiles|smiled|grin|grins|grinned|beam|beams|beamed)', 'react', ('happy', 'grin', 'laugh')),
    (r'(?:gasp|gasps|gasped|freeze|freezes|froze|panic|panics|panicked|flinch|flinches|flinched)', 'react', ('shock', 'scared')),
    (r'(?:frown|frowns|frowned|glare|glares|glared|scowl|scowls|scowled)', 'react', ('angry', 'suspicious', 'sad')),
    (r'(?:sigh|sighs|sighed)', 'react', ('sad', 'sleepy')),
    (r'(?:whisper|whispers|whispered|shout|shouts|shouted|yell|yells|yelled|scream|screams|screamed|says|said|asks|asked|replies|replied|mutters|muttered)', 'speak', None),
]
LEX = [(re.compile('^' + r + '$'), k, v) for r, k, v in LEX]
def use_actions(actions):
    """a 3D episode: the action moves (actions.json) show their words too; 2D episodes keep the list above as it was"""
    global LEX
    more = {'punch': ('jab', 'hook'), 'jump': ('superJump',), 'falls': ('knockback', 'knockedOut', 'dropDown'), 'crouch': ('crouchHide', 'crouchWalk'), 'hides': ('crouchHide',)}
    out = []
    for rx, k, v in LEX:
        add = next((m for w, m in more.items() if v and k == 'pose' and rx.match(w)), ())
        out.append((rx, k, tuple(v) + tuple(x for x in add if x not in v) if v else v))
    known = lambda w: any(rx.match(w) for rx, _, _ in LEX)
    for name in ('kick', 'dodgeBack', 'throw', 'smash', 'swim', 'chopWood', 'swordSwing'):   # clear verbs only ("pick", "land", "press" mean too many things)
        ws = [w for w in (actions.get(name) or {}).get('words') or [] if not known(w)]
        if ws:
            fam = tuple(n for n in actions if n == name or (name == 'dodgeBack' and n.startswith('dodge')) or (name == 'swordSwing' and n.startswith('sword')))
            out.append((re.compile('^(?:' + '|'.join(ws) + ')$'), 'pose', (name,) + tuple(x for x in fam if x != name)))
    LEX = out
SKIP_BEFORE = ('if', 'would', 'could', 'might', 'should', 'imagine', 'when', 'unless', 'whether', 'until', 'only')   # 'until ... you only go out with a team': a rule for later, not now (2026-12-13)
NEG = ('not', "isn't", "aren't", "wasn't", "weren't", "don't", "doesn't", "didn't", 'never', "won't", "can't", 'cannot', 'without', 'no', 'stop', 'stops', 'stopped', 'quit')   # "you stop hiding" (2026-12-08)
PAST_SPEAK = ('said', 'told', 'spoke')   # + any speech verb ending in -ed: recalled, not said now
REL_HEADS = ('everything', 'anything', 'nothing', 'something', 'whatever', 'all')   # "everything Dad says"
DETS = ('a', 'an', 'the', 'every', 'each', 'any', 'no', 'some', 'that', 'this', 'those', 'these', 'one')   # "a word Dad says"
# a time phrase, not a relative clause: "the moment Dad says go", "one night Dad shouts", "some nights he whispers"
NOW_NOUNS = ('moment', 'second', 'instant', 'minute', 'way', 'night', 'nights', 'day', 'days', 'morning', 'mornings', 'evening',
             'evenings', 'week', 'weeks', 'year', 'years', 'time', 'times', 'afternoon', 'today', 'tonight')
PRON3 = ('he', 'she')   # "they" is a group ("they laugh at people"), never one named character (2026-12-08)
OBJ_DOERS = ('them', 'him', 'her', 'us', 'people', 'everyone', 'everybody', 'somebody', 'someone', 'nobody', 'kids', 'class', 'crowd')
OBJ_BEFORE = ('to', 'at', 'behind', 'with', 'beside', 'toward', 'towards', 'of', 'for', 'from', 'past', 'near', 'by', 'on', 'into',
              'over', 'around', 'than', 'see', 'sees', 'saw', 'tell', 'tells', 'told', 'ask', 'asks', 'asked', 'wake', 'find', 'finds', 'found', 'hug', 'hugs', 'follow', 'follows')
# speak: the line may come just before the narration names it ("...!" He isn't shouting at the teachers), 2026-12-08
WIN = {'enter': (-4.0, 3.0), 'exit': (-2.0, 5.0), 'move': (-2.5, 3.5), 'turn': (-1.5, 2.5), 'pose': (-1.5, 3.0),
       'arms': (-3.0, 3.0), 'react': (-1.5, 3.0), 'speak': (-3.0, 6.0)}
DESC = {'enter': 'walks in', 'exit': 'leaves', 'move': 'moves', 'turn': 'turns', 'pose': 'does it', 'arms': 'crosses their arms',
        'react': 'reacts', 'speak': 'says something'}


def _aliases(cast):
    al = {}
    for who, c in (cast or {}).items():
        if who.startswith('you_'):
            continue
        for a in [who] + list((c or {}).get('aliases') or []) + ([c['name']] if (c or {}).get('name') else []):
            al[_n(a)] = who
    # the hero "you" may be a named cast member (what-if-bunker: "you" is Mike, cast key pike): "isYou": true
    al['you'] = next((w for w, c in (cast or {}).items() if (c or {}).get('isYou')), 'you')
    return al


def find(words, cast, t0=-1e9, t1=1e9):
    """-> [{who, kind, value, t, i, phrase, obj}] for every action phrase in the narration between t0 and t1."""
    al = _aliases(cast)
    toks = [_n(w['w']) for w in words]
    hits, last3 = [], None
    # inside quotation marks (a line read out, e.g. "Every time you laugh at me"): words, not actions (2026-12-08)
    inq, q = [], False
    for w in words:
        raw = w['w']; opens = raw[:1] in '"“'; closes = raw.rstrip('.,!?;:')[-1:] in '"”' or raw[-1:] in '"”'
        q = q or opens; inq.append(q)
        if closes and (not opens or len(raw) > 1):
            q = False
    for i, w in enumerate(words):
        tk = toks[i]
        if tk in al and tk != 'you' and al[tk] != 'you' and not w.get('who'):   # "you" is 2nd person even as a cast member (c05 2026-12-09)
            last3 = al[tk]
        if w.get('who') or inq[i] or not (t0 <= w['s'] < t1):
            continue
        forms = [tk]
        if tk.endswith('ing') and len(tk) > 5:   # walking -> walk, coming -> come, running -> run
            b = tk[:-3]; forms += [b, b + 'e'] + ([b[:-1]] if len(b) > 2 and b[-1] == b[-2] else [])
        for rx, kind, val in LEX:
            if not any(rx.match(f) for f in forms):
                continue
            nxt = toks[i + 1] if i + 1 < len(toks) else ''
            nxt2 = toks[i + 2] if i + 2 < len(toks) else ''
            if kind == 'go':
                if nxt == 'through' and re.match(r'(one|two|three|four|five|six|seven|eight|nine|ten|\d+|hundreds|dozens|so|too|a)$', nxt2) and (nxt2 != 'a' or (toks[i + 3] if i + 3 < len(toks) else '') in ('lot', 'box', 'pack')):
                    break           # "you go through three phones a month": using them up, nobody walks (secret c04, 2026-12-16)
                if nxt in IN_P or (nxt == 'back' and nxt2 in IN_P):
                    kind = 'enter'
                elif nxt in OUT_P:
                    kind = 'exit'
                elif nxt in MOVE_P:
                    kind = 'move'
                else:
                    break
            if kind == 'move' and tk.startswith('head') and nxt not in MOVE_P + IN_P + OUT_P:
                break               # "head" the noun
            if kind == 'arms' and 'arms' not in (nxt, nxt2):
                break
            if tk.startswith('f') and nxt in ('asleep', 'silent', 'quiet', 'ill', 'sick', 'apart', 'behind', 'for', 'in'):
                break               # "falls asleep / silent / behind / in love": not a body falling (what-if-bunker c05, 2026-12-09)
            # the subject: look back to the clause start (max 6 tokens)
            subj, j = None, i - 1
            # "the watch says a hundred": a thing named right before the speech verb is the one saying it (crush c05 2026-12-14)
            if kind == 'speak' and i >= 2 and toks[i - 2] in ('the', 'a', 'an', 'his', 'her', 'my', 'your', 'their') and toks[i - 1] not in al:
                break
            while j >= 0 and i - j <= 8:
                if words[j].get('who') or re.search(r'[.!?;:"”]$', words[j]['w']):
                    break
                if toks[j] in NEG or toks[j] in SKIP_BEFORE:
                    subj = 'SKIP'; break
                if toks[j].endswith("'d") and toks[j][:-2] in ('you', 'i', 'he', 'she', 'we', 'they', 'it'):
                    subj = 'SKIP'; break   # "you'd moved away", "you'd have known": had / would, not something happening now (bunker c09 2026-12-09)
                obj_pos = j > 0 and toks[j - 1] in OBJ_BEFORE    # "to you", "behind the guard": an object, not the subject
                if toks[j] in al and not obj_pos:
                    subj = al[toks[j]]; break
                if toks[j] in PRON3 and last3:
                    subj = last3; break
                j -= 1
            if subj in (None, 'SKIP'):
                break
            # "she found her taxi driver sitting in her class": the one who was found / seen does it, not the finder (taxi c02, 2026-12-19)
            if tk.endswith('ing') and any(toks[m] in ('find', 'finds', 'found', 'see', 'sees', 'saw', 'catch', 'catches', 'caught', 'notice', 'notices', 'noticed', 'spot', 'spots', 'spotted') for m in range(j + 1, i - 1)):
                break
            # "you need them to laugh": after an infinitive "to", the doer is the object pronoun/noun before it
            if j < i - 1 and toks[i - 1] == 'to' and any(toks[m] in OBJ_DOERS for m in range(j + 1, i - 1)):
                break
            # "Zara asks you to help": reported speech (asks/tells someone TO do something) needs no spoken line (2026-12-08)
            if kind == 'speak' and nxt in ('you', 'him', 'her', 'them', 'me', 'us') and nxt2 == 'to':
                break
            # "She asked if it worked" / "what Mike said": a reported question or a recalled line, not a line spoken now (2026-12-08)
            if kind == 'speak' and (nxt in ('if', 'whether') or (i > 0 and toks[i - 1] == 'what') or (j > 0 and toks[j - 1] == 'what')):
                break
            # "since you last shouted at Dad": a past-tense speech verb in present-tense narration is a memory, not a line
            # spoken now (what-if-bunker c05, 2026-12-09)
            if kind == 'speak' and (tk.endswith('ed') or tk in PAST_SPEAK):
                break
            # "a word Dad says", "everything Mum says": a speech verb inside a clause hanging on a noun is general, not a
            # line spoken now (what-if-bunker c06, 2026-12-09)
            # (inside the clause only: "...on the stage. Mike shouts" is a new sentence)
            in_cl = lambda m: m >= 0 and not words[m].get('who') and not re.search(r'[.!?;:,"”]$', words[m]['w'])
            if kind == 'speak' and in_cl(j - 1) and (toks[j - 1] in REL_HEADS or (in_cl(j - 2) and toks[j - 2] in DETS and toks[j - 1] not in al
                                                                                  and toks[j - 1] not in NOW_NOUNS and toks[j - 1] not in NEG)):
                break
            # "you try to go and sit": an attempt or a wish is not the action (it fails or comes later) (2026-12-08)
            if any(toks[m] in ('try', 'tries', 'trying', 'want', 'wants', 'wanting') for m in range(j + 1, i)):
                break
            # "the corridor laughs": a 3rd-person -s verb never belongs to "you"
            if subj == 'you' and tk.endswith('s') and not tk.endswith('ss') and any(rx.match(f) for f in (tk[:-1], tk[:-2])):
                break
            # "land like a wave": a simile ("like a" / "as a" before it) names no action (2026-12-08)
            if i >= 2 and toks[i - 1] in ('a', 'an', 'the') and toks[i - 2] in ('like', 'as'):
                break
            # "goes back to her book": back to an activity (a book, lunch, work), not a move to a place (2026-12-08)
            if kind == 'move' and nxt == 'back' and nxt2 == 'to' and (toks[i + 4] if i + 4 < len(toks) else '') in ('book', 'books', 'work', 'lunch', 'food', 'phone', 'homework', 'reading', 'drawing'):
                break
            # "you spent ten years hiding": a summary of time gone by, not an action now (bunker c09 2026-12-09)
            if any(toks[m] in ('spent', 'spend', 'spends') for m in range(max(0, i - 5), i)):
                break
            # "hoping to be laughed at", "got laughed at": a passive is done TO the subject, not by them (2026-12-08)
            if tk.endswith('ed') and i > 0 and toks[i - 1] in ('be', 'being', 'been', 'is', 'was', 'were', 'are', 'get', 'gets', 'got', 'getting'):
                break
            # "they laugh at you": nobody does it at themselves
            if kind == 'exit' and nxt == 'out' and toks[i].startswith('lea'):   # "you leave out the part about ...": nobody goes anywhere (2026-12-17)
                break
            if nxt == 'at' and nxt2 in al and al[nxt2] == subj:
                break
            # "if you walk in", "when she turns": the words just before the subject make it hypothetical
            if any(toks[m] in SKIP_BEFORE or toks[m] in NEG for m in range(max(0, j - 2), j)
                   if not re.search(r'[.!?;:]$', words[m]['w'])):
                break
            # "you turn twenty five", "she turns 18": an age, not a body turn (bunker c07, 2026-12-09)
            if kind == 'turn' and (nxt.isdigit() or nxt in ('one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven',
                                                            'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen',
                                                            'nineteen', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety')):
                break
            # "you turn it anyway", "she turns the key": turning a thing, not the body (bunker c08, 2026-12-09)
            if kind == 'turn' and nxt in ('it', 'them', 'the', 'a', 'an', 'that', 'this', 'his', 'her', 'your', 'my', 'their', 'its'):
                break
            # "he tells everyone he fell off his bike": what is TOLD is a story, nobody does it now (secret c03, 2026-12-16:
            # Coach really fell over in the corridor while telling it)
            m = i - 1; told = False
            while m >= 0 and not words[m].get('who') and not re.search(r'[.!?;:]["”]?$', words[m]['w']):
                told = told or toks[m] in ('tell', 'tells', 'told', 'say', 'says', 'said', 'claim', 'claims', 'claimed', 'pretend', 'pretends'); m -= 1
            if told and kind != 'speak' and i - m > 1:
                break
            # a question ("would you turn around?") is not an action
            k = i
            while k < len(words) and not re.search(r'[.!?]["”]?$', words[k]['w']):
                k += 1
            if k < len(words) and words[k]['w'].rstrip('"”').endswith('?'):
                break
            # the object for turns / pointing: the first cast name after the verb within 4 tokens
            obj = None
            for m in range(i + 1, min(len(toks), i + 9)):
                if words[m].get('who'):
                    break
                if toks[m] in al and al[toks[m]] != subj:
                    obj = al[toks[m]]; break
                if re.search(r'[.!?;:]$', words[m]['w']):
                    break
            if kind == 'turn' and obj is None and nxt in ('around', 'back'):
                obj = 'AROUND'
            hits.append({'who': subj, 'kind': kind, 'value': val, 't': w['s'], 'i': i, 'obj': obj,
                         'phrase': ' '.join(x['w'] for x in words[max(j, 0):min(len(words), i + 3)]).strip()})
            break
    return hits


# ---------------------------------------------------------------- before a block is compiled
def autofill(block, words, t0, t1, cast, resolve, notes):
    """Add beats for turns / reactions / gestures the narration names and the block does not direct."""
    beats = block.setdefault('beats', [])
    have = []
    for b in beats:
        t = resolve(b.get('at'))
        if t is None:
            continue
        t = t + float(b.get('delay', 0) or 0)
        for key in ('turn', 'pose', 'face', 'enter', 'exit', 'to'):
            if b.get(key) is not None:
                have.append((b.get('who'), key, t, b.get(key)))
    here = set((block.get('cast') or {}).keys()) | {b.get('who') for b in beats}
    added = 0
    recent = []   # other characters in the order the narration brings them up (for "turns around")
    for h in find(words, cast, t0, t1):
        who, kind = h['who'], h['kind']
        if who not in here:
            continue
        lo, hi = WIN.get(kind, (-1.5, 3))
        near = [x for x in have if x[0] == who and lo - 0.5 <= x[2] - h['t'] <= hi]
        if kind == 'turn':
            if any(x[1] == 'turn' for x in near):
                continue
            tgt = h['obj']
            if tgt == 'AROUND' or tgt is None:
                # turn around: to whoever the narration last brought on behind / near them
                tgt = next((o for o in reversed(recent) if o != who and o in here), None)
            if tgt and tgt in here:
                beats.append({'at': round(h['t'], 3), 'who': who, 'turn': tgt, '_auto': 'narration'}); added += 1
                notes.append(f'narration "{h["phrase"]}": {who} turns to {tgt} (auto beat)')
        elif kind in ('pose', 'arms'):
            if any(x[1] == 'pose' and x[3] in h['value'] for x in near):
                continue
            pose = h['value'][0]
            # "anything he can reach": what somebody is able to do is not done now (2026-12-21, villain c09: Ox let go of the tower and grabbed the hero beside him)
            if next((str(w.get('w') or '').lower() for w in sorted(words, key=lambda w: -w.get('s', 0)) if w.get('s', 9e9) < h['t'] - 0.02), '') == 'can':
                continue
            # "you throw your hands out" is a gesture, nothing is thrown (2026-12-20, villain c04: he pitched like a baseball player)
            if pose == 'throw' and re.search(r'\b(hands?|arms?)\b', ' '.join(str(w.get('w') or w.get('word') or '') for w in words if 0 <= (w['s'] if 's' in w else w.get('start', -9)) - h['t'] + 0.3 < 1.3), re.I):
                continue
            # somebody thrown by a power is not thrown by hand: her staged power pose is the throw (2026-12-21, villain c07: Hazel pitched like a baseball player in the middle of it)
            if pose == 'throw' and any(x[1] == 'pose' and str(x[3]).startswith('power') for x in near):
                continue
            # someone sitting who "jumps" startles in their seat (crush c02 2026-12-14: "Nia jumps, and rubs the back of her
            # hand" at a canteen bench): the face/pose beats show it, a standing jump would lift them off the seat
            if pose == 'jump' and ((block.get('cast') or {}).get(who) or {}).get('seatOn'):
                continue
            if pose in ('point', 'pointUp') and h['obj'] and h['obj'] in here and not any(x[1] == 'turn' for x in near):
                beats.append({'at': round(h['t'] - 0.3, 3), 'who': who, 'turn': h['obj'], '_auto': 'narration'})
            b = {'at': round(h['t'], 3), 'who': who, 'pose': pose, '_auto': 'narration'}
            if pose not in ('sit', 'sitThink', 'sitTalk', 'lie', 'fall', 'fallFwd', 'lieFwd', 'crouch', 'arms_crossed'):
                b['for'] = 1.8
            beats.append(b); added += 1
            notes.append(f'narration "{h["phrase"]}": {who} {pose} (auto beat)')
        elif kind == 'react':
            if any(x[1] == 'face' and x[3] in h['value'] for x in near) or any(x[1] == 'pose' and x[3] in h['value'] for x in near):
                continue
            beats.append({'at': round(h['t'], 3), 'who': who, 'face': h['value'][0], '_auto': 'narration'}); added += 1
            notes.append(f'narration "{h["phrase"]}": {who} face {h["value"][0]} (auto beat)')
        if kind in ('enter', 'move', 'speak'):
            recent.append(who)
    # beats are applied in time order
    beats.sort(key=lambda b: resolve(b.get('at')) if resolve(b.get('at')) is not None else 0)
    return added


# ---------------------------------------------------------------- after the timeline is built
OFF = (-100, 2020)


def _tracks(shots):
    """Per character, what happens on screen, in chapter time: moves, enters, exits, poses, faces, turns."""
    T = {}
    for s in shots:
        S = s['start']
        for a in s.get('actors') or []:
            who = a.get('who')
            if not who or a.get('extra'):
                continue
            R = T.setdefault(who, {'moves': set(), 'enter': set(), 'exit': set(), 'poses': set(), 'faces': set(), 'turns': set(), 'seen': []})
            R['seen'].append((S + float(a.get('from', 0) or 0), s['end'] if a.get('until') is None else S + a['until']))
            if a.get('from') is not None:
                R['enter'].add(round(S + a['from'], 2))
            if a.get('until') is not None:
                R['exit'].add(round(S + a['until'], 2))
            P = a.get('path') or []
            for p, q in zip(P, P[1:]):
                if (p.get('x'), p.get('y')) != (q.get('x'), q.get('y')):
                    R['moves'].add((round(S + p['t'], 2), round(S + q['t'], 2)))
            if P:
                if not (OFF[0] < P[0].get('x', 960) < OFF[1]):
                    R['enter'].add(round(S + P[0]['t'], 2))
                if not (OFF[0] < P[-1].get('x', 960) < OFF[1]):
                    R['exit'].add(round(S + P[-1]['t'], 2))
            prev = None
            for k in a.get('poses') or []:
                if k.get('pose') != prev:
                    R['poses'].add((round(S + k.get('t', 0), 2), k.get('pose') if isinstance(k.get('pose'), str) else 'custom'))
                prev = k.get('pose')
            if a.get('pose'):
                R['poses'].add((round(S, 2), a['pose']))
            for k in a.get('faces') or []:
                R['faces'].add((round(S + k.get('t', 0), 2), k.get('face')))
            if a.get('face'):
                R['faces'].add((round(S, 2), a['face']))
            prev = None
            for k in a.get('facings') or []:
                if prev is not None and k.get('facing') != prev:
                    R['turns'].add(round(S + k['t'], 2))
                prev = k.get('facing')
    return T


def check(shots, words, cast):
    T = _tracks(shots)
    vmap = {}
    for who, c in (cast or {}).items():
        if (c or {}).get('voice'):
            vmap[c['voice']] = who
    probs = []
    for h in find(words, cast):
        who, kind, t = h['who'], h['kind'], h['t']
        lo, hi = WIN[kind]
        R = T.get(who)
        say = f'narration "{h["phrase"]}" at {t:.1f}s: {who} {DESC[kind]}'
        if R is None:
            probs.append(f'{say}, but {who} is not in any shot. Put them in the scene (block cast) or reword the line.')
            continue
        inwin = lambda x: lo <= x - t <= hi
        if kind == 'enter':
            ok = any(inwin(x) for x in R['enter']) or any(a < t + hi and b > t + lo and any(abs(e - a) < 0.5 for e in R['enter']) for a, b in R['moves'])
            # "goes through the inner door": seen from the room they leave, it is an exit through that door (c03, 2026-12-09)
            ok = ok or (words[h['i']]['w'].lower().strip('.,') in ('goes', 'go', 'went') and any(inwin(x) for x in R['exit']))
            # "He steps into the room" after he stood in its doorway: the walk from the door shows it (secret c06, 2026-12-16)
            ok = ok or (words[h['i']]['w'].lower().startswith('step') and any(inwin(a) for a, b in R['moves']))
            fix = f'add a beat {{"at": "{words[h["i"]]["w"]}", "who": "{who}", "enter": true, "to": ...}} and start them offstage'
        elif kind == 'exit':
            # "walks off / away": walking away up the room is leaving too (a canteen whose doors face the camera, 2026-12-08)
            ok = any(inwin(x) for x in R['exit']) or (words[h['i'] + 1]['w'].lower().strip('.,') in ('off', 'away') if h['i'] + 1 < len(words) else False) and any(a < t + hi and b > t + lo for a, b in R['moves'])
            # "steps out (of the lift)": coming out of a place INTO this scene is shown by an entrance (2026-12-08)
            if not ok and h['i'] + 1 < len(words) and words[h['i'] + 1]['w'].lower().strip('.,') == 'out':
                ok = any(-3.0 <= x - t <= 2.0 for x in R['enter'])
            fix = f'add a beat {{"at": ..., "who": "{who}", "exit": true}}'
        elif kind == 'move':
            ok = any(a < t + hi and b > t + lo for a, b in R['moves']) or any(inwin(x) for x in R['enter'] | R['exit'])
            # "goes back to her painting": back to an activity, not a walk: a pose change then shows it (crush c04 2026-12-14)
            nx_ = [w_['w'].lower().strip('.,') for w_ in words[h['i'] + 1:h['i'] + 4]]
            ok = ok or (nx_[:2] == ['back', 'to'] and len(nx_) > 2 and nx_[2] in ('her', 'his', 'their', 'my', 'your', 'the') and any(inwin(x) for x, _ in R['poses']))
            # "Nia leans over / leans closer": a lean pose shows it, the feet stay put (crush c04 2026-12-14)
            ok = ok or (words[h['i']]['w'].lower().startswith('lean') and any(inwin(x) and str(p).lower().startswith(('lean', 'sitlean')) for x, p in R['poses']))
            fix = f'add a beat {{"at": ..., "who": "{who}", "to": <mark or {{"beside": X}}>}}'
        elif kind == 'turn':
            ok = any(inwin(x) for x in R['turns']) or any(a < t + hi and b > t + lo for a, b in R['moves'])
            fix = f'add a beat {{"at": ..., "who": "{who}", "turn": <person or left/right>}}'
        elif kind in ('pose', 'arms'):
            ok = any(inwin(x) and p in h['value'] for x, p in R['poses'])
            # "stands with arms crossed" / "Mike, sitting on the edge": a state, so already in that pose counts (2026-12-08)
            state = kind == 'arms' or any(w.lower().strip('.,').endswith('ing') for w in h['phrase'].split())
            if state:
                ok = ok or any(x <= t + hi and p in h['value'] for x, p in R['poses'])
            # "You sit in the corridor" while already sitting: sitting is a state too (crush c07 2026-12-14)
            if not ok and 'sit' in h['value']:
                cur = [p for x, p in sorted(R['poses']) if x <= t + 0.1]
                ok = bool(cur) and cur[-1] in h['value']
            fix = f'add a beat {{"at": ..., "who": "{who}", "pose": "{h["value"][0]}"}}'
            # seated "jumps" = a startle in the seat (crush c02 2026-12-14): any pose or face change of theirs then shows it
            if not ok and 'jump' in h['value'] and any(s_.get('start', 0) - 0.1 <= t <= s_.get('end', 1e9) and any(a_.get('id') == who and a_.get('seatOn') for a_ in s_.get('actors') or []) for s_ in shots):
                ok = any(inwin(x) for x, _ in R['poses']) or any(inwin(x) for x, _ in R['faces'])
        elif kind == 'react':
            ok = any(inwin(x) and f in h['value'] for x, f in R['faces']) or any(inwin(x) and p in h['value'] for x, p in R['poses'])
            fix = f'add a beat {{"at": ..., "who": "{who}", "face": "{h["value"][0]}"}}'
        else:  # speak: their own line follows
            ok = any((vmap.get(w.get('who'), w.get('who')) == who) and lo <= w['s'] - t <= hi for w in words if w.get('who'))
            ok = ok or any(inwin(x) and p == 'talk' for x, p in R['poses'])   # reported speech ("Dad says the copper is..."): shown talking (c02, 2026-12-09)
            fix = f'give {who} a line right after it: {{{who}}}"..."'
        if not ok:
            probs.append(f'{say}, but nothing on screen shows it ({fix}).')
    return probs
