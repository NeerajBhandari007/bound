"""Mouth timing from the real voice: python -I kit3d/lips.py line.wav [--text "the words"] -> line.lips.json ([[start, end, shape]], seconds).
Rhubarb (MIT) listens to the line; its shapes become our 4 talking mouths: 0 closed, 1 open, 2 small o, 3 tall O. -1 = silence.
The words come from line.words.json next to the voice file when it is there. Kept: it is only worked out again when the voice file is newer."""
import argparse, json, pathlib, subprocess, sys, tempfile
HERE = pathlib.Path(__file__).resolve().parent
SHAPE = {'A': 0, 'B': 1, 'C': 1, 'D': 3, 'E': 2, 'F': 2, 'G': 0, 'H': 1, 'X': -1}
STEP = 1 / 12   # our mouths change 12 times a second at most (locked talking style)


def lips(wav, text=None, force=False):
    wav = pathlib.Path(wav); out = wav.with_suffix('.lips.json')
    if out.exists() and not force and out.stat().st_mtime >= wav.stat().st_mtime:
        return json.loads(out.read_text())
    words = wav.with_suffix('.words.json')
    if text is None and words.exists():
        text = ' '.join(w['w'] for w in json.loads(words.read_text(encoding='utf-8')))
    with tempfile.TemporaryDirectory() as d:
        d = pathlib.Path(d); a = d / 'a.wav'
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(wav), '-ac', '1', '-ar', '16000', str(a)], check=True)
        cmd = [str(HERE / 'bin/rhubarb/rhubarb.exe'), '-q', '-f', 'json', '-o', str(d / 'o.json')]
        if text:
            (d / 't.txt').write_text(text, encoding='utf-8'); cmd += ['-d', str(d / 't.txt')]
        subprocess.run(cmd + [str(a)], check=True); cues = json.loads((d / 'o.json').read_text())['mouthCues']
    # one shape per twelfth of a second: the one heard longest in it
    end, n, steps = cues[-1]['end'], 0, []
    while n * STEP < end:
        t0, t1 = n * STEP, (n + 1) * STEP; w = {}
        for c in cues:
            o = min(t1, c['end']) - max(t0, c['start'])
            if o > 0: w[SHAPE[c['value']]] = w.get(SHAPE[c['value']], 0) + o
        steps.append([round(t0, 3), round(min(t1, end), 3), max(w, key=w.get)]); n += 1
    res = []
    for s in steps:
        if res and res[-1][2] == s[2]: res[-1][1] = s[1]
        else: res.append(s)
    out.write_text(json.dumps(res)); return res


if __name__ == '__main__':
    p = argparse.ArgumentParser(); p.add_argument('wav', nargs='+'); p.add_argument('--text'); p.add_argument('--force', action='store_true'); a = p.parse_args()
    for w in a.wav: print(w, json.dumps(lips(w, a.text, a.force)))
