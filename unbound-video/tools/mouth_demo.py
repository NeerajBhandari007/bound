# python tools/mouth_demo.py <outDir>
# Talking-mouth check clip: narrator (Edge Andrew) + one quoted line said by the mom in her own voice (Edge Ava).
# Narration keeps every mouth closed; only the mom's quoted line moves her mouth (4 shapes, ~12 changes a second),
# and the camera shows her while she talks. Writes mouth_demo.mp4 and the timeline next to it.
import sys, os, json, subprocess, pathlib, copy, asyncio
ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts')); import autodirect
import edge_tts
from faster_whisper import WhisperModel

out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
PARTS = [('n', 'en-US-AndrewNeural', 'You walk into the kitchen for a midnight snack. But your mom is already there, staring at you.'),
         ('mom', 'en-US-AvaNeural', '"Who ate the whole cake? I was saving that for your sister’s birthday party tomorrow!"'),
         ('n', 'en-US-AndrewNeural', 'You realize there is chocolate all over your face.')]
LEAD, GAP = 0.4, 0.35
wm = WhisperModel('base.en', device='cpu', compute_type='int8')
words, wavs, t = [], [], LEAD
for i, (who, v, text) in enumerate(PARTS):
    mp3, wav = out / f'_p{i}.mp3', out / f'_p{i}.wav'
    asyncio.run(edge_tts.Communicate(text, v).save(str(mp3)))
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(mp3), '-ar', '24000', '-ac', '1', str(wav)], check=True); mp3.unlink()
    segs, _ = wm.transcribe(str(wav), word_timestamps=True, language='en')
    for s in segs:
        for w in s.words:
            if w.word.strip(): words.append({'w': w.word.strip(), 's': round(w.start + t, 3), 'e': round(w.end + t, 3), 'who': who})
    d = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(wav)]))
    wavs.append((wav, t)); t += d + GAP
dur = round(t + 0.5, 2)

base = json.load(open(ROOT / 'episodes/test-kitchen/kitchen_test.timeline.json'))
hero = json.load(open(ROOT / 'config/hero_v1.json'))
brand = json.load(open(ROOT / 'config/brand.json', encoding='utf-8'))
low = [w['w'].lower().strip('.,!?"') for w in words]
at = lambda k: next(w['s'] for w, x in zip(words, low) if x.startswith(k))
t_but, t_star, t_real = at('but'), at('staring'), at('realiz')
line = [w for w in words if w['who'] == 'mom']
walk_end = min(2.4, t_but - 0.1)
shot = {'set': copy.deepcopy(base['shots'][0]['set']), 'start': 0, 'end': dur, 'camera': {'frame': 'ws'}, 'actors': [
    {'who': 'you', 'id': 'you', 'x': 220, 'y': 980, 'pose': 'walk', 'facing': 'right',
     'path': [{'t': 0, 'x': 220}, {'t': walk_end, 'x': 860, 'ease': 'linear'}],
     'poses': [{'t': 0, 'pose': 'walk'}, {'t': walk_end, 'pose': 'idle'}, {'t': t_real - 0.1, 'pose': 'shock'}],
     'faces': [{'t': 0, 'face': 'happy'}, {'t': t_star, 'face': 'scared'}, {'t': t_real, 'face': 'shock'}]},
    {'who': 'mom', 'id': 'mom', 'x': 1380, 'y': 980, 'pose': 'arms_crossed', 'facing': 'left',
     'poses': [{'t': 0, 'pose': 'arms_crossed'}, {'t': line[0]['s'] - 0.1, 'pose': 'point'}],
     'faces': [{'t': 0, 'face': 'angry'}],
     'talk': [[w['s'], w['e']] for w in line]}]}
autodirect.plan([shot], [{k: w[k] for k in ('w', 's', 'e')} for w in words], brand['style'])
tl = copy.deepcopy(base); tl.update({'duration': dur, 'words': words, 'shots': [shot]}); tl['cast'] = dict(base['cast']); tl['cast']['you'] = hero
tlp = out / 'mouth_demo.timeline.json'; json.dump(tl, open(tlp, 'w'), indent=1)
print('cuts', [(c['t'], c['frame'], c.get('focus'), c['why']) for c in shot['camera'].get('cuts', [])])
print('mom talks', line[0]['s'], '->', line[-1]['e'])
silent = out / '_silent.mp4'
subprocess.run(['node', str(ROOT / 'engine/render.mjs'), '--timeline', str(tlp), '--out', str(silent), '--workers', '4'], check=True, stdout=subprocess.DEVNULL)
ins = sum([['-i', str(w)] for w, _ in wavs], [])
mix = ''.join(f'[{i + 1}]adelay={int(o * 1000)}|{int(o * 1000)}[a{i}];' for i, (_, o) in enumerate(wavs)) + ''.join(f'[a{i}]' for i in range(len(wavs))) + f'amix=inputs={len(wavs)}:normalize=0[a]'
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(silent), *ins, '-filter_complex', mix, '-map', '0:v', '-map', '[a]',
                '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-ar', '48000', '-ac', '2', '-b:a', '192k', '-shortest', str(out / 'mouth_demo.mp4')], check=True)
silent.unlink(); [w.unlink() for w, _ in wavs]
print('ok', out / 'mouth_demo.mp4')
