// A CAMERA THAT REALLY MOVES (owner 2026-12-15: "we need real camera movement"). The planner (scripts/camplan.py) says which part of the room's wide picture is
// shown: middle + zoom. Before, the camera stood still and that part was cut out (a lens zoom: near and far things never shift). Now the camera travels
// towards the people of the shot and sideways with them, and the lens takes the rest, so what is at their depth is framed exactly as planned (words, bubbles and
// checks stay true) while everything nearer or further slides past as it does for a real camera. zoom 1 = the room's own view, unchanged.
//   shot.camera.real   how much is travel: 0 = only lens (as before), 1 = only travel; default 0.65
//   shot.camera.arc    degrees the camera circles round the people during the shot (+ = to the right)
//   shot.camera.rise   metres the camera climbs (+) or sinks (-) during the shot, still aimed at them
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), ease = u => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); };
export function realCam({ cam0, C, PW, PH, near, solid, fixed }) { const P0 = cam0.position.clone(), q0 = cam0.quaternion.clone(), R = V(1, 0, 0).applyQuaternion(q0), U = V(0, 1, 0).applyQuaternion(q0), Fw = V(0, 0, -1).applyQuaternion(q0), tan0 = Math.tan(cam0.fov * Math.PI / 360), share = new Map(), rest = new Map();
  const at = (u, v, d) => P0.clone().addScaledVector(Fw, d).addScaledVector(R, (u / PW * 2 - 1) * tan0 * PW / PH * d).addScaledVector(U, (1 - v / PH * 2) * tan0 * d), depth = p => p.clone().sub(P0).dot(Fw);
  /* never nearer than 1.5 m to a face: closer bends it (sourced rule, references/full-3d.md) */ const place = (S, d, z, k) => { const f = Math.min(1, Math.max(Math.pow(z, -k), Math.min(1, 1.5 / d))); return { f, P: S.clone().lerp(P0, f) }; };
  /** x, y, w, h: the part of the wide picture; people: [{ p: where, main: true }]; t 0..1 through the shot */
  return function (shot, si, x, y, w, h, people, z, t) { const c = shot.camera || {}, u = x + w / 2, v = y + h / 2; let k = fixed != null ? fixed : c.real != null ? c.real : 0.65;
    if (!rest.has(si)) { const d = at(u, v, 1).sub(P0).normalize(), hit = solid(P0.clone(), d); rest.set(si, hit ? Math.min(9, Math.max(2, depth(hit.point))) : 5); }
    let sum = 1e-3, dS = rest.get(si) * 1e-3; for (const { p, main } of people) { const d = depth(p); if (d < 0.8) continue; const px = (p.clone().sub(P0).dot(R) / (d * tan0 * PW / PH) + 1) / 2 * PW, g = Math.exp(-(((px - u) / (w * 0.5)) ** 2)) * (main ? 1 : 0.02); sum += g; dS += d * g; } dS /= sum;      // nobody jumps: each counts by how near the middle of the picture he is
    if (!share.has(si)) { for (const K of c.track || []) if (K.zoom > 1.02) while (k > 0.01) { const S = at(K.cx + 240, K.cy + 135, dS), q = place(S, dS, K.zoom, k); if (!near(q.P, 0.3)) break; k = k > 0.2 ? k - 0.15 : 0; } share.set(si, k); } k = share.get(si);      // not into a lamp or a cupboard
    const S = at(u, v, dS), q = place(S, dS, Math.max(1, z), k); C.position.copy(q.P); C.quaternion.copy(q0); const a = (c.arc || 0) * Math.PI / 180 * ease(t), up = (c.rise || 0) * ease(t);
    if (a) { const r = new THREE.Quaternion().setFromAxisAngle(UP, a); C.position.sub(S).applyQuaternion(r).add(S); C.quaternion.premultiply(r); }
    if (up) { const D = C.position.distanceTo(S), was = C.position.clone().sub(S).normalize(); C.position.y += up; const now = C.position.clone().sub(S).normalize(); C.position.copy(S).addScaledVector(now, D); C.quaternion.premultiply(new THREE.Quaternion().setFromUnitVectors(was, now)); }
    if ((a || up) && near(C.position, 0.2)) { C.position.copy(q.P); C.quaternion.copy(q0); }
    C.fov = Math.atan(tan0 / q.f) * 360 / Math.PI; C.clearViewOffset(); C.updateProjectionMatrix(); C.updateMatrixWorld(); const n = S.clone().project(C); return { x: (n.x + 1) / 2 * PW - w / 2, y: (1 - n.y) / 2 * PH - h / 2, d: dS, f: q.f }; }; }
