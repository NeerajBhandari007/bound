"""Full-video contact sheet (owner draft 1, crush 2026-12-14: "check the full video for any frame problem").
Every shot of every chapter, 2 frames each (15% / 85%), from the preview renders, 4 across, 24 tiles a page.
Look at every page before showing a draft.
Run: python -I tools/draftsheet.py episodes/<slug> [--out DIR]   (after render --preview)"""
import argparse, json, os, subprocess
from PIL import Image, ImageDraw


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('ep'); ap.add_argument('--out')
    a = ap.parse_args()
    out = a.out or os.path.join(a.ep, 'build', 'draftsheet'); os.makedirs(out, exist_ok=True)
    chapters = sorted(f[:3] for f in os.listdir(os.path.join(a.ep, 'build')) if f.endswith('.timeline.json') and f[0] == 'c')
    pages = []
    for c in chapters:
        tl = json.load(open(os.path.join(a.ep, 'build', f'{c}.timeline.json'), encoding='utf-8'))
        vid = os.path.join(a.ep, 'build', f'{c}.preview.video.mp4')
        if not os.path.exists(vid):
            print(f'  {c}: no preview render (run render --preview first)'); continue
        tiles = []
        for i, s in enumerate(tl['shots']):
            for frac in (0.15, 0.85):
                t = s['start'] + frac * (s['end'] - s['start']); p = os.path.join(out, f'_{c}_{i}_{frac}.jpg')
                subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{t:.2f}', '-i', vid, '-frames:v', '1', '-vf', 'scale=480:-1', p])
                if os.path.exists(p):
                    im = Image.open(p).convert('RGB'); d = ImageDraw.Draw(im)
                    d.rectangle([0, 0, 170, 22], fill='black'); d.text((4, 4), f'{c} s{i + 1} {t:.1f}s', fill='yellow')
                    tiles.append(im); os.remove(p)
        if not tiles:
            continue
        W, H = tiles[0].size
        for pg in range(0, len(tiles), 24):
            ch = tiles[pg:pg + 24]; rows = (len(ch) + 3) // 4
            sheet = Image.new('RGB', (W * 4, H * rows))
            for k, im in enumerate(ch):
                sheet.paste(im, ((k % 4) * W, (k // 4) * H))
            fp = os.path.join(out, f'{c}_{pg // 24 + 1}.jpg'); sheet.save(fp, quality=80); pages.append(fp)
    print(f'  draftsheet: {len(pages)} page(s) in {out}: look at every one before showing the draft')


if __name__ == '__main__':
    main()
