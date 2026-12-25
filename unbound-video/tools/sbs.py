"""Side-by-side compare sheet: our frames next to reference frames, all at one height, each labelled OURS or REF.
(after reference/animated-shorts-kit code/src/engine/tools/sbs.py)

  python tools/sbs.py out.jpg --ours a.jpg b.jpg --ref r1.jpg r2.jpg [--crop x,y,w,h] [--height 480]

--crop cuts the same box (pixels of each source image) out of every image before scaling, e.g. one seated student
against a Miko seated frame. Miko reference frames: references/look/miko*/ (and references/look/contact_miko.jpg).
This is the step behind the rule "crop-compare with Miko before showing any new look".
"""
import argparse
from PIL import Image, ImageDraw, ImageFont


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('out')
    ap.add_argument('--ours', nargs='+', default=[])
    ap.add_argument('--ref', nargs='+', default=[])
    ap.add_argument('--crop', help='x,y,w,h applied to every image')
    ap.add_argument('--height', type=int, default=480)
    a = ap.parse_args()
    if not a.ours and not a.ref:
        ap.error('give images with --ours and/or --ref')
    crop = [int(float(v)) for v in a.crop.split(',')] if a.crop else None
    if crop and len(crop) != 4:
        ap.error('--crop takes x,y,w,h')
    H, bar = a.height, 28
    try:
        font = ImageFont.load_default(size=20)
    except TypeError:
        font = ImageFont.load_default()
    tiles = []
    for paths, tag in ((a.ours, 'OURS'), (a.ref, 'REF')):
        for p in paths:
            im = Image.open(p).convert('RGB')
            if crop:
                x, y, w, h = crop
                im = im.crop((x, y, min(im.width, x + w), min(im.height, y + h)))
            im = im.resize((max(1, round(im.width * H / im.height)), H), Image.LANCZOS)
            tiles.append((im, tag))
    gap = 6
    sheet = Image.new('RGB', (sum(im.width for im, _ in tiles) + gap * (len(tiles) - 1), H + bar), (16, 16, 16))
    d = ImageDraw.Draw(sheet)
    x = 0
    for im, tag in tiles:
        sheet.paste(im, (x, bar))
        d.rectangle([x, 0, x + im.width - 1, bar - 1], fill=(40, 110, 60) if tag == 'OURS' else (120, 60, 40))
        d.text((x + 8, 3), tag, fill='white', font=font)
        x += im.width + gap
    sheet.save(a.out, quality=92)
    print('  sheet', a.out, f'({len(tiles)} images, {sheet.width}x{sheet.height})')


if __name__ == '__main__':
    main()
