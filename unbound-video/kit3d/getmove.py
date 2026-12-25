"""A movement nobody has built yet: look for it by words, take it, see it on our own body.
   python kit3d/getmove.py "climb rope"                              what there is: our own names, the clips of every library, 2,500 recorded moves (Carnegie Mellon)
   python kit3d/getmove.py --take 85_02 --as flareKick               fetches one recorded move and gives it a name in actions.json (then draws its sheet)
   python kit3d/getmove.py --take kaykit/Throw --as tossBall         gives a library clip a name
   more for --take: --cut 1.2 3.4 (seconds)  --loop  --stay (holds its last moment)  --look (face stays up: crawling)  --strike hand|foot (something is hit)  --words kick,kicks  --speed 1.3
Then LOOK at the sheet it names before using it. Only the movement is taken; the body is always ours."""
import sys, os, json, re, subprocess, urllib.request
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, os.path.join(ROOT, 'scripts')); import unbound as U
MV = os.path.join(ROOT, 'assets', 'library', 'moves3d'); AJ = os.path.join(MV, 'actions.json'); A = sys.argv[1:]
opt = lambda k, n=1: None if k not in A else A[A.index(k) + 1] if n == 1 else A[A.index(k) + 1:A.index(k) + 1 + n]
SAME = [{'climb', 'climbing'}, {'flip', 'cartwheel', 'acrobatics', 'handspring', 'somersault', 'back flip'}, {'fight', 'boxing', 'punch', 'kick', 'martial', 'karate'}, {'crawl', 'crawling', 'creep'}, {'dance', 'dancing', 'salsa', 'breakdance'},
        {'sneak', 'tiptoe', 'stealth', 'creep'}, {'limp', 'hurt', 'injured', 'hobble'}, {'drunk', 'stagger', 'stumble'}, {'ball', 'basketball', 'soccer', 'dribble'}, {'pushup', 'push up', 'push-up', 'exercise', 'jumping jacks'}, {'ladder', 'climb'}, {'sweep', 'mop', 'vacuum', 'wash'}, {'swim', 'swimming'}]
def index():
    sub = ''
    for l in open(os.path.join(MV, 'cmu', 'index.txt'), encoding='utf8', errors='replace'):
        m = re.match(r'Subject #\d+ \((.*)\)', l); sub = m.group(1) if m else sub
        m = re.match(r'(\d+_\d+)\s+(.*\S)', l)
        if m: yield m.group(1), m.group(2), sub
if '--take' in A:
    src, name = opt('--take'), opt('--as'); d = json.load(open(AJ))
    if not name or not re.match(r'^[a-z][A-Za-z0-9]+$', name): sys.exit('give it a name: --as climbRope')
    if name in U.engine_vocab()['poses']: sys.exit(f'"{name}" exists already: choose another name')
    if '/' not in src:
        if not re.match(r'^\d+_\d+$', src): sys.exit('a recorded move is a number like 85_02')
        f = os.path.join(MV, 'cmu', src + '.bvh')
        if not os.path.exists(f):
            r = urllib.request.Request(f'https://raw.githubusercontent.com/una-dinosauria/cmu-mocap/master/data/{int(src.split("_")[0]):03d}/{src}.bvh', headers={'User-Agent': 'generic-client'})
            b = urllib.request.urlopen(r, timeout=90).read()
            if not b.startswith(b'HIERARCHY'): sys.exit('that is not a motion file')
            open(f, 'wb').write(b)
        src = 'cmu/' + src
    e = U.bad_pose(src, U.engine_vocab(), True)
    if e: sys.exit(e)
    v = {'clip': src}; c = opt('--cut', 2)
    if c: v['cut'] = [float(x) for x in c]
    if '--loop' in A: v['loop'] = True
    if '--look' in A: v['look'] = True
    if '--stay' in A: v['end'] = 'stay'
    if opt('--strike'): v.update(strike=opt('--strike'), fx={'trail': True}, gap=0.8)
    if opt('--speed'): v['speed'] = float(opt('--speed'))
    if opt('--words'): v['words'] = opt('--words').split(',')
    s = open(AJ).read().rstrip(); i = s.rindex('\n }'); s = s[:i] + f',\n  "{name}": {json.dumps(v)}' + s[i:] + '\n'; json.loads(s); open(AJ, 'w').write(s)
    dur = c and v['cut'][1] - v['cut'][0]
    if not dur and src.startswith('cmu/'):
        t = open(os.path.join(MV, src + '.bvh')).read(); dur = int(re.search(r'Frames:\s*(\d+)', t).group(1)) * float(re.search(r'Frame Time:\s*([\d.]+)', t).group(1))
    out = os.path.join(ROOT, 'build', 'moves', name); print(f'{name} = {json.dumps(v)}' + (f'   ({dur:.1f} s)' if dur else ''))
    r = subprocess.run([sys.executable, os.path.join(ROOT, 'kit3d', 'posesheet.py'), out, '--actions', '--only', name, '--span', str(round(min(dur or 2.4, 12), 1))]); sys.exit(r.returncode or print('LOOK: ' + os.path.join(out, 'actions00.png')))
q = [w.lower() for w in re.findall(r'[A-Za-z]+', ' '.join(a for a in A if not a.startswith('--')))]
if not q: sys.exit(__doc__)
alt = {w: {w} | set().union(*[g for g in SAME if w in g]) for w in q}
score = lambda text: sum(2 if re.search(r'\b' + w, text) else 1 if any(x in text for x in alt[w]) else 0 for w in q)
d = json.load(open(AJ)); spaced = lambda n: re.sub(r'([A-Z])', r' \1', n.replace('_', ' ')).lower()
own = [(score(spaced(n) + ' ' + ' '.join(v.get('words') or [])), n) for n, v in d['actions'].items()] + [(score(spaced(n)), n) for n in U.engine_vocab()['poses'] if n not in d['actions']]
print('OURS ALREADY: ' + (', '.join(n for s, n in sorted(own, reverse=True) if s) or 'nothing')); lib = sorted(((score(spaced(n.split('/')[1])), n) for n in U.move_clips() if not n.startswith('cmu/')), reverse=True)
print('LIBRARY CLIPS (use as they are, or --take): ' + (', '.join(n for s, n in lib if s) or 'nothing'))
rec = sorted(((2 * score(t.lower()) + score(sub.lower()), int(n.split('_')[0]), n, t, sub) for n, t, sub in index() if score(t.lower()) or score(sub.lower()) > len(q)), reverse=True); print(f'RECORDED MOVES ({len(rec)} found, best first; --take the number):')
for s, _, n, t, sub in rec[:18]: print(f'  {n:8} {t}   [{sub[:60]}]')
