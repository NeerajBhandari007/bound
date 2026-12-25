"""Mood music plan (owner 2026-12-07): "change the music according to the video: it will be on throughout the video
but according to the mood" + "when the environment noise is there, there's no need for music".

The whole episode (all chapters end to end) gets one music plan:
  1. every shot gets a MOOD (calm, quirky, tense, emotional, epic):
       - explicit: "mood": "tense" on a shot or a chapter in episode.json, kept until changed ("mood": "auto" hands
         back to the automatic choice);
       - automatic: keyword / sentiment rules over the shot's words (narration + dialogue), plus the faces the
         blocking gives the actors (angry, scared, sad, ...). No cue -> the shot keeps the previous mood; the first
         shot falls back to the episode's base mood (from "music": "<mood or old folder>", default quirky).
  2. smoothing: runs of one mood become segments; an automatic segment shorter than MIN_SEG (20 s) merges into the
     neighbour whose mood it scores higher (tie: the longer one). Explicit segments are never merged away.
  3. each segment takes a track from that mood's folder (assets/music/moods/<mood>/ or assets/music/_candidates/
     <mood>/), seeded by the episode slug, never repeating a track while the folder has unused ones; it starts after
     the track's silent lead-in (a reused track resumes where it stopped). Segments crossfade over XF (2.5 s,
     equal-power) centred on the cut; a segment longer than its track loops with a LOOP_XF (3 s) crossfade.
  4. environment beds (a shot with "ambience"): the music is OFF under them, faded out / back in over BED_RAMP
     (1 s); beds less than BED_GAP (3 s) apart count as one. A segment wholly under a bed gets no track.
     An environment sound cue (alarm, siren, horn, murmur, rain, static, radio, geiger... see ENV_WORDS) that plays
     ENV_MIN (1.5 s) or longer is a bed too, for as long as it plays (owner 2026-12-09: "when a siren is going,
     turn the music off").
The mixer (unbound.py cmd_mix) renders each chapter's slice of this plan; meta writes the credits of the tracks used.
"""
import array, hashlib, json, math, os, random, re, subprocess

MOODS = ('calm', 'quirky', 'tense', 'emotional', 'epic')
# the old mood folders (SKILL step 8) -> the mood they stand for, so "music": "comedy" still means something
LEGACY = {'comedy': 'quirky', 'upbeat': 'quirky', 'retro': 'quirky', 'curious': 'quirky', 'warm': 'calm',
          'ancient': 'calm', 'mystery': 'tense', 'tense': 'tense', 'sad': 'emotional', 'epic': 'epic',
          'triumphant': 'epic'}
DEFAULT_MOOD = 'quirky'
MIN_SEG = 20.0     # s: no automatic mood segment shorter than this
XF = 2.5           # s: crossfade between mood segments
LOOP_XF = 3.0      # s: crossfade when a track loops (none of the tracks is a seamless loop)
FADE_IN, FADE_OUT = 1.2, 1.5   # s: very start / very end of the video
BED_RAMP = 1.0     # s: music fades out before a bed starts and back in after it ends
BED_GAP = 3.0      # s: beds closer than this are one bed (no 2 s blip of music between them)
AUDIO_EXT = ('.mp3', '.wav', '.m4a', '.ogg', '.flac')
# environment sound cues: while one plays (ENV_MIN s or longer) the music is off, like under an ambience bed
# matched on the name's own words (split on _ - and digits), so voc_strain is not 'rain'; a whoosh is never one
ENV_WORDS = set('alarm alarms siren sirens horn bed murmur chatter rain storm wind traffic static radio geiger engine'.split())
NOT_ENV = set('swoosh whoosh'.split())


def is_env(name):
    w = set(re.split(r'[_\-\s\d]+', name.lower()))
    return bool(w & ENV_WORDS) and not (w & NOT_ENV)
ENV_MIN = 1.5
_SFXLEN = {}


def _sfx_len(assets, name):
    if name not in _SFXLEN:
        d = None
        for ext in AUDIO_EXT:
            f = os.path.join(assets, 'sfx', name + ext)
            if os.path.exists(f):
                r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], capture_output=True, text=True)
                try:
                    d = float(r.stdout.strip())
                except ValueError:
                    d = None
                break
        _SFXLEN[name] = d
    return _SFXLEN[name]


def env_beds(tl, assets):
    """(start, end) in chapter time of every environment sound cue that plays ENV_MIN s or longer."""
    out = []
    for s in tl.get('shots') or []:
        for c in s.get('sfx') or []:
            n = (c.get('name') or '').lower()
            if not is_env(n):
                continue
            a = s['start'] + float(c.get('t', 0)) + float(c.get('offset', 0))
            ln = float(c.get('len', 0)) or (s['end'] - a if c.get('loop') else _sfx_len(assets, n))
            if ln and ln >= ENV_MIN:
                out.append((max(0.0, a), a + ln))
    return out

# keyword lexicon (lower case, matched on the word and on simple stems). Keep it small and readable.
LEX = {
    'tense': '''late detention excuse caught trouble danger dangerous scared afraid fear terrified nervous panic panicked
        guard police cop arrest arrested secret suddenly alarm threat chase chased hide hid hiding lie lied liar worst
        wrong warning warn strange mystery mysterious scream screamed storm fight attack dead die died kill blood trapped
        escape steal stole stolen thief gun knife shock shocked gasp gasps sweat expelled fired punish punished angry
        furious yell yelled shouts shout dark creepy footsteps locked missing suspicious busted principal''',
    'emotional': '''sorry cry cried crying tears tear sad miss missed alone lonely love loved mom mum dad mother father
        grandma grandpa grandmother grandfather goodbye forgive forgave hug hugged heart hurt lost sick hospital funeral
        remember regret family apologize apologise broke broken fault proud promise memories memory wish''',
    'quirky': '''funny laugh laughed laughing joke weird silly prank pizza cat dog banana accidentally oops awkward
        embarrassed embarrassing ridiculous giggle snack cake asleep nap burp dance danced crazy forgot snore snoring
        sneeze chicken duck monkey cookie candy sandwich spaghetti fart oddly strangely somehow''',
    'epic': '''finally win won victory hero champion power powerful million millions billion world history greatest
        legend legendary battle army king queen rich famous triumph incredible biggest saved save rescue rescued glory
        superpower destiny unstoppable''',
    'calm': '''morning quiet calm peaceful slowly sunny relax relaxed home garden ordinary normal usual breakfast coffee
        tea lake gently softly evening sunset breeze cozy''',
}
WORD_MOOD = {w: m for m, ws in LEX.items() for w in ws.split()}
FACE_MOOD = {'angry': 'tense', 'scared': 'tense', 'shock': 'tense', 'suspicious': 'tense', 'confused': 'quirky',
             'sad': 'emotional', 'cry': 'emotional', 'happy': 'calm', 'grin': 'quirky', 'smug': 'quirky',
             'sleepy': 'quirky', 'glow': 'epic'}
FACE_W = 0.5       # a face counts half a keyword
BANG_W = 0.3       # each "!" leans tense
THRESH = 1.0       # a shot needs this much evidence to change the mood


def _norm(w):
    return re.sub(r"[^a-z']+", '', w.lower().replace('’', "'")).strip("'")


def _word_mood(w):
    if w in WORD_MOOD:
        return WORD_MOOD[w]
    for suf in ('s', 'es', 'ed', 'ing', "'s"):
        if w.endswith(suf) and w[:-len(suf)] in WORD_MOOD:
            return WORD_MOOD[w[:-len(suf)]]
    return None


def music_mode(ep, ch):
    """('off' | 'forced' | 'mood', base_mood). A file (or {"file": ...}) forces the old single track."""
    m = ch.get('music', ep.get('music'))
    if m is False:
        return 'off', None
    if isinstance(m, dict):
        return ('forced', None) if m.get('file') else ('mood', _base(m.get('mood')))
    if m is None or m in ('auto', 'mood'):
        return 'mood', DEFAULT_MOOD
    if m in MOODS or m in LEGACY:
        return 'mood', _base(m)
    return 'forced', None


def _base(m):
    if m in MOODS:
        return m
    return LEGACY.get(m, DEFAULT_MOOD)


def mood_dir(assets, mood):
    for root in ('moods', '_candidates'):
        d = os.path.join(assets, 'music', root, mood)
        if os.path.isdir(d) and any(f.lower().endswith(AUDIO_EXT) for f in os.listdir(d)):
            return d
    return None


def _body(path, lead, tail):
    """the part of a track that is really heard: its quiet first and last seconds (over 12 dB under its usual level) left out.
    A loop joins body to body; before (2026-12-20, taxi 4:38) the faded end and start of the track made 10 silent seconds."""
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', '4000', '-f', 's16le', '-'], capture_output=True).stdout
    x = array.array('h'); x.frombytes(raw[:len(raw) // 2 * 2])
    db = [10 * math.log10(sum(v * v for v in x[i:i + 4000]) / 4000 + 1e-3) for i in range(0, len(x) - 3999, 4000)]   # one value a second
    if len(db) < 40:
        return round(lead, 3), round(tail, 3)
    lim = sorted(db)[len(db) // 2] - 12
    loud = [i for i, v in enumerate(db) if v >= lim]
    b0, b1 = max(lead, float(loud[0])), min(tail, float(loud[-1] + 1))
    return (round(b0, 3), round(b1, 3)) if b1 - b0 >= 0.6 * (tail - lead) else (round(lead, 3), round(tail, 3))


_INFO = {}
def track_info(path):
    """duration, end of the silent lead-in, end of the sound (before a silent tail), via silencedetect at -50 dB."""
    if path in _INFO:
        return _INFO[path]
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af', 'silencedetect=n=-50dB:d=0.3', '-f', 'null', '-'],
                       capture_output=True, text=True)
    m = re.search(r'Duration:\s*(\d+):(\d+):([\d.]+)', r.stderr)
    dur = int(m.group(1)) * 3600 + int(m.group(2)) * 60 + float(m.group(3)) if m else 120.0
    starts = [float(x) for x in re.findall(r'silence_start:\s*(-?[\d.]+)', r.stderr)]
    ends = [float(x) for x in re.findall(r'silence_end:\s*([\d.]+)', r.stderr)]
    lead = ends[0] if starts and starts[0] <= 0.05 and ends else 0.0
    tail = starts[-1] if starts and len(starts) > len(ends) and starts[-1] > lead + 10 else dur
    _INFO[path] = {'dur': round(dur, 3), 'lead': round(lead, 3), 'end': round(tail, 3)}
    b0, b1 = _body(path, lead, tail)
    _INFO[path].update(body0=b0, body1=b1)
    return _INFO[path]


def shot_cues(s, words, t0):
    """Mood scores of one shot: keyword hits in its words, '!' marks, the actors' faces."""
    sc = {m: 0.0 for m in MOODS}; why = {m: [] for m in MOODS}
    for w in words:
        if s['start'] <= w['s'] - t0 < s['end']:
            raw = w.get('w', '')
            m = _word_mood(_norm(raw))
            if m:
                sc[m] += 1; why[m].append(_norm(raw))
            if '!' in raw:
                sc['tense'] += BANG_W; why['tense'].append('!')
    d = s['end'] - s['start']
    for a in s.get('actors') or []:
        if a.get('extra') or a.get('seated'):
            continue
        cur = None
        for f in sorted(a.get('faces') or [], key=lambda f: f.get('t', 0)):
            t = f.get('t', 0)
            if t <= 0:
                cur = f.get('face')
            elif t < d:
                if f.get('face') in FACE_MOOD:
                    sc[FACE_MOOD[f['face']]] += FACE_W; why[FACE_MOOD[f['face']]].append('face ' + f['face'])
        if cur in FACE_MOOD:
            sc[FACE_MOOD[cur]] += FACE_W; why[FACE_MOOD[cur]].append('face ' + cur)
    return sc, why


def _merge_beds(iv):
    out = []
    for a, b in sorted(iv):
        if out and a - out[-1][1] < BED_GAP:
            out[-1][1] = max(out[-1][1], b)
        else:
            out.append([a, b])
    return [tuple(x) for x in out]


def plan(ep, chapters, timelines, assets, log=print):
    """chapters: the episode's chapter dicts in order; timelines: {cid: timeline json}. Returns the plan dict."""
    slug = ep.get('slug', '')
    shots, offs, off = [], {}, 0.0
    envs = []   # environment sound cues (music off while they play)
    explicit = None   # carried explicit mood ("kept until changed")
    for ch in chapters:
        cid = ch['id']; tl = timelines[cid]; offs[cid] = off
        mode, base = music_mode(ep, ch)
        if ch.get('mood'):
            explicit = None if ch['mood'] == 'auto' else ch['mood']
        eshots = ch.get('shots') or []
        same = len(eshots) == len(tl['shots'])
        for i, s in enumerate(tl['shots']):
            em = s.get('mood') or (eshots[i].get('mood') if same else None)
            if em:
                explicit = None if em == 'auto' else em
            sc, why = shot_cues(s, tl.get('words') or [], tl.get('t0') or 0)
            shots.append({'cid': cid, 'i': i, 'start': off + s['start'], 'end': off + s['end'], 'mode': mode,
                          'base': base, 'explicit': explicit if mode == 'mood' else None, 'sc': sc, 'why': why,
                          'bed': bool(s.get('ambience') or s.get('hush'))})
        envs += [(off + a, off + b) for a, b in env_beds(tl, assets)]
        off += tl['duration']
    total = off
    for e in [x['explicit'] for x in shots if x['explicit']]:
        if e not in MOODS:
            raise ValueError(f'unknown mood "{e}" (moods: {", ".join(MOODS)}, or "auto")')
    # 1. a mood per shot
    prev = None
    for x in shots:
        if x['mode'] != 'mood':
            x['mood'], x['reason'], x['lock'] = '_' + x['mode'], f'chapter music is {x["mode"]}', True; prev = None; continue
        if x['explicit']:
            x['mood'], x['reason'], x['lock'] = x['explicit'], 'explicit "mood" in episode.json', True
        else:
            best = max(MOODS, key=lambda m: (x['sc'][m], m == prev))
            if x['sc'][best] >= THRESH:
                x['mood'], x['reason'] = best, f'{best} {x["sc"][best]:.1f}: ' + ', '.join(x['why'][best][:6])
            elif prev:
                x['mood'], x['reason'] = prev, f'no strong cue, keeps {prev}'
            else:
                x['mood'], x['reason'] = x['base'], f'no strong cue, episode base mood {x["base"]}'
            x['lock'] = False
        prev = x['mood']
    # 1b. ONE track per video (owner 2026-12-07: "one video, one background music; different videos get music by what
    #     kind of script it is"): the whole video takes one mood: episode "mood" if set, else the mood the whole script
    #     scores highest (each shot's cues weighted by its length), else the episode base mood. No mood changes inside a video.
    mshots = [x for x in shots if x['mode'] == 'mood']
    if mshots:
        if ep.get('mood') and ep['mood'] != 'auto':
            if ep['mood'] not in MOODS:
                raise ValueError(f'unknown mood "{ep["mood"]}" (moods: {", ".join(MOODS)}, or "auto")')
            one, why1 = ep['mood'], 'explicit episode "mood"'
        elif isinstance(ep.get('music'), dict) and ep['music'].get('track') and ep['music'].get('mood'):   # the owner picked the track: its mood folder, not the script's score (2026-12-16: "the-long-dark" played instead of the pick)
            one, why1 = _base(ep['music']['mood']), 'the owner picked ' + str(ep['music']['track'])
        else:
            tot = {m: sum(x['sc'].get(m, 0) * max(1.0, x['end'] - x['start']) for x in mshots) for m in MOODS}
            best = max(MOODS, key=lambda m: tot[m])
            one, why1 = (best, 'whole script: ' + ', '.join(f'{m} {tot[m]:.0f}' for m in sorted(MOODS, key=lambda m: -tot[m]) if tot[m] > 0))                 if tot[best] > 0 else (mshots[0]['base'], f'no strong cue, episode base mood {mshots[0]["base"]}')
        for x in mshots:
            x['mood'], x['reason'], x['lock'] = one, f'one track per video ({why1})', True
    # 2. segments + smoothing
    segs = []
    for x in shots:
        if segs and segs[-1]['mood'] == x['mood']:
            g = segs[-1]; g['end'] = x['end']; g['shots'].append(x); g['lock'] = g['lock'] or x['lock']
        else:
            segs.append({'mood': x['mood'], 'start': x['start'], 'end': x['end'], 'shots': [x], 'lock': x['lock']})
    def score(g, m):
        return sum(x['sc'].get(m, 0) for x in g['shots'])
    while len(segs) > 1:
        short = [k for k, g in enumerate(segs) if not g['lock'] and g['end'] - g['start'] < MIN_SEG]
        if not short:
            break
        k = min(short, key=lambda k: segs[k]['end'] - segs[k]['start'])
        g = segs[k]
        nb = [j for j in (k - 1, k + 1) if 0 <= j < len(segs) and not segs[j]['mood'].startswith('_')]
        if not nb:
            g['lock'] = True; continue
        j = max(nb, key=lambda j: (score(g, segs[j]['mood']), segs[j]['end'] - segs[j]['start']))
        h = segs[j]
        a, b = (h, g) if j < k else (g, h)
        merged = {'mood': h['mood'], 'start': a['start'], 'end': b['end'], 'shots': a['shots'] + b['shots'], 'lock': h['lock'],
                  'merged': (g.get('merged') or []) + (h.get('merged') or []) + [f'{g["mood"]} {g["start"]:.1f}-{g["end"]:.1f}s ({g["end"] - g["start"]:.1f}s < {MIN_SEG:.0f}s)']}
        segs[min(j, k):max(j, k) + 1] = [merged]
        # neighbours that now share a mood become one
        i = 0
        while i + 1 < len(segs):
            if segs[i]['mood'] == segs[i + 1]['mood']:
                p, q = segs[i], segs[i + 1]
                segs[i:i + 2] = [{'mood': p['mood'], 'start': p['start'], 'end': q['end'], 'shots': p['shots'] + q['shots'],
                                  'lock': p['lock'] or q['lock'], 'merged': (p.get('merged') or []) + (q.get('merged') or [])}]
            else:
                i += 1
    # 3. beds (music off), tracks
    beds = _merge_beds([(x['start'], x['end']) for x in shots if x['bed']] + envs)
    def bed_cover(a, b):
        return sum(max(0.0, min(b, y) - max(a, x)) for x, y in beds)
    used, order, plan_segs = {}, {}, []
    for k, g in enumerate(segs):
        reason = '; '.join(list(dict.fromkeys(x['reason'] for x in g['shots']))[:4])
        if g.get('merged'):
            reason += ' | merged: ' + ', '.join(g['merged'])
        seg = {'mood': g['mood'], 'start': round(g['start'], 3), 'end': round(g['end'], 3), 'explicit': g['lock'] and not g['mood'].startswith('_'),
               'reason': reason, 'track': None, 'offset': None, 'shots': [f'{x["cid"]}#{x["i"] + 1}' for x in g['shots']]}
        plan_segs.append(seg)
        if g['mood'].startswith('_'):
            continue
        if bed_cover(g['start'], g['end']) >= g['end'] - g['start'] - 0.5:
            seg['reason'] += ' | wholly under an environment bed: no music'; continue
        d = mood_dir(assets, g['mood'])
        if not d:
            seg['reason'] += f' | no tracks in a "{g["mood"]}" folder'; log(f'warning: no music folder for mood {g["mood"]}'); continue
        if g['mood'] not in order:
            files = sorted(os.path.join(d, f) for f in os.listdir(d) if f.lower().endswith(AUDIO_EXT))
            random.Random(int(hashlib.sha1(f'{slug}|{g["mood"]}'.encode()).hexdigest(), 16)).shuffle(files)
            pin = (ep.get('music') or {}).get('track') if isinstance(ep.get('music'), dict) else None   # owner's pick: "music": {"track": "the-long-dark"}
            if pin:
                files.sort(key=lambda f: os.path.splitext(os.path.basename(f))[0] != os.path.splitext(os.path.basename(pin))[0])
            order[g['mood']] = files
        files = order[g['mood']]
        fresh = [f for f in files if f not in used]
        f = fresh[0] if fresh else min(files, key=lambda f: used[f]['n'])
        info = track_info(f)
        off0 = info['lead'] if f not in used else used[f]['resume']
        seg['track'], seg['offset'] = f, round(off0, 3)
        used.setdefault(f, {'n': 0, 'resume': off0}); used[f]['n'] += 1
    # 4. pieces: what plays where (global seconds), with fades
    pieces, xfades = [], []
    for k, seg in enumerate(plan_segs):
        if k > 0:
            xfades.append(round(seg['start'], 3))
        if not seg['track']:
            continue
        info = track_info(seg['track'])
        first, last = k == 0, k == len(plan_segs) - 1
        g0 = seg['start'] - (0 if first else XF / 2); g1 = seg['end'] + (0 if last else XF / 2)
        xin = FADE_IN if first else XF; xout = FADE_OUT if last else XF
        pos, src, loops = g0, seg['offset'], 0
        while True:
            avail = info['body1'] - src
            if g1 - pos <= avail or avail < 2 * LOOP_XF + 5:
                pieces.append({'file': seg['track'], 'g0': round(pos, 3), 'g1': round(g1, 3), 'src': round(src, 3), 'xin': xin, 'xout': xout, 'seg': k})
                used[seg['track']]['resume'] = (src + g1 - pos) % max(1.0, info['end'])
                break
            pend = pos + avail
            pieces.append({'file': seg['track'], 'g0': round(pos, 3), 'g1': round(pend, 3), 'src': round(src, 3), 'xin': xin, 'xout': LOOP_XF, 'seg': k})
            loops += 1; pos = pend - LOOP_XF; src = info['body0']; xin = LOOP_XF
        seg['loops'] = loops
        seg['loopAt'] = [round(p['g0'], 3) for p in pieces if p['seg'] == k][1:]
    return {'slug': slug, 'duration': round(total, 3), 'chapters': {c: round(o, 3) for c, o in offs.items()},
            'segments': plan_segs, 'pieces': pieces, 'beds': [[round(a, 3), round(b, 3)] for a, b in beds],
            'crossfades': xfades, 'xf': XF, 'loopXf': LOOP_XF, 'bedRamp': BED_RAMP}


def describe(p, log=print):
    for s in p['segments']:
        tr = os.path.basename(s['track']) if s['track'] else '(no music)'
        extra = f', loops at {s["loopAt"]}' if s.get('loopAt') else ''
        log(f'music {s["start"]:7.1f}-{s["end"]:7.1f}s  {s["mood"]:<9} {"[explicit] " if s["explicit"] else ""}{tr}'
            f'{" from " + format(s["offset"], ".1f") + "s" if s["track"] else ""}{extra}  <- {s["reason"]}')
    if p['crossfades']:
        log(f'music crossfades ({p["xf"]:.1f}s, centred) at: ' + ', '.join(f'{t:.1f}s' for t in p['crossfades']))
    if p['beds']:
        log(f'music OFF under environment beds ({p["bedRamp"]:.1f}s ramps): ' + ', '.join(f'{a:.1f}-{b:.1f}s' for a, b in p['beds']))


def chapter_graph(p, cid, dur, first_input, gain_of, dips=(), ramp=None):
    """ffmpeg inputs + filter lines rendering this chapter's slice of the plan. Returns (inputs, filters, label) or
    None when no music plays in the chapter. gain_of(piece) -> linear volume levelling the part of the track that
    the piece plays (its own loudness, src .. src + length) under the voice."""
    choff = p['chapters'][cid]; c1 = choff + dur
    ramp = p.get('bedRamp', BED_RAMP) if ramp is None else ramp
    inputs, filters, labels, n = [], [], [], first_input
    for q in p['pieces']:
        a, b = max(q['g0'], choff), min(q['g1'], c1)
        if b - a < 0.02:
            continue
        L = q['g1'] - q['g0']; sh = a - q['g0']          # T = t + sh is the time since the piece's own start
        env = []
        if q['xin'] > 0:
            env.append(f"sin(PI/2*clip((t+{sh:.3f})/{q['xin']:.3f},0,1))")
        if q['xout'] > 0:
            env.append(f"sin(PI/2*clip(({L:.3f}-t-{sh:.3f})/{q['xout']:.3f},0,1))")
        g = gain_of(q)
        ms = int(round((a - choff) * 1000))
        inputs += ['-i', q['file']]
        filters.append(f"[{n}:a]atrim=start={q['src'] + sh:.3f}:duration={b - a:.3f},asetpts=PTS-STARTPTS,aresample=48000,"
                       f"aformat=channel_layouts=stereo,asetnsamples=n=480,volume='{g}*{'*'.join(env) or '1'}':eval=frame,"
                       f"adelay={ms}|{ms}[mp{n}]")
        labels.append(f'[mp{n}]'); n += 1
    if not labels:
        return None
    gate = ''
    terms = []
    for x, y in p['beds']:
        if y + ramp < choff or x - ramp > c1:
            continue
        # the music goes while the bed comes (half of the ramp on each side of the cut): it used to be gone a whole second
        # before the bed began, a hole of near silence at every change (owner 2026-12-20 "no sound for a sec")
        h = min(ramp / 2, (y - x) / 2)
        a0, b0 = x - choff + h, y - choff - h
        terms.append(f"(1-clip(min((t-{a0 - ramp:.3f})/{ramp:.3f},({b0 + ramp:.3f}-t)/{ramp:.3f}),0,1))")
    if terms:
        gate = f",volume='{'*'.join(terms)}':eval=frame"
    dip = ''
    if dips:
        cond = '+'.join(f'between(t,{max(0, a0):.3f},{b0:.3f})' for a0, b0 in dips)
        dip = f",volume='if({cond},0.06,1)':eval=frame"
    head = f"{''.join(labels)}amix=inputs={len(labels)}:normalize=0:dropout_transition=0" if len(labels) > 1 else f'{labels[0]}anull'
    filters.append(f"{head},apad=whole_dur={dur:.3f},atrim=0:{dur:.3f},highshelf=f=2000:g=-10,asetnsamples=n=480{dip}{gate}[mus]")
    return inputs, filters, '[mus]', n


_CRED = {}
def credit_lines(assets):
    """file name -> credit text: SOURCES.md credit blocks next to the mood folders + assets/music/CREDITS.json."""
    if _CRED:
        return _CRED
    cj = os.path.join(assets, 'music', 'CREDITS.json')
    if os.path.exists(cj):
        _CRED.update(json.load(open(cj, encoding='utf-8')))
    for root in ('moods', '_candidates'):
        sp = os.path.join(assets, 'music', root, 'SOURCES.md')
        if os.path.exists(sp):
            txt = open(sp, encoding='utf-8').read()
            for m in re.finditer(r'^- \*\*([^*]+)\*\*.*?Credit line:\s*```[^\n]*\n(.*?)```', txt, re.S | re.M):
                _CRED.setdefault(m.group(1).strip(), '\n'.join(l.strip() for l in m.group(2).strip().splitlines()))
    return _CRED
