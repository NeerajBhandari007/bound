// LIFE (2026-12-15): what makes a still person look alive, worked out from the line's own words. Numbers from the repo survey
// (animeStudio life.ts / dialogue.ts / gestures.ts), the same ones the 2D builder uses (character.js, blocking.py).
//   const L = life({ id: 'pike', dur: 12, words, cues, lines: [[0.4, 3.1]], turns: [2.0] });
//   await faces.load(L.faces('happy'));                       // only the pictures this clip needs
//   per frame, after applyMove():  mike.wear(faces.get(L.face('happy', t)));  nodHead(mike, L.nod(t));
// words = [{ w, s, e }] (the timeline's words), cues = kit3d/lips.py output, both in the same seconds as t; lines = when THIS person talks.
import { mouthAt } from 'http://local/kit3d/face2d.js';
export const LEAD = { speaker: 0.2, listener: 0.25, hand: 0.15 };     // turn / look this long before a line; a hand arrives this long before its word
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hash = s => [...String(s)].reduce((a, c) => Math.imul(a ^ c.charCodeAt(0), 16777619), 2166136261) >>> 0;
const DARTS = [[0.28, 0.04], [-0.28, 0.04], [0.2, -0.16], [0, 0.18]];

/** the words a head nods on: the longest word of each phrase and its last one, never closer than 0.6 s */
export function stressed(words) {
  const out = []; let ph = [];
  const end = () => { if (ph.length) { const len = w => w.w.replace(/[^\p{L}\p{N}]/gu, '').length, big = ph.reduce((a, b) => len(b) > len(a) ? b : a); for (const w of new Set([big, ph[ph.length - 1]])) if (len(w) > 2) out.push(w); } ph = []; };
  words.forEach((w, i) => { ph.push(w); const n = words[i + 1]; if (!n || /[.,!?;:…]["'”’]?$/.test(w.w) || n.s - w.e > 0.3) end(); });
  return out.sort((a, b) => a.s - b.s).filter((w, i, a) => !i || w.s - a[i - 1].s > 0.6);
}
export function life({ id = 'x', dur, words = [], cues = [], lines = [], turns = [], look = [0, 0] }) {
  const r = rng(hash(id)), talks = t => lines.some(([a, b]) => t >= a - LEAD.speaker && t <= b), mine = words.filter(w => lines.some(([a, b]) => w.s >= a - 0.05 && w.s <= b)), hits = stressed(mine);
  const blinks = turns.map(t => t + 0.04), darts = [];
  for (let t = 1 + r() * 2; t < dur; t += 2.4 + r() * 2.6) if (!hits.some(w => Math.abs(w.s - t) < 0.2) && !blinks.some(b => Math.abs(b - t) < 1)) blinks.push(t);       // never on a stressed word, never twice in a row
  for (let t = 0.8 + r(), on = false; t < dur; on = !on) { const len = on ? 0.5 + r() * 0.5 : 1.4 + r() * 1.2; if (on) darts.push([t, t + len, DARTS[Math.floor(r() * 4)]]); t += len; }   // away for a moment, then back
  const L = {
    blink: t => blinks.some(b => t >= b && t < b + 0.12) ? 1 : 0,
    look: t => { if (talks(t)) return look; const d = darts.find(d => t >= d[0] && t < d[1]); return d ? [look[0] + d[2][0], look[1] + d[2][1]].map(v => Math.round(v * 100) / 100) : look; },     // the one talking looks at who they talk to
    nod: t => { let a = 0; for (const w of hits) { const x = (t - (w.s - 0.06)) / 0.36; if (x > 0 && x < 1) a = Math.max(a, Math.sin(Math.PI * Math.pow(x, 0.7))); } return a * 0.085; },      // about 5 degrees, chin down
    face: (face, t) => { const b = L.blink(t); if (b) return { face, vis: -1, blink: 1, look }; const v = talks(t) ? mouthAt(cues, t) : -1; return { face, vis: v, look: L.look(t) }; },
    faces: (face, a = 0, b = dur) => { const m = new Map(); for (let t = a; t <= b; t += 1 / 60) { const f = L.face(face, t); m.set(JSON.stringify(f), f); } return [...m.values()]; },
    hits, blinks, darts };
  return L;
}
export const nodHead = (rig, rad) => { if (rad) rig.head.rotateX(rad); };
