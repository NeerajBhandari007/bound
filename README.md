# Unbound builder: the version before 25 December 2026

This is the video builder as it was just before the new rooms, the new character movement and the later camera work.

- Look: bright cartoon colours (live 23 to 25 December 2026)
- Rooms, movement and camera: the old ones
- How to use it: `unbound-video/SKILL.md`, setup in `unbound-video/references/setup.md`

## Left out of this repo
| What | How to get it back |
|---|---|
| `.env` with the keys | copy `unbound-video/.env.example` to `.env` and fill it in |
| Installed packages | `npm i` in `unbound-video/engine` and in `unbound-video/locations/w3d` |
| Room pictures in `assets/library/rooms` (the room data is here) | `node tools/room3d.mjs <room>` |
| Rhubarb lip sync 1.14 (`kit3d/bin/rhubarb`) | download it again |
| Sozai prop index (`kit3d/data/sozai`) | download it again |
| Free 2D picture packs (Kenney and others) | not used by the 3D builder |
| Episodes and their scripts, idea and research notes, voice recordings and samples, finished videos, review pictures, reference frames | on the laptop only |

`kit3d/testsit.mjs` and `kit3d/testtouch.mjs` need a finished episode's timeline, so they run only where the episodes are.
