#!/usr/bin/env python3
"""Synthesise a starter sound-effect pack with FFmpeg (original, copyright-free).
These are serviceable placeholders; better cues can be generated with ElevenLabs
(`unbound.py sfx`) or added by hand to assets/sfx/<name>.mp3 (licensed for commercial use).
"""
import os, subprocess, sys

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets', 'sfx')
os.makedirs(OUT, exist_ok=True)

# name: (lavfi source, filter chain, duration)
CUES = {
    'whoosh':      ('anoisesrc=c=pink:a=0.9', "highpass=f=300,lowpass=f=4000,afade=t=in:d=0.18,afade=t=out:st=0.18:d=0.32,volume=1.4", 0.5),
    'swish':       ('anoisesrc=c=white:a=0.6', "bandpass=f=2500:width_type=h:w=2000,afade=t=in:d=0.05,afade=t=out:st=0.06:d=0.14", 0.2),
    'pop':         ('sine=f=700', "asetrate=44100*1.0,afade=t=out:st=0.02:d=0.08,volume=0.9", 0.1),
    'click':       ('sine=f=2200', "afade=t=out:st=0.0:d=0.03", 0.04),
    'ding':        ('sine=f=1318', "afade=t=out:st=0.05:d=1.1,volume=0.7", 1.2),
    'thud':        ('sine=f=70', "afade=t=out:st=0.02:d=0.35,volume=2.0", 0.4),
    'boom':        ('anoisesrc=c=brown:a=1', "lowpass=f=180,afade=t=out:st=0.05:d=1.4,volume=3", 1.5),
    'riser':       ('anoisesrc=c=pink:a=0.8', "highpass=f=500,afade=t=in:d=1.8,volume=1.2", 2.0),
    'glitch':      ('anoisesrc=c=white:a=0.7', "acrusher=bits=4:mode=log:aa=1,apulsator=hz=18,afade=t=out:st=0.25:d=0.1", 0.35),
    'tick':        ('sine=f=3000', "afade=t=out:st=0.0:d=0.015,apad=pad_dur=0.48", 0.5),
    'heartbeat':   ('sine=f=55', "volume='if(lt(mod(t,0.9),0.08)+between(mod(t,0.9),0.22,0.3),2.5,0)':eval=frame", 1.8),
    'shimmer':     ('sine=f=2637', "vibrato=f=9:d=0.6,afade=t=in:d=0.1,afade=t=out:st=0.5:d=0.9,volume=0.35", 1.4),
    'power_up':    ('sine=f=220', "vibrato=f=12:d=0.4,asetrate=44100*1.0,afade=t=in:d=0.6,afade=t=out:st=1.2:d=0.3,volume=0.6", 1.5),
    'buzz_wrong':  ('sine=f=140', "acrusher=bits=6:mode=lin,afade=t=out:st=0.4:d=0.15,volume=0.6", 0.55),
    'paper':       ('anoisesrc=c=white:a=0.5', "highpass=f=1500,lowpass=f=8000,tremolo=f=23:d=0.9,afade=t=in:d=0.05,afade=t=out:st=0.45:d=0.35,volume=0.9", 0.8),
    'record_scratch': ('aevalsrc=0.6*sin(2*PI*(300+900*sin(2*PI*3*t))*t)', "acrusher=bits=8:mode=lin,highpass=f=200,afade=t=out:st=0.4:d=0.35", 0.75),
    'amb_room':    ('anoisesrc=c=brown:a=0.25', "lowpass=f=300,volume=0.5", 10.0),
    'amb_city':    ('anoisesrc=c=pink:a=0.3', "lowpass=f=900,highpass=f=80,volume=0.5", 10.0),
    'amb_night':   ('anoisesrc=c=pink:a=0.12', "highpass=f=3500,apulsator=hz=7:amount=0.9,volume=0.4", 10.0),
    'amb_rain':    ('anoisesrc=c=white:a=0.4', "highpass=f=800,lowpass=f=7000,volume=0.45", 10.0),
    'amb_wind':    ('anoisesrc=c=pink:a=0.5', "bandpass=f=400:width_type=h:w=300,tremolo=f=0.2:d=0.6,volume=0.6", 10.0),
}

for name, (src, flt, dur) in CUES.items():
    out = os.path.join(OUT, name + '.mp3')
    if os.path.exists(out) and '--force' not in sys.argv:
        continue
    cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'lavfi', '-i', f'{src}:d={dur}' if 'sine' not in src else f'{src}:d={dur}:sample_rate=44100',
           '-af', flt, '-ac', '2', '-ar', '44100', '-t', str(dur), '-b:a', '160k', out]
    r = subprocess.run(cmd)
    print(('ok  ' if r.returncode == 0 else 'FAIL') + ' ' + name)
