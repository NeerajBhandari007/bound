// what-if-bunker c01 (owner 2026-12-09 draft): the garden right after the blackout, hatch still shut: every window and
// the lamp dark, the sky still bright (daytime). Same layout as garden.js.
import { build as b } from './garden.js';
export { camera, post, time } from './garden.js';
export function build(k) { return b(k, { lightsOff: true }); }
