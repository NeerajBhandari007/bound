"""Import a sourced sound library into assets/sfx (owner 2026-12-07: "all types of action voice in the skill").

    python -I scripts/import_sfxlib.py <dir with manifest.json> [--dry]

manifest.json: [{file, slot, group, source_url, title, author, ...}] (slot = voc_oof, crowd_laugh_group, bed_auditorium...)
Names in assets/sfx:  voc_<kind>_<group>_<n>.mp3   crowd_<kind>_<n>.mp3   bed_<place>.mp3 (one bed per place; extra
takes bed_<place>_2...). Vocals and crowd reactions are levelled to -20 LUFS so soundplan's fixed volumes fit; beds keep
their level (the mixer measures each bed). Missing age groups are derived by a resample pitch-up (DERIVE; never rubberband, it warbles). Credits are appended
to assets/sfx/SOURCES.txt.
"""
import json, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SFX = os.path.join(ROOT, 'assets', 'sfx')
# group -> (from group, semitones): a teen voice is an adult take shifted up, a kid's further up
DERIVE = {'boy': [('man', 3)], 'girl': [('woman', 2)], 'kid': [('woman', 4), ('man', 6)]}


def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        raise SystemExit(r.stderr[-800:])


def level(src, dst, lufs=-20.0, semis=0, cap=0):
    af = [f'atrim=0:{cap},afade=t=out:st={cap - 0.35}:d=0.35'] if cap else []
    if semis:   # resample, NOT rubberband: rubberband warbles voices (owner 2026-12-07 "vibration"); a resample is clean
        af.append(f'asetrate={44100 * 2 ** (semis / 12):.0f},aresample=44100')
    af.append(f'loudnorm=I={lufs}:TP=-2:LRA=11')
    run(['ffmpeg', '-y', '-loglevel', 'error', '-i', src, '-af', ','.join(af), '-ar', '44100', '-ac', '2', '-b:a', '160k', dst])


def main():
    d = sys.argv[1]; dry = '--dry' in sys.argv
    man = json.load(open(os.path.join(d, 'manifest.json'), encoding='utf-8'))
    if isinstance(man, dict):
        man = man.get('files') or []
    have = set(os.path.splitext(f)[0] for f in os.listdir(SFX))
    credits, made = [], {}

    def nxt(base):
        n = 1
        while f'{base}_{n}' in have:
            n += 1
        have.add(f'{base}_{n}'); return f'{base}_{n}'

    for e in man:
        slot, grp = e['slot'], (e.get('group') or 'any').lower()
        src = e['file'] if os.path.isabs(e['file']) else os.path.join(d, e['file'])
        if not os.path.exists(src):
            src = os.path.join(d, slot, os.path.basename(e['file']))
        if not os.path.exists(src):
            print('missing', e['file']); continue
        lu = e.get('lufs')
        # too quiet to level without hiss (a vocal under -40 LUFS needs +20 dB; a bed under -45 is past the mixer's gain cap)
        if lu is not None and lu < (-45 if slot.startswith('bed_') else -40):
            print(f'skip (too quiet {lu} LUFS)', e['file']); continue
        if slot.startswith('voc_'):
            name = nxt(f'{slot}_{grp}')
        elif slot.startswith('crowd_'):
            name = nxt(slot)
        elif slot.startswith('bed_'):
            name = slot if slot not in have else nxt(slot)
            have.add(name)
        else:
            continue
        made.setdefault((slot, grp), []).append(name)
        credits.append(f"{name}\t{e.get('title', '')} by {e.get('author', '?')} {e.get('source_url', '')} (imported 2026-12-07)")
        if not dry:
            dst = os.path.join(SFX, name + '.mp3')
            if slot.startswith('bed_'):
                run(['ffmpeg', '-y', '-loglevel', 'error', '-i', src, '-ar', '44100', '-ac', '2', '-b:a', '160k', dst])
            else:
                level(src, dst, cap=6.0 if slot.startswith('voc_') else 0)   # a vocal take is a reaction, not a recording
        print(f'{slot:28s} {grp:6s} -> {name}')
    # derived groups: a vocal kind with no take for a group gets one from the nearest adult take
    kinds = sorted({s for s, _ in made if s.startswith('voc_')})
    for k in kinds:
        groups = {g for s, g in made if s == k}
        for g, recipes in DERIVE.items():
            if g in groups:
                continue
            for frm, semis in recipes:
                takes = made.get((k, frm))
                if takes:
                    name = nxt(f'{k}_{g}')
                    if not dry:
                        level(os.path.join(SFX, takes[0] + '.mp3'), os.path.join(SFX, name + '.mp3'), semis=semis)
                    credits.append(f'{name}\tpitch-derived (+{semis} st) from {takes[0]} (2026-12-07)')
                    print(f'{k:28s} {g:6s} -> {name} (derived from {takes[0]} +{semis} st)')
                    break
    if not dry:
        with open(os.path.join(SFX, 'SOURCES.txt'), 'a', encoding='utf-8') as f:
            f.write('\n'.join(credits) + '\n')


if __name__ == '__main__':
    main()
