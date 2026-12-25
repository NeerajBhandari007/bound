"""Measure where each sound effect is loudest (HyperFrames references/sound.md s4, Apache-2.0): most files peak a few
frames after they start, so a hit placed at its start lands late. mix shifts a one-shot cue earlier by its peak, so the
peak lands one frame after the picture. Writes assets/sfx/peaks.json {name: seconds}. Re-run after adding sounds."""
import glob, json, os, subprocess, sys
import numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.path.join(ROOT, 'assets', 'sfx'); out = os.path.join(D, 'peaks.json')
old = json.load(open(out)) if os.path.exists(out) else {}
res = {}
QUIET = -12.0   # dBFS: a new file peaking under this is too quiet to mix
quiet = []
for p in sorted(glob.glob(os.path.join(D, '*.*'))):
    if p.endswith(('.json', '.txt', '.tsv')): continue
    n = os.path.splitext(os.path.basename(p))[0].lower()
    if n in old: res[n] = old[n]; continue
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-t', '2', '-ac', '1', '-ar', '8000', '-f', 's16le', '-'], capture_output=True)
    a = np.abs(np.frombuffer(r.stdout, dtype=np.int16).astype(np.float32))
    if a.size == 0: continue
    env = np.convolve(a, np.ones(80) / 80, mode='same')   # 10 ms envelope
    res[n] = round(float(np.argmax(env)) / 8000, 3)
    # 2026-12-13: a new TV sound came in ~30 dB quieter than the rest (peak -33.5 dB) and no "vol" could lift it
    pk_db = 20 * np.log10(max(float(a.max()), 1.0) / 32768)
    if pk_db < QUIET:
        quiet.append((n, round(float(pk_db), 1)))
json.dump(res, open(out, 'w'), indent=0, sort_keys=True)
v = sorted(res.values()); print(len(res), 'sounds; median peak', v[len(v) // 2], 's; over 0.1 s:', sum(x > 0.1 for x in v))
for n, db in quiet:
    print(f'QUIET new sound {n}: peak {db} dB (others peak near -2 dB). Raise the file before use, e.g. ffmpeg -af "volume={round(-2 - db)}dB,alimiter=limit=0.89"; keep the original in _archive.')
