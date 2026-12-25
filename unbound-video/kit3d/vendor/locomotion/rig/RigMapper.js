import { Bone, PropertyBinding } from 'three';
import { estimateForward, FINGER_NAMES, } from "./HumanRig.js";
/** Thrown when required bones are missing or the chain of a leg is invalid. */
export class RigMappingError extends Error {
    problems;
    constructor(problems) {
        super(`Invalid rig mapping:\n- ${problems.join('\n- ')}`);
        this.name = 'RigMappingError';
        this.problems = problems;
    }
}
/**
 * Builds a HumanRig from a loaded model and an explicit mapping.
 *
 * The names in the mapping are looked up as they are and, if not found, in the form sanitized by Three
 * (`mixamorig:Hips` → `mixamorigHips`), so both Blender names and the ones the inspector shows work.
 */
export function mapHumanRig(root, mapping) {
    const errors = [];
    const warnings = [];
    // Índice nombre → bone
    const bonesByName = new Map();
    root.traverse((obj) => {
        if (!(obj instanceof Bone))
            return;
        if (bonesByName.has(obj.name))
            warnings.push(`Duplicate bone name: "${obj.name}"`);
        else
            bonesByName.set(obj.name, obj);
    });
    const find = (name) => bonesByName.get(name) ?? bonesByName.get(PropertyBinding.sanitizeNodeName(name));
    const required = (label, name) => {
        const bone = find(name);
        if (!bone)
            errors.push(`Missing required bone ${label} ("${name}")`);
        return bone;
    };
    const optional = (label, name) => {
        if (name === undefined)
            return undefined;
        const bone = find(name);
        if (!bone)
            warnings.push(`Optional bone ${label} ("${name}") not found`);
        return bone;
    };
    // Huesos de torsión: opcionales y cosméticos. Si el mapping los nombra pero el modelo no tiene
    // ninguno (p. ej. el preset de Rigify con un metarig sin twist) se avisa una sola vez.
    const twistMissing = [];
    let twistFound = 0;
    const twist = (label, name, segment) => {
        if (name === undefined)
            return undefined;
        const bone = find(name);
        if (!bone) {
            twistMissing.push(`${label} ("${name}")`);
            return undefined;
        }
        twistFound++;
        if (bone.parent !== segment) {
            warnings.push(`${label}: "${bone.name}" is not a direct child of "${segment.name}", ignored`);
            return undefined;
        }
        return bone;
    };
    const mapLeg = (side, m) => {
        const thigh = required(`${side}.thigh`, m.thigh);
        const shin = required(`${side}.shin`, m.shin);
        const foot = required(`${side}.foot`, m.foot);
        const toe = optional(`${side}.toe`, m.toe);
        if (!thigh || !shin || !foot)
            return undefined;
        // El Two-Bone IK necesita una cadena directa muslo → tibia → pie.
        if (shin.parent !== thigh)
            errors.push(`${side}: "${shin.name}" is not a direct child of "${thigh.name}"`);
        if (foot.parent !== shin)
            errors.push(`${side}: "${foot.name}" is not a direct child of "${shin.name}"`);
        if (toe && toe.parent !== foot)
            warnings.push(`${side}: "${toe.name}" is not a direct child of "${foot.name}"`);
        return {
            thigh,
            shin,
            foot,
            toe,
            thighTwist: twist(`${side}.thighTwist`, m.thighTwist, thigh),
            shinTwist: twist(`${side}.shinTwist`, m.shinTwist, shin),
        };
    };
    const mapArm = (side, m) => {
        if (!m)
            return undefined;
        const upperArm = optional(`${side}.upperArm`, m.upperArm);
        const forearm = optional(`${side}.forearm`, m.forearm);
        const hand = optional(`${side}.hand`, m.hand);
        const shoulder = optional(`${side}.shoulder`, m.shoulder);
        if (!upperArm || !forearm || !hand) {
            warnings.push(`${side}: incomplete arm, ignored`);
            return undefined;
        }
        return {
            shoulder,
            upperArm,
            forearm,
            hand,
            fingers: mapFingers(side, m.fingers),
            upperArmTwist: twist(`${side}.upperArmTwist`, m.upperArmTwist, upperArm),
            forearmTwist: twist(`${side}.forearmTwist`, m.forearmTwist, forearm),
        };
    };
    // Cada dedo es opcional: si falta una falange o la cadena no es directa, se ignora ese dedo.
    const mapFingers = (side, m) => {
        if (!m)
            return undefined;
        const fingers = {};
        for (const name of FINGER_NAMES) {
            const names = m[name];
            if (!names || names.length === 0)
                continue;
            // Se usan las falanges encontradas desde la base, sin aviso: muchos rigs no exportan la última
            // como hueso porque no tiene pesos (p. ej. algunos Mixamo).
            const chain = [];
            for (const n of names) {
                const bone = find(n);
                if (!bone)
                    break;
                chain.push(bone);
            }
            if (chain.length === 0) {
                warnings.push(`${side}: base of finger ${name} ("${names[0]}") not found, ignored`);
                continue;
            }
            if (chain.some((b, i) => i > 0 && b.parent !== chain[i - 1])) {
                warnings.push(`${side}: the phalanges of finger ${name} do not form a direct chain, ignored`);
                continue;
            }
            fingers[name] = chain;
        }
        return Object.keys(fingers).length > 0 ? fingers : undefined;
    };
    const hips = required('hips', mapping.hips);
    const left = mapLeg('left', mapping.left);
    const right = mapLeg('right', mapping.right);
    if (errors.length > 0 || !hips || !left || !right)
        throw new RigMappingError(errors);
    for (const leg of [left, right]) {
        if (!isDescendantOf(leg.thigh, hips)) {
            warnings.push(`"${leg.thigh.name}" does not hang from the hips "${hips.name}"`);
        }
    }
    const rig = {
        root,
        hips,
        left,
        right,
        spine: optional('spine', mapping.spine),
        chest: optional('chest', mapping.chest),
        neck: optional('neck', mapping.neck),
        head: optional('head', mapping.head),
        leftArm: mapArm('leftArm', mapping.leftArm),
        rightArm: mapArm('rightArm', mapping.rightArm),
    };
    // Sin ninguno, nada que avisar: son opcionales (un metarig de Rigify no los tiene; antes, a todos les aparecía un
    // aviso). Con algunos sí y otros no, probablemente el mapping no coincide con el modelo.
    if (twistMissing.length > 0 && twistFound > 0) {
        for (const missing of twistMissing)
            warnings.push(`Twist bone ${missing} not found`);
    }
    // Comprobación de coherencia: si los pies apuntan hacia atrás respecto
    // al eje izquierda→derecha, probablemente left/right están intercambiados.
    if (left.toe && right.toe) {
        root.updateWorldMatrix(true, true);
        const byToes = estimateForward(rig, 'toes');
        const byLateral = estimateForward(rig, 'lateral');
        if (byToes.dot(byLateral) < 0) {
            warnings.push('The feet point the opposite way from what is expected: are left/right swapped in the mapping?');
        }
    }
    return { rig, warnings };
}
function isDescendantOf(obj, ancestor) {
    for (let p = obj.parent; p; p = p.parent)
        if (p === ancestor)
            return true;
    return false;
}
//# sourceMappingURL=RigMapper.js.map