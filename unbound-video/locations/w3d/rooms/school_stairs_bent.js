// what-if-weakest c03: the same stairwell after "The rail bends like a straw" (the top section of the handrail bent).
import { build as b } from './school_stairs.js';
export { camera, time } from './school_stairs.js';
export function build(k) { return b(k, { bent: true }); }
