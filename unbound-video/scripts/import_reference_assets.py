#!/usr/bin/env python3
"""One-time import of sound effects and art packs from the studied reference repos (../reference/).
Safe to re-run: existing files are kept. Writes assets/sfx/INDEX.txt (every sound name by category)
and assets/sfx/SOURCES.txt (where each came from).
"""
import os, re, shutil, subprocess, sys, zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(os.path.dirname(ROOT), 'reference')
SFX = os.path.join(ROOT, 'assets', 'sfx')
LIB = os.path.join(ROOT, 'assets', 'library')
SYNTH = os.path.join(SFX, '_synth')

def clean(name):
    n = os.path.splitext(name)[0]
    n = re.sub(r'-[0-9a-f]{8}$', '', n)                 # what-if hash suffix
    n = re.sub(r'([a-z])([A-Z])', r'\1_\2', n)          # camelCase -> snake
    n = re.sub(r'[^A-Za-z0-9]+', '_', n).strip('_').lower()
    return n

sources = []
def add(src, name, origin):
    dst = os.path.join(SFX, name + '.mp3')
    if os.path.exists(dst):
        # a real recording replaces our placeholder synth tone of the same name (once); otherwise first one wins
        if name in SYNTH_NAMES and not os.path.exists(os.path.join(SYNTH, name + '.mp3')):
            os.makedirs(SYNTH, exist_ok=True); shutil.move(dst, os.path.join(SYNTH, name + '.mp3'))
        else:
            return False
    if src.lower().endswith('.mp3'):
        shutil.copyfile(src, dst)
    else:
        r = subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', src, '-ac', '2', '-ar', '44100', '-b:a', '160k', dst])
        if r.returncode:
            return False
    sources.append(f'{name}\t{origin}')
    return True

# our own placeholder tones (from make_starter_sfx.py); only these may be replaced by real recordings
SYNTH_NAMES = set(re.findall(r"^\s{4}'([a-z_]+)':", open(os.path.join(ROOT, 'scripts', 'make_starter_sfx.py'), encoding='utf-8').read(), re.M))

n = 0
# 1. what-if-animation (40 cartoon foley + room tones)
d = os.path.join(REF, 'kelano86__what-if-animation', 'studio', 'library', 'sfx')
for f in sorted(os.listdir(d)) if os.path.isdir(d) else []:
    if f.endswith('.mp3') and not f.startswith('music'):
        n += add(os.path.join(d, f), clean(f), 'what-if-animation')
# 2. video-studio-kit motion + media packs
for sub in (('demos', 'motion-studio', 'public', 'sfx'), ('.claude', 'skills', 'media-use', 'audio', 'assets', 'sfx')):
    d = os.path.join(REF, 'owlinthebarnai__video-studio-kit', *sub)
    for f in sorted(os.listdir(d)) if os.path.isdir(d) else []:
        if f.endswith('.mp3'):
            n += add(os.path.join(d, f), clean(f), 'video-studio-kit')
# 3. Kenney audio packs (ogg -> mp3), prefixed by pack so names stay readable
K = os.path.join(REF, 'MightyBubble__Ludots-Assets', 'kenney')
tmp = os.path.join(ROOT, 'assets', '.cache', 'kenney_audio')
for pack, prefix in (('impact-sounds', ''), ('rpg-audio', ''), ('casino-audio', 'casino_'), ('sci-fi-sounds', 'scifi_')):
    z = os.path.join(K, pack + '.zip')
    if not os.path.exists(z):
        continue
    with zipfile.ZipFile(z) as zf:
        for m in zf.namelist():
            if m.lower().endswith('.ogg') and '__MACOSX' not in m:
                out = os.path.join(tmp, pack, os.path.basename(m))
                if not os.path.exists(out):
                    os.makedirs(os.path.dirname(out), exist_ok=True)
                    with zf.open(m) as s, open(out, 'wb') as t:
                        shutil.copyfileobj(s, t)
                n += add(out, prefix + clean(os.path.basename(m)), 'kenney ' + pack)
import json
def add_alt(src, name, origin):
    """like add(), but a clash with an existing different sound keeps both (name_alt, name_alt2...)"""
    data = open(src, 'rb').read()
    for k in ('', '_alt', '_alt2', '_alt3'):
        p = os.path.join(SFX, name + k + '.mp3')
        if not os.path.exists(p):
            return add(src, name + k, origin)
        if open(p, 'rb').read() == data:       # already imported (re-run)
            return False
    return False

# 3b. stickman-video-director audio library: 730 sfx + 44 transitions + 85 musical stingers + 31 music tracks,
#     each tagged with category/roles in its catalog.json -> assets/sfx/TAGS.tsv, music sorted into mood folders
B = os.path.join(REF, 'kaomei__stickman-video-director', 'skills', 'directing-stickman-videos', 'assets', 'b-audio-library')
MUSIC = os.path.join(ROOT, 'assets', 'music')
MOOD = {'comedy': 'comedy', 'cartoon': 'comedy', 'meme': 'comedy', 'caper': 'comedy', 'ragtime': 'comedy', 'awkward': 'comedy',
        'suspense': 'tense', 'eerie': 'mystery', 'sad': 'sad', 'warm': 'warm', 'laid-back': 'warm', 'jazz': 'warm',
        'upbeat': 'upbeat', 'epic': 'epic', '8bit': 'retro', 'retro-game': 'retro', 'electronic': 'curious',
        'ancient-inspired': 'ancient'}
tags = []
credits = {}
cj = os.path.join(MUSIC, 'CREDITS.json')
if os.path.exists(cj):
    credits = json.load(open(cj, encoding='utf-8'))
if os.path.exists(os.path.join(B, 'catalog.json')):
    cat = json.load(open(os.path.join(B, 'catalog.json'), encoding='utf-8'))['assets']
    nm_ = 0
    for a in cat:
        src = os.path.join(B, a['path'])
        if not os.path.exists(src):
            continue
        en = [t for t in a.get('tags', []) if t.isascii()]
        if a['kind'] == 'music':
            mood = MOOD.get(a['category'], 'misc'); d = os.path.join(MUSIC, mood); os.makedirs(d, exist_ok=True)
            dst = os.path.join(d, os.path.basename(src))
            if not os.path.exists(dst):
                shutil.copyfile(src, dst); nm_ += 1
            att = (a.get('license') or {}).get('attribution', '')
            credits[os.path.basename(src)] = ' / '.join(att.split('\n')[:3]) if att else a['title']
            continue
        sid = a['source_id']
        if sid in ('kenney-impact', 'kenney-rpg'):          # same files as the Kenney packs imported above: only tag them
            name = clean(a['original_filename'])
        else:
            base = a['id'][len(sid) + 1:] if sid.startswith('kenney-') and a['id'].startswith(sid + '-') else a['id']
            name = ('sting_' if a['kind'] == 'stinger' else '') + clean(base)
            n += add(src, name, 'stickman-video-director ' + sid)
        if os.path.exists(os.path.join(SFX, name + '.mp3')):
            tags.append('\t'.join([name, a['kind'], a.get('category', ''), ','.join(a.get('roles', [])), ','.join(en), f"{a.get('duration', 0):.2f}"]))
    print(f'music: {nm_} new tracks into assets/music/<mood>/')
    json.dump(credits, open(cj, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    with open(os.path.join(SFX, 'TAGS.tsv'), 'w', encoding='utf-8') as f:
        f.write('name\tkind\tcategory\troles\ttags\tseconds\n' + '\n'.join(sorted(tags)) + '\n')

# 3c. animeStudio's ElevenLabs foley (cleaner takes of common sounds, kept as name_alt when the name exists)
d = os.path.join(REF, 'denerFernandes__animeStudio', 'examples', 'story-0.5', 'audio', 'eleven', 'sfx')
for f in sorted(os.listdir(d)) if os.path.isdir(d) else []:
    if f.endswith('.mp3'):
        n += add_alt(os.path.join(d, f), clean(f), 'animeStudio eleven')
# 3d. OpenMontage / HyperFrames media pack (riser, cinematic whoosh, bass impacts, typing)
d = os.path.join(REF, 'OpenMontageInc__OpenMontage', '.agents', 'skills', 'hyperframes-media', 'assets', 'sfx')
for f in sorted(os.listdir(d)) if os.path.isdir(d) else []:
    if f.endswith('.mp3'):
        n += add_alt(os.path.join(d, f), clean(f), 'OpenMontage')
# 3e. Kenney UI audio (soft clicks/switches for on-screen text and graphics)
z = os.path.join(K, 'ui-audio.zip')
if os.path.exists(z):
    with zipfile.ZipFile(z) as zf:
        for m in zf.namelist():
            if m.lower().endswith('.ogg'):
                out = os.path.join(tmp, 'ui-audio', os.path.basename(m))
                if not os.path.exists(out):
                    os.makedirs(os.path.dirname(out), exist_ok=True)
                    with zf.open(m) as s, open(out, 'wb') as t:
                        shutil.copyfileobj(s, t)
                n += add(out, 'ui_' + clean(os.path.basename(m)), 'kenney ui-audio')
# 3f. video-shotcraft's sfx (camera, counter, paper, text, transition, ui, impact...; its 5 dance/hip-hop tracks skipped)
d = os.path.join(REF, 'JohnChow90__video-shotcraft', 'assets', 'audio', 'sfx')
for root, _, fs in os.walk(d) if os.path.isdir(d) else []:
    for f in sorted(fs):
        if f.endswith('.mp3'):
            n += add_alt(os.path.join(root, f), clean(f), 'video-shotcraft ' + os.path.basename(root))
# 3g. vox-editorial's alpha-cut paper sprites (hands, phone, crowd, calendar, CRT, frames)
d = os.path.join(REF, 'jaredcassoutt__vox-editorial', 'skills', 'vox-editorial', 'library', 'sprites')
dst = os.path.join(LIB, 'vox-paper-sprites')
if os.path.isdir(d) and not os.path.exists(dst):
    shutil.copytree(d, dst); print('copied vox-editorial paper sprites')
print(f'imported {n} sound effects')

# 4. art packs for lighting / particles / character parts (unpacked as-is)
for pack in ('light-masks', 'smoke-particles', 'particle-pack', 'modular-characters',
             'emotes-pack', 'splat-pack', 'generic-items', 'animal-pack-remastered', 'foliage-sprites', 'planets',
             'playing-cards-pack', 'board-game-icons', 'pattern-pack', 'googly-eyes', 'holiday-extras'):
    z = os.path.join(K, pack + '.zip'); dst = os.path.join(LIB, 'kenney-' + pack)
    if os.path.exists(z) and not os.path.exists(dst):
        with zipfile.ZipFile(z) as zf:
            zf.extractall(dst)
        print('unpacked', pack)

# 5. index for writing episodes: every name, grouped by its first word
names = sorted(os.path.splitext(f)[0] for f in os.listdir(SFX) if f.endswith('.mp3'))
groups = {}
for nm in names:
    key = re.sub(r'_?\d+$', '', nm).split('_')[0]
    groups.setdefault(key, []).append(nm)
with open(os.path.join(SFX, 'INDEX.txt'), 'w', encoding='utf-8') as f:
    f.write(f'{len(names)} sound effects. Use the name (no .mp3) in a shot\'s "sfx" or "ambience".\n\n')
    for k in sorted(groups):
        f.write(f'{k}: {", ".join(groups[k])}\n')
with open(os.path.join(SFX, 'SOURCES.txt'), 'a', encoding='utf-8') as f:
    f.write('\n'.join(sources) + ('\n' if sources else ''))
print(f'{len(names)} sound effects in assets/sfx (index: assets/sfx/INDEX.txt)')
