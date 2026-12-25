"""THE OWNER'S ISSUE LIST (pipeline fix 10, owner 2026-12-09: "every issue which I manually told you, every point").

Every point the owner raises goes into <episode>/issues.json the moment it is said, in their words, and stays open until
a frame from a render made AFTER the fix shows it fixed. Before this, points lived only in the conversation: some were
lost when it was compacted, some were fixed in one shot and not the others, and the Monday-morning fix never reached the
video, yet each was reported as fixed.

  {"issues": [{"id": "I7", "said": "<owner's words>", "at": "2026-12-09 01:10", "where": "c02" | "c02 1:50" | "all",
               "scope": "engine" | "shot",     engine = a fix for the whole cast / every shot (the default to aim for)
               "fix": "what was changed", "status": "open" | "fixed" | "kept",
               "proof": {"frame": "<jpg>", "render": "<video it was taken from>", "t": 110.4},
               "owner": "<their words, for kept>"}]}

Gate rules: delivery (qa, gate 6) fails while an issue is open, a "fixed" one has no proof, or its proof frame is older
than the latest render of its chapter. A "shot" scope needs "whyShot" (why the engine cannot fix it for everyone).
"""
import glob
import json
import os
import time


def path(ep_dir):
    return os.path.join(ep_dir, 'issues.json')


def load(ep_dir):
    p = path(ep_dir)
    return json.load(open(p, encoding='utf-8')) if os.path.exists(p) else {'issues': []}


def save(ep_dir, D):
    json.dump(D, open(path(ep_dir), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)


def add(ep_dir, said, where='all', scope='engine'):
    D = load(ep_dir)
    n = 1 + max([int(i['id'][1:]) for i in D['issues'] if i['id'][1:].isdigit()] + [0])
    D['issues'].append({'id': f'I{n}', 'said': said, 'at': time.strftime('%Y-%m-%d %H:%M'), 'where': where,
                        'scope': scope, 'status': 'open'})
    save(ep_dir, D)
    return f'I{n}'


def close(ep_dir, iid, frame, fix, t=None, render=None, why_shot=None):
    D = load(ep_dir)
    it = next((i for i in D['issues'] if i['id'] == iid), None)
    if not it:
        raise SystemExit(f'no issue {iid}')
    if not frame or not os.path.exists(frame):
        raise SystemExit('closing needs --proof <frame.jpg> taken from the render made after the fix (look at it first)')
    it.update(status='fixed', fix=fix, proof={'frame': os.path.abspath(frame), 'render': render, 't': t},
              closed=time.strftime('%Y-%m-%d %H:%M'))
    if why_shot:
        it['whyShot'] = why_shot
    save(ep_dir, D)


def keep(ep_dir, iid, owner):
    D = load(ep_dir)
    it = next((i for i in D['issues'] if i['id'] == iid), None)
    if not it or len((owner or '').strip()) < 4:
        raise SystemExit('keep needs the issue id and the owner\'s own words')
    it.update(status='kept', owner=owner)
    save(ep_dir, D)


def latest_render(ep_dir, where):
    cid = (where or '').split()[0] if where and where != 'all' else None
    pats = [f'{cid}.video.mp4', f'{cid}.preview.video.mp4'] if cid else ['c*.video.mp4', 'c*.preview.video.mp4']
    fs = [f for p in pats for f in glob.glob(os.path.join(ep_dir, 'build', p))]
    return max((os.path.getmtime(f) for f in fs), default=0)


def problems(ep_dir):
    out = []
    for i in load(ep_dir)['issues']:
        tag = f'{i["id"]} [{i.get("where")}] "{i["said"][:60]}"'
        if i['status'] == 'open':
            out.append(f'issue open: {tag}')
        elif i['status'] == 'fixed':
            fr = (i.get('proof') or {}).get('frame')
            if not fr or not os.path.exists(fr):
                out.append(f'issue {tag}: marked fixed with no proof frame')
            elif os.path.getmtime(fr) < latest_render(ep_dir, i.get('where')):
                out.append(f'issue {tag}: its proof frame is older than the latest render: check it again on the new render')
            if i.get('scope') == 'shot' and not i.get('whyShot'):
                out.append(f'issue {tag}: fixed in one shot only; say why the engine cannot fix it for everyone ("whyShot")')
    return out


def table(ep_dir):
    return [f'{i["id"]:<4} {i["status"]:<6} {i.get("scope", ""):<6} {i.get("where", ""):<10} {i["said"][:70]}'
            + (f'  -> {i.get("fix", "")[:50]}' if i.get('fix') else '') for i in load(ep_dir)['issues']]
