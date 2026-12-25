# python tools/voice_videos.py <voiceDir> <outDir> [n1,n2,...]
# One kitchen-scene video per voice in <voiceDir>/voices.json: real word timings (faster-whisper) drive the poses,
# faces, mouth and camera cuts; the narration is muxed in and the speaker's name is printed in the top-left corner.
# Review videos only (the label is not part of the channel style). Also writes ALL_voices.mp4 (all of them in a row).
import sys, os, json, subprocess, pathlib, copy
ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts')); import autodirect

vdir, odir = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]); odir.mkdir(parents=True, exist_ok=True)
only = set(int(x) for x in sys.argv[3].split(',')) if len(sys.argv) > 3 else None
reg = json.load(open(vdir / os.environ.get('VOICES_JSON', 'voices.json')))
base = json.load(open(ROOT / 'episodes/test-kitchen/kitchen_test.timeline.json'))
brand = json.load(open(ROOT / 'config/brand.json', encoding='utf-8'))
hero = json.load(open(ROOT / 'config/hero_v1.json'))
NICE = {'edge': 'Edge (free, online)', 'kokoro': 'Kokoro (free, offline)', 'pocket': 'Pocket TTS (free, offline)',
        'kitten': 'Kitten TTS (free, offline)', 'piper': 'Piper (free, offline)'}

from faster_whisper import WhisperModel
wm = WhisperModel('base.en', device='cpu', compute_type='int8')

def timings(wav):
    segs, _ = wm.transcribe(str(wav), word_timestamps=True, language='en')
    # +0.4 s: the narration is muxed in 0.4 s after the picture starts
    return [{'w': w.word.strip(), 's': round(w.start + 0.4, 3), 'e': round(w.end + 0.4, 3)} for s in segs for w in s.words if w.word.strip()]

def build(words, dur):
    low = [w['w'].lower().strip('.,!?') for w in words]
    def at(*keys, default=None):
        for k in keys:
            for i, x in enumerate(low):
                if x.startswith(k): return words[i]['s']
        return default
    t_but = at('but', default=dur * 0.3); t_staring = at('staring', default=dur * 0.45)
    t_she = at('she', default=dur * 0.55); t_asks = at('asks', default=t_she + 0.3)
    t_real = at('realiz', 'realis', default=dur * 0.75)
    walk_end = min(2.4, t_but - 0.1)
    shot = {'set': copy.deepcopy(base['shots'][0]['set']), 'start': 0, 'end': dur, 'camera': {'frame': 'ws'},
            'actors': [
                {'who': 'you', 'id': 'you', 'x': 220, 'y': 980, 'pose': 'walk', 'facing': 'right',
                 'path': [{'t': 0, 'x': 220}, {'t': walk_end, 'x': 860, 'ease': 'linear'}],
                 'poses': [{'t': 0, 'pose': 'walk'}, {'t': walk_end, 'pose': 'idle'}, {'t': t_real - 0.1, 'pose': 'shock'}],
                 'faces': [{'t': 0, 'face': 'happy'}, {'t': t_staring, 'face': 'scared'}, {'t': t_real, 'face': 'shock'}]},
                {'who': 'mom', 'id': 'mom', 'x': 1380, 'y': 980, 'pose': 'arms_crossed', 'facing': 'left',
                 'poses': [{'t': 0, 'pose': 'arms_crossed'}, {'t': t_asks, 'pose': 'point'}],
                 'faces': [{'t': 0, 'face': 'angry'}]}]}  # all narration: nobody's mouth moves (see tools/mouth_demo.py for dialogue)
    autodirect.plan([shot], words, brand['style'])
    tl = copy.deepcopy(base); tl.update({'duration': dur, 'words': words, 'shots': [shot]})
    tl['cast'] = dict(base['cast']); tl['cast']['you'] = hero
    return tl

def short(eng, v):  # readable speaker name: en-US-AndrewNeural -> Andrew (US), am_michael -> Michael (US male)
    import re
    if eng == 'edge': m = re.match(r'en-(\w+)-(\w+?)(Multilingual)?Neural', v); return f"{m.group(2)} ({m.group(1)})" if m else v
    if eng == 'kokoro': return f"{v[3:].title()} ({'US' if v[0] == 'a' else 'UK'} {'male' if v[1] == 'm' else 'female'})"
    if eng == 'piper': p = v.split('-'); return f"{p[1].replace('_', ' ').title()} ({p[0][3:]})"
    return v.replace('_', ' ').title()
def esc(s): return s.replace('\\', '\\\\').replace(':', '\\:').replace("'", "\\'")
made = []
for r in reg:
    if only and r['n'] not in only: continue
    wav = vdir / r['file']; out = odir / f"{r['n']:02d}_{r['engine']}_{r['voice']}.mp4"
    label = f"{r['n']:02d}  {short(r['engine'], r['voice'])}  -  {NICE[r['engine']]}"
    if not out.exists():
        words = timings(wav)
        adur = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(wav)]))
        dur = round(adur + 0.9, 2)
        tl = build(words, dur); tlp = odir / f"_{r['n']:02d}.timeline.json"; json.dump(tl, open(tlp, 'w'), indent=1)
        silent = odir / f"_{r['n']:02d}_silent.mp4"
        subprocess.run(['node', str(ROOT / 'engine/render.mjs'), '--timeline', str(tlp), '--out', str(silent), '--workers', '4'], check=True, stdout=subprocess.DEVNULL)
        draw = (f"drawtext=fontfile='C\\:/Windows/Fonts/arialbd.ttf':text='{esc(label)}':x=36:y=32:fontsize=40:fontcolor=white:"
                "box=1:boxcolor=black@0.55:boxborderw=14")
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(silent), '-itsoffset', '0.4', '-i', str(wav), '-vf', draw,
                        '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-ar', '48000', '-ac', '2', '-b:a', '192k',
                        '-af', 'apad', '-shortest', str(out)], check=True)
        silent.unlink(); tlp.unlink()
        print('ok', out.name, flush=True)
    made.append(out)
if not only and made:
    lst = odir / '_list.txt'; lst.write_text(''.join(f"file '{m.as_posix()}'\n" for m in made))
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', str(lst), '-c', 'copy', str(odir / 'ALL_voices.mp4')], check=True)
    lst.unlink(); print('ALL_voices.mp4', len(made))
