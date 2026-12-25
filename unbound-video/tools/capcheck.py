# python tools/capcheck.py <episodeDir> [out.mp4]
# CHECK COPY ONLY (owner 2026-12-07: "add captions, I want to check something"). The channel ships with NO captions
# (locked); this burns the spoken words (narration + dialogue, from build/<chapter>.timeline.json word timings) into a
# separate file final/<slug>.captions.mp4 so the owner can check what is said when. Never upload this file.
import json, os, re, subprocess, sys, glob

ep = sys.argv[1]
slug = os.path.basename(os.path.normpath(ep))
final = os.path.join(ep, 'final', slug + '.mp4')
words, t0 = [], 0.0
for tlp in sorted(glob.glob(os.path.join(ep, 'build', '*.timeline.json'))):
    tl = json.load(open(tlp, encoding='utf8'))
    speaker = {}
    for ln in tl.get('lines', []):
        speaker[(round(ln[1], 2), round(ln[2], 2))] = ln[0]
    for w in tl.get('words', []):
        who = next((sp for (a, b), sp in speaker.items() if a - 0.05 <= w['s'] <= b + 0.05), None)
        words.append((w['w'], w['s'] + t0, w['e'] + t0, who))
    t0 += tl.get('duration', 0)

# group: 2-6 words, break after punctuation, a pause > 0.35 s or a change of speaker
caps, cur = [], []
for i, w in enumerate(words):
    if cur and (w[3] != cur[-1][3] or w[1] - cur[-1][2] > 0.35):
        caps.append(cur); cur = []
    cur.append(w)
    if len(cur) >= 6 or (re.search(r'[.,!?;:]$', w[0]) and len(cur) >= 2):
        caps.append(cur); cur = []
if cur: caps.append(cur)

ts = lambda t: '%d:%02d:%05.2f' % (t // 3600, t % 3600 // 60, t % 60)
ass = ['[Script Info]', 'PlayResX: 1920', 'PlayResY: 1080', '', '[V4+ Styles]',
       'Format: Name, Fontname, Fontsize, PrimaryColour, OutlineColour, BackColour, Bold, BorderStyle, Outline, Shadow, Alignment, MarginV',
       'Style: N,Arial,54,&H00FFFFFF,&H00000000,&H80000000,1,1,4,1,2,70',
       'Style: D,Arial,54,&H0066E0FF,&H00000000,&H80000000,1,1,4,1,2,70',
       'Style: T,Arial,30,&H00FFFFFF,&H00000000,&H80000000,1,1,3,0,7,20', '', '[Events]',
       'Format: Layer, Start, End, Style, Text']
for c in caps:
    who = c[0][3]
    txt = ' '.join(x[0] for x in c)
    if who: txt = '[' + who + '] ' + txt
    end = max(c[-1][2], c[0][1] + 0.6)
    ass.append('Dialogue: 0,%s,%s,%s,%s' % (ts(c[0][1]), ts(end), 'D' if who else 'N', txt))
dur = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', final]).decode())
ass.append('Dialogue: 0,%s,%s,T,CHECK COPY - captions not for upload  (white = narrator, yellow = dialogue)' % (ts(0), ts(dur)))
sub = os.path.join(ep, 'build', 'capcheck.ass')
open(sub, 'w', encoding='utf8').write('\n'.join(ass) + '\n')
out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(ep, 'final', slug + '.captions.mp4')
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', final, '-vf', 'ass=' + sub.replace('\\', '/').replace(':', '\\:'),
                '-c:v', 'libx264', '-crf', '20', '-preset', 'veryfast', '-c:a', 'copy', out], check=True)
print(out, len(caps), 'captions')
