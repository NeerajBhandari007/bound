> **LOG, NOT RULES (2026-12-09 workflow review).** A development history of the staging rebuild. The rules are SKILL.md and
> the checks in tools/stagecheck.mjs; where this file says "APPROVED" or gives an order of work, that is history.

# Staging and camera plan (APPROVED by the owner 2026-12-07; side characters move to the v2 rig)

**Why this plan exists:** the test-voices review kept finding the same problems after every patch:
- people walked through walls;
- a hand was hidden behind the body;
- camera moves had no reason;
- "behind you" was staged in front of the hero;
- people teleported or vanished between shots.

The cause is in the design, not in any one video. The plan below comes from:
- the reference repos (animeStudio DIRECTOR.md and check.ts, vanshs22 KIT-ENGINE/CHARACTER_QA/SCENE_LOGIC, kaomei b3/b6, kelano86 look/traps, fahniazz motion-camera, thuann STYLE_BIBLE, vox-director beat-layer);
- film literature: He, Cohen & Salesin 1996 *Virtual Cinematographer*; Galvane et al. 2015 *Continuity Editing for 3D Animation*;
- the 180-degree, 30-degree and lead-room rules.

## Root causes found in our code
1. **Shots are separate worlds.** Every shot lists its own people and positions, so people jump or vanish at a cut. There is no shared "who is in the room, and where".
2. **Sets have no map.** Rooms are drawn with side walls, but nothing says where the floor is, where the walls are, or where the doors are. The classroom has no door.
3. **The far-arm fix only exists in the v2 rig (the hero).** Every side character uses v1, so the teacher, guard, mom and friend hide a hand in talk, point, think, phone and pointUp. Nothing tests the whole cast.
4. **The camera is per-frame guesswork.**
   - A random move is picked for each cut, plus handheld noise.
   - The director cuts on every name.
   - The engine "clean framing" slides the camera every frame, which can jump.
5. **Words are not turned into staging.** "Behind you", "whispers", "walks in" and "turns" have no meaning in the planner.

## The plan

### 1. Scene blocks (animeStudio "blocks")
- One block = one place over a run of narration. The cast is set once: who is there, their mark, and their facing.
- Beats happen at words: enter, exit, walk to a mark, turn, sit, point at someone.
- Shots become camera views of the block, so people never jump or vanish at a cut.
- Places are **marks** or **people** ("near mom, on her left"), never raw x numbers.

### 2. A map for every set and plate
- Each set and plate gets a `stage` block:
  - the floor band (feet line, near to far);
  - wall polygons;
  - named marks;
  - exits: doors, back, front, and the open frame edges where they really are open.
- Missing doors get added. The classroom gets a door.
- `enter` / `exit` start or end beyond the set bounds or at a door. Nobody is visible before their entrance.
- The checker fails any foot off the floor, or any body crossing a wall (vanshs22: "the hero walked through the door leaf").

### 3. Narration turned into staging (kaomei: "if narration names a behaviour, show it")
- "walks/steps/comes in, enters" → an enter beat at that word.
- "behind X" → enters upstage of X, on X's back side; X turns or reacts after 0.1–0.25 s.
- "whispers to" → moves next to the listener.
- "turns", "leaves" → turn or exit beats.
- A lint fails when the narration names an action that has no beat.

### 4. Acting
- Listeners: still. They get blinks, small eye darts, and gaze on the speaker. They react 0.1–0.25 s after the word.
- No idle gesture loops (mromidev: holds measured as frozen; kaomei's deletion test).
- The speaker gestures on stressed words only, with the hand nearest the listener. Only one person gestures at a time.

### 5. Arms, one rule for every rig
- Draw order follows the view: far limbs first. An **active** hand (gesturing or holding) is drawn in front of the torso.
- A resting far hand peeks out past the body edge.
- The rule lives in shared code, so v1, v2, the bot and any future rig get it.
- Separate design question for the owner: should side characters move to the hero's v2 rig for one consistent style?

### 6. Camera (animeStudio "conversation" mode + Virtual Cinematographer idioms)
**Shot sequence**
- Every block opens with a wide establishing shot.
- For dialogue: no cut on every line.
  - Hold a stable framing of the people talking.
  - Re-frame only when those people change, at most every 12 s.
  - A small re-frame blends over 1.2 s; a big one (over half a frame or 40% zoom) is a cut.
  - When the speakers stand far apart: one single per speaker, the speaker 30% in from the far side so the listener's side stays open. Cut only when the speaker changes.
- Entrances: hold wide, or re-frame **toward** the newcomer as they come in. The camera never frames someone who is not there yet, and never moves away from the action.

**Camera moves**
- About 80% of frames hold.
- At most one move per shot (no push + pan together), and every move has a reason:
  - follow a walker in their direction;
  - push in on a reveal or emotion;
  - re-frame for a newcomer.
- No random auto moves, and no handheld by default.
- Never zoom in and then out back-to-back. No "back to wide, then close again" without a story reason.
- At most 3 crash zooms or impacts per video.

**Cuts and framing**
- Minimum shot 1.5 s; target average shot length 3–5 s (Galvane log-normal).
- Every cut changes shot size by at least one step, or changes who is in frame. No jump cuts.
- 180-degree rule: the left/right order of people never flips at a cut unless we saw them move.
- Framing:
  - nobody cut by the side or top edge (only the bottom may crop);
  - the speaker's head stays between 6% and 94% of the width;
  - lead room on the side a person faces or walks toward.

### 7. Checker before every render (numbers, no eyeballing)
- Fails on: feet off the floor or through walls; teleports (a big jump with no walk); anyone visible before their entrance.
- Fails on: a speaker off-screen during their line; side or top crops.
- Fails on: a hidden active hand, measured from the rig anchors against the torso box.
- Fails on: a shot under the minimum length, a jump cut, a 180-degree flip, an unmotivated or back-to-back zoom move.
- Fails on: a narration action with no beat.
- Then a contact sheet every 0.25 s, looked at before the owner sees anything.
- A cast pose test (every character × every pose × both facings) runs whenever a rig changes.

## Order of work (each step tested before the next)
1. Arms rule in shared code + the cast pose test. Small, and fixes the most-repeated complaint.
2. Set maps and the checker for floor/walls/entrances (classroom + kitchen first).
3. Blocks: a persistent cast across shots, with marks and enter/exit/turn/walk-to beats.
4. The camera planner rewrite (conversation mode, idioms, motivated moves, cut rules).
5. Narration-to-beat lints.
6. Re-make test-voices with the new system, and do the contact-sheet review.

## Additions from the 28-repo survey (see repo-survey.md)
- **Step 2 (set maps):** use kelano's room coordinates `(u, w)` with `stand()`, which gives the feet point and the depth scale. Places are relations (beside X, against the back wall), never raw pixels.
- **Step 3 (blocks):** borrow from animeStudio.
  - `spaceOut` keeps people from overlapping.
  - Dialogue turning: the listener turns 0.25 s before the line, and no turn comes within 1.2 s of another.
  - `life.ts` adds a blink on every turn or face change, listener eye darts, a nod on stressed words, and a surprise reaction.
  - An `armBusy` list: an arm that holds something never gestures.
- **Step 4 (camera):** use animeStudio's conversation-camera numbers.
  - A small re-frame (centre shift under 0.35 W, width ratio under 1.6) blends; anything bigger is a cut.
  - smoothDamp in log-zoom space.
  - `band()` locks the vertical framing.
  - Each move is finished by the first stressed word of its phrase (vanshs22) and carries a `why`.
  - Pick the front/side view at each camera key, never mid-move.
- **Step 7 (checker):**
  - vanshs22 `check_slide`: ground speed must match the walk cycle, which catches walking on the spot.
  - The verb lint: "pointed" needs a point beat.
  - animeStudio `check.ts`: nobody appears inside the frame, nobody walks backwards, a speaker frozen through a 2 s line fails.
  - OpenMontage variety check: no shot size over 50% of shots, never 3 same-size shots in a row.
  - Defects must persist 3 frames before they count.
- **Review:** fahniazz beat sheet, one frame per phrase with that phrase as its caption, in addition to the 0.25 s contact sheet.
- **Later (sound/voice, after step 6):**
  - kelano pause tightening;
  - explainroo two-pass speech check;
  - SFX placed in the pause after its word;
  - TTS EQ chain;
  - reuse identical frames on holds to speed up renders.

## Progress
- **Step 1 (2026-12-07):** arm rule in v1 + v2; `tools/cast_pose_test.py`. The v2 side cast is in `config/brand.json`.
  - Its looks still need the owner's explicit OK. Backup: `brand.json.bak_cast2`.
- **Step 2 done (2026-12-07):**
  - `engine/lib/stage.js` gives every set a map: room `(u, w)` coordinates, `stand()`, doors, marks and exits. Outdoor sets get a floor band.
  - The room is drawn from the same geometry. Room layers sit on the actors' plane (z = 1); the old depth is kept only for blur.
  - `sideDoor` element; classroom and kitchen have a left door.
  - People beyond a doorway are clipped to the door opening.
  - Scale comes from depth.
  - `mark` works on actors and path keys.
  - "Walks in" goes through the nearest door. Auto walks are shortened to stay on the floor.
  - `tools/stagecheck.mjs` (wall, floor, pop, teleport, onspot, glide, size; 2-sample persistence) runs as the `stagecheck` command and gates `render`.
  - Results: the old test-voices build FAILS the wall check (the hero walked through the left wall). The rebuilt one PASSES.
  - Left for steps 3–4: "behind you" blocking (the guard ends beside the hero), and camera cuts that frame an empty spot.
- **Step 3 done (2026-12-07):**
  - `scripts/blocking.py`: chapter `blocks` with a persistent cast and beats (enter, exit, to, turn, pose, face).
  - Places can be relations: behind, beside, front.
  - spaceOut keeps people apart, including when one stands in front of another at a different depth.
  - Dialogue turns: the speaker turns 0.2 s early and listeners 0.25 s early, with a 1.2 s gap between turns.
  - Someone who arrives behind X makes X turn to look.
  - A point at someone within arm's reach becomes a talking gesture, so the hand isn't hidden.
  - Listeners stay still (act false); speakers keep their talking hands.
  - Engine: timed `facings` keys with a blink on each turn; walkers always face the way they walk.
  - test-voices c01 is rewritten as one classroom block. stagecheck PASSES. The wide 0.5 s contact sheet reads correctly: the hero comes in by the door past the teacher, the friend walks over before whispering, the guard comes in behind the hero, and mom comes through the door.
  - Next is step 4: the camera still cuts to framings the story doesn't need.
- **Step 4 done (2026-12-07):** `scripts/camplan.py` is the conversation camera for blocks.
  - Wants: an establishing wide, speaker+addressee two-shots, entrances (newcomer + the person they come to, full figure; nobody to come to holds wide), strong reactions as close-ups only when clean, and shot requests (`on`/`frame`).
  - Schedule: at least 1.5 s between changes; a change that comes too soon waits its turn.
  - Moves: small re-frames blend with smoothDamp in log-zoom (~1.2 s); big ones cut. It looks 0.4 s ahead to anticipate walkers.
  - Framing: heads 10% from the top with hair allowance, lead room on the facing side; a single when the group is too wide.
  - Side crops: a neighbour is slid out only if that cuts nobody else, otherwise taken in. Close-ups tighten first; if no clean close-up exists the cut is dropped, and a requested one becomes a group shot.
  - Engine: `camera.track` keys, linear with log zoom, two keys at one time = a cut. Planned shots are exempt from the old "same move" lint.
  - stagecheck adds crop (still frames), speaker (talking out of frame) and shortshot (< 1.5 s).
  - test-voices: 7 cuts and 1 blend in 31 s; stagecheck PASS; the 0.25 s contact sheet is clean. The final mp4 is rendered.
  - Known small issue: a talking-hands arm can reach past the frame edge (the guard at 20 s).
  - Next is step 5: the narration-to-beat lint.

### 3D-room backgrounds (7 Dec 2026, owner: "we decided on 3D backgrounds")
- Indoor places are three.js rooms (`locations/w3d/rooms/*.js`, shared `kit.js`), rendered once by `tools/room3d.mjs`
  into a 4800x2700 plate, one cut-out per piece of furniture, and `room.json` (the stage map from the 3D scene).
- `stage.js` `of3d`: (u, w) mapped onto the metric floor through the camera projection. Blocking, camera planner and
  checker work unchanged. New region `furniture`; `Stage.ground` gives distances in body heights.
- Furniture cut-outs are set layers with `ySort` (sorted with the actors by feet height), so people behind a desk are hidden by it.
- Blocking:
  - walks route around furniture and around people standing still (a shortest path through obstacle corners);
  - standing spots must be standable: not in furniture, not hidden behind it, inside the neutral frame, and not overlapping anyone on screen.
- Camera planner:
  - who is in a shot is fixed for the whole segment (no mid-shot whip pans);
  - close-ups are checked over their whole hold;
  - MAX_ZOOM is 2.4.
- First room: `classroom`. test-voices remade on it; stagecheck PASS.

- 2026-12-07: step 5 done (owner "yeah do it"). `scripts/narrlint.py`: `find` reads action phrases from the narration
  (subject = cast name / alias / "you" / he-she-they; skips dialogue, questions, "if/would/when", negations;
  handles -ing forms), `autofill` adds turn / pose / face beats to blocks, `check` matches every phrase against the
  built shots (moves, from/until, poses, faces, facings, own lines) and fails the timeline. Blocking: a turn toward
  someone not in yet waits for them to come in. Camplan: someone walking out is dropped from the framing, and a
  mid-segment change of who is in frame is a blend-or-cut decision (no half-second push-ins).
  Test episode: episodes/test-narration.
