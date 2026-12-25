"""VIEWER PASS (owner 2026-12-13, weakest draft 2): before the board, for each chapter, read every shot as the viewer
gets it: what is said, what moves, and every sound that plays. Checks passing is not done.

    python -I tools/viewerpass.py <episode> --chapter cXX

Prints per shot: time, bed, the words, the moving pieces (people walking, poses, sprites animating) and the sounds.
Go down the list and ask for each shot: does every action finish on screen (a crawl that leaves, a lorry that comes
back down, hands that touch what they lift), and is every action and place heard? A silent action or a wrong sound
(paper on a roof crash) is fixed in the builder (scripts/soundplan.py) or the stage file BEFORE the board and render.
"""
import argparse, json, pathlib
ap = argparse.ArgumentParser(); ap.add_argument('ep'); ap.add_argument('--chapter', required=True); a = ap.parse_args()
tl = json.load(open(pathlib.Path(a.ep) / 'build' / f'{a.chapter}.timeline.json', encoding='utf-8'))
W = tl['words']
for i, s in enumerate(tl['shots'], 1):
    txt = ' '.join(w['w'] for w in W if s['start'] <= w['s'] < s['end'])
    moves = []
    for ac in s.get('actors') or []:
        if ac.get('extra'):
            continue
        ps = [k.get('pose') for k in ac.get('poses') or [] if k.get('pose') not in ('idle', 'stand', 'talk')]
        if len(ac.get('path') or []) > 1 or ps:
            moves.append(f"{ac.get('id')}{':' + '/'.join(dict.fromkeys(ps)) if ps else ''}{' walks' if len(ac.get('path') or []) > 1 else ''}")
    moves += [f"{p.get('of')}.{p.get('anim')}" for p in s.get('props') or [] if p.get('type') == 'sprite' and p.get('anim')]
    sf = [x['name'].replace('owlish_home_202_', '') for x in s.get('sfx') or [] if 'footstep' not in x['name']]
    print(f"{i:2d} {s['start']:6.1f} [{s.get('ambience') or '-'}] {txt}")
    print(f"       moves: {', '.join(moves) or '-'}\n       sound: {', '.join(sf) or '-'}")
