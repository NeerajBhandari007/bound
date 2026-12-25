"""Scene blocks (staging plan step 3; animeStudio "blocks", vanshs22 PLACES.md).

A chapter may have "blocks": one block = one place over a run of narration, with a cast that persists across every
shot in it. Shots then become camera views of the block: they leave "actors" out, and the people are generated here
from the block, so nobody jumps, vanishes or teleports at a cut.

    "blocks": [{
      "at": "You walk into class",            # where the block starts (the first block starts at 0)
      "set": "classroom",                      # preset, set spec, or {"location": ...}; shots in the block use it
      "cast": {                                # who is in the place when the block starts, and where
        "teacher": {"mark": "doorLeft", "du": 0.14, "facing": "right", "face": "angry"},
        "friend":  {"mark": "deskRight", "facing": "left"},
        "guard":   {"offstage": true}          # not here yet: comes in with an "enter" beat
      },
      "beats": [                               # things that happen at words
        {"at": "walk into class", "who": "you", "enter": "doorLeft", "to": "centre"},
        {"at": "leans over", "who": "friend", "to": {"beside": "you"}},
        {"at": "steps in behind", "who": "guard", "enter": true, "to": {"behind": "you"}},
        {"at": "Late again", "who": "teacher", "pose": "point", "for": 1.6},
        {"at": "turns around", "who": "you", "turn": "guard"},
        {"at": "storms out", "who": "mom", "exit": true},
        {"at": "gasps", "who": "you", "face": "shock"}
      ]}]

Places: a mark name, [u, w], {"mark", "du", "dw"}, or a relation to a person at that moment:
  {"behind": X}  upstage of X on X's back side (X turns to look 0.2 s after they arrive; "react": false to skip)
  {"beside": X, "side": "left" | "right"}   next to X at the same depth
  {"front": X}   in front of X at talking distance, on the side X faces
Doors: "enter": true | door id walks in through the nearest (or named) door; "exit" walks out through one.
Open sets (no room) enter and exit by the frame side nearer the destination.
Dialogue turns (animeStudio dialogue.ts): before each tagged line the speaker turns to the person spoken to (named
in the line, else "you", else the nearest) 0.2 s early and listeners turn to the speaker 0.25 s early; nobody turns
twice within 1.2 s. Listeners stand still (no idle gesture loops); speakers get talking hands.
A block's "about": ["nia"] says lines naming them talk ABOUT them, not to them ("I think Nia can feel me", said to Kofi).
"""
import math
import re
import json, os
import stagemap as SM
ACTIONS = {}   # set by unbound.py for a 3D episode: pose -> its line in actions.json (distance, sent across the room)
FAR = {'throw', 'powerBlast'}   # sent across the room: no reach needed (owner 2026-12-15, 3D action moves)
try:
    FAR = {k for k, v in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'library', 'moves3d', 'actions.json')))['actions'].items() if v.get('far')}
except (OSError, KeyError, ValueError):
    pass

HERO = 'you'    # the cast key of "you" (configure(): a cast member with "isYou": true, e.g. what-if-bunker's pike)
NOLIFE = set()  # cast keys never picked for background life
NAMES = {}      # cast key -> lower-case names a line may call them by ("Mike!" is pike)


# effort / action poses: they belong to one moment and are never a resting pose to come back to (draft 1 2026-12-13:
# Mike walked back to the line still crouched in his lifting strain, then T-posed)
MOMENT_POSES = {'strain', 'power', 'holdUp', 'push', 'shove', 'catch', 'jump', 'reach', 'punch', 'shock', 'celebrate',
                'fall', 'fallFwd', 'trip', 'pointUp', 'point', 'cupFace', 'hug', 'held', 'give', 'flick', 'hop', 'climb'}


CARRIED = ('limp', 'heldBadge')   # poses of somebody another one holds up (actions.json cradle / badge)


def configure(cast):
    """called once per timeline with the episode cast (2026-12-09)"""
    global HERO, NAMES
    HERO = next((w for w, c in (cast or {}).items() if (c or {}).get('isYou')), 'you')
    global NOLIFE
    NOLIFE = {w for w, c in (cast or {}).items() if (c or {}).get('rig') == 'dog'}   # a dog never 'chats' in the background
    NAMES = {w: {w.lower()} | {str(a).lower() for a in (c or {}).get('aliases') or []} | ({str(c['name']).lower()} if (c or {}).get('name') else set())
             for w, c in (cast or {}).items()}
    try:
        import camplan
        camplan.HERO = HERO
    except ImportError:
        pass


WALK = 300      # world px/s at scale 1
RUN = 560
TURN_GAP = 1.2
SPACE_U, SPACE_W = 0.13, 0.2   # the nearer person covers the farther one well beyond the same depth


def _dir(a, b):
    return 'right' if b > a else 'left'


def _sx(m, p):
    """Screen x of a floor point: who faces whom is decided on screen, not by floor u (owner 2026-12-13: in angled
    views like view: left, floor u turned people the wrong way on screen)."""
    return SM.stand(m, p[0], p[1])['x'] if _room(m) else p[0]


PULLS = ('reach', 'grab', 'reachWrist')      # a hand that takes hold of somebody
STEP_UP = ('climbUp',)      # poses that go up onto something ahead

class Actor:
    def __init__(self, who, spec, t0):
        self.spec = spec          # the block's cast entry (liftM etc. read by the camera and passed to the shot)
        self.who = who
        self.present = [] if spec.get('offstage') else [[t0, None]]
        self.path = []          # (t, u, w, ease)
        self.sides = {}         # t of a pose beat -> 1 | -1
        self.eyes = []          # (t, who) : whom he looks at from this beat on
        self.poses = []         # (t, pose)
        self._reverts = set()   # indexes into poses of 'for' reverts to rest
        self._arrivals = []     # (index into poses of a walk's arrival pose, walk start)
        self._explicit = set()  # indexes into poses set by a pose beat
        self.contacts = []      # (t, to, extra): touches the engine closes exactly (player.js contactOffset)
        self.faces = []         # (t, face)
        self.facings = []       # (t, facing)
        self.rest = spec.get('pose', 'idle')
        self.face0 = spec.get('face', 'neutral')
        self.facing0 = spec.get('facing')
        self.busy_until = -1    # walking until
        self.walks = []         # (start, end) of every walk
        self.doors = []         # (t, 'open'|'close'): sound cues when they walk through a door (soundplan)
        self.extra = bool(spec.get('extra'))   # background people (a seated class): never in conversations or framing
        self.under = bool(spec.get('under'))   # pinned under something on purpose (the truss on Priya)
        self.seated = bool(spec.get('seat'))   # a seated class member (extras that stand are a block's "crowd")
        self.life = spec.get('life')           # a background job: 'locker', 'phone', 'wait' (crowd_extras)

    def pos(self, t):
        P = self.path
        if not P:
            return None
        if t <= P[0][0]:
            return P[0][1], P[0][2]
        for a, b in zip(P, P[1:]):
            if t < b[0]:
                k = (t - a[0]) / max(1e-6, b[0] - a[0])
                return a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k
        return P[-1][1], P[-1][2]

    def here(self, t):
        return any(a <= t and (b is None or t <= b) for a, b in self.present)

    def facing(self, t):
        f = self.facing0
        for k in self.facings:
            if k[0] <= t:
                f = k[1]
        return f

    def pose_at(self, t):
        p = self.rest
        for k in sorted(self.poses, key=lambda k: k[0]):
            if k[0] <= t:
                p = k[1]
        return p

    def lying(self, t):   # someone lying down does not turn to face whoever talks (owner rule: no unmotivated moves)
        return self.pose_at(t) in ('lie', 'sleep', 'fall', 'lieFwd', 'fallFwd')

    def last_turn(self, t):
        ts = [k[0] for k in self.facings if k[0] <= t]
        return ts[-1] if ts else -9


def _world(m, uw):
    q = SM.stand(m, uw[0], uw[1])
    return q['x'], q['y'], q['scale']


def _walk_time(m, pts, speed):
    T = []
    for a, b in zip(pts, pts[1:]):
        xa, ya, sa = _world(m, a); xb, yb, sb = _world(m, b)
        t_screen = math.hypot(xb - xa, yb - ya) / (speed * max(0.3, (sa + sb) / 2))
        if m.get('proj'):   # a walk away from the camera looks short on screen but is long on the ground (2026-12-13:
            pr = m['proj']  # Mike crossed the field in a blink, a "teleport"): never faster than the real ground allows
            metres = math.hypot((b[0] - a[0]) * (pr['xR'] - pr['xL']), (b[1] - a[1]) * (pr['zF'] - pr['zB']))
            t_screen = max(t_screen, 0.5 * metres / (speed / SM.BODY_PX * pr.get('personM', 1.6)))   # half the real time at least: catches the blink, leaves normal walks as they were
            if max(abs(xa), abs(xb)) > 3000: t_screen = metres / (speed / SM.BODY_PX * pr.get('personM', 1.6))   # beside the set's own camera the picture is stretched endlessly (2026-12-17: a 9 m run took 16 s, Gus never moved): the real ground counts
        T.append(t_screen)
    return T


def _room(m):
    return bool(m) and m.get('kind') == 'room'


def compile_block(block, t0, t1, m, words, resolve, problems, label, notes=None):
    """-> {who: Actor} with tracks in chapter time."""
    notes = notes if notes is not None else []
    block['_3d'] = ACTIONS if ACTIONS else None
    block['_lines'], block['_events'] = [], []   # read by camplan.py
    # spacing between people in metres, not floor fractions, on wide outdoor sets (2026-12-09: on the 34 m street 0.13 of
    # the floor put "beside Mike" 4.4 m away, across the road); rooms up to ~8.5 m wide keep 0.13 / 0.2 exactly
    global SPACE_U, SPACE_W
    SPACE_U, SPACE_W = 0.13, 0.2
    pr = (m or {}).get('proj') if _room(m) else None
    if pr:
        SPACE_U = min(0.13, 1.1 / max(0.1, pr['xR'] - pr['xL']))
        SPACE_W = min(0.2, 1.2 / max(0.1, abs(pr['zF'] - pr['zB'])))
    cast = {}
    for who, spec in (block.get('cast') or {}).items():
        if not spec.get('mark') and (next((b for b in block.get('beats') or [] if b.get('who') == who), {})).get('enter'):
            spec = {**spec, 'offstage': True}   # whoever comes in first is not here yet: without a mark they stood in the middle of the room, walked out and came back in (2026-12-21, Hazel at the cafe door)
        A = Actor(who, spec, t0); cast[who] = A
        if not spec.get('offstage'):
            uw = SM.mark_uw(m, spec.get('mark', 'centre')) if _room(m) else (spec.get('x', 960), spec.get('y', 880))
            if uw is None:
                problems.append(f'{label}: {who}: unknown mark {spec.get("mark")!r}'); uw = (0.5, 0.48)
            if spec.get('seatOn') and spec.get('pose') in ('lie', 'sleep', 'lieFwd') and _room(m) and m.get('proj'):
                # lying ON a piece (a bed): the body is drawn from the feet one body-length toward the head, so put the feet
                # where the body's middle lands on the piece's middle (2026-12-13: feet mid-bed left Mike's head in the air past its end)
                F_ = next((f for f in (m.get('furniture') or []) if f['id'] == spec['seatOn']), None)
                if F_:
                    cu, cw = (F_['u'][0] + F_['u'][1]) / 2, (F_['w'][0] + F_['w'][1]) / 2
                    q = SM.stand(m, cu, cw); half = 0.5 * 440 * q['scale'] * (1 if (spec.get('facing') or 'right') == 'right' else -1)   # facing right: the head is drawn to the left of the feet
                    uw2 = SM.uw_of(m, q['x'] + half, q['y']); pr_ = m['proj']
                    if ACTIONS and (F_['w'][1] - F_['w'][0]) * abs(pr_['zF'] - pr_['zB']) > 1.1 * (F_['u'][1] - F_['u'][0]) * abs(pr_['xR'] - pr_['xL']):
                        uw2 = (cu, cw)   # 3D: a bed standing with its head at the back wall: people.js lays the body along it, nothing sticks out sideways (2026-12-21: his feet were counted in the chair beside the bed)
                    if uw2:
                        uw = uw2; notes.append(f'{label}: {who}: lies on the {spec["seatOn"]}: feet set so the body lies along it')
            if spec.get('seat') or spec.get('seatOn') or spec.get('under') or (spec.get('liftM') or 0) >= 0.3:
                pass   # sits on a chair / pinned under something ("under": true, the truss on Priya) / up a ladder (liftM): on it on purpose
            elif _room(m) and SM.in_furniture(m, uw):
                f_ = SM.in_furniture(m, uw)['id']; uw = SM.free_spot(m, uw); notes.append(f'{label}: {who}: their mark is inside the {f_}: moved beside it')
            elif _room(m) and SM.hidden_by(m, uw) and spec.get('hidden') is not True:   # "hidden": true keeps a spot behind furniture on purpose
                f_ = SM.hidden_by(m, uw); uw = SM.free_spot(m, uw); notes.append(f'{label}: {who}: their mark is hidden behind the {f_}: moved to a clear spot')
            A.path.append((t0, uw[0], uw[1], None))
        ta = t0 - 4 if spec.get('already') else t0   # cast key "already": he was doing it before this scene began (2026-12-21: a new scene lifted Mike off the ground a second time); with "contact" the one he holds
        if spec.get('already') and spec.get('contact'):
            A.contacts.append((ta, spec['contact'], {k: v for k, v in ACTIONS.get(A.rest, {}).items() if k in ('far', 'gap')}))
        A.poses.append((ta, A.rest)); A.faces.append((t0, A.face0))
        if ((block.get('cast') or {}).get(A.who) or {}).get('side') in (1, -1): A.sides[t0] = block['cast'][A.who]['side']   # the pose a block starts with has a side too (2026-12-19: he leaned away from her)
    # nobody told which way to face looks at the nearest person there (else the middle of the room)
    for A in cast.values():
        if A.facing0 is None and A.path:
            u = A.path[0][1]; others = [o for o in cast.values() if o is not A and o.path and o.here(t0) and not o.extra]
            tgt = min(others, key=lambda o: abs(o.path[0][1] - u)).path[0][1] if others else (0.5 if _room(m) else 960)
            A.facing0 = _dir(u, tgt) if tgt != u else 'right'

    def place(p, t, who, exempt=False):
        """A place at time t -> (u, w) (open sets: (x, y)); never inside furniture."""
        q = _place(p, t, who, exempt)
        spec_ = (block.get('cast') or {}).get(who) or {}
        keep = _room(m) and ((not SM.in_furniture(m, q) and spec_.get('hidden') is True) or spec_.get('under') is True)   # 'under': hanging from the bar / pinned under the truss: they belong inside that piece (2026-12-13: Mike was moved off the pull-up bar he hangs from)
        if _room(m) and not SM.standable(m, q) and not SM.on_top(m, q) and not keep:   # "hidden": true on the cast spec keeps its moves behind furniture too (c08: a kid in the lane behind the fence)
            f_ = SM.in_furniture(m, q); why = f'inside the {f_["id"]}' if f_ else f'hidden behind the {SM.hidden_by(m, q)}'
            others = [o.pos(t) for o in cast.values() if o.who != who and o.here(t) and o.pos(t) is not None]
            apart = lambda z: all((abs(z[0] - o[0]) >= SPACE_U * 0.8 or abs(z[1] - o[1]) >= SPACE_W * 0.8) and not SM.screen_overlap(m, z, o) for o in others)   # apart on screen too (2026-12-13: moved out of the bench onto Mike)
            q = SM.free_spot(m, q, None if exempt else apart); notes.append(f'{label}: {who}: {p!r} is {why}: moved to a clear spot')
        return q

    def _place(p, t, who, exempt=False):
        q = _place0(p, t, who)
        if not _room(m):
            return q
        # spaceOut (animeStudio cast.ts): never stand inside someone else, on the floor OR on screen (someone a step
        # behind another person is hidden by them even though their feet are apart). "behind X" may overlap X (that
        # is the point) but nobody else: owner 2026-12-07, the guard came in "behind you" and stood inside the teacher
        rel = next((k for k in ('behind', 'beside', 'front') if isinstance(p, dict) and k in p), None)
        if exempt and not rel:
            return q
        skip = {who, p[rel]} if rel and exempt else {who}
        near_ = (block.get('cast') or {}); skip |= {w for w in ((near_.get(who) or {}).get('snug'),) if w} | {w for w, c in near_.items() if (c or {}).get('snug') == who}   # cast key 'snug': stands right against that one (back to back): not pushed aside (2026-12-21, villain c09: he was moved from behind her to beside her)
        others = [o.pos(t) for o in cast.values() if o.who not in skip and not o.extra and o.here(t) and o.pos(t) is not None]
        def clash(z):
            if (m or {}).get('freeCam') and m.get('proj'):   # a camera that goes anywhere: only real bodies count (0.75 m apart)
                P = m['proj']; wu, ww = abs(P['xR'] - P['xL']), abs(P['zF'] - P['zB'])
                return any(((o[0] - z[0]) * wu) ** 2 + ((o[1] - z[1]) * ww) ** 2 < 0.75 ** 2 for o in others)
            return any((abs(o[0] - z[0]) < SPACE_U and abs(o[1] - z[1]) < SPACE_W) or SM.screen_overlap(m, z, o) for o in others)
        if clash(q):
            q = SM.free_spot(m, q, ok=lambda z: not clash(z))
        return q

    def _place0(p, t, who):
        if isinstance(p, dict) and any(k in p for k in ('behind', 'beside', 'front')):
            rel = next(k for k in ('behind', 'beside', 'front') if k in p); X = cast.get(p[rel])
            if not X or X.pos(t) is None:
                problems.append(f'{label}: {who}: {rel} {p[rel]!r}, who is not in the place then'); return (0.5, 0.48)
            u, w = X.pos(t); f = X.facing(t) or 'right'; back = -1 if f == 'right' else 1
            if not _room(m):
                k = {'behind': (back * 90, -60), 'beside': ((1 if p.get('side') == 'right' else -1) * 220, 0), 'front': (-back * 330, 0)}[rel]
                return (u + k[0], w + k[1])
            if rel == 'behind':
                # far enough to the side that both faces read (stagecheck 'hidden': at 0.1 the newcomer's face was half
                # behind X's head); still upstage on X's back side
                for sd in (back, -back):   # X's back side first; if a desk/furniture would hide them there, the other side
                    c_ = (min(0.92, max(0.08, u + sd * 0.17)), max(0.06, w - 0.12))
                    if not (SM.hidden_by(m, c_) or SM.in_furniture(m, c_)):
                        return c_
                return (min(0.92, max(0.08, u + back * 0.17)), max(0.06, w - 0.12))
            if rel == 'beside':
                me = cast.get(who); mu = me.pos(t)[0] if me and me.here(t) and me.pos(t) else None
                sd = 1 if p.get('side') == 'right' else -1 if p.get('side') == 'left' else ((1 if mu > u else -1) if mu is not None else (1 if u < 0.5 else -1))
                if not 0.08 <= u + sd * SPACE_U <= 0.92:
                    sd = -sd
                return (min(0.92, max(0.08, u + sd * SPACE_U)), w)
            return (min(0.92, max(0.08, u - back * 0.24)), w)
        q = SM.mark_uw(m, p) if _room(m) else (p if isinstance(p, (list, tuple)) else None)
        if q is None:
            problems.append(f'{label}: {who}: unknown place {p!r}'); return (0.5, 0.48)
        return q

    def standing(t, who):
        """People standing still in the room at t (obstacles a walker goes around)."""
        out = []
        for o in cast.values():
            if o.who == who or o.extra or not o.here(t) or o.pos(t) is None or o.busy_until > t or o.pose_at(t) in CARRIED:   # somebody in another one's arms stands in nobody's way
                continue
            bx = SM.person_box(m, o.pos(t), o.who)
            if bx:
                out.append(bx)
        return out

    def first_line(who, after):
        for w_ in words:
            if w_['s'] > after and w_.get('who') and w_.get('who') in (who, (block.get('voices') or {}).get(who)):
                return w_['s']
        return None

    def move(A, pts, t_at, lead_leg=0, run=False, final_pose=None, deadline=None, speed=1.0, gait=None):
        """Walk A along pts (u, w); it reaches pts[lead_leg] at t_at. Returns arrival time."""
        if not _room(m):
            legs = [math.hypot(b[0] - a[0], b[1] - a[1]) / (RUN if run else WALK) for a, b in zip(pts, pts[1:])]
        else:
            legs = _walk_time(m, pts, RUN if run else WALK)
        legs = [L / max(0.2, float(speed)) for L in legs]   # "speed": 2.5 on a beat - a dog bolting (2026-12-09)
        if run and not gait and RUN * float(speed) < WALK:   # a run slowed below walking pace is a walk (2026-12-13: slow runs failed onspot 4 times)
            run = False
        start = t_at - sum(legs[:lead_leg])
        if deadline and start + sum(legs) > deadline:   # must be in place before their own line
            need = max(0.6, deadline - max(start, t0))
            k = need / sum(legs); legs = [L * k for L in legs]; start = max(t0, deadline - sum(legs))
            run = run or k < 0.6
        start = max(t0, start)
        # a new move that starts before the last one arrived cuts it where they are now (2026-12-13: the cut run's middle
        # was lost, so Mike stood still, jumped ahead, and stopped in a crouch halfway through the second run)
        if A.path and A.path[-1][0] > start:
            here = A.pos(start)
            A.path = [p for p in A.path if p[0] <= start] + [(start, here[0], here[1], 'linear')]
            for i, (pt, pp) in enumerate(A.poses):
                if pt > start and any(i == ai for ai, _ in A._arrivals):
                    A.poses[i] = (pt, gait or ('run' if run else 'walk'))   # the cut walk never arrives
        A.path.append((start, pts[0][0], pts[0][1], None))
        tt = start
        for p, L in zip(pts[1:], legs):
            tt += L; A.path.append((tt, p[0], p[1], 'linear'))
        if A.rest in MOMENT_POSES:   # an effort pose (lifting, straining) is one moment: after a walk they stand normally (2026-12-13 draft 1)
            A.rest = 'idle'
        A.poses.append((start, gait or ('run' if run else 'walk'))); A.poses.append((tt, final_pose or A.rest))   # gait: 'tow' / 'towed' (a drag, 2026-12-09)
        A._arrivals.append((len(A.poses) - 1, start))
        A.busy_until = tt; A.walks.append((start, tt))
        return start, tt

    beats = []
    for b in block.get('beats') or []:
        t = resolve(b.get('at'))
        if t is None:
            problems.append(f'{label}: beat {b.get("who")}: cannot find "{b.get("at")}" in the voice track'); continue
        tb = t + float(b.get('delay', 0)); beats.append((max(tb, t0 + 0.01) if b.get('pose') and b.get('to') is None else tb, b))   # a pose asked for before its scene starts begins with the scene: the starting pose overwrote it and he lay down again (2026-12-21)
    beats.sort(key=lambda x: x[0])
    reacts = []
    for t, b in beats:
        who = b.get('who'); A = cast.get(who)
        if A is not None and b.get('keepFacing'):   # "she looks at the garden, not at you": no dialogue turns for N s (2026-12-08)
            A.keep = getattr(A, 'keep', []) + [(t, t + float(b['keepFacing']))]
        if A is None:
            A = cast[who] = Actor(who, {'offstage': True}, t0); A.poses.append((t0, 'idle')); A.faces.append((t0, 'neutral'))
        if b.get('facing') == 'front' and not b.get('eyesOn'): A.eyes.append((t, 'nobody'))   # told to face the front: he lets go of whoever he watched (2026-12-21)
        if b.get('eyesOn'): A.eyes.append((t, b['eyesOn']))   # a look that changes inside a block (2026-12-19: 'eyesOn' on a beat was dropped, "He looks at Ruby" showed no look)
        run = b.get('run', False)
        if b.get('enter'):
            rel = isinstance(b.get('to'), dict) and 'behind' in b['to']
            dest = place(b.get('to', 'centre'), t + 2, who, exempt=rel or (isinstance(b.get('to'), dict) and 'beside' in b['to']))   # beside X may stand against X (2026-12-13: Mum was pushed across the road from Mike)
            if _room(m) and not m.get('doors'):   # an outdoor 3D set (street, garden: 2026-12-09): in from the nearer side
                side = b['enter'] if b['enter'] in ('left', 'right') else ('left' if dest[0] < 0.5 else 'right')
                e0 = (-0.08 if side == 'left' else 1.08, dest[1]); ex = SM.stand(m, *e0)['x']
                pj_ = m.get('proj') or {}; small_ = pj_.get('xR') is not None and pj_['xR'] - pj_['xL'] < 14   # a small room whose door is a piece of its own (the cafe): in from its own edge, through that door, not from beside the picture (2026-12-21)
                if small_:   # in the doorway itself, just behind the leaf: a walk gathers speed first, from further out they stay behind the wall for half a second
                    o_ = 0.15 / (pj_['xR'] - pj_['xL']); e0 = (-o_ if side == 'left' else 1 + o_, dest[1])
                if not small_ and (ex < -400 or ex > 2320):   # the room's edge is far off-screen (a long road): come in from just outside the frame at their own depth (2026-12-13: entrances started 11000 px away and arrived late, then jumped)
                    dy = SM.stand(m, *dest)['y']; e1 = SM.uw_of(m, -120 if side == 'left' else 2040, dy)
                    e0 = e1 if e1 else e0
                pts = SM.route(m, [e0, dest], standing(t, who))   # round the furniture
            elif _room(m):
                door = b['enter'] if isinstance(b['enter'], str) else SM.nearest_door(m, dest)
                pts = SM.door_route(m, door, dest, obst=standing(t, who))
                if not pts:
                    problems.append(f'{label}: {who} enters a room with no door (add a door or sideDoor to the set)'); continue
            else:
                pts = [(-260 if dest[0] < 960 else 2180, dest[1]), dest]
            dl = first_line(who, t) if b.get('early', True) else None   # "early": false - may still be arriving as they speak (shouting on the run)
            start, arr = move(A, pts, t, lead_leg=1 if _room(m) else 0, run=run, final_pose=b.get('pose'), deadline=dl - 0.3 if dl else None, speed=b.get('speed', 1.0), gait=b.get('gait'))
            if _room(m) and m.get('doors') and len(pts) > 2:   # through a door: it opens as they reach it and shuts behind them (an outdoor set's route round furniture is not a door: owner 2026-12-09 draft, door sound on the street)
                ti = next((k[0] for k in A.path if k[0] > start + 1e-6), start + 0.5)
                A.doors += [(start, 'open'), (ti + 0.35, 'close')]
            A.present.append([start, None])
            tgt = b['to'].get('behind') or b['to'].get('beside') or b['to'].get('front') if isinstance(b.get('to'), dict) else None
            block['_events'].append(('enter', A.path[-2][0] if len(pts) > 2 else start, who, tgt, arr))
            if b.get('face'):
                A.faces.append((arr, b['face']))
            if rel and b.get('react', True):   # the person they came up behind turns to look
                reacts.append((arr + 0.2, b['to']['behind'], who))
            A.facings.append((arr, b.get('facing') or None))  # resolved after all moves (who they look at)
            continue
        if b.get('exit'):
            cur = A.pos(t)
            if cur is None:
                continue
            if _room(m) and not m.get('doors'):   # an outdoor 3D set: out by the nearer side, or at a named spot (down the hatch)
                spot = SM.mark_uw(m, b['exit']) if b['exit'] not in (True, 'left', 'right') else None
                if spot is not None:
                    pts = SM.route(m, [cur, spot], standing(t, who))
                else:
                    side = b['exit'] if b['exit'] in ('left', 'right') else ('left' if cur[0] < 0.5 else 'right')
                    pts = SM.route(m, [cur, (-0.08 if side == 'left' else 1.08, cur[1])], standing(t, who))
            elif _room(m):
                door = b['exit'] if isinstance(b['exit'], str) else SM.nearest_door(m, cur)
                pts = SM.door_route(m, door, cur, outward=True)
                if not pts:
                    problems.append(f'{label}: {who} exits a room with no door'); continue
                D_ = next((d for d in m.get('doors') or [] if d['id'] == door), None) or (m.get('doors') or [None])[0]
                fl_ = m.get('proj') or {}; turn_ = bool(ACTIONS and D_ and fl_.get('xR') is not None and tuple(pts[-1]) == tuple(D_['outside']))
                if turn_:   # 3D: a real door and hallway (kit3d/doors.js): once out they turn off along the hall, then the door shuts
                    o_, i_ = D_['outside'], D_['inside']; side_ = abs(o_[0] - i_[0]) > abs(o_[1] - i_[1])
                    pts = list(pts) + [(o_[0], o_[1] + 1.25 / (fl_['zF'] - fl_['zB'])) if side_ else (o_[0] + 1.25 / (fl_['xR'] - fl_['xL']), o_[1])]
            else:
                pts = [cur, (-260 if cur[0] < 960 else 2180, cur[1])]
            start, arr = move(A, pts, t, run=run, speed=b.get('speed', 1.0), gait=b.get('gait'))
            if _room(m) and m.get('doors') and len(pts) > 2:
                ti = max((k[0] for k in A.path if k[0] < arr - 1e-6), default=arr - 0.5)
                if ACTIONS and turn_:
                    ti = max((k[0] for k in A.path if k[0] < ti - 1e-6), default=ti - 0.5); A.through = ti
                A.doors += [(ti, 'open'), (arr + 0.2, 'close')]
            for iv in A.present:
                if iv[1] is None:
                    iv[1] = arr
            block['_events'].append(('exit', start, who, None, arr))   # camplan: the walk-out is seen
            continue
        if b.get('to') is not None:
            # pulled away by somebody: leaves once the hand is on them, not while it is still coming (2026-12-21: Mike ran off before Hazel had hold of him)
            hold = max((k[0] + 1.0 for X in cast.values() if X is not A for k in X.contacts if k[1] == who and X.pose_at(k[0] + 0.05) in PULLS and k[0] - 0.1 <= t < k[0] + 1.0), default=None)      # 0.45 s until the hand lands, a moment of holding, 0.3 s in which a run gathers
            if hold:      # and goes backwards, still facing the one who pulls: turning round to run first twisted him out of her hand
                t = hold; b = {'gait': 'skidBack', **b}
                for X in cast.values():
                    for k in X.contacts:
                        if X is not A and k[1] == who and abs(k[0] + 1.0 - hold) < 1e-6:
                            k[2].setdefault('for', 0.3)      # and the hand lets go as they fly off, it does not reach after them
            cur = A.pos(t)
            dest = place(b['to'], t + 1.5, who, exempt=isinstance(b['to'], dict) and 'behind' in b['to'])
            if cur is not None and (math.hypot(dest[0] - cur[0], dest[1] - cur[1]) > 0.01 or (_room(m) and m.get('proj') and math.hypot((dest[0] - cur[0]) * (m['proj']['xR'] - m['proj']['xL']), (dest[1] - cur[1]) * (m['proj']['zF'] - m['proj']['zB'])) > 0.3)):   # in metres too: a 0.45 m step was dropped in a street 64 m wide (2026-12-19)
                # 2026-12-13 (c02 the man under the car crawled a 40 s detour round it): someone who starts inside a piece
                # (under a car, in a bed) leaves it in a straight line; "direct": true asks for that anywhere
                _inside = b.get('direct') or SM.in_furniture(m, cur, 0, None)
                start, arr = move(A, SM.route(m, [cur, dest], standing(t, who)) if _room(m) and not _inside else [cur, dest], t, run=run, final_pose=b.get('pose'), speed=b.get('speed', 1.0), gait=b.get('gait'))
                C_ = cast.get(b.get('contact'))
                if C_ is not None and C_.pose_at(t) in CARRIED:   # carried: he goes where the one who carries him goes (2026-12-21: his place stayed behind and she walked round it)
                    C_.path = [p_ for p_ in C_.path if p_[0] < start] + [p_ for p_ in A.path if p_[0] >= start]; C_.busy_until = arr
                A.facings.append((arr, b.get('facing') or None))   # "facing" keeps the walk's end direction
        elif b.get('pose'):
            pose = b['pose']
            if isinstance(pose, str) and pose in ACTIONS:   # 3D action: the camera shows it whole, gives the hit a push, then the one who took it (camplan)
                block['_events'].append(('action', t, who, b.get('contact'), pose))
            # a 3D action that must touch someone (kick, sword): he steps in on his own feet and arrives as the blow starts
            # (2026-12-15: two people put far apart, the kick slid him over the snow)
            gap_ = ACTIONS.get(pose if isinstance(pose, str) else '', {}).get('gap'); X_ = cast.get(b.get('contact')) if gap_ else None
            if X_ is not None and X_.here(t) and X_.pos(t) and A.pos(t) and _room(m):
                xa, ya, sa = _world(m, A.pos(t)); xb, yb, sb = _world(m, X_.pos(t)); g_ = gap_ * SM.BODY_PX / 1.55 * sb
                if abs(xa - xb) > g_ + 0.3 * SM.BODY_PX * sb or abs(ya - yb) > 0.12 * SM.BODY_PX * sb:
                    d_ = SM.uw_of(m, xb + (g_ if xa > xb else -g_), yb)
                    if d_:
                        st_, ar_ = move(A, pts_ := SM.route(m, [A.pos(t), d_]), t, lead_leg=10 ** 6, run=run)
                        if ar_ > t + 0.1:
                            problems.append(f'{label}: {who} needs {ar_ - st_:.1f} s to step up to {b["contact"]} for the {pose}, but the blow starts after {t - st_:.1f} s: stand {who} at [{d_[0]:.3f}, {d_[1]:.3f}] or nearer, add "run": true, or a later "delay"')
                        else:
                            notes.append(f'{label}: {who} steps up to {b["contact"]} ({ar_ - st_:.1f} s) before the {pose}')
            # an aimed gesture at someone within arm's reach hides the hand behind them: talk with the hands instead
            if pose in ('point', 'pointUp') and A.pos(t) is not None and _room(m):
                u, w = A.pos(t); f = A.facing(t) or 'right'; sg = 1 if f == 'right' else -1
                ru, rw = SM.reach_uw(m); near = [o for o in cast.values() if o is not A and o.here(t) and o.pos(t) and 0 < (o.pos(t)[0] - u) * sg < ru and abs(o.pos(t)[1] - w) < rw
                        and math.hypot((o.pos(t)[0] - u) * (m['proj']['xR'] - m['proj']['xL']), (o.pos(t)[1] - w) * (m['proj']['zF'] - m['proj']['zB'])) < 1.5]   # arm's reach in real metres: in a wide square 3.6 m counted as near (2026-12-16)
                if near:
                    pose = 'talk'; notes.append(f'{label}: {who} would point at {near[0].who} from arm reach (hand hidden): talks with the hands instead')
            for i in list(A._reverts):   # an earlier pose's 'for' must not end this newer pose (2026-12-13: Mum's reach ended her cupFace; Mike's shock ended his strain)
                if A.poses[i][0] > t:
                    A.poses[i] = (A.poses[i][0], pose); A._reverts.discard(i)
            # sitting up from lying on a piece (a bench, a bed): the hips move onto the piece itself, not where the lying
            # body's feet were (draft 1 2026-12-13: Jace sat up in the air past the end of the bench)
            if pose.startswith('sit') and A.spec.get('seatOn') and A.pose_at(t) in ('lie', 'sleep', 'lieFwd') and _room(m) and A.pos(t):
                F_ = next((f for f in (m.get('furniture') or []) if f['id'] == A.spec['seatOn']), None)
                if F_ and getattr(A, 'sit_from', None) is None:
                    A.sit_from = t   # player.js seats them on the piece from then on (the same seat code as any sitter)
                    notes.append(f'{label}: {who}: sits up on the {A.spec["seatOn"]}: seated on it from {t:.1f}s')
            if A.rest in MOMENT_POSES and pose != A.rest:   # the effort is over once a new pose starts: never return to it later
                A.rest = 'idle'
            if b.get('side') in (1, -1): A.sides[t] = b['side']   # which way a leaning / sliding / turning pose goes (2026-12-19: 'side' on a beat was dropped and everybody went to +1)
            A.poses.append((t, pose)); A._explicit.add(len(A.poses) - 1)
            if b.get('for'):
                A.poses.append((t + float(b['for']), A.rest)); A._reverts.add(len(A.poses) - 1)
        # physical contact (owner 2026-12-07: "he is too far, there is no sign of him being near and putting the leg out
        # doesn't make sense"): a beat with "contact": X (trip, push, hand on a shoulder) needs X within reach of who
        # at that moment, else it is an error, not a warning
        if b.get('contact'):   # the engine moves who so the touching points meet; stagecheck "gap" proves it
            A.contacts.append((t, b['contact'], {k: b[k] for k in ('mine', 'theirs', 'dw', 'depth', 'far', 'spot3') if k in b} | ({'at': float(b['touchAt'])} if b.get('touchAt') is not None else {}) | ({'for': float(b['for'])} if b.get('for') else {})
                               | {k: v for k, v in ACTIONS.get(b.get('pose') if isinstance(b.get('pose'), str) else '', {}).items() if k in ('far', 'gap')}))
        if b.get('contact') and b['contact'] not in cast and A.pos(t) is not None and _room(m) and m.get('proj') and not A.spec.get('seatOn'):
            # a hand on a piece of the room needs him within an arm of it (2026-12-16: Mike pressed the air a metre from the panel)
            F_ = next((f for f in (m.get('furniture') or []) if f['id'] == b['contact'] and f.get('u')), None); pr_ = m['proj']
            if F_ and all(k in pr_ for k in ('xL', 'xR', 'zB', 'zF')):
                p_ = A.pos(t); x_, z_ = pr_['xL'] + p_[0] * (pr_['xR'] - pr_['xL']), pr_['zB'] + p_[1] * (pr_['zF'] - pr_['zB']); b_ = [pr_['xL'] + q_ * (pr_['xR'] - pr_['xL']) for q_ in F_['u']] + [pr_['zB'] + q_ * (pr_['zF'] - pr_['zB']) for q_ in F_['w']]
                d_ = ((max(min(b_[0], b_[1]) - x_, 0, x_ - max(b_[0], b_[1]))) ** 2 + (max(min(b_[2], b_[3]) - z_, 0, z_ - max(b_[2], b_[3]))) ** 2) ** 0.5
                if d_ > 0.75:
                    notes.append(f'{label}: {who} touches {b["contact"]} from {d_:.2f} m: out of reach, stand within 0.5 m of it')
        if b.get('contact') and b['contact'] in cast and A.pos(t) is not None and _room(m):
            X = cast.get(b['contact']); px = X.pos(t) if X is not None and X.here(t) else None
            pa = A.pos(t)
            if px is None:
                problems.append(f'{label}: {who} {b.get("pose") or "touches"} {b["contact"]} at {t:.1f}s, but {b["contact"]} is not there')
            else:
                du, dw = abs(px[0] - pa[0]), abs(px[1] - pa[1])
                if (du > 0.16 or dw > 0.12) and b.get('pose') not in FAR and not b.get('far'):   # "far": true on a beat = a power works from where they stand (2026-12-20)
                    problems.append(f'{label}: {who} {b.get("pose") or "touches"} {b["contact"]} at {t:.1f}s from out of reach '
                                    f'({du:.2f} across, {dw:.2f} deep; reach is 0.16 / 0.12): walk them together first')
                # a shove / push / give is done facing the one touched (2026-12-13: background chat had turned Jace to Nia,
                # so he shoved Mike with his back to him); decided on screen, like every other turn
                if not b.get('facing') and not b.get('turn') and abs(_sx(m, px) - _sx(m, pa)) > 1:
                    A.facings.append((round(t - 0.05, 3), _dir(_sx(m, pa), _sx(m, px)))); A.facings.sort()
        if b.get('face'):
            A.faces.append((t, b['face'])); block['_events'].append(('face', t, who, b['face'], None))
        if b.get('turn') or (b.get('facing') and b.get('to') is None and not b.get('enter') and not b.get('exit')):   # "facing" on a beat without a walk was dropped in silence (2026-12-16)
            reacts.append((t, who, b.get('turn') or b['facing']))
    # the conversation: tagged lines (speaker, start, end, text) and who each is said to
    lines, cur = [], None
    for w_ in words:
        if not (t0 <= w_['s'] < t1):
            continue
        sp = w_.get('who')
        if sp and cur and cur[0] == sp and w_['s'] - cur[2] < 1.0:
            cur[2] = w_['e']; cur[3] += ' ' + w_['w']
        elif sp:
            cur = [sp, w_['s'], w_['e'], w_['w']]; lines.append(cur)
        else:
            cur = None
    vmap = {v: k for k, v in (block.get('voices') or {}).items()}
    convo = []   # (speaker, ls, le, addressee)
    for sp, ls, le, text in lines:
        sp = vmap.get(sp, sp)
        S = cast.get(sp)
        if not S or not S.here(ls) or S.pos(ls) is None:
            continue
        present = [o for o in cast.values() if o.who != sp and not o.extra and o.here(ls) and o.pos(ls) is not None]
        if not present:
            continue
        low = text.lower()
        named = [o for o in present if any(re.search(r'\b' + re.escape(n) + r"\b(?!['\u2019]s\b)", low) for n in NAMES.get(o.who, {o.who.lower()}))]   # "Jace's bar" talks ABOUT Jace, not to him (c08 2026-12-13)
        # block "about": [who] (crush c02 2026-12-14: "I think Nia can feel me", said to Kofi about Nia across the canteen):
        # lines in this block that name them talk ABOUT them, not to them
        named = [o for o in named if o.who not in (block.get('about') or [])]
        partner = None
        if sp == HERO and not named:   # the hero talks to whoever answers him (or spoke last), not to the nearest bystander (2026-12-13)
            nxt = [c for c in lines if c[1] > le and c[1] - le < 4.0 and vmap.get(c[0], c[0]) != sp]
            prv = [c for c in lines if c[2] < ls and ls - c[2] < 4.0 and vmap.get(c[0], c[0]) != sp]
            for c in (nxt[:1] + prv[-1:]):
                partner = next((o for o in present if o.who == vmap.get(c[0], c[0])), None)
                if partner:
                    break
        to = named[0] if named else partner or next((o for o in present if o.who == HERO), None) or min(present, key=lambda o: abs(o.pos(ls)[0] - S.pos(ls)[0]))
        convo.append((sp, ls, le, to.who))

    def attention(A, tk):
        """Who A looks at when nothing else is directed (owner 2026-12-07: listeners face whoever is talking).
        During a line: the speaker (the speaker looks at the person spoken to). Else the next line within 3 s, else the last line."""
        def pick(c):
            sp, _, _, to = c
            return to if sp == A.who else sp
        for c in convo:
            if c[1] - 0.3 <= tk <= c[2] + 0.2:
                return pick(c)
        nxt = [c for c in convo if 0 < c[1] - tk <= 3.0]
        if nxt:
            return pick(nxt[0])
        prv = [c for c in convo if c[2] < tk]
        return pick(prv[-1]) if prv else None

    for A in cast.values():
        # a "for" hold that ends where another pose begins (fall 0.7 s, then lie) must not flash the rest pose for a
        # frame (preview2: the hero stood back up for one frame between the fall and the lie): drop that revert
        # a pose beat DURING a walk (tripped mid-stride) is not undone by the walk's arrival pose: they slide on to the
        # end point in that pose (momentum). preview2: the arrival 'idle' stood the hero up in the middle of his fall
        drop = {i for i, s0 in A._arrivals if any(s0 < A.poses[j][0] < A.poses[i][0] for j in A._explicit)}
        rv = getattr(A, '_reverts', set())
        A.poses = [k for i, k in enumerate(A.poses) if i not in drop and not (i in rv and any(j not in rv and abs(k2[0] - k[0]) < 0.05
                   for j, k2 in enumerate(A.poses) if j != i))]
        A._reverts = set(); A._arrivals = []; A._explicit = set()
    # resting facings left open (None) after a walk: look at whoever is talking / will talk, else 'you', else the nearest
    for A in cast.values():
        if A.extra:
            continue
        fixed = []
        for tk, f in A.facings:
            if f is None and A.lying(tk):   # still on the floor (or going over): no turning to look at anyone
                f = fixed[-1][1] if fixed else A.facing0
            if f is None and any(k[1] in STEP_UP and tk - 0.6 <= k[0] <= tk + 1.5 for k in A.poses):   # a walk that goes on into a step up (a train, a kerb) keeps its way (2026-12-21: she turned to the empty room and pulled her foot off the train)
                f = _dir(_sx(m, A.pos(tk - 0.4) or A.pos(tk)), _sx(m, A.pos(tk)))
            if f is None:
                pa = A.pos(tk); tgt = attention(A, tk)
                if not (tgt and tgt in cast and tgt != A.who and cast[tgt].here(tk) and cast[tgt].pos(tk) is not None):
                    tgt = next((o for o in (HERO,) if o != A.who and o in cast and cast[o].here(tk)), None)
                if tgt is None:
                    others = [o for o in cast.values() if o.who != A.who and not o.extra and o.here(tk) and o.pos(tk)]
                    tgt = min(others, key=lambda o: abs(_sx(m, o.pos(tk)) - _sx(m, pa))).who if others else None
                f = _dir(_sx(m, pa), _sx(m, cast[tgt].pos(tk))) if tgt else ('left' if pa[0] > 0.5 else 'right')
            fixed.append((tk, f))
        A.facings = fixed
    # explicit turns and reactions: a direction or a person
    for tk, who, tgt in sorted(reacts):
        A = cast.get(who)
        if not A or A.pos(tk) is None:
            continue
        if tgt in cast and not cast[tgt].here(tk):
            # turning to someone who is not in yet ("you turn around and see the guard walk in"): turn as they come in
            nxt = [a for a, b in cast[tgt].present if tk < a <= tk + 5]
            if not nxt:
                continue
            tk = nxt[0] + 0.3
        if tgt in ('left', 'right'):
            f = tgt
        elif tgt in cast and cast[tgt].pos(tk) is not None:
            f = _dir(_sx(m, A.pos(tk)), _sx(m, cast[tgt].pos(tk)))
        else:
            continue
        A.facings.append((tk, f)); A.facings.sort()
    # dialogue turns: before each line the speaker turns to the person spoken to (0.2 s early) and every listener to the
    # speaker (0.25 s early). Someone still walking or gesturing turns the moment they are free (not never: owner
    # 2026-12-07, the hero walked in during the teacher's line and stayed facing away). A turn too soon after the last
    # one waits out TURN_GAP instead of being dropped, as long as the line is still going.
    for sp, ls, le, to in convo:
        S, T = cast[sp], cast[to]
        present = [o for o in cast.values() if o.who != sp and not o.extra and o.here(ls) and o.pos(ls) is not None]
        block['_lines'].append((sp, ls, le, to))
        for A, tgt, lead in [(S, T, 0.2)] + [(o, S, 0.25) for o in present]:
            tk = ls - lead
            for w0, w1 in A.walks:   # still walking then: turn when they stop
                if w0 <= tk < w1:
                    tk = w1 + 0.05
            prev = A.last_turn(tk)
            if tk - prev < TURN_GAP:
                tk = prev + TURN_GAP
            if tk > le - 0.3 or not A.here(tk) or A.pos(tk) is None or tgt.pos(tk) is None:
                continue
            if any(k0 <= tk + 0.3 <= k1 for k0, k1 in getattr(A, 'keep', [])):
                continue
            f = _dir(_sx(m, A.pos(tk)), _sx(m, tgt.pos(tk)))
            if A.facing(tk) == f or A.lying(tk):
                continue
            A.facings.append((tk, f)); A.facings.sort()
    # follow: whoever someone is looking at (the person they talk to / listen to / turned to) walks past them -> they
    # turn to keep facing them (owner 2026-12-07: the teacher kept talking to the empty spot after the hero walked by)
    looks = {w: [] for w in cast}
    for tk, who, tgt in reacts:
        if who in looks and tgt in cast:
            looks[who].append((tk, tgt))
    for sp, ls, le, to in convo:
        looks[sp].append((ls - 0.3, to))
        for o in cast.values():
            if o.who != sp and not o.extra:
                looks[o.who].append((ls - 0.3, sp))
    eps = 12 if _room(m) else 40   # screen px (rooms now compare screen x too)
    for A in cast.values():
        L = sorted(looks.get(A.who, []), key=lambda k: k[0])
        if not L:
            continue
        prev_side, t = None, max(t0, L[0][0])
        while t < t1:
            tgt = next((g for tt, g in reversed(L) if tt <= t), None); T = cast.get(tgt)
            pa = A.pos(t) if A.here(t) else None; pb = T.pos(t) if T is not None and T.here(t) else None
            if pa is None or pb is None:
                prev_side = None; t += 0.1; continue
            dx = _sx(m, pb) - _sx(m, pa); side = (1 if dx > 0 else -1) if abs(dx) > eps else prev_side
            walking = any(w0 <= t < w1 for w0, w1 in A.walks)
            if side is not None and prev_side is not None and side != prev_side and not walking and not A.lying(t):
                f = 'right' if side > 0 else 'left'
                if A.facing(t) != f:
                    tk = max(t, A.last_turn(t) + 0.6)
                    A.facings.append((round(tk, 3), f)); A.facings.sort()
                    notes.append(f'{label}: {A.who} turns at {tk:.1f}s to keep facing {tgt}, who walked past')
            if side is not None:
                prev_side = side
            t += 0.1
    if block.get('life', 'auto') not in (False, 'off'):
        background_life(cast, t0, t1, block, beats, convo, label, notes)
    return cast


def background_life(cast, t0, t1, block, beats, convo, label, notes):
    """Background people are never frozen (owner 2026-12-07: "no movement in the corridor ... show subtle background
    movement like characters talking to each other"). Everyone on stage who is not the hero, not a seated extra, not
    speaking and not walking gets life in the free stretches between their own directed beats: the nearest two chat
    (turned to each other, taking turns at talking hands; mouths stay shut: only quoted lines move a mouth), a lone
    one glances around now and then. A block sets "life": false to keep everyone still (a frozen, silent room)."""
    import random
    rng = random.Random(f'life|{label}|{t0:.2f}')
    speakers = {sp for sp, _, _, _ in convo}
    busy = {}
    for t, b in beats:
        busy.setdefault(b.get('who'), []).append(t)
    # standing background people (a block's "crowd") live too; seated ones stay facing the front
    cands = [A for A in cast.values() if A.rest not in ('lie', 'sleep', 'lieFwd', 'pinned', 'slideOut', 'fall')   # who lies there does not get up to chat (2026-12-16)
             and A.who != HERO and A.who not in NOLIFE and not (A.extra and A.seated) and A.who not in speakers
             and (block.get('cast') or {}).get(A.who, {}).get('life', True) is not False and A.life not in ('locker', 'phone')
             and not (block.get('cast') or {}).get(A.who, {}).get('eyesOn') and not (A.extra and block.get('classEyes'))]   # who is told to watch somebody watches: no chat (2026-12-17: frightened students chatted while the girl held a man by the collar)
    # solo jobs (crowd_extras): at a locker -> opens it now and then (reach, 1.1-1.5 s; soundplan: the latch);
    # on a phone -> keeps the phone pose and looks up from it once in a while
    for A in cast.values():
        if A.life == 'locker':
            # open it, rummage 2-3 s, shut it (the latch on the shut); then stand there a while
            t = t0 + rng.uniform(0.8, 2.5)
            while t + 3.2 < t1:
                if A.here(t) and not any(w0 - 0.3 <= t <= w1 + 0.3 for w0, w1 in A.walks):
                    d = rng.uniform(2.0, 3.0); A.poses += [(round(t, 3), 'reach'), (round(t + d, 3), A.rest)]
                t += rng.uniform(8.0, 12.0)
        elif A.life == 'phone':
            t = t0 + rng.uniform(2.0, 4.0)
            while t + 1.4 < t1:
                f0 = A.facing(t) or A.facing0 or 'right'
                A.facings += [(round(t, 3), 'left' if f0 == 'right' else 'right'), (round(t + rng.uniform(0.9, 1.3), 3), f0)]
                t += rng.uniform(5.0, 8.0)
    if len(cands) < 2:
        return

    def free(A, a, b):
        """Sub-windows of [a, b] where A is here, standing, not walking, and at least 1 s from its own beats."""
        out, t = [], a
        while t < b:
            ok = A.here(t) and A.pos(t) is not None and not A.lying(t) and not any(w0 - 0.3 <= t < w1 + 0.3 for w0, w1 in A.walks) \
                and not any(abs(t - bt) < 1.0 for bt in busy.get(A.who, [])) \
                and not any(ls - 0.6 <= t <= le + 0.6 for _, ls, le, _ in convo) \
                and (dict(A.poses).get(max([pt for pt, _ in A.poses if pt <= t] or [t0]), A.rest) in ('idle', A.rest))
            if ok and (not out or out[-1][1] < t - 0.11):
                out.append([t, t + 0.1])
            elif ok:
                out[-1][1] = t + 0.1
            t += 0.1
        return [w for w in out if w[1] - w[0] >= 2.5]

    used = set(); n_pairs = n_solo = 0
    mid = (t0 + t1) / 2
    for A in sorted(cands, key=lambda o: o.who):
        if A.who in used or A.pos(mid) is None:
            continue
        others = [o for o in cands if o.who not in used and o is not A and o.pos(mid) is not None]
        near = min(others, key=lambda o: math.hypot(o.pos(mid)[0] - A.pos(mid)[0], o.pos(mid)[1] - A.pos(mid)[1]), default=None)
        lim = 0.3 if abs(A.pos(mid)[0]) <= 1.5 else 260   # room fractions (u, w) or open-set pixels
        if near and math.hypot(near.pos(mid)[0] - A.pos(mid)[0], near.pos(mid)[1] - A.pos(mid)[1]) < lim:
            used |= {A.who, near.who}; n_pairs += 1
            for a, b in free(A, t0, t1):
                for c, d in free(near, a, b):
                    # face each other, then take turns: one talks 1.2-2.2 s, a beat, the other answers
                    for X, Y in ((A, near), (near, A)):
                        X.facings.append((c + 0.1, _dir(X.pos(c)[0], Y.pos(c)[0])))
                    t, who = c + 0.6 + rng.uniform(0, 0.8), rng.choice([A, near])
                    while t + 1.2 < d - 0.4:
                        ln = rng.uniform(1.2, 2.2)
                        who.poses += [(round(t, 3), 'talk'), (round(min(t + ln, d - 0.3), 3), who.rest)]
                        t += ln + rng.uniform(0.4, 0.9); who = near if who is A else A
        else:
            used.add(A.who); n_solo += 1
            for a, b in free(A, t0, t1):
                t = a + rng.uniform(1.0, 2.5); f0 = A.facing(a) or 'right'
                while t + 1.6 < b:
                    other = 'left' if f0 == 'right' else 'right'
                    A.facings += [(round(t, 3), other), (round(t + rng.uniform(1.0, 1.6), 3), f0)]
                    t += rng.uniform(3.5, 6.0)
    for A in cast.values():
        A.poses.sort(key=lambda k: k[0]); A.facings.sort(key=lambda k: k[0])
    if n_pairs or n_solo:
        notes.append(f'{label}: background life: {n_pairs} chatting pair(s), {n_solo} glancing around')


def shot_actors(cast, m, s0, s1, overrides=None):
    """The block's people seen in a shot [s0, s1] (chapter time) -> engine actors with shot-relative keys."""
    out = []
    for who, A in cast.items():
        ivs = [(a, b if b is not None else 1e9) for a, b in A.present]
        ivs = [(a, b) for a, b in ivs if a < s1 and b > s0]
        if not ivs or not A.path:
            continue
        a_ = {'who': who, 'id': who, 'block': True, 'act': False, 'talk': 'auto'}
        P = sorted(A.path, key=lambda k: k[0])
        pts = []
        for t, u, w, e in P:
            x, y, _ = _world(m, (u, w)) if _room(m) else (u, w, 1)
            k = {'t': round(t - s0, 3), 'x': round(x, 1), 'y': round(y, 1)}
            if e:
                k['ease'] = e
            pts.append(k)
        moving = len({(k['x'], k['y']) for k in pts}) > 1
        if moving:
            a_['path'] = pts
        else:
            a_['x'], a_['y'] = pts[0]['x'], pts[0]['y']
        a_['poses'] = [{'t': round(t - s0, 3), 'pose': p, **({'side': A.sides[t]} if t in A.sides else {})} for t, p in sorted(A.poses, key=lambda k: k[0])]
        if A.contacts:
            a_['contacts'] = [dict({'t': round(t - s0, 3), 'to': to}, **ex) for t, to, ex in A.contacts]
        a_['faces'] = [{'t': round(t - s0, 3), 'face': f} for t, f in sorted(A.faces, key=lambda k: k[0])]
        f0 = A.facing0 or A.facing(s0) or 'right'
        a_['facings'] = [{'t': -1e3, 'facing': f0}] + [{'t': round(t - s0, 3), 'facing': f} for t, f in sorted(A.facings) if f and ((dn_ := ('pinned', 'slideOut', 'lie', 'sleep', 'lieFwd')) and (A.pose_at(t) not in dn_ or A.pose_at(t - 0.06) not in dn_))]   # the beat that puts them down may say which way they fall (2026-12-16: Tyler lay the other way round in the next shot)   # somebody lying down never flips over to face a speaker (2026-12-16: Tyler under the frame)
        dd = [{'t': round(t - s0, 3), 'kind': k} for t, k in A.doors if s0 <= t < s1]
        if dd:
            a_['doors'] = dd
        a0, b0 = ivs[0][0], ivs[-1][1]
        if a0 > s0 or (abs(a0 - s0) < 1e-6 and any(abs(t - a0) < 1e-6 and k == 'open' for t, k in A.doors)):   # in through a door as the shot opens
            a_['from'] = round(a0 - s0, 3)
        if b0 < s1:
            a_['until'] = round(b0 - s0, 3)
        if A.extra and A.seated:   # a seated class member: Miko-style side/3-4 sit (owner 2026-12-07 Miko frame), no acting, no talking
            a_.update({'extra': True, 'talk': False, 'act': False, 'seat': True, 'noShadow': True, 'look': {'back': not (A.spec or {}).get('eyesOn')}})   # facing the board (3D: the way the chair stands), or watching somebody ("eyesOn")
        elif A.extra:   # a standing background person (crowd_extras): own life only, mouth shut, never steers the camera
            a_.update({'extra': True, 'talk': False, 'act': False})
            if A.life:
                a_['life'] = A.life
        for k in ('eyesOn', 'seatWay'):   # who he watches; sits the way the chair stands (kit3d/people.js)
            if (A.spec or {}).get(k) is not None:
                a_[k] = A.spec[k]
        if A.eyes:
            a_['eyes'] = [{'t': round(t - s0, 3), 'who': w} for t, w in sorted(A.eyes, key=lambda k: k[0])]
        if A.under:
            a_['under'] = True
        if (A.spec or {}).get('liftM') is not None:
            a_['liftM'] = A.spec['liftM']
            # lying raised on a piece (a bed): getting up and walking off brings them down to the floor (draft 1 2026-12-13:
            # Mike got out of bed and walked off in the air)
            if A.spec.get('seatOn') and A.rest in ('lie', 'sleep', 'lieFwd', 'idle') and (A.spec.get('pose') in ('lie', 'sleep', 'lieFwd')):
                w0 = min([a for a, _ in A.walks] or [1e9])
                if w0 <= s0:
                    a_.pop('liftM')
                elif w0 < s1:
                    a_['liftUntil'] = round(w0 - s0, 3)
        if getattr(A, 'sit_from', None) is not None and A.sit_from < s1:
            a_['seatFrom'] = round(A.sit_from - s0, 3)
        if (A.spec or {}).get('size') is not None:   # a younger self in a memory is drawn small (player.js a.size; review 2026-12-13: little Mike read as a teen)
            a_['size'] = A.spec['size']
        # several people on one bench or table: each sits at the place nearest their own mark (2026-12-16: four kids of one
        # canteen table were put into one seat, the laughing friends stood inside Tyler)
        _F = next((f for f in ((m or {}).get('furniture') or []) if f.get('id') == (A.spec or {}).get('seatOn') and f.get('u')), None)
        if _F and not A.spec.get('seatSide') and A.spec.get('seatU') is None and sum(1 for o in cast.values() if (o.spec or {}).get('seatOn') == _F['id']) > 1 and (m or {}).get('proj'):
            _p, _q = m['proj'], SM.mark_uw(m, A.spec.get('mark', 'centre')); _b = [_p['xL'] + q * (_p['xR'] - _p['xL']) for q in _F['u']] + [_p['zB'] + q * (_p['zF'] - _p['zB']) for q in _F['w']]
            if _q and max(abs(_b[1] - _b[0]), abs(_b[3] - _b[2])) > 1:
                _x, _z = _p['xL'] + _q[0] * (_p['xR'] - _p['xL']), _p['zB'] + _q[1] * (_p['zF'] - _p['zB']); _wide = abs(_b[1] - _b[0]) >= abs(_b[3] - _b[2])
                a_['seatSide'] = ('front' if _z > (_b[2] + _b[3]) / 2 else 'back') if _wide else ('right' if _x > (_b[0] + _b[1]) / 2 else 'left')
                a_['seatU'] = round(min(0.95, max(0.05, (_x - min(_b[0], _b[1])) / abs(_b[1] - _b[0]) if _wide else (_z - _b[2]) / (_b[3] - _b[2]))), 3)
        for k in ('seatOn', 'seatSide', 'seatU', 'seatIn'):   # sat on a piece for the whole block (c02: Mike on the bunk); player.js places them
            if (A.spec or {}).get(k) is not None:
                a_[k] = A.spec[k]
        if (A.spec or {}).get('look'):   # a designed look for the whole block ("age25", "year10+suit"; unbound.py resolves names)
            a_['look'] = A.spec['look'] if isinstance(A.spec['look'], dict) else {'look': A.spec['look']}
        a_.update((overrides or {}).get(who, {}))
        # a story person seated on a room's seat_<piece> mark (seat: True) sits ON that piece: seatOn is filled in so the
        # checks know the seat, and the mark's spot is kept (crush c04 2026-12-14: Kofi + Mike on art-room stools 'sat on nothing')
        _seatMark = isinstance((A.spec or {}).get('mark'), str) and A.spec['mark'].startswith('seat_') and (A.spec or {}).get('seat') and not a_.get('seatOn') \
            and any(f.get('id') == A.spec['mark'][5:] for f in ((m or {}).get('furniture') or []))
        if _seatMark:
            a_['seatOn'] = A.spec['mark'][5:]
        _lying = ((a_.get('poses') or [{}])[0].get('pose') or a_.get('pose')) in ('lie', 'sleep', 'lieFwd')
        if a_.get('seatOn') and 'path' not in a_ and not _lying and not _seatMark:   # seated by the piece they sit on (player.js resolveMarks): not by the mark
            # (a body lying on a bed keeps the spot compile_block worked out: 2026-12-13, the sitter's spot put the feet mid-bed)
            a_.pop('x', None); a_.pop('y', None)
        out.append(a_)
    return out
