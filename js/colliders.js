import * as THREE from 'three';

/**
 * High-Precision Lightweight 3D Solid Collider System:
 * Supports Sphere, Capsule, Oriented Bounding Box (OBB), and Curved Torus-Arc primitives so
 * monumental landmarks (Ancient Ring Arch, Leviathan Ribcage, Shattered Moonlet Rift, Derelict
 * Ark Cargo Vault, Titan Carapace Cavern) preserve hollow fly-through tunnels while remaining
 * 100% solid along their actual steel arches, bone ribs, basalt cliffs, rock veins & hulls!
 */

const _tmpLocal = new THREE.Vector3();
const _tmpClosest = new THREE.Vector3();
const _tmpDiff = new THREE.Vector3();
const _tmpWorldClosest = new THREE.Vector3();
const _tmpNormal = new THREE.Vector3();
const _tmpAB = new THREE.Vector3();
const _tmpAP = new THREE.Vector3();

export function makeSphereCollider(center, radius, label = 'object') {
  return {
    type: 'sphere',
    center: center.clone(),
    radius,
    label,
  };
}

export function makeCapsuleCollider(a, b, radius, label = 'object') {
  return {
    type: 'capsule',
    a: a.clone(),
    b: b.clone(),
    radius,
    label,
  };
}

export function makeObbColliderFromMesh(mesh, halfX, halfY, halfZ, label = 'structure', localOffset = null) {
  mesh.updateMatrixWorld(true);
  const matrix = mesh.matrixWorld.clone();
  if (localOffset && (localOffset.x !== 0 || localOffset.y !== 0 || localOffset.z !== 0)) {
    const offMat = new THREE.Matrix4().makeTranslation(localOffset.x, localOffset.y, localOffset.z);
    matrix.multiply(offMat);
  }
  const invMatrix = matrix.clone().invert();
  const center = new THREE.Vector3().setFromMatrixPosition(matrix);
  const scale = new THREE.Vector3();
  matrix.decompose(new THREE.Vector3(), new THREE.Quaternion(), scale);
  scale.set(
    Math.max(Math.abs(scale.x), 0.001),
    Math.max(Math.abs(scale.y), 0.001),
    Math.max(Math.abs(scale.z), 0.001)
  );
  const broadRadius = Math.hypot(halfX * scale.x, halfY * scale.y, halfZ * scale.z);
  return {
    type: 'obb',
    center,
    scale,
    broadRadius,
    halfX,
    halfY,
    halfZ,
    matrix,
    invMatrix,
    label,
  };
}

/**
 * Automatically derives a snug Oriented Bounding Box (OBB) directly from a Mesh's
 * geometry boundingBox and full world transform (handling non-uniform scales & parent LODs).
 */
export function makeAutoObbColliderFromMesh(mesh, label = 'structure', shrink = 0.96) {
  const geo = mesh.geometry;
  if (!geo.boundingBox) geo.computeBoundingBox();
  const bb = geo.boundingBox;
  const size = new THREE.Vector3();
  const mid = new THREE.Vector3();
  bb.getSize(size);
  bb.getCenter(mid);
  return makeObbColliderFromMesh(
    mesh,
    Math.max(0.15, size.x * 0.5 * shrink),
    Math.max(0.15, size.y * 0.5 * shrink),
    Math.max(0.15, size.z * 0.5 * shrink),
    label,
    mid
  );
}

export function makeTorusArcColliderFromMesh(mesh, majorR, tubeR, arcLen, label = 'arch') {
  mesh.updateMatrixWorld(true);
  const matrix = mesh.matrixWorld.clone();
  const invMatrix = matrix.clone().invert();
  const center = new THREE.Vector3().setFromMatrixPosition(matrix);
  const scale = new THREE.Vector3();
  matrix.decompose(new THREE.Vector3(), new THREE.Quaternion(), scale);
  const maxScale = Math.max(Math.abs(scale.x), Math.abs(scale.y), Math.abs(scale.z));
  return {
    type: 'torusArc',
    center,
    // tubeR is passed in world units; majorR is in mesh-local units -> never underestimate when maxScale < 1!
    broadRadius: majorR * maxScale + tubeR * Math.max(1.0, maxScale),
    majorR,
    tubeR,
    arcLen,
    matrix,
    invMatrix,
    label,
  };
}

/**
 * Resolves a moving sphere (shipPos, shipRadius) against a list of solid colliders.
 * Mutates `shipPos` and `shipVel` cleanly for smooth sliding along surfaces.
 * Returns { hit: boolean, impactSpeed: number, label: string }.
 */
export function resolveSphereVsColliders(shipPos, shipVel, shipRadius, colliders) {
  let anyHit = false;
  let maxImpact = 0;
  let hitLabel = '';

  const iterations = 3;
  for (let iter = 0; iter < iterations; iter++) {
    let iterHit = false;

    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];

      if (c.type === 'sphere') {
        _tmpDiff.subVectors(shipPos, c.center);
        const minDist = c.radius + shipRadius;
        const distSq = _tmpDiff.lengthSq();
        if (distSq < minDist * minDist) {
          const dist = Math.sqrt(distSq);
          if (dist > 0.0001) {
            _tmpNormal.copy(_tmpDiff).divideScalar(dist);
          } else {
            _tmpNormal.set(0, 1, 0);
          }
          const pen = minDist - dist;
          shipPos.addScaledVector(_tmpNormal, pen);
          const vn = shipVel.dot(_tmpNormal);
          if (vn < 0) {
            maxImpact = Math.max(maxImpact, -vn);
            shipVel.addScaledVector(_tmpNormal, -vn * 1.28);
          }
          anyHit = true;
          iterHit = true;
          hitLabel = c.label;
        }
      } else if (c.type === 'capsule') {
        _tmpAB.subVectors(c.b, c.a);
        const abLenSq = _tmpAB.lengthSq();
        let t = 0;
        if (abLenSq > 0.00001) {
          _tmpAP.subVectors(shipPos, c.a);
          t = THREE.MathUtils.clamp(_tmpAP.dot(_tmpAB) / abLenSq, 0, 1);
        }
        _tmpClosest.copy(c.a).addScaledVector(_tmpAB, t);
        _tmpDiff.subVectors(shipPos, _tmpClosest);
        const minDist = c.radius + shipRadius;
        const distSq = _tmpDiff.lengthSq();
        if (distSq < minDist * minDist) {
          const dist = Math.sqrt(distSq);
          if (dist > 0.0001) {
            _tmpNormal.copy(_tmpDiff).divideScalar(dist);
          } else {
            _tmpNormal.set(0, 1, 0);
          }
          const pen = minDist - dist;
          shipPos.addScaledVector(_tmpNormal, pen);
          const vn = shipVel.dot(_tmpNormal);
          if (vn < 0) {
            maxImpact = Math.max(maxImpact, -vn);
            shipVel.addScaledVector(_tmpNormal, -vn * 1.28);
          }
          anyHit = true;
          iterHit = true;
          hitLabel = c.label;
        }
      } else if (c.type === 'obb') {
        // Fast broad-phase sphere reject
        const bDist = c.broadRadius + shipRadius;
        if (shipPos.distanceToSquared(c.center) > bDist * bDist) continue;

        _tmpLocal.copy(shipPos).applyMatrix4(c.invMatrix);
        _tmpClosest.set(
          THREE.MathUtils.clamp(_tmpLocal.x, -c.halfX, c.halfX),
          THREE.MathUtils.clamp(_tmpLocal.y, -c.halfY, c.halfY),
          THREE.MathUtils.clamp(_tmpLocal.z, -c.halfZ, c.halfZ)
        );
        _tmpWorldClosest.copy(_tmpClosest).applyMatrix4(c.matrix);
        _tmpDiff.subVectors(shipPos, _tmpWorldClosest);
        const distSq = _tmpDiff.lengthSq();

        if (distSq < shipRadius * shipRadius) {
          const dist = Math.sqrt(distSq);
          if (dist > 0.0001) {
            _tmpNormal.copy(_tmpDiff).divideScalar(dist);
            shipPos.addScaledVector(_tmpNormal, shipRadius - dist);
          } else {
            // Inside the box: push out along nearest world-distance face properly accounting for OBB scale!
            const sx = c.scale ? c.scale.x : 1.0;
            const sy = c.scale ? c.scale.y : 1.0;
            const sz = c.scale ? c.scale.z : 1.0;
            const dxW = (c.halfX - Math.abs(_tmpLocal.x)) * sx;
            const dyW = (c.halfY - Math.abs(_tmpLocal.y)) * sy;
            const dzW = (c.halfZ - Math.abs(_tmpLocal.z)) * sz;
            if (dxW <= dyW && dxW <= dzW) {
              _tmpLocal.x = _tmpLocal.x >= 0 ? c.halfX + shipRadius / sx : -c.halfX - shipRadius / sx;
            } else if (dyW <= dxW && dyW <= dzW) {
              _tmpLocal.y = _tmpLocal.y >= 0 ? c.halfY + shipRadius / sy : -c.halfY - shipRadius / sy;
            } else {
              _tmpLocal.z = _tmpLocal.z >= 0 ? c.halfZ + shipRadius / sz : -c.halfZ - shipRadius / sz;
            }
            const pushed = _tmpLocal.clone().applyMatrix4(c.matrix);
            _tmpNormal.subVectors(pushed, shipPos);
            if (_tmpNormal.lengthSq() > 0.000001) _tmpNormal.normalize();
            else _tmpNormal.set(0, 1, 0);
            shipPos.copy(pushed);
          }
          const vn = shipVel.dot(_tmpNormal);
          if (vn < 0) {
            maxImpact = Math.max(maxImpact, -vn);
            shipVel.addScaledVector(_tmpNormal, -vn * 1.28);
          }
          anyHit = true;
          iterHit = true;
          hitLabel = c.label;
        }
      } else if (c.type === 'torusArc') {
        const bDist = c.broadRadius + shipRadius;
        if (shipPos.distanceToSquared(c.center) > bDist * bDist) continue;

        _tmpLocal.copy(shipPos).applyMatrix4(c.invMatrix);
        let ang = Math.atan2(_tmpLocal.y, _tmpLocal.x);
        if (ang < 0) ang += Math.PI * 2;
        if (ang > c.arcLen) {
          // Snap to nearer endpoint of the partial torus arc (0 or arcLen)
          const d0 = Math.min(ang, Math.PI * 2 - ang);
          const d1 = Math.abs(ang - c.arcLen);
          ang = d0 < d1 ? 0 : c.arcLen;
        }

        _tmpClosest.set(Math.cos(ang) * c.majorR, Math.sin(ang) * c.majorR, 0);
        _tmpWorldClosest.copy(_tmpClosest).applyMatrix4(c.matrix);
        _tmpDiff.subVectors(shipPos, _tmpWorldClosest);
        const minDist = c.tubeR + shipRadius;
        const distSq = _tmpDiff.lengthSq();

        if (distSq < minDist * minDist) {
          const dist = Math.sqrt(distSq);
          if (dist > 0.0001) {
            _tmpNormal.copy(_tmpDiff).divideScalar(dist);
          } else {
            _tmpNormal.set(0, 1, 0);
          }
          shipPos.addScaledVector(_tmpNormal, minDist - dist);
          const vn = shipVel.dot(_tmpNormal);
          if (vn < 0) {
            maxImpact = Math.max(maxImpact, -vn);
            shipVel.addScaledVector(_tmpNormal, -vn * 1.28);
          }
          anyHit = true;
          iterHit = true;
          hitLabel = c.label;
        }
      }
    }

    if (!iterHit) break;
  }

  return { hit: anyHit, impactSpeed: maxImpact, label: hitLabel };
}
