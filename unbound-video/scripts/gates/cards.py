"""Pipeline 3: the shot card (owner 2026-12-09, workflow review: "make the board plan much more detailed so the staging
review doesn't find so many errors"; references/workflow-review-2026-12-09.md).

Measured on what-if-bunker c01-c03: ~75 board-review "no"s in 15 rounds. Most were decidable BEFORE any board:
a key prop too small to recognise (~15), a motion too small to see (~12), night not shown (~9). A show row now carries
a card that says what the viewer must get, and code checks it from the timeline data:

  "card": {"reads": "something is trying to get in, at night",     # always: what a stranger must understand (12+ chars)
           "light": "night",                                      # optional; default = the row's "when" (carried)
           "key": ["hatch"],                                      # see-words whose thing must be BIG enough to read
           "change": ["scratches"],                               # see-words whose thing must visibly MOVE on this line
           "frame": {"radio": "set:@bunker_radio"}}               # things the reads names that no said word shows: must be in frame

A thing (a room piece or prop) that "reads" names must be shown by the row: a see-word, card.frame, or the room of the
shot. c04/c05 2026-12-09: the radio, the intercom and the notebook were in the reads but not in the shot, and only the
reviewer found it. card.frame entries become musts at the board moment, so stagecheck checks them in frame.

Only chapters under pipeline 3 are checked: an episode with "pipeline": 3, or <episode>/pipeline3.json
{"from": "c04"} (rules are frozen per episode; the owner moved what-if-bunker c04-c09 onto it, 2026-12-09).
"""
import glob
import json
import os
import re

import continuity

NIGHT_MIN_DEPTH = 0.6   # what-if-bunker c02: a 0.64-0.7 blue blackout read as night; lower ones came back "reads as day"
KEY_MIN_AREA = 0.006    # a key prop/item covers >= 0.6% of the frame at its board moment (0.12% passed a phone nobody saw)
KEY_MIN_HEAD = 0.075   # a held key prop: its holder's head >= 7.5% of the frame height (c01: the approved phone shot is 8.1%; the rejected ones were wide shots)
CHANGE_BEFORE, CHANGE_AFTER = 0.7, 1.5
# poses that move by themselves while held (engine/lib/character.js pose cycles, engine/lib/dog.js): holding one IS a change
LOOP_POSES = {'walk', 'run', 'tow', 'towed', 'pushup', 'write', 'sneak', 'wave', 'talkhands', 'jump', 'type', 'float', 'laugh',
              'strain', 'twistCap', 'shiver', 'dance', 'climb', 'ride', 'cry', 'bark', 'wag', 'limp', 'scratch', 'collarHeld', 'sitTremble', 'windowHang'}


# words that are room-piece name parts but not things a reads can ask to see
NOT_THINGS = {'back', 'off', 'open', 'early', 'inner', 'spare', 'flat', 'rig', 'stage', 'store', 'supply', 'leaf', 'light',
              'step', 'seata', 'seatb', 'chaira', 'chairb', 'dad', 'mum', 'room', 'wall', 'floor', 'night', 'day', 'the',
              'and', 'spr', 'occ', 'plate', 'left', 'right', 'top', 'side', 'big', 'small', 'old', 'new', 'set', 'teacher',
              'behind', 'front', 'out', 'round', 'gold', 'head', 'hand',   # owner 2026-12-21 "yes add the seven words": they came in from piece names (crowdBehind, carFront, outOfOrder, round_bush1, goldArrow, bed_head_panel1, hand_sanitiser1)
              'still', 'quiet', 'very', 'hall'}   # 2026-12-14: words of speech ('it's very quiet', 'still') and the room itself, not things to show
_VOCAB = {}


def _toks(s):
    return {w.lower() for w in re.findall(r'[A-Za-z]{3,}', re.sub(r'([a-z])([A-Z])', r'\1 \2', str(s)))}


def thing_vocab(ep, room_dir):
    """object words: room pieces in the library + props/items/rooms named in the episode's see targets, minus people
    and the room-name parts that are not pieces (bunker, street...)"""
    if room_dir in _VOCAB:
        base, rooms = _VOCAB[room_dir]
    else:
        base, rooms = set(), set()
        for f in glob.glob(os.path.join(room_dir, '*', 'room.json')):
            rooms |= _toks(os.path.basename(os.path.dirname(f)))
            try:
                fu = json.load(open(f, encoding='utf-8')).get('furniture') or []
            except (OSError, ValueError):
                continue
            for x in fu if isinstance(fu, list) else []:
                if isinstance(x, dict) and x.get('id'):
                    base |= _toks(x['id'])
        _VOCAB[room_dir] = (base, rooms)
    things = set(base)
    for ch in ep.get('chapters') or []:
        for r in ch.get('show') or []:
            for v in (r.get('see') or {}).values():
                for t in (v if isinstance(v, list) else [v]):
                    k, _, val = str(t).partition(':')
                    if k in ('prop', 'item'):
                        things |= _toks(val.split('.')[0])
    people = set()
    for k, c in (ep.get('cast') or {}).items():
        people |= {k.lower()} | (_toks(c.get('name', '')) if isinstance(c, dict) else set())
    return (things - (rooms - base)) - people - NOT_THINGS


def _in_shot(shot, room_dir, w):
    """the see-target that shows thing w in this shot, or None: a piece of the shot's room (item:<id>), or a prop in it
    (prop:<type>, lying around or held)"""
    room = continuity.room_of(shot)
    if room:
        try:
            fu = json.load(open(os.path.join(room_dir, room, 'room.json'), encoding='utf-8')).get('furniture') or []
        except (OSError, ValueError):
            fu = []
        for x in fu if isinstance(fu, list) else []:
            if isinstance(x, dict) and x.get('id') and w in _toks(x['id']) and (w != 'street' or 'light' in _toks(x['id'])):
                return 'item:' + x['id']
    props = [p.get('type') for p in shot.get('props') or []]
    for a in shot.get('actors') or []:
        for h in [a.get('hold'), a.get('holdBack')] + [k.get('prop') for k in a.get('holds') or []]:
            props.append(h.get('type') if isinstance(h, dict) else h)
    for p in props:
        if isinstance(p, str) and w in _toks(p):
            return 'prop:' + p
    return None


def _named(reads, things):
    low = reads.lower()
    # owner 2026-12-20: "street" alone is the place, not a thing; only "street light" / "street lamp" asks for the lamp; 2026-12-21 (owner: "yes switch it on"): "Hazel stands alone" is a verb, only "a / the / fruit ... stand" is the thing; "on his chest" is the body, "a / the / toy chest" the furniture
    return {w for w in things if re.search(r'\bstreet[ -]?(light|lamp)s?\b' if w == 'street' else r'\b(a|an|the|his|her|its|their|fruit|market|news|food|music|display)\s+stands?\b' if w == 'stand' else r"(?<!\bhis )(?<!\bher )(?<!\bits )(?<!\btheir )(?<!\byour )(?<!\bmy )(?<!\bown )(?<!'s )(?<!\btwo )\bchests?\b" if w == 'chest' else r'\b' + re.escape(w) + r'(s|es)?\b', low)}


def p3(ep_dir, ep, cid):
    if int((ep or {}).get('pipeline', 1)) >= 3:
        return True
    p = os.path.join(ep_dir, 'pipeline3.json')
    try:
        frm = json.load(open(p, encoding='utf-8')).get('from') if os.path.exists(p) else None
    except (OSError, ValueError):
        return False
    return bool(frm) and str(cid) >= str(frm)


def strict(ep_dir, ep, cid):
    """checks added 2026-12-09 evening (reads names a thing / a skip word, giant prop, hand-over jump) run only on chapters
    not yet staged when they went live: a chapter in review keeps the rules it was staged under (owner 2026-12-09, "dont
    make things more difficult and time consuming"). pipeline3.json "strict_from"; a pipeline-3 episode has them everywhere."""
    if int((ep or {}).get('pipeline', 1)) >= 3:
        return True
    p = os.path.join(ep_dir, 'pipeline3.json')
    try:
        frm = json.load(open(p, encoding='utf-8')).get('strict_from') if os.path.exists(p) else None
    except (OSError, ValueError):
        return False
    return bool(frm) and str(cid) >= str(frm)


def _rows_with_when(ch):
    """show rows with their carried "when" (a row's when carries forward to later rows)"""
    out, cur = [], None
    for r in ch.get('show') or []:
        cur = r.get('when') or cur
        out.append((r, cur))
    return out


def _shot_at(shots, t):
    for s in shots:
        if s['start'] <= t < (s.get('end') or s['start'] + 1e9):
            return s
    return shots[-1] if shots else None


def night_look(shot, t, room_dir):
    """is the picture lit for night at chapter time t? A night/dusk room, or a dark tint over it (fx blackout 'out' /
    a flicker that ends dark) at depth >= NIGHT_MIN_DEPTH."""
    room = continuity.room_of(shot)
    rt = continuity.room_time(room_dir, room) if room else None
    if rt in ('night', 'dusk'):
        return True, f'{room} is a {rt} room'
    if rt == 'any':   # a closed place without a window (cellar, steel room) looks the same day and night (2026-12-16)
        return True, f'{room} has no window'
    lt, state, why = t - shot['start'], False, f'{room or "the set"} is lit as {rt or "day"} and no dark tint is on'
    for f in sorted([f for f in shot.get('fx') or [] if f.get('type') == 'blackout'], key=lambda f: f.get('t') or 0):
        t0, depth, mode = float(f.get('t') or 0), f.get('depth', 0.82), f.get('mode', 'flicker')
        if t0 > lt or (f.get('until') is not None and lt > f['until']):
            continue
        dark = (mode == 'out') or (mode == 'flicker' and lt >= t0 + (f.get('dur') or 1.2) and (f.get('end') or 'dark') == 'dark')
        if mode == 'in':
            state, why = False, 'the lights came back on (blackout "in")'
        elif dark:
            state = depth >= NIGHT_MIN_DEPTH
            why = f'dark tint depth {depth:g}' + ('' if state else f' (night needs >= {NIGHT_MIN_DEPTH})')
    return state, why


def _target_moves(shot, target, t):
    """does this see-target visibly change in [t - 0.7, t + 1.5] (chapter time)? From the data, per target."""
    kind, val = target.split(':', 1)
    a, b = t - shot['start'] - CHANGE_BEFORE, t - shot['start'] + CHANGE_AFTER
    inw = lambda x: isinstance(x, (int, float)) and a <= x <= b
    def run(e):   # an event counts while it RUNS: [t, t + dur] overlaps the window
        an = e.get('anim') if isinstance(e.get('anim'), dict) else {}
        d = float(e.get('dur') or an.get('dur') or 0)
        return any(isinstance(x, (int, float)) and x <= b and x + d >= a for x in (e.get('t'), an.get('t'), (e.get('t') or 0) + e['breakAt'] if e.get('anim') == 'break' and isinstance(e.get('breakAt'), (int, float)) else None))   # a thing that breaks changes when it breaks (2026-12-16)
    if kind == 'act':
        who, pose = (val.split('.', 1) + [''])[:2]
        for ac in shot.get('actors') or []:
            if ac.get('who') != who:
                continue
            P = ac.get('poses') or []
            if any(inw(p.get('t')) and (k == 0 or p.get('pose') != P[k - 1].get('pose')) for k, p in enumerate(P)):
                return True
            held = [p for p in P if isinstance(p.get('t'), (int, float)) and p['t'] <= b]
            if held and str(held[-1].get('pose', '')).split('|')[0] in LOOP_POSES:   # a cycling pose (write, bark...) moves anyway
                return True
            pts = ac.get('path') or []
            if any(inw(q.get('t')) and k and (q['x'], q['y']) != (pts[k - 1]['x'], pts[k - 1]['y']) for k, q in enumerate(pts)):
                return True
        return False
    if kind == 'anim':
        what = val.split('.', 1)[0]
        evs = [p for p in shot.get('props') or [] if what in (p.get('type'), p.get('of'), p.get('id'))]
        evs += [i for i in ((shot.get('set') or {}).get('items') or []) if isinstance(i, dict) and what in (i.get('id'), i.get('of')) and i.get('anim')]
        return any(run(e) for e in evs)
    if kind == 'fx':
        return any(f.get('type') == val and run(f) for f in shot.get('fx') or [])
    if kind in ('prop', 'item', 'bubble', 'overlay'):
        evs = [e for e in list(shot.get('props') or []) + list(shot.get('bubbles') or []) + list(shot.get('overlays') or [])
               if val in (e.get('type'), e.get('of'), e.get('id'), e.get('kind'))]
        return any(run(e) for e in evs)
    return True


def check(ep_dir, ep, ch, shots, words, musts, board_times, room_dir):
    """-> problems (strings). board_times: [(t, say)] from gates.board_lines (the board moment of each row)."""
    if not p3(ep_dir, ep, ch['id']):
        return []
    probs = []
    bt = {say: t for t, say, *_ in board_times}
    things = thing_vocab(ep, room_dir)
    # owner 2026-12-09 time review (freeze): the plan checks added this evening (skip word, reads names a thing, giant prop,
    # hand-over, several actions in one framing) run only in a pipeline-3 episode, never in one already being made
    ST = int((ep or {}).get('pipeline', 1)) >= 3
    for r, when in _rows_with_when(ch):
        say, card = r.get('say', ''), r.get('card')
        tag = f'card "{say[:50]}"'
        if not isinstance(card, dict) or len((card.get('reads') or '').strip()) < 12:
            probs.append(f'{tag}: no card.reads (what a stranger must understand from the picture, 12+ characters)')
            continue
        see = r.get('see') or {}
        # a word gate 2 decided is told only ("skip") has no picture: reads may not ask the reviewer to see it (c05
        # 2026-12-09: skip "diary", reads "Dad sleeping: not a diary" -> a reviewer "no" the owner had to answer)
        for w, why in (r.get('skip') or {}).items() if ST else ():
            if w not in see and re.search(r'\b' + re.escape(w.lower()) + r'\b', card['reads'].lower()):
                probs.append(f'{tag}: card.reads asks to see "{w}", which this row skips as told only ({str(why)[:60]}): '
                             f'say in reads only what the picture shows')
        for fld in ('key', 'change'):
            for w in card.get(fld) or []:
                if w not in see:
                    probs.append(f'{tag}: card.{fld} names "{w}", which is not a word in "see"')
        t = bt.get(say)
        frame = card.get('frame') or {}
        if not isinstance(frame, dict):
            probs.append(f'{tag}: card.frame must be {{"thing": "item:<id>" | "prop:<type>" | "set:@<room>"}}')
            frame = {}
        for w, tgt in frame.items():
            if not isinstance(tgt, str) or tgt.partition(':')[0] not in ('item', 'prop', 'set'):
                probs.append(f'{tag}: card.frame "{w}": {tgt!r} is not item:<id>, prop:<type> or set:@<room>')
            elif t is not None:   # a must at the board moment: stagecheck checks it is in frame (boardmust)
                kind, val = tgt.split(':', 1)
                musts.append({'t': round(t, 3), 'kind': kind, 'who': '', 'what': val, 'word': w, 'line': say[:80], 'target': tgt,
                              'card_frame': True})
        shown = set()
        for v in list(see.values()) + list(frame.values()) + list(frame.keys()):
            for x in (v if isinstance(v, list) else [v]):
                shown |= _toks(str(x).partition(':')[2] or x)
        # a word of the line that has its own thing (cup=prop:mug) is that thing, not another one of the same name in the room (2026-12-21)
        shown |= {str(k).lower() for k, v in see.items() if any(str(x).partition(':')[0] in ('prop', 'item', 'overlay') for x in (v if isinstance(v, list) else [v]))}
        shot = _shot_at(shots, t) if t is not None else None
        room = continuity.room_of(shot) if shot else None
        miss = [] if not ST else sorted(w for w in _named(card['reads'], things) - shown - _toks(room or '') if not any(w.startswith(x) or x.startswith(w) for x in shown))
        auto = {w: _in_shot(shot, room_dir, w) for w in miss} if shot else {}
        for w, tgt in auto.items():   # it is in the shot: it must also be in frame at the board moment (stagecheck boardmust)
            if tgt:
                kind, val = tgt.split(':', 1)
                musts.append({'t': round(t, 3), 'kind': kind, 'who': '', 'what': val, 'word': w, 'line': say[:80], 'target': tgt,
                              'card_frame': True})
        miss = [w for w in miss if not auto.get(w)]
        for w in miss:
            probs.append(f'{tag}: card.reads names the {w}, but this row does not show it (no see-word, not card.frame, not the '
                         f'room {room or "?"}, not in the shot): add it to the shot and card.frame {{"{w}": "item:<id>" | "prop:<type>" | "set:@<room>"}} (then it must be '
                         f'in frame at the board moment; a part painted into the room picture: "set:@<room>"), or say in reads only what the picture shows')
        if t is None:
            continue
        want = card.get('light') or when
        if shot and want in ('night', 'dusk', 'day'):
            dark, why = night_look(shot, t, room_dir)
            if want in ('night', 'dusk') and not dark:
                probs.append(f'{tag}: the card says {want}, but at the board moment ({t:.1f}s) {why}: use the night room or a '
                             f'dark tint (fx blackout "out", depth >= {NIGHT_MIN_DEPTH})')
            elif want == 'day' and dark:
                probs.append(f'{tag}: the card says day, but at the board moment ({t:.1f}s) {why}')
        for w in card.get('change') or []:
            # 2026-12-13: a change is looked for when its own word is said ("You jump, you hang, and you pull": the jump is at
            # "jump", 2 s before the board moment), in the shot of that word; the board moment only if the word is not found
            tw = [x['s'] for x in words or [] if t - 8 <= x.get('s', -99) <= t + 5
                  and re.sub(r'[^a-z]', '', x['w'].lower()).startswith(re.sub(r'[^a-z]', '', w.lower()))]
            tc = max(tw) if tw else t
            shot_c = _shot_at(shots, tc) or shot
            for tgt in (see.get(w) if isinstance(see.get(w), list) else [see.get(w)]):
                if tgt and shot_c and not _target_moves(shot_c, tgt, tc) and not (shot and _target_moves(shot, tgt, t)):
                    probs.append(f'{tag}: card.change "{w}" -> {tgt}: nothing about it changes within -{CHANGE_BEFORE}/+{CHANGE_AFTER} s of '
                                 f'the board moment ({t:.1f}s): start its anim / pose / fx there')
    if ST:
        probs += prop_checks(shots)
        for r in ch.get('show') or []:
            for who, poses in multi_actions(r.get('say', ''), musts, shots):
                probs.append(f'"{r["say"][:60]}": {who} does {len(poses)} actions ({", ".join(poses)}) in one shot: cut to a '
                             f'close-up per action or split the row')
    keyw = {(r.get('say', '')[:80], w) for r in ch.get('show') or [] for w in ((r.get('card') or {}).get('key') or [])}
    for m in musts:
        if (m.get('line'), m.get('word')) in keyw:
            m['key'] = True
    return probs


# a line naming 2+ actions of one person staged in ONE framing gives a board still where none reads (what-if-bunker c06
# 2026-12-09, "You pull at the wheel, then at the helmet, but your hands won't work": three moves in one medium shot, most
# of the chapter's "no"s). Held states and talk are not actions; actions within MULTI_SPAN s all show on the motion strip
# (before / at / after, 0.7 s each way). Calibrated on what-if-every-laugh + bunker c01-c06: approved lines are not flagged.
HELD_POSES = {'sit', 'stand', 'idle', 'hold', 'talk', 'sitTalk', 'lie', 'lieFwd', 'crouch', 'think', 'sitThink', 'talkhands', 'phone'}
MULTI_SPAN = 1.4


def _framing(shot, lt):
    """(camera cuts up to shot-local time lt, cx, cy, zoom)"""
    tr = [k for k in ((shot.get('camera') or {}).get('track') or []) if isinstance(k, dict) and isinstance(k.get('t'), (int, float))]
    if not tr:
        return 0, 960, 540, 1
    k = ([k for k in tr if k['t'] <= lt] or tr[:1])[-1]
    return sum(1 for x in tr if x.get('cut') and x['t'] <= lt), k.get('cx', 960), k.get('cy', 540), k.get('zoom') or 1


def one_framing(shots, ts):
    """do all chapter times ts fall in one shot, with no camera cut and no big reframe (zoom x1.25, 250/200 px) between?"""
    sh = {next((i for i, s in enumerate(shots) if s['start'] <= t < (s.get('end') or 1e9)), None) for t in ts}
    if None in sh or len(sh) != 1:
        return False
    s = shots[sh.pop()]
    F = [_framing(s, t - s['start']) for t in ts]
    zs = [f[3] for f in F]
    return (len({f[0] for f in F}) == 1 and max(zs) / min(zs) < 1.25 and max(f[1] for f in F) - min(f[1] for f in F) < 250
            and max(f[2] for f in F) - min(f[2] for f in F) < 200)


def multi_actions(say, musts, shots):
    """-> [(who, [poses])]: a row whose see-words name 2+ distinct actions of one person, all in one framing"""
    by = {}
    for m in musts:
        if m.get('kind') == 'act' and m.get('who') and m.get('line') == say[:80] and not m.get('card_frame'):
            p = str(m.get('what') or '').split('|')[0]
            if p and p not in HELD_POSES and isinstance(m.get('t'), (int, float)):
                by.setdefault(m['who'], {}).setdefault(p, []).append(m['t'])
    out = []
    for who, P in by.items():
        ts = sorted(t for v in P.values() for t in v)
        if len(P) >= 2 and ts[-1] - ts[0] > MULTI_SPAN and one_framing(shots, ts):
            out.append((who, sorted(P, key=lambda p: min(P[p]))))
    return out


TAKE_POSES = {'reach', 'give', 'take', 'grab', 'catch', 'slide'}
GIANT = 2.5   # a loose handheld thing drawn > 2.5x its held size floats giant in the room (c05 2026-12-09: notebook at 4.2)


def prop_checks(shots, t0=0):
    """handheld things: drawn giant in the room, or jumping between hands with nobody reaching (c05 2026-12-09: the
    notebook vanished at each hand-over, and floated giant mid-room)"""
    probs, held = [], {}
    typ = lambda p: p.get('type') if isinstance(p, dict) else p
    scl = lambda p: (p.get('scale') if isinstance(p, dict) and isinstance(p.get('scale'), (int, float)) else 1)
    for s in shots:
        for a in s.get('actors') or []:
            for h in [a.get('hold'), a.get('holdBack')] + [k.get('prop') for k in a.get('holds') or []]:
                if typ(h):
                    held[typ(h)] = max(held.get(typ(h), 0), scl(h))
    for i, s in enumerate(shots):
        at = f'shot {i + 1} ({s["start"]:.1f}s)'
        for p in s.get('props') or [] if s.get('actors') else []:   # a shot with nobody in it is an insert: big is the point
            if p.get('type') in held and scl(p) > GIANT * held[p['type']]:
                probs.append(f'{at}: the {p["type"]} is drawn at scale {scl(p):g}, {scl(p) / held[p["type"]]:.1f}x its held size: it floats '
                             f'giant in the room. For a close look at it, frame a close-up (camera) instead')
        starts, ends = [], []   # (type, t, who)
        for a in s.get('actors') or []:
            for k in a.get('holds') or []:
                if typ(k.get('prop')) and isinstance(k.get('t'), (int, float)) and k['t'] > 0.05:
                    starts.append((typ(k['prop']), k['t'], a.get('who')))
                if typ(k.get('prop')) and isinstance(k.get('until'), (int, float)):
                    ends.append((typ(k['prop']), k['until'], a.get('who')))
        poses = {a.get('who'): [(q.get('t'), str(q.get('pose', '')).split('|')[0]) for q in a.get('poses') or []] for a in s.get('actors') or []}
        def reached(who, t):   # a take/give pose is on at the moment, or started in the 0.8 s before
            P = sorted((pt, po) for pt, po in poses.get(who, []) if isinstance(pt, (int, float)))
            on = [po for pt, po in P if pt <= t + 0.1]
            return bool(on and on[-1] in TAKE_POSES) or any(t - 0.8 <= pt <= t + 0.1 and po in TAKE_POSES for pt, po in P)
        for ty, t, taker in starts:
            for ty2, t2, giver in ends:
                if ty2 == ty and abs(t2 - t) <= 0.1 and taker != giver and not (reached(taker, t) or reached(giver, t)):
                    probs.append(f'{at}: the {ty} passes from {giver} to {taker} at {t:.2f}s and neither is reaching or giving then '
                                 f'({"/".join(sorted(TAKE_POSES))} pose on, or started in the 0.8 s before): it seems to jump between them')
    return probs


def reviewer_reads(ch):
    """{say: reads} for the board todo"""
    return {r.get('say', ''): (r.get('card') or {}).get('reads') for r in ch.get('show') or [] if (r.get('card') or {}).get('reads')}

