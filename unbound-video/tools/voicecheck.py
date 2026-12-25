"""Listens to every voice track and compares it with the script; says which sounds or lines run past their place.
python -I tools/voicecheck.py <episode> [c01 ...]   (owner 2026-12-17: "make sure yesterday's voice mistake doesn't happen")
1. a word read letter by letter ("OW" -> O, W), a missing or a wrong word  2. a line said by somebody who is not in the shot
3. a sound that runs on into another place  4. a person's voice clip that is not their own"""
import sys, os, re, json, difflib, subprocess
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(ROOT)
E = sys.argv[1].rstrip('/\\'); ep = json.load(open(E + '/episode.json', encoding='utf-8')); only = set(sys.argv[2:])
from faster_whisper import WhisperModel
M = WhisperModel('small.en', device='auto', compute_type='int8')
NUM = re.compile(r'\d')
def norm(t): return [w for w in re.sub(r"[^a-z0-9' ]", ' ', t.lower().replace('’', "'").replace('-', ' ')).split() if w]
def length(n):
    p = f'assets/sfx/{n}.mp3'
    return float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p], capture_output=True, text=True).stdout or 0) if os.path.exists(p) else 0
bad = 0
for ch in ep['chapters']:
    c = ch['id']
    if only and c not in only: continue
    T = json.load(open(f'{E}/build/{c}.timeline.json', encoding='utf-8')); W = T['words']
    said = norm(' '.join(w['w'] for w in W))
    seg, _ = M.transcribe(f'{E}/audio/{c}.wav', language='en', beam_size=5, word_timestamps=True, condition_on_previous_text=False)
    H = [(x, w.start) for s in seg for w in (s.words or []) for x in norm(w.word)]; heard = [h[0] for h in H]
    print(f'== {c}: {len(said)} words in the script, {len(heard)} heard')
    for op, a, b, i, j in difflib.SequenceMatcher(None, said, heard, autojunk=False).get_opcodes():
        if op == 'equal': continue
        x, y = ' '.join(said[a:b]), ' '.join(heard[i:j]); same = x.replace(' ', '').replace("'", '') == y.replace(' ', '').replace("'", '')
        if same or NUM.search(y): continue
        letters = [h for h in heard[i:j] if len(h) == 1 and h not in 'ai']
        t = H[min(i, len(H) - 1)][1] if H else 0
        print(f'  {"LETTERS" if letters else "differs"} {t:6.1f}s script "{x}" / heard "{y}"'); bad += bool(letters)
    S = T['shots']; place = lambda s: re.sub(r'_(night|off|dark|dusk|\d)$', '', str((s.get('set') or {}).get('location') if isinstance(s.get('set'), dict) else s.get('set')))
    for k, s in enumerate(S):
        end = s['end']
        for n in S[k + 1:]:
            if place(n) != place(s): break
            end = n['end']
        for x in s.get('sfx') or []:
            t = s['start'] + x['t'] + x.get('offset', 0); L = min(x.get('len') or 99, length(x['name'])); e = t + L if x.get('carry') else min(t + L, s['end'])
            if t < s['start'] - .02 and not x.get('pre'): print(f'  STARTS EARLY {t:.1f}s {x["name"]}'); bad += 1
            if e > end + .02: print(f'  SPILLS {t:.1f}-{e:.1f}s {x["name"]}: the place ends at {end:.1f}s' + (f' (why: {x["why"]})' if x.get('why') else '')); bad += 0 if x.get('why') else 1
            if str(x['name']).startswith('voc_'): print(f'  voice clip {t:6.1f}s {x["name"]:24} in the picture: {", ".join(str(a.get("who") or a.get("id")) for a in s.get("actors") or [] if not a.get("extra"))}')
    for w in W:
        if not w.get('who'): continue
        s = next((q for q in S if q['start'] <= (w['s'] + w['e']) / 2 < q['end']), None)
        if s and w['who'] not in [a.get('who') for a in s.get('actors') or []]: print(f'  NOT IN THE SHOT {w["s"]:.1f}s "{w["w"]}" is said by {w["who"]}')
print('faults:', bad)
