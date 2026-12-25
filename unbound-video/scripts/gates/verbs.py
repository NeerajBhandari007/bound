"""VERB -> POSE: a show row must show a verb with a pose that actually draws it (2026-12-08 post-mortem of
what-if-every-laugh: 'climb' staged as a run, 'sit' as lying flat, 'calls' as a neutral face, 'shaking' with no shake;
gate 2 accepted any act for any word, and only the board reviewer caught it, after staging).
Table: references/kit_verbs.json (idea from reference/vanshs22__2dstick3d tools/lib/kit_verbs.json).

A "see" word that is one of the table's verbs, mapped to act:/face:/cast: targets, needs at least one target the table
lists. Object targets (anim:, prop:, item:, fx:, overlay:, set:) are not judged here: the object shows the verb.
A verb the kit has no pose for ("none" in the table) passes only when episode "canshow" decides it (build:/have:/none:).
"""
import json
import os
import re

_T = None


def table(root):
    global _T
    if _T is None:
        T = json.load(open(os.path.join(root, 'references', 'kit_verbs.json'), encoding='utf-8'))
        _T = [(re.compile(r'^(' + k + r')$', re.I), v, k.split('|')[0]) for k, v in T.items() if not k.startswith('_')]
    return _T


def lookup(root, word):
    w = (word or '').strip().lower()
    for rx, v, name in table(root):
        if rx.match(w):
            return name, v
    return None, None


_A = None


def shows(root, pose, name):
    """a 3D action shows every word written on its own line (actions.json "words"): liftOneArm shows "lift", "lifts" (owner 2026-12-16).
    A clip straight from a move library has no words yet: the owner sees it, this check does not judge it."""
    global _A
    if _A is None:
        try:
            _A = json.load(open(os.path.join(root, 'assets', 'library', 'moves3d', 'actions.json'), encoding='utf-8'))['actions']
        except (OSError, KeyError, ValueError):
            _A = {}
    return '/' in pose or any(lookup(root, w)[0] == name for w in (_A.get(pose) or {}).get('words') or [])


def target_ok(t, v, root=None, name=None):
    """(ok, judged): judged False for object targets this check does not judge"""
    m = re.match(r'^(act|face|cast):([^.]+)(?:\.([\w/|-]+))?', t or '')
    if not m:
        return True, False
    kind, _, what = m.groups()
    if kind == 'act':
        return any(w in (v.get('act') or []) or (root and shows(root, w, name)) for w in (what or '').split('|')), True
    if kind == 'face':
        return any(w in (v.get('face') or []) for w in (what or '').split('|')), True
    return bool(v.get('cast')), True


def row_fails(root, cid, text, see, canshow):
    out = []
    for w, tgt in (see or {}).items():
        name, v = lookup(root, w)
        if not v:
            continue
        ts = tgt if isinstance(tgt, list) else [tgt]
        res = [target_ok(t, v, root, name) for t in ts]
        if not any(j for _, j in res) or any(ok for ok, j in res if j):
            continue
        decided = canshow.get(w.lower()) or canshow.get(name)
        if decided:
            continue
        can = ', '.join([f'act:<who>.{p}' for p in v.get('act') or []] + [f'face:<who>.{e}' for e in v.get('face') or []])
        why = f' ({v["none"]}: decide it in episode "canshow")' if v.get('none') else ''
        out.append(('VERB', cid, text, f'"{w}" -> {", ".join(ts)} does not draw "{name}"{why}; it shows: {v["show"]}'
                    + (f'; use {can}' if can else '') + f'  [line: "{text[:60]}"]'))
    return out
