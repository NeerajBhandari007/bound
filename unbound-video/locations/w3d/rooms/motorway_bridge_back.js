// what-if-weakest c02: the same bridge after "you drag it back up by its bumper": the lorry stands level on the deck
// (owner 2026-12-13 draft 2: after the drag it was still hanging off the bridge in the next shots).
import { build as b } from './motorway_bridge.js';
export { camera, time, groundY } from './motorway_bridge.js';
export function build(k) { return b(k, { lorryBack: true }); }
