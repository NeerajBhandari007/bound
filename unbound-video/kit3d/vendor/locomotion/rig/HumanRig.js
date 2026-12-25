import { Vector3 } from 'three';
export const FINGER_NAMES = ['thumb', 'index', 'middle', 'ring', 'pinky'];
const UP = new Vector3(0, 1, 0);
/**
 * Estimates the character's "forward" direction in world space (horizontal), from the rig and without
 * assuming the model's axes.
 *  - 'toes':    average of (toes − ankle) of both feet.
 *  - 'lateral': UP × (right hip − left hip).
 */
export function estimateForward(rig, source, out = new Vector3()) {
    out.set(0, 0, 0);
    const a = new Vector3();
    const b = new Vector3();
    if (source === 'toes') {
        for (const leg of [rig.left, rig.right]) {
            if (!leg.toe)
                continue;
            leg.toe.getWorldPosition(a);
            leg.foot.getWorldPosition(b);
            out.add(a.sub(b));
        }
    }
    else {
        rig.right.thigh.getWorldPosition(a);
        rig.left.thigh.getWorldPosition(b);
        out.crossVectors(UP, a.sub(b));
    }
    out.y = 0;
    return out.lengthSq() > 1e-12 ? out.normalize() : out;
}
/**
 * Average leg length (hip → knee → ankle, m, in world space) in the current pose. Used to scale
 * parameters to the character's size.
 */
export function measureLegLength(rig) {
    rig.root.updateWorldMatrix(true, true);
    const a = new Vector3();
    const b = new Vector3();
    const c = new Vector3();
    const length = (side) => {
        rig[side].thigh.getWorldPosition(a);
        rig[side].shin.getWorldPosition(b);
        rig[side].foot.getWorldPosition(c);
        return a.distanceTo(b) + b.distanceTo(c);
    };
    return (length('left') + length('right')) / 2;
}
//# sourceMappingURL=HumanRig.js.map