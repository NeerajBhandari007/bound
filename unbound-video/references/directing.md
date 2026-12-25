# Directing an Unbound episode

> **Toolbox, not template (owner, 2026-12-07).** Every story is its own experiment. Treat the grammar, pacing
> numbers and toolbox here as defaults to break on purpose when the story asks for it. The guards stay fixed:
> faces readable, nobody half-cropped, no walking on the spot, stagecheck and QA pass, the owner confirms new looks.

## The look in one paragraph
Retro 2.5D cartoon. Ink-outlined caricatures in layered worlds lit by practical light (lamps, windows, sunsets,
streetlights). The camera never sits still: slow push-ins on emotion, sideways slides through layered sets for
depth, crane moves for reveals, crash zooms for punchlines. Foreground objects pass the lens and blur. Warm grade,
light film grain. (No handheld breathing: owner, SKILL.md "Conflicts settled".)

## Pacing
- Pacing numbers: what `scripts/retention.py` enforces (SKILL.md "Conflicts settled"); the numbers that stood here are older.
- Any shot over 6 s needs inner motion: timed pose/face changes, a moving camera, props popping in, or a `"+3"` cut.
- One idea per shot. When the narration names a new place, object, number or person, cut to it.

## Shot grammar (cycle these; never use the same frame twice in a row)
| Moment | Frame | Move |
|---|---|---|
| New place / time jump | ews or ws | crane, panL/panR, orbit; add a `date` overlay |
| The hero reacts | mcu or cu | push or slowPush |
| Revelation / power turns on | fs → crashZoom, transition flash | ripple, speedlines, glow |
| Two characters | two or ots | orbitL/orbitR (parallax), bubbles |
| Explaining a fact | void/blueprint/set + fact card | drift or static, props popping in |
| Comedy beat | cu | static, then a hard cut |
| Danger | ms with tint, shake | fx shake on the hit, push (no handheld) |
| Chapter end | any | out: fade, or iris for a comedic end |
Transitions: mostly cuts. `whip` for fast jumps between places, `flash` for power moments, `fade` for time
passing. No more than one non-cut transition every ~20 s.

## Staging
- Main actor at x≈760 or x≈1160 (thirds), not dead centre, unless it's a power pose or a reveal.
- Faces toward the centre of frame or toward who they talk to (`facing`).
- Two people talking: x 700 and 1240, same y, facing each other, frame `two`.
- Depth: put one person further back (y 800) and one in front (y 960); add a foreground object (z 1.3–1.4).
- Use timed poses/faces so a held shot acts: `"poses": [{"t":0,"pose":"idle"},{"at":"then it hits you","pose":"shock"}]`.
- Overlays go on the side away from the main face; bubbles above heads; counters at the top corners.
- Historical figures: first appearance = `label` + `date` overlays.
- Hero power colour is always Unbound cyan `#29d3e6` (glow, ripple, freeze). Danger red `#e2574c`. Money green/gold.

## World-building
- Choose `time` per scene for mood: dusk/sunset = story and nostalgia, night = danger or secrets, day = normal life.
- A new location = a custom set (episode-format.md › Sets) built from elements, or a preset with `add`/`patch`.
  Give each location 3 depth planes: far (sky/skyline/window view), mid (room/buildings), near (foreground object).
- Reuse the same location for the same place within an episode (continuity), but vary angle and framing.
- Signs, posters and blackboards carry story information (`text`).

## Sound direction
- No constant `ambience`: beds only where the place is crowded or the shot asks for one (SKILL.md "Conflicts settled"; music is off under beds).
- An sfx on every visible action: whoosh/swish on whips and fast moves, pop on props appearing, ding on ideas,
  boom/riser on reveals, thud on falls, heartbeat under tension.
- Music: ONE background track per video, picked from the whole script's mood; off under environment beds
  (see SKILL.md). Silence plus one sfx before a twist.
- **Action sounds** (kaomei autopilot-sound-system, shotcraft sound-design). Each cue needs a visible cause, a
  place (close, far, offscreen) and a reason. Its loudest point lands on the action, not the file start.
  Have now: footsteps, room doors. Wanted list, added as sounds are sourced:
  paper/book/money/cloth (e.g. a hand on a shoulder) on the contact frame; keys, locks; phone ring, pick-up and a
  phone-filtered far voice; cups; typing cut to the typing length; chalk/pencil; light-switch click; camera
  shutter for a photo freeze; items landing one by one as quieter pops (too fast to count = one swoosh); a whoosh
  only on a real fast pass or a motivated whip (never on a plain zoom or cut); one boing/squeak for a comic
  reaction; a record scratch or rimshot for a punchline stop; riser, impact ~1.2 s later, sparkle tail for a big
  reveal; heartbeat only for one character's fear; traffic, animals and weather as one-off sounds over the bed.

## Storyboard review checklist (run on every storyboard sheet)
1. Every face is visible and readable (not cropped, not covered by an arm, prop or overlay).
2. Nobody is cut off at the frame edge unless intended; feet are on the floor (not floating) unless flying.
3. The picture matches the narration line it sits under (right place, right object, right emotion).
4. Overlays and bubbles don't cover faces and are readable; numbers and facts are correct.
5. Consecutive shots differ in frame size or angle; the camera move suits the beat.
6. Lying/sitting people are on furniture, not in mid-air (use bed y≈640, chair, couch).
7. Colours and time of day are consistent within a scene.
8. The hero looks like the hero (no accidental `look` override left on).
Fix, re-run `timeline` + `storyboard`, and re-check only the changed shots.

## Common fixes
- Arm crossing the face → use a different pose or flip `facing`.
- Character too small in a wide → use `fs` or `ms`, or move them to y 960.
- Empty-looking frame → add a foreground object at z 1.35 and a prop or overlay.
- Shot feels static → `orbitL`/`orbitR`, or timed poses/faces.
- Overlay over a face → move it (`x`, `y`) to the other side.

## The look (measured from the top channels; see episode-format.md for the fields)
- **Pace:** see `scripts/retention.py` (the one live set of numbers).
- **Cuts come from changing shot size**, not motion: wide → insert → medium → close-up → reaction. Never two
  neighbours with the same size and set (validate warns).
- **Light from a source:** every shot has a visible light (lamp, window, sun, screen, fire) and the subject stands in
  or against its pool. Mid-tones are dark (the veil does this); nothing is evenly lit.
- **The character pops:** the face is the brightest, sharpest thing nearby; rim light on the lit side.
- **Depth:** a dark blurred foreground in about a third of shots (automatic); soft backgrounds on close-ups (automatic).
- **The world is full:** wides show many designed objects and **people**. Use `crowd` for every public place
  (school, street, court, prison yard, office). Empty rooms only when emptiness is the point.
- **Camera bursts** on the odd act, the laugh, the anticlimax, the reveal (`camera.burst`).
- **Acting matches the line:** expression and pose say it without the voice; reactions land 0-3 frames before the word.

## Storyboard self-check (add to the checklist above)
1. One read in a second at phone size. 2. Sizes change shot to shot. 3. A visible light in every shot.
4. The hero pops. 5. Depth: foreground in ~1/3, soft backgrounds on close-ups. 6. Public places have people.
7. Perspective holds: feet on the floor, nobody floating. 8. Acting matches the line. 9. Continuity: same crowd seed,
same set, same props per place. 10. Ours: nothing resembling a famous character, channel hero or brand.

## Toolbox (pick per story; from the 2026-12 repo read)
- **Every shot is a change** (kaomei b4/b3, shotcraft R1): before, a visible in-between, after, then a hold of
  at least 1 s on a key fact or payoff. A reveal shows the in-between, not just two stills.
- **Prop ledger and hand-offs** (kaomei storyboard template). For each prop: where it starts, who passes it to
  whom, where it ends. Nothing resets across a cut. Each shot ends on a pose, direction, object or move that
  the next shot picks up.
- **Size follows emotion** (vox beat-layer, shot-composition). Wide → medium → close-up builds to a peak.
  Close-up → wide is for a reveal or an ending. For time passing, pan the same way each beat. Left-to-right
  reads as progress; right-to-left as going back or tension.
- **Gesture shape** (kaomei b6). Anticipation, weight shift, action, recovery. Decide what the viewer must
  notice first. Comedy: hold a deadpan reaction 0.5–2 s after the joke.
- **Energy map** (vox, motion-art-direction). Low open, build, one peak "wow", settle. Pick the hook type
  (surprising stat, direct question, mistake callout, outcome tease, pattern interrupt) and the ending type
  (hard cut, or a last line that echoes the first).
- **One hero per frame.** The eye goes size → contrast → colour → position. Parallax about 0.2 / 0.6 / 1.2 for
  back / mid / front. Nothing crosses more than a third of the frame in one unbroken move without an extra key
  or a change of scale.
- **Fresh-eyes review** (optional, shotcraft final-review). A clean-context reviewer checks the final video
  against the checklists without being told why choices were made. Early drafts lean one notch slower: their
  testers always said "too fast".

## Rhythm rules (from video-shotcraft, vox-director, hbg-life-simulation)
- Rotate framings: wide, medium, two-shot, over-the-shoulder, hand/object insert, symbolic insert. About 1 shot in 4
  should tell its part without a face (hands, an object, a silhouette, a place).
- Hold a picture 4-8 s; 12 s at most. A new picture whenever the place, the action, who has the upper hand, the
  object in focus or the time changes.
- Every big device is the star of ONE moment per video: a dolly-zoom, a freeze-frame, a split screen. Frame-wide hits
  (shake + flash + hit) at most 3 per video, or they stop landing.
- Let motion drop for the point: a near-still frame (`"move": "slowPush"` or a held pose) on the payoff line, after busy
  shots, reads as "this is it".
- A shot that continues an effect starts from its settled state; it never replays the effect.
- Repeated cues alternate between takes and get quieter (the sound plan does this).
- Recurring characters keep their identity bridges in every scene and age: the same hair shape, colours and one mark
  (scar, glasses, mole). Never change them between episodes without the owner's OK.
