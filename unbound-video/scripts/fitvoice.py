"""Fit the narration: shorten long pauses, then (optionally) speed the whole take up or down to land on a target length.

Studied from parallax-doc's fit_voice.py. Pauses are capped by what they follow: a sentence end keeps up to
0.55 s, a comma 0.35 s, anything else 0.3 s, so the rhythm of the read survives. The speed change keeps pitch and
stays between 0.85x and 1.25x; outside that, cut words instead (the tool says so). Word timings are moved to match.
The untouched takes are kept in audio/_orig/ and every run starts from them, so it is safe to run again with new numbers.
"""
import json, os, re, shutil, subprocess

CAPS = {'sentence': 0.55, 'comma': 0.35, 'word': 0.30, 'lead': 0.25, 'tail': 0.45}


def _cap(word):
    w = word.get('w', '')
    if re.search(r'[.!?]["\')’]?$', w):
        return CAPS['sentence']
    if re.search(r'[,;:—–-]["\')’]?$', w):
        return CAPS['comma']
    return CAPS['word']


def keep_segments(words, total, scale=1.0):
    """[(a, b)] spans of the original audio to keep, and a function mapping old time -> new time."""
    segs = []
    lead = words[0]['s']
    a = max(0.0, lead - CAPS['lead'] * scale)
    for i, w in enumerate(words[:-1]):
        nxt = words[i + 1]
        gap = nxt['s'] - w['e']
        cap = max(_cap(w) * scale, w.get('hold', 0))   # {pause N} in the narration: keep it
        if gap > cap + 0.02:
            half = cap / 2
            segs.append((a, w['e'] + half)); a = nxt['s'] - half
    segs.append((a, min(total, words[-1]['e'] + CAPS['tail'] * scale)))
    segs = [(round(x, 4), round(y, 4)) for x, y in segs if y - x > 0.005]

    def remap(t):
        out = 0.0
        for x, y in segs:
            if t <= x:
                return out
            if t <= y:
                return out + (t - x)
            out += y - x
        return out
    return segs, remap


def fit(ep_dir, ep, voice_file, duration, chapter=None, target_min=None, pause_scale=1.0, log=print):
    adir = os.path.join(ep_dir, 'audio'); odir = os.path.join(adir, '_orig'); os.makedirs(odir, exist_ok=True)
    chs = [c for c in ep['chapters'] if not chapter or c['id'] == chapter]
    plans = []
    for ch in chs:
        cid = ch['id']
        vf = voice_file(ep_dir, cid); wp = os.path.join(adir, cid + '.words.json')
        if not vf or not os.path.exists(wp):
            raise SystemExit(f'{cid}: run the voice step first')
        ov = os.path.join(odir, os.path.basename(vf)); ow = os.path.join(odir, cid + '.words.json')
        if not os.path.exists(ov):
            shutil.copyfile(vf, ov); shutil.copyfile(wp, ow)
        words = json.load(open(ow, encoding='utf-8'))
        total = duration(ov)
        segs, remap = keep_segments(words, total, pause_scale)
        new_len = sum(y - x for x, y in segs)
        plans.append((cid, vf, ov, words, segs, remap, total, new_len))
    before = sum(p[6] for p in plans); after = sum(p[7] for p in plans)
    speed = 1.0
    if target_min:
        want = target_min * 60.0
        speed = after / want
        if speed < 0.85 or speed > 1.25:
            log(f'  target {target_min} min needs {speed:.2f}x, outside 0.85-1.25x: '
                + ('cut about %d words instead' % int((after - want * 1.25) / 0.39) if speed > 1.25 else 'add narration instead'))
            speed = min(1.25, max(0.85, speed))
    for cid, vf, ov, words, segs, remap, total, new_len in plans:
        # exact cuts: trim each kept span and join them (sample-accurate, so word timings stay true)
        parts = [f'[0:a]atrim={x:.4f}:{y:.4f},asetpts=PTS-STARTPTS[p{k}]' for k, (x, y) in enumerate(segs)]
        fc = ';'.join(parts) + ';' + ''.join(f'[p{k}]' for k in range(len(segs))) + f'concat=n={len(segs)}:v=0:a=1'
        fc += (f',atempo={speed:.4f}' if abs(speed - 1) > 0.005 else '') + '[out]'
        script = os.path.join(adir, '_orig', cid + '.fit.txt')
        with open(script, 'w') as f:
            f.write(fc)
        tmp = os.path.splitext(vf)[0] + '.fit' + os.path.splitext(vf)[1]
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', ov, '-filter_complex_script', script, '-map', '[out]', tmp], check=True)
        os.replace(tmp, vf)
        out = []
        for w in words:
            nw = dict(w); nw['s'] = round(remap(w['s']) / speed, 3); nw['e'] = round(remap(w['e']) / speed, 3); out.append(nw)
        json.dump(out, open(os.path.join(ep_dir, 'audio', cid + '.words.json'), 'w', encoding='utf-8'))
        log(f'  {cid}: {total:.1f}s -> {new_len / speed:.1f}s ({len(segs) - 1} pauses shortened)')
    log(f'  total {before / 60:.2f} min -> {after / speed / 60:.2f} min' + (f' at {speed:.2f}x' if abs(speed - 1) > 0.005 else ''))
    log('  originals kept in audio/_orig (delete a chapter\'s files there to start again from a new take)')
