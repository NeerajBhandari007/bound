# Full 3D: the kit, the commands, the web finds (owner 2026-12-15)

New videos are full 3D: people, rooms and props. Everything for it is in `kit3d/`. Old 2D episodes stay as they are.

**Everything is 3D:** every person of every cast, dogs, every prop, our rooms, faces, talking mouths, moves, touches, small life.
**A whole episode in 3D = one setting:** `"style": {"people": "3d", ...}` in `episode.json`. Then `timeline`, `board`, `seams`, `render --preview`, `draft`, `render`, `shorts`, `thumb` and `tools/peek.py` all draw it in 3D (`engine/render.mjs` hands over to `kit3d/chapter.mjs`). A shot without a 3D room is still drawn in 2D and named in the log.
Night rooms draw right (night kitchen checked); a person's own night shading is not tuned yet.

## Add something new: what to write, what to run, what to look at
The 2D drawing and the 3D body read the SAME settings, so nothing is designed twice. Always LOOK at the sheet; the owner says yes to a new or changed character before a video uses it.

| New | Write | Run | Look at |
|---|---|---|---|
| Character | only settings in the episode's `cast` (hair, outfit2, colours, dims, things worn) | `node kit3d/castsheet.mjs <episode.json> build/cs --only <name>` (`--sit` = seated) | front, side, back |
| Hair style | one line in `HAIR` in `kit3d/hair3d.js` (a missing one is named by castsheet) | castsheet | the hair line, cheeks free |
| Outfit, pattern, badge | its 2D drawing in `engine/lib/character_extra.js`, then `python -I kit3d/build_outfit.py` (faces: `build_face.py`) | castsheet | front and back |
| A thing worn (hat, bag, bandage) | one line in `EXTRAS` in `kit3d/person3d.js` | castsheet | all three sides |
| Dog | settings: coat, coat2, muzzle, ear flop/fold/up, patch, collar, size, old; poses in `kit3d/dog3d.js` | `castsheet.mjs build/dogs.json build/cs_dog` | standing, sitting, running |
| Prop | its 2D drawing in `engine/lib/props.js` + ONE word in `KIND` in `kit3d/prop3d.js`: round, puffy, box, flat, slab (nothing written), air (not a thing: smoke, a question mark) | `node kit3d/propsheet.mjs build/ps --only <name>` | front and turned |
| A handle or grip | one point in `GRIP` in `kit3d/prop3d.js` (only things with a handle; sheets are held by their edge by themselves) | `chapter.mjs <timeline> --stills ...` | the hand on it |
| A ready-made 3D piece instead | `props.py find / add`, one line in `GLB` in `kit3d/things.js` | `props.py look` | size |
| Touch between two people | one line in `TOUCH` in `kit3d/contacts.js` | `testtouch.mjs` | every touch |
| A movement (climb, fall, dance, a sport) | nothing: `python kit3d/getmove.py "<words>"` searches our names, 260 library clips and 2,500 recorded moves; then `--take <number or clip> --as <name>` (one line in `assets/library/moves3d/actions.json`) | it draws its own sheet, or `posesheet.py <out> --actions --only <name> --span 4` | feet on the floor, face to be seen, no arm through the body |
| A scene effect | one function in `kit3d/fxscene.js` + one line under `effects` in `actions.json` | `posesheet.py <out> --fx3` | five moments of it |

How a prop becomes solid: the outline of its drawing is blown up the way its KIND says, the drawing is laid on it, the drawn outline is painted away (the 3D line goes round it by itself). A line thicker than an outline with no fill is a part (a cup's handle).
Writing on a held thing is never mirrored. A sheet in a raised hand stands on the hand, in a hanging hand it hangs down, in two hands it is held at both sides.

## Action scenes: fights, powers, anything (owner 2026-12-15: "they should be easily built from the builder")
- **In a stage file:** `from presets import act`; `b, cam = act('kick', 'pike', 'kofi', at='He kicks him', end='down')`. Kinds: punch, jab, hook, kick, sword, smash, stab, blast (charges first), throwAt, dodge, block, faceOff, powerUp, heroLanding. `end`: 'down' = thrown on his back, 'up' = gets up again.
- **By hand:** any name under `actions` in `actions.json` is a pose (`"pose": "roll"`); a library clip works as it is (`"pose": "kaykit/Throw"`). A blow also needs `"contact": "<who>"`.
- **What comes by itself, never staged:** the whoosh, star, dust, floor ring and small camera kick; the one who is hit gives way at the moment it arrives (a bolt needs its time); he turns straight to the one he hits, and steps up to him on his own feet when there is time. If not, the timeline says where to stand him. Sounds come from the same line, timed to the hit; the owner still hears every new sound first.
- **Scene effects** (shot `fx`): explosion, fire, lightning, electric, splash, shield, portal, ice, shockwave, whirlwind, laser, teleport, groundCrack, steam, bubbles. `{"type": "fire", "t": 1.2, "on": "<person or thing>"}` or `x`, `y`; also `to`, `size`, `color`, `dur` / `until`, `h`. Laser from the eyes: `"from": "eyes"`.
- A 2D episode that uses one of these names gets a clear error from `validate`. Effects are worked out from the time alone (any frame is right by itself), so nothing with a running state goes in (three.quarks was left out for that).
- Our head is big: the back bends less than in the library and the head stays up; hands-and-knees moves need `"look": true`. Held long things follow the forearm in every action.
- A soft-shadow trap: with VSM shadows a thing that receives shadow also casts it; switch both off.

## Commands (run from `unbound-video/`)
| Step | Command |
|---|---|
| What prop is there | `python -I kit3d/props.py find "desk lamp"` (our library, then Polyfork, then Sozai; pictures in `build/props_find.jpg`) |
| Take one | `python -I kit3d/props.py add <id> <name>` (writes its source and any credit to `assets/library/props3d/SOURCES.txt`) |
| Nothing fits | write a `.sculta` file in `kit3d/src/`, then `python -I kit3d/props.py make <file> <name>` (angles in sin/cos are radians) |
| See it in our look | `python -I kit3d/props.py look <name> <name> ...` gives `build/props_look.png` and prints real sizes |
| Mouth times of a voice line | `python -I kit3d/lips.py <line.wav>` gives `<line>.lips.json` (cached) |
| Stills of a scene | `node kit3d/run.mjs --page <scene.html> --stills 10,60,120 --out <dir>` |
| The finished clip | `node kit3d/run.mjs --page <scene.html> --video <out.mp4> [--audio <voice.wav>]` (about 0.25 s a frame) |
| After a change to the 2D face code or Mike's source | `python -I kit3d/build_face.py`, `python -I kit3d/build_mike.py` |

## A new room: a short list, never coordinates (owner 2026-12-15: "how can we make our room builder faster")
1. `python -I kit3d/props.py kits` shows the themed furniture sets (hospital, office, university, airport, modern-restaurant-cafe, research-lab ...); `kits hospital` lists one set. One set = furniture that matches.
2. `props.py add <id> <name> <id> <name> ...` fetches what the room needs (only that, not whole sets) and measures it. A piece lying sideways or the wrong size: `props.py set <name> turn=90 h=0.5 seat=0.45`, once for every room.
3. Write `kit3d/rooms/<name>.js`: `export default plan({ place: 'hospital', size, door, put: [{ p: 'hospital_bed', wall: 'back', n: 3 }, { p: 'bedside_locker', by: 'hospital_bed', side: 'left' }, ...] })`. All the words are at the top of `kit3d/roomplan.js`; examples `rooms/`: ward, cafe, classroom, bedroom, bathroom. Desks in rows facing a board: `facing: 'back'`, then the chairs `front:` of them.
4. `node kit3d/run.mjs --page kit3d/examples/look_room.html --q "room=plan/<name>" --stills 0,1 --out build/room_<name>`: the room's view and one from above, with Mike for size. What does not fit is named in plain words.
5. The owner sees a new room before it is used (owner-confirms-designs). In a scene: `openRoom('plan/<name>')`.

The planner keeps the door and the window free, stops overlaps, gives every piece a standing spot in front of it (a mark with its name) and its seat height. **`place` gives the room Miko's colours and light by itself** (owner 2026-12-15 "switch to miko colours"): home, cafe, school, office, hospital, bedroom, bathroom. Leave `walls` / `floor` out unless the story needs another colour. A new kind of place = one line in `KIND` in `roomplan.js`, matched to a real Miko frame (brightness and average colour, not by eye only). `time: 'night'` hangs lamps over the tables (ceiling panels in school / office / hospital); `time: 'any'` = no window.
Computer time, fetching included: ward 46 s with its fixes, cafe 23 s at the first try (writing the list not counted). A hand-built room is 65-145 lines of boxes; these are about 20.
The room picture builder (`tools/room3d.mjs`) reads these rooms too (since 2026-12-16). `"movable": true` on a piece in `place` = it can slide, fall or be lifted in a scene. Rooms with one flat floor only: no streets, stairs or slopes (those stay hand-built with the kit).

## Missing pieces: build them all at once, show them on one sheet (owner 2026-12-16)
- **Order:** show tables of ALL chapters → gate 2 names what is missing → build everything → `python kit3d/piecesheet.py <episode> <tests.json> <out>` draws every piece in its real room with a line under it → the owner says yes → stage.
- **A movement: a recording first, a hand-made pose last.** `getmove.py "<words>"`, then GitHub and the web (the owner's standing yes for 3D motion, action and placement). Hand-made standing poses look stiff: the knees do not bend, because the standing step keeps the legs straight. One recording gives several moves: `cut`, `speed` (slower = heavier, more careful) and `"end": "stay"`. `heavy` and `setDown` are the same recorded squat.
- **Up a wall:** `"wall": 2` on any running clip = two steps up the wall he faces, then pulled flat on his back (`pull` = seconds of the fall). Stand him half a metre from the wall.
- **A piece of a room that moves by itself** (a frame that sways, falls, bends): in the room `k.motion(id, { fall: (tl, p) => ... }, rest, grip)`; in the shot a prop `{type: "sprite", of: id, anim: "fall"}` with the set's `hide: [id]`. Look at it: `node kit3d/motionsheet.mjs <room> <out> <list.json>`. A hand that stays on it: actor key `gripOn: {of, t, until, hands}`.
- **Heavy things look heavy (owner 2026-12-16, the steel frame):** thick bars, solid plates inside, bolted blocks where beams meet, thick cables; thin open lattice reads as light. Keep lamps and edges away from where a hand goes.
- **A hand that holds something up:** `gripOn` uses the arm the move itself raises; the shoulder goes up and the arm draws a little longer by itself (`stretch()` in people.js). Straight up, a grown Mike's fist ends at 1.58 m: put the thing at 1.75 m at most, or ask for the gap in the report.
- **Grey sides** are the rim of the hair itself (`greyRim` in hair3d.js), for every style; never a separate pad.
- **Breaking:** prop `anim: "break"`, `breakAt` seconds. A 3D thing becomes its `broken_<name>` twin from `assets/library/props3d`; the phone cracks. In a hand: `holds` with the broken one from that moment (phone: `crackAt`).
- **A pointing finger** is on every body (`pointer()` in person3d.js), out only in `shush` and `pressButton`. Another pointing pose = its name in people.js beside those two.
- **Screens:** overlays `stream` (live comments, a word that floods and flips, hearts), `subscribe`, `channel`, `choice`. A thing worn for one shot (a plaster leg) is a look: `looks: {cast: {legCast: true}}`.

## A scene is a page
Start from `kit3d/examples/talk.html` (shortest whole scene) or `examples/home.html` (walk in, sit, talk, take a mug). Never rebuild these parts by hand:
- `stage3d.js` `openRoom(name)`: any room in `locations/w3d/rooms/`, with the house light, colours and lines. `without: [ids]` takes out a room piece that a ready-made prop replaces.
- `mike3d.js` `makeMike()`. Look, hair and height are locked.
- `moves.js`: `loadMoves`, `frameAt`, `blend`, `applyMove`, `groundSpeed` (walk speed that keeps the feet still), `reach` (the hand goes to an exact spot). 46 moves in `assets/library/moves3d/quaternius.glb`; `examples/moves_sheet.html` shows any of them.
- `face2d.js` `Faces`: the 2D face itself, 24 expressions and 4 talking mouths. Locked (owner 2026-12-15: "faces are fine"). `sad` has half-shut eyes and reads sleepy on a pleading line: use `scared` there.
- `life.js`: blinks, eye darts of a listener, small nods on stressed words, how early to turn or reach.
- `props.js` `loadProp(url, { h: metres })`.

Measured 2026-12-15 with Mike standing in 8 existing rooms (bedroom, kitchen, classroom, living room, gym, corridor, canteen, street): opens in 2-3 s, 0.11-0.17 s a frame before saving; the street's 2,225 pieces cost no more than a bedroom (`bakeStatic`). A 3D scene needs no `room3d.mjs` plate build. Rooms made with the Miko room kit (`recipe = 'miko'`) were styled twice in the first version and came out violet: fixed in `stage3d.js` the same day and compared with the approved pictures (kitchen, living room, classroom, night kitchen, bedroom). The corridor's shadow blob on the floor is in its approved picture too.

## Rules learned (each one cost a fix)
- Props go into the scene BEFORE `st.ready()`, or they miss our colours and lines.
- A new move library: measure how far its body tips forward when it just stands, and put it in `SOURCES.stoop`. Our big head makes a small tip look bent (owner 2026-12-15).
- A walk moves at `groundSpeed(clip)`, never at a guessed speed.
- A chair seat is scaled to the height his knees bend. A hand goes to a thing with `reach()`, over its edge first.
- Faces come only from the 2D code through `build_face.py`. Never draw a second face.
- Load only the face pictures a clip needs (`life().faces()`); big face pictures fill this PC's memory.
- A new or changed character: turnaround and options sheet, the owner picks, then a clip (design-sheet-before-video).
- Before showing: stills of every shot, then a contact sheet of the clip.
- Known leftover: small shadow scratches on the wall behind the desk in close-ups.

## People touching, sitting and walking: builder rules, never per scene (owner 2026-12-15)
- **Sitting (owner 2026-12-16 "he is sunk in the chair"):** give only `seatOn` (or a spot beside the seat). `sitWay()` / `seated()` in `people.js` find the real seat by themselves: ON its top, back to the backrest, knees over the front edge, legs never through it, head free; hands on the lap, on the table while holding something. Never set a height or a turn by scene.
- **Held things (owner: "the basket"):** `things.js` places them: a sitting person's big thing stands on the table beside him, not before the face; standing, a thing without a handle is carried in both hands; a thing with a handle hangs from one hand (`HANDLE`).
- After ANY change to sitting, seats or held things, and for every NEW room: `node kit3d/testsit.mjs` (everyone on every kind of seat, both ways) and `node kit3d/testsit.mjs build/testheld --held` (every ready-made thing in the hand). 0 new faults AND look at the sheets from both sides. Known and left: the bunker bunk (too low for a head), an elbow at `mansion_dining` chairs and the `living_mikoT` armchair.
- Every touch between two people comes from ONE table, `kit3d/contacts.js` (`TOUCH`): body part, distance, hands, lean, quick or held. A new touching pose = one line there. Never a fix by scene or by shot.
- A touch that the story does not mark (`sitReach`, `grab`, `pat`...) still finds the person beside; the one who is free to move stands where the hand reaches, faces and touch are seen, and nobody is in a chair.
- `kit3d/touch.js` keeps people out of furniture, feet on their own ground, hands off surfaces. `kit3d/walker.js` makes the steps (three-procedural-locomotion, MIT).
- After ANY change to bodies, poses, touch or contacts: `node kit3d/testtouch.mjs build/tt` then `python build/tsheet.py build/tt build/all_touches.jpg` and LOOK at the sheet: 0 faults in numbers was not enough (the hug melted, the sleeve arm was folded).
- Before showing a chapter: `node kit3d/checktouch.mjs <timeline.json>` and look at each touch one by one, on the way in, at the touch and after.

- **Somebody lying down (owner 2026-12-16, the phone: "now it's empty"):** never turns round when he speaks (actor key `"facingFree": true` in `acting`); the RAISED hand holds his thing, whatever the camera; a held phone has a light case so it is seen at night.
- **Held things must be SEEN:** `checktouch` / `stagecheck` report "the <thing> in the hand cannot be seen" when less than half of it is visible. `node kit3d/testheld.mjs <timeline> [--who x]` prints the share for every held thing. Never explain a missing thing away as "the angle": look at the frame full size.
- **One hand keeps hold while he kneels or touches somebody:** `gripOn` + pose `kneel` / `reachWrist`; `"almost": true` = the other hand stops just short of the touch. Nobody who grips a room piece or lies caught is moved by a touch.
- **A movement that shakes the bottle cap and fails:** pose `twistCap`.
- **Straight at a piece of the room:** `"camera": {"item": "panel", "straight": true, "part": [left, right, top, bottom]}` (shares of its face) or `{"item": "floor", "spot": [x, z, half width]}` (metres, from above). For writing, numbers, prints, trays. It stands still.
- **A shot about one person's feeling never shows the neighbour's face instead** (director.js).
- **Closed places without a window** have `time: any` and pass as day or night. A side view of a room that shows hardly any floor is never used.
- **A hand on a piece of the room:** `"pose": "pressButton" | "reach", "contact": "<furniture id>"`. He turns to it and the hand lands on its surface. Stand him within 0.5 m (the timeline notes "out of reach", the drawing says `REACH:`).
- **Several people on one bench or table:** same `seatOn`, each with their own mark: each gets the seat nearest that mark. One person alone sits in the middle of the near side.
- **A place the story names** ("his old house", "the city") is shown whole: `{"plan": false, "focus": [960, 540], "zoom": 1.0, "move": "static"}`, not a person in front of a blurred one.
- **A `part` may go past the piece** (numbers under 0 or over 1): the door round its wheel = `piece('wheel', part=[-2.55, 1.6, -3.0, 2.2])`.
- **Room builders:** one furniture id per stack or piece. One box round things that stand apart closes the floor between them.
- **A movable piece** stays in its place until its move starts; hide it in the room (`hide`) and bring it as the sprite prop.
- **Sounds of a place:** steps follow the floor (snow, steel, concrete, wood); an outdoor crowd (festival, square, concert) has its own bed, never the classroom murmur.

## A finished chapter by hand (what the episode commands run for you)
`node kit3d/chapter.mjs <timeline.json> --stills mid --out build/mid` = the middle of every shot; `--stills 1.5,4` = those seconds; `--out x.mp4 [--audio voice.wav] [--scale 0.5]` = the video.
`node kit3d/checktouch.mjs <timeline.json>` = who stands in something, whose hand misses, in millimetres.

## The scene camera: it fits itself to every scene (owner 2026-12-15: "no hard-coded, it should fit to the scene")
- **`kit3d/director.js`, on for every 3D scene by itself; nothing is staged for it.** `camplan.py` says only WHEN there is a new picture, WHO it is about and how close. The director plays the scene once without drawing, tries every direction, 4 heights and 4 lenses round those people, and takes the best chain of shots for the whole scene.
- **What it goes by:** faces not hidden, seen from the front, fights seen from the side, nobody half in the picture or huge in front, no wall or furniture in the way, no hole in the place; every cut turns the angle about 30 degrees or more and stays on the same side of the people.
- **The camera stands still unless the action moves it** (owner 2026-12-15: "camera movement is not necessary every time"). It moves for: a lift or a power (low and round them), somebody thrown or walking (it goes along, or turns after them as they leave), and once in a scene slowly in on its longest feeling (3 s or more). No small creeping moves on other pictures; the cut does the work. Measure with `kit3d/director.js` keys: most pictures of a chapter are still.
- **Who is filmed how (2026-12-16):** everyday moves with `"calm": true` in `assets/library/moves3d/actions.json` (press, drink, phone) and kind touches are never filmed as fights. Never over the shoulder of the one who talks, nor of somebody nearer than 1.3 m: the two are seen from the side, both faces.
- **Stairs (2026-12-16):** cast key `under=True`, 0.5 m/s down and up to 0.8 up (faster = he cannot keep the path), and stop where a head still fits under the ceiling (room height minus step height minus 1.6 m).
- **A handshake:** both people get `pose: handshake` with `contact` on each other at the same word, 1 m apart.
- **The show table's picture text counts:** nouns in it ("steel", "crates") become things that must be seen. Name only what is really there.
- **What the words name is in the picture (owner 2026-12-16):** the scene camera reads the show table's prop / item / anim rows and fits a named thing in while it is said; if no place works the render says `CAMERA: ... is named here but not in the picture`: move the thing nearer to the person, or ask for it with `camera {item}`.
- **The one a shot is about is never told by the back of the head** (feeling, talking, calm; not in fights, walks or when they leave).
- **The stage check looks through the real 3D camera** (`kit3d/camera.mjs`, the same plan the render draws): `must`, `hidden`, `crop`, `headroom`, cuts. A shot with a fixed planner view (`camera.plan: false` / `item`) is measured with its own view. `STAGE_2D=1` = the old way, only to compare.
- **Pictures to look at:** `node kit3d/chapter.mjs <timeline> --stills mid --jpg --out <folder>`: 3 times faster than png. Draw only the shots that changed, one drawing job at a time, and test a hard pose or prop alone BEFORE staging its chapter.
- **A fight is told, not only shown** (owner: "only a low camera and a side camera"). The director splits action into parts, each with its own kind of picture: wide, over the shoulder (he means it), both whole for the blow, cut ON the contact to the one who takes it, the other one's face, wide again when things turn round. Low = the strong one, from above = the one who is down, eye height = feelings. 2 to 4 seconds each, never the same kind or the same height twice in a row if there is another good place. Taken from: hatsuyuki0103/dsh-fight-scene-director, chen-beidou/beidou-dzb, fanchengchen1-collab/super-director, DenisHumen/cinema-skills, TimTsung/cinematic-composition-skill, wolfcrow.com, studiobinder.com.
- **People really face each other** (`mate()` in `people.js`), the talker first; they look after somebody who walks past and stay turned to where that one went. Only while a gentle hand is on somebody do both stand half open in a V: nose to nose the big heads meet before the hand arrives. Somebody seated keeps the legs still and turns chest and head.
- After any change to facing or hands: `node kit3d/testtouch.mjs` AND one whole chapter with sitting people, no `NOT SMOOTH` line.
- **Blows with the hand:** the fist arrives first, the body stays within 20 degrees of upright (`actions.js`), the striking hand stays the striking hand, the other keeps its guard, the star sits where the fist lands. `"round": -1` in `actions.json` = the arm swings in from the side (hook).
- **Mirrors reflect (`kit3d/mirror.js`), by themselves:** any ready-made piece with "mirror" in its file name; in a room file write `plane(...).userData.mirror = true` on the glass.
- **Never write an angle for one scene.** A bad picture = a missing rule in `score()`; fix it there and look at other rooms too.
- `chapter.mjs` prints one `camera {...}` line per picture and `CAMERA:` when the best place still hides a face or looks past the end of the place (then build more there).
- `"camera": {"plan": false}` or `"item"` keeps the planner's fixed framing (`kit3d/realcam.js`, below). `style.realCamera: false` turns the director off.
- **Rooms are whole (`kit3d/wholeroom.js`), by itself:** the missing wall or ceiling behind the first camera is added, and the walls that camera never shows get furniture that belongs there. The approved view does not change. A new kind of place = one line in `FILL`.

## The camera really moves, doors really open (owner 2026-12-15: "we need real camera movement")
- **`kit3d/realcam.js`, on for every 3D shot by itself.** `scripts/camplan.py` still says what is framed and when; the camera now TRAVELS there (65 % travel, the rest lens), so near and far things slide past each other. Before, it stood still and only cut a part out of a wide picture: a zoom, not a move. It stops before furniture and never comes nearer than 1.5 m to a face (nearer bends it). Off: `"style": {"realCamera": false}`.
- **A shot can ask for more:** `"camera": {..., "arc": 14}` circles the people (degrees), `"rise": 0.6` climbs (metres; minus sinks), `"real": 0..1` how much is travel. One of them per shot, only with a reason (`motive`).
- **Actions get their camera by themselves** (pose with a name from `actions.json`, with or without `presets.act`): the doer and the one who is hit whole in one picture from 0.5 s before; an 8 % push at the moment it lands; no cut before that; 1.3 s later the one who took it. Crossing the room (a bolt, a throw, a super jump) = the wide. A power that gathers = a slow 14 degree circle. Two changes are still 1.5 s apart, and a shot that asks for its own framing wins.
- **Doors (`kit3d/doors.js`):** any `kit.door()` somebody walks through gets a real opening and a hallway behind it. They take the handle, push, turn off along the hall, and it shuts. It swings OUT, where nothing stands, so no room needs a free corner. The camera goes with them as far as the door.
- **Lifting with one arm:** `act('liftUp', 'pike', 'kofi')` or the poses `liftOneArm` -> `holdOverhead` / `walkOverhead`; with `contact` the person is taken by the waist and lies across the raised hand, without it the thing in the hand goes up. (Carnegie Mellon recording 02_06.)
- Rules taken from: sirioberati/ai-filmmaking-camera-control (rulebook: travel vs zoom, distances, eases, action in one picture), pmndrs/klipp and ramokz/phantom-camera (looked at; our planner already does their smoothing).

## Nothing is worked out twice (2026-12-15, owner: "look for unnecessary recalculation, quality must not drop")
- **Shots** (`kit3d/reuse.mjs`, `kit3d/print.js`, 2026-12-16): (1) same shot data and same files = kept, nothing is opened; files count by what is IN them when the page read them. (2) Something changed: the new frames' fingerprint (bodies, hands, faces, held things, doors, room, colours, lights, camera, words) is compared without drawing; all frames the same = the finished shot stays, else only that shot is drawn again. (3) A file that turns the numbers into a picture changed (`DRAWS` in reuse.mjs: fast3d, onlychanged, stage3d, mirror, print, page, chapter.html, miko.js, three, fonts) = all drawn again. One earlier version of each shot is kept, so taking a change back costs nothing. Proof on secret c03 with the stairs fix: all 38 shots equal a full redraw, 0 dots different.
- **The same code gives the same picture** (chapter.html): faces, clothes and props are painted by the processor and `Math.random` has a fixed start. Keep it so: anything random in a 3D page breaks the comparison (and lets the room's glow jump between shots). Test: `node kit3d/testprint.mjs <timeline.json> <shots of ONE room>` must say 0 differ.
- **A new way to draw must be in the fingerprint.** A new file with its own drawing code goes into `DRAWS`; a new kind of light, material or overlay goes through `print.js`.
- **Known problem shots first, then everything (owner 2026-12-16).** Before a full preview: look at every shot on the open fix list with `chapter.mjs --stills`, fix, and only then draw all chapters.
- **Shadows and people** (`kit3d/onlychanged.js`): the soft shadow is drawn again only around things that moved; the triple-size drawing of people skips the empty part of the picture. Same pixels as before.
- **Video**: the graphics chip records at a fixed quality (`quantizer` 20; asked for 60 Mbit/s it really gave 4.4 and smeared fine lines), then ONE quick compression (x264 veryfast crf 14), parts joined as they are. Against the true picture the final video went from 34.8 to 38 dB, and it is faster. Never go back to a bitrate setting without measuring.
- **Word lookups** (`build/words_kept.json`), **furniture masks** (`build/masks_kept.json`), **free voice lines** (`assets/voice_cache/free_*`) are kept; they renew themselves when their source changes. Deleting them is safe, it only costs time.
- **Narrator word times** come from the voice service itself, not from Whisper (Whisper was up to 0.5 s off on spoken numbers).
- Changing any of this: compare old and new pixel by pixel with a fixed random seed (the corner shade has random grain, so two normal runs never match exactly).
- Ruled out, they cost quality: half-size shadows, lower corner-shade detail.

## Where each web find is used
| Find | Used for | State |
|---|---|---|
| Quaternius Universal Animation Library (CC0) | all body moves | in the kit |
| KayKit Adventurers + Skeletons, Quaternius UAL 2 (CC0) | 72 action moves | `assets/library/moves3d`, named in `actions.json` |
| Carnegie Mellon motion capture (free for any use; BVH copy: una-dinosauria/cmu-mocap) | any other movement | `getmove.py`, one file at a time |
| Polyfork (4,235 models, no credit needed) | props, first choice | in `props.py` |
| Sozai Search (index of KayKit, Polygonal Mind, Poly Haven and more) | props, second choice | in `props.py`; its list is on disk |
| Sculta 0.4.7 | props nobody has | in `props.py make` |
| Rhubarb Lip Sync 1.14 | real mouth times | in `lips.py` |
| animeStudio `life.ts`, `dialogue.ts`, `gestures.ts` | small life, early looks | 2D: in the builder; 3D: `life.js` |
| WebCodecs recording on the graphics chip | speed | in `run.mjs` |
| thuann-vn `claude-3d-animated-shorts` | limb bending code to read when a new move is needed | reference only |
| Kenney, Quaternius model packs | props | Sozai finds them, but the whole pack must be downloaded: ask the owner |
| Holodeck, InteriorAgent, SceneSmith, RoboLayout, Diorama (room generators) | rooms | their idea ("against the wall", "beside", code finds the spot) is `roomplan.js`; the tools themselves need Unity, Blender, big graphics cards or a paid OpenAI key |
| Pascal Editor (three.js building editor for agents) | houses | not needed now: draws floor plans and walls, not our look |
| raea (runs three.js without a browser) | speed | later: unstable on Windows |

Builder ideas taken, own code (owner 2026-12-15 "look for a builder, not an importer"): img2threejs (Apache-2.0: build a thing from its own picture, hair rooted on the head), polytoon (MIT: people from a few numbers).
Looked at and left out: BoneDry moves (tiny stiff steps); Kiln (same job as Sculta);
TalkingHead and similar (realistic or anime heads); ready "3D shorts" kits (they carry their own look); vork, ThreeRT, Jolteon's fast mode
(wrong graphics card or system); Blender and Godot (slower here, and our rooms are three.js); Roblox and VRoid hair (our own hair is locked).

## Lifted and thrown to the floor (2026-12-15, the owner: "he should look thrown, and get back up")
`act('liftUp', 'pike', 'kofi', end='up')` = takes him by the waist, holds him overhead (`hold` seconds), throws him down, he bounces and lies there, then gets up where he landed. `end='down'` = stays down. No `end` = stays held; if the next pose of the one held is an ordinary one he is set down on his feet in front of the other. By hand: holder `throwDown`, 0.3 s later the other `knockback`, about 2 s later `getUp`. Held, he always lies ACROSS the picture. The camera stays wide on both until he is up.

## Movement must be smooth (2026-12-15, the owner: "check once, I see it is not")

Still pictures cannot show it. What the builder now does by itself, for everybody, in every room:
- **Walks** (`kit3d/walker.js`): turns towards the way first, gathers speed over the first steps, short quick steps that fit our short legs, rounds corners, slows down at the end. Several ways are tried and the smoothest that stays on the path is kept.
- **Doors** (`people.js` `doorway`, `doors.js`): an open door that is used is a way through, not a wall; one hand, on the handle's side, for the whole push, and only as far as the arm reaches.
- **Turns** (`people.js` `yawOf`): even on every frame, no steps.
- **Pose changes** (`easeover.js`, 2026-12-16): a body, arm or leg that would be somewhere else from one frame to the next is eased over about 0.3 s. The camera is still planned on the plain movement.
- **Every render measures itself** (`chapter.js` `watch`): any hand, foot, hip or head that jumps between two frames, and any walk that falls back to the old rough steps, is printed as `NOT SMOOTH: shot, second, who, part`. A `NOT SMOOTH` line = look at those frames and fix the builder; never deliver over it.
- Tools: `node kit3d/testsmooth.mjs <timeline.json> <who>` (every joint, every frame of one person), `node kit3d/testwalk.mjs` (the walk alone, 7 speeds x 4 corners: run it after any change to `walker.js`; hip jolt under 1 at walking speed, no REJECTED).
- **Walks straight, legs straight:** hips that point away from the way they travel are printed as `WALKS SIDEWAYS`: never deliver over it. After any change to `walker.js` also run `node kit3d/testgait.mjs` (knee bend through a step): standing leg about 10 degrees, up to 25 at landing, 60-65 in the swing, like real people. In `testwalk.mjs`, `sideways` stays at 8 or less.
- **Steps as long as a real person's:** `node kit3d/teststeps.mjs` after any change to `walker.js`: step / leg length about 0.6 slow, 0.7 normal, 0.8-0.9 brisk; 2 to 3 steps a second. Shorter and quicker = pattering (owner 2026-12-15). `walker.js` also avoids a lunge (hips far down) while gathering speed.
- **A kind touch takes its own time (2026-12-17):** hug, pat, handshake, give ... have their seconds in `PACE` (`kit3d/contacts.js`); blows stay at 0.3 s. A new kind touching pose gets a line there. Place its word so the hand can arrive (up to 0.9 s).
- **Shoes** (`kit3d/shoes.js`): one rounded sole for all bodies. Never a plain box on a foot.
- Also built in: an arm between up and down swings through the front (`moves.js` `arc`), turning to somebody and away is a turn (`_towardU`), a step closer to touch is a real step with lifted feet (`player.js` `step`, 3D only), a hand inside the body comes out on its own side (`touch.js` `own`).

## The camera and people, rules of 2026-12-16 (all in the builder, nothing per shot)
- **The camera stands still when the people do.** It travels only when somebody really walks (more than 1.1 m), a fight or a fall happens, or the shot's reason is a place, a reveal or a feeling (a slow push, 12 cm/s at most). Calm talk is filmed from one eye level; a high angle needs a reason.
- **Whoever the shot names is in the picture**, the first one named above all. A frame that drops one of them costs more than any other fault (`director.js`).
- **A shot of a place** (`motive='place'`) is never filmed over a shoulder.
- **Push-ups, crawling, planks:** filmed from the front and the side, the head looks ahead: his face is seen, not his hair.
- **Wall run:** he faces the way he runs.
- **High ground:** people stand on top of pieces named `stage`, `steps` or `...stair...` (`chapter.js` `UPON`), at any height. A new raised piece people stand on needs one of these names.
- **Who lies on the floor stays there:** crowd chatter never picks somebody whose resting pose is a lying one (`blocking.py`).
- **A nod while sitting on the floor** is `sitFloorNod`; `nod` is for standing people.
- **Something breaks late:** a break with `breakAt` counts as a change at that moment (`cards.py`).
- **One command for a chapter:** `bash build/run_all.sh "st:c02 draw:c02 check:c02 board:c02"` (compile, draw, check, board), in the background; draw single shots with `draw:c02:13.0,16.2`.
- **The one who starts a line gets a new picture, on their face** (`director.js` `voice`): two short shots are never melted together when another person begins to talk.
- **Over the shoulder** only of people the shot names, never of the crowd. **Two who sit on the floor** near each other are filmed from the side.
- **Feet exactly on a mark:** acting `{'footAt': [[x, z], [x, z]]}` (middle of each shoe, metres): old footprints, a start line (`people.js` `footAt`).
- **A door shut with the elbow:** pose `elbowDoor` within 1.4 m of a door: the leaf stands a little open and goes home under the elbow (`doors.js`). He stands about 0.5 m from the wall, beside the free edge.
- **Strength shimmering round somebody:** effect `aura` is a real 3D one now (`fxscene.js`).
- **Things on a panel or a floor are shown straight** (`piece(...)`, `floor(...)`); the person who touches them stands to the side, not in front of them.
- **A lesson:** give the crowd `'arrive': 0, 'leave': 0`, or pupils walk in and out of the door and it is heard.
- **A moving piece needs its `dur`:** the checks count an anim only for `max(1, dur)` seconds from its start.
- **Arm's reach** is about 0.45 m from the shoulder for a grown person, 0.35 m for a child: stand that near to what is touched.
- **Light coming on:** `flash` with `'quiet': True`, or it sounds like a camera.
- **Never change the show table to pass a check.** Change the picture.
- **What the hand goes to** in a room piece is a mesh with `userData.touch` (a button, a lever): without it the hand goes to the middle of the piece. Beat `'mine': 'left'|'right'` picks the hand.
- **Switches hang at the height of who uses them** (a 12-year-old: 1.0 to 1.2 m). Hand on a wall piece: the person beside it, filmed straight (`piece(...)` with room for the person), never from behind him.
- **The end of a hug comes before the next touch:** the hugger's `idle` starts about 0.5 s later on its own beat (`delay`), or his raised hands hide the pat that follows.
- **Pain on a face with a moustache:** gritted teeth read as a grin; go on to `cry` after the first second.
- **A finger on an overlay button:** put the overlay's top edge on the fingertip of the drawn frame (`y`), not on a round number.
- **Nobody waits for the computer and the computer waits for nobody:** while the pictures of one chapter are looked at, the next chapter is compiled, drawn and checked in the background (one drawing job at a time, jobs queued one behind the other).
- **A picture bubble beside a head in a close shot:** `'push': 180` on the bubble moves it clear of the face.

## Cast settings added 2026-12-17 (Ivy)
- Worn: `boots` (colour or {col, sole, lace, h}), `nails` (colour), `wristband` (colour or {col, side, stud}), `choker` (colour or {col, gem}).
- Eyes: `eyeStyle2: 'glam'` (almond, winged line, outer lashes) with `irisCol`, `eyeShadow`, `lidBase` 0.2. Use instead of `lashes: true`, whose lashes point the same way on both eyes.
- Hair: `glam`, `glamBangs`, `wolf`; `hairStreak` = colour of the front strands.
- Body: `figure` 0..1 = a woman's shape (waist, hips, soft chest line). Adults only, 0.8 = slight, 1.35 = clear waist and hips; chest and seat stop growing at 1 on purpose.
- Back: `backSeams` (colour), `backPockets` (colour; owner did not want them on Ivy, 2026-12-17); anything sewn on a back uses `k.back(bone, x, y)` so it sits on the surface of every body.
- Turnaround for the owner: `kit3d/lineup.mjs` with `"turn": radians` on each entry (0, .75, 1.57, 2.4, 3.14). Always show the back too: a plain back was sent back (owner 2026-12-17).
- A woman must not read as a man from behind (owner 2026-12-17): `figure` also gives finer knees, calves and hands; use `boots.slim` 0.8 (set `shoes`/`sole` to the boot colours), `wristband.r` 0.86, and trousers a clear step lighter than the jacket so the waist shows. Check next to Mike's back.
- A pretty face needs all of: `eyeStyle2: 'glam'` + `eyeSize` 1.4 + `eyeGap` 0.37, `lipShape: true` (real lips), `nose2: 'soft'`, no blush ovals. `lidBase` 0.3 = cool and grown-up, 0.06 = wide and sweet. Owner sent back the small eyes and dash mouth (2026-12-17).
- Faces for the owner: `kit3d/lineup.mjs` with `"close": true` on every entry = big heads only.
- Coats: `longCoat` + `coatStyle: 'lab'` (open white coat, lapels, pen pocket) or `'robe'` (closed bathrobe, shawl collar) with `robeBelt` (colour). Without `coatStyle` the old coat is drawn, unchanged.
- Big men (`dims.tw` over ~115): set `flatChest` 0.72 and keep `ww` within 10 of `tw`, else the chest swells forward and reads as breasts (owner 2026-12-17). Keep `tw` at 124 or less with `headScale` 0.89: wider looks like a block.

## Cast settings added 2026-12-20 (what-if-crush-secret-villain)
- Worn: `ovenMitts` (colour or {col, trim}), `apron` (colour or {col, trim, pocket, bib}; the flap follows the thighs, also sitting), `heroBadge1` (number one badge), `heroBelt` (buckle colour), `heroBoots` (colour).
- `stone` ({col, dark, glow, moss}): a body of rock on any person; with `height` 1.62, `dims.tw` 150, `headScale` 0.66 and `face: 'angry'` he is nine feet tall.
- `kit3d/lineup.mjs` shows the whole of somebody taller than 1.4 times Mike by itself. A full `beard2` hides a 3D mouth: use `stubble` or `mustache2` for people who speak.

## Big action (2026-12-20, owner: "top tier action sequence")
- **Scene effects** (shot `fx`, names in `actions.json` `effects`): `impactFrame` (the picture stops 0.13 s in two ink colours, then catches up; `hold`, `ink: false`), `speedLines` (`way` 1 / -1 = across, without it towards the middle), `debris` (`way: [x, z]`, `size`, `color`), `stormBolt` and `forcePush` (`on`, `to`), `quake` (`high`), `dash`. Any spot: `at3: [x, y, z]`, `toAt: [x, y, z]`.
- One impact frame for the blow that matters, not for every blow; at most 3 flashes a second. `qa` lists each one as a flash: the owner decides.
- **Moves:** tieApron, pinBadge, shakeHands, wristsOut, skidBack (with a path; keeps facing the blow), radioTalk, leanBack, surrender, lookBack (`side` picks the shoulder), closeFile, holdHands, carryPerson (the other one: `limp`), liftByBadge (the other one: `heldBadge`). Carrying reads best walking towards us.
- **Props:** `breakerFile` (`word`, `open`), `parkingStub`, soup_tray, muffin_tray, burned_toast, broken_mug, fire_hose, walkie_talkie. Names of ready-made 3D props: small letters, numbers and `_` only.
- **Screens over the picture** (shot `overlays`): `picture` (`kind: 'photo'` | `'camera'`, `pic`, `caption`, `stamp`), `recap` (`pics` up to four, `at` = the second of each), `nosignal` (`text`), `wanted` (`pics`, `names`, `title`). Pictures are files in `<episode>/pics/`, drawn from our own scenes.
- **An arrow that shows a force:** `kit3d/arrow.js` `arrow(k, id, { at, way, color, size, hidden })` in the room file, then prop `{type: 'sprite', of: id, anim: 'slide'}`. `hidden: true` = only seen while the shot moves it.
- Name a room piece after what it is, never after the prop that goes on it (`soundBlock`, not `gavelBlock`): the show table check takes the first word of the name for the thing itself.
- Ideas from MengTo/Skills (MIT, lightning) and animeStudio (MIT, ink frames); own code.
- **Action is a sequence of cause and effect, seen as it happens (owner 2026-12-22, the opening was refused: "a gesture and he pulls back", "the wall only shown broken afterwards"):** the blow comes slowly at the face while the line is said (`punchSlow`), the one hit flies along a real path (acting `air`), and what breaks breaks on screen: `kit3d/breakfx.js` in the room file, `shatter` (wall, pane, slab: Voronoi pieces with physics), `scatter` (glass, cakes, crumbs), `morph` (a car roof caving in), `openWall` (a real hole, `deep` through a solid house front, `inside` paints the room behind). The room has a `boom` version that plays it (shot props `anim: 'break' | 'burst' | 'crush'`) and an after version with the same pieces at rest. Cut on the hit to the other side (inside: he hits the wall, outside: the wall bursts). A narration `{pause N}` gives the flight its time (the script lock needs the owner's yes for it). Holes are rough rubble, never a clean cut-out. Look at it as a moving strip (`motionsheet.mjs`), never one still. **It breaks once (owner 2026-12-22: "why are we adding it again and again"):** the crash sound and the flying bits belong only to the shot where it breaks; later lines that name the hole, the car or the case show it at rest, with no crash, rubble, glass or splat sound and no `debris`.

## Places that are full, and haze (owner 2026-12-20)
- **No place looks empty** ("make sure the environment in sets doesn't look empty, it should look good"): before a place is shown, look at its wide picture for a bare wall, a bare floor edge or an empty street, and fill it with what belongs there. `kit3d/dress.js`: `poster` (star, hero, cup, hill, train, flower, face), `awning`, `planter`, `easel`, `bunting`, `cone`, `bag`, `rack`, `mats`, `bench`, `pipes`, `lamp`, `stand`, `flag`; ready-made cars, benches, bins and trees go in `put`. The middle, where people fight and walk, stays clear. A plain drawing board that explains something stays plain.
- **No gap may show a flat band (owner 2026-12-20: "at the end of the house the background looks like a wall"):** every new place in a town gets `city: true` in its `outdoor({...})` list (`kit3d/city.js`): house rows with windows, trees and pavement all round it, a taller row behind. On a hill `city: { gap: 0, y: (x, z) => height }`. A street that passes a car gets rows that travel with it. One house longer than 24 m becomes a row of houses (`whole: true` keeps it). Look at a new place to the left, the right and behind the camera too, not only its first view. Places made before this have it off, so finished shots stay as they are.
- **Haze (owner 2026-12-23, vivid look): OFF by default** in every 3D episode; `"style": {"haze": true}` brings it back for one episode. Before:
- **Haze off for one episode:** `"style": {"haze": false}` (villain video, owner: "yes turn the haze off"). It takes away the two veils and the depth haze (`kit3d/haze.js`); the house look keeps its haze for other episodes until the owner says so. Compare: `HAZE=0 node kit3d/motionsheet.mjs <room> <out> '[["x",[]]]'`. Build its outdoor rooms with `RQ='fog=0&haze=0'` so the light is measured as it is shown; rooms from `roomplan.js` are still measured with haze, so judge those by the picture.

## A ready-made monster on our skeleton (2026-12-20)
- Cast `"model": "golem"` (+ `modelHead` 1.25, `height` 1.62 = nine feet): `kit3d/creature3d.js` bends the shape with our own bones, so every pose, walk, fall and effect works with nothing staged for it. Files and credits: `assets/library/creatures/`.
- Another one: `python -I kit3d/build_creature.py <model.glb> <name>` (a rigged glb with Character Creator joint names, `CC_Base_...`; other names need a line in `groupOf`). The face paint in `creature3d.js` (eyes, mouth) is measured for the golem: a new creature needs its own numbers.
- What makes a monster readable (owner 2026-12-20, "can't make sense of face, hands, body"): hard steps of light, face and hands clearly lighter than the body, glowing eyes in dark sockets, a drawn mouth, head up. More fine texture makes it worse.
- His mouth is painted on and does not move: no spoken lines.

## Outdoor places and their sky (2026-12-17)
- Build a place outside with `kit3d/outdoor.js` (short list, `time: 'day' | 'dusk' | 'night'`). Its sky comes from `kit3d/sky.js`: painted skies in `assets/library/skies` (CC0), far trees and roofs on the horizon, no ink where the ground ends. Owner locked: day c, dusk c, night c. `?sky=a|b|c|d` in look_room.html shows the others.
- The light must belong to the sky: dusk has its own low warm sun (an orange sky over a night-lit ground was refused). 'dusk' is also the look for sunrise.
- `userData.noLine` on a mesh = no ink line around it; it survives the joining of still pieces (fast3d).
- piecesheet: `"go": [x, z, t0, t1]` lets someone travel during a move (a dive into a bush). Offering a chair: pose `chairGive` + `contacts: [{t, to: '<chair id>'}]`, both hands go to its back rail.
- Lying: pose `lie` + `seatOn`; long pieces = on the mattress, head at the wall end; a beanbag = half lying.

## Scenes in a car (2026-12-19)
- **Seats:** `seatOn` + metres along the bench; on the back bench also `seatSide: 'front'` and `seatU` (0..1), or one person alone is put in its middle. Two in the back: about 0.0 and 0.5 m. Further out than 0.5 m on the driver's side the mirror or the headrest covers the face; behind a front seat the hands are hidden, so whoever shows something with the hands sits in the gap between the front seats.
- **The car is 1.48 times real size:** seats are raised (`UP` in `premiumcar.js`), the window is at standing head height (`leanWindow` bends 15 degrees). After a change to the car rebuild every room that has it.
- **Beat keys:** `side: 1 | -1` (1 = the person's own left) and `eyesOn: <who>` work on any beat, also without a pose.
- **Acting keys:** `onLap: True` (a big held thing on the knees), `bigHands: True` (tells with both hands), `facingFree: True` (a driver never turns round by himself). `onFloor: True` = any standing pose done while sitting on the floor.
- **The rear mirror:** `piece('rearMirror', turn=180)` shows the middle of the back seat, 197 the seat behind the driver. From the side it shows only the top of the driver's hair.
- **A camera that cannot see a face in the car:** give him somebody to look at (`eyesOn`) on the side where the camera can stand, instead of changing the framing.
- **The same shot asks for two people in different rows of seats** (a word of the show table names the driver while the picture is about the back seat): cut on that word, or the camera squeezes both in from behind the mirror.
- **Pictures in a thought bubble:** `python kit3d/bubblepics.py <episode> <prop> ...` cuts ready-made 3D things out on white; bubble key `pic: 'pics/<name>.webp'`, with flat props beside it in the same cloud. Look at `build/bubblepics.jpg` first.
- **`love` draws heart eyes:** not in a story without cartoon effects; use `happy`. Shut eyes = `ouch` (pain) or `savour` (pleasure).
