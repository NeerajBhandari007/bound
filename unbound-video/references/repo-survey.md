# Best ideas from all 28 reference repos (survey 2026-12-07)

All paths are under `c:\youtube\unbound\claude\reference\`. Items marked → plan are folded into `staging-plan.md`.

## Staging and the set map
- **kelano86 `engine/room.tsx`, `furnish.tsx`.** Room coordinates `P(u,v,w)`: u runs across the room, w from the back wall to the camera. `stand(R,u,w)` returns the feet point and a depth-correct scale. Blocking is written in (u,w), never pixels. → plan step 2
- **vanshs22 `references/PLACES.md`.** Places are relations (`beside:`, `against:'back'`, `wall:`), never guessed coordinates. → plan step 2
- **animeStudio `cast.ts spaceOut`.** A spacing solver that uses each character's front and back width. **`hiding.ts`** flags two people overlapping. → plan step 3
- **mromidev `world.ts` sight-line culler.** Rays from the lens remove any set box that blocks the view. → later, if walls get in the way

## Acting and life
- **animeStudio `life.ts`.** → plan step 3/4
  - A blink on every head turn or expression swap.
  - Listener eye darts every 1.4–2.6 s.
  - A head nod on stressed words (the longest word in the clause, plus the last word).
  - A squash/stretch surprise reaction.
- **animeStudio `dialogue.ts`.** The person spoken to is found by name, else the nearest person. The speaker looks 0.2 s before the line, listeners turn 0.25 s before. No turn within 1.2 s of another turn.
- **animeStudio `gestures.ts`.** An `armBusy` list (an arm holding something never gestures). The hand arrives 0.15 s before the word.
- **fahniazz `acting_gap.md`.** Numbers for these motions:
  - body keys overshoot about 28%, then hold;
  - an anticipation dip of 25% over 4 frames;
  - listeners mirror the speaker 2–3 frames later.
- **mromidev.** No life on extras outside their cue windows. Walk stride is tied to speed so feet don't skate.
- **ricks-clip `toon.ts`.** Emotion-aware mouths: an angry "ee" keeps its teeth, a smile stays a smile. → upgrade to our 4 mouth shapes later

## Camera
- **animeStudio `camera.ts conversationCamera`.** The exact numbers for our planned conversation camera. → plan step 4
  - Re-frame at most every 12 s.
  - A small change is a centre shift under 0.35 W and a width ratio under 1.6; it blends over 1.2 s. Anything bigger is a cut.
  - If the group won't fit, show the speaker alone, 20% in from the side away from the listener.
  - `band()` locks the vertical framing, so the set doesn't bob.
- **animeStudio `core/camera.ts`.** smoothDamp (a critically damped spring) and zoom done in log space. This replaces our ease moves. → plan step 4
- **vanshs22 `GRAMMAR_DECODED.md`.** → plan step 4
  - DRIFT moves (×1.4 push over about 1.4 s).
  - BURST moves (×2.5 in 0.3 s), about one every 11 s, kept for reveals.
  - A move must be **finished by the first stressed word** of its phrase.
  - Every move carries a `why` field.
- **mromidev.** Pick the front/side view at each camera key, not per frame, so nothing pops mid-move.
- **OpenMontage `variation_checker.py`.** Fails when one shot size is over 50% of shots, or 3 same-size shots come in a row. → plan step 7
- **fahniazz `lessons.md`.** At most 2 people side by side in a medium shot. Shots in one place all look the same way. Never pop props in.

## Checkers (numbers before render)
- **animeStudio `check.ts`.** → plan step 7
  - Speaker head inside 6–94% of the width.
  - No one appearing inside the frame.
  - No walking backwards.
  - Limb speed limits.
  - A speaker frozen through a 2 s line fails.
  - A hand over the face fails.
- **vanshs22 `engine_checks/`.** → plan step 7
  - `check_slide`: ground speed must match the walk cycle. This catches **walking on the spot** and gliding.
  - `check_walkview`: no walk seen head-on.
  - A defect must persist 3 frames before it counts.
  - **The `kit_verbs.json` verb lint**: "wrote" needs a pen, "pointed" needs a point.
- **ricks-clip `validate_plan.py`.** A 40-check FAIL/WARN/PASS validator: spacing, props on the ground, spoken props on screen, no blinks during speech.
- **ricks-clip `short_qa.py`.** After render: black or white frames, frozen spans, one-frame "pops", loudness.
- **fahniazz `beat_sheet.py`.** One frame per phrase, captioned with that phrase, to check that the picture shows the line, everyone is whole, and no face is covered. → contact-sheet review

## Voice and sound
- **kelano `voice.py`.** Tightens pauses after TTS by punctuation (word 0.12 s, comma 0.2, sentence 0.3, question 0.45) and shifts word times to match. Fixes slow Edge/Kokoro pacing.
- **explainroo `qa.js`.** Two-pass speech check: transcribe the voice alone and the final mix. A word lost only in the mix means the music is too loud.
- **lemo-opuscar `asr_check.py`.** Re-transcribe each TTS line with 0.6 s of padding; regenerate on a mismatch.
- **explainroo.** `{shown|spoken}` spellings fix TTS mispronunciations.
- **kelano `mixcheck.py`.** Flags any moment where SFX or music comes within 3 dB of the voice. A sound hit lands in the pause **after** its word.
- **vox-editorial.** TTS EQ chain: high-pass 85 Hz, −2 dB at 350 Hz, +2.5 dB at 3 kHz, de-ess. Compression 3:1.
- **kaomei.** 774 licensed SFX. **video-shotcraft**: 149 Mixkit SFX.
- **Already fine on our side:** `amix normalize=0` is already set (`unbound.py:1127`), and loudnorm is −14 LUFS.

## Story and retention (10-minute format)
- **OpenMontage `long-form.md`.**
  - Hook done by 0:30, a re-hook every 3–4 minutes.
  - Minor visual change every 20–30 s, a major one every 60–90 s.
  - Never more than 15 s with no change.
- **fahniazz Formula C.** A second-person ladder of "But… So… Except…", never "and then". This fits "What if YOU".
- **kelano `formula.md`.** Each power gets a word, a sound and a look, repeated. Escalation goes selfish → useful → uncanny. One real fact with a number.
- **hbg-life-sim.** A new visual whenever the place, action, power or focus changes. Split any shot over 12 s.

## Render speed
- **hyperframes.** Reuse identical frames on holds (big savings once the camera holds 80% of the time).
- **artemnovitckii.** Pipe JPEGs straight into ffmpeg; render shots in parallel, resumably.

## Repos worth cloning (found in the zhuyansen index)
- `Matteoikarieth96/cartoon-shorts-skill`: SVG cartoons in headless Chrome, the same stack as ours.
- `JDhruv14/line-art-animation`: SVG figures that walk and react.
- `yenceesanjeev/2d-character-sketch`.
- `feitangyuan/onetake`: a continuity checker.

## Where these stand (checked in the code 2026-12-15)
- **In the 2D builder:** spacing (`blocking.py spaceOut`), turn 0.2 / 0.25 s before a line, blink on a turn, eye darts, anticipation and overshoot, stride tied to speed, smoothDamp camera (`camplan.py`), camera moves with a reason, same-size-shot warning, hidden / text-over-face checks, buried-sound check, peak line-up, reuse of unchanged frames, frames piped straight into ffmpeg, both free sound sets (`import_reference_assets.py`).
- **In the 3D kit (`kit3d/life.js`, `lips.py`):** blinks, listener eye darts, nods on stressed words, early looks, hand 0.15 s early (a number to use), real mouth times.
- **Not in, on purpose:** the voice EQ chain (it changes voices the owner approved: needs a listen and a yes); automatic pause tightening (`fit` and `{pause}` set the pauses); other voice models such as VoxCPM2 or Qwen3-TTS (voices are locked).
- **Not in, could help later:** re-listening to each voice line to catch wrong words (`asr_check.py`, the whisper we use for timing can do it); a hand-over-the-face check; automatic label placement (d3fc-label-layout); shots drawn in parallel (this PC has one graphics chip, so no gain here).
- 3D tools and asset libraries: `references/full-3d.md`.

## Low value for us
manim, gsap, Ludots, remotion skills, film-animation-camera, parallax-doc, the Blender parts of ricks-clip.
