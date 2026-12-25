"""PEEK: look at one block while staging, before the whole-chapter board (2026-12-08 post-mortem: staging was blind;
every fault was first seen by the board reviewer). Idea from reference/animated-shorts-kit tools/stills.sh and
reference/fahniazz__claude-shorts-skills beat_sheet.py (one frame per phrase, captioned).

    python -I tools/peek.py episodes/<ep> --chapter c06 --at "People look away"      # the shot(s) under that line
    python -I tools/peek.py episodes/<ep> --chapter c06 --shots 4-6                  # shots by number (1-based)

Run `unbound.py timeline <ep> --chapter cXX` first (seconds). Renders 3 frames per shot (10% / 50% / 90%) at half size,
with the line being spoken under each, into build/peek_<cid>.jpg. Local and free; read the one image.
"""
import argparse
import json
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def words_at(tl, t):
    ws = [w for w in tl.get('words') or [] if w['s'] - 1.2 <= t <= w['e'] + 1.2]
    return ' '.join(w['w'] for w in ws)[:110]


def find_shots(tl, at=None, shots=None):
    S = tl['shots']
    if shots:
        return [k for p in shots.split(',') for a, _, b in [p.partition('-')] for k in range(int(a) - 1, int(b or a))]
    words = tl.get('words') or []
    key = re.sub(r'[^a-z ]', '', at.lower()).split()
    for i in range(len(words)):
        seq = [re.sub(r'[^a-z]', '', w['w'].lower()) for w in words[i:i + len(key)]]
        if seq == key:
            t0, t1 = words[i]['s'], words[i + len(key) - 1]['e']
            return [k for k, s in enumerate(S) if s['start'] < t1 + 0.6 and s['end'] > t0]
    sys.exit(f'peek: "{at}" not found in the voice track')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('ep'); ap.add_argument('--chapter', required=True)
    ap.add_argument('--at'); ap.add_argument('--shots')
    a = ap.parse_args()
    tp = os.path.join(a.ep, 'build', f'{a.chapter}.timeline.json')
    tl = json.load(open(tp, encoding='utf-8')); fps = tl['fps']
    idx = find_shots(tl, a.at, a.shots)
    picks = []
    for k in idx:
        s = tl['shots'][k]
        for p in (0.1, 0.5, 0.9):
            t = s['start'] + p * (s['end'] - s['start'])
            picks.append((k, t, int(t * fps)))
    sd = os.path.join(a.ep, 'build', 'peek', a.chapter)
    os.makedirs(sd, exist_ok=True)
    for f in os.listdir(sd):
        if f.endswith('.png'):
            os.remove(os.path.join(sd, f))
    subprocess.run(['node', os.path.join(ROOT, 'engine', 'render.mjs'), '--timeline', tp, '--stills',
                    ','.join(str(f) for _, _, f in picks), '--stills-dir', sd, '--scale', '0.5'], check=True)
    from PIL import Image, ImageDraw
    w = 640; im0 = Image.open(os.path.join(sd, f'f{picks[0][2]:06d}.png')); h = int(w * im0.height / im0.width); cap = 34
    rows = len(idx)
    sheet = Image.new('RGB', (3 * w, rows * (h + cap)), (20, 18, 24)); d = ImageDraw.Draw(sheet)
    for n, (k, t, f) in enumerate(picks):
        r, c = divmod(n, 3)
        p = os.path.join(sd, f'f{f:06d}.png')
        if os.path.exists(p):
            sheet.paste(Image.open(p).resize((w, h)), (c * w, r * (h + cap)))
        d.text((c * w + 6, r * (h + cap) + h + 3), f'shot {k + 1}  {t:.1f}s  {words_at(tl, t)}', fill=(255, 236, 170))
    out = os.path.join(a.ep, 'build', f'peek_{a.chapter}.jpg')
    sheet.save(out, quality=85)
    print('  peek', out, f'({rows} shot(s), 10/50/90%)')


if __name__ == '__main__':
    main()
