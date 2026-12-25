"""ACTION PRESETS for stage files (2026-12-08 post-mortem of what-if-every-laugh: shoves, reaches and lifts were staged by
hand, beat by beat, and the camera was chosen from where people stood; the board reviewer found them "too small to see",
"no contact", "nothing moves"). Each preset returns the beats AND the camera that shows the action, built from the
versions that passed the board review in what-if-every-laugh. Idea from reference/denerFernandes__animeStudio
packages/director/src/direct/ (one function per verb, with its spacing, timing and the issues it cannot draw).

In a stage file:
    sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[3] / 'scripts')); from presets import act
    b, cam = act('shove', 'pike', 'zara', at='He shoves her', away='stageLeft')
    block['beats'] += b                       # the action's beats
    shot['camera'] = cam                      # the shot on the action's moment: doer (and receiver) at full shot
Verbs the kit cannot draw raise ValueError with the reason (decide it in episode "canshow" first).

Framing rule (checked by stagecheck: the doer's head >= 4.5% of the frame height at the board moment): an action
between two people is a full shot ('fs') on both; a one-person action with the hands is 'fs' on the doer; never a wide
or an item camera on the moment of contact (cut to the wide AFTER it, as c07 does: shove at fs, then the rig falling).
"""

CANNOT = {
    'climb': 'no climb pose: build one (gate 3) or stage the end state (already up / already down)',
    'nod': 'no nod: the accepted stand-in is an eyes-up face (owner 2026-12-08)',
    'cough': 'no cough pose',
}


def cam(*who, frame='fs'):
    return {'on': list(who), 'frame': frame, 'move': 'static'}


def act(kind, doer, target=None, at=None, **o):
    """-> (beats, camera). o: away (mark the receiver goes to), face (doer's face), hold (seconds), delay"""
    if kind in CANNOT:
        raise ValueError(f'{kind}: {CANNOT[kind]}')
    face, d = o.get('face'), o.get('delay', 0)
    B = lambda who, **k: dict({'at': at, 'who': who}, **({'delay': d} if d else {}), **k)
    if kind in ('shove', 'push'):   # c07 L25: arms out ON the body for 2.2 s, the receiver moves off 0.6 s in
        b = [B(doer, pose='shove', contact=target, face=face or 'determined', **{'for': o.get('hold', 2.2)})]
        if o.get('away'):
            b.append(dict(B(target, to=o['away'], run=True), delay=d + 0.6))
        return b, cam(doer, target)
    if kind == 'trip':              # c01 L18: foot out, the other pitches forward at 0.3 s, lies flat at 0.8 s
        return [B(doer, pose='trip', face=face or 'neutral', **{'for': o.get('hold', 1.6)}),
                dict(B(target, pose='fallFwd', face='shock', contact=doer, **{'for': 0.5}), delay=d + 0.3),
                dict(B(target, pose='lieFwd', face='shock'), delay=d + 0.8)], cam(doer, target)
    if kind == 'fall':              # c06 L3: fall forward, then lie
        return [dict(B(doer, pose='fallFwd', face=face or 'shock', **{'for': 0.6}), delay=d + 0.3),
                dict(B(doer, pose='lieFwd'), delay=d + 0.9)], cam(doer)
    # 3D people (owner 2026-12-15: "fight scenes, power scenes ... easily built from the builder"). The one who is hit gives way by
    # himself; end='down' = thrown onto his back, end='up' = he gets up again. The body, its distance, whoosh, star and dust are the builder's.
    if kind in ('kick', 'jab', 'hook', 'blast', 'throwAt', 'sword', 'smash', 'stab'):
        pose = {'blast': 'powerBlast', 'throwAt': 'throw', 'sword': 'swordSwing'}.get(kind, kind); t0 = d; b = []
        if kind == 'blast' and o.get('charge', 1.2):
            b.append(B(doer, pose='powerCharge', face=face or 'determined')); t0 = d + o.get('charge', 1.2)
        b.append(dict(B(doer, pose=pose, contact=target, face=face or 'angry', **{'for': o.get('hold', 1.2)}), delay=t0))
        if o.get('end') in ('down', 'up'):
            b.append(dict(B(target, pose='knockback', face='shock'), delay=t0 + 0.42))
        if o.get('end') == 'up':
            b.append(dict(B(target, pose='getUp', face='angry', **{'for': 1.6}), delay=t0 + 2.2))
        return b, cam(doer, target)
    if kind in ('liftUp', 'liftOver'):   # one arm: takes them by the waist and holds them overhead (target None = the thing in the hand)
        b = [B(doer, pose='liftOneArm', face=face or 'determined', **({'contact': target} if target else {})), dict(B(doer, pose='holdOverhead', **({'contact': target} if target else {})), delay=d + 1.5)]
        if target:
            b.append(dict(B(target, pose='shock', face='scared'), delay=d + 0.5))
            if o.get('end') in ('down', 'up'):   # then thrown to the floor; 'up' = he gets up again, from where he landed
                h = d + 1.5 + o.get('hold', 1.8)
                b += [dict(B(doer, pose='throwDown', face='angry'), delay=h), dict(B(target, pose='knockback', face='shock'), delay=h + 0.3)]
                if o.get('end') == 'up':
                    b.append(dict(B(target, pose='getUp', face='angry', **{'for': 1.6}), delay=h + 2.4))
        return b, cam(doer, *([target] if target else []))
    if kind == 'dodge':             # doer strikes (o['strike'], default punch), target gets out of the way
        return [B(doer, pose=o.get('strike', 'punch'), face=face or 'angry', **{'for': o.get('hold', 1.2)}),
                dict(B(target, pose=o.get('way', 'dodgeBack'), face='scared', **{'for': 1.0}), delay=d + 0.12)], cam(doer, target)
    if kind == 'block':
        return [B(doer, pose=o.get('strike', 'punch'), face=face or 'angry', **{'for': o.get('hold', 1.2)}),
                B(target, pose='block', face='determined', **{'for': 1.4})], cam(doer, target)
    if kind == 'faceOff':           # both in guard, before the first blow
        return [B(doer, pose='fightStance', turn=target, face=face or 'angry'), B(target, pose='fightStance', turn=doer, face='angry')], cam(doer, target)
    if kind == 'powerUp':           # rings of light rise round him
        return [B(doer, pose='powerRaise', face=face or 'determined', **{'for': o.get('hold', 2.2)})], cam(doer)
    if kind == 'heroLanding':       # comes down, dust and a ring on the floor
        return [B(doer, pose='superFall', face=face or 'determined'), dict(B(doer, pose='superLand'), delay=d + 0.25)], cam(doer)
    if kind in ('punch', 'swing'):
        return [B(doer, pose='punch', contact=target, face=face or 'angry', **{'for': o.get('hold', 1.2)})], cam(doer, target)
    if kind == 'catch':
        return [B(doer, pose='catch', contact=target, face=face or 'determined', **{'for': o.get('hold', 1.6)})], cam(doer, target)
    if kind in ('call', 'shout'):   # c07 L6: a hand up toward the listeners; they turn to him
        b = [B(doer, pose='wave', face=face or 'shock', **{'for': o.get('hold', 1.6)})]
        b += [B(w, turn=doer) for w in ([target] if isinstance(target, str) else target or [])]
        return b, cam(doer, *([target] if isinstance(target, str) else target or []))
    if kind in ('lift', 'pull', 'strain'):   # the object must move too: give it a prop anim at the same cue
        b = [B(doer, pose='strain', face=face or 'determined', **{'for': o.get('hold', 1.4)})]
        if kind == 'lift':
            b.append(dict(B(doer, pose='power', face=face or 'determined'), delay=d + o.get('hold', 1.4)))
        return b, cam(doer)
    if kind == 'reach':             # c06 L7: hand on the handle: full shot or closer on the doer
        return [B(doer, pose='reach', face=face or 'determined', **{'for': o.get('hold', 1.6)})], cam(doer)
    if kind == 'shake':
        return [B(doer, pose='shiver', face=face or 'scared', **{'for': o.get('hold', 2.0)})], cam(doer)
    if kind == 'sit':               # needs a seat: seatOn the furniture id, never a floor-lie
        if not o.get('seat'):
            raise ValueError('sit: give seat=<furniture id> (seatOn); a kid on the floor reads as lying')
        return [B(doer, pose='sit', seatOn=o['seat'])], cam(doer)
    raise ValueError(f'no preset "{kind}": stage it by hand and add it here once it passes the board review')
