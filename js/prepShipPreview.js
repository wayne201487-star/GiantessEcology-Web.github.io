import * as THREE from 'three';
import { createGothicCruiserShowcase } from './starship.js';

/**
 * Interactive 3D Hangar Ship Preview for the Sortie Loadout (#prep-screen) left column.
 * - Renders the exact Gothic Modular Cruiser from starship.js
 * - Hot-swaps all 6 module visual tiers (0..3) in real time
 * - Supports smooth auto-turntable + pointer/touch drag orbit + wheel zoom
 * - Pauses rendering completely when Prep screen is hidden (0% idle GPU)
 */
export class PrepShipPreviewCanvas {
  constructor(canvas) {
    this.canvas = canvas;
    this.running = false;
    this.rafId = 0;
    this._lastTs = 0;
    this._time = 0;

    // Orbit camera state
    this.yaw = 0.62;
    this.pitch = 0.24;
    this.targetYaw = 0.62;
    this.targetPitch = 0.24;
    this.distance = 13.8;
    this.targetDistance = 13.8;
    this.dragging = false;
    this.autoRotatePause = 0;
    this._lastPtrX = 0;
    this._lastPtrY = 0;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(36, 16 / 10, 0.2, 160);

    // Hangar dry-dock three-point industrial lighting
    const hemi = new THREE.HemisphereLight(0xaad2ec, 0x1b2029, 1.05);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff1dc, 2.35);
    key.position.set(11, 14, 9);
    this.scene.add(key);

    const rim = new THREE.DirectionalLight(0x52c8e8, 1.55);
    rim.position.set(-12, 6, -10);
    this.scene.add(rim);

    const under = new THREE.PointLight(0xff9b42, 1.8, 28, 1.6);
    under.position.set(0, -6.2, 2.5);
    this.scene.add(under);

    // Subtle circular hangar holo-pad ring underneath the ship
    this.padGroup = new THREE.Group();
    this.padGroup.position.y = -3.35;
    const outerRing = new THREE.Mesh(
      new THREE.RingGeometry(5.6, 5.76, 64),
      new THREE.MeshBasicMaterial({ color: 0x3ec8d8, transparent: true, opacity: 0.32, side: THREE.DoubleSide })
    );
    outerRing.rotation.x = -Math.PI / 2;
    this.padGroup.add(outerRing);

    const innerRing = new THREE.Mesh(
      new THREE.RingGeometry(3.4, 3.48, 48),
      new THREE.MeshBasicMaterial({ color: 0xe6ad58, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
    );
    innerRing.rotation.x = -Math.PI / 2;
    this.padGroup.add(innerRing);

    const grid = new THREE.GridHelper(13, 14, 0x2c5668, 0x16242f);
    grid.position.y = -0.02;
    if (Array.isArray(grid.material)) {
      grid.material.forEach((m) => { m.transparent = true; m.opacity = 0.28; });
    } else {
      grid.material.transparent = true;
      grid.material.opacity = 0.28;
    }
    this.padGroup.add(grid);
    this.scene.add(this.padGroup);

    // Cruiser showcase rig
    this.shipPivot = new THREE.Group();
    this.showcase = createGothicCruiserShowcase();
    this.showcase.root.position.set(0, 0.15, 0.3);
    this.shipPivot.add(this.showcase.root);
    this.scene.add(this.shipPivot);

    this._bindInteractions();
    this._onResize = () => this.resize();
    window.addEventListener('resize', this._onResize);
    if (typeof ResizeObserver !== 'undefined' && canvas.parentElement) {
      this._ro = new ResizeObserver(() => this.resize());
      this._ro.observe(canvas.parentElement);
    }
  }

  _bindInteractions() {
    const el = this.canvas;
    el.addEventListener('pointerdown', (e) => {
      this.dragging = true;
      this.autoRotatePause = 4.0;
      this._lastPtrX = e.clientX;
      this._lastPtrY = e.clientY;
      try { el.setPointerCapture(e.pointerId); } catch (_) {}
    });

    el.addEventListener('pointermove', (e) => {
      if (!this.dragging) return;
      const dx = e.clientX - this._lastPtrX;
      const dy = e.clientY - this._lastPtrY;
      this._lastPtrX = e.clientX;
      this._lastPtrY = e.clientY;
      this.targetYaw -= dx * 0.0085;
      this.targetPitch = THREE.MathUtils.clamp(this.targetPitch + dy * 0.0065, -0.35, 0.92);
      this.autoRotatePause = 4.0;
    });

    const endDrag = (e) => {
      if (!this.dragging) return;
      this.dragging = false;
      try { el.releasePointerCapture(e.pointerId); } catch (_) {}
    };
    el.addEventListener('pointerup', endDrag);
    el.addEventListener('pointercancel', endDrag);

    el.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.targetDistance = THREE.MathUtils.clamp(this.targetDistance + e.deltaY * 0.008, 9.2, 20.5);
    }, { passive: false });
  }

  setModuleLevels(levels) {
    this.showcase.setModuleLevels(levels);
    // Subtle pulse feedback on module swap
    this._swapPulse = 1.0;
  }

  resize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const w = Math.max(120, Math.floor(parent.clientWidth));
    const h = Math.max(120, Math.floor(parent.clientHeight));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  start() {
    if (this.running) {
      this.resize();
      return;
    }
    this.running = true;
    this.resize();
    this._lastTs = performance.now();
    const tick = (now) => {
      if (!this.running) return;
      this.rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, Math.max(0.001, (now - this._lastTs) / 1000));
      this._lastTs = now;
      this._time += dt;

      if (this.autoRotatePause > 0) {
        this.autoRotatePause = Math.max(0, this.autoRotatePause - dt);
      } else if (!this.dragging) {
        this.targetYaw += dt * 0.24;
      }

      const damp = 1.0 - Math.exp(-9.0 * dt);
      this.yaw += (this.targetYaw - this.yaw) * damp;
      this.pitch += (this.targetPitch - this.pitch) * damp;
      this.distance += (this.targetDistance - this.distance) * damp;

      // Gentle zero-G hover bobbing
      this.shipPivot.position.y = Math.sin(this._time * 1.45) * 0.14;
      this.shipPivot.rotation.z = Math.sin(this._time * 0.9) * 0.018;
      if (this._swapPulse > 0.001) {
        this._swapPulse = Math.max(0, this._swapPulse - dt * 3.8);
        const s = 1.0 + Math.sin(this._swapPulse * Math.PI) * 0.035;
        this.shipPivot.scale.setScalar(s);
      } else {
        this.shipPivot.scale.setScalar(1.0);
      }

      this.padGroup.rotation.y = this._time * 0.12;
      this.showcase.update(this._time);

      const cosP = Math.cos(this.pitch);
      this.camera.position.set(
        Math.sin(this.yaw) * cosP * this.distance,
        Math.sin(this.pitch) * this.distance + 0.35,
        Math.cos(this.yaw) * cosP * this.distance
      );
      this.camera.lookAt(0, -0.05, 0);

      this.renderer.render(this.scene, this.camera);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stop() {
    this.running = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }
}
