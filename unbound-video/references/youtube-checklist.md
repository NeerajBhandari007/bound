# Delivery and YouTube checklist

## Before upload
- [ ] Watched the first 30 s and skimmed the QA sheet; loudness ≈ -14 LUFS; no black gaps.
- [ ] Every fact in the video appears in `sources` and in `description.txt`.
- [ ] No copyrighted characters, logos, music or sound effects.
- [ ] Real people are historical/public figures, respectfully caricatured, and their lines are clearly dramatised.
- [ ] The story is new: different events from previous episodes, not the same script re-skinned.

## YouTube's monetisation rules (inauthentic content)
YouTube does not pay for mass-produced, templated or repetitive videos. Unbound stays on the right side by:
original scripts with real research, a consistent human-directed voice, unique stories and sets per episode,
and sourced facts. Keep a short production note per episode (idea, sources, voice) in case of a review.

## Upload (YouTube Studio)
1. Upload `final/<slug>.mp4`. Title from `upload.json` (or one of `altTitles` for A/B tests).
2. Description: paste `final/description.txt` (includes chapters and sources).
3. Thumbnail: upload your own thumbnail.
4. Captions: add your own captions (or YouTube's auto-captions).
5. Altered or synthetic content question: a stylised cartoon is not realistic footage. Answer "Yes" if any part
   could be mistaken for a real person or real event (e.g., a realistic cloned voice of a real person).
   When unsure, choose "Yes"; the label doesn't reduce reach.
6. Audience: not made for kids (unless it truly is). Category: Entertainment or Education.
7. Add to the series playlist; end screen → next episode in the series.
8. Shorts: upload `final/shorts/*.mp4` across the following days; link each to the full video (Related video).

## After publishing (feed the next episode)
- 48 h: check click-through rate and the first-30-seconds retention. Low CTR → title/thumbnail. Early drop → hook.
- 7 days: find retention dips in the graph and note which shot/beat caused them; avoid that pattern next time.
- Turn the best performer into a series (same power, new place).
