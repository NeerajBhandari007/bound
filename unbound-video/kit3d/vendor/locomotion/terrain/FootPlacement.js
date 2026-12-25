import { Matrix4, Quaternion, Vector3 } from 'three';
import { createGroundHit } from "./GroundDetector.js";
export const defaultFootPlacementConfig = {
    castHeight: 0.5,
    castDepth: 0.6,
    maxFootTilt: (35 * Math.PI) / 180,
    toeTolerance: 0.002,
};
const UP = new Vector3(0, 1, 0);
const IDENTITY = new Quaternion();
/**
 * Horizontal distance (× ankleHeight) from which the ankle of a tilted foot is considered to have moved off the heel's
 * ray, and the ground under it is looked at too (about 6° of tilt).
 */
const ANKLE_PROBE_SHIFT = 0.1;
/** Margin for considering that the ground under the toes "sticks out" of the plane of the heel (m). */
/**
 * Places a foot on the terrain:
 *   desired ankle position → raycast under the heel (+ under the toes)
 *   → ground point + normal → ankle target + foot rotation.
 *
 * Orientation of the foot:
 *  - By default, the normal of the ground under the heel.
 *  - If the ground under the toes is higher than that plane (bump, step), the foot tilts about the
 *    heel→toes line so as not to go through it.
 *  - If it is lower (edge of a step), the foot stays resting on the heel and the toes stay in the air.
 *
 * If the foot is tilted, the ankle moves off the heel's ray: the ground under it is looked at too (one more raycast,
 * only then), and if it is above the sole the foot rises to rest on it, with the heel in the air.
 *
 * It is calibrated in the rest pose, with the character standing on its origin:
 *  - height of the ankle above the ground,
 *  - position of the toes relative to the ankle,
 *  - rotation of the foot relative to the character's root.
 */
export class FootPlacement {
    leg;
    config;
    state;
    /** Height of the ankle above the sole at rest (m). */
    ankleHeight;
    detector;
    characterRoot;
    restAnkleLocal = new Vector3();
    /** Ankle→toes vector at rest, horizontal, in root space. */
    restToeOffsetLocal = new Vector3();
    hasToe;
    soleDir = new Vector3();
    v = new Vector3();
    n = new Vector3();
    m0 = new Matrix4();
    m1 = new Matrix4();
    restFootRelRotation = new Quaternion();
    tilt = new Quaternion();
    qRoot = new Quaternion();
    qYaw = new Quaternion();
    binormal0 = new Vector3();
    binormal1 = new Vector3();
    ankleRayOrigin = new Vector3();
    ankleHit = createGroundHit();
    constructor(detector, characterRoot, leg, config = defaultFootPlacementConfig) {
        this.detector = detector;
        this.characterRoot = characterRoot;
        this.leg = leg;
        this.config = config;
        characterRoot.updateWorldMatrix(true, true);
        const ankle = leg.foot.getWorldPosition(new Vector3());
        const rootPos = characterRoot.getWorldPosition(new Vector3());
        this.ankleHeight = ankle.y - rootPos.y;
        this.restAnkleLocal.copy(characterRoot.worldToLocal(ankle.clone()));
        this.hasToe = leg.toe !== undefined;
        if (leg.toe) {
            const toe = characterRoot.worldToLocal(leg.toe.getWorldPosition(new Vector3()));
            // Diferencia en el espacio local de la raíz, devuelta a metros: solo se le aplica la
            // rotación de la raíz al usarla, así que hay que quitarle la escala de la raíz.
            const rootScale = characterRoot.getWorldScale(new Vector3());
            this.restToeOffsetLocal.subVectors(toe, this.restAnkleLocal).multiply(rootScale).setY(0);
        }
        const rootQ = characterRoot.getWorldQuaternion(new Quaternion());
        const footQ = leg.foot.getWorldQuaternion(new Quaternion());
        this.restFootRelRotation.copy(rootQ.invert().multiply(footQ));
        this.state = {
            grounded: false,
            hit: createGroundHit(),
            rayOrigin: new Vector3(),
            rayEnd: new Vector3(),
            toeGrounded: false,
            toeHit: createGroundHit(),
            toeRayOrigin: new Vector3(),
            toeRayEnd: new Vector3(),
            usedToe: false,
            ankleTarget: new Vector3(),
            footRotation: new Quaternion(),
        };
    }
    /** Position of the ankle at rest, following the character's root (world). */
    restAnklePosition(out) {
        this.characterRoot.updateWorldMatrix(true, false);
        return this.characterRoot.localToWorld(out.copy(this.restAnkleLocal));
    }
    /**
     * Looks for the ground under `desiredAnkle` (world) and computes the target and rotation of the foot.
     * `yawOffset` (rad, about the vertical axis) orients the foot as if the character had already turned by
     * that angle (useful to plan a step during a turn).
     */
    update(desiredAnkle, yawOffset = 0, extraDepth = 0) {
        const { state, config, tilt } = this;
        const maxDistance = config.castHeight + config.castDepth + extraDepth;
        this.characterRoot.getWorldQuaternion(this.qRoot);
        if (yawOffset !== 0)
            this.qRoot.premultiply(this.qYaw.setFromAxisAngle(UP, yawOffset));
        // --- Raycast bajo el talón ---
        state.rayOrigin.copy(desiredAnkle);
        state.rayOrigin.y += config.castHeight;
        state.rayEnd.copy(state.rayOrigin);
        state.rayEnd.y -= maxDistance;
        state.grounded = this.detector.castDown(state.rayOrigin, maxDistance, state.hit);
        // --- Raycast bajo los dedos ---
        state.toeGrounded = false;
        state.usedToe = false;
        if (this.hasToe) {
            this.v.copy(this.restToeOffsetLocal).applyQuaternion(this.qRoot);
            state.toeRayOrigin.copy(state.rayOrigin).add(this.v);
            state.toeRayEnd.copy(state.toeRayOrigin);
            state.toeRayEnd.y -= maxDistance;
            state.toeGrounded = this.detector.castDown(state.toeRayOrigin, maxDistance, state.toeHit);
        }
        if (!state.grounded) {
            tilt.identity();
            state.ankleTarget.copy(desiredAnkle);
        }
        else {
            const heel = state.hit.point;
            const nHeel = state.hit.normal;
            if (state.toeGrounded && this.toeAboveHeelPlane()) {
                // Inclinar el pie sobre la línea talón→dedos.
                state.usedToe = true;
                this.soleDir.subVectors(state.toeHit.point, heel).normalize();
                this.n.addVectors(nHeel, state.toeHit.normal).normalize();
                this.n.addScaledVector(this.soleDir, -this.n.dot(this.soleDir)).normalize();
                // Marco en reposo (dirección del pie, arriba) → marco sobre el suelo.
                this.v.copy(this.restToeOffsetLocal).applyQuaternion(this.qRoot).normalize();
                this.m0.makeBasis(this.v, UP, this.binormal0.crossVectors(this.v, UP)).transpose();
                this.m1.makeBasis(this.soleDir, this.n, this.binormal1.crossVectors(this.soleDir, this.n)).multiply(this.m0);
                tilt.setFromRotationMatrix(this.m1);
            }
            else {
                tilt.setFromUnitVectors(UP, nHeel);
            }
            // Limitar la inclinación máxima del pie.
            const angle = 2 * Math.acos(Math.min(1, Math.abs(tilt.w)));
            if (angle > config.maxFootTilt)
                tilt.slerp(IDENTITY, 1 - config.maxFootTilt / angle);
            // El tobillo queda sobre el talón, a su altura, en la dirección "arriba" del pie.
            this.n.copy(UP).applyQuaternion(tilt);
            state.ankleTarget.copy(heel).addScaledVector(this.n, this.ankleHeight);
            // Inclinado, el tobillo se aparta del rayo del talón (hasta ankleHeight · sen 35°, unos 5 cm), sobre suelo que no
            // se miró. En una grieta entre dos rocas, con el talón en el flanco de una, quedaba sobre la otra y la planta se
            // hundía en ella varios centímetros (hasta 15). Se mira con otro rayo, solo si se apartó (en llano, no): si ese
            // suelo está por encima de la planta (el plano por el talón con esa normal), el pie sube hasta apoyarse en él, con
            // el talón en el aire.
            const dx = state.ankleTarget.x - heel.x;
            const dz = state.ankleTarget.z - heel.z;
            const shift = ANKLE_PROBE_SHIFT * this.ankleHeight;
            if (dx * dx + dz * dz > shift * shift) {
                this.ankleRayOrigin.set(state.ankleTarget.x, state.rayOrigin.y, state.ankleTarget.z);
                if (this.detector.castDown(this.ankleRayOrigin, maxDistance, this.ankleHit)) {
                    state.ankleTarget.y += this.belowSole(this.ankleHit.point);
                }
            }
        }
        // rotación del pie = inclinación del suelo · orientación del personaje · pie en reposo
        state.footRotation.copy(tilt).multiply(this.qRoot).multiply(this.restFootRelRotation);
        return state;
    }
    /**
     * How far `p` (a point of the ground under the foot) is above the plane of the sole: the one through the heel's hit
     * with the normal `n` of the placed foot (m, 0 if it is below).
     */
    belowSole(p) {
        const heel = this.state.hit.point;
        const n = this.n;
        const soleY = heel.y - (n.x * (p.x - heel.x) + n.z * (p.z - heel.z)) / n.y;
        return Math.max(0, p.y - soleY);
    }
    /** Is the ground under the toes above the plane of the ground under the heel? */
    toeAboveHeelPlane() {
        const { hit, toeHit } = this.state;
        const n = hit.normal;
        if (n.y < 1e-6)
            return true;
        const p = toeHit.point;
        const predictedY = hit.point.y - (n.x * (p.x - hit.point.x) + n.z * (p.z - hit.point.z)) / n.y;
        return p.y > predictedY + this.config.toeTolerance;
    }
}
//# sourceMappingURL=FootPlacement.js.map