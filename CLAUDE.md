# Unbound video project

The rules live in `unbound-video/SKILL.md`. This file only makes sure they are read. If the two differ, SKILL.md wins.

## Read first
Before any work on an episode, the kit or the engine, and **again after the chat has been shortened** (a summary is not the rules), open these files themselves:
1. `unbound-video/SKILL.md`, all of it. If it comes in parts, read every part.
2. `unbound-video/references/staging-checklist.md` before staging.
3. `unbound-video/references/full-3d.md` before any 3D work.
4. The episode's `HANDOFF.md`, if it has one.

Say in one line which of these you have read, then start.

## Staging a chapter: one block at a time
Never write several blocks at once, even to go faster. The show table (gate 2) must pass first. Every block goes through `python -I tools/block.py <ep> cXX`: it refuses skipped steps and does steps 4 and 5 (you still open the picture yourself). Then, for each block:
1. Go through `staging-checklist.md` for this block.
2. Get the spots for people from `tools/place.py` `spots()`. Never guess them.
3. Write this one block.
4. Run `timeline --chapter cXX`.
5. Run `python -I tools/peek.py <ep> --chapter cXX --at "<line>"` and open `build/peek_cXX.jpg`.
6. Fix what is wrong, and only then start the next block.

After the last block: `timeline` and `stagecheck` until both pass, then `board` and the one fresh review.

## Two tries, then stop guessing
If the same fault is still there after two tries, stop changing the scene. Find the cause in the builder, fix it there for every scene, and log it in `unbound-video/references/builder-mistakes.md`.
