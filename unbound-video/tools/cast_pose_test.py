# python tools/cast_pose_test.py <outDir> [episode_dir_or_cast.json ...]
# Cast pose test (staging plan step 1). Renders every cast member in every common pose, facing both ways, plus a
# line-up. Run it whenever a rig, pose or character changes, and look at every sheet: each hand must be readable
# (the shared arm rule in character.js / character_extra.js should guarantee it) and nothing may break.
# Cast = brand.json cast, plus each episode.json cast or cast JSON file given.
import sys, json, pathlib, subprocess
ROOT = pathlib.Path(__file__).resolve().parents[1]
out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
cast = dict(json.load(open(ROOT / 'config/brand.json', encoding='utf-8'))['cast'])
for p in sys.argv[2:]:
    p = pathlib.Path(p); f = p / 'episode.json' if p.is_dir() else p
    d = json.load(open(f, encoding='utf-8')); cast.update(d.get('cast', d))
cast = {k: v for k, v in cast.items() if isinstance(v, dict)}
# 2026-12-08 post-mortem: the back view of a STANDING person had no legs and no sheet ever drew it. Every engine pose,
# in three views (facing right, facing left, seen from behind), 16 poses per sheet. Idea: reference/denerFernandes__animeStudio
# kit/src/cartoon/turnaround.ts and vanshs22 CHARACTER_QA.md (views section).
sys.path.insert(0, str(ROOT / 'scripts')); import unbound as _U
POSES = sorted(_U.engine_vocab()['poses'])
VIEWS = [('right', False), ('left', False), ('right', True)]
PER = 16
bg = {'type': 'custom', 'z': 0.02, 'svg': '<rect x="-3000" y="-3000" width="8000" height="7000" fill="#e9e4d8"/>'}
cam = {'frame': 'ws', 'move': 'static', 'handheld': 0, 'focus': [960, 540]}
t = json.load(open(ROOT / 'tools/lab/n5_tl.json'))
shots, names, pages = [], list(cast), []
for who in names:
    for pg in range(0, len(POSES), PER):
        ps = POSES[pg:pg + PER]; k = len(shots)
        acts = [{'who': who, 'id': f'{who}{j}{r}', 'x': 70 + j * 118, 'y': 330 + r * 330, 'scale': 0.3, 'pose': p, 'face': 'neutral',
                 'facing': fac, **({'look': {'back': True}} if bk else {}), 'act': False, 'still': True} for j, p in enumerate(ps) for r, (fac, bk) in enumerate(VIEWS)]
        shots.append({'set': {'time': 'day', 'items': [bg]}, 'start': k, 'end': k + 1, 'camera': cam, 'actors': acts})
        pages.append(f'{who}_{pg // PER + 1}')
n = len(names); step = min(300, 1700 // max(1, n)); S = len(shots)
shots.append({'set': {'time': 'day', 'items': [bg]}, 'start': S, 'end': S + 1, 'camera': cam,
              'actors': [{'who': w, 'id': 'L' + w, 'x': 960 - step * (n - 1) / 2 + i * step, 'y': 900, 'scale': 0.9, 'pose': 'idle',
                          'face': 'happy', 'facing': 'right', 'act': False, 'still': True} for i, w in enumerate(names)]})
t.update({'cast': cast, 'shots': shots, 'duration': S + 1, 'words': []})
t.setdefault('style', {}).update({'handheld': 0, 'autoForeground': False, 'vignette': 0, 'grain': 0})
tl = out / '_cast_pose_test.json'; json.dump(t, open(tl, 'w'), indent=1)
subprocess.run(['node', str(ROOT / 'tools/tlframes.mjs'), str(ROOT / 'engine'), str(tl), str(out), ','.join(f'{k + 0.5}' for k in range(S + 1))], check=True)
for k, who in enumerate(pages + ['_lineup']):
    src = out / f'{k:03d}.jpg'
    if src.exists():
        src.replace(out / f'pose_{who}.jpg')
tl.unlink(); print('sheets:', ', '.join(f'pose_{w}.jpg' for w in pages + ['_lineup']), '(rows: facing right / facing left / from behind; poses in name order)')
