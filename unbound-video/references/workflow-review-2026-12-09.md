# Workflow review, 2026-12-09 (owner: "review whole workflow, properly, no skips")

Evidence: the staging session's own transcript (tool timings), HOLD.md timestamps, two independent read-only audits
(docs: SKILL.md + every references/*.md; code: unbound.py, gates/*, stagecheck, board, render, stop hook), and the
reference-repo survey. Nothing was changed while reviewing.

## Where the staging time actually went (c01-c03, 15:20-17:10 local, 111 min)
- Model thinking and writing (stage files, fixes, reasoning): ~65 min (60%).
- Tools running (timeline, stagecheck, board, peek, room builds): ~40 min. Rendering is NOT the main cost.
- Board reviews: c01 had 8 reviewer runs, c02 7 so far. SKILL.md allows 2 (one review + one re-review of changed lines).
- ~12 new engine pieces were built mid-chapter (poses, counter, waves, aurora, door slam, night variant).

## A. Root causes (why the builder makes errors the reviewer then finds)
1. Prevention rules are text to read, not commands. staging-checklist.md (10 items), "peek after each block",
   "review budget" are all on paper; none is enforced, so under pressure they are skipped (peeks: 1 per chapter, not per block).
2. Checks test mechanics, not meaning. Specific gaps:
   - Night: continuity checks only room.json "time" of 3D plates; ignores grade/veil/tint; dusk passes as night.
   - Sound source: soundcheck accepts any sfx near the word (a pop satisfies a fall); no source-on-screen test.
   - Written text: overlay `at` takes the first occurrence in the chapter; early placement is silently clamped; text content never compared.
   - Counts ("three rooms"): no check at all.
   - Reach: only checked for contact on cast; props/handles/walls never.
   - Verb check is not run inside `timeline` (only in `gates`/`render`) -> guaranteed extra round.
3. Builds are discovered during staging. canshow checks narration words, not the show table's poses/props/fx.
4. The reviewer re-asks what stagecheck already proved (visible, hidden, overlap) with 4+ questions per line, so every round finds new "no"s.
5. Staging chat is also the engine-development chat: ~40 engine changes mid-chapter re-open earlier chapters.

## B. Time wasted by the code
- `board` deletes and re-renders every still each round (could re-render only lines whose frame signature changed: ~8x less).
- `render` re-runs a full stagecheck on an unchanged timeline.
- `timeline` runs the same spaCy pass twice.
- storyboard / seams / peek / board each launch their own Chromium.
- Board stills use the slow PNG screenshot, not the fast capture the video render uses.

## C. Stop hook / state bugs
- Hook checks EVERY episode touched in 3 days, not the session's own: other chats get blocked by staging's in-progress fails.
- Any command updates gates.state.json, which voids HOLD.md -> HOLD.md must be rewritten after every command.
- Failed keys never clear until that exact command reruns; an owner waiver does not show until the next board.
- gates.state.json write is not atomic (two chats can clobber it).
- If another chat is rendering, the hook silently lets everyone stop (hides fails).

## D. Docs: contradictions and bloat
- A staging session is told to read ~106 KB (~26k tokens) before staging; ~185 KB total in references.
- locked-decisions.md lines 272-382 = old 11-step workflow (has `all`, per-chapter music, STOP optional) contradicting SKILL.md.
- directing.md: handheld breathing, ambience on every shot, 3 different pacing numbers (retention.py is the real one).
- SKILL.md workflow list (steps 1-10) is out of date vs its own pipeline-2 order (designs missing, render-per-chapter vs draft first).
- SKILL.md line 163 is a 2 KB changelog line, not rules; `seams` lives only there and was never used.
- Stale files: plate-prompts.md (painted plates, now banned), staging-plan.md (says APPROVED), overlay-research.md, setup.md music/voice tables.
- series-log.md has no rows, so "differ from the last 3" checks nothing.
- HOLD.md has become a 17 KB design diary; HANDOFF.md is hours older than HOLD.md.

## E. Phase-order problems
- Voices chosen after show tables -> re-voice, re-fit, re-snap. Choose cast voices with designs.
- No pilot: style-wide errors are found 9 times instead of once. Do c01 as a pilot (stage, board, short draft, owner yes), then freeze rules.
- Owner sees boards only every 3 chapters; owner questions arrive one by one. Batch per phase.
- Design rounds unlimited (15+ for bunker); script reads unlimited (7 files). One-sheet-one-yes worked when tried.

## F. Dead / inconsistent code
- tools/stagecheck_next.mjs: stale fork, referenced nowhere.
- Thresholds: shortshot 1.45 vs message 1.5 vs camplan 1.5 vs autodirect 1.6; textsmall h<31 vs comment 28; headroom "warning" that fails.
- Waiver `why` minimum is 8 chars in some places, 4 in others; a script waiver "c03 s7" never matches.
- `still_hash` (48x27 luma) can carry a stale "yes" after a small change.
- issues: every preview render makes all closed proof frames stale.
- Lint "warnings" block; retention only runs on a whole-episode timeline, so it fails late.

## Fix plan (proposed, not done)
1. Enforce, don't advise: review-round counter (round 3 = owner list); per-block peek count; checklist items as timeline output.
2. Meaning checks before any board: night luma band per `when` (incl. grade/tint); sound `src` on screen; text-on-its-word both sides;
   number+noun counts; reach for props/items; verb check inside timeline.
3. Build pass before chapter 1: canshow over the show table -> one build list -> build all -> one owner sheet.
4. Slim reviewer: blind pass + only questions code can't answer; P0/P1 with exact fix; stranger test.
5. Cheap rounds: re-render only changed stills; reuse stagecheck result in render; one spaCy pass; fast capture for stills.
6. Hook: scope to the session's episode; atomic per-chapter state; waivers apply immediately; HOLD not voided by every command.
7. Docs: SKILL.md to ~6 KB of rules; old workflow + changelogs to CHANGELOG/archive; delete stale files; pre-staging read ~15 KB.
8. Phase order: voices with designs; c01 pilot then freeze; owner batches per phase; caps on design rounds and script reads.
9. Time budget: phase.log with wall time per command; targets (stage <= 40 min, board <= 2 rounds); report real times.
10. Clean-up: delete stagecheck_next.mjs; unify thresholds and waiver rules; fix still_hash, issues staleness.

---
## Second pass (same day): the fix plan checked against real data and code

### Every board rejection from all 15 review rounds (c01-c03, ~75 "no"s)
| Kind | ~count | Caught by code before a board? |
|---|---|---|
| Named prop too small to recognise (phone, lamp, marker, tin, counter, box, suit) | 15 | yes, if the shot card says how big (probeMust area; today's 0.12% floor is far too low for key props) |
| Motion too small to see (shake, blackout dim, door slam, dial swing) | 12 | yes, before/after state on the card, compared on the strip |
| People just standing while the line describes an action | 12 | partly: card "reads" + an act/anim target required |
| Morning/night not visible in the windowless bunker | 9 | yes, at spec level (shot time/veil/grade vs row "when"); a luma check would NOT work (bunker night plate 98.5 vs day 97.9; the miss was hue) |
| Face: blink caught (reads as wink), sleepy eyes, mouth shut on a "talk" act | 7 | yes: no blink within 0.2 s of a board frame; reported speech uses a gesture act, not talk |
| Claim not drawn ("three rooms", "people", "face white") | 3 | no: decide at show-table time with the owner |
| Physical: standing on chair reads as floating; dog half out | 3 | partly |
| Sound source not visible / reach to props | 0 | -> sound-source and prop-reach fixes DROPPED |
Also: the same "no" came back 3 rounds running (night, hatch shake, wink): fixes went back to review unseen by the builder.
The reviewer flipped verdicts on the same frames (night L2, radio L8-10): rounds spent on reviewer variance.

### Corrected plan (ranked by rejections prevented / risk)
1. Shot card per show row, written before staging: reads, light, shot, key-prop size, before->after change, faces, sound.
   Code checks size / change / light / blink / shot+pose before any board. Covers ~50 of 75.
2. Round counter: round 3 = one owner list. Resets on the owner's answer; an engine change is not a round.
3. Builder opens every changed still before a re-review (the repeat-"no" fix).
4. Reviewer precedents per chapter (e.g. "caption + radio waves shows a broadcast line"), carried into later rounds.
5. Verb check inside `timeline` (pass full ep + _verbs; boarded chapters stay exempt). Small, zero risk.
6. Cheap rounds: re-render only stills whose sig changed (+ engine hash + image mtimes); reuse stagecheck in render.
   Versioned so c01-c03 carried reviews are not reopened.
7. Hook: scope to the session's episode (marker file), HOLD valid until the failing set changes, waivers clear at once,
   atomic per-chapter state. Keep busy().
8. Bugs: SOUNDISH substring match ('pop','hit','body'); `waived_text` ignores `where`; overlay `at` early-occurrence flag;
   issues staleness keyed to timeline hash; stagecheck_next.mjs delete; shortshot message (not the number).
9. Docs: archive (not delete) staging-plan, overlay-research, plate-prompts; old workflow in locked-decisions only with the
   owner's yes; add episode 1's series-log row.
Safety: every new check behind a pipeline-3 switch, and a frozen-episode test proving c01-c03 results unchanged.
Dropped: luma night check, sound-source check, prop reach, automatic counts, per-block peek counter, unenforced time targets.

### Rules that don't make sense or cause rounds
1. Bunker is `time: 'any'` (code: looks the same at every hour) but the reviewer asks "is it lit for night?" -> ~9 rejections. Owner must decide how a windowless room shows night.
2. Mouths shut during narration vs `act:<who>.talk` on narrated reported speech -> "talking not readable" rejections.
3. Every noun of a descriptive list becomes a "clearly readable" must (street lamps, transformer, copper sheets) -> tiny background items rejected. Needs two tiers: key prop (big) vs set dressing (present).
4. "Max 1/3 of words skipped" forces junk mappings ("crackling" -> shelves, "shine" -> set) that create meaningless musts.
5. Show-what-is-said applied literally to scale/description claims ("three rooms", "every light in the city", "people"): decide per line at show-table time.
6. Review cap exists (SKILL.md:165) but nothing enforces it; "never weaken a check" + no cap = loops.
7. Stop hook blocks every chat while any episode fails; HOLD.md becomes a diary.
8. Gate 3 "build now" + "rules frozen per episode" -> mid-chapter builds reopen chapters.
9. player.js:298 still defaults handheld 0.4 on the unplanned-camera path while SKILL.md says no handheld (planned path at :230 has none): verify nothing uses it.
