# python tools/voice_bank.py <outDir> [textFile]
# Reads one text with every free voice we know (local: Kokoro, Pocket TTS, Kitten TTS, Piper; online: Edge).
# Writes <outDir>/<nn>_<engine>_<voice>.wav and voices.json (id, engine, voice, file). Skips files that exist.
import sys, os, json, asyncio, subprocess
import numpy as np, soundfile as sf

out = sys.argv[1]; os.makedirs(out, exist_ok=True)
TEXT = open(sys.argv[2], encoding='utf-8').read().strip() if len(sys.argv) > 2 else (
    "You walk into the kitchen for a midnight snack. But your mom is already there, staring at you. "
    "She asks who ate the whole cake. You realize there is chocolate all over your face.")

VOICES = [('edge', v) for v in ['en-US-AndrewNeural', 'en-US-BrianNeural', 'en-US-ChristopherNeural', 'en-US-GuyNeural',
                                'en-US-EricNeural', 'en-US-RogerNeural', 'en-US-SteffanNeural', 'en-GB-RyanNeural',
                                'en-AU-WilliamNeural', 'en-US-AvaNeural', 'en-US-EmmaNeural']]
VOICES += [('kokoro', v) for v in ['am_michael', 'am_adam', 'am_puck', 'am_fenrir', 'am_onyx', 'am_echo', 'bm_george',
                                   'bm_fable', 'af_heart', 'af_bella']]
VOICES += [('pocket', v) for v in ['marius', 'javert', 'jean', 'michael', 'george', 'paul', 'bill_boerst',
                                   'peter_yearsley', 'stuart_bell', 'alba', 'caro_davy']]
VOICES += [('kitten', v) for v in ['Jasper', 'Bruno', 'Hugo', 'Leo', 'Bella', 'Luna']]
VOICES += [('piper', v) for v in ['en_US-ryan-high', 'en_US-joe-medium', 'en_US-hfc_male-medium', 'en_US-john-medium',
                                  'en_GB-alan-medium', 'en_GB-northern_english_male-medium', 'en_US-lessac-high']]

# more female voices (owner needs narrator + male1/female1/male2/female2): numbers 46+
VOICES += [('edge', v) for v in ['en-US-JennyNeural', 'en-US-AriaNeural', 'en-US-MichelleNeural', 'en-GB-SoniaNeural',
                                'en-GB-LibbyNeural', 'en-AU-NatashaNeural', 'en-US-AnaNeural']]
VOICES += [('kokoro', v) for v in ['af_nicole', 'af_sarah', 'af_sky', 'af_nova', 'bf_emma', 'bf_isabella']]
reg = []
def path(i, eng, v): return os.path.join(out, f'{i:02d}_{eng}_{v}.wav')

def run_kokoro(v, f):
    from kokoro import KPipeline
    p = run_kokoro.pipes.setdefault(v[0], KPipeline(lang_code=v[0], repo_id='hexgrad/Kokoro-82M'))
    sf.write(f, np.concatenate([r.audio.numpy() for r in p(TEXT, voice=v, speed=1.0)]), 24000)
run_kokoro.pipes = {}

def run_pocket(v, f):
    from pocket_tts import TTSModel
    if not hasattr(run_pocket, 'm'): run_pocket.m = TTSModel.load_model()
    m = run_pocket.m
    st = m.get_state_for_audio_prompt(v)
    a = m.generate_audio(st, TEXT)
    sf.write(f, a.numpy().reshape(-1), m.sample_rate)

def run_kitten(v, f):
    from kittentts import KittenTTS
    if not hasattr(run_kitten, 'm'): run_kitten.m = KittenTTS('KittenML/kitten-tts-mini-0.8')
    sf.write(f, run_kitten.m.generate(TEXT, voice=v), 24000)

def run_piper(v, f):
    vd = os.path.join(out, '_piper'); os.makedirs(vd, exist_ok=True)
    if not os.path.exists(os.path.join(vd, v + '.onnx')):
        subprocess.run([sys.executable, '-m', 'piper.download_voices', '--download-dir', vd, v], check=True)
    subprocess.run([sys.executable, '-m', 'piper', '-m', os.path.join(vd, v + '.onnx'), '-f', f, '--', TEXT], check=True)

async def run_edge(v, f):
    import edge_tts
    mp3 = f[:-4] + '.mp3'; await edge_tts.Communicate(TEXT, v).save(mp3)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', mp3, f], check=True); os.remove(mp3)

for i, (eng, v) in enumerate(VOICES, 1):
    f = path(i, eng, v)
    if not os.path.exists(f):
        try:
            if eng == 'edge': asyncio.run(run_edge(v, f))
            else: globals()['run_' + eng](v, f)
            print('ok', os.path.basename(f), flush=True)
        except Exception as e:
            print('FAIL', eng, v, repr(e)[:300], flush=True); continue
    reg.append({'n': i, 'engine': eng, 'voice': v, 'file': os.path.basename(f)})
json.dump(reg, open(os.path.join(out, 'voices.json'), 'w'), indent=1)
print('voices', len(reg))
