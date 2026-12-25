# On-screen text and number elements: research

Date: 2026-12-07. Scope: graphics that carry TEXT or NUMBERS on screen, in the style of IFOLOGY and MikoIf.
No captions or subtitles: neither channel has them.

## 0. What the two channels actually show

**Web search found nothing usable.** No wiki, Reddit thread, Fiverr gig or blog describes the overlays, fonts or colours of IFOLOGY or MikoIf. The notes below come from our own frame grabs: `references/look/contact_ifology.jpg`, `references/look/contact_miko.jpg`, and the Miko video sheet in the scratchpad (`mikovid_sheet.jpg`). The subtitles in that sheet are YouTube auto-CC, not part of the video.

**IFOLOGY (2.5D/3D rooms, flat black-head characters)**
- **Headline text, top-centre.** Examples: "94 CALLS", "BLAIR: $106", "SCHOLARSHIP" in quote marks.
  - Very heavy geometric sans, all caps (Poppins/Montserrat Black class).
  - White fill, thin dark outline, hard dark drop shadow.
  - "94 CALLS" has a slight perspective tilt with a 3D extrude.
  - The key word or value is in yellow (about `#FFD43B`).
- **Explainer title card.** "THE **WRITER** (1770s)" with "STILL WORKS" underneath: white, one word yellow, small sub-line.
- **Rule card.** "RULE OF 72": a yellow outlined title over a plain paper-coloured card, with a formula line under it.
- **Battery HUD, top-right.** A green battery icon with "99%" in green.
- **Subscribe bug.** A small dark channel-logo + "SUBSCRIBE" pill, bottom-right, appearing now and then.
- **Countdown timer pill.** The owner's example (a): a dark pill, clock icon, "0:40", pink glow border, top-left.

**MikoIf (2D characters over soft 3D backgrounds)**
- **Day stamp, bottom-left.** A tiny grey "DAY" above a big white "22". Under it, a dotted progress track with a glowing pink/red marker.
- **Thermometer + value.** A red thermometer with a bracket line and a white bold label, "~+3.5 °C".
- **Neon dial HUD, top-left.** A speedometer gauge ringed in pink/red neon, with a mini thermometer, while the character's brain glows.
- **Ironic quote stamp.** "AND GOOD MORNING": gold outlined letters with an underline rule, top-right, over a dialogue shot.
- **Chalk text in the world.** "98 METERS" painted on the grass. Chalk ghost outlines of people, and a chalk frame around a hand.
- **Speech bubble.** The owner's example (b): white bubble, tail, bold black "Rematch?".
- **Floating picture cards.** Small white rounded cards with an icon (a car) floating beside a head.

**Shared traits**
- Overlays are sparse: one at a time, short, never a transcript of the voice.
- One heavy sans family. White or cream text, one accent colour.
- Dark translucent pills for HUD data; neon glow only on HUD/tech elements.

## 1. Candidate elements

Effort: S = under half a day, M = about a day, L = 2+ days.

| # | Element | What it does in a what-if story | Look | Source | Have? | Effort |
|---|---|---|---|---|---|---|
| 1 | Timer pill (countdown / stopwatch) | Time pressure: "40 seconds to answer", "the power lasts 10 min" | Dark pill, clock icon, bold white digits, pink glow border; red pulse near zero | Owner example (a); kelano86 `studio/src/engine/ui.tsx` `HudChip`/`Dial` (SVG); hyperframes `registry/blocks/camcorder-hud` (REC dot, timecode) | Missing | S |
| 2 | Punch speech bubble | One-to-four-word punchline from a character ("Rematch?") | White rounded bubble, thick ink outline, tail to mouth, bold black display text, pops | Owner example (b); `engine/lib/overlays.js` `bubble()`; animeStudio `skills/animestudio-sets/references/fx.md` (say/think/shout) | Partly: bubble exists but uses the body font, typewriter on by default, no punch sizing | S |
| 3 | Key-word headline | A number, "NAME: $value" or an ironic quoted word, top-centre | Heavy white caps, dark outline, hard shadow, one word yellow, optional tilt/extrude | IFOLOGY frames; kelano86 `ui.tsx` `TitleCard` (accent word); fahniazz `engines/minecraft/src/minecraft/Overlays.tsx` `Hud` (outline via 8 offset shadows) | Partly: `big`/`caption`/`title` exist, but no two-colour words, top placement or quote style | S |
| 4 | Day / time stamp | "DAY 22", "3 HOURS LATER", "YEAR 2", time skips | Small "DAY" over big number, dotted progress track, glowing marker, bottom-left | Miko frame; animeStudio `caption style:place`; animated-shorts-kit wall calendar ("DAY 1/2/3") | Partly: `date` is typed text in a box, a different look | S |
| 5 | Stat pill + delta floater | Money, followers, IQ, calls, score that changes | Dark pill with coloured icon disc, rolling odometer digits, "+$500" floats up green / "-200" red | kelano86 `ui.tsx` `FloatLabel`, `Toast`; fahniazz `chickHud/Numbers.tsx` (Odometer: per-digit roll, a real carry chain); hyperframes `apple-money-count` (190px weight-900 count, back.out bump) | Partly: `counter` is a big centred number; no pill, odometer or delta | M |
| 6 | Phone: message thread + notification banner | Texts, DMs, "94 missed calls", news alerts | Phone frame; blue sent / grey received bubbles; typing dots; banners drop from top | hyperframes `registry/blocks/message-thread-reveal` (sent `#0a80f8`, recv `#262628`, radius 40, typing-dots bubble), `thread-message-stack`, `notification-cascade`, `macos-notification` | Missing (only a tiny `phone` prop) | L |
| 7 | Gauge HUD (dial / thermometer / battery) | Brain speed, body temp, energy, "99%" | Neon ring dial with needle; red thermometer with bracket label; battery with % | Miko frames; IFOLOGY battery; kelano86 `ui.tsx` `Dial` (ring + dashoffset), `Gauge` (bar turns red past `danger`) | Partly: `meter` bar only | M |
| 8 | Callout: draw-on circle / arrow + label | Point at a thing in the world: "the exit", "$3 coffee" | Hand-drawn circle or curved arrow drawing on, small label pill; or chalk text in the world | kelano86 `ui.tsx` `Marquee` (marching ants, corner handles, label tab), `Tag` (tick/cross draw-on); hyperframes `mk-callout-highlight`; Miko chalk "98 METERS" | Partly: `label` points at heads only | S-M |
| 9 | Toast / power chip | "COPIED", "PAUSED", "POWER: REWIND" | Small dark pill, icon + spaced caps, pops in/out | kelano86 `ui.tsx` `HudChip`, `Toast` | Missing | S |
| 10 | Tag with tick / cross | Yes/no answers, right/wrong guesses | Pill with value; red X or green tick draws on beside it | kelano86 `ui.tsx` `Tag` | Missing | S |
| 11 | Location tag | "Tokyo, 3 AM", "Principal's office" | Pin icon + place name in a pill, bottom-left; or italic name sliding in | animeStudio `caption style:place`; hyperframes `yt-lower-third` (timings 0.08-0.5 s) | Missing | S |
| 12 | Ironic quote stamp | "AND GOOD MORNING", sarcastic echo | Gold outlined letters + underline rule, top corner | Miko frame | Missing (`stamp` is a red rubber stamp) | S |
| 13 | Rule / explainer card | "RULE OF 72", a fact with a formula | Paper card, yellow outlined title, small formula line | IFOLOGY frame; `O.fact` | Have (`fact`); restyle only | S |
| 14 | Checklist | Plans, the rules of the power | Ticks drawing on one by one | `O.list` | Have | - |
| 15 | Warning sign / danger stamp | Risk, "DON'T" | Yellow-black triangle or red stamp slamming in with shake | `O.stamp`, `Props.exclaim` | Have (stamp); triangle missing | S |
| 16 | VS card | Rival vs you | Big yellow VS | `O.vs` | Have | - |
| 17 | Emotes (!, ?, sweat, anger, zzz, hearts, dizzy, sparkle) | Reactions over heads | Drawn glyphs | `Props.FX`; animeStudio fx table (durations 0.35-1.4 s) | Have | - |
| 18 | Sound-effect word | "BOOM", "CRACK" | Comic burst + tilted heavy text, scale punch | `bubble kind:'shout'`; FreeSVG comic bursts (CC0) | Partly | S |
| 19 | Map with route | Travel, escape plan | Dashed route drawing on, pin drops with bounce, ETA card counts down | artemnovitckii `skills/map-route/SKILL.md` (three.js; take the 2D idea only) | Missing | M-L |
| 20 | Before / after split label | Old life vs new life | Two halves, "BEFORE"/"AFTER" pills | `O.split` reserved | Missing | M |
| 21 | Health hearts | Lives left, damage | Heart row that blinks and jiggles on damage | fahniazz `chickHud/Hearts.tsx` (blink 20 ticks, jiggle at 2 hearts or fewer) | Missing | M |
| 22 | Selection box | "Copying" or picking a thing out of the world | Marching-ants rectangle, corner handles, label tab | kelano86 `ui.tsx` `Marquee` | Missing | S |
| 23 | Subscribe bug | Channel reminder | Small dark pill with logo + red SUBSCRIBE, bottom-right | IFOLOGY frames | Missing | S |

**How easy it is to port the sources**
- **kelano86 `ui.tsx`: easiest.** It is already raw SVG with time-based maths (`backOut`, `clamp`, strokeDashoffset). The JSX maps line-for-line to our template strings. Palette: pill `#0B0816`, text `#F6EFE3`, live `#FF8A3D`, good `#5BE08A`, bad `#FF5A4A`.
- **hyperframes blocks: tokens and timings only.** They are HTML/CSS + GSAP. Take colours, radii and timings, and rebuild as SVG.
- **fahniazz Numbers.tsx Odometer: maths only.** It is React; the digit-carry maths ports straight over.

## 2. Top 8 recommendations (priority order)

Shared tokens for all eight:

| Token | Value |
|---|---|
| Frame | 1920x1080 |
| Safe margin | 48 px |
| Font | Heavy sans, ideally Poppins Black/ExtraBold (OFL, same family as our Body.ttf Poppins Bold). Archivo Black (our Display.ttf) also works. |
| Pill dark | `#14101C` at 0.85 opacity |
| Text | `#FFFFFF` (or cream `#FFF6E0`) |
| Ink | `#1D1612` |
| Accent yellow | `#FFD43B` |
| Good | `#4EE08A` |
| Bad | `#FF4D4D` |
| Neon pink | `#FF4F9A` |
| Pop-in ease | back-out (cubic-bezier(0.34,1.56,0.64,1)): scale 0 → 1.08 → 1 |

Each element needs its own SFX tick or pop. **One overlay family on screen at a time.** Keep the bottom-centre strip (y > 900, x 480-1440) empty so nothing reads as a subtitle.

### 1. Timer pill (countdown / count-up)

**Where:** top-left, pill top-left corner at (48, 40).

**Shape**
- Height 84, rx 42; width = 96 + text width + 36. About 250 for "0:40".
- Fill `#14101C` at 0.88.
- Border 3 px `#FF6FAE`.
- Glow: a copy of the border stroke (6 px `#FF4F9A`) blurred with feGaussianBlur stdDev 8, at 0.6 opacity, behind the pill.

**Icon:** clock at (48+46, 82).
- Circle r 20, white stroke 5, no fill.
- Two hands, 4 px round caps, that turn with the time.
- Small top knob: rect 10x6.

**Text:** "M:SS", Poppins Black 56 px, white, left-aligned at x 48+84, baseline 40+62. Use fixed-width digit slots (measure "0" and centre each digit in its slot) so the pill does not jitter.

**Motion**
- In: scale 0 → 1 over 0.30 s, back-out, origin at the pill's left centre, plus opacity 0 → 1 over 0.1 s.
- Each second: the changing digit bumps scale 1.12 → 1 over 0.12 s.
- Last 5 s (or at `warnAt`):
  - Border, glow and digits go to `#FF3B3B`.
  - The whole pill pulses 1 + 0.05·sin(2π·t·2).
  - Optional 2 px shake on each tick.
- At 0:00: hold red 0.4 s, flash white once (0.08 s).
- Out: scale 1 → 0.9 + fade over 0.2 s.

**Params:** `from`, `to` (count down or up), `warnAt`, `x`/`y`, `color` (border/glow), `icon` (clock | hourglass | none).

### 2. Punch speech bubble ("Rematch?")

A new style of the existing `bubble()`: `kind:'punch'`, or the default when there are 4 words or fewer.

**Text:** display font (Poppins Black / Archivo Black), 64 px (52 px for 3-4 words), ink `#111`, no typewriter. Text appears whole, together with the bubble.

**Shape**
- Fill `#FFFFFF`, stroke `#1D1612` 6 px.
- Padding 36 px horizontal, 22 px vertical; rx = min(36, h/2).
- Hard shadow: same path offset (0, 6), `#000` at 0.22.

**Tail:** a curved wedge, 44 px wide at the base, 50-70 px long. It points at the speaker's mouth (not the head top) and sits a third of the way along the bubble on the speaker's side.

**Placement:** beside the head, never over the face. It keeps a 30 px gap from the head outline and stays inside the safe margin; flip sides if it would leave the frame.

**Motion**
- In: scale 0 → 1.1 → 1 over 0.22 s, origin at the tail tip, with rotate -4° → 0.
- Hold: at least 1.0 s + 0.25 s per word.
- Out: scale 1 → 0.92 + fade over 0.15 s.
- Optional: one 0.1 s wobble (rotate ±2°) when the line lands.

**Rules:** the camera is on the speaker (talking-mouth rule). One bubble at a time.

### 3. Key-word headline (IFOLOGY "94 CALLS" / "BLAIR: $106" / "SCHOLARSHIP")

**Where:** centred at x 960, baseline y 150. It can drop to y 230 if a head is in the top band.

**Text**
- Poppins Black, 110 px (80 px if more than 12 characters), all caps.
- Fill white, stroke `#111` 10 px (paint-order stroke).
- Hard shadow: same text offset (0, 8), `#000` at 0.45, no blur.
- One "accent" word or value in `#FFD43B`.
- `quote:true` wraps the text in “ ” in the same style.

**Optional `tilt`**
- rotate -3°, skewX -6°.
- 3D extrude: 6 stacked copies offset (1, 1.5) each in `#2A2A2A`, under the main text.

**Motion**
- In: each word slams in, scale 1.35 → 1 over 0.16 s (out-cubic), 0.07 s stagger, opacity 0 → 1 over 0.05 s.
- A number value counts up over 0.5 s when `count:true`.
- Hold 1.6-2.5 s.
- Out: fade 0.15 s, or cut with the shot.

**Rule:** 3 words at most. It must be a number, a "NAME: value" pair, or an ironic quoted word. Never a narration sentence.

### 4. Day / time stamp (Miko "DAY 22")

**Where:** bottom-left, group origin (70, 930).

**Text**
- "DAY": Poppins Bold 22 px, letter-spacing 4, white at 0.7, baseline y 930.
- Number: Poppins Black 64 px, white, baseline y 990, x 70. Soft shadow: a blurred black copy, stdDev 4, at 0.4.

**Track:** at y 1012, 340 px long.
- Dots: r 1.6, every 8 px, white at 0.35.
- Passed part: dots white at 0.9.
- Marker: circle r 5 `#FF5A8A` with a blurred glow, r 12 at 0.5.
- Marker x = 70 + 340·(day/total).

**Motion**
- In: fade + rise 14 px over 0.35 s (out-cubic).
- On a day change, the number rolls (odometer, 0.5 s) and the marker slides (0.6 s, in-out).
- Hold 2-3 s; out: fade 0.4 s.

**Variant `card`:** "3 HOURS LATER" centred.
- Poppins Black 96 px white, small spaced sub-line 32 px in yellow.
- Dims the frame to 0.35 black.
- In 0.3 s, hold 1.4 s, out 0.3 s.

### 5. Stat pill + delta floater (money / followers / score)

**Where:** top-right, pill right edge at x 1872, top y 40. If the timer is up, use top-left under it at y 140.

**Shape**
- Height 76, rx 38, fill `#14101C` at 0.85, border 3 px white at 0.15.
- Icon disc r 26 at the left, in the item's colour: money `#39D86F` with a "$"; followers `#4FA3FF` with a person; hearts `#FF4D6A`; brain `#FF7AB8`. The glyph is Poppins Black 30 white.

**Number**
- Poppins Black 50 white, with comma grouping.
- Each digit column rolls vertically, clipped to the pill: port the Odometer carry rule from fahniazz `chickHud/Numbers.tsx`. The ones column rolls with the fraction; a higher column rolls only while every column below shows 9.

**Motion**
- In: scale 0 → 1 over 0.3 s, back-out.
- On change: pill bump 1.08 → 1 over 0.18 s, roll time 0.6-1.6 s.
- Delta floater ("+$500" / "-200"):
  - Poppins Black 48, green `#4EE08A` or red `#FF4D4D`, ink stroke 6.
  - Starts 20 px below the pill, rises 60 px over 0.8 s (out-cubic) and fades over the last 0.3 s.
  - It appears 0.1 s before the roll starts.
- Out: fade 0.25 s.

### 6. Phone: message thread + notification banner

**Phone:** world or screen space.
- Body 560x1040 at screen centre (or held, scaled), rx 70, fill `#111`, stroke `#1D1612` 8.
- Screen inset 20, fill `#0E0E12`.
- Header: contact avatar circle r 30 + name, Poppins Bold 30 white.

**Bubbles**
- Max width 420, padding 26x18, rx 36, Poppins Bold 36. That is bigger than iOS so it reads on a phone.
- Sent: right-aligned, `#0A80F8`, white text.
- Received: left-aligned, `#262628`, white text.
- 14 px gap between bubbles.

**Motion**
- Typing dots: a received-style bubble 110x64 with 3 dots r 8. Each dot bounces (y -8) on a 0.6 s cycle, phases 0 / 0.15 / 0.3 s, shown 0.8-1.2 s before the message.
- Each new bubble: scale 0.8 → 1 + y +20 → 0 over 0.25 s, back-out, origin at its tail corner.
- The stack scrolls up (0.25 s) when full.

**Notification banner:** screen top-centre.
- 820x124, rx 30, fill `#FFFFFF` at 0.94, shadow (0, 10) blur 24 black at 0.25.
- App icon: 72x72, rx 18, left.
- Text: title Poppins Bold 30 `#111`; body Poppins 28 `#333`.
- Motion: y -160 → 36 over 0.35 s back-out; hold 2 s; up and out 0.25 s.
- Stacked banners push the older ones down 140 px (0.25 s).
- Sources: hyperframes `message-thread-reveal`, `thread-message-stack`, `notification-cascade`.

### 7. Gauge HUD: dial, thermometer, battery

**Dial** (Miko brain-speed). Top-left at centre (140, 140), r 84.
- Ring 10 px `#1A1424`.
- Tick marks every 15°, 3 px white at 0.6.
- Live arc: neon `#FF3D7F`, 9 px, with a blurred glow (stdDev 6).
- Needle: 4 px white with a hub r 8.
- Readout: Poppins Black 34, `#FF3D7F`, under the hub.
- Motion: in = scale pop 0.3 s; needle eases to its value over 0.8 s (in-out) with a ±3° overshoot wobble; "redline" pulses the glow.
- Port the ring from kelano86 `Dial`.

**Thermometer.** In world or screen space, 44x320 tube.
- Tube: white stroke 5, fill `#2A2030` at 0.6, bulb r 36.
- Mercury: `#FF2D55`, rising over 1 s.
- Bracket: a thin white line 3 px beside the tube, marking the rise.
- Label: "~+3.5 °C", Poppins Black 44 white, at the bracket's mid-point.

**Battery** (IFOLOGY "99%"). Top-right.
- Body 110x50, rx 10, white stroke 5; nub 8x20.
- Fill: `#3BE36A` above 50%, `#FFD43B` 20-50%, `#FF4D4D` below 20%.
- "%" text: Poppins Black 40 in the fill colour, right of the battery.
- Drain animates. Below 10% it blinks at 2 Hz.

### 8. Callout: draw-on circle / arrow + label (+ chalk variant)

**Circle**
- A hand-drawn ellipse around a target, rx/ry from the target box + 24 px.
- Path: 1.15 turns, radius jittered ±4% with a seeded random, so the start and end overlap like a pen.
- Stroke 8 px `#FF3B3B` (or white), round caps.
- Draws on via stroke-dashoffset over 0.4 s (out-quad).

**Arrow**
- A curved quadratic from the label to the target, 7 px.
- The line draws on over 0.3 s; then the head (two 28 px strokes) pops over 0.1 s.

**Label:** a dark pill (height 60, rx 30, `#14101C` at 0.85) with Poppins Bold 32 white, placed 80-160 px from the target, away from faces.

**Hold and out:** hold 1.5-2 s; out fade 0.2 s. It is world-space so it follows the camera.

**Chalk variant** (Miko "98 METERS", ghost outlines):
- White `#F4F1E8` at 0.9, roughened with feTurbulence + feDisplacementMap (scale 3).
- Text in condensed bold caps.
- Writes on stroke by stroke over 0.6 s.
- Used on floors, walls and boards inside the world.

Sources: kelano86 `Marquee`/`Tag`; hyperframes `mk-callout-highlight`.

**Next after the top 8 (cheap):**
- Toast/power chip (#9)
- Tick/cross tag (#10)
- Location tag (#11)
- Ironic quote stamp (#12)
- Restyle `fact` as the IFOLOGY rule card (#13)

## 3. Avoid

- **Anything caption-like.**
  - No transcript of the narration, no word-by-word highlight.
  - Nothing parked in the bottom-centre strip.
  - Text on screen is a number, a name, a value or a 1-3 word punch, never a sentence the narrator is saying.
  - The existing `captions()` / `O.caption` should stay unused in episodes.
- **Typewriter text in short bubbles.** Our `bubble()` types by default, which reads as slow and cheap for "Rematch?". Pop the whole word.
- **Several overlays at once.** One overlay family at a time (howseen-ai rule: "one thing moves at a time, one accent colour"). The only exception is the timer, which can stay up as a persistent HUD.
- **Corporate and broadcast styles.** No glassmorphism, news tickers, YouTube-style lower thirds with name + title bars, Apple-UI gradients or glitch/hologram shaders. They fight the cartoon look. Neon is for HUD gauges only.
- **Fallback fonts.** Arial Black / Impact fallbacks, thin weights, more than two font families. Mixed fonts look amateur.
- **Colour-font emoji.** They render differently per machine and look pasted. Draw emotes as SVG (we already have `Props.FX`).
- **Soft blurry drop shadows everywhere.** Use a hard offset shadow or a thin outline. Keep glow for neon HUD only.
- **Clip-art Lottie and stock "lower third" packs used as they are.** Take timings and shapes only.
- **Text covering faces or the speaker's mouth, half-cropped text, text in the outer 48 px.**
- **Long holds and lazy motion.** Over about 3 s (except the timer HUD) the text becomes wallpaper. Linear easing and slow fades look templated; use back-out pops and fast exits.
- **Unmotivated graphics.** Every element is triggered by a story beat and gets a sound (tick, pop, whoosh, cash). Silent pop-ins feel unfinished.

## 4. Resources (from web search)

**Fonts**

| Font | Licence | Notes |
|---|---|---|
| Poppins Black/ExtraBold | OFL | Closest to the IFOLOGY look |
| Luckiest Guy | Apache 2.0 | |
| Lilita One | OFL | |
| Bangers | OFL (believed, Google Fonts) | |
| Fredoka / Baloo 2 / Nunito Black | OFL | Rounded, good for pills |

**Shapes and icons**
- Kenney UI Pack 2.0 (CC0), https://www.kenney.nl/assets/ui-pack: bars, panels, icons.
- FreeSVG comic bursts (CC0), https://freesvg.org/black-spiky-comic-burst
- SVG Repo, Tabler and Lucide icons (MIT/CC0): clock, pin, bell, battery.

**Motion and bubble techniques**
- LottieFiles free animations: Lottie Simple License (commercial use allowed). Port the timing and paths, not the files.
- easings.net back-out curve: cubic-bezier(0.34,1.56,0.64,1).
- Animate.css (MIT): bounceIn / headShake keyframes.
- CSS bubble tails, which map to SVG paths: https://css-tip.com/css-speech-bubble
