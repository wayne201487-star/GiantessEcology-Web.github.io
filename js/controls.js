import * as THREE from 'three';
import {
  DARK_FOREST_CONFIG,
  sampleHairSurface,
  queryHairProximity,
  queryMaxHairRadiusNear,
} from './darkForestWorld.js';

/**
 * Dual-mode First-Person / Free-Fly Drone controller with:
 * - PointerLock mouse look + seamless click-and-drag fallback (works in iframes & desktop browsers)
 * - Terrain-following walk/sprint/jump physics with gentle head-bob
 * - Boundary clamping inside the playable toe-crevice basin
 */
export class FirstPersonExplorer {
  constructor(camera, domElement, sampleHeight) {
    this.camera = camera;
    this.domElement = domElement;
    this.sampleHeight = sampleHeight;

    this.mode = 'ground'; // 'ground' | 'drone'
    this.eyeHeight = 1.9;

    // Initial scenic overlook perched inside the 3x southern canyon corridor gazing up across towering parallel ridges
    this.position = new THREE.Vector3(0, 0, 440);
    this.position.y = this.sampleHeight(this.position.x, this.position.z) + 18.0;

    this.yaw = 0.0;     // dead-center North (000° N) gazing down the canyon between the colossal East & West toes
    this.pitch = 0.14;  // showcases towering parallel dermal canyons, valley height fog, and Northern Giantess

    this.velocityY = 0;
    this.onGround = true;
    this.bobPhase = 0;
    this.sectorId = 'sector_01';
    this.gravityOverload = 0;
    this.boundaryOverload = 0;

    this.keys = new Set();
    this.touchMoveX = 0;
    this.touchMoveY = 0;
    this.isDragging = false;
    this.lastMouseX = 0;
    this.lastMouseY = 0;
    this.isPointerLocked = false;

    this._forward = new THREE.Vector3();
    this._right = new THREE.Vector3();
    this._move = new THREE.Vector3();
    this._euler = new THREE.Euler(0, 0, 0, 'YXZ');

    this._bindEvents();
    this.syncCamera();
  }

  _bindEvents() {
    window.addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      this.keys.add(e.code);
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    document.addEventListener('pointerlockchange', () => {
      this.isPointerLocked = document.pointerLockElement === this.domElement;
    });

    this.domElement.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      this.isDragging = true;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
    });

    this.domElement.addEventListener('dblclick', () => {
      if (this.domElement.requestPointerLock) {
        try {
          this.domElement.requestPointerLock();
        } catch (_) {
          // Graceful fallback to drag-look
        }
      }
    });

    window.addEventListener('mouseup', () => {
      this.isDragging = false;
    });

    window.addEventListener('mousemove', (e) => {
      let dx = 0;
      let dy = 0;
      if (this.isPointerLocked) {
        dx = e.movementX;
        dy = e.movementY;
      } else if (this.isDragging) {
        dx = e.clientX - this.lastMouseX;
        dy = e.clientY - this.lastMouseY;
        this.lastMouseX = e.clientX;
        this.lastMouseY = e.clientY;
      } else {
        return;
      }

      const sensitivity = this.isPointerLocked ? 0.0022 : 0.0034;
      this.yaw -= dx * sensitivity;
      this.pitch -= dy * sensitivity;
      this.pitch = THREE.MathUtils.clamp(this.pitch, -1.32, 1.38);
    });
  }

  setMode(mode) {
    this.mode = mode;
    this.velocityY = 0;
    if (mode === 'ground') {
      const groundY = this.sampleHeight(this.position.x, this.position.z);
      if (this.position.y < groundY + this.eyeHeight) {
        this.position.y = groundY + this.eyeHeight;
      }
    }
  }

  applyPreset(preset) {
    this.sectorId = 'sector_01';
    this.gravityOverload = 0;
    this.boundaryOverload = 0;
    this.mode = preset.mode || 'ground';
    this.position.set(preset.x, preset.y ?? 0, preset.z);
    if (this.mode === 'ground' && this.sectorId !== 'sector_02') {
      this.position.y = this.sampleHeight(preset.x, preset.z) + this.eyeHeight;
    } else if (preset.altitude != null) {
      this.position.y = this.sampleHeight(preset.x, preset.z) + preset.altitude;
    }
    this.yaw = preset.yaw;
    this.pitch = preset.pitch;
    this.velocityY = 0;
    this.syncCamera();
  }

  applyDarkForestOverlook() {
    this.sectorId = 'sector_02';
    this.mode = 'drone';
    this.gravityOverload = 0;
    this.boundaryOverload = 0;
    const surf = sampleHairSurface(DARK_FOREST_CONFIG.spawnTheta, DARK_FOREST_CONFIG.spawnY);
    this.position.copy(surf.pos).addScaledVector(surf.radialOut, DARK_FOREST_CONFIG.spawnDistFromSurface + 6.0);
    this.yaw = DARK_FOREST_CONFIG.spawnYaw;
    this.pitch = 0.08;
    this.velocityY = 0;
    this.syncCamera();
  }

  syncCamera() {
    this._euler.set(this.pitch, this.yaw, 0, 'YXZ');
    this.camera.quaternion.setFromEuler(this._euler);
    this.camera.position.copy(this.position);
  }

  update(dt) {
    const clampedDt = Math.min(dt, 0.05);
    const sprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');

    // Compute horizontal basis from yaw
    this._forward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)).normalize();
    this._right.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw)).normalize();

    this._move.set(0, 0, 0);
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) this._move.add(this._forward);
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) this._move.sub(this._forward);
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) this._move.add(this._right);
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) this._move.sub(this._right);
    if (Math.abs(this.touchMoveY) > 0.05) this._move.addScaledVector(this._forward, this.touchMoveY);
    if (Math.abs(this.touchMoveX) > 0.05) this._move.addScaledVector(this._right, this.touchMoveX);

    const moving = this._move.lengthSq() > 0.001;
    if (moving) this._move.normalize();

    if (this.mode === 'ground' && this.sectorId !== 'sector_02') {
      const speed = sprint ? 22.0 : 11.5;
      this.position.x += this._move.x * speed * clampedDt;
      this.position.z += this._move.z * speed * clampedDt;

      // Clamp strictly inside the high-resolution inner playable crevice sector (horizon stretches 1550m beyond!)
      this.position.x = THREE.MathUtils.clamp(this.position.x, -120, 120);
      this.position.z = THREE.MathUtils.clamp(this.position.z, -120, 120);

      const groundY = this.sampleHeight(this.position.x, this.position.z);
      const targetEyeY = groundY + this.eyeHeight;

      if (this.onGround && this.keys.has('Space')) {
        this.velocityY = 10.5;
        this.onGround = false;
      }

      if (!this.onGround) {
        this.velocityY -= 25.0 * clampedDt;
        this.position.y += this.velocityY * clampedDt;
        if (this.position.y <= targetEyeY) {
          this.position.y = targetEyeY;
          this.velocityY = 0;
          this.onGround = true;
        }
      } else {
        // Smooth slope following over plump skin ridges
        this.position.y = THREE.MathUtils.lerp(this.position.y, targetEyeY, 1.0 - Math.exp(-16.0 * clampedDt));
      }

      // Subtle walking head-bob
      if (moving && this.onGround) {
        this.bobPhase += clampedDt * (sprint ? 11.5 : 7.2);
      }
      const bobY = (moving && this.onGround) ? Math.sin(this.bobPhase) * 0.11 : 0;

      this._euler.set(this.pitch, this.yaw, 0, 'YXZ');
      this.camera.quaternion.setFromEuler(this._euler);
      this.camera.position.set(this.position.x, this.position.y + bobY, this.position.z);
    } else {
      // Free-fly aerial drone mode for inspecting planetary scale & terrain layout
      const speed = sprint ? 85.0 : 38.0;
      const flyDir = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
      const flyRight = new THREE.Vector3(1, 0, 0).applyQuaternion(this.camera.quaternion);

      const vel = new THREE.Vector3();
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) vel.add(flyDir);
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) vel.sub(flyDir);
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) vel.add(flyRight);
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) vel.sub(flyRight);
      if (Math.abs(this.touchMoveY) > 0.05) vel.addScaledVector(flyDir, this.touchMoveY);
      if (Math.abs(this.touchMoveX) > 0.05) vel.addScaledVector(flyRight, this.touchMoveX);
      if (this.keys.has('Space') || this.keys.has('KeyE')) vel.y += 1;
      if (this.keys.has('KeyC') || this.keys.has('KeyQ')) vel.y -= 1;

      if (vel.lengthSq() > 0.001) {
        vel.normalize().multiplyScalar(speed * clampedDt);
        this.position.add(vel);
      }

      if (this.sectorId === 'sector_02') {
        const prox = queryHairProximity(this.position.x, this.position.y, this.position.z);
        const maxR = DARK_FOREST_CONFIG.maxRadialDist;
        const warnR = maxR * DARK_FOREST_CONFIG.warnRadialRatio;
        const gT = THREE.MathUtils.clamp((prox.distFromSurface - warnR) / (maxR - warnR), 0, 1.4);
        this.gravityOverload = THREE.MathUtils.clamp(gT, 0, 1);
        if (gT > 0.001) {
          const pull = (14.0 * gT + 38.0 * gT * gT) * clampedDt;
          this.position.x -= prox.outX * pull;
          this.position.z -= prox.outZ * pull;
        }
        const deadBand = DARK_FOREST_CONFIG.deadZoneBand;
        const ySoftMax = DARK_FOREST_CONFIG.playableYMax - deadBand;
        const ySoftMin = DARK_FOREST_CONFIG.playableYMin + deadBand;
        let eT = 0;
        let pushY = 0;
        if (this.position.y > ySoftMax) { eT = (this.position.y - ySoftMax) / deadBand; pushY = -1; }
        else if (this.position.y < ySoftMin) { eT = (ySoftMin - this.position.y) / deadBand; pushY = 1; }
        this.boundaryOverload = THREE.MathUtils.clamp(eT, 0, 1);
        if (eT > 0.001) {
          this.position.y += pushY * (14.0 * eT + 38.0 * eT * eT) * clampedDt;
        }
        const prox2 = queryMaxHairRadiusNear(this.position.x, this.position.y, this.position.z, 4.5, 3.5);
        if (prox2.rActual < prox2.maxSurfR + 4.2) {
          const r = prox2.maxSurfR + 4.2;
          this.position.x = prox2.outX * r;
          this.position.z = prox2.outZ * r;
        } else if (prox2.distFromSurface > maxR + 24) {
          const r = prox2.surfR + maxR + 24;
          this.position.x = prox2.outX * r;
          this.position.z = prox2.outZ * r;
        }
        this.position.y = THREE.MathUtils.clamp(
          this.position.y,
          DARK_FOREST_CONFIG.playableYMin - 24,
          DARK_FOREST_CONFIG.playableYMax + 24
        );
      } else {
        this.gravityOverload = 0;
        const minGround = this.sampleHeight(this.position.x, this.position.z) + 2.4;
        this.position.y = THREE.MathUtils.clamp(this.position.y, minGround, minGround + 220.0);

        // Progressive soft unstable-zone pushback in Scenic Drone mode (matches Starship soft border!)
        const edgeBand = 85.0;
        let px = 0, pz = 0, eT = 0;
        if (this.position.x > 675) { const t = (this.position.x - 675) / edgeBand; px -= t; eT = Math.max(eT, t); }
        else if (this.position.x < -675) { const t = (-675 - this.position.x) / edgeBand; px += t; eT = Math.max(eT, t); }
        if (this.position.z < -775) { const t = (-775 - this.position.z) / edgeBand; pz += t; eT = Math.max(eT, t); }
        else if (this.position.z > 575) { const t = (this.position.z - 575) / edgeBand; pz -= t; eT = Math.max(eT, t); }
        this.boundaryOverload = THREE.MathUtils.clamp(eT, 0, 1);
        if (eT > 0.001) {
          const len = Math.hypot(px, pz) || 1;
          const push = (14.0 * eT + 38.0 * eT * eT) * clampedDt;
          this.position.x += (px / len) * push;
          this.position.z += (pz / len) * push;
        }
        this.position.x = THREE.MathUtils.clamp(this.position.x, -760, 760);
        this.position.z = THREE.MathUtils.clamp(this.position.z, -860, 660);
      }

      this.syncCamera();
    }
  }
}
