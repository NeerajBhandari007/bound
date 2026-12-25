// The bunker storeroom, the third small room (owner 2026-12-09). Built in bunker.js (buildStore), look A.
import { buildStore } from './bunker.js';
export { camera, post, time } from './bunker.js';
export function build(k) { return buildStore(k, { look: 'A' }); }
