# tools

3D tools are in `kit3d/` (`props.py`, `lips.py`, `run.mjs`): see `references/full-3d.md`.

- `tlframes.mjs`: renders single frames from a timeline, for quick checks.
  `node tools/tlframes.mjs engine <timeline.json> <outDir> <t1,t2,...>` (run from `unbound-video/`).
- `stagecheck.mjs`: the staging checker (`python scripts/unbound.py stagecheck episodes/<slug>`, or
  `node tools/stagecheck.mjs engine <timeline.json>`). Hard fails include `hidden` (speaker/subject face behind furniture
  or a person) and `fgblock` (foreground person over the subject); warnings `headroom` and `camshake` (camera jitter /
  accel per camera shot). Report: `<timeline>.stagecheck.json` (`fails`, `warnings`, `camera`).
- `sbs.py`: side-by-side compare sheet, every image 480 px tall and labelled OURS / REF. The step for "crop-compare with
  Miko before showing": `python tools/sbs.py out.jpg --ours a.jpg b.jpg --ref references/look/miko/<frame>.jpg [--crop x,y,w,h]`
  (the crop box is in each source image's pixels and is applied to every image).
- `mix2d.py`: builds the kitchen test timeline (painted plate + 2D characters + autodirect camera).
  `python tools/mix2d.py scripts config/brand.json <options.json> locations/w3d/plate_kitchen_night_main.png <out.json>`
- `lab/`: character design test scripts (hair, outfits, poses, faces, arms). Each one writes a small timeline JSON.
  Run it from `tools/lab/` (they read `field3_tl.json` / `n5_tl.json` from the same folder), then render the JSON with `tlframes.mjs`.

Full video: `node engine/render.mjs --timeline <timeline.json> --out <file.mp4> --workers 4`.

Locked hero: `config/hero_v1.json` (also `config/brand.json` cast `you`).
Location plates: `locations/w3d/`. three.js rooms, shot to PNG with
`node shootp.mjs ../../engine plate_kitchen_night main` (run `npm install` there first).
