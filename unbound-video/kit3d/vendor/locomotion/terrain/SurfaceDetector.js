import { Matrix3, Raycaster, Vector3 } from 'three';
export function createSurfaceHit() {
    return { point: new Vector3(), normal: new Vector3(0, 0, 1), distance: 0 };
}
/** SurfaceDetector based on THREE.Raycaster against a list of touchable objects. */
export class RaycastSurfaceDetector {
    /** Objects that can be touched (traversed recursively). */
    targets;
    raycaster = new Raycaster();
    normalMatrix = new Matrix3();
    constructor(targets) {
        this.targets = targets;
    }
    cast(origin, direction, maxDistance, out) {
        this.raycaster.set(origin, direction);
        this.raycaster.near = 0;
        this.raycaster.far = maxDistance;
        const hit = this.raycaster.intersectObjects(this.targets, true)[0];
        if (!hit)
            return false;
        out.point.copy(hit.point);
        out.distance = hit.distance;
        out.object = hit.object;
        const localNormal = hit.normal ?? hit.face?.normal;
        if (localNormal) {
            this.normalMatrix.getNormalMatrix(hit.object.matrixWorld);
            out.normal.copy(localNormal).applyMatrix3(this.normalMatrix).normalize();
            if (out.normal.dot(direction) > 0)
                out.normal.negate();
        }
        else {
            out.normal.copy(direction).negate();
        }
        return true;
    }
}
//# sourceMappingURL=SurfaceDetector.js.map