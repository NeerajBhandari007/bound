# Staging checklist (one screen; read before writing each block)

From the 2026-12-08 post-mortem of what-if-every-laugh: about 70 board "no" answers, almost all of them faults these
questions catch while staging. Sources: our board reviews, reference/vanshs22__2dstick3d SCENE_LOGIC.md section 8,
reference/fahniazz__claude-shorts-skills lessons.md, reference/animated-shorts-kit check_framing.ts.

**Before the block: can the kit draw it?**
1. Every verb in the line has a pose that draws it (`references/kit_verbs.json`; gate 2 checks it). If there is none,
   it is decided in episode `canshow` (build / have / none) BEFORE staging, not left for the reviewer.
2. An abstract line ("every laugh made you stronger") has a concrete picture planned (counter, memory bubble, insert),
   or an owner-accepted `none:`.

**The doer and the action**
3. Who is the subject of this line? The camera is chosen from the ACTION: hands, shoves, reaches and lifts get a full
   shot or closer on the doer (and the receiver); the doer's head is at least 4.5% of the frame height at the board
   moment (stagecheck `boardface`).
4. Contact is real: hands ON the body or object, not near it; the receiver reacts (moves, falls, turns).
5. Motion lines (fall, swing, lift, fade, flicker, climb) visibly change between before / at / after: a pose change,
   a move, or the counter value changing. A held pose over a motion line is a fail.

**Everyone else in frame**
6. Nobody crosses anyone at the same depth: extras walk behind or in front, never through (stagecheck `walkthru`).
7. Nobody turned away unless the line asks for it; a turned-away person still has legs and feet on the floor.
8. Nobody stands on nothing, floats, or is cut by the frame edge (fully in or fully out).
9. Faces read at board size: no half-closed or sleepy eyes unless the line says tired; the named face is the named
   emotion (laugh = open laughing mouth, calls = mouth open or a hand up).
10. On-screen words (stamps, counters, labels, fact cards) sit clear of every face.

**After the block**
10b. No `! plan` line left in `timeline`; then only the touched shots: `stagecheck <ep> --chapter cXX --shots 3,7`. The whole check once, at the end.
11. Run the block's preview frames and look at them, not only the checks. Fix now; the board review is the last pass,
    not the first look.
