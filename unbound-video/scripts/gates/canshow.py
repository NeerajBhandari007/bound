"""CAN WE DRAW IT: the kit check, run on the SCRIPT before it is locked (owner 2026-12-08, root-cause review of
what-if-every-laugh: the script asked for a cheese, a pen, a floor-sit, 28 kids... the engine had none of them, and it
was only found by the board reviewer after staging, when the only choice left was "accept it").

Reference repos do this before writing: animeStudio prints the cast's clips/emotions and says "never invent a name";
vanshs22 kit_verbs.json fails a line whose verb has nothing to show it (verbWaivers for owner-accepted ones).

For every narration sentence, the words that need a picture (the same spaCy + WordNet finder gate 2 uses) are matched to
what the engine and the room library can draw. A word nothing matches must be decided BEFORE the script is locked, in
episode.json:
    "canshow": {"cheese": "build: a cheese wedge prop",            -> gate 3 builds it (owner sees the look)
                "fist":   "have: act:punch",                        -> an existing target shows it
                "sunday": "none: a day name, the day stamp shows it"}  -> needs no picture (owner sees every one)
A chapter that already has a show table counts its "see" / "skip" words as decided.
"""
import json
import os
import re

import showgate

ALIAS = {  # word -> kit word, only where the engine name is a different word for the same picture
    'grin': 'smile', 'giggle': 'laugh', 'chuckle': 'laugh', 'shout': 'yell', 'scream': 'yell', 'stroll': 'walk',
    'sprint': 'run', 'dash': 'run', 'hurry': 'run', 'tumble': 'fall', 'drop': 'fall', 'hug': 'hug', 'grab': 'reach',
    'pupil': 'student', 'kid': 'kid', 'child': 'kid', 'boy': 'kid', 'girl': 'kid', 'mum': 'mum', 'mother': 'mum',
}


def words_of(name):
    """schoolBag -> {schoolbag, school, bag}; fallFwd -> {fallfwd, fall, fwd}; tableL1 -> {tablel1, table}"""
    parts = re.findall(r'[A-Z]?[a-z]+', name)
    return {name.lower()} | {p.lower() for p in parts if len(p) > 2}


def kit_words(V, room_dir):
    kw = set()
    for k in ('poses', 'exprs', 'props', 'fx', 'overlays', 'elements', 'presets', 'bubbles'):
        for n in V.get(k) or ():
            kw |= words_of(n)
    if os.path.isdir(room_dir):
        for d in os.listdir(room_dir):
            kw |= words_of(d)
            rp = os.path.join(room_dir, d, 'room.json')
            if os.path.exists(rp):
                try:
                    R = json.load(open(rp, encoding='utf-8'))
                except ValueError:
                    continue
                for f in R.get('furniture') or []:
                    kw |= words_of(showgate.kind_of(f.get('id', '')))
    return kw


# every rig and set already draws these: body parts, people (cast and extras), the floor and walls of any room
ALWAYS = set('''hand hands arm arms leg legs foot feet head face eye eyes finger fingers fingertip fingertips knee knees
shoulder shoulders back mouth body kid kids boy boys girl girls friend friends other others people person everyone
student students class crowd audience floor wall walls corner doorway machine room'''.split())


def drawable(lem, kw):
    lem = ALIAS.get(lem.rstrip('s'), ALIAS.get(lem, lem))
    if lem in ALWAYS or lem.rstrip('s') in ALWAYS:
        return True
    return lem in kw or lem.rstrip('s') in kw or (len(lem) >= 5 and any(k.startswith(lem[:5]) for k in kw if len(k) >= 5))


def check(ep, V, room_dir, chapter=None):
    """-> [(cid, word, sentence)] words nothing in the kit draws and the episode has not decided"""
    kw = kit_words(V, room_dir)
    decided = {showgate.norm(k): v for k, v in (ep.get('canshow') or {}).items()}
    cast_words = {'you', 'your', 'mum', 'mom'}
    for who, c in (ep.get('cast') or {}).items():
        for a in [who] + list((c or {}).get('aliases') or []) + ([c['name']] if (c or {}).get('name') else []):
            cast_words |= set(showgate.norm(a).split())
    gaps, bad = [], []
    for ch in ep['chapters']:
        if chapter and ch['id'] != chapter:
            continue
        staged = set()
        strict = int(ep.get('pipeline', 1)) >= 2   # pipeline fix 2: a "skip" in the show table is not a drawing
        for r in ch.get('show') or []:
            for k in list(r.get('see') or {}) + ([] if strict else list(r.get('skip') or {})):
                staged |= set(showgate.norm(k).split())
        for _, _, s in showgate.narration_sentences(ch.get('narration', ''))[1]:
            for lem, surf, kind in showgate.needs_picture(s, cast_words):
                n = showgate.norm(lem)
                if drawable(n, kw) or drawable(showgate.norm(surf), kw) or n in staged or showgate.norm(surf) in staged:
                    continue
                why = decided.get(n) or decided.get(showgate.norm(surf))
                if why is None:
                    gaps.append((ch['id'], surf, s))
                elif not re.match(r'(build|have|none):\s*\S.{3,}', why):
                    bad.append((ch['id'], surf, why))
    return gaps, bad


def report(ep, V, room_dir, chapter=None, out=print):
    gaps, bad = check(ep, V, room_dir, chapter)
    for cid, w, s in gaps:
        out(f'  CANT  {cid} "{w}": nothing in the kit draws it  [{s[:70]}]')
    for cid, w, why in bad:
        out(f'  FAIL  {cid} canshow "{w}": "{why}" must start build: / have: <target> / none: <reason>')
    if gaps:
        out('  decide each one in episode.json "canshow" BEFORE the script is locked: build it (gate 3, owner sees the look),')
        out('  a 3D prop: first look for a ready-made one:  python -I kit3d/props.py find "<word>"  (references/full-3d.md)')
        out('  show it with an existing target, or say why it needs no picture; or propose new wording to the owner.')
    out(f'  kit check (can we draw it): {"PASS" if not gaps and not bad else f"{len(gaps) + len(bad)} undecided"}')
    return not gaps and not bad
