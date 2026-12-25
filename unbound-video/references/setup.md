# Setting up the Unbound studio (one time, ~20 minutes)

## 1. What you need
- **Claude Code** (included in Claude Pro and higher). Unbound keeps Claude's per-video work small (script plus
  shot list), so Pro is enough to start; move up a plan if you publish several videos a week.
- A laptop or desktop with 8 GB+ RAM. More CPU cores = faster renders.
- Free tools: Node.js (LTS), Python 3.10+, FFmpeg.

### Windows (PowerShell)
```powershell
winget install OpenJS.NodeJS.LTS
winget install Python.Python.3.12
winget install Gyan.FFmpeg
```
Close and reopen PowerShell afterwards so the new commands are found.

### macOS (Terminal, with Homebrew)
```bash
brew install node python ffmpeg
```

## 2. Install the skill
Put the `unbound-video` folder at:
- Windows: `C:\Users\<you>\.claude\skills\unbound-video`
- macOS: `~/.claude/skills/unbound-video`
Then in that folder:
```bash
cd engine
npm install
npx playwright install chromium
cd ..
pip install pillow
python scripts/make_starter_sfx.py
python scripts/unbound.py doctor
```
(On Windows use `py` instead of `python` if `python` isn't found.)

Open Claude Code **in the skill folder** and say, for example:
"Make an Unbound video: What if you had infinite IQ in prison."

## 3. Choose the voice (`config/brand.json` → `voice.provider`)
| Option | Cost | Quality | Setup |
|---|---|---|---|
| `own`: your own voice | free | most authentic; best for YouTube's "original content" rules | `pip install faster-whisper` |
| `elevenlabs` | Starter plan for commercial use; a 10-min script uses roughly 9–10k characters | very good | `.env` with `ELEVENLABS_API_KEY=...`, set `voice.voice_id` |
| `kokoro` | free, Apache-2.0 (commercial use allowed) | good | `pip install kokoro soundfile faster-whisper`; on Windows also install espeak-ng |
| `draft` | free | silent | nothing; for storyboarding before the real voice |

**Recording your own voice:** quiet room, phone or USB mic 15–20 cm from your mouth, read at a relaxed pace.
Record the whole script in one file named `audio/full.wav` (or `.m4a`/`.mp3`) inside the episode folder,
with a one-second pause between chapters, or one file per chapter (`audio/c01.wav`, ...). Retakes are fine:
re-record a chapter and run `voice --chapter c03 --force`, then `timeline`.

The `.env` file sits in the skill folder and holds keys only:
```
ELEVENLABS_API_KEY=your_key_here
```

## 4. Music (Google AI Plus → Flow Music)
Your Google AI Plus plan includes Flow Music credits. For each mood, generate 3–5 **instrumental** tracks
(no vocals, 2–3 minutes, "loopable background score for an animated story video, <mood>, no vocals").
Download as MP3 into:
```
assets/music/curious/   assets/music/tense/   assets/music/triumphant/   assets/music/sad/   assets/music/mystery/
```
Then use `"music": "tense"` on a chapter. Before monetising, read Google's current terms for commercial use of
Flow Music output and keep a note of which tracks you generated.

## 5. Sound effects
`scripts/make_starter_sfx.py` creates a basic, original pack in `assets/sfx/`. For better sounds, either
generate with ElevenLabs (`unbound.py sfx` uses the prompts in `assets/sfx/prompts.json` when a key is set),
or add your own commercially-licensed files named `<cue>.mp3` (e.g. `cash_register.mp3`).
Never use sounds ripped from films, games or other YouTube videos.

## 5b. Full 3D kit
Already in the folder, nothing to install: `kit3d/bin/sculta.exe` (props), `kit3d/bin/rhubarb/` (mouth times),
`kit3d/vendor/sozai/` (prop search). The search lists live in `kit3d/data/`; if `sozai` is missing there, rebuild it with
`PYTHONPATH=kit3d/vendor/sozai SOZAI_HOME=<full path>/kit3d/data/sozai python -m sozai build`. `doctor` checks all of it.

## 6. Render speed
`render` uses half your CPU cores by default (`--workers N` to change). Typical: a 10-minute video renders in
8–15 minutes on a modern laptop. Plug the laptop in and don't let it sleep during renders.

## Troubleshooting
- `Playwright not found` → `cd engine && npm install && npx playwright install chromium`.
- `ffmpeg not found` → reopen the terminal after installing; check `ffmpeg -version`.
- Voice timing off after editing narration → re-record/regenerate that chapter, then `timeline`.
- A shot can't find its `at` words → the words must appear in that chapter's narration in the same order.
