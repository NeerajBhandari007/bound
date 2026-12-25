# Locked decisions and detailed workflow (moved from SKILL.md on 2026-12-08, word for word)

SKILL.md is the entry point and its gates win over anything here. Where this file disagrees with SKILL.md's "Conflicts settled" list, SKILL.md wins. Locked decisions below still apply in every video.

# Unbound video studio

Unbound makes ~10-minute narrated "What if you..." animated stories with real, sourced facts woven in.
Look: 2D cartoon characters (old-Miko style) acting in front of rich, colourful 3D-room backgrounds.

## Locked decisions (the owner decided these; follow them in every video, change none without the owner's yes)
- **On-screen text = 4 overlays (owner 2026-12-07, "overlays ok, use all 4"):** timer pill, punch speech bubble,
  IFOLOGY headline, Miko day stamp / "3 HOURS LATER" card. Details in "On-screen overlays" below. Captions are on (next rule).
- **Rooms the Miko way (owner 2026-12-11, locked: "yes lock it", after the kitchen test vs Miko's kitchen frame).** Reference: `rooms/kitchen_mikoT.js` (+ `kitchen_mikoT_close.js` view), rendered with Mike and Dad in `episodes/_kitchentest_c11`. Classroom LOCKED too ("yes lock it"): `rooms/classroom_mikoT.js` (sun through big windows with half-down blinds = striped light), rendered in `episodes/_classtest_c04`. Bedroom LOCKED too ("yes lock it"): `rooms/bedroom_mikoT.js` (night: desk-lamp glow + moonlight through a real window + fairy lights, dusty mauve walls) and `bedroom_mikoT_day.js` (morning sun, soft pink); night rooms stay readable (Miko's night is dark but you can read the room). Night kitchen LOCKED ("yes lock it", after "make it darker and bluer"; 2026-12-12 a little lighter, no swirls, lines on, see the lamps bullet below): `kitchen_mikoT.js` with `night: true` (`kitchen_night_mikoT.js`, `home_kitchen_night_mikoT.js` with the TV): deep blue room, a small warm lamp pool on the table and the people, faint under-cupboard glow, blue-leaning edges. `home_kitchen_mikoT.js` = the day kitchen with the news TV. **The recipe is shared code (owner 2026-12-11: "why are we changing one room after another... make it generic", then "yes switch them"): `locations/w3d/miko.js`, the Miko room kit.** Every Miko room is built with it (`miko.shell` walls with real window holes + place colours + floor, `miko.dressWindow`, `miko.lamp`, `miko.light` one main light with defaults, `miko.post` haze centred on the main light from the camera, `miko.soft`, `export const recipe = 'miko'`); a room file only says what it is: kind of place (home / school / bedroom; a new kind = one new entry in `PLACES`), size, windows, lamps, furniture, marks, camera. The 4 locked rooms were switched to it (same pictures, checked side by side; hand-built versions in `_archive/bak/smarter_build_20261210/*.pre_kit.js`). New-room test with defaults only: `rooms/living_mikoT.js` (owner 2026-12-11 "yes fix it in skill also": its fixes went into the kit: the default sun comes in low and aims near the back wall so the light lands on big surfaces the camera sees; floors per room (`floor: 'tiles' | 'wood' | 'grey'`); everyday-things helpers; the room build notes furniture cut off at the frame edge). Rendered with Mike and Dad in `episodes/_livingtest_c11`. Then (owner "yes do it in skill"): `miko.pendant` = a warm lamp over every table where people sit (kitchen_mikoT uses it too); `miko.post` softens the brightest spots to cream (no white blobs behind people; locked rooms changed only in their windows); default sun 8. `tools/room3d.mjs` prints the recipe; `scripts/unbound.py timeline` notes rooms of a `look: "miko"` episode not built with the kit. Every NEW room (indoor first) is built with the kit, and checked next to a Miko frame of the same kind of place. **HOUSE STYLE: one automatic step for EVERY room (owner 2026-12-11: "make a skill which handles everything, not copy paste"; "why depend on Miko, what happens when a place comes that Miko never drew"):** every room not built with the kit (old rooms and any new room of any kind: a shop, a street, a spaceship, a volcano) goes through `miko.restyle` + `miko.housePost` automatically in `render.html` (recipe `house`; `?house=0` = the old look): one main light falling into shade (strong sun / moon, weak sky light, no flat fill, the old glowing ceiling turned down, lamps kept), haze on the brightest part of the picture, dusky edges, soft highlights, then `miko.grade` moves the picture's brightness spread, colour amount and colour cast onto OUR numbers (`locations/w3d/house_style.js`, measured by `tools/house_style.py` from the owner-approved kit rooms, day and night). The room keeps its own colours (capped cast, colour never cut below 75%, lights keep their glow). Nothing depends on Miko or on the kind of place; Miko frames are only for checking. When the owner approves another room, add it to `APPROVED` in `tools/house_style.py` and run it. All 54 old rooms were rebuilt this way (old library: `_archive/bak/library_rooms_pre_house_20261211/`). **House style, part 2 (owner 2026-12-11, kitchen/classroom sheet: "a grade alone is not the look"):** `miko.restyle` also makes every room pastel (painted colours lighter and softer, walls/floor/ceiling most, near-blacks stay dark; the grade never adds colour back), gives night rooms the blue night (blue sky light + moonlight, other lamps a small local glow), hangs the night lamp over where people sit (table > desk > sofa > bed, never over a counter), and gives every room of a building (`time` day / night / dusk, ceiling under 4.5 m) a side-wall window with the sun or moon falling in as a shaft (an existing side window is used; a new one goes in the longest free stretch of wall). A room file can opt out with `export const houseAuto = false` (a TV studio, a close-up set). **Camera angle per scene (owner 2026-12-11: "position according to the focus, plain straight where it fits, angled where needed, like Miko, generic for every scene"):** from 58 Miko shots: a place being shown, a group of 3+, a class, anyone walking in / out / across = the ANGLED view (camera a quarter of the room to one side, looking across, on the side where the people are); one or two people talking, thinking, reacting = STRAIGHT. `scripts/unbound.py` (`scene_view`) picks it per block in `look: "miko"` episodes; `"set": {"location": ..., "view": "straight" | "left" | "right"}` overrides. The angled view is its own room folder (`<room>@left` / `<room>@right`, `node tools/room3d.mjs kitchen@right`), built automatically the first time a scene needs it. **The angled view TURNS (owner 2026-12-12, after checking Miko's angled wides: bedroom, courtroom, booth, agent office):** the camera a third of the room to one side, 0.45 m higher, turned 32 degrees across the room and tilted down a little, so the back wall clearly slants and one side wall fills that side (the old view only slid sideways and looked almost straight; `miko.js angled`, `ANGLE_YAW`). (Night rooms: a mirror or glass panel on a side wall goes dark blue-grey, as the dark room it reflects, never a glowing white panel; owner 2026-12-12 sample sheet, `miko.js restyle`.) **ONE VIEW PER SCENE, by FOCUS (owner 2026-12-12, after all 17 Miko clips shot by shot, `review/house_style_2026-12-11/miko_camera_patterns.md`; "there is no such rule that a lot of people means an angle"; "the focus never shifts from where the MC sits"):** a scene in a room (not a corridor, not outdoors) is ANGLED for the whole scene, its close shots are closer views from that same angle (Miko's kitchen fall, bedroom "1,000"). The direction changes only when the FOCUS moves (the acting people spread over more than 40% of the room's width or 45% of its depth: a teacher at the board and the listener at a desk, someone crossing to the door): then the scene opens with a short angled wide and turns straight to the new focus. Head count never decides. People are placed for the angle: of the two sides the one where nobody stands behind someone else and nobody is cut at the frame edge wins (computed before building); if neither works the scene stays straight. `scripts/unbound.py scene_view / _focus_moves / _best_angle`; test `review/house_style_2026-12-11/oneview_test.jpg` (owner: "yeah looks good"). Straight stays the default for most shots: Miko is straight wherever an angle has no reason (restaurant, hallway, garage, kitchen). **SUPERSEDED the same day by the ONE-VIEW rule below.** ~~When (rechecked on all 10 Miko sheets):~~ ANGLED = a group / crowd (3+, a class, a party, a courtroom), someone falling or lying on the floor, an empty place being shown, someone walking across, or walking in / out through a door in a SIDE wall. STRAIGHT = one or two calm people (talking, sitting, reacting), every long corridor (a room at least 1.4 times deeper than wide: always straight down its length, even with a group), and walking in / out through a door in the BACK wall (the door is already in view: Miko's garage and office). `scripts/unbound.py scene_view`. Rooms built with the kit:
  1. **One main light** (sun through a real window hole, or a lamp) that makes a visible light patch and falls off into soft shade; a weak dusky sky light, no flat fill (`softOpts.keepLights: true`). Never light the whole room evenly; never lift all shade (an automatic shade lift was tried and rejected: flat).
  2. **Muted colours that match Miko's same kind of place** (owner 2026-12-11, classroom lock): a home kitchen is warm (peach walls, sage, terracotta), a classroom is cool (sage-grey walls, grey-blue floor); dusky ceiling, never bright white; no plain saturated beige/brown/dark green.
  3. **A light haze**: warm veil, strongest on the light side, dusky edges (the room's `post()`).
  4. **A lived-in room**: everyday things on every surface (kitchen: sink+tap, kettle, toaster, jars, utensils, plates, plants, fruit, mugs, picture, clock, calendar).
  5. **An angled view**, a little high, not straight at the back wall.
  6. Keep the furniture ids + marks of the room it replaces, so scenes stage the same. Story props the old room had (the kitchen's news TV) go back in before use.
  The shop (`bakery_softA`) stays as locked; the old toon rooms stay for finished episodes.
- **Shop inside, soft + pastel (owner 2026-12-11, locked: "lighten the back wall then lock it").** `rooms/bakery_softA.js` is the first approved INDOOR soft room: fresh mint walls (a wall the window light runs along sits in shade and turns deep/grey: give it a soft glow of its own, `emissiveMap` = its paint at ~0.3), light honey-wood furniture instead of dark brown, a pastel street in the window matching the locked street (`bakery_front_softA`). Use it as the reference when testing other indoor soft rooms (each still needs its own test and yes).
- **Motivated camera (owner 2026-12-11, "okay for now"; NEW episodes).** Owner: in Miko "the camera shots make sense, it's not a pattern". Every move comes from the line (`camera.motive`: place, talk, thing, joke, follow = still or follow; feeling = quick push-in then still; end = slow pull back to the room); no reason = still; never the same move twice in a row; the old alternating drift is off (`style.cameraMotive: true`, scripts/camplan.py). Rules also taken from research: open a scene wide then go closer, still frame for the key line/joke, no jump cuts, people keep their sides. Can be revisited.
- **Shared builder: Miko set lines + light rules (owner 2026-12-12, "good for default"; replaces "no ink lines on the room" below).**
- **Lamps, night kitchen, light haze (owner 2026-12-12).** A lamp that throws shadows (`miko.lamp` with `shadow`, the night pendant) gets its shadow from a soft spot light pointing down (the pool under the table); the round light itself casts no shadow, because the soft shadows drew swirl rings on the ceiling, walls and table. This runs in `render.html` for EVERY room in the soft look (old rooms, kit rooms, house rooms, new rooms): any round lamp set to cast is switched to the downward spot automatically. The round light keeps most of its glow (×0.6) so the warm lamp corner on the walls stays (bedroom 2026-12-12: turning it down hard lost the desk-lamp glow); the spot keeps full strength for the pool. **Indoors by day the sun comes in ONLY as the window beam** (owner 2026-12-12, classroom: "one wall not fixed"): the room's old sun is switched off in `miko.restyle`, because even a weak sun without shadows lit the whole wall facing the window and made it look painted a different colour. **A doorway is never crossed by wall trim** (owner 2026-12-12, classroom: "why is the wall going through the door"): `kit.door` puts the dark opening and frame in front of anything fixed to the wall (lower panels, rails, skirting), and the line pass treats the opening as solid (not as paint), so no line of the trim behind shows through. **Doors are CLOSED like Miko's** (owner 2026-12-12 "yes do it in builder", after Miko's bedroom and school doors: a real door with a handle, never a black hole): `kit.door` draws a door leaf + handle (`leaf` colour, room-toned by the house style) in front of a dark hallway in the room's own colours (never white) with a small soft warm opening at its far end, not a round glow blob; `open: true` = an archway with no leaf. Every room build also saves `plate_doors_open.jpg` (`room.json` `plateDoorsOpen`); `scripts/unbound.py` uses it automatically for any block where someone (story cast or crowd) walks in or out through a door. The hallway is never taken for a window (`userData.solid`), and the doors-open shot draws fresh lines. **Lines are on for kit rooms too** (owner 2026-12-12 "did you add crisp to the kitchen" / "why did we leave them off"): "default" means every place; `LINES = LOOK && lines!=0`. Every fix goes into the builder + this file in the same step, never later. **Night brightness is a builder default:** `miko.soft(night)` = expo 1.5 at night (was 1.3 per room); night rooms pass no number of their own. **Outdoors (owner 2026-12-11, written here 2026-12-12):** no box around an outdoor place: `openSky` puts a sky all round and ground to the horizon (no corner or edge shows in the sky, "clear mark of boundary"); streets use `miko.terrace` (a row of houses with lit windows and railings, running on as far as asked into the haze), never hand-built house rows. The night kitchen for every episode is `home_kitchen_night_mikoT` ("that was more realistic"), a little lighter than first locked (expo 1.5, "slightly less dark, not too much"). Every house room gets a light pale-lavender haze from where the light comes in, laid AFTER the colour grade (the grade flattened the earlier one); night is fainter. `hz2=0` turns it off, `hz2=<amount>` tests one.
  Every place with the house look (`miko.restyle`) gets, from the builder (`locations/w3d/render.html` + `miko.js`), never per room:
  (1) **set lines** on by default (`lines=0` turns them off): thin, about 0.1% of the frame wide (Miko: ~1.5 px of 1280), a
  darker shade of the surface under them (not black ink), on object outlines and creases (wall corners, box edges, frames,
  lockers); paint on a surface (court lines, labels) gets none; moving pieces (sprites) get the same lines. Only characters keep
  the bold outline. Miko has them indoors and out, day and night; the close-up blur softens them in backgrounds like Miko.
  (2) **colour**: big surfaces (floor, walls) muted more than props; the strongest colours capped near Miko's (no bright
  orange floor); shadows stay mauve-violet. (3) **light indoors**: the sun only comes in through a window (the general sun
  casts no shadow: it shone through solid walls and left a blob on the gym floor); ceiling fixtures cast no shadow; the
  ceiling sits in dusk and bulbs glow cream, not white. (4) **haze stays** (Miko hazes around light). Never add light rays
  where the light does not come from (a window beam that missed its own floor patch was rejected).
  Check before any change: zoom-crop Miko frames at the same scale as ours and study the pattern first.
- **The Miko-like look (owner 2026-12-11, locked; for every NEW episode, old episodes keep theirs).** After comparing
  with two smooth-shaded channels the owner chose: (1) **soft light + pastel colours** in 3D rooms: a room file says
  `export const look = 'soft'` (smooth lit materials, no ink lines on the room, soft blurred shadows, darker corners,
  a gentle glow) and uses pastel buildings and walls (lilac, mint, butter yellow, soft blue, pink brick), light grey
  pavement, a clear sky; first room: `bakery_front_softA`. Indoor and night rooms are not switched yet: the first try came out
  too dark with smudged corners, so they need their own soft-light test and the owner's yes. (2) **the Miko grade**
  (`style.look: "miko"`, in the episode template): violet in the shadows, a soft glow on bright parts, darker frame
  edges; stronger at night; a shot's `"mood"` (0..2) raises it on sad or tense lines. (3) **close-up background blur**:
  only when the camera is on a person (`camera.on`) and their head is 75 px or more tall in a 1080 frame (full at 115). The room
  and background extras blur; only background extras blur; story people never blur: anyone not marked extra, anyone who talks or is reported talking, anyone the line names ("the kids"), and nobody at all on a line about the group (queue, crowd, class) (owner 2026-12-11, as in Miko's frames; checked on all 719 shots of 3 episodes: 0 story people blurred), and nothing in front of
  the farthest named person blurs (no see-through people). Wide shots and
  shots aimed at a thing never blur. Characters are unchanged (never the other channel's character designs).
- **Backgrounds = 3D rooms rendered flat.** Every indoor place is a three.js toon room (`locations/w3d/`) rendered to a
  picture plate, with Miko-like muted real-world colours, only objects that belong in the place, and light that fits
  the story's time. Its floor, walls, doors and furniture are exported as the place's stage map, so nobody stands in
  a table or walks through a wall. The plain SVG room presets are for engine tests only, never the final look.
  Rooms built (approved by the owner): classroom, corridor, hall / hall_up; 2026-12-08: canteen (vending machine),
  kitchen + kitchen_night (2 a.m. lamp), bedroom (night, mirror, shoebox), gym (grip-meter bench, lockers). Sheet:
  references/rooms_v1/new_rooms.jpg. A `<name>_night.js` re-exports the day room's build with `{night: true}`.
- **Parked (don't build without asking):** 3D characters and 3D shots. The characters stay 2D.
- **Hero `you`:** v2 rig, round white head, spiky black hair (`spikeback`), open forest-green cardigan over an off-white
  tee, sand trousers, off-white shoes. It lives in `config/brand.json`. Outfit and build may change per video; nothing else.
- **Side cast** (v2 rig, locked in `config/brand.json`): teacher, mom, guard, friend.
- **Voices (free only):** narrator Edge Andrew; male1 Kokoro am_adam; male2 Edge Ryan (en-GB); female1 Edge Ava;
  female2 Kokoro af_bella. No paid TTS without asking. Teen boys: `teen_m1` is LOCKED by the owner (2026-12-07) to
  ElevenLabs voice `ujcXHLWtGPYXnqBoMBgg` (the character was renamed Pike -> Mike by the owner 2026-12-08; the cast key stays `pike` so the lock and cache keep working) (eleven_multilingual_v2): cast spec `{"engine": "elevenlabs", "voice": ...,
  "model": ..., "settings": {...}}`. Each line is cached in `assets/voice_cache/eleven_<id8>_<hash>.wav` (+ words), so
  re-runs spend no credits; a NEW line spends the owner's credits. Refused for young guys (don't offer again):
  Kokoro (robotic, even Fenrir), Edge, pitch-shifted takes, Qwen designs, real-teen clones (sound like children),
  Gemini (no 20-25 male; free tier 10/day). Never copy a real person's or another channel's voice. Never generate
  samples with the owner's keys/quota unless asked ("preview" = existing samples). Engine `gemini` (`"style"` =
  how to say it, "Say <style>: <text>" with a word-count guard so the style is never read aloud) exists but is unused.
- **Mouths (IFOLOGY style):** a mouth moves only on that character's own quoted line, with 4 shapes at about 12/s. During
  narration every mouth stays shut, the hero's too (the hero has no voice of their own; "You walk in..." is the narrator).
  The camera shows whoever is talking. `stagecheck` fails a mouth moving on words that aren't that character's.
- **Facing (owner 2026-12-07):** listeners face whoever is talking, and turn when the next person talks (the hero turns
  from the teacher to the friend). Someone walking in during a line turns to the speaker when they stop. `stagecheck`
  fails a still listener with their back to the speaker 0.5 s into a line (`"facingFree": true` on an actor opts out).
  Whoever someone is looking at walks past them -> they turn to keep facing them (blocking 'follow'), and a speaker
  facing away from the person they talk to (during the line + 1.5 s) fails `stagecheck` too (owner 2026-12-07).
- **Rooms must not look foggy (owner 2026-12-07):** dark enough low toon steps (the kit's), no strong screen glows, faint
  wall blotches only. `tools/room3d.mjs` fails a room whose darkest 5% is above 19% grey, whose range is flat or whose
  colours are washed out.
- **Sound = music + action sounds, no constant room tone (owner 2026-12-07):** like IFOLOGY / MikoIf (measured: neither
  runs an ambience bed; music sits ~14-20 dB under the voice, sound effects land on actions, an occasional beat of
  silence). The sound plan adds no bed unless a shot asks (`"bed": true` or a sound name) or the set is a storm;
  `"ambienceBeds": true` in the episode/brand brings them back. A scene bed stays 30+ dB under the voice.
  EXCEPTION, crowded places (owner 2026-12-07: "what kind of class is silent, where is the background noise"): a
  classroom / casino / restaurant / cafeteria / office shot with 2+ extras gets its crowd bed automatically
  (classroom: `class_murmur_bed`, a 40 s layered murmur), at `ambienceDb` -50 (owner 2026-12-07: -40 was "too low, almost not listenable" for a classroom; 2026-12-08: -30 "is loud, tone it down", -36 "slightly lower", -39 "tone it down more", -45 "tone down the murmur more", -50 "lower murmur too"). Heard, but well under the voice.
  `"bed": false` on a shot turns it off.
  PRIORITY (owner 2026-12-07: "the music should not overlap the murmur, prioritise the environment's background sound
  over music", then "when the environment noise is there, there's no need for music"): while any shot has a bed, the
  music is OFF, faded out before the bed starts and back in after it ends with ~1 s ramps (`bedMusicRamp`, mix config);
  beds less than 3 s apart count as one. The place's sound replaces the music; it never plays under it.
- **Captions ON in every video (owner 2026-12-07, "captions on every video?" -> "yes"):** `config/brand.json`
  `"captions": "auto"` burns line captions into every render (bottom centre; overlays keep clear of that strip).
  Separately, for the owner to check
  what is said when, `python tools/capcheck.py <episodeDir>` writes `final/<slug>.captions.mp4` (white = narrator,
  yellow + [name] = dialogue). Never upload that file.
  Re-measured with demucs stems over 10 videos / 6 channels (owner heard "a constant very low sound" in Miko): it is the
  MUSIC, under 89-100% of the runtime, ~20 dB under the voice (range 14.5-28), dark (little above 2 kHz); no channel
  has a noise bed. So music runs the whole chapter, levelled by its own loudness to `musicUnderVoiceDb` (25 since owner 2026-12-08: "make it only 1.5 louder" than the murmur, which sits ~31 dB under; ~6 dB = ~1.5x as loud) under the
  voice, a -10 dB shelf above 2 kHz, gentle ducking (ratio 2.5). `{"file", "vol"}` on the music overrides the level.
- **ONE background track per video, picked by the script's mood (owner 2026-12-07, corrected: "one video, one
  background music; different videos get music by what kind of script it is"; "when there is background noise, no need
  for music at that time"):** the music never changes mood inside a video. `scripts/musicplan.py` scores the whole
  script (keywords + actors' faces, each shot weighted by its length) over calm, quirky, tense, emotional, epic, and the
  top mood picks ONE track from `assets/music/moods/<mood>/` (else `_candidates/<mood>/`), seeded by the episode slug
  so different videos get different tracks. Pin it with `"mood": "tense"` on the episode. The track starts after its
  silent lead-in, loops with a 3 s crossfade if the video is longer, and is levelled to `musicUnderVoiceDb` (dark
  shelf, ducking; `musicDip` still works). NO music under environment beds: it fades out over 1 s and back after
  (see PRIORITY). `mix` logs the pick and writes `build/music.plan.json`; `meta` puts the track's credit line (from
  SOURCES.md / `CREDITS.json`) in `description.txt` (CC BY / BY-SA: required). `"music": {"file": ...}` forces a
  track; `"music": false` = no music; per-shot/chapter `"mood"` is ignored (one track per video).
- **A classroom has a class (owner 2026-12-07: "the desks are empty"; "students should face the board"):** a block
  with `"class": true` (or a number) seats generated students on the room's `seat_*` marks, sitting facing the board,
  drawn from BEHIND (v2 rig back view, `look: {back: true}`: hair over the head, plain back of the top, arms down),
  like Miko's back shots. They are extras: never in conversations, camera framing or the staging checks. The
  classroom has two-seat desks with their own chairs. SEATED LOOK (owner 2026-12-07, Miko frame "Last period on
  Friday" 7:09: "keep them facing the board, just make them look right, legs and all"): students FACE THE BOARD (never
  the camera), seen from straight behind; hips ON the seat (0.46 m = `seatPx` 130); the thighs go FORWARD under the
  desk, hidden by the body (owner 2026-12-07: thighs sticking out sideways looked "creepy and weird" - never draw
  them); only the two shins show under the seat, side by side, down to the floor, with shoe heels; arms bend forward at the
  sides (forearms on the desk, hands hidden by the body: a dangling hand read as a stray "round part"); heels small
  and dark, never white discs. The
  seat is in the plate (under them), only the backrest + back legs are an occluder. Only seats whose head is inside the
  room camera frame get a student (no stray hands at the edge). Before showing: crop one seated student and compare it
  with a Miko seated frame (`python tools/sbs.py out.jpg --ours ours.jpg --ref references/look/miko/<frame>.jpg --crop x,y,w,h`). SAMPLE: awaiting the owner's yes.
- **No flash frames (owner 2026-12-07: "flicker at 6 s"):** a cut followed by another cut sooner than 1.5 s is
  dropped (camplan 3b); `stagecheck` reads exact cut times from the camera keys, so a 2-frame shot can't hide
  between its 10/s samples.
- **The 3D classroom look is approved (owner 2026-12-07, after the fog fix)**, then made crisper the same day on the
  owner's word ("background too soft, slight shine"): dark solid ink outlines like the characters' ON FURNITURE ONLY
  (walls, wall strips, board frame, windows, ceiling lights keep the thin soft line: owner, black lines there "don't make sense"), no window glow,
  a light sharpen on the plate. Rooms keep no haze and no glow.
- **No static under the voice (owner 2026-12-07):** when a bed is used, an indoor place gets an indoor bed (3D rooms
  count as indoors, never the outdoor loop). Every bed is levelled by its own loudness (`ambienceDb`, default -52 dB). The mix step fails if
  the pauses between words hiss above -56 dB over 5 kHz. VS Code's player has no AAC audio, so judge sound in a real player.
- **Walk paths (owner 2026-12-07, "fix the walk paths"; stagecheck hidden/fgblock):** nobody walks in front of or
  behind the person talking or the shot's subject long enough to hide their face.
  - Doors: walking in/out keeps to the door's depth along the room first, then comes forward to the spot (reverse when
    leaving): `stagemap.door_route` front lane. No diagonals behind seated people or desks.
  - "behind X": upstage on X's back side, 0.17 room-width to the side so both faces read; the other side if a desk
    would hide them there.
  - Classroom: the door is upstage in the left wall (a back door `doorBack` exists too, but walking toward the camera
    makes a giant face: avoid it). The left side behind the desks is hidden by them: stand in the strip x 450-1400.
  - Crowded scenes (4+ people): plan a left-to-right line-up with about 200 px between people (use `SM.stand` to
    get screen x), entrances on the door side, and let a person move away (the teacher steps from the door) to free
    the doorway for the next one. Prefer explicit `{"mark": "centre", "du", "dw"}` spots over stacking relations.
- **Staging:** nobody walks on the spot; no unmotivated hands; nobody cut in half by the frame edge; if the narration
  says someone walks in, show them walking in through a door; no auto foreground blobs. Stage places as blocks
  (step 6), and `stagecheck` must pass.
- **Camera:** planned, calm, and motivated by the story (the conversation camera, step 6). No handheld shake and no random
  push-ins or zoom-outs.
- **The narration and the picture agree (step 5, owner 2026-12-07):** every action the narrator names ("walks in",
  "storms out", "turns around", "points at", "gasps", "whispers") happens on screen near those words. `timeline` adds
  the safe ones itself as block beats (turns, gestures, reaction faces; logged as "auto beat") and FAILS on the rest
  (entrances, exits, walks, a named person who is not in the scene) with the beat to add. `scripts/narrlint.py`;
  opt out per episode with `"narrationBeats": false` / `"narrationLint": false` (don't, without the owner's yes).
  A named exit is *seen*: the camera frames the leaver as they set off and holds while they walk out of the frame
  (it never follows them to the door), and the chapter runs on past the voice until the walk-out ends. Nobody placed
  by an entrance ("behind you") may stand inside a third person; `stagecheck` 'overlap' fails it (owner 2026-12-07).
- **Places are alive (owner 2026-12-07, preview1: "no background noise even though there is a crowd", "no movement in
  the corridor", "when laughing people no laughter"):** a shot with 2+ extras or 4+ people gets the murmur bed whatever
  the place is called; faces turn into sound (2+ people laughing = crowd laugh, one = a single laugh, 2+ shocked = a
  gasp; `scripts/soundplan.py` onsets); free people in a block chat in pairs or glance around on their own
  (`blocking.background_life`, `"life": false` to stop it); a shot that changes nothing for 3.5 s in the first 30 s
  (7 s later) is a retention warning to act on, not to read past.
- **Every action has its voice, every place its own crowd (owner 2026-12-07, preview2: "the auditorium laugh is not
  a crowd laugh", "falling doesn't have an action voice", "tun tun tun around the fall", "add more people and murmur
  like a real school corridor", "have all types of action voice in the skill so it doesn't take iterations"):**
  - Sound library `assets/sfx/` names say what they are: `voc_<kind>_<group>_<n>` (kinds oof, whoa, effort, strain,
    gasp, scream, laugh, giggle, chuckle, sigh, groan, pant, sob, cheer, hmm, huh, ugh, yawn; groups boy, girl, man,
    woman, kid), `crowd_<kind>_<n>` (laugh_big = a seated audience, laugh_group = a few teens laughing AT someone,
    ooh, gasp, scream_panic, cheer, applause, boo, aww, murmur_worried) and `bed_<place>` (auditorium,
    school_corridor, classroom, canteen, gym, office, cafe, restaurant, party_indoor, hospital, mall, street_day,
    park_day, stadium...). Real recordings first; a missing age group is derived from an adult take by a RESAMPLE
    pitch-up (+3 st boy from man, +2 girl from woman; never rubberband: it warbles). Sources and credits:
    `assets/sfx/SOURCES.txt`. The library (141 files, 2026-12-07) is imported with
    `python -I scripts/import_sfxlib.py <dir with manifest.json>`: vocals and crowd reactions are levelled to -20 LUFS
    and capped at 6 s, and a source quieter than -40 LUFS (a bed: -45) is skipped (levelling it brings up hiss). To
    add sounds, write a manifest the same way; do not re-source what is there. Known gaps: no real teen-boy voice (the
    boy takes are derived), no kids' "ooooh", and `crowd_murmur_worried` is a generic murmur.
  - A teen falls back to an adult take before a child's (boy: boy, man, any, kid), never to a little kid's voice.
  - A hand-written cue wins over an auto cue of the same family within 1.5 s (a background locker right after the
    story's latch is a double). A voice may land on an impact (the oof with the thud); other cues keep 0.18 s apart.
  - Every cast member has `"group"` (boy/girl/man/woman/kid; the episode's `"heroGroup"` for "you"). Poses voice
    themselves: fall/fallFwd -> "whoa" as they go and "oof" when they land (with the thud; the landing is the next
    lie key within 2 s, even past a neutral key a fall's "for" leaves), strain -> a held strain,
    power/punch/push/throw/lift/jump -> an effort grunt, one person laughing -> their own laugh. A hand-written cue can
    ask for a voice: `{"voc": "gasp", "who": "priya", "at": ...}` or `{"voc": "crowd_scream_panic", ...}`.
  - Laughs: people joining in within 0.6 s of each other are ONE laugh; a seated audience gets `crowd_laugh_big`,
    anyone else `crowd_laugh_group`; the laugh runs as long as their faces laugh (it carries over a cut; never cut at
    the shot end).
  - A cue belongs to the shot it happens in: a person's track carries on into the next shot, and only a riser may
    start before its shot (preview2 played every fall, laugh and step twice at the cut). The same sound family never
    lands twice within 0.25 s anywhere in the chapter.
  - Footsteps: ONE walker per shot (the hero first), uneven (0.44-0.52 s, +-30 ms), at varying level and softer
    under a crowd bed; background people make no steps (two walkers in lockstep read as "tun tun tun").
  - Beds: one continuous bed per run of shots in the same place (it used to restart from 0 and fade out at every cut),
    level measured per file (gain cap 6; the old cap 1.5 left a quiet murmur 13 dB under its -30 dB target: "no
    buzzing murmur"). A crowded place uses its own `bed_<place>`.
    Every bed goes through `BED_LP` (3 x lowpass 3500 Hz) before the mix: the auditorium walla hissed at -50.7 dB over
    5 kHz (limit -60); softened it measures -61.7 at full volume. `bed_hf()` checks a bed the same way.
  - `"crowd": {"pairs": 3, "solo": ["locker", "phone", "wait"], "arrive": 2, "leave": 1, "react": [{"at": ...,
    "turn": "you", "face": "laugh", "for": 2}]}` on a block fills the place with people who have a reason to be
    there (`unbound.crowd_extras`): friends chatting in pairs along the walls (the middle lane stays free for
    walking), someone at a locker bank opening it, rummaging, shutting it (latch on the shut, every 8-12 s), someone
    on a phone, people arriving / heading out through a door. Never in front of a story person (the hero, anyone with
    a voice or a move/pose), at most half-hidden behind one, doorways clear, mouths shut, no vocals or steps.
    A crowded place (corridor, canteen, hall foyer, playground) always gets a crowd.
  - (Superseded 2026-12-09: anyone may be cut by the frame edge, framing.) **Nobody half-cropped applies to extras too (2026-12-08, full-video QA: a background kid cut in half at the frame
    edge in c04):** crowd extras never stand in the front band (depth > 0.7 of the floor, right by the camera), and
    the planned camera (`camplan._slide_extras`) slides sideways, or widens at most ~25%, so a still-standing extra is
    fully in or fully out of every framed shot; decided once per camera segment (per-frame decisions shook the camera).
  - An `fx` starburst (`impact`, ...) without `x`/`y` is drawn at the frame corner and logs `translate(undefined ...)`:
    always give it the stage position of what breaks. A render log with `[console] Error` is a failed render.
- **The picture always moves (owner 2026-12-07: "is the pace slow? compare to Miko"):** measured on 3 Miko videos:
  166-188 wpm (ours 174: same), a cut about every 3 s, the whole picture moving 75-91% of the time (slow push /
  drift), never still for more than 2 s; preview2 was still in 41% of its seconds (9 s at most). So every planned
  shot drifts (`camplan`): a framed shot slowly pulls OUT (a push-in cropped a person at the edge), the wide room
  view pushes in and slides sideways, alternating shot to shot (~0.9 %/s, 4 % at most; `"drift": false` holds).
  Shots longer than ~4.5 s get split on the narration's next beat.
- **Voices can be aged without processing (owner 2026-12-07: "modulate the voice to make a teenager", then on the
  pitch-shifted samples: "in all the voices there is some vibration"):** a pitch shifter after the TTS (rubberband;
  any phase-vocoder / WSOLA shift) adds a warble: don't. Make a younger voice INSIDE the TTS instead: a Kokoro blend
  (`"voice": "am_puck,am_puck,af_sky"` = 2/3 + 1/3, averaged voice styles) or Edge's own pitch (`"pitch": "+20Hz"`).
  `"semitones"` still exists for emergencies only. Samples for the owner: `references/voice_samples/pike/clean/`.
- **Touch needs reach (owner 2026-12-07: "he is too far ... putting the leg out doesn't make sense"):** a beat with
  `"contact": "<who>"` (trip, push, hand on a shoulder) fails the timeline unless the two are within reach; walk them
  together first. Pose `trip` = a foot stuck out, arms crossed (the v2 rig keeps its leg angle: the clean build used to
  shrink it to a third and the bully read as shoving with his hand). Time an action on its WORDS: the victim walks into
  the foot as it comes out and goes over on "slides out", landing on "floor" (a `fall` with `for` straight into `lie`
  has no stand-up frame; the thud is on the landing). Don't leave someone standing next to an outstretched foot.
  A trip pitches FORWARD: `fallFwd` → `lieFwd` (`fall`/`lie` go over backwards). Stage it so nobody crosses anybody:
  the victim comes down the room past the tripper's side, facing away from him (`"facing"` on the move), the foot
  goes out across the path, the body lands away from the tripper. Put `contact` on the victim's fall beat (the moment
  of contact). A pose beat during a walk is not undone by the walk's arrival: they slide on in that pose. Bring the
  bully IN (enter through a door) rather than parking him in front of the hero in the shots about the hero.
- **The hook (owner 2026-12-07: "the starting intro is too bland"; "is the hook strong and eye-catching?"):** the first
  sentence states the premise, and something HAPPENS on screen in the first 5 s (a cut, a move, a pose, an effect),
  never a still of the aftermath (`timeline` warns: `hook_event_lint`). Show cause before effect (the rig creaks over
  Priya, THEN it falls). Tools: `{pause 1.4}` in the narration = that much silence in the voice track (a crash, a held
  beat; `fit` keeps it); an `"at"` ending in `>` (`"save Priya >"`) = just after those words end, to cut INTO the pause.
- **On-screen text adds meaning (owner 2026-12-07 on "random 144 laugh text"):** a number the viewer cannot place yet
  reads as random. `timeline` warns when a headline / big / title text repeats the narration word for word. The
  strength meter is a blue corner HUD counter (`counter` with `prefix` "×", `decimals` 2), carried shot to shot; a
  counter that does not change makes no sound. An overlay's `until` is its end (a counter's `dur` is only its count-up
  time: preview2's HUD flashed for 0.6 s after each cut and vanished).
- **Camera on objects and lying people (2026-12-07):** `"camera": {"item": "rig", "with": ["priya"]}` frames a set
  object of a 3D room (a `k.furniture` id) plus the people named, and takes in anyone it would half-cut. Background
  extras never steer the camera. Someone lying down is framed a body length wide, and never turns to face a speaker.
- **A cue after its shot never plays (2026-12-07):** `timeline` fails an overlay / fx / sfx / prop whose `"at"` falls
  after the end of its shot (a fact card was lost that way); put it on the shot that is up then.
- **Same place, same moment = a cut (2026-12-07):** a change of set gets a scene transition by itself; a set variant
  of the same room in the same moment (`@hall_up` → `@hall`, the rig before / after it falls) needs
  `"transition": "cut"`, or the "photo" transition shows the BEFORE picture for 0.6 s after the crash.
- **The pipeline never makes thumbnails** (the owner makes them). Captions are burned in (see Captions above).
- **Assets:** take them from the web and from `../reference/` repos. No licence checks; still credit CC-BY music.
- **New looks** (a design, a set, a character, a voice) are shown to the owner as samples and locked only after a yes.
- Before showing any video: run `stagecheck`, make a contact sheet of the whole video (a frame every 2 s, tiles 480 px
  wide, readable), and check it against these rules; stage with `storyboard` stills BEFORE a full render; read each
  shot's sound cues (crowd = bed, every laugh / crash / fall has a sound) and act on every retention warning. Passing
  the checks is not done (owner 2026-12-07: "how did we miss this"; "don't rush anything"). `"at"` anchors take the
  FIRST match: use distinctive words ("the floor" hit "lift sixty kilos off the floor").
- Before showing any new look, crop-compare it with Miko: find a Miko frame in `references/look/miko*/`, then
  `python tools/sbs.py out.jpg --ours <our frame> --ref <miko frame> [--crop x,y,w,h]` (all 480 px tall, labelled
  OURS / REF) and Read the sheet.

Everything is drawn by a **fixed engine** (`engine/`). Per video you only write **data**: a script and a
shot list in `episodes/<slug>/episode.json`. Never write new drawing code for an episode; that is what keeps
each video cheap and the look consistent. (If the engine truly lacks something, add it to the engine once,
generically, and reuse it forever.)

Paths below are relative to the skill folder (the folder holding this file). Run commands from there.

## Look: VIVID CARTOON after TOI (owner 2026-12-23, LOCKED: "yes make vivid live")
Replaces the violet/pastel/dusky colours, light and film finish of the Miko look (2026-12-11) for new videos. Why: next to TOI and Miko our videos read "old and dull" (owner); measured: half our picture dark and plum/mauve, theirs light cream/white/wood with clean green, blue, orange. Bright even daylight with light shadows, everyday cartoon paints, no grain / room ink / violet wash / dark edges / haze, little glow, people in their own clean colours. Details and file list: SKILL.md "Look: VIVID CARTOON". Old look kept in `build/bk_vivid_23dec/`.

## On-screen overlays: timer, punch bubble, headline, day stamp (LOCKED: owner 2026-12-07 "overlays ok, use all 4")
Use them where the story calls for them (a countdown, a short punchy line, a key number, a time jump). Rules: one at a
time, about 3 s max, never narration sentences (the captions already carry them), keep the bottom-centre strip clear (captions sit there).
Specs: `references/overlay-research.md` section 2, items 1-4. Code: `engine/lib/overlays.js` (`O.timer`, `O.headline`,
`O.daystamp`, `O.later`, `punchBubble`); font Poppins Black (`engine/fonts/Heavy.ttf`, `--ub-heavy`). Each gets an
automatic sound (`scripts/soundplan.py` OVER: timer pop + a soft tick a second, headline tap, daystamp/later whoosh,
punch bubble pop). Sample video: `episodes/sample-overlays`. Put them in a shot's `overlays` / `bubbles` with `"at"`:
- `{"type": "timer", "from": 40, "to": 37, "at": "forty seconds"}`: dark pill top-left, clock, pink glow; counts down
  (or up when to > from), digit bump each tick, red pulse when 5 s or less is left (`warnAt`), out 0.9 s after the end.
  Options `x`/`y` (pill top-left), `color`, `icon: "none"`, `rate`, `dur`.
- `{"on": "teacher", "text": "Rematch?", "style": "punch", "at": "Rematch", "dur": 2}` in `bubbles`: white bubble
  ABOVE the speaker's head, Poppins Black, whole word at once, short tail aimed at the mouth, pop with overshoot.
  1-4 words. `side: 1|-1`, `size` override. Without `style` the old bubble is unchanged (typewriter, body font).
- `{"type": "headline", "text": "94 CALLS", "accent": "94", "at": "ninety-four calls"}`: top centre, max 3 words,
  white + dark outline + hard shadow, accent word yellow, words slam in. It moves off a head below it by itself.
  Options `quote: true`, `tilt: true`, `y`, `x`, `size`, `dur` (2.6).
- `{"type": "daystamp", "day": 3, "from": 2, "of": 8, "at": "day three"}`: Miko "DAY 22" panel bottom-left; the number
  rolls from `from`, the pink marker slides along the dotted track (`of` = days on the track). `label` (default DAY).
- `{"type": "later", "text": "3 HOURS LATER", "at": "Three hours later"}` (or daystamp `"variant": "later"`): dims the
  frame, big centred card, optional yellow `sub`.
Rules: one at a time (the timer may stay up), never a sentence the narrator says, nothing in the bottom-centre strip.

## Read before working
- `references/episode-format.md`: the episode.json format (every field). **Read before writing shots.**
- `references/script-formula.md`: how an Unbound story is structured, paced and titled. **Read before writing a script.**
  Every story is its own experiment (owner): the chapter map, spine and Toolbox are options to pick per story, not a
  fixed template; only the guards are fixed.
- `references/series-log.md`: one row per finished video. Read the last 3 rows before writing; add a row at delivery.
- `references/directing.md`: camera, staging, pacing and the storyboard review checklist. **Read before writing shots.**
- `references/setup.md`: first-time install on the user's computer; voice and music options.
- `references/youtube-checklist.md`: policy, disclosure and upload checklist. Read at delivery.
- `python scripts/unbound.py vocab` prints every name the engine knows (sets, poses, faces, props, fx,
  overlays, camera frames and moves, hair, outfits). Use only these names.

## Workflow
The workflow is SKILL.md (pipeline 2 order + the gates; pipeline 3 shot cards). The old 11-step list that stood here
contradicted it and was moved to references/archive/old-workflow-2026-12-08.md (workflow review 2026-12-09).

## Rules that protect the channel
- Every video is a new story with its own sets, cast, events and facts. Never reuse a script structure
  beat-for-beat or re-skin a previous episode; YouTube demonetises templated, repetitive channels.
- Facts must be true and sourced in `sources`. Label dramatised parts as the story, not as fact.
- Real people: only historical/public figures, drawn as respectful caricatures from their known look
  (era clothes, hair, beard). No real photos, no living private individuals, no putting invented words in a
  real person's mouth as if they were a quote; speech bubbles for real people must be clearly dramatised.
- No copyrighted characters (anime, games, films) in any form.
- Keep secrets in `.env`; never print or commit keys.

## Cost and speed
- Claude's work per video is the script plus the shot list (data). Don't Read large build files back; use
  `validate`, `timeline` and the storyboard sheets instead.
- Rendering is local and free: ~8–15 min for 10 minutes of video on a typical laptop (`--workers` = CPU cores / 2).
- `render --preview` makes a half-size draft quickly when the user wants to see motion before the final.

## Characters in the Miko look (2026-12-12, LOCKED: owner "lock it for now")
Owner: "keep my designs but make them look crispier and colours like Miko". Same designs, every rig; only in episodes with style.look = "miko":
- outlines 30% thinner and plum-navy (#2b2238) instead of near-black;
- each character takes the room's light: tint from the room picture's mid-tones (scripts/unbound.py char_tone -> set.charTone), slightly muted, a little darker at night;
- soft shade on the side away from the room's main light, a light edge on the lit side (outline stays dark), a soft pale glow around the body;
- film grain at most 1.5 (was 4) so lines stay crisp.
- checked against Miko the same day (owner "yes do it in builder"): clothes pastel (saturation 0.62 + a little white), skin keeps its own colour (room tint only 15%), glow thin grey-white (capped on close shots), night = dark warm violet tint, never cold blue.
- deeper colours + NO glow round the body (owner 2026-12-12, after the side-by-side clip: "ours are paler", "glow covering whole body"; Miko has none): saturation 0.95, white lift 2%, day brightness 0.9, outer glow removed (the thin light edge inside the lit side stays, softer) (`mikoLook` in `engine/lib/character.js`); check: `review/house_style_2026-12-11/chars_deeper_miko_before_after.png`.
- COOLER WHOLE PICTURE (owner 2026-12-12, "miko colours are cooler ... not only characters, surroundings too"; LOCKED: owner "lock it for now"): after the violet soft-light grade every Miko-look shot gets a lilac-violet colour layer (`#8f86c9`, colour blend 16%, style `cool` 0..1 or false) + a light lavender multiply 10%; the warm sepia is dropped from the Miko picture filter; characters lean cool violet (60% `#9a92c8`, 40% the room). Rooms and characters together, done at render time (no room rebuild). `engine/player.js`, `engine/lib/character.js mikoLook`; check `review/house_style_2026-12-11/cooler_miko_before_after.jpg` (measured: our room shots went from clearly warm to near Miko’s near-neutral).
Builder: engine/lib/character.js mikoLook/mikoLines, engine/player.js (applied per actor). Review: review/house_style_2026-12-11/chars_*_before_after.jpg

## Character movement in the Miko look (2026-12-12, LOCKED: owner "lock it for now")
Studied all 18 Miko clips (review/house_style_2026-12-11/motion_*.jpg). Owner: "yes do it in builder". Only for style.look = "miko":
- characters drawn every frame (no on-twos);
- a pose change takes 0.5 s with a soft start and stop (no wind-up, no overshoot snap), then the pose HOLDS;
- undirected idle gestures only every 5.5-6.5 s (was 2.5-3.5 s); holds stay alive with breath, blinks, eye glances, slow sway;
- the body dips and the head tilts while a move travels; talking hands calmer, more head movement;
- the final video mixes each frame with the one before (tmix 1:2): fast moves blur a little, slow ones stay sharp.
Builder: engine/lib/character.js (softCurve, ctx.miko), engine/player.js (ctx.miko, no onTwos), scripts/unbound.py cmd_assemble (tmix). Test: review/house_style_2026-12-11/movement_old_vs_new.mp4

## Mike's outfit (owner 2026-12-12, chosen from option sheets: "5" + legs "b")
Black hoodie `#1f2026` with an orange broken-chain U on the chest (channel Unbound; builder option `chestMark: {letter, style: big|small|badge|shackle, color}`), orange cuffs `#f08a3c`, cream hood strings; dark blue jeans `#2f3f5e`; black trainers, cream sole, orange stripe. Set in `episodes/what-if-weakest-secretly-strongest/episode.json` cast `pike`. Builder changes the same day, for every character: `chestMark` and `hoodBlock` (colour-block hoodie) options; trouser legs end inside the shoe (no round leg end under the shoe). Sheets: `review/house_style_2026-12-11/mike_outfit_options_2.jpg`, `mike_outfit5_legs.jpg`. Ghost look (owner: hood option "c"): `looks.ghost = {hoodUp: "shadow"}` = hood up, pulled low, upper face in deep shadow. Builder option `hoodUp: loose | low | shadow | mask` for any hoodie; the hood narrows into the hoodie neck (owner: "not attached, too wide at the neck, looks like a cap"). Sheet `review/house_style_2026-12-11/mike_hood_up_options.jpg`.
Side cast of what-if-weakest-secretly-strongest (owner 2026-12-12 "1121" from `review/house_style_2026-12-11/side_cast_options.jpg`): Mr Doyle = option 1 (grey buzz cut, stubble, navy track jacket with white stripes, grey trousers); Jace = option 1 (bigger build, blond buzz cut, red track jacket with stripes, jeans; no U on anyone but Mike); Nia = option 2 (ponytail, teal overshirt over a white top, black trousers); Ms Rook = option 1 (bun, glasses, dark suit). Set in the episode cast. Ms Rook voice = ElevenLabs "Alice" (Xb7hH8MSUJpSbSDYk0k2, brand voice key woman_f1), owner "just use any voice from elevenlabs".

- **Builder speed + new-place notes (2026-12-12, owner "why is it taking so long").** `tools/room3d.mjs` draws with the
  laptop's graphics chip (`ROOM_GPU=0` = old SwiftShader software drawing); `miko.grade` works each distinct colour out once
  per room and reuses it (same picture: kitchen test differs only by run-to-run shading noise, mean 0.3/255). A room build
  went from ~4 min to ~1 min. The 10 places not needed for weakest wait in `_archive/bak/rebuild_later_20261212.sh`.
  Render page: soft see-through meshes (transparent + depthWrite false: smoke, glows, haze cards) get no outline.
  `miko.sideWindows`: a solid doorway to the outside marked `userData.window` counts as the window (no glass window added).
  `miko.openSky` takes `groundY`. **An indoor day place with all-grey paint and no lamps goes one flat grey-mauve** (the
  house light indoors is the window beam + a weak sky light; the grade then stretches a dark, colourless picture): give a
  new place real paint colours and switch its ceiling lights on as lights (school stairs fix, `rooms/school_stairs.js`).

- **Miko comparison fixes, in the builder for every place (owner 2026-12-12 "fix all of this in builder ... it should not make these three mistakes again"):**
  1. *Houses:* every row of houses comes from `miko.terrace` - now any direction (`ry`) and on hills (`ground(x,z)`: each house steps to its own height on a brick plinth). Hand-built house boxes are not allowed.
  2. *Cars:* every car comes from `miko.car` (the rounded Miko small car: one smooth body, glass side windows, round lamps, light hubcaps). `_weakest_util.car` and street.js use it.
  3. *Daytime outdoor colour:* outdoors by day the pastel step softens colours only 12% and keeps their hue, the sun is soft warm `#ffe6c4` (not orange), greens get no violet shadow cast, and the colour cap is 0.085. Measured against Miko's day streets: grass and trees stay green, brick stays red. Indoors and night are unchanged.
  - *Guard:* `tools/room3d.mjs` prints `FAIL shared pieces` before building any place that writes about houses or a car but builds its own (places built on another place, like garage_street on street, are fine). Still flagged, left as they are: garden.js (approved) and car.js (smarter-every-day).
- **Floating check knows slopes (2026-12-12):** render.html's structure check counts a piece as standing if any surface (sloped road, bank, field plane) is right under its base: 15 cm above it to 9 cm below. Tiny unlit glowing bits (sparks, embers, under 12 cm) are effects and are skipped. Big things people must not walk through (walls under stairs, banks, school blocks, trees, debris on a road) are built with `k.furniture(id, { occlude: false }, ...)`.

## Drop step for loose things (owner 2026-12-13 "yes do it")
Heights of loose things (bins, bags, balls, boxes on the ground, a step or a table) are never worked out by hand: give the
piece `k.furniture(id, { settle: true }, ...)` and a rough height a little above its surface. After the whole place is
built, the builder drops it onto whatever is under it (slope, step, table) or lifts it out if sunk. Things that hang or
are fixed (railings, bars, bunting, wall bikes) must be visibly attached: a cord, hook, bracket or rail they touch.

## Planted clues stay hidden (owner 2026-12-13)
When a shot plants a clue for a later reveal (someone watching, an object in the room), it must not draw attention:
the clue blends in (same size, colour, blur as the people/things around it), the camera stays on the main action and
never points, pushes or holds on it, no extra light, sound or move on it. A careful viewer can find it on a rewatch.
- **Haze off in what-if-crush-secret-villain, and no empty places (owner 2026-12-20).** Haze: that episode only (`style.haze: false`). Full places: every episode, see "Places that are full, and haze" in `references/full-3d.md`.
