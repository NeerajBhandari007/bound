# python mix2d.py <scriptsDir> <brand.json> <options.json> <plate.png> <out_timeline.json>
import json, sys, pathlib
sys.path.insert(0, sys.argv[1]); import autodirect
brand = json.load(open(sys.argv[2], encoding='utf-8'))
opts = json.load(open(sys.argv[3], encoding='utf-8'))
plate = pathlib.Path(sys.argv[4]).resolve()
text = ("You walk into the kitchen for a midnight snack. But your mom is already there, staring at you. "
        "She asks who ate the whole cake. You realize there is chocolate all over your face.")
words, t = [], 0.4
for w in text.split():
    d = 0.17 + 0.045 * len(w); words.append({'w': w, 's': round(t, 3), 'e': round(t + d, 3)}); t += d + (0.4 if w[-1] in '.,' else 0.05)
dur = round(t + 0.6, 2)
def at(word):
    return next(x['s'] for x in words if x['w'].lower().startswith(word))
cast = dict(brand['cast'])
cast['you'] = dict(opts['heroes']['A']['cast'])
cast['mom'] = dict(opts['heroes']['C']['cast'])
talk_you = [[x['s'], x['e']] for x in words if x['s'] < at('but')]
talk_mom = [[x['s'], x['e']] for x in words if at('she') <= x['s'] < at('you', ) and False]
shot = {
    'set': {'items': [{'type': 'image', 'src': 'kitchenA', 'fit': 'cover', 'z': 0.92, 'overscan': 1.12},
                      {'type': 'light', 'x': 620, 'y': 230, 'r': 520, 'z': 0.92}], 'veil': 0.22, 'dust': False, 'rim': '#ffc98a'},
    'start': 0, 'end': dur, 'camera': {'frame': 'ws'},
    'actors': [
        {'who': 'you', 'id': 'you', 'x': 220, 'y': 980, 'pose': 'walk', 'facing': 'right',
         'path': [{'t': 0, 'x': 220}, {'t': 2.4, 'x': 860, 'ease': 'out'}],
         'poses': [{'t': 0, 'pose': 'walk'}, {'t': 2.4, 'pose': 'idle'}, {'t': at('realize') - 0.1, 'pose': 'shock'}],
         'faces': [{'t': 0, 'face': 'happy'}, {'t': at('staring'), 'face': 'scared'}, {'t': at('realize'), 'face': 'shock'}]},
        {'who': 'mom', 'id': 'mom', 'x': 1380, 'y': 980, 'pose': 'arms_crossed', 'facing': 'left',
         'poses': [{'t': 0, 'pose': 'arms_crossed'}, {'t': at('asks'), 'pose': 'point'}],
         'faces': [{'t': 0, 'face': 'angry'}],
         'talk': [[x['s'], x['e']] for x in words if at('she') <= x['s'] < at('realize') - 0.3]},
    ]}
autodirect.plan([shot], words, brand['style'])
for c in shot['camera'].get('cuts', []): print(c)
style = dict(brand['style'])
tl = {'fps': 30, 'width': 1920, 'height': 1080, 'duration': dur, 't0': 0, 'cast': cast, 'style': style, 'words': words,
      'images': {'kitchenA': {'url': plate.as_uri(), 'w': 2560, 'h': 1440}}, 'captions': 'off', 'chapter': 'c01', 'shots': [shot]}
json.dump(tl, open(sys.argv[5], 'w'), indent=1)
print('dur', dur)
