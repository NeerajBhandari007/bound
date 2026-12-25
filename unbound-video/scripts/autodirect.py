"""Scene-aware camera cuts inside a shot (Zelva grammar): the camera cuts because something happens, never on a timer.

Reads each timed shot (after `timeline` resolved its words, poses, faces and props) and writes shot.camera.cuts:
  - a face or pose change          -> cut to the reacting character (close-up for a face, wider for a big body pose)
  - the narration names an object  -> insert shot of that object (a set element or a prop in the shot)
  - the narration names a person   -> cut to that character
  - a prop appears / someone enters-> insert on the prop / two-shot
  - feeling words (realise, scared) -> close-up on the hero;  scale words (everyone, the whole city) -> wide
  - nothing happens for too long   -> one cut at a sentence break, to a framing that contrasts with the current one
    (two people: over-the-shoulder on whoever is talking)
Each cut carries "auto": true and a "why". A shot with its own camera.cuts, a keyed camera (zoom/x/y lists), a burst,
"autoCuts": false, or style.autoCuts == "off" is left alone.
"""
import os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# words -> set element types they can point at (first match that exists in the set wins)
OBJ = {
    'toilet': ['toilet'], 'bed': ['bed', 'cot', 'hospitalBed'], 'cot': ['cot', 'bed'], 'bunk': ['cot', 'bed'],
    'window': ['window'], 'windows': ['window'], 'computer': ['monitor', 'desk'], 'laptop': ['desk', 'monitor'],
    'screen': ['tv', 'monitor'], 'monitor': ['monitor'], 'tv': ['tv'], 'television': ['tv'], 'fridge': ['fridge'],
    'clock': ['clock'], 'time': [], 'board': ['blackboard'], 'blackboard': ['blackboard'], 'chalkboard': ['blackboard'],
    'slot': ['slot'], 'slots': ['slot'], 'machine': ['slot'], 'machines': ['slot'], 'table': ['casinoTable', 'table', 'labBench'],
    'desk': ['desk', 'schoolDesk'], 'door': ['door'], 'bars': ['bars', 'window'], 'lamp': ['lamp'], 'couch': ['couch'],
    'sofa': ['couch'], 'fireplace': ['fireplace'], 'fire': ['campfire', 'fireplace'], 'counter': ['counter'],
    'judge': ['podium'], 'podium': ['podium'], 'locker': ['locker'], 'shelf': ['shelf', 'bookcase'],
    'books': ['shelf', 'bookcase'], 'bookcase': ['bookcase'], 'plant': ['plant'], 'car': ['car'], 'tree': ['tree'],
    'trees': ['tree'], 'house': ['house'], 'shop': ['shop'], 'store': ['shop'], 'cafe': ['shop'], 'castle': ['castle'],
    'tent': ['tent'], 'campfire': ['campfire'], 'cactus': ['cactus'], 'planet': ['planet'], 'moon': ['sun'],
    'sun': ['sun'], 'saloon': ['westBuilding'], 'bank': ['westBuilding', 'counter'], 'painting': ['frame'],
    'portrait': ['frame'], 'picture': ['frame'], 'poster': ['frame', 'poster'], 'sign': ['frame', 'shop'],
    'bench': ['labBench', 'cot'], 'beaker': ['labBench'], 'chair': ['chair'], 'rug': ['rug'], 'bath': ['bath'],
}
FEEL = set('realise realize realises realizes realised realized notice notices noticed scared terrified afraid panic '
           'panics shocked shock stunned smile smiles grin grins laugh laughs cry cries crying tears angry furious '
           'confused wonder wonders worried nervous sweat sweating gasp gasps freeze freezes frozen think thinks '
           'thought remember remembers love hate proud embarrassed hungry tired starving bored excited jealous'.split())
SCALE = set('everyone everybody whole entire world city country crowd thousands millions million billion '
            'everywhere nation planet'.split())
BIG_POSES = {'shock', 'celebrate', 'power', 'jump', 'fall', 'scared', 'dance', 'run', 'fly', 'punch', 'facepalm', 'cry'}
# poses that point at / act on another character: the camera must show both people
AIMED_POSES = {'point', 'punch', 'reach', 'hands_hips'}
FRAME_MOVE = {'cu': 'slowPush', 'ecu': 'slowPush', 'mcu': 'push', 'ms': 'drift', 'fs': 'push', 'ws': 'panR',
              'ews': 'crane', 'two': 'drift', 'ots': 'orbitL', 'insert': 'push'}
CONTRAST = {'ews': 'ms', 'ws': 'mcu', 'fs': 'cu', 'ms': 'cu', 'mcu': 'ws', 'cu': 'ms', 'ecu': 'ms', 'two': 'ots',
            'ots': 'two', 'insert': 'ms'}

_presets = None
def preset_types():
    """item types in each set preset (parsed from engine/lib/sets.js)"""
    global _presets
    if _presets is None:
        _presets = {}
        src = open(os.path.join(ROOT, 'engine', 'lib', 'sets.js'), encoding='utf-8').read()
        for m in re.finditer(r"^\s{4}(\w+): \{ time:.*$", src, re.M):
            _presets[m.group(1)] = re.findall(r"type: '(\w+)'", m.group(0))
    return _presets

def set_types(spec):
    if isinstance(spec, str):
        spec = {'preset': spec}
    spec = spec or {}
    types = [it.get('type') for it in spec.get('items', [])] or list(preset_types().get(spec.get('preset'), []))
    types += [it.get('type') for it in spec.get('add', [])]
    rem = set(spec.get('remove', []))
    return [t for t in types if t and t not in rem]

def norm(w):
    return re.sub(r"[^a-z0-9']", '', w.lower()).strip("'")

def plan_shot(s, words, style):
    c = dict(s.get('camera') or {})
    if c.get('cuts') or s.get('autoCuts') is False or style.get('autoCuts') == 'off':
        return []
    if any(isinstance(c.get(k), list) for k in ('zoom', 'x', 'y')) or c.get('burst') is not None or c.get('move') == 'static':
        return []
    st, en = s['start'], s['end']; dur = en - st
    min_gap = float(style.get('minCutGap', 1.6)); max_hold = float(style.get('maxHold', 5.5))
    if dur < 2 * min_gap:
        return []
    actors = [a for a in s.get('actors', []) or [] if a.get('who') != 'extra']
    ids = [a.get('id') or a.get('who') for a in actors]
    hero = 'you' if 'you' in ids else (ids[0] if ids else None)
    stypes = set_types(s.get('set'))
    props = s.get('props', []) or []
    ev = []  # (t, prio, frame, focus, why)

    for a in actors:
        aid = a.get('id') or a.get('who')
        for k in (a.get('faces') or [])[1:] if (a.get('faces') or [{}])[0].get('t', 0) <= 0.05 else (a.get('faces') or []):
            ev.append((k.get('t', 0) - 0.1, 3, 'cu', aid, f'reaction: {aid} {k.get("face")}'))
        for k in (a.get('poses') or [])[1:] if (a.get('poses') or [{}])[0].get('t', 0) <= 0.05 else (a.get('poses') or []):
            big = k.get('pose') in BIG_POSES
            if k.get('pose') in ('walk', 'run', 'sneak'):  # someone crossing the room: show the room, not a close-up of a walker
                ev.append((k.get('t', 0) - 0.1, 3, 'ws', None, f'moves: {aid} {k.get("pose")}'))
                continue
            if k.get('pose') in AIMED_POSES and len(actors) > 1:  # a gesture aimed at someone: keep the target in frame (two-shot)
                ev.append((k.get('t', 0) - 0.1, 3, 'two', aid, f'acts at someone: {aid} {k.get("pose")}'))
                continue
            ev.append((k.get('t', 0) - 0.1, 3, 'fs' if big else 'mcu', aid, f'acts: {aid} {k.get("pose")}'))
        if (a.get('from') or 0) > 0.3:
            ev.append((a['from'] + 0.2, 3, 'two' if len(actors) > 1 else 'ws', aid, f'enters: {aid}'))
    for i, p in enumerate(props):
        if (p.get('t') or 0) > 0.3 and not p.get('noInsert'):
            ev.append((p['t'] - 0.05, 2, 'insert', {'prop': i}, f'appears: {p.get("type")}'))

    ws = [w for w in words if st <= w['s'] < en - 0.3]
    for j, w in enumerate(ws):
        tok = norm(w['w']); t = w['s'] - st - 0.08
        hit = next((ty for ty in OBJ.get(tok, []) if ty in stypes), None)
        if hit:
            ev.append((t, 2, 'insert', {'item': hit}, f'names the {tok}')); continue
        pi = next((i for i, p in enumerate(props) if norm(str(p.get('type', ''))) == tok and (p.get('t') or 0) <= t), None)
        if pi is not None:
            ev.append((t, 2, 'insert', {'prop': pi}, f'names the {tok}')); continue
        who = next((i for i in ids if i != hero and norm(str(i)) in (tok, tok.rstrip('s'))), None)
        if who:
            ev.append((t, 2, 'ms', who, f'names {who}')); continue
        if tok in FEEL and hero:
            ev.append((t, 1, 'cu', hero, f'feeling: {tok}')); continue
        if tok in SCALE:
            ev.append((t, 1, 'ws' if len(actors) < 3 else 'ews', None, f'scale: {tok}'))

    # greedy pick: earliest first, a stronger event replaces a weaker one that is too close
    ev.sort(key=lambda e: e[0])
    cuts = []
    for e in ev:
        t = e[0]
        if t < min_gap * 0.75 or t > dur - min_gap * 0.75:
            continue
        if cuts and t - cuts[-1][0] < min_gap:
            if e[1] > cuts[-1][1]:
                cuts[-1] = e
            continue
        cuts.append(e)

    # fill long holds with one motivated cut at a sentence break (frame contrasts with what is on screen)
    def frame_at(i):
        return cuts[i - 1][2] if i > 0 else (c.get('frame') or 'ws')
    sent = [w['s'] - st - 0.05 for k, w in enumerate(ws) if k and re.search(r'[.!?,;:]$', ws[k - 1]['w'])]
    changed = True
    while changed:
        changed = False
        pts = [0.0] + [e[0] for e in cuts] + [dur]
        for i in range(len(pts) - 1):
            a, b = pts[i], pts[i + 1]
            if b - a <= max_hold or not actors:   # no one on screen: an object shot holds on its own move
                continue
            mid = (a + b) / 2
            cands = [t for t in sent if a + min_gap <= t <= b - min_gap] or [mid]
            t = min(cands, key=lambda x: abs(x - mid))
            cur = frame_at(i)
            talker = None
            if len(actors) > 1:
                talker = next((x.get('id') for x in actors if isinstance(x.get('talk'), list) and any(r[0] <= t + 0.3 <= r[1] for r in x['talk'])), None)
            if len(actors) > 1 and cur != 'ots':
                fr, focus = 'ots', talker or ids[(i + 1) % len(ids)]
            else:
                fr, focus = CONTRAST.get(cur, 'ms'), hero
            cuts.insert(i, (t, 0, fr, focus, 'new sentence, hold too long'))
            changed = True
            break

    out = []
    for t, _, fr, focus, why in cuts:
        cut = {'t': round(max(0.0, t), 3), 'frame': fr, 'move': FRAME_MOVE.get(fr, 'push'), 'auto': True, 'why': why}
        if focus is not None:
            cut['focus'] = focus
        if fr == 'ots' and len(ids) > 1:
            cut['with'] = next(i for i in ids if i != focus)
            cut['move'] = 'orbitL' if len(out) % 2 == 0 else 'orbitR'
        if fr == 'two' and len(ids) > 1:
            cut['focus'] = ids[0]
        if out and out[-1]['frame'] == cut['frame'] and out[-1].get('focus') == cut.get('focus'):
            continue
        out.append(cut)
    # whoever is talking must be on screen for their whole line (owner review 2026-12-06: the speaker was off-screen)
    if len(ids) > 1:
        runs = []
        for x in actors:
            tk = x.get('talk')
            if not isinstance(tk, list):
                continue
            for r in sorted(tk):
                if runs and runs[-1][1] == x.get('id') and r[0] - runs[-1][2] < 1.2:
                    runs[-1][2] = r[1]
                else:
                    runs.append([r[0], x.get('id'), r[1]])
        # reference (IFOLOGY RuzrbGDGpXM): a character's own line plays in a close shot of the speaker, so the mouth reads;
        # cuts planned inside the line are dropped. A long line aimed at someone (point...) goes to a two-shot halfway.
        for t0, who, t1 in runs:
            out = [k for k in out if not (t0 - 0.6 < k['t'] < t1)]  # no flash shots under ~0.5 s
            prev = sorted((k for k in out if k['t'] <= t0), key=lambda k: k['t'])
            if not (prev and prev[-1]['frame'] == 'mcu' and prev[-1].get('focus') == who):
                out.append({'t': round(max(0.0, t0 - 0.15), 3), 'frame': 'mcu', 'focus': who, 'move': 'slowPush', 'auto': True,
                            'why': f'{who} speaks: close on the speaker'})
            a_ = next(x for x in actors if x.get('id') == who)
            pz = [k.get('pose') for k in (a_.get('poses') or []) if k.get('t', 0) <= t0 + 0.3]
            if (pz[-1] if pz else a_.get('pose')) in AIMED_POSES and t1 - t0 >= 2.5:
                out.append({'t': round((t0 + t1) / 2, 3), 'frame': 'two', 'focus': ids[0], 'move': 'drift', 'auto': True,
                            'why': f'{who} is talking at someone: show both'})
            after = [k for k in out if k['t'] >= t1]
            if not after:   # after the line, back to a framing that shows the scene
                out.append({'t': round(t1 + 0.2, 3), 'frame': 'two', 'focus': ids[0], 'move': 'drift', 'auto': True, 'why': 'line ends'})
        out.sort(key=lambda k: k['t'])
    if out:
        c['cuts'] = out
        s['camera'] = c
    return out

def plan(shots, words, style):
    """Adds camera.cuts to every shot that wants them; returns the number of cuts added."""
    return sum(len(plan_shot(s, words, style)) for s in shots)
