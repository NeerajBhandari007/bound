// The school hall after the show (same room as hall.js): the bent truss still on the stage, everyone gone, a low wooden
// stage step at the front edge where Mike sits with his leg strapped up (c09). Draft for the owner, 2026-12-08.
import { build as hallBuild } from './hall.js';
export { camera, time, post } from './hall.js';
export function build(k) { return hallBuild(k, { edge: true }); }
