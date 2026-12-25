/**
 * three-procedural-locomotion — procedural human locomotion for Three.js.
 *
 * Main API: `createProceduralHuman` / `ProceduralHuman`.
 * The rest (rig, ground, IK, controllers) is exported for advanced uses.
 * The visual debugging helpers are in `three-procedural-locomotion/debug`.
 */
// ---------- API principal ----------
export { createProceduralHuman, ProceduralHuman, } from "./ProceduralHuman.js";
export { stylePresets } from "./presets.js";
export { applyBasicControls, basicControls, neutralBasicControls, } from "./tuning/basicControls.js";
export { ACCELERATION_PARAMS, CONSTRUCTION_ONLY_PARAMS, ConfigError, defaultConfig, LENGTH_PARAMS, PER_ACCELERATION_PARAMS, REFERENCE_LEG_LENGTH, SPEED_PARAMS, scaleConfig, resolveConfig, validateConfig, } from "./config.js";
// ---------- Rig ----------
export { estimateForward, FINGER_NAMES, measureLegLength, } from "./rig/HumanRig.js";
export { mapHumanRig, RigMappingError } from "./rig/RigMapper.js";
export { checkModel } from "./rig/checkModel.js";
export { inspectSkeleton } from "./rig/inspectSkeleton.js";
export { mixamoMapping } from "./rig/presets/mixamo.js";
export { rigifyMapping } from "./rig/presets/rigify.js";
// ---------- Suelo ----------
export { createGroundHit, RaycastGroundDetector } from "./terrain/GroundDetector.js";
export { StaticGroundDetector } from "./terrain/StaticGroundDetector.js";
export { Colliders } from "./terrain/Colliders.js";
export { createSurfaceHit, RaycastSurfaceDetector } from "./terrain/SurfaceDetector.js";
// ---------- Avanzado: bloques internos ----------
export { LocomotionController } from "./locomotion/LocomotionController.js";
export { defaultLocomotionConfig } from "./locomotion/LocomotionConfig.js";
export { defaultMoveToConfig, MoveToController } from "./navigation/MoveToController.js";
export { computeJumpProfile, JUMP_MAX_EFFORT } from "./locomotion/JumpProfile.js";
export { LegIK } from "./ik/LegIK.js";
export { TwoBoneIK } from "./ik/TwoBoneIK.js";
export { defaultFootPlacementConfig, FootPlacement, } from "./terrain/FootPlacement.js";
export { setWorldPosition, setWorldQuaternion } from "./core/transforms.js";
//# sourceMappingURL=index.js.map