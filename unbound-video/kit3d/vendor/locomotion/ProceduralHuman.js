import { Vector3 } from 'three';
import { ConfigError, CONSTRUCTION_ONLY_PARAMS, defaultConfig, REFERENCE_LEG_LENGTH, resolveConfig, scaleConfig, validateConfig, } from "./config.js";
import { LocomotionController } from "./locomotion/LocomotionController.js";
import { defaultMoveToConfig, MoveToController } from "./navigation/MoveToController.js";
import { PathPlanner } from "./navigation/PathPlanner.js";
import { Colliders } from "./terrain/Colliders.js";
import { estimateForward, measureLegLength } from "./rig/HumanRig.js";
import { stylePresets } from "./presets.js";
import { checkModel } from "./rig/checkModel.js";
import { mapHumanRig } from "./rig/RigMapper.js";
import { RaycastGroundDetector } from "./terrain/GroundDetector.js";
import { RaycastSurfaceDetector } from "./terrain/SurfaceDetector.js";
const SIDES = ['left', 'right'];
/** Stuck this long (s) on the route of a `moveTo`, it plans it again; at most this many times. */
const STUCK_TIME = 1;
const MAX_REPLANS = 3;
/**
 * Human character with procedural locomotion (no baked animations).
 *
 * Usage:
 * ```ts
 * const human = createProceduralHuman({ model: gltf.scene, mapping: mixamoMapping, ground: [floor] });
 * human.moveTo(point, { run: true });
 * // every frame:
 * human.update(dt);
 * ```
 *
 * Control:
 *  - continuous: `targetSpeed` (m/s), `targetHeading` (rad, positive = to the left), `targetCrouch` (0–1);
 *  - actions: `moveTo()`, `stop()`, `jump()`, `touch()` (and, with `touchables`, it touches things on its own
 *    when passing by).
 * Setting the speed or heading by hand cancels the current `moveTo`.
 */
export class ProceduralHuman {
    /** Bones of the model found with the mapping. */
    rig;
    /**
     * Non-blocking warnings: about the mapping (missing optional bones…) and the model (rest pose, scale,
     * origin, proportions outside what is tested; see `checkModel`). Show them during development.
     */
    warnings;
    /**
     * Active configuration, with the lengths of the reference character (unscaled).
     * To change it at runtime use `setConfig` (it validates the values).
     */
    config;
    /**
     * Configuration used for the simulation: `config` with lengths × `bodyScale`. With `speedScale: 'auto'`,
     * speeds and accelerations are also × `bodyScale` (leans per acceleration ÷), on the simulation's internal
     * clock (see `speedScale`).
     */
    effectiveConfig;
    /** Factor applied to the lengths in the configuration. */
    bodyScale;
    /** Factor applied to speeds: √bodyScale with `speedScale: 'auto'`; otherwise 1. */
    speedScale;
    /** Average leg length of the model (m). */
    legLength;
    /** Advanced access to the locomotion controller (internal state of the gait, feet, pelvis…). */
    locomotion;
    /** Acceso avanzado al point and click. */
    navigation;
    pathPlanner;
    colliderList = null;
    route = [];
    /** For each point of `route`, whether the stretch that ends at it goes along a narrow path. */
    routeNarrow = [];
    routeStart = new Vector3();
    /** Destination of the last `moveTo` with a route (to plan it again if it gets stuck), and how. */
    routeTarget = new Vector3();
    routeRun = false;
    /** Seconds stuck on that route, and how many times it has planned it again. */
    stuckTime = 0;
    replans = 0;
    /** A `moveTo` given in the air: it plans its route on landing. */
    planOnLanding = false;
    mutableConfig;
    scaledConfig;
    maxTimeStep;
    maxFrameTime;
    /**
     * Simulation seconds per real second. With `speedScale: 'auto'`, the configuration is scaled as a
     * geometric copy of the character (lengths, speeds and accelerations × bodyScale), and the clock runs at
     * 1/√bodyScale: the result is dynamic similarity (speeds × √s, times × √s, accelerations unchanged), also
     * for the internal constants of the locomotion. Speeds are converted on the way in and out (× clock = real
     * m/s).
     */
    clock;
    /** Is the configuration scaled as a geometric copy (`speedScale: 'auto'`)? */
    geometric;
    velocityOut = new Vector3();
    listeners = {
        footstep: new Set(),
        liftoff: new Set(),
        land: new Set(),
        arrive: new Set(),
        touch: new Set(),
    };
    previousPhase = { left: 'PLANTED', right: 'PLANTED' };
    previousJump = 'GROUNDED';
    constructor(options) {
        this.mutableConfig = resolveConfig({ ...presetConfig(options.preset), ...options.config });
        this.config = this.mutableConfig;
        this.maxTimeStep = positiveOption('maxTimeStep', options.maxTimeStep, 1 / 30);
        this.maxFrameTime = positiveOption('maxFrameTime', options.maxFrameTime, 0.25);
        const { rig, warnings } = mapHumanRig(options.model, options.mapping);
        this.rig = rig;
        // Del mapping y del modelo (pose de reposo, escala, proporciones): ver checkModel.
        this.warnings = [...warnings, ...checkModel(rig, options.forward)];
        this.legLength = measureLegLength(rig);
        const bodyScale = options.bodyScale ?? 'auto';
        if (bodyScale === 'auto') {
            const ratio = this.legLength / REFERENCE_LEG_LENGTH;
            this.bodyScale = Math.abs(ratio - 1) < 1e-6 ? 1 : ratio; // el de referencia: exactamente 1
        }
        else {
            this.bodyScale = positiveOption('bodyScale', bodyScale, 1);
        }
        const speedScale = options.speedScale ?? 'auto';
        if (speedScale !== 'auto' && speedScale !== 'off') {
            throw new RangeError(`ProceduralHuman: "speedScale" must be 'auto' or 'off' (received: ${String(speedScale)})`);
        }
        this.geometric = speedScale === 'auto';
        this.speedScale = this.geometric ? Math.sqrt(this.bodyScale) : 1;
        this.clock = this.geometric ? this.speedScale / this.bodyScale : 1;
        this.scaledConfig = scaleConfig(this.mutableConfig, this.bodyScale, undefined, this.geometric);
        this.effectiveConfig = this.scaledConfig;
        const detector = Array.isArray(options.ground) ? new RaycastGroundDetector(options.ground) : options.ground;
        const forward = options.forward?.clone().setY(0).normalize() ?? estimateForward(rig, 'toes');
        this.locomotion = new LocomotionController(rig, forward, detector, this.scaledConfig, options.seed ?? 1);
        this.navigation = new MoveToController(this.locomotion, pickMoveToConfig(this.scaledConfig));
        const stairs = this.locomotion.stairs;
        this.pathPlanner = new PathPlanner(detector, () => this.locomotion.config, () => Math.max(stairs.toeFront + stairs.heelBack, this.locomotion.colliders ? this.locomotion.bodyRadius : 0), () => this.locomotion.colliders, () => this.locomotion.bodyHeight);
        if (options.touchables)
            this.touchables = options.touchables;
        if (options.colliders)
            this.colliders = options.colliders;
        this.reset();
    }
    // ---------- Control ----------
    /** Desired speed (m/s). Setting it cancels the current `moveTo`. */
    get targetSpeed() {
        return this.locomotion.targetSpeed * this.clock;
    }
    set targetSpeed(value) {
        this.navigation.cancel();
        this.locomotion.targetSpeed = value / this.clock;
    }
    /**
     * Desired heading (rad; 0 = initial orientation, positive = to the left). Setting it cancels the `moveTo`.
     */
    get targetHeading() {
        return this.locomotion.targetHeading;
    }
    set targetHeading(value) {
        this.navigation.cancel();
        this.locomotion.targetHeading = value;
    }
    /** Desired crouch (0 = standing, 1 = fully crouched). */
    get targetCrouch() {
        return this.locomotion.targetCrouch;
    }
    set targetCrouch(value) {
        this.locomotion.targetCrouch = Math.min(Math.max(value, 0), 1);
    }
    /**
     * Walk (or jog, with `run`, at `jogSpeed`) to a point on the ground (world). If something it can't step is in the way (a
     * riser higher than `maxStepUp`, a drop deeper than `maxStepDown`, a hole), it plans a route round it from
     * the start and follows it with curves; it goes up a platform by its stairs. If the point can't be reached,
     * it goes to the reachable one closest to it (`moveTarget`). With `avoid: false`, in a straight line (it
     * stops in front of what it can't step). It only sees the ground: not walls or columns that aren't part of it. In the
     * air (jumping), it plans the route on landing.
     */
    moveTo(point, options = {}) {
        const run = options.run ?? false;
        const body = this.locomotion.body.state;
        const start = this.routeStart.copy(body.position);
        if (Number.isFinite(body.groundHeight))
            start.y = body.groundHeight;
        this.startOnFeet(start, point);
        this.route.length = 0;
        this.routeTarget.copy(point);
        this.routeRun = run;
        this.stuckTime = 0;
        this.replans = (options.avoid ?? true) ? 0 : MAX_REPLANS;
        // En el aire, la planea al caer (de momento, en línea recta): desde allí, el suelo bajo la raíz es el fondo de lo
        // que salta, y la ruta lo mandaba a él.
        this.planOnLanding = (options.avoid ?? true) && body.airborne;
        if (this.planOnLanding) {
            this.navigation.setTarget(point, run);
            return;
        }
        const planned = (options.avoid ?? true) && this.pathPlanner.plan(start, point, this.route, this.routeNarrow, run);
        if (planned && (this.route.length > 1 || this.routeNarrow[0])) {
            this.navigation.setTarget(this.route[this.route.length - 1], run, this.route, this.routeNarrow, this.pathPlanner.arrival);
        }
        else {
            this.navigation.setTarget(this.route.length === 1 ? this.route[0] : point, run);
        }
    }
    /**
     * Walk (or jog, with `run`, at `jogSpeed`) along a route (world points; the last one is the destination), e.g. from a
     * navmesh: it heads for a point a little ahead on it, so it turns at its corners along curves. It doesn't
     * check it: what it can't step, it stops in front of.
     */
    followPath(points, options = {}) {
        if (points.length === 0)
            return;
        this.planOnLanding = false;
        this.navigation.setTarget(points[points.length - 1], options.run ?? false, points);
    }
    /**
     * Straddling a gap (the ground under the root lower than the feet stand, by more than `maxStepDown`), a route starts
     * from the foot on the ground closest to `target` (moves `start` there): from the bottom of a crevice it found no way
     * out and sent the character into it.
     */
    startOnFeet(start, target) {
        const loco = this.locomotion;
        let lowest = Number.POSITIVE_INFINITY;
        let best = null;
        let bestDistance = Number.POSITIVE_INFINITY;
        for (const side of SIDES) {
            const foot = loco.feet[side];
            if (foot.phase === 'SWING')
                continue;
            lowest = Math.min(lowest, foot.planted.y - loco.planner.placement(side).ankleHeight);
            const distance = Math.hypot(target.x - foot.planted.x, target.z - foot.planted.z);
            if (distance < bestDistance) {
                bestDistance = distance;
                best = side;
            }
        }
        if (best === null || !(lowest - start.y > loco.config.maxStepDown))
            return;
        const foot = loco.feet[best].planted;
        start.set(foot.x, foot.y - loco.planner.placement(best).ankleHeight, foot.z);
    }
    /**
     * Following the route of a `moveTo`, stuck (it wants to walk but doesn't move for STUCK_TIME, e.g. in front of
     * something the route cut too close): it plans it again from where it is, at most MAX_REPLANS times.
     */
    replanIfStuck(dt) {
        const n = this.navigation;
        const body = this.locomotion.body.state;
        const stuck = n.active && n.path.length > 0 && this.locomotion.targetSpeed > 0.2 && body.speed < 0.05;
        this.stuckTime = stuck ? this.stuckTime + dt : 0;
        if (this.stuckTime < STUCK_TIME || this.replans >= MAX_REPLANS)
            return;
        const replans = this.replans + 1;
        this.moveTo(this.routeTarget, { run: this.routeRun });
        this.replans = replans;
    }
    /** Stop: cancels the `moveTo` and sets the desired speed to 0. */
    stop() {
        this.planOnLanding = false;
        this.navigation.cancel();
        this.locomotion.targetSpeed = 0;
    }
    /**
     * What it can touch when passing by: meshes (raycast) or your own detector; null = nothing (only
     * `touch()`). Can be changed at any time (e.g. when loading another area).
     */
    /** What it mustn't go through, besides the ground (see the `colliders` option); null = nothing. */
    get colliders() {
        return this.colliderList;
    }
    set colliders(value) {
        this.colliderList = value && value.length > 0 ? [...value] : null;
        this.locomotion.colliders = this.colliderList ? new Colliders(this.colliderList) : null;
    }
    get touchables() {
        return this.locomotion.surfaces;
    }
    set touchables(value) {
        this.locomotion.surfaces = Array.isArray(value) ? new RaycastSurfaceDetector(value) : value;
    }
    /** Touch on its own whatever is within reach when passing by (with `touchables`). Yes by default. */
    get autoTouch() {
        return this.locomotion.touch.auto;
    }
    set autoTouch(value) {
        this.locomotion.touch.auto = value;
    }
    /**
     * While walking, slide the hand along what it touches while it stays alongside (a wall, a railing; a
     * column, until it is behind). Yes by default; with false, it touches and lets go.
     */
    get touchSlide() {
        return this.locomotion.touch.slide;
    }
    set touchSlide(value) {
        this.locomotion.touch.slide = value;
    }
    /**
     * Rest a hand on `point` (world): it brings the hand there, palm towards the surface; while walking, it
     * slides it along the surface (`slide`, `touchSlide` by default) and withdraws it as when passing by (or,
     * with `hold`, when `releaseTouch` is called). Returns false if it can't reach (taking into account where
     * it is walking), if it is running or in the air.
     */
    touch(point, options = {}) {
        return this.locomotion.touch.touch(point, this.locomotion.touchMotion(), this.locomotion.surfaces, options);
    }
    /** Withdraws the hand (or both) from the surface. */
    releaseTouch(side) {
        this.locomotion.touch.release(side);
    }
    /**
     * What a hand is doing: 'none', 'reach' (moving towards the surface), 'contact' (resting) or 'release'
     * (coming back).
     */
    touchPhase(side) {
        return this.locomotion.touch.phase(side);
    }
    /**
     * Jump. Without `intent`, `jumpSpeed` up, keeping its speed; with `{ distance }` and/or `{ height }` (m), as far
     * (from standing, a long jump) or as high as that, up to what it can (see `computeJumpProfile`). The crouch, the
     * arms, the trunk and the timings follow from it. Returns false if it isn't possible right now (already in the air or
     * preparing a jump).
     */
    jump(intent) {
        return this.locomotion.requestJump(intent);
    }
    /**
     * Advances the simulation by `dt` seconds. Call once per frame, after giving commands and before
     * rendering.
     */
    update(dt) {
        if (!(dt > 0))
            return;
        // En tiempo de simulación (ver `clock`): los pasos máximos se aplican a ese tiempo.
        const total = Math.min(dt, this.maxFrameTime) * this.clock;
        const steps = Math.ceil(total / this.maxTimeStep - 1e-9);
        const step = total / steps;
        for (let i = 0; i < steps; i++) {
            const navigating = this.navigation.active;
            if (this.planOnLanding && !this.locomotion.body.state.airborne) {
                this.planOnLanding = false;
                if (this.navigation.active)
                    this.moveTo(this.routeTarget, { run: this.routeRun });
            }
            this.replanIfStuck(step);
            this.navigation.update(step);
            // Hasta dónde llegará (para el gesto de tocar: en un tramo corto, se para antes de que llegue la mano).
            this.locomotion.travelLimit = this.navigation.active ? this.navigation.remaining() : Number.POSITIVE_INFINITY;
            this.locomotion.update(step);
            this.emitEvents(navigating);
        }
    }
    // ---------- Estado ----------
    /** Position of the character's root (world). Don't modify it: use `reset` after moving it. */
    get position() {
        return this.locomotion.body.state.position;
    }
    /** Velocidad horizontal actual (m/s). */
    get speed() {
        return this.locomotion.speed * this.clock;
    }
    /** Current velocity (world, m/s). The vector belongs to the character: copy it to keep it. */
    get velocity() {
        return this.velocityOut.copy(this.locomotion.velocity).multiplyScalar(this.clock);
    }
    /** Rumbo actual (rad). */
    get heading() {
        return this.locomotion.body.state.heading;
    }
    /** In the air (jumping)? */
    get airborne() {
        return this.locomotion.body.state.airborne;
    }
    /** Jump phase: GROUNDED, TAKEOFF, AIRBORNE or LANDING. */
    get jumpPhase() {
        return this.locomotion.jumping.phase;
    }
    /** Agachado actual (0–1). */
    get crouch() {
        return this.locomotion.crouch;
    }
    /**
     * How much it is balancing on a narrow path (0–1; see `narrowWidth`): feet in line, arms out, slower. It
     * detects the path on its own.
     */
    get balance() {
        return this.locomotion.balance;
    }
    /**
     * How much it is going along a ledge with its back to the wall (0–1; see `ledgeWidth`): it goes sideways, facing
     * away from the wall, bringing one foot up to the other. It detects the ledge on its own. Along it, `heading` is
     * where it goes; the body faces `facingOffset` rad from there (see `locomotion.body.state`).
     */
    get ledge() {
        return this.locomotion.ledgeBlend;
    }
    /** idle (still, feet on the ground) or walk (taking steps, walking or running). */
    get gaitMode() {
        return this.locomotion.gait.mode;
    }
    /** How much it runs instead of walking (0 = walking, 1 = running). */
    get runBlend() {
        return this.locomotion.gait.blend;
    }
    /** Pace of the run (0–1): 0 = jogging (up to `jogSpeed`), 1 = a full run (at `runSpeed`). */
    get runPace() {
        return this.locomotion.gait.pace;
    }
    /** Destination of the current `moveTo` (or `followPath`), or null. */
    get moveTarget() {
        return this.navigation.active ? this.navigation.target : null;
    }
    /**
     * What is left of the route of the current `moveTo` or `followPath` (world points, a copy; the last one is
     * `moveTarget`), or null if it goes in a straight line or isn't going anywhere.
     */
    get movePath() {
        const n = this.navigation;
        if (!n.active || n.path.length === 0)
            return null;
        return n.path.slice(n.pathIndex).map((p) => p.clone());
    }
    /**
     * What the foot placement found under a foot (raycasts of the heel and the toes, hit point and normal, ankle
     * target): for `FootDebug` (`three-procedural-locomotion/debug`). It is updated in each `update`.
     */
    footGround(side) {
        return this.locomotion.planner.placement(side).state;
    }
    /** State of a foot: PLANT, PLANTED, LIFT or SWING. */
    footPhase(side) {
        return this.locomotion.feet[side].phase;
    }
    // ---------- Configuración ----------
    /**
     * Changes parameters at runtime (they are validated; if any is invalid, none is applied).
     * See `CONSTRUCTION_ONLY_PARAMS` for those that only count when creating the character.
     */
    setConfig(changes) {
        validateConfig(changes, this.mutableConfig);
        const ignored = CONSTRUCTION_ONLY_PARAMS.filter((key) => key in changes && changes[key] !== this.mutableConfig[key]);
        if (ignored.length > 0) {
            console.warn(`ProceduralHuman.setConfig: ${ignored.join(', ')} only takes effect when the character is created.`);
        }
        Object.assign(this.mutableConfig, changes);
        scaleConfig(this.mutableConfig, this.bodyScale, this.scaledConfig, this.geometric);
        this.locomotion.planner.syncStepWidth();
        Object.assign(this.navigation.config, pickMoveToConfig(this.scaledConfig));
    }
    /**
     * Switches to a walking style at runtime: the whole configuration goes back to the defaults + the style
     * (`'default'` = no style) + `overrides`. Anything changed earlier with `setConfig` is lost (pass it in
     * `overrides` to keep it).
     */
    applyPreset(preset, overrides = {}) {
        this.setConfig({ ...defaultConfig, ...presetConfig(preset === 'default' ? undefined : preset), ...overrides });
    }
    // ---------- Eventos ----------
    /** Subscribes to an event. Returns a function that cancels the subscription. */
    on(event, listener) {
        this.listeners[event].add(listener);
        return () => this.off(event, listener);
    }
    off(event, listener) {
        this.listeners[event].delete(listener);
    }
    // ---------- Ciclo de vida ----------
    /**
     * Still (desired speed 0, no moveTo), with the feet on the ground under the character at its current
     * position and with the initial orientation. Use it after moving the model by hand (teleporting); the
     * ground is searched up to 50 m below.
     */
    reset() {
        this.navigation.cancel();
        this.locomotion.targetSpeed = 0;
        this.locomotion.reset();
        for (const side of SIDES)
            this.previousPhase[side] = this.locomotion.feet[side].phase;
        this.previousJump = this.locomotion.jumping.phase;
    }
    /**
     * Moves the character by `offset` (world) without changing its motion: it keeps walking, running or
     * flying through the air exactly the same, with the feet, the trajectories and the `moveTo` destination
     * shifted along with it (unlike moving the model and calling `reset`, which stops it).
     * Useful for:
     *  - walking in place (treadmill): every frame, shift it back by what it moved horizontally;
     *  - a floating origin in large worlds: shift the character and the ground together.
     * The ground doesn't move: at the new place it must be the same (flat, or shifted too).
     * With `StaticGroundDetector`, if you move the ground, call `rebuild()`.
     */
    shiftOrigin(offset) {
        this.locomotion.shift(offset);
        this.navigation.shift(offset);
    }
    /**
     * Stops controlling the skeleton and returns it to its rest pose (e.g. to hand the model over to another
     * system). To control it again: `reset()`.
     */
    restPose() {
        this.navigation.cancel();
        this.locomotion.restPose();
    }
    /** Returns the model to its rest pose and removes the subscriptions. */
    dispose() {
        this.restPose();
        for (const set of Object.values(this.listeners))
            set.clear();
    }
    emitEvents(wasNavigating) {
        for (const side of SIDES) {
            const foot = this.locomotion.feet[side];
            if (this.previousPhase[side] === 'SWING' && foot.phase !== 'SWING') {
                this.emit('footstep', { side, position: foot.planted.clone(), speed: this.speed });
            }
            this.previousPhase[side] = foot.phase;
        }
        const jump = this.locomotion.jumping;
        if (jump.phase !== this.previousJump) {
            if (jump.phase === 'AIRBORNE')
                this.emit('liftoff', { speed: this.speed });
            if (jump.phase === 'LANDING')
                this.emit('land', { impactSpeed: jump.impactSpeed * this.clock });
            this.previousJump = jump.phase;
        }
        if (wasNavigating && !this.navigation.active)
            this.emit('arrive', { position: this.position.clone() });
        for (const { side, point } of this.locomotion.touch.touched)
            this.emit('touch', { side, point: point.clone() });
    }
    emit(event, data) {
        for (const listener of this.listeners[event])
            listener(data);
    }
}
/**
 * Creates a procedural character. Throws `RigMappingError` or `ConfigError` if the mapping or the
 * configuration is invalid.
 */
export function createProceduralHuman(options) {
    return new ProceduralHuman(options);
}
function presetConfig(preset) {
    if (preset === undefined)
        return {};
    if (!Object.hasOwn(stylePresets, preset)) {
        throw new ConfigError([`unknown preset "${String(preset)}" (available: ${Object.keys(stylePresets).join(', ')})`]);
    }
    return stylePresets[preset];
}
function positiveOption(name, value, fallback) {
    if (value === undefined)
        return fallback;
    if (!(Number.isFinite(value) && value > 0))
        throw new RangeError(`ProceduralHuman: "${name}" must be a number > 0 (received: ${value})`);
    return value;
}
function pickMoveToConfig(config) {
    const out = {};
    for (const key of Object.keys(defaultMoveToConfig)) {
        if (config[key] !== undefined)
            out[key] = config[key];
    }
    return out;
}
//# sourceMappingURL=ProceduralHuman.js.map