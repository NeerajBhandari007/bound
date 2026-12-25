import { Quaternion, Vector3 } from 'three';
import { createSpring, snapSpring, stepSpring } from "../core/spring.js";
import { setWorldPositionNode, setWorldQuaternionNode, updateDown, updateSubtree, worldPosition, worldQuaternion } from "../core/pose.js";
const UP = new Vector3(0, 1, 0);
const DEG = Math.PI / 180;
/**
 * Procedural pelvis: position, height and orientation of the hips.
 *
 *  - Position: the horizontal shift it receives (weight distribution).
 *  - Orientation (about the character's axes, in world space):
 *      rotation  → turns towards the leading foot;
 *      drop      → lowers on the side of the leg that doesn't bear weight;
 *      forward tilt proportional to the speed, oscillating with each step.
 *  - Height: the desired one (`targetHeight`, 0 = standing: the rest height + `standHeight`), lowering just
 *    enough for the legs that must support to reach their ankles (`maxReach` or `reachFactor` of the leg
 *    length). If knees are given (`kneeBend`), the supporting legs also set the height at which their knee
 *    has that bend, blended according to `kneeWeights` (their share of the weight): the knee cushions and
 *    straightens as in real walking, instead of always being bent the same. Never above the standing
 *    height.
 *    When the limiting leg changes (in double support), the height would make a corner (the vertical
 *    velocity reverses in one frame): it is rounded with a smooth minimum, which never ends up above the
 *    exact minimum (IK still reaches both feet).
 */
export class PelvisController {
    /** Fraction of the leg length it is allowed to stretch (0–1). */
    reachFactor = 0.97;
    /** Vertical offset applied in the last update relative to the standing height (m, negative = down). */
    offset = 0;
    /**
     * Angles applied in the last update (rad): rotation, drop and forward tilt (`tilt`: the part of the
     * forward tilt that oscillates with the steps).
     */
    angles = { yaw: 0, roll: 0, pitch: 0, tilt: 0 };
    rig;
    config;
    restLocal;
    restRotation;
    legLength;
    /** Largos de muslo (cadera → rodilla) y tibia (rodilla → tobillo) (m). */
    segments;
    hip = new Vector3();
    tmp = new Vector3();
    right = new Vector3();
    q = new Quaternion();
    qAxis = new Quaternion();
    qWorld = new Quaternion();
    /** Rotation and drop of the pelvis: springs that chase what the steps ask for. */
    yawSpring = createSpring();
    rollSpring = createSpring();
    /**
     * Tilt oscillation with the steps: a spring so that it fades in and out smoothly (when stopping, when
     * jumping).
     */
    tiltSpring = createSpring();
    springsReady = false;
    /**
     * Height (relative to rest) and vertical velocity of the hips in the previous frame, to smooth the rises.
     */
    riseReady = false;
    lastHeight = 0;
    lastRiseSpeed = 0;
    constructor(rig, config) {
        this.rig = rig;
        this.config = config;
        this.restLocal = rig.hips.position.clone();
        this.restRotation = rig.hips.quaternion.clone();
        rig.root.updateWorldMatrix(true, true);
        const length = (side) => {
            const { thigh, shin, foot } = rig[side];
            const a = thigh.getWorldPosition(new Vector3());
            const b = shin.getWorldPosition(new Vector3());
            const c = foot.getWorldPosition(new Vector3());
            return a.distanceTo(b) + b.distanceTo(c);
        };
        this.legLength = { left: length('left'), right: length('right') };
        const segments = (side) => {
            const { thigh, shin, foot } = rig[side];
            const a = thigh.getWorldPosition(new Vector3());
            const b = shin.getWorldPosition(new Vector3());
            const c = foot.getWorldPosition(new Vector3());
            return { upper: a.distanceTo(b), lower: b.distanceTo(c) };
        };
        this.segments = { left: segments('left'), right: segments('right') };
    }
    /** Hip → ankle distance at the reach limit of a leg (m): its length × `maxReach`. */
    maxLegReach(side, maxReach = this.reachFactor) {
        return this.legLength[side] * maxReach;
    }
    /** Hip → ankle distance of a leg with the knee bent `bend` rad (0 = straight). */
    reachWithKnee(side, bend) {
        const { upper, lower } = this.segments[side];
        return Math.sqrt(upper * upper + lower * lower + 2 * upper * lower * Math.cos(bend));
    }
    /** Forgets the damped motion (after a teleport or when returning to the rest pose). */
    forgetMotion() {
        this.springsReady = false;
        this.riseReady = false;
    }
    /**
     * Returns the hips to their rest pose (local). With `updateMatrices` false it doesn't recompute their
     * matrices (whoever moves the root or the hips afterwards will).
     */
    reset(updateMatrices = true) {
        this.rig.hips.position.copy(this.restLocal);
        this.rig.hips.quaternion.copy(this.restRotation);
        if (updateMatrices)
            this.rig.hips.updateWorldMatrix(true, true);
        this.offset = 0;
        this.angles.yaw = 0;
        this.angles.roll = 0;
        this.angles.pitch = 0;
        this.angles.tilt = 0;
    }
    /**
     * The hips drop as much and as fast as the legs require, but rise following the requested height with a
     * critically damped spring: all the height limits are maxima, so rising a little more slowly never
     * breaks them, and it prevents them from jumping up (and stopping abruptly) when a straight leg stops
     * limiting at toe-off.
     */
    smoothRise(height, dt) {
        if (dt === undefined || !(dt > 0) || !this.riseReady) {
            this.riseReady = dt !== undefined && dt > 0;
            this.lastHeight = height;
            this.lastRiseSpeed = 0;
            return height;
        }
        const w = 2 * Math.PI * RISE_FREQUENCY;
        // Semi-implícito, en pasos cortos (w·h ≤ 0,5): estable con cualquier dt.
        const steps = Math.max(1, Math.ceil((dt * w) / 0.5));
        const h = dt / steps;
        let y = this.lastHeight;
        let v = this.lastRiseSpeed;
        for (let i = 0; i < steps; i++) {
            v += (w * w * (height - y) - 2 * w * v) * h;
            y += v * h;
        }
        // Nunca por encima de lo que permiten las piernas (si limitan, baja con ellas).
        if (y > height) {
            y = height;
            v = Math.min(v, (height - this.lastHeight) / dt);
        }
        this.lastHeight = y;
        this.lastRiseSpeed = v;
        return y;
    }
    /**
     * Places and orients the hips so that they reach the given ankles (world).
     * `shift` moves the hips horizontally (world); `motion` orients them.
     * Must be called with the character's root already placed (and with it the skeleton's matrices, with the
     * hips at rest: `reset` and then move the root) and before IK.
     */
    update(ankles, shift, motion) {
        // Desde la pose de reposo; sus matrices ya están al día (la raíz se movió después del reset).
        this.reset(false);
        const hips = this.rig.hips;
        // Solo se recalcula la matriz de las caderas (y la de cada muslo al leerlo); lo que cuelga, una
        // vez al final.
        if (shift) {
            worldPosition(hips, this.tmp).add(shift);
            setWorldPositionNode(hips, this.tmp);
        }
        if (motion)
            this.orient(ankles, motion);
        // Desde aquí, alturas respecto al reposo.
        const stand = Math.max(motion?.standHeight ?? 0, 0);
        const target = Math.min(motion?.targetHeight ?? 0, 0) + stand;
        // Anchura del redondeo entre los límites de las dos piernas: proporcional al tamaño y a
        // la velocidad (parado no hace falta: la altura no cambia de golpe y la pose no varía).
        const speedFactor = Math.min(Math.max((motion?.speed ?? 0) / this.config.walkSpeed, 0), 1);
        const smoothing = LEG_LIMIT_SMOOTHING * ((this.legLength.left + this.legLength.right) / 2) * speedFactor;
        const maxReach = motion?.maxReach ?? this.reachFactor;
        let legs = Number.POSITIVE_INFINITY;
        /**
         * What the legs that don't bear weight require (e.g. the one about to land), to round it off with the
         * knees.
         */
        let reaching = Number.POSITIVE_INFINITY;
        let kneeHeight = 0;
        let kneeWeight = 0;
        for (const side of ['left', 'right']) {
            updateDown(hips, this.rig[side].thigh);
            worldPosition(this.rig[side].thigh, this.hip);
            // Para la altura, el tobillo más alto al que puede llegar ese pie (si no se da, el suyo).
            const ankle = motion?.reachAnkles?.[side] ?? ankles[side];
            const dh = Math.hypot(this.hip.x - ankle.x, this.hip.z - ankle.z);
            /** Vertical offset of the hips at which the ankle ends up at `reach` from the hip. */
            const heightFor = (reach) => ankle.y + Math.sqrt(Math.max(reach * reach - dh * dh, 0)) - this.hip.y;
            const kw = motion?.kneeBend ? (motion.kneeWeights?.[side] ?? 0) : 0;
            if (kw > 0) {
                kneeHeight += kw * heightFor(Math.min(this.reachWithKnee(side, motion.kneeBend[side]), this.legLength[side] * maxReach));
                kneeWeight += kw;
            }
            const weight = motion?.reachWeights?.[side] ?? 1;
            if (weight <= 0)
                continue;
            const limit = heightFor(this.legLength[side] * maxReach);
            // Peso 1: la pierna limita del todo; peso 0: no influye; entre medias, mezcla continua.
            const term = target + (limit - target) * weight;
            legs = legs === Number.POSITIVE_INFINITY ? term : smoothMin(legs, term, smoothing);
            const free = target + (limit - target) * weight * (1 - Math.min(kw, 1));
            reaching = reaching === Number.POSITIVE_INFINITY ? free : Math.min(reaching, free);
            const lw = motion?.landings ? (motion.landingWeights?.[side] ?? 0) : 0;
            if (lw > 0) {
                const landing = motion.landings[side];
                const dhLanding = Math.hypot(this.hip.x - landing.x, this.hip.z - landing.z);
                const reachLanding = this.legLength[side] * maxReach;
                const limitLanding = landing.y + Math.sqrt(Math.max(reachLanding * reachLanding - dhLanding * dhLanding, 0)) - this.hip.y;
                reaching = Math.min(reaching, target + (limitLanding - target) * lw);
            }
        }
        // Rodillas: la altura que piden las piernas de apoyo; con peso total < 1 (p. ej. corriendo)
        // se mezcla con la deseada, así que solo manda del todo al caminar.
        const fromKnees = kneeWeight > 0 ? target + (kneeHeight / kneeWeight - target) * Math.min(kneeWeight, 1) : target;
        // La pierna que va a aterrizar baja las caderas para alcanzar el suelo: en vez de una esquina
        // (pasar de golpe de las rodillas a ese límite) se redondea, solo con las piernas sin peso
        // (con la de apoyo bajaría las caderas sin motivo). Los límites duros siguen mandando.
        // El redondeo solo actúa en la medida en que esas piernas exigen bajar de la altura deseada
        // (si no exigen nada, su valor neutro es `target` y no debe bajar las caderas).
        const demand = Number.isFinite(reaching) && smoothing > 0 ? Math.min(Math.max((target - reaching) / smoothing, 0), 1) : 0;
        const kneesAndReach = Number.isFinite(reaching) ? smoothMin(fromKnees, reaching, smoothing * Math.min(kneeWeight, 1) * demand) : fromKnees;
        // Entre la altura deseada y el límite de las piernas, el mismo redondeo que entre las dos piernas
        // (en la medida de `limitRounding`): con un mínimo exacto, cuando una pierna empieza o deja de
        // limitar (corriendo: al despegar estirada, al aterrizar) la velocidad vertical de las caderas
        // cambiaría de golpe.
        const rounding = smoothing * Math.min(Math.max(motion?.limitRounding ?? 0, 0), 1);
        // Y entre los límites de las piernas y la altura de las rodillas, también redondeado: al despegar,
        // la pierna de atrás (estirada) deja de limitar y las caderas pasaban de golpe de seguirla a
        // seguir a las rodillas.
        const dy = this.smoothRise(smoothMin(smoothMin(target, legs, rounding), kneesAndReach, smoothing * KNEE_LIMIT_ROUNDING), motion?.dt);
        this.offset = dy - stand;
        worldPosition(hips, this.tmp);
        this.tmp.y += dy;
        setWorldPositionNode(hips, this.tmp);
        updateSubtree(hips);
    }
    /**
     * Orientation of the pelvis. Character axes: F = forward, R = F × UP (right).
     *  - yaw  (about UP): a positive angle brings the right side forward.
     *  - roll (about F):  a positive angle lowers the right side.
     *  - pitch (about R): a negative angle tilts forward.
     */
    orient(ankles, motion) {
        const c = this.config;
        const F = motion.forward;
        const R = this.right.crossVectors(F, UP).normalize();
        const ahead = this.tmp.subVectors(ankles.right, ankles.left).dot(F); // > 0: pie derecho delante
        // Lo que piden los pasos (cambia a saltos: la caída sigue al reparto del peso, que solo
        // cambia en el doble apoyo; el giro se satura con los pies separados)…
        this.yawSpring.target = c.pelvisRotation * DEG * (motion.rotation ?? clamp(ahead / c.stepLength, -1, 1));
        this.rollSpring.target = c.pelvisObliquity * DEG * (motion.obliquity ?? motion.supportWeights.left - motion.supportWeights.right);
        const pace = clamp(motion.speed / c.walkSpeed, 0, 1);
        this.tiltSpring.target = -c.pelvisTiltSwing * DEG * pace * (motion.tilt ?? 0);
        // …y la pelvis lo sigue con amortiguación: un balanceo continuo en vez de un interruptor.
        if (this.springsReady && motion.dt !== undefined && motion.dt > 0) {
            const w = 2 * Math.PI * c.pelvisFrequency;
            // La rotación no debe ir retrasada (adelanta la pierna que aterriza): muelle más rápido.
            stepSpring(this.yawSpring, 2 * w, c.pelvisDamping, motion.dt);
            stepSpring(this.rollSpring, w, c.pelvisDamping, motion.dt);
            // Dos ondas por zancada: muelle más rápido aún (y sin rebote) para no retrasarla.
            stepSpring(this.tiltSpring, 4 * w, 1, motion.dt);
        }
        else {
            snapSpring(this.yawSpring);
            snapSpring(this.rollSpring);
            snapSpring(this.tiltSpring);
        }
        this.springsReady = motion.dt !== undefined;
        const yaw = this.yawSpring.value;
        const roll = this.rollSpring.value;
        const tilt = this.tiltSpring.value;
        const pitch = -c.pelvisTilt * DEG * pace + tilt - (motion.extraPitch ?? 0);
        this.q.setFromAxisAngle(UP, yaw);
        this.q.multiply(this.qAxis.setFromAxisAngle(F, roll));
        this.q.multiply(this.qAxis.setFromAxisAngle(R, pitch));
        worldQuaternion(this.rig.hips, this.qWorld);
        setWorldQuaternionNode(this.rig.hips, this.qWorld.premultiply(this.q));
        this.angles.yaw = yaw;
        this.angles.roll = roll;
        this.angles.pitch = pitch;
        this.angles.tilt = tilt;
    }
}
/**
 * Width of the rounding between the height limits of the legs, in leg lengths (at walkSpeed or above). In
 * double support it lowers the hips below what both legs need: with 0.05 the trailing knee was bent ~23° when
 * the other heel struck (CMU: ~18°; a person, 5–10°).
 */
const LEG_LIMIT_SMOOTHING = 0.025;
/** Frequency (Hz) of the spring with which the hips follow the requested height when rising. */
const RISE_FREQUENCY = 5;
/**
 * Rounding between the limits of the legs and the height the knees ask for, as a fraction of the
 * previous one.
 */
const KNEE_LIMIT_ROUNDING = 0.5;
/**
 * Smooth minimum (polynomial): equal to min(a, b) when they differ by more than `k`; otherwise a little
 * less, with a continuous derivative. Never greater than min(a, b).
 */
function smoothMin(a, b, k) {
    if (k <= 0)
        return Math.min(a, b);
    const h = Math.max(k - Math.abs(a - b), 0) / k;
    return Math.min(a, b) - (h * h * k) / 4;
}
function clamp(v, min, max) {
    return Math.min(Math.max(v, min), max);
}
//# sourceMappingURL=PelvisController.js.map