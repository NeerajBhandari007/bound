"""CONTINUITY: the script supervisor's log, checked from the timeline (pipeline fix 3, owner 2026-12-09 root-cause review).

What it catches: "On Monday morning" said over the night bedroom. A tray that leaves a hand mid-shot and goes nowhere.
A lunchbox that is in a hand at the end of one shot and gone at the start of the next, in the same room.

The breakdown (film breakdown sheets: INT/EXT, DAY/NIGHT, story day). Rows of a chapter's "show" table may carry
    "when":  "day" | "dusk" | "night"    the light the viewer should see (carries forward to the next rows)
    "place": "bedroom"                   the room (carries forward; matched by prefix, so bedroom_day is a bedroom);
                                         a list for a row that cuts between places: ["garden", "airlock"]
    "day":   "Mon"                       the story day (printed on the breakdown sheet; carries forward)
From "pipeline": 2 the first show row of every chapter must give "when" and "place".

Checks (all from data, nothing is rendered):
  tod       (rooms tagged time 'any' are windowless and skip it) the room's "time" (room.json) disagrees with the row's "when", or with a time word said during the shot
            (morning / afternoon -> day; evening -> dusk or night; night / midnight / bedtime -> night)
  place     the shot's room is not the row's "place"
  propgone  a held prop leaves a hand mid-shot ("until") and is not handed to anyone, dropped or thrown (no prop, fx or
            sprite of that kind in the shot after that moment)
  propcut   someone holds a prop at the end of a shot and, in the next shot in the same room, is there but not holding it
"""
import json
import os
import re

DAY_W = re.compile(r"\b(morning|mornings|breakfast|sunrise|dawn|afternoon|noon|midday|daylight|sunny)\b")
EVE_W = re.compile(r"\b(evening|sunset|dusk|dinner|supper)\b")
NIGHT_W = re.compile(r"\b(night|nights|tonight|midnight|bedtime|moonlight|overnight)\b")
NOT_NOW = re.compile(r"\b(?:every|each)\s+(?:single\s+)?nights?\b|\bthe\s+night\s+(?:you|i|he|she|we|they)\s+(?:was|were)\s+born\b"
                    r"|\b(?:last|yesterday|tomorrow)\s+(?:night|evening)\b|\b(?:before|after)\s+(?:dinner|supper|dark)\b"
                    r"|\b(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\d{1,2})\s+(?:o'clock\s+)?at\s+night\b")   # a time named, not the time now: "she started it last night", "ten at night", "before dinner" (what-if-weakest c04 2026-12-13)   # a habit or a memory, not the time now (bunker c09 2026-12-09)
NOT_NOW2 = re.compile(r"\b(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)\s+(?:night|nights|evening)\b|\bno\s+more\s+nights?\b")   # another day's night ("Tuesday night"), a rule for later ("no more nights"): not now (2026-12-13)
SMALL_HOURS = re.compile(r"\b(?:one|two|three|four|five|[1-5])\s+in\s+the\s+morning\b|\b(?:one|two|three|four|five|[1-5])\s*a\.?m\.?(?=\W|$)")   # "two in the morning", "two a.m.": still night (2026-12-13)
OK_TIME = {'day': {'day'}, 'dusk': {'dusk', 'night'}, 'night': {'night', 'dusk'}}   # a dusk room reads as evening or night


def room_of(shot):
    """the 3D room a timeline shot shows (from its plate image: rooms/<name>/plate.jpg) or None"""
    st = shot.get('set')
    for it in (st or {}).get('items', []) if isinstance(st, dict) else []:
        if isinstance(it, dict) and it.get('plate') and isinstance(it.get('src'), str):
            m = re.match(r'rooms/([^/]+)/', it['src'])
            if m:
                return m.group(1)
    return None


_TIMES = {}


def room_time(room_dir, room):
    if room not in _TIMES:
        try:
            _TIMES[room] = json.load(open(os.path.join(room_dir, room, 'room.json'), encoding='utf-8')).get('time')
        except (OSError, ValueError):
            _TIMES[room] = None
    return _TIMES[room]


def row_times(ch, words):
    """[(t0, row)] for each show row, timed by its first words in the voice track; carried fields filled in"""
    toks = [re.sub(r"[^a-z0-9']", '', w['w'].lower()) for w in words]
    out, cur, carry = [], 0, {}
    for r in ch.get('show') or []:
        for k in ('when', 'place', 'day'):
            if r.get(k):
                carry[k] = r[k]
        seq = [s for s in (re.sub(r"[^a-z0-9']", '', w.lower()) for w in r.get('say', '').split()[:6]) if s]
        hit = next((i for i in range(cur, len(toks) - len(seq) + 1) if seq and toks[i:i + len(seq)] == seq), None)
        if hit is None and len(seq) > 3:   # 2026-12-13: a row whose text differs from the voice after a few words ("buzzes. Nia.")
            seq = seq[:3]
            hit = next((i for i in range(cur, len(toks) - len(seq) + 1) if toks[i:i + len(seq)] == seq), None)
        if hit is None:
            continue
        cur = hit + 1
        out.append((words[hit]['s'], dict(r, **carry)))
    if not out and ch.get('when'):
        out.append((0.0, {'when': ch['when'], 'place': ch.get('place')}))
    return out


def said_time(words, t0, t1):
    txt = ' '.join(w['w'].lower() for w in words if t0 <= w['s'] < t1)
    txt = SMALL_HOURS.sub(' midnight ', txt); txt = NOT_NOW2.sub(' ', txt)
    txt = NOT_NOW.sub(' ', txt)   # "every single night", "the night you were born": a habit or a memory, not the time now
    if NIGHT_W.search(txt):
        return 'night', NIGHT_W.search(txt).group(0)
    if EVE_W.search(txt):
        return 'dusk', EVE_W.search(txt).group(0)
    if DAY_W.search(txt):
        return 'day', DAY_W.search(txt).group(0)
    return None, None


def held(a, t):
    """prop types actor a holds at shot-local time t"""
    out = set()
    for h in a.get('holds') or []:
        if (h.get('t') or 0) <= t and (h.get('until') is None or t < h['until']):
            out.add(str((h.get('prop') or {}).get('type')))
    return out


def check(ch, shots, words, room_dir, strict=False):
    """-> list of problem strings (each starts with its check name)"""
    probs = []
    rows = row_times(ch, words)
    if strict and (ch.get('show') or []) and not ((ch['show'][0].get('when') and ch['show'][0].get('place')) or ch.get('when')):
        probs.append('breakdown: the first show row needs "when" (day/dusk/night) and "place" (the room): the breakdown '
                     'sheet the continuity check reads (pipeline fix 3)')
    for r in ch.get('show') or []:   # the tags themselves must agree with the words
        sw, word = said_time([{'w': x, 's': 0} for x in r.get('say', '').split()], -1, 1)
        if sw and r.get('when') and not any(w_ in OK_TIME[sw] for w_ in (r['when'] if isinstance(r['when'], list) else [r['when']])):
            probs.append(f'tod: the row "{r["say"][:50]}" says "{word}" but is tagged when: {r["when"]}')
    for i, s in enumerate(shots):
        room = room_of(s)
        t0, t1 = s['start'], s.get('end', shots[i + 1]['start'] if i + 1 < len(shots) else s['start'] + 3)
        row = next((r for rt, r in reversed(rows) if rt <= t0 + 0.3), None)
        if room:
            rt_ = room_time(room_dir, room)
            if rt_ == 'any':   # a windowless room (room module: time = 'any') looks the same at every hour
                rt_ = None
            sw, word = said_time(words, t0, t1)
            want = (row or {}).get('when')
            # a row that cuts between times (bed at night / the walk to school) lists them, like place (crush c05 2026-12-14)
            if rt_ and want and not any(rt_ in OK_TIME.get(w_, {w_}) for w_ in (want if isinstance(want, list) else [want])):
                probs.append(f'tod: shot {i + 1} ({t0:.1f}s) shows {room} ({rt_}) but the breakdown says {want}: use the {want} room')
            elif rt_ and sw and rt_ not in OK_TIME[sw]:
                probs.append(f'tod: shot {i + 1} ({t0:.1f}s) the voice says "{word}" over {room}, which is lit for {rt_}: '
                             f'use a {sw} room (e.g. {room.split("_")[0]}_{sw}), or tag the row "when" if the word is not about now')
            place = (row or {}).get('place')
            # a row that cuts between places (the dog outside / the family inside) lists them: "place": ["garden", "airlock"]
            places = place if isinstance(place, list) else [place]
            if place and not any(room.startswith(str(p_).split('_')[0]) for p_ in places):
                probs.append(f'place: shot {i + 1} ({t0:.1f}s) shows {room} but the breakdown says {place}')
        # daylight: a power cut in DAYTIME never darkens the picture; lamps, windows and screens go off instead (owner
        # 2026-12-09 bunker draft: the street and garden went dark at noon). A night/dusk row may use a dark tint.
        if room and room_time(room_dir, room) == 'day' and (row or {}).get('when') not in ('night', 'dusk'):
            for f in s.get('fx') or []:
                if f.get('type') == 'blackout' and float(f.get('depth', 0.82) or 0) > 0:
                    probs.append(f'daylight: shot {i + 1} ({t0:.1f}s) {room} is in daylight but fx blackout "{f.get("mode", "flicker")}" '
                                 f'darkens the whole picture: in day, switch the lights off instead (windows, lamps, screens: '
                                 f'_off rooms, window sprites); the dark tint is for night only')
                    break
        # cause: a flicker shows only when the story causes it on this line (owner 2026-12-09: "it still flickers when he
        # is not in panic"). The fx names its cause in words said within 4 s; no cause on this line, no flicker.
        for f in s.get('fx') or []:
            if f.get('type') == 'blackout' and f.get('mode', 'flicker') == 'flicker':
                ft = t0 + float(f.get('t') or 0)
                near = ' '.join(re.sub(r"[^a-z0-9' ]", '', w['w'].lower()) for w in words if ft - 4 <= w['s'] <= ft + 4)
                cz = re.sub(r"[^a-z0-9' ]", '', str(f.get('cause') or '').lower()).strip()
                if len(cz) < 4 or cz not in near:
                    probs.append(f'cause: shot {i + 1} {ft:.1f}s: the lights flicker with no cause on this line: give the fx '
                                 f'"cause": the words said within 4 s that make them flicker (a power cut, a device failing, '
                                 f'the story\'s clue, e.g. the hero is afraid), or remove the flicker')
        # props: a hand lets go of something that goes nowhere
        dur = t1 - t0
        for a in s.get('actors') or []:
            for h in a.get('holds') or []:
                u, typ = h.get('until'), str((h.get('prop') or {}).get('type'))
                if u is None or u >= dur - 0.05 or typ in ('doorHandle', 'None'):
                    continue
                after = [b for b in s.get('actors') or [] if b is not a and typ in held(b, u + 0.6)]
                after += [b for b in s.get('actors') or [] if b is a and typ in held(b, u + 0.6)]
                lands = [p for p in (s.get('props') or []) + (s.get('fx') or []) if typ in json.dumps(p)
                         and (p.get('t') is None or p.get('t', 0) <= u + 0.8)]
                if not after and not lands:
                    probs.append(f'propgone: shot {i + 1} {s["start"] + u:.1f}s: {a.get("who")} lets go of the {typ} and it goes '
                                 f'nowhere (no one takes it, nothing on the floor, no throw): show where it goes')
        # props across a cut in the same room
        if i + 1 < len(shots) and room and room_of(shots[i + 1]) == room:
            n = shots[i + 1]
            for a in s.get('actors') or []:
                if a.get('extra'):
                    continue
                b = next((x for x in n.get('actors') or [] if x.get('id', x.get('who')) == a.get('id', a.get('who'))), None)
                if not b:
                    continue
                gone = held(a, dur - 0.05) - held(b, 0.0) - {'doorHandle'}
                if gone:
                    probs.append(f'propcut: shot {i + 1}->{i + 2} ({n["start"]:.1f}s): {a.get("who")} holds the '
                                 f'{", ".join(sorted(gone))} at the cut and not after it, in the same room')
    return probs


def sheet(ch, shots, words, room_dir):
    """the breakdown sheet lines for the owner / the handoff: shot, time, room (lit), breakdown when/place/day, cast"""
    rows = row_times(ch, words)
    out = []
    for i, s in enumerate(shots):
        room = room_of(s) or '-'
        row = next((r for rt, r in reversed(rows) if rt <= s['start'] + 0.3), {}) or {}
        cast = sorted({a.get('who') for a in s.get('actors') or [] if not a.get('extra')})
        nx = sum(1 for a in s.get('actors') or [] if a.get('extra'))
        out.append(f'{ch["id"]} s{i + 1:<3} {s["start"]:6.1f}s  {room:<14} lit {room_time(room_dir, room) or "-":<6} '
                   f'when {row.get("when", "-"):<6} place {row.get("place", "-"):<10} day {row.get("day", "-"):<4} '
                   f'cast {",".join(c for c in cast if c)}{f" +{nx} extras" if nx else ""}')
    return out
