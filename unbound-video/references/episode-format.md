# episode.json format

One file per video: `episodes/<slug>/episode.json`. A complete working example:
`episodes/demo-infinite-iq/episode.json` (≈50 s, two chapters). Read it once before writing a new one.
Exact names for sets, poses, faces, props, fx, overlays and camera are printed by `python scripts/unbound.py vocab`.

## Coordinates (important)
- The world is a 1920×1080 stage. x: 0 = left edge, 960 = centre, 1920 = right edge.
- **y is the floor line where feet stand.** y≈900 is the normal standing line in rooms (floor starts at 720).
  Larger y = closer to camera, and characters automatically get bigger (y 760 ≈ 0.75×, 900 = 1×, 1000 ≈ 1.2×).
  Use y 760–820 for people "at the back" and 940–1040 for people "in front".
- Outdoor presets have the ground at y≈760–860; stand people at y 880–940.
- Sets extend far beyond the frame (x −1100…3020) so the camera can move; keep actors within x 150–1770.
- A lying actor (`pose: "lie"`) uses y as the surface it lies on (the bed preset's mattress is y≈640 at x 400–900).

## Top level
```json
{
 "title": "What If You ...?", "slug": "what-if-you-...", "altTitles": ["..."],
 "description": "2–3 sentence hook for the YouTube description",
 "tags": ["what if", "..."], "sources": ["Author/Org, Title, Year, URL"],
 "music": "tense",                 // folder in assets/music, a file name, {"file": "x.mp3", "vol": 0.14}, or null
 "captions": "off",                // long-form default; "auto" = captions (one line at a time, broken at meaning)
 "sound": "auto",                   // automatic sound plan (beds, foley, beat cues); "off" = only the cues you write
 "style": {},                      // optional per-episode overrides of brand style
 "cast": { "mom": { ... } },       // side characters for this episode (the hero "you" is in config/brand.json)
 "chapters": [ ... ],
 "shorts": [ ... ], "thumbnails": [ ... ]
}
```

## Cast (character design)
Every field is optional; unset fields use defaults.
```json
"lincoln": {"skin": "#e7b993", "hair": "#1b1410", "hairStyle": "victorian", "head": "long", "nose": "long",
            "body": "tall", "outfit": "coat", "top": "#1d1d22", "top2": "#f3f0e8", "pants": "#1d1d22",
            "facialHair": "chinstrap", "hat": "tophat", "hatColor": "#16161a"}
```
- `skin`, `hair`, `eyeColor`, `browColor`, `facialHairColor`: colours. Use varied, natural skin tones across a cast.
- `hairStyle`, `head`, `nose`, `body`, `outfit`, `hat`, `facialHair`, `glasses`, `accessory`: see `vocab`.
- `top` (main clothing colour), `top2` (shirt/details), `pants`, `shoes`, `sleeve`, `tie`, `accent` (scarf/cape colour),
  `logo` (text on a t-shirt), `number` (jersey), `hatBand`.
- `height` (0.8–1.15 multiplier), `age`: "kid" (smaller head and legs; pair with `body: "kid"`, `height: 0.75`).
- `lashes`, `blush`: true/false.
Design rule: each character needs one **silhouette signature** (hat, hair, body shape, colour) so they are
recognisable in a wide shot. Historical figures: era clothing plus their famous feature (beard, hairstyle, hat).

## Chapters
```json
{"id": "c01", "title": "Chapter title (used for YouTube chapters)",
 "narration": "Exactly what the narrator says. Plain sentences. Numbers written as words.",
 "music": "optional override", "captions": "optional override",
 "shots": [ ... ]}
```
Write numbers the way they are spoken ("twenty four hours", not "24h") so voice timing matches.

### Character lines (dialogue)
Put the speaker's tag right before a quoted line: `{mom}"Who ate the whole cake?"`. The tag is never read aloud.
The voice step (`voice.provider: "cast"`, the default) reads the narration in the narrator's voice and each tagged
line in that character's voice, then joins them into one track. Give each speaking character a voice role:
`"mom": {..., "voice": "female1"}`. You can also tag a role directly: `{male2}"..."`.
Roles and voices are set in `config/brand.json` `voice.cast` (the owner chose them on 2026-12-07):
narrator 01 Andrew, male1 13 Adam, male2 08 Ryan (UK), female1 10 Ava, female2 21 Bella. All are free.
An actor with `"talk": "auto"` moves its mouth only on its own tagged lines, never during narration.
`validate` reports a tag with no voice, and a tag that is not right before a quote.

## Shots
The first shot of a chapter starts at 0. Every later shot needs `at`:
- `"at": "words from the narration"`: the shot cuts just before these words are spoken (exact or near-exact
  words, in order; 2–5 words is ideal; must be unique enough to find).
- `"at": "+2.5"`: 2.5 s after the previous shot started (for extra cuts inside a long sentence).
```json
{
 "at": "You raise your hand",
 "set": "classroom",
 "actors": [ ... ], "props": [ ... ], "fx": [ ... ], "overlays": [ ... ], "bubbles": [ ... ],
 "camera": {"frame": "two", "move": "push"},
 "beat": "payoff",                  // hook | payoff | reveal | twist | rehook | joke | interrupt | cliffhanger | ending
 "transition": "auto",              // see "Scene transitions" below; a change of place gets one automatically
 "whipDir": "left",                 // whip from the right (default) or "right"
 "out": "fade",                     // fade/iris out at the end of the shot (chapter ends, time jumps)
 "sfx": [{"name": "swish", "t": 0}, {"name": "ding", "at": "three ways", "vol": 0.8}],
 "ambience": "amb_room",            // looped background sound (the sound plan picks one from the place if left out)
 "sound": false,                    // turn the automatic sound plan off for this shot
 "grade": ["#ff9a5a", 0.12],        // optional colour wash override, or null for none
 "rim": "#ffcf8a"                   // optional rim-light colour on faces
}
```
Inside a shot, any item with `"at": "words"` gets its time resolved to those words automatically
(props, fx, overlays, bubbles, sfx, and actor `poses`/`faces` keys). Otherwise use `"t"`: seconds from shot start.

### Sets
- A preset name: `"set": "prison"`.
- A preset with changes:
```json
"set": {"preset": "classroom", "time": "night",
        "patch": [{"i": 1, "text": "Prove: P = NP"}],          // change item i of the preset (0-based)
        "add": [{"type": "plant", "x": 1500}, {"type": "frame", "x": 600, "y": 200, "text": "WANTED", "bg": "#f1e2bd"}],
        "remove": ["lamp"], "wall": "#6d8a9e"}
```
- A fully custom set (world-building for a new location), from elements:
```json
"set": {"time": "dusk", "items": [
  {"type": "room", "wall": "#4a5e6e", "floor": "#3b2418", "pattern": "brick", "floorType": "wood"},
  {"type": "window", "x": 1200, "y": 180, "w": 320, "h": 300, "view": "city"},
  {"type": "bookcase", "x": 380}, {"type": "desk", "x": 900, "w": 420, "lamp": true},
  {"type": "plant", "x": -60, "y": 1200, "scale": 1.7, "z": 1.35}
]}
```
  `time`: day noon dawn sunset dusk night storm space (sets sky colours, window views and the colour grade).
  `room` options: `wall`, `floor`, `pattern` (stripes dots brick panel tiles concrete wallpaper), `floorType`
  (wood tiles checker carpet concrete). Back wall spans x 300–1620, y 90–720.
  Wall items (window, frame, poster, clock, shelf, tv, blackboard, monitor) use `x,y` = top-left on the wall.
  Floor items (bed, desk, chair, couch, table, lamp, plant, counter, fridge, ...) use `x` = left edge and stand on
  the floor line (override with `y`).
  Exterior items (tree, house, shop, car, rock, cactus, westBuilding, castle, tent, campfire, streetlamp) use `x` and
  `y` = ground. Big layers: sky, sun (`moon: true`), clouds, mountains, hills, skyline, ground, road, water, crowd.
  `text` writes words into the set (signs). `custom` takes raw `svg` (rarely needed).
- **Depth `z`** decides parallax: 0.02 sky, 0.1–0.4 far, 0.6–0.8 buildings/back props, 0.85 the room, 0.9–0.95
  furniture, 1 = actors, 1.2–1.45 foreground objects that pass the lens (they get blurred). A foreground object
  at z≈1.35 placed at the frame edge (x −100 or 2000, y 1200) instantly adds depth. Use one in most shots.

### Actors
```json
{"who": "you", "id": "you",                  // id defaults to who; use different ids for two copies
 "x": 760, "y": 900,                         // or "x": [300, 1500] with "move": {"start": 0, "dur": 3, "ease": "linear"}
 "path": [{"t": 0, "x": 300}, {"t": 2, "x": 900, "y": 950}],   // alternative multi-point movement
 "facing": "right",                          // right | left | auto (auto = toward the movement or the centre)
 "pose": "walk",                             // or timed: "poses": [{"t": 0, "pose": "idle"}, {"at": "suddenly", "pose": "shock"}]
 "face": "happy",                            // or timed: "faces": [{"t": 0, "face": "neutral"}, {"at": "no limit", "face": "grin"}]
 "talk": "auto",                             // mouth moves only on this character's own {who}"line" (never narration); or true; or [[t0, t1], ...]
 "hold": {"type": "phone", "scale": 0.6},    // prop in the front hand ("holdBack" for the back hand)
 "glow": "#29d3e6", "glowOpacity": 0.8,      // power aura (Unbound cyan = #29d3e6); "glowFrom": 1.2 to start later
 "scale": 1.1, "z": 1,                       // scale is automatic from y; z < 0.95 puts an actor behind furniture
 "enter": "left", "from": 0.5,               // enter: left right pop drop fade; from = appear time
 "exit": "right", "exitAt": 3.2,             // exit: left right fade poof
 "silhouette": true,                         // pure black silhouette (mystery figure)
 "look": {"top": "#c0392b"}                  // per-shot outfit/colour override (wet, dirty, disguised, ...)
}
```
Animated poses (loop on their own): walk run sneak wave talk jump type float laugh shiver dance cry.
Static poses: idle point pointUp shock celebrate think sad facepalm power shrug sit sitThink crouch scared
hands_hips arms_crossed reach hold phone punch lie fall fly.

### Props (objects in the world)
```json
{"type": "moneyBag", "x": 1300, "y": 700, "scale": 1, "rot": 0, "z": 1,
 "anim": "pop", "t": 0.5, "until": 3, "fadeOut": 2.5, "text": "...", "color": "#..."}
```
`anim`: float spin pop drop bounce fadeIn shake pulse. `x`/`y` may be `[from, to]` with `dur` and `ease` (moving prop).
`text` works on calendar, phone, sign, newspaper, card, paper, closedBook. `hourglass` takes `fill` 0–1.

### FX
```json
{"type": "ripple", "on": "you", "t": 0.2}        // on: attach to an actor ("at": head|headTop|chest|feet|hand, dx, dy)
{"type": "shake", "t": 1.0, "dur": 0.6, "amount": 1}   // camera shake
{"type": "freeze", "t": 0, "until": 4}            // time-stop look (desaturated, cyan)
{"type": "flash", "t": 0.3, "dur": 0.3, "color": "#fff"}
{"type": "tint", "color": "#ff3a3a", "amount": 0.25}   // danger/red alert wash
```
Others: speedlines (x,y) impact (x,y,text) sparkles (x,y,w,h) confetti moneyRain rain snow smoke zzz sweat anger dizzy
hearts questionMarks aura beam (x,y,x2,y2).

### Overlays (screen text and graphics; positions in a 1920×1080 frame)
```json
{"type": "fact", "text": "...", "source": "Raichle & Gusnard, PNAS 2002", "at": "twenty percent", "dur": 5}
{"type": "label", "on": "lincoln", "text": "ABRAHAM LINCOLN", "sub": "16th U.S. President"}
{"type": "date", "text": "ILLINOIS, 1858"}
{"type": "title", "text": "CHAPTER 2", "sub": "The catch", "dur": 2.5}
{"type": "counter", "from": 0, "to": 1000000, "prefix": "$", "suffix": "", "label": "NET WORTH", "x": 1450, "y": 260, "dur": 2}
{"type": "big", "text": "IQ: ∞", "color": "#ffd84a", "size": 150, "dur": 2}
{"type": "stamp", "text": "DENIED", "color": "#d6304a"}
{"type": "meter", "label": "ENERGY", "from": 1, "to": 0.1, "color": "#e2574c"}
{"type": "list", "title": "SIDE EFFECTS", "items": ["...", "..."], "check": false, "x": 1180, "y": 640}
{"type": "letterbox"}  {"type": "vs"}  {"type": "caption", "text": "Meanwhile..."}
```
All take `t`/`at` (start) and `dur`. Keep overlays away from faces (place opposite the main actor).

### Bubbles (speech/thought, attached to an actor)
`{"on": "teacher", "text": "Yes... you?", "kind": "speech", "t": 0.5, "dur": 2.5}`. kind: speech thought shout.
Keep under ~8 words. Text types itself on. The narrator is the main voice; bubbles are for short lines from characters.

### Camera
```json
{"frame": "ms", "focus": "you", "move": "push", "intensity": 1, "ease": "inOut", "handheld": 0.25, "shake": 0}
```
- `frame`: ews ws fs ms mcu cu ecu (wide → extreme close-up, centred on the focus actor), `two` (focus + `with`),
  `ots` (over-the-shoulder: focus in front, looking at `with`).
- `focus`: an actor id, `[x, y]` world point, or `"none"` (frame the whole set).
- `move`: push pull slowPush dollyIn crashZoom drift panL panR tiltUp tiltDown crane orbitL orbitR static.
  orbitL/orbitR slide sideways and give the strongest parallax.
- Manual control (overrides): `"zoom": [1.2, 1.5]`, `"x": [800, 1100]`, `"y": [500, 560]`, `"roll": [0, -4]`.

## Shorts
```json
"shorts": [{"chapter": "c01", "from": "Your brain is quiet", "to": "nothing is too hard for you", "hookText": "INFINITE IQ?"}]
```
Re-renders the span vertically (1080×1920). Captions are off by default (the user adds their own). Must be under 3 minutes; 25–55 s works best.
Pick self-contained moments with a hook in the first 2 seconds.

## Thumbnails (optional extra, only when the user asks)
```json
"thumbnails": [{"shot": { ...a normal shot... }, "text": "IQ = ∞", "x": 1420, "y": 280, "size": 150, "color": "#ffd84a"}]
```
Rendered at 1280×720. Make 2–3 variants. One big emotional face (scale 1.4–1.8, close to camera), one clear object,
3 words or fewer. Leave the bottom-right corner empty (YouTube's timestamp covers it).

## Locations (painted backgrounds)
Define painted places once in `episode.json` → `locations`, then use them in shots with `"set": "@name"` or
`"set": {"location": "name", "add": [...], "time": "night"}`.
```json
"locations": {
  "bedroom": {
    "plate": "plates/bedroom.png",          // one picture filling the frame (episode folder, then assets/library)
    "layers": [ {"image": "...", "z": 0.3, "y": 1080, "anchor": "bottom", "scale": 0.8} ],  // or several depth layers
    "time": "dusk", "rim": "#ffcf8a",       // time sets the veil and grade; rim colours the light edge on characters
    "floor": 930, "actorScale": 0.9,        // where feet stand, and character size for this picture
    "lights": [[1320, 380, 420]],           // light sources painted in the picture: [x, y, radius] (for the veil + dust)
    "veil": 0.45, "dust": true,             // optional overrides
    "add": [ {"type": "glowSpot", "x": 1300, "y": 420, "r": 500} ]   // code elements on top
  }
}
```
Layers: `z` is depth (0 far … 0.92 plate … 1 actors … 1.3 foreground). Give one layer `"bounds": true` (or use
`plate`) and the camera never shows past its edge. Pictures over 3200 px are downscaled automatically.

## Crowds (background people)
`"crowd": {"n": 9, "rows": 2, "y": 960, "x0": -100, "x1": 2000, "facing": "center|left|right|mixed", "seed": 5,
"base": ["idle","arms_crossed"], "look": {"outfit": "uniform", "top": "#3f5f8a"}, "kids": 0.3,
"react": {"at": "gasps", "kind": "gasp", "spread": 0.6, "hold": 1.8, "stay": false}}`
Everyone gets their own random look (seeded: same seed = same people), idle timing and facing. `react` ripples out
from one person (`from`: x) in order. Kinds: laugh, gasp, shock, cheer, point, boo, scared, awe, doubt, mixed.
Keep the same `seed` across shots of one place so the same people stay there.

## Light, depth, foreground (automatic; override per shot)
- `"veil": 0..0.7` darkens everything except pools around visible lights (default by time of day). `0` turns it off.
- `"dust": true|false` specks drifting in the light (default on except day/noon).
- `"haze": false` turns off the far-layer haze outdoors.
- `"foreground": "shoulder"|"plant"|"lamp"|"frame"|"table"|"none"` or `{"kind": "plant", "side": -1}`: a dark,
  blurred shape at the frame edge. Default: about one shot in three (never on ws/ews). `"shoulder"` for OTS.
- `camera.dof`: background blur multiplier (default 1, grows on closer frames). `[0.3, 1.6]` with `dofStart` = rack focus.

## Camera moves
Leave `camera.move` out: the engine picks a varied move per shot (`auto`). Glide moves (push, pull, drift, panL/R,
tiltUp/Down, crane, dollyIn) are ease-out bursts (~1.4 s) that settle into a slow creep, so the frame never freezes.
`camera.burst: 0.6` = a fast punch-in (×1.5 in 0.3 s) 0.6 s into the shot: use for the odd act, the laugh, the reveal
(about once every 10-15 s, more in the hook). `camera.creep` sets the creep rate (default 0.045/s; 0 = none).

### Cuts inside a shot (automatic, from the story)
The camera cuts because something happens, never on a timer. `timeline` reads each shot's narration and acting and
writes `camera.cuts` (`scripts/autodirect.py`; each cut has `"auto": true` and a `"why"`):
- a face/pose change → close-up (face) or full shot (big body pose) on that character, a hair before the change
- the narration names an object in the set or a prop ("the toilet", "your computer") → `insert` on it
- the narration names a character in the shot → cut to them; someone enters (`from`) → two-shot
- feeling words (realize, scared, hungry) → close-up on the hero; scale words (everyone, the whole city) → wide
- more than 5.5 s with nothing happening (`style.maxHold`) → one cut at a sentence break to a contrasting framing;
  two people → over-the-shoulder on whoever is talking
Cuts are at least 1.6 s apart (`style.minCutGap`). Write your own instead with
`"camera": {"frame": "ws", "cuts": [{"at": "the toilet", "frame": "insert", "focus": {"item": "toilet"}}]}`
(`focus`: an actor id, `[x, y]`, `{"item": type-or-id}` of the set, or `{"prop": index}`). `"autoCuts": false` on a
shot (or `style.autoCuts: "off"`) turns it off; a keyed camera (zoom/x/y lists) or a `burst` shot is left alone.

## Acting (automatic)
Every pose change has anticipation → strike → overshoot → settle (`poseTime`, `overshoot` per actor to tune).
Characters are never frozen: weight shifts, head drift, breathing, eye darts, blinks on their own timing, and a blink
on every expression change. Talking characters beat their hands (`"gestures": false` to stop). An actor left on
`idle` acts on its own: a new gesture every 2.5-3.5 s (explain, think, shrug, point, hands on hips, arms crossed);
`"act": false` keeps a plain idle. `"still": true`
freezes an actor (statues, sleeping); `"life": 0.5` halves the idle motion.

## Sound
`assets/sfx/INDEX.txt` lists every sound name by group (impacts, footsteps, doors, keys, paper, money, kitchen,
water, cards, casino, sci-fi, crowd, laughs, applause, rimshot, boings, whooshes, risers...). Use exact names.
`assets/sfx/TAGS.tsv` tags most of them with a role: prop-contact, door-contact, walk, environment-bed,
comic-reaction, comic-punctuation, musical-payoff, motion-transition, tension-bed... Search it by role when a beat
needs a sound. `sting_*` names are short musical stingers for payoffs and chapter ends; `*_alt` are second takes.

Sound rules (studied from stickman-video-director, HyperFrames and OpenMontage):
- Every cue has a cause on screen: something hits, opens, moves or reacts. No decorative sound.
- Put the cue on the contact moment, not at the start of the shot.
- Rotate 2-3 takes of a repeated sound (`door`, `door_alt`...). Never the same whoosh on every cut.
- Not every camera move gets a whoosh. Silence before a reveal (an AUDIO CUT) hits harder than a riser.
- Each beat has up to three layers: a bed (room tone/ambience), the action foley, and one emotion cue (riser, hit, sting, or none).

Music: `assets/music/<mood>/` folders are comedy, warm, upbeat, tense, mystery, sad, epic, retro, curious,
ancient, triumphant. Give a mood (the engine picks a track that stays the same per episode and chapter) or a file
name. Credits for the tracks that need them are added to the description automatically by `meta`.

## Scene transitions
`"transition"` on the incoming shot. The old shot keeps playing underneath while the new one takes over.
| Kind | Length | What happens | Good for |
|---|---|---|---|
| `wipe` | 0.7 s | a dark soft pillar sweeps across; the new place is behind it (`transitionDir`: "left" to reverse) | moving to the next room |
| `seam` | 0.8 s | the camera slides sideways past a wall edge into the next place | same building, next door |
| `boom` | 0.8 s | the camera rises (or `"transitionDir": "down"` sinks) past a floor/ceiling into the next place | upstairs/downstairs, sky to street |
| `zoomThrough` | 0.9 s | pushes into a spot (`"transitionAt": [x, y]`, frame pixels) and the new scene grows out of it | a window, a screen, a photo, a thought. Aim at a lit spot, never a dark corner |
| `dive` | 0.7 s | hard push with a blur; the new scene settles as it clears | falling into a memory or a plan |
| `drop` | 0.65 s | the old picture falls out of frame | a plan collapsing, a fall from grace |
| `paper` | 0.85 s | the old scene becomes a printed sheet pulled away | time jumps, "the next morning" |
| `cover` | 0.6 s | something dark crosses right in front of the lens | hiding a cut in an action scene |
| `redline` | 0.95 s | a red line draws itself and the frame splits open along it | turning points, chapter changes |
| `auto` | | picks one of the above, never the same as the last | default for a change of place |
Older kinds still work: `cut`, `whip`, `fade`, `flash`, `zoom`, `iris`. Rule: never the same kind twice in a row (the
checker warns); use them on changes of place or time, and plain cuts inside a scene. `"style": {"autoTransitions": "off"}`
stops the automatic ones.

## Sound plan (automatic)
`timeline` adds three layers to every shot unless `"sound": false`: a **bed** (room tone, city, birds, wind, rain,
classroom murmur... from the place), **foley** for what happens on screen (steps when someone enters or walks, a thud on a
fall, a boing on a jump, money/cards/paper/phone sounds when those props appear, crowd laughs/gasps/applause on reactions,
a whoosh or paper sound on scene transitions, a soft tap on a punch-in), and one **emotion cue** from the shot's `beat`
(riser into a `reveal` or `payoff`, a hit on a reveal, a sting on a payoff/rehook, a rimshot on a `joke`, an audio cut
(music drops out for a second) then a hit on a `twist`, a riser at the end of a `cliffhanger`). Takes rotate and get
quieter when repeated. Hand-written `sfx` cues always win. Each automatic cue has a `"why"` in the timeline JSON.

## Captions
`"captions": "auto"` shows one line at a time, broken where the meaning breaks (punctuation, pauses, never right after
"the/of/to..."), in rounded bold warm white with a dark outline and a soft shadow, no box. Each line stays up long
enough to read. `brand.json` `captionStyle`: `mode` ("line" or "pop" for the bouncy word-by-word Shorts style),
`maxWords` (6), `size`, `highlightActive` (true = the spoken word in yellow). Subtitle files use the same line breaks.

## Fitting the voice
After the voice step, `python scripts/unbound.py fit <episode> [--target 10] [--pause-scale 0.8]` shortens over-long
pauses (sentence ends keep 0.55 s, commas 0.35 s) and, with `--target`, nudges the pace (0.85-1.25x, pitch kept) to land
on the length. Originals stay in `audio/_orig/`; run it again any time. Then run `timeline`.

## Filling a room with people (block options)
| Option | What it does |
|---|---|
| `"class": true` or a number | classmates on the room's seats. In a 3D episode the seats that would cover a story person stay empty by themselves |
| `"classEyes": "ivy"` | the class watches this person; one actor: `"eyesOn": "ivy"` (and `"seatWay": true` = sits the way the chair stands) |
| beat `{"who": "class", ...}` | the same beat for every classmate, a moment apart (`"pose": "sitFlinch"`) |
| `"classFace": ["shock", "scared"]` | their faces, dealt out in turn |
| `"classAll": true` | every seat filled, the same people in every shot (a concert hall) |
| `"classPose": "sitClap"` | the whole class in one seated pose |
| `"classSkip": ["seat_L0"]` | empty seats for a story reason (the front row ran away), not to free the view |
| `"crowd": {"pairs": 3, "solo": ["locker", "phone", "wait"], "arrive": 2, "leave": 1}` | standing people with something to do; `"even": true` = the emptier half of the picture is filled first (use it when `crowdside` fails; with `"front": 0.78` if the free floor at the back is narrow); `"react": [{"at", "face", "run": 0.12}]` = the background flees too; `"near": true` = around the story people (a field), `"front": 0.95` = a room whose floor is near the camera |
| `"empty": "<why>"` | a lesson room that the script says is empty |
| `"about": ["nia"]` | people the talk is about: nobody turns to them as a listener |
