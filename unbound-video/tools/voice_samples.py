# python tools/voice_samples.py <outDir>  -> the same lines read by free Kokoro (local) and Edge (online) voices
import sys, os, asyncio, subprocess
import numpy as np, soundfile as sf
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
TEXT = ("What if you could hear everyone's thoughts? "
        "You walk into the kitchen for a midnight snack. But your mom is already there, staring at you. "
        "She asks who ate the whole cake. And then you realize... there's chocolate all over your face.")
KOKORO = ['am_michael', 'am_adam', 'am_puck', 'am_fenrir', 'bm_george', 'af_heart']
EDGE = ['en-US-AndrewNeural', 'en-US-BrianNeural', 'en-US-ChristopherNeural', 'en-US-GuyNeural', 'en-GB-RyanNeural', 'en-US-AvaNeural']
from kokoro import KPipeline
pipes = {}
for v in KOKORO:
    p = pipes.setdefault(v[0], KPipeline(lang_code=v[0]))
    audio = np.concatenate([r.audio.numpy() for r in p(TEXT, voice=v, speed=1.0)])
    f = os.path.join(out, f'kokoro_{v}.wav'); sf.write(f, audio, 24000); print('ok', f)
import edge_tts
async def edge():
    for v in EDGE:
        f = os.path.join(out, f'edge_{v}.mp3'); await edge_tts.Communicate(TEXT, v).save(f); print('ok', f)
asyncio.run(edge())
