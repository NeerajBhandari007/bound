# Gates: formats and the fresh-review prompts

## Show table (gate 2): `chapters[].show`
```json
{"say": "She hands you a pile of napkins and goes back to her book.",
 "see": {"hands": "act:zara.give", "napkins": "prop:napkin", "book": "prop:book"},
 "skip": {"word": "why no picture is needed (12+ chars)"}}
```
- Rows follow the narration in order. `say` starts at a sentence start and may cover several short sentences.
- **Targets:**
  - `cast:<who>`: the person is on screen.
  - `act:<who>.<pose>[|pose2]`: they are doing it.
  - `face:<who>.<face>`: their face shows it.
  - `prop:<name>`: the object, standing free or held.
  - `anim:<prop>.<drop|spin|shake|…>`: the object moves.
  - `item:<furniture id>`: a piece of the room, in frame.
  - `set:@room`: the scene is in that place.
  - `fx:<type>`, `overlay:<type>`.
  - `bubble:<content>`: a memory or thought bubble showing it.
  - `look:<who>.<key>=<value>`: what they wear or are covered in (`knit=reindeer`, `mess=spaghetti`); set it on the actor as `"look": {"outfit2": "sweater", "knit": "reindeer"}`.
- **Built at gate 3 (2026-12-08):**
  - props: dog, lunchbox (`open`), note (`text`, lines split by `|`), tray, spaghetti, napkins, vending, doorHandle, paintBucket, pickleJar, shoebox (`open`), gripMeter (`val`, `snapped`)
  - prop motions: `tip` (`tipTo` degrees, `hold` s, then pushed back), `slide` (`dist`), `swing`, `fall`
  - poses: give, carry, catch, push, shove, lean, sneeze
  - memory bubble: `"bubbles": [{"on": actor, "kind": "memory", "t", "dur", "props": [{type, x, y, scale}]}]`
  - seating: an actor with `"seatOn": "<furniture id>"` (+ `"seatSide": "front|back|left|right"`, `"seatU": 0..1`, `"seatIn"` m, default 0.15) is placed with the hips ON the seat at its real height (room.json `seat`, m). They are drawn in front of that piece; `back` is the far bench of a table, so the table hides the legs. Every room has seat heights: in `kit.furniture(id, {seat: m})`, and `_seat`/`bench` pieces default to their top. Canteen tables seat 0.465 (the benches).
- **Contact (owner 2026-12-08: "why is there a gap between the MC and the machine, I saw this while tripping too"):** a beat that touches something carries `"contact": "<who or prop>"`.
  - The engine moves the mover so the touching points really meet once the pose settles (0.42 s after the beat). It holds through the fall and lying, and lets go over 0.6 s when they get up.
  - Points by pose: fallFwd = the trailing shin on the tripper's foot; catch / push / shove / lean / reach / hold = the hand on the near face of the person or prop (a tipping 3D sprite: its face after the tip); give = hand to hand.
  - To override, use `"mine"` / `"theirs"` (handF, footF, legF, edge, chest...), `"touchAt"` s, `"dw"` (depth offset), or `"depth": false`.
  - Gate 4 checks:
    - **gap**: the drawn points are more than 0.1 body heights apart.
    - **touch**: a catch / push / shove / give touches nothing, or a trip has no faller with `"contact"`.
    - **nopos**: a person's position is not a number.
  - The trip pose sweeps the leg low (48°), not a knee-high kick.
- **3D first (owner 2026-12-08):** a thing the room already has in 3D is never a 2D prop. `prop:vending` in the canteen fails gate 2 ("use item:vending"). `anim:vending.tip` needs the piece built `{movable: true}` in `locations/w3d/rooms/<room>.js`. The rebuild writes `spr_<id>.png` (the whole lit 3D piece) and `plate_no_<id>.jpg`. In the shot, set `"set": {"location": "canteen", "hide": ["vending"]}` and add the prop `{"type": "sprite", "of": "vending", "anim": "tip", "tipTo": -18, "hold": 3, "t": ...}`. It stands still until `t`, then tips about its floor corner (`pivot`: left/right/front/back, default by the `tipTo` sign). The 2D `vending` drawing stays only for rooms with no machine.
- Skips are for words that truly need no picture: a joke's subject that is only spoken, a general fact over a fact card. More than a third of a chapter's words skipped is a fail.
- On a target, the timeline writes a **must**. Stagecheck fails if the target isn't on screen for 0.4 s+ in the window -0.4 s to +1.6 s around its word. A prop or item covering under 0.12% of the frame is too small to read.

- **Breakdown (pipeline 2, 2026-12-09):** a row may carry `"when": "day|dusk|night"`, `"place": "<room>"`, `"day": "Mon"`; each carries forward to later rows. The first row of every chapter gives `when` and `place`. The continuity check fails a shot whose room is lit wrong for its `when` (or for a time word the voice says during it: "On Monday morning" over the night bedroom), a room that is not the row's `place`, a held prop that goes nowhere, and a prop that vanishes at a cut in the same room. `breakdown <ep>` prints the sheet.

## Waivers: `"waive"` on the episode (only with the owner's reason)
`{"gate": "LEADIN" | "COUNTER" | "NAME" | "WRITTEN" | "retention" | "lint" | "camshake" | "headroom" | "continuity" | "sound" | "board" | "crowd" | "crowdside", "where": "c02" or "c02 s14", "text": "part of the line or message", "why": "the owner's words"}`
- Pipeline 2: every waiver names its place, a board waiver names its line, and no more than 3 waivers share the same `why`. A batch "accept all" is not a waiver: ask about each one.

## Fresh script read (gate 1): agent prompt
Spawn **two** general-purpose agents in parallel, one on Sonnet and one on Opus (owner, 2026-12-09: they catch
different holes; on what-if-bunker Opus found the car-in-the-blackout and Mum's-absence holes, Sonnet the
give-away chain). Merge their items. Before spawning them, check the script yourself against the twelve traps in
`references/script-formula.md` ("Story logic"). Give each agent only the narration (a dump of `chapters[].narration`) and this prompt:

> You are a first-time VIEWER reading the narration script of a ~10 minute animated YouTube story (second person: "you" is the hero). You have never seen any plan for it. Do a strict table read for story logic, as a sharp 14-year-old viewer would. Do NOT rewrite the script and do NOT edit any file except the output file.
>
> Flag every line where a viewer would be confused. Check:
> 1. **Meaning:** is it clear what the line means at this point?
> 2. **Cause → effect:** does anything happen without a reason?
> 3. **Contradictions:** does it contradict an earlier line (numbers, who knows what, who was where)?
> 4. **Who speaks:** is each quoted line set up? Is written text presented as someone talking?
> 5. **Names:** is each person called by one short name, consistently?
> 6. **Knowledge:** does anyone know something they couldn't?
> 7. **Picture:** can the viewer picture what physically happens?
> 8. **Set-ups and payoffs:** is anything set up and never paid off, or paid off without a set-up?
> 9. **Motive:** by the time each person acts, does the viewer know (or sense) why they do it?
> 10. **When and where:** is it clear where each scene is, and whether it is day or night (which day, if it matters)?
> 11. **Twist give-away:** where would you first guess the secret? Is a hidden cause placed right before its effect?
> 12. **Hero vs viewer:** does the hero miss something you saw, without being given a believable explanation?
> 13. **Narrator foresight:** does the narrator say something "you" could not know yet (the future, an outcome)?
> 14. **Lines that answer nothing:** does a spoken line not fit the moment (replying to something nobody said)?
> 15. **Scale:** is a huge event only stated, without the world visibly reacting?
> 16. **Motive over time:** for every lie, absence or plan, ask "why not just tell / leave / fix it NOW?" at each act.
> 17. **Power rules:** does the power or danger ever break its own rules (things near the hero that should fail)?
> 18. **Routine as news:** is something that happens regularly presented as a surprise?
> 19. **Ending:** does the ending answer the problem the twist creates, or only explain the past?
>
> Write JSON to `<episode>/review/script_read.draft.json`:
> `{"reviewer": "fresh viewer read", "items": [{"where": "c01", "line": "<exact quote>", "problem": "...", "kind": "meaning|cause|contradiction|speaker|names|knowledge|picture|payoff|motive|giveaway|foresight|scale|power|routine|ending", "severity": "serious|minor", "status": "open"}]}`

**What I do next:**
- Send each item to the owner as a proposal, with suggested wording.
- After their answer, write `review/script_read.json`: the items, plus `"script": <hash from gate1>`.
- Mark each item `status` `fixed` (the script now handles it) or `kept` (with `"owner": "<their words>"`).
- Gate 1 re-checks the hash, so any later script change needs a new read.

## Fresh board review (gate 5): agent prompt
Spawn a general-purpose agent on the Sonnet model. Give it `build/board_cXX_*.jpg` and `review/cXX.board.todo.json`, and this prompt:

> You review storyboard frames of an animated video. Work in two passes.
>
> **Pass 1 (blind):** for each numbered frame, before reading its caption, write one sentence on what you see: who is there, what they are doing, which objects are visible, and what the place is.
>
> **Pass 2:** read the caption (the narration line) and answer every question in the todo file for that line with yes, no or unsure, plus a short note. Be strict:
> - "Is the napkin clearly visible?" is a no if you can't tell it's a napkin.
> - People just standing while the line describes an action is a no.
> - A face that looks wrong or creepy for the moment is a no.
> - Sitting on nothing or floating is a no. Someone cut by the frame edge by the camera framing is allowed (owner 2026-12-09); a main character hidden behind someone else is a no.
> - The thing a person is touching or using (a bar they hang from, a counter, a coach they hold back) must be sharp and in frame; blurred or out of frame is a no (owner 2026-12-13).
> - The acting person's head or hands cut off by the frame edge while they do the action is a no; other edge cuts stay allowed (owner 2026-12-13).
> - A line marked `"motion": true` is judged from its before / at / after strip in `build/board_cXX_motion.jpg`, not the single still.
> - Every question is about meaning, and "yes" always means good. "Is Mike clearly climbing?" is a no if you cannot tell the pose; "Can you tell it is a hatch wheel?" is a no if you could not name the thing; the last question ("Does everything look right...") is a no for a face wrong for the moment, a broken body, or someone inside something or sitting on nothing.
> - The "SOUND AND FINISH" question (owner 2026-12-13): you cannot hear, so judge from the sound list it gives. Every action
>   the line says or the frames show (a whistle, a crash, a cough, a drag, a fall) needs a fitting sound in the list; a
>   crowded or outdoor place needs its place sound; a sound that does not fit (paper on a roof crash) is a no. And from the
>   strip: every action must finish on screen (someone leaving goes out of frame, a tipped thing comes back down, hands touch
>   what they lift). Name exactly what is missing or wrong in the note.
> - Say "unsure" only when the picture truly cannot answer (a face too small to read). If you can tell it is wrong, it is a no.
>
> Write JSON to `<episode>/review/cXX.board.json`:
> `{"timeline": "<copy from the todo file>", "reviewer": "fresh board review", "lines": [{"n": 1, "blind": "...", "answers": [{"q": "...", "a": "yes|no|unsure", "note": "..."}]}]}`
> If the todo file has `"review_only"`, `review/cXX.board.json` already holds the carried lines: read it, review ONLY the
> listed line numbers, and write the file back with the carried lines kept unchanged plus your new lines.
> If the todo file has `"precedents"`, they are earlier decisions: judge the same kind of frame the same way. One starting "Allowed in every episode (owner)" is the owner's rule: a frame showing only that is a yes, not a no.
> If the todo file has `"round_cap": true`, stop: do not review; say so (the chapter had its one review).

**What I do next:**
- Fix every "no" by hand in the stage file, then run timeline → stagecheck → board → review again (only the changed lines go back to the reviewer).
- Pipeline 3: open `build/board_cXX_changed.jpg` first; write any call the reviewer should keep making the same way into `review/cXX.precedents.json`; one review per chapter: when `board` says "one review done", fix every "no" whose picture does not show the line and write `review/cXX.fixes.json` {"<line>": "fixed: what changed" | "cant: why"} (gate 5 fails without it); face/body "no"s wait. All go on the final list, which one fresh reviewer checks before the draft (no second review).
- Or ask the owner. A line they accept as it is goes in episode.json `"waive"` with `"gate": "board"` (it survives re-reviews); a single answer they accept gets `"owner": "<their words>"`.
- "unsure" answers do not block: they are written to `review/cXX.glance.txt` and shown to the owner before delivery.
