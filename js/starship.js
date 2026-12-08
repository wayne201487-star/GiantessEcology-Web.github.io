import * as THREE from 'three';
import { getIndustrialMaterials } from './industrialMaterials.js';
import { resolveSphereVsColliders } from './colliders.js';
import {
  DARK_FOREST_CONFIG,
  sampleHairSurface,
  queryHairProximity,
  queryMaxHairRadiusNear,
} from './darkForestWorld.js';

/**
 * Kilometer-Class Heavy Industrial Mining & Ore-Transport Cruiser ("公里級重工業星際採礦運輸艦"):
 * - Hybrid Modeling + 1024x1024 PBR Greeble Maps (weathered riveted steel, rust streaks, hazard stripes,
 *   and hundreds of tiny illuminated multi-deck porthole windows for instant kilometer-scale contrast
 *   against Giantess Alicia's planet-sized toe crevice!).
 * - Complex brutalist silhouette: armored ore-crusher prow, exposed steel truss ribs & fuel pipelines,
 *   6 side-mounted industrial cargo hoppers, asymmetric bridge superstructure with rotating radar &
 *   blinking aviation obstruction strobes, and a 6-nozzle heavy molten-ion furnace engine bank.
 */
export class PlayerStarship {
  constructor(worldScene, camera, domElement, sampleHeight) {
    this.worldScene = worldScene;
    this.camera = camera;
    this.domElement = domElement;
    this.sampleHeight = sampleHeight;

    this.active = false;
    this.paused = false;
    this.camMode = 'chase'; // 'chase' | 'cockpit'
    this.flightDomain = 'terrain'; // 'terrain' (Sector 01) | 'hair_cylinder' (Sector 02)

    // Heavy cruiser flight state
    this.position = new THREE.Vector3(0, 18, 76);
    this.velocity = new THREE.Vector3();
    this.yaw = 0.0;
    this.pitch = 0.04;
    this.bankRoll = 0.0;
    this.boostEnergy = 100;
    this.isBoosting = false;

    // Combat & vitals
    this.maxHull = 100;
    this.hull = 100;
    this.maxShield = 45;
    this.shield = 45;
    this.timeSinceDamage = 99;
    this.weaponDps = 18;
    this.fireCooldown = 0;
    this.salvoCooldown = 0;
    this.salvoMaxCooldown = 7.5;
    this.salvoRequested = false;
    this.dashCooldown = 0;
    this.dashInvuln = 0;
    this.scanCooldown = 0;
    this.scanMaxCooldown = 12.0;
    this.scanActiveTimer = 0;
    this.scanRequested = false;
    this.scanWaveAge = 99;
    this.scanWaveDur = 1.65;
    this.shieldFlash = 0;
    this.acidFlash = 0;
    this.camShake = 0;
    this.collisionCooldown = 0;

    // Relative-to-Terrain Gravity Well & Progressive Soft Edge Boundary Telemetry
    this.maxAgl = 88.0;          // Max relative altitude above local dermal surface (preserves megalophobia!)
    this.warnAglRatio = 0.80;    // Progressive gravity pull & HUD overload alert starts at 80% max AGL (~70.4 km)
    this.currentAgl = 11.5;
    this.aglRatio = 0.0;
    this.gravityOverload = 0.0;  // 0..1 intensity when pushing into Alicia's surface gravity well
    this.boundaryOverload = 0.0; // 0..1 intensity when entering unstable map-edge turbulence band
    this._aglRefGroundY = 0.0;

    // Input state
    this.keys = new Set();
    this.isDragging = false;
    this.isPointerLocked = false;
    this.boostHeld = false;      // Right Mouse Button -> Boost / Accelerate!
    this.firingPrimary = false;  // Shift (or J) -> Primary Autocannons!
    this.miningHeld = false;     // E -> Tethered Mining Beam!
    this.lastMouseX = 0;
    this.lastMouseY = 0;

    this._euler = new THREE.Euler(0, 0, 0, 'YXZ');
    this._forward = new THREE.Vector3();
    this._right = new THREE.Vector3();
    this._up = new THREE.Vector3();
    this._camTargetPos = new THREE.Vector3();
    this._camCurrentPos = new THREE.Vector3(0, 22, 92);
    this._camLookAt = new THREE.Vector3();

    this.radarDish = null;
    this.strobeLights = [];
    this.thrusters = [];
    this.muzzlePoints = [];
    this.trailAnchors = [];

    this.mesh = this._buildHeavyIndustrialCruiser();
    // Visually ~40% smaller starship scale (0.145x vs 0.24x) so 100m parallel dermal ridges tower 15~25x overhead!
    this.mesh.scale.setScalar(0.145);
    this.worldScene.add(this.mesh);

    this.trailRibbons = this._buildEngineTrailRibbons();
    this.worldScene.add(this.trailRibbons.group);

    this.miningBeam = this._buildMiningBeam();
    this.worldScene.add(this.miningBeam.group);

    this.scanPulse = this._buildScanPulseDome();
    this.worldScene.add(this.scanPulse.mesh);

    this._bindEvents();
  }

  _buildHeavyIndustrialCruiser() {
    const mats = getIndustrialMaterials();
    const ship = new THREE.Group();
    ship.name = 'Player_Heavy_Industrial_Cruiser';

    const bridgeWindowMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(1.55, 1.18, 0.55), // Warm amber lit command bridge decks
    });
    const furnaceCoreMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(1.95, 0.92, 0.34), // Molten industrial ion-furnace glow
    });
    const strobeRedMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(2.2, 0.25, 0.20),
    });
    const navAmberMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(1.8, 1.15, 0.35),
    });

    // 1. CENTRAL ARMORED KEEL & MULTI-DECK FREIGHTER CORE (Long brutalist spine pointing along -Z)
    const mainCore = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.48, 8.8), mats.colonyHull);
    mainCore.position.set(0, 0, 0.2);
    ship.add(mainCore);

    const upperDeck = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.62, 7.2), mats.colonyHull);
    upperDeck.position.set(0, 0.96, 0.55);
    ship.add(upperDeck);

    const lowerKeel = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.52, 7.8), mats.darkIron);
    lowerKeel.position.set(0, -0.92, 0.35);
    ship.add(lowerKeel);

    // 2. HEAVY ARMORED ORE-CRUSHER BOW PROW & TWIN HYDRAULIC MINING MANDIBLES
    const bowBlock = new THREE.Mesh(new THREE.BoxGeometry(2.65, 1.32, 2.2), mats.colonyHull);
    bowBlock.position.set(0, -0.05, -4.65);
    ship.add(bowBlock);

    for (const sign of [-1, 1]) {
      // Heavy blunt steel crusher mandibles jutting forward
      const prong = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.78, 2.45), mats.colonyHull);
      prong.position.set(sign * 1.18, -0.14, -6.1);
      ship.add(prong);

      const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.92, 0.38), mats.cargoHull);
      bumper.position.set(sign * 1.18, -0.14, -7.35);
      ship.add(bumper);

      // Forward heavy dual-barrel industrial autocannon turrets
      const turretBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.35, 8), mats.darkIron);
      turretBase.position.set(sign * 1.12, 0.68, -4.55);
      ship.add(turretBase);

      for (const bOff of [-0.10, 0.10]) {
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.55, 6), mats.darkIron);
        barrel.rotation.x = Math.PI / 2;
        barrel.position.set(sign * 1.12 + bOff, 0.72, -5.35);
        ship.add(barrel);
      }

      const muzzle = new THREE.Object3D();
      muzzle.position.set(sign * 1.12, 0.72, -6.2);
      ship.add(muzzle);
      this.muzzlePoints.push(muzzle);

      // Forward bow floodlight lenses
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.12), navAmberMat);
      lamp.position.set(sign * 1.18, 0.25, -7.42);
      ship.add(lamp);
    }

    // Ventral/Bow Thermal Cutter Emitter Bay (between the crusher mandibles)
    const cutterHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.56, 0.9, 10), mats.darkIron);
    cutterHousing.rotation.x = Math.PI / 2;
    cutterHousing.position.set(0, -0.25, -5.85);
    ship.add(cutterHousing);
    this.miningOrigin = new THREE.Object3D();
    this.miningOrigin.position.set(0, -0.25, -6.35);
    ship.add(this.miningOrigin);

    // 3. HEAVY TRANSVERSE STEEL BULKHEAD RIBS & EXPOSED INDUSTRIAL FUEL/COOLANT PIPELINES!
    const ribZs = [-3.1, -1.3, 0.5, 2.3, 4.1];
    for (const rz of ribZs) {
      const ribTop = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.24, 0.28), mats.darkIron);
      ribTop.position.set(0, 1.12, rz);
      ship.add(ribTop);

      const ribBot = new THREE.Mesh(new THREE.BoxGeometry(3.35, 0.22, 0.28), mats.darkIron);
      ribBot.position.set(0, -0.96, rz);
      ship.add(ribBot);

      for (const sign of [-1, 1]) {
        const ribSide = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.25, 0.30), mats.darkIron);
        ribSide.position.set(sign * 1.56, 0.08, rz);
        ship.add(ribSide);
      }
    }

    // 4 Thick Exposed Longitudinal Industrial Coolant & Propellant Pipelines along Port & Starboard
    for (const sign of [-1, 1]) {
      const mainPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 8.6, 8), mats.copperPipe);
      mainPipe.rotation.x = Math.PI / 2;
      mainPipe.position.set(sign * 1.32, 0.88, 0.15);
      ship.add(mainPipe);

      const secPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 7.6, 8), mats.darkIron);
      secPipe.rotation.x = Math.PI / 2;
      secPipe.position.set(sign * 1.48, 0.56, 0.45);
      ship.add(secPipe);

      // Pressurized cylindrical fuel/coolant tanks slung on upper flanks
      for (const tz of [-2.2, 1.4]) {
        const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.45, 10), mats.cargoHull);
        tank.rotation.x = Math.PI / 2;
        tank.position.set(sign * 1.12, 1.18, tz);
        ship.add(tank);
      }
    }

    // 4. SIX MODULAR SIDE-HUNG ORE CARGO HOPPERS (Wide industrial outriggers clearly visible from astern!)
    const podZs = [-2.5, -0.35, 1.8];
    for (const sign of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.28, 6.8), mats.darkIron);
      rail.position.set(sign * 2.65, 0.32, -0.35);
      ship.add(rail);

      for (const pz of podZs) {
        const pod = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.38, 1.72), mats.cargoHull);
        pod.position.set(sign * 2.68, -0.28, pz);
        ship.add(pod);

        const strap = new THREE.Mesh(new THREE.BoxGeometry(1.50, 1.46, 0.24), mats.darkIron);
        strap.position.set(sign * 2.68, -0.28, pz);
        ship.add(strap);
      }
    }

    // 5. ASYMMETRIC DORSAL COMMAND BRIDGE SUPERSTRUCTURE, ROTATING RADAR & BLINKING STROBES
    const bridgeBase = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.22, 2.35), mats.colonyHull);
    bridgeBase.position.set(0.32, 1.72, 2.55);
    ship.add(bridgeBase);

    const bridgeHead = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.58, 1.18), mats.colonyHull);
    bridgeHead.position.set(0.32, 2.48, 2.38);
    ship.add(bridgeHead);

    // Warm glowing narrow bridge viewport slit + rear observation deck windows
    const frontSlit = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.14, 0.08), bridgeWindowMat);
    frontSlit.position.set(0.32, 2.52, 1.78);
    ship.add(frontSlit);

    const rearSlit = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.12, 0.08), bridgeWindowMat);
    rearSlit.position.set(0.32, 2.52, 2.98);
    ship.add(rearSlit);

    // Comms antenna mast & rotating industrial dish radar
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.10, 2.15, 6), mats.darkIron);
    mast.position.set(0.68, 3.65, 2.52);
    ship.add(mast);

    const crossBar = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.06, 0.06), mats.darkIron);
    crossBar.position.set(0.68, 4.15, 2.52);
    ship.add(crossBar);

    const radarGroup = new THREE.Group();
    radarGroup.position.set(-0.35, 3.05, 2.45);
    const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.14, 0.24, 10), mats.darkIron);
    dish.rotation.x = Math.PI * 0.35;
    radarGroup.add(dish);
    ship.add(radarGroup);
    this.radarDish = radarGroup;

    // Blinking Red Aviation Obstruction Strobes (instant kilometer-scale cue!)
    const strobeCoords = [
      [0.68, 4.75, 2.52],
      [-2.82, 0.42, 1.7],
      [2.82, 0.42, 1.7],
      [-1.18, 0.40, -7.2],
      [1.18, 0.40, -7.2],
    ];
    for (const [sx, sy, sz] of strobeCoords) {
      const sMesh = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), strobeRedMat.clone());
      sMesh.position.set(sx, sy, sz);
      ship.add(sMesh);
      this.strobeLights.push(sMesh);
    }

    // 6. MASSIVE REAR ENGINE BLOCK: 6 HEAVY ION-FURNACE NOZZLES + HEAT RADIATOR FINS
    const engineBlock = new THREE.Mesh(new THREE.BoxGeometry(3.45, 2.15, 1.95), mats.colonyHull);
    engineBlock.position.set(0, 0.05, 4.75);
    ship.add(engineBlock);

    // Heavy heat-dissipation radiator fins flanking the engine block
    for (const sign of [-1, 1]) {
      const radWing = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.16, 2.65), mats.darkIron);
      radWing.position.set(sign * 2.42, 0.48, 4.55);
      radWing.rotation.z = sign * 0.22;
      ship.add(radWing);

      const ventFin = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.14, 2.25), mats.darkIron);
      ventFin.position.set(sign * 2.22, -0.62, 4.65);
      ventFin.rotation.z = -sign * 0.28;
      ship.add(ventFin);
    }

    // 6 Industrial Molten Ion-Furnace Exhaust Bells (2 rows × 3 columns)
    const nozzleXs = [-1.08, 0.0, 1.08];
    const nozzleYs = [-0.46, 0.52];
    for (const nx of nozzleXs) {
      for (const ny of nozzleYs) {
        const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.46, 0.92, 10), mats.darkIron);
        bell.rotation.x = Math.PI / 2;
        bell.position.set(nx, ny, 5.95);
        ship.add(bell);

        const core = new THREE.Mesh(new THREE.CircleGeometry(0.35, 10), furnaceCoreMat);
        core.position.set(nx, ny, 6.42);
        ship.add(core);

        const plumeGeo = new THREE.ConeGeometry(0.34, 2.45, 10);
        plumeGeo.rotateX(Math.PI / 2);
        plumeGeo.translate(0, 0, 1.22);
        const plumeMat = new THREE.MeshBasicMaterial({
          color: new THREE.Color(1.95, 0.88, 0.32),
          transparent: true,
          opacity: 0.72,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const plume = new THREE.Mesh(plumeGeo, plumeMat);
        plume.position.set(nx, ny, 6.40);
        ship.add(plume);
        this.thrusters.push(plume);
      }
    }

    // Two sleek outer-wingtip / engine-bank anchor emitters for glowing 3D Trail Ribbons!
    for (const sign of [-1, 1]) {
      const anchor = new THREE.Object3D();
      anchor.position.set(sign * 1.38, 0.06, 6.55);
      ship.add(anchor);
      this.trailAnchors.push(anchor);
    }

    // Gritty Industrial Electro-Static Energy Shield Envelope
    const shieldGeo = new THREE.SphereGeometry(5.6, 24, 16);
    this.shieldMat = new THREE.MeshBasicMaterial({
      color: '#5ec8d4',
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      wireframe: true,
    });
    this.shieldMesh = new THREE.Mesh(shieldGeo, this.shieldMat);
    this.shieldMesh.scale.set(0.68, 0.48, 1.48);
    ship.add(this.shieldMesh);

    return ship;
  }

  _buildEngineTrailRibbons() {
    // Dual sleek glowing camera-billboarded molten-ion trail ribbons for crisp 3D speed & spatial curvature!
    const group = new THREE.Group();
    group.name = 'Starship_Engine_Trail_Ribbons';
    const segs = 28;
    const ribbons = [];

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uBoost: { value: 0.0 },
        uSpeedAlpha: { value: 0.0 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uBoost;
        uniform float uSpeedAlpha;
        varying vec2 vUv;
        void main() {
          // vUv.x = 0 at engine nozzle -> 1 at tail tip; vUv.y = 0..1 across thin ribbon width
          float along = pow(max(1.0 - vUv.x, 0.0001), 1.75);
          float core = 1.0 - abs(vUv.y * 2.0 - 1.0);
          core = pow(max(core, 0.0001), 1.35);
          vec3 cruiseCol = mix(vec3(1.15, 0.62, 0.24), vec3(1.55, 1.10, 0.56), pow(max(1.0 - vUv.x, 0.0001), 3.0));
          vec3 boostCol  = mix(vec3(0.95, 0.68, 1.25), vec3(1.85, 1.48, 0.92), pow(max(1.0 - vUv.x, 0.0001), 2.2));
          vec3 col = mix(cruiseCol, boostCol, uBoost);
          float alpha = clamp(along * core * (0.46 + uBoost * 0.34) * uSpeedAlpha, 0.0, 0.88);
          if (alpha < 0.004) discard;
          gl_FragColor = vec4(clamp(col * alpha, vec3(0.0), vec3(2.4)), alpha);
        }
      `,
    });

    for (let r = 0; r < 2; r++) {
      const positions = new Float32Array(segs * 2 * 3);
      const uvs = new Float32Array(segs * 2 * 2);
      const indices = [];
      for (let i = 0; i < segs; i++) {
        const u = i / (segs - 1);
        uvs[i * 4 + 0] = u;
        uvs[i * 4 + 1] = 0;
        uvs[i * 4 + 2] = u;
        uvs[i * 4 + 3] = 1;
        if (i < segs - 1) {
          const a = i * 2;
          const b = a + 1;
          const c = a + 2;
          const d = a + 3;
          indices.push(a, b, c, b, d, c);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geo.setIndex(indices);

      const mesh = new THREE.Mesh(geo, mat);
      mesh.frustumCulled = false;
      group.add(mesh);

      const points = [];
      for (let i = 0; i < segs; i++) points.push(new THREE.Vector3());
      ribbons.push({ mesh, geo, positions, points });
    }

    return {
      group,
      mat,
      ribbons,
      segs,
      sampleAccum: 0,
      tmpPos: new THREE.Vector3(),
      tmpTan: new THREE.Vector3(),
      tmpView: new THREE.Vector3(),
      tmpSide: new THREE.Vector3(),
    };
  }

  _resetTrailRibbons() {
    if (!this.trailRibbons) return;
    this.mesh.updateMatrixWorld(true);
    for (let r = 0; r < this.trailRibbons.ribbons.length; r++) {
      const rb = this.trailRibbons.ribbons[r];
      const anchor = this.trailAnchors[r];
      if (!anchor) continue;
      anchor.getWorldPosition(this.trailRibbons.tmpPos);
      for (let i = 0; i < rb.points.length; i++) {
        rb.points[i].copy(this.trailRibbons.tmpPos);
      }
    }
    this.trailRibbons.sampleAccum = 0;
  }

  _updateTrailRibbons(cdt) {
    const tr = this.trailRibbons;
    if (!tr) return;
    const show = this.active && this.camMode === 'chase';
    tr.group.visible = show;
    if (!show) return;

    this.mesh.updateMatrixWorld(true);
    const speed = this.velocity.length();
    const speedAlpha = THREE.MathUtils.clamp((speed - 4.0) / 26.0, 0.08, 1.0);
    tr.mat.uniforms.uBoost.value = THREE.MathUtils.lerp(
      tr.mat.uniforms.uBoost.value,
      this.isBoosting ? 1.0 : 0.0,
      1.0 - Math.exp(-8.0 * cdt)
    );
    tr.mat.uniforms.uSpeedAlpha.value = speedAlpha;

    tr.sampleAccum += cdt;
    const stepInterval = this.isBoosting ? 0.014 : 0.020;
    const shouldShift = tr.sampleAccum >= stepInterval;
    if (shouldShift) tr.sampleAccum = 0;

    const baseHalfW = this.isBoosting ? 0.13 : 0.085;
    for (let r = 0; r < tr.ribbons.length; r++) {
      const rb = tr.ribbons[r];
      const anchor = this.trailAnchors[r];
      if (!anchor) continue;
      anchor.getWorldPosition(tr.tmpPos);

      // Guard against teleports (> 45m single-frame jump resets ribbon cleanly!)
      if (rb.points[0].distanceToSquared(tr.tmpPos) > 2025) {
        for (let i = 0; i < rb.points.length; i++) rb.points[i].copy(tr.tmpPos);
      } else if (shouldShift) {
        for (let i = rb.points.length - 1; i > 0; i--) {
          rb.points[i].copy(rb.points[i - 1]);
        }
      }
      rb.points[0].copy(tr.tmpPos);

      const posArr = rb.positions;
      for (let i = 0; i < rb.points.length; i++) {
        const p = rb.points[i];
        if (i === 0) {
          tr.tmpTan.subVectors(p, rb.points[1]);
        } else if (i === rb.points.length - 1) {
          tr.tmpTan.subVectors(rb.points[i - 1], p);
        } else {
          tr.tmpTan.subVectors(rb.points[i - 1], rb.points[i + 1]);
        }
        if (tr.tmpTan.lengthSq() < 0.00001) tr.tmpTan.copy(this._forward);
        else tr.tmpTan.normalize();

        tr.tmpView.subVectors(this.camera.position, p).normalize();
        tr.tmpSide.crossVectors(tr.tmpTan, tr.tmpView);
        if (tr.tmpSide.lengthSq() < 0.00001) tr.tmpSide.copy(this._right);
        else tr.tmpSide.normalize();

        const taper = 1.0 - i / (rb.points.length - 1);
        const hw = baseHalfW * (0.25 + 0.75 * taper);
        const vi = i * 6;
        posArr[vi + 0] = p.x - tr.tmpSide.x * hw;
        posArr[vi + 1] = p.y - tr.tmpSide.y * hw;
        posArr[vi + 2] = p.z - tr.tmpSide.z * hw;
        posArr[vi + 3] = p.x + tr.tmpSide.x * hw;
        posArr[vi + 4] = p.y + tr.tmpSide.y * hw;
        posArr[vi + 5] = p.z + tr.tmpSide.z * hw;
      }
      rb.geo.attributes.position.needsUpdate = true;
    }
  }

  _buildMiningBeam() {
    const group = new THREE.Group();
    group.visible = false;

    const beamGeo = new THREE.CylinderGeometry(0.08, 0.16, 1.0, 10, 1, true);
    beamGeo.rotateX(Math.PI / 2);
    beamGeo.translate(0, 0, 0.5);
    const beamMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(1.55, 1.05, 0.35),
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const beam = new THREE.Mesh(beamGeo, beamMat);
    group.add(beam);

    const impactGeo = new THREE.SphereGeometry(0.65, 14, 10);
    const impactMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(1.85, 1.25, 0.55),
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const impact = new THREE.Mesh(impactGeo, impactMat);
    group.add(impact);

    return { group, beam, beamMat, impact, impactMat };
  }

  _buildScanPulseDome() {
    // Expanding translucent warm-parchment / amber tactical sonar pulse sphere (NaN-safe for HalfFloat bloom!)
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uOpacity: { value: 0.0 },
      },
      vertexShader: /* glsl */ `
        varying vec3 vNormal;
        varying vec3 vViewDir;
        varying vec3 vLocal;
        void main() {
          vLocal = position;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uOpacity;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        varying vec3 vLocal;
        void main() {
          float ndv = clamp(abs(dot(normalize(vNormal), normalize(vViewDir))), 0.0, 1.0);
          float rim = pow(max(1.0 - ndv, 0.0001), 2.4);
          float lat = smoothstep(0.92, 0.99, abs(sin(vLocal.y * 18.0)));
          vec3 col = vec3(0.92, 0.78, 0.52) * (rim * 0.85 + lat * 0.45);
          float alpha = clamp((rim * 0.48 + lat * 0.22) * uOpacity, 0.0, 0.72);
          gl_FragColor = vec4(clamp(col, vec3(0.0), vec3(1.5)), alpha);
        }
      `,
    });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1.0, 32, 20), mat);
    mesh.visible = false;
    mesh.frustumCulled = false;
    return { mesh, mat };
  }

  triggerSonarWave(originPos, revealSec = 7.5, cdSec = 12.0) {
    this.scanActiveTimer = revealSec;
    this.scanCooldown = cdSec;
    this.scanWaveAge = 0;
    this.scanPulse.mesh.position.copy(originPos);
    this.scanPulse.mesh.scale.setScalar(4.0);
    this.scanPulse.mesh.visible = true;
    this.scanPulse.mat.uniforms.uOpacity.value = 0.85;
  }

  _bindEvents() {
    window.addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      this.keys.add(e.code);
      if (!this.active || this.paused) return;
      if (e.code === 'KeyE') this.miningHeld = true;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyJ') {
        this.firingPrimary = true;
      }
      if (e.code === 'KeyR') this.salvoRequested = true;
      if (e.code === 'KeyX' || e.code === 'Tab') {
        e.preventDefault();
        this.scanRequested = true;
      }
      if (e.code === 'KeyF' && this.dashCooldown <= 0) {
        this._triggerEvasiveDash();
      }
      if (e.code === 'KeyV') {
        this.camMode = this.camMode === 'chase' ? 'cockpit' : 'chase';
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      if (e.code === 'KeyE') this.miningHeld = false;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyJ') {
        this.firingPrimary =
          this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.keys.has('KeyJ');
      }
    });

    document.addEventListener('pointerlockchange', () => {
      this.isPointerLocked = document.pointerLockElement === this.domElement;
    });

    this.domElement.addEventListener('contextmenu', (e) => {
      if (this.active) e.preventDefault();
    });

    this.domElement.addEventListener('mousedown', (e) => {
      if (!this.active || this.paused) return;
      if (e.button === 0) {
        // Left Mouse Button -> Pure camera / ship direction steering only!
        this.isDragging = true;
        this.lastMouseX = e.clientX;
        this.lastMouseY = e.clientY;
      } else if (e.button === 1) {
        e.preventDefault();
        this.salvoRequested = true;
      } else if (e.button === 2) {
        // Right Mouse Button -> Boost / Accelerate!
        this.boostHeld = true;
      }
    });

    this.domElement.addEventListener('dblclick', () => {
      if (!this.active || this.paused) return;
      if (this.domElement.requestPointerLock) {
        try {
          this.domElement.requestPointerLock();
        } catch (_) {}
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) {
        this.isDragging = false;
      } else if (e.button === 2) {
        this.boostHeld = false;
      }
    });

    window.addEventListener('mousemove', (e) => {
      if (!this.active || this.paused) return;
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

      const sens = this.isPointerLocked ? 0.0020 : 0.0032;
      this.yaw -= dx * sens;
      this.pitch -= dy * sens;
      this.pitch = THREE.MathUtils.clamp(this.pitch, -0.95, 1.05);
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.isDragging = false;
      this.boostHeld = false;
      this.firingPrimary = false;
      this.miningHeld = false;
    });
  }

  resetForSortie(computedStats, sectorId = 'sector_01') {
    this.flightDomain = sectorId === 'sector_02' ? 'hair_cylinder' : 'terrain';
    this.maxHull = computedStats.maxHull;
    this.hull = computedStats.maxHull;
    this.maxShield = computedStats.maxShield;
    this.shield = computedStats.maxShield;
    this.weaponDps = computedStats.weaponDps;
    this.boostEnergy = 100;
    this.timeSinceDamage = 99;
    this.fireCooldown = 0;
    this.salvoCooldown = 0;
    this.salvoRequested = false;
    this.dashCooldown = 0;
    this.dashInvuln = 0;
    this.scanCooldown = 0;
    this.scanActiveTimer = 0;
    this.scanRequested = false;
    this.scanWaveAge = 99;
    this.scanPulse.mesh.visible = false;
    this.paused = false;
    this.shieldFlash = 0;
    this.acidFlash = 0;
    this.camShake = 0;
    this.collisionCooldown = 0;
    this.boostHeld = false;
    this.firingPrimary = false;
    this.miningHeld = false;

    this.gravityOverload = 0.0;
    this.boundaryOverload = 0.0;
    this.velocity.set(0, 0, 0);
    this.bankRoll = 0.0;

    if (this.flightDomain === 'hair_cylinder') {
      const surf = sampleHairSurface(DARK_FOREST_CONFIG.spawnTheta, DARK_FOREST_CONFIG.spawnY);
      const dist = DARK_FOREST_CONFIG.spawnDistFromSurface;
      this.position.copy(surf.pos).addScaledVector(surf.radialOut, dist);
      this.currentAgl = dist;
      this.aglRatio = dist / DARK_FOREST_CONFIG.maxRadialDist;
      this.yaw = DARK_FOREST_CONFIG.spawnYaw;
      this.pitch = 0.03;
      this._euler.set(this.pitch, this.yaw, 0, 'YXZ');
      this._forward.set(0, 0, -1).applyEuler(this._euler).normalize();
      this._right.set(1, 0, 0).applyEuler(this._euler).normalize();
      this._camCurrentPos
        .copy(this.position)
        .addScaledVector(this._forward, -5.5)
        .addScaledVector(this._right, -0.64)
        .add(new THREE.Vector3(0, 0.36, 0));
    } else {
      const startX = 0;
      const startZ = 460;
      const groundY = this.sampleHeight(startX, startZ);
      this._aglRefGroundY = groundY;
      this.currentAgl = 11.5;
      this.aglRatio = 11.5 / this.maxAgl;
      // Spawn low inside the carved southern grand-canyon corridor looking UP at towering parallel skin ridges!
      this.position.set(startX, groundY + 11.5, startZ);
      this.yaw = 0.0;
      this.pitch = 0.04;
      this._camCurrentPos.set(startX - 0.64, groundY + 11.9, startZ + 5.5);
    }

    this.mesh.visible = true;
    this.miningBeam.group.visible = false;
    this.active = true;
    this._syncShipAndCamera(0.016, 0, 0);
    this._resetTrailRibbons();
  }

  setActive(isActive) {
    this.active = isActive;
    this.mesh.visible = isActive && this.camMode === 'chase';
    if (this.trailRibbons) this.trailRibbons.group.visible = isActive && this.camMode === 'chase';
    if (!isActive) {
      this.boostHeld = false;
      this.firingPrimary = false;
      this.miningHeld = false;
      this.miningBeam.group.visible = false;
      if (document.pointerLockElement === this.domElement && document.exitPointerLock) {
        try { document.exitPointerLock(); } catch (_) {}
      }
    }
  }

  setPaused(isPaused) {
    this.paused = Boolean(isPaused);
    if (this.paused) {
      this.boostHeld = false;
      this.firingPrimary = false;
      this.miningHeld = false;
      this.isDragging = false;
      this.salvoRequested = false;
      if (document.pointerLockElement === this.domElement && document.exitPointerLock) {
        try { document.exitPointerLock(); } catch (_) {}
      }
    }
  }

  _triggerEvasiveDash() {
    this.dashCooldown = 3.2;
    this.dashInvuln = 0.50;
    this.shieldFlash = 0.85;
    this.camShake = Math.max(this.camShake, 0.24);
    this._euler.set(this.pitch, this.yaw, 0, 'YXZ');
    const fwd = new THREE.Vector3(0, 0, -1).applyEuler(this._euler).normalize();
    const right = new THREE.Vector3(1, 0, 0).applyEuler(this._euler).normalize();
    let strafe = 0;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) strafe += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) strafe -= 1;
    const dashDir = strafe !== 0 ? right.multiplyScalar(strafe) : fwd;
    this.velocity.addScaledVector(dashDir, 74);
  }

  applyDamage(amount, isAcid = false) {
    if (!this.active || this.paused || amount <= 0) return false;
    if (!isAcid && this.dashInvuln > 0) return false;
    this.timeSinceDamage = 0;
    if (isAcid) {
      this.acidFlash = Math.min(1.0, this.acidFlash + 0.55);
      this.camShake = Math.max(this.camShake, 0.16);
      const shieldAbsorb = Math.min(this.shield, amount * 0.55);
      this.shield -= shieldAbsorb;
      this.hull = Math.max(0, this.hull - (amount - shieldAbsorb));
    } else {
      this.shieldFlash = 1.0;
      this.camShake = Math.max(this.camShake, 0.34);
      const shieldAbsorb = Math.min(this.shield, amount);
      this.shield -= shieldAbsorb;
      const overflow = amount - shieldAbsorb;
      if (overflow > 0) {
        this.hull = Math.max(0, this.hull - overflow);
      }
    }
    return this.hull <= 0;
  }

  updateMiningBeamVisual(targetWorldPos, colorHex, time) {
    if (!targetWorldPos || !this.active) {
      this.miningBeam.group.visible = false;
      return;
    }
    const origin = new THREE.Vector3();
    this.miningOrigin.getWorldPosition(origin);
    const dist = Math.max(0.25, origin.distanceTo(targetWorldPos));

    this.miningBeam.group.visible = true;
    this.miningBeam.beam.position.copy(origin);
    this.miningBeam.beam.lookAt(targetWorldPos);
    const pulse = 0.85 + 0.25 * Math.sin(time * 28.0);
    this.miningBeam.beam.scale.set(pulse, pulse, dist);
    this.miningBeam.beamMat.color.set(colorHex).multiplyScalar(1.65);

    this.miningBeam.impact.position.copy(targetWorldPos);
    this.miningBeam.impact.scale.setScalar(0.85 + 0.35 * Math.sin(time * 22.0));
    this.miningBeam.impactMat.color.set(colorHex).multiplyScalar(1.85);
  }

  getAimRay() {
    this._euler.set(this.pitch, this.yaw, 0, 'YXZ');
    const dir = new THREE.Vector3(0, 0, -1).applyEuler(this._euler).normalize();
    return { origin: this.position.clone(), dir };
  }

  getMuzzleWorldPositions() {
    return this.muzzlePoints.map((m) => {
      const p = new THREE.Vector3();
      m.getWorldPosition(p);
      return p;
    });
  }

  update(dt, time, cargoRatio = 0, tremorStrength = 0, colliders = null, onCollide = null, speedMult = 1.0, shieldRegenMult = 1.0) {
    if (!this.active) return;
    const cdt = Math.min(dt, 0.05);
    this.collisionCooldown = Math.max(0, this.collisionCooldown - cdt);

    // Rotating bridge radar dish & blinking aviation obstruction beacons
    if (this.radarDish) this.radarDish.rotation.y = time * 1.15;
    const strobeOn = Math.sin(time * 5.2) > 0.35;
    for (const st of this.strobeLights) {
      st.visible = strobeOn;
    }

    // Shield recharge after 4s out of combat (attenuated by Dark Forest pheromone corrosion if unmitigated)
    this.timeSinceDamage += cdt;
    if (this.timeSinceDamage >= 4.0 && this.shield < this.maxShield) {
      this.shield = Math.min(this.maxShield, this.shield + this.maxShield * 0.22 * shieldRegenMult * cdt);
    }
    this.fireCooldown = Math.max(0, this.fireCooldown - cdt);
    this.salvoCooldown = Math.max(0, this.salvoCooldown - cdt);
    this.dashCooldown = Math.max(0, this.dashCooldown - cdt);
    this.dashInvuln = Math.max(0, this.dashInvuln - cdt);
    this.scanCooldown = Math.max(0, this.scanCooldown - cdt);
    this.scanActiveTimer = Math.max(0, this.scanActiveTimer - cdt);

    // Animate expanding 3D sonar pulse sphere across the 3x canyon!
    if (this.scanWaveAge < this.scanWaveDur) {
      this.scanWaveAge += cdt;
      const t = Math.min(1, this.scanWaveAge / this.scanWaveDur);
      const easeOut = 1 - Math.pow(1 - t, 2.2);
      this.scanPulse.mesh.scale.setScalar(4.0 + easeOut * 620.0);
      this.scanPulse.mat.uniforms.uOpacity.value = Math.max(0, (1 - t) * 0.92);
      if (t >= 1) this.scanPulse.mesh.visible = false;
    }

    // Flight basis
    this._euler.set(this.pitch, this.yaw, 0, 'YXZ');
    this._forward.set(0, 0, -1).applyEuler(this._euler).normalize();
    this._right.set(1, 0, 0).applyEuler(this._euler).normalize();
    this._up.set(0, 1, 0);

    let fwdIn = 0;
    let strafeIn = 0;
    let vertIn = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) fwdIn += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) fwdIn -= 0.72;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) strafeIn += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) strafeIn -= 1;
    if (this.keys.has('Space')) vertIn += 1;
    if (this.keys.has('KeyC') || this.keys.has('KeyQ')) vertIn -= 1;

    // Right Mouse Button -> Heavy Reactor Overdrive Boost / Accelerate!
    // Holding RMB accelerates smoothly along your aim direction (or boosts your active WASD vector).
    const wantsBoost = this.boostHeld;
    if (wantsBoost && this.boostEnergy > 4) {
      this.isBoosting = true;
      this.boostEnergy = Math.max(0, this.boostEnergy - 22 * cdt);
      if (fwdIn === 0 && strafeIn === 0) fwdIn = 1;
    } else {
      this.isBoosting = false;
      this.boostEnergy = Math.min(100, this.boostEnergy + 24 * cdt);
    }

    // Sweeping cruise speed scaled for monumental worlds (+ Sector 02 high-humidity drag factor!)
    const cargoFactor = (cargoRatio > 0.8 ? 0.92 : 1.0) * speedMult;
    const cruiseSpeed = (this.isBoosting ? 102.0 : 54.0) * cargoFactor;
    const strafeSpeed = (this.isBoosting ? 46.0 : 30.0) * cargoFactor;

    const desiredVel = new THREE.Vector3()
      .addScaledVector(this._forward, fwdIn * cruiseSpeed)
      .addScaledVector(this._right, strafeIn * strafeSpeed)
      .addScaledVector(this._up, vertIn * 34.0 * speedMult);

    if (tremorStrength > 0.01) {
      desiredVel.x += Math.sin(time * 5.2) * tremorStrength * 4.5;
      desiredVel.y += Math.cos(time * 4.1) * tremorStrength * 2.5;
    }

    if (this.flightDomain === 'hair_cylinder') {
      // =========================================================================
      // SECTOR 02 CYLINDRICAL HAIR-SHAFT FLIGHT ENVELOPE (360° Red Playable Shell)
      // 1. Radial Distance from Hair Cuticle -> 「引力井過載」(Inward Gravity Tug + Shudder)
      // 2. Vertical Bounds (Too High / Too Low) -> 「脫離安全區域 / 進入費洛蒙死區」(Vertical Pushback)
      // =========================================================================
      const prox = queryHairProximity(this.position.x, this.position.y, this.position.z);
      const maxR = DARK_FOREST_CONFIG.maxRadialDist;
      const warnR = maxR * DARK_FOREST_CONFIG.warnRadialRatio;
      this.currentAgl = Math.max(0, prox.distFromSurface);
      this.aglRatio = Math.max(0, prox.distFromSurface / maxR);

      const gravT = THREE.MathUtils.clamp((prox.distFromSurface - warnR) / (maxR - warnR), 0.0, 1.6);
      this.gravityOverload = THREE.MathUtils.clamp(gravT, 0.0, 1.0);

      if (gravT > 0.001) {
        // Choke outward radial thrust moving further away from the hair pillar
        const outDot = desiredVel.x * prox.outX + desiredVel.z * prox.outZ;
        if (outDot > 0) {
          const keep = Math.pow(Math.max(0.0, 1.0 - gravT * 0.96), 1.55);
          const reduce = outDot * (1.0 - keep);
          desiredVel.x -= prox.outX * reduce;
          desiredVel.z -= prox.outZ * reduce;
        }
        const pull = 16.0 * gravT + 46.0 * gravT * gravT;
        desiredVel.x -= prox.outX * pull + Math.sin(time * 16.5) * gravT * 2.6;
        desiredVel.z -= prox.outZ * pull + Math.cos(time * 14.9) * gravT * 2.6;
        desiredVel.y += Math.sin(time * 13.1) * gravT * 2.0;
        this.camShake = Math.max(this.camShake, 0.028 + Math.min(1.0, gravT) * 0.095);
      }

      const deadBand = DARK_FOREST_CONFIG.deadZoneBand;
      const ySoftMax = DARK_FOREST_CONFIG.playableYMax - deadBand;
      const ySoftMin = DARK_FOREST_CONFIG.playableYMin + deadBand;
      let edgeT = 0.0;
      let pushYSign = 0.0;
      if (this.position.y > ySoftMax) {
        edgeT = (this.position.y - ySoftMax) / deadBand;
        pushYSign = -1.0;
      } else if (this.position.y < ySoftMin) {
        edgeT = (ySoftMin - this.position.y) / deadBand;
        pushYSign = 1.0;
      }
      edgeT = THREE.MathUtils.clamp(edgeT, 0.0, 1.6);
      this.boundaryOverload = THREE.MathUtils.clamp(edgeT, 0.0, 1.0);

      if (edgeT > 0.001) {
        // Progressively choke further ascent/descent into the Pheromone Dead Zone
        const outY = -desiredVel.y * pushYSign;
        if (outY > 0) {
          const keep = Math.pow(Math.max(0.0, 1.0 - edgeT * 0.96), 1.5);
          desiredVel.y += pushYSign * outY * (1.0 - keep);
        }
        desiredVel.y += pushYSign * (16.0 * edgeT + 54.0 * edgeT * edgeT);
        desiredVel.x += Math.sin(time * 14.2) * edgeT * 2.8;
        desiredVel.z += Math.cos(time * 15.8) * edgeT * 2.8;
        this.camShake = Math.max(this.camShake, 0.025 + Math.min(1.0, edgeT) * 0.092);
      }

      this.velocity.lerp(desiredVel, 1.0 - Math.exp(-4.8 * cdt));

      if (gravT > 0.001) {
        const imp = (14.0 * gravT + 42.0 * gravT * gravT) * cdt;
        this.velocity.x -= prox.outX * imp;
        this.velocity.z -= prox.outZ * imp;
      }
      if (edgeT > 0.001) {
        this.velocity.y += pushYSign * (16.0 * edgeT + 52.0 * edgeT * edgeT) * cdt;
      }

      // Sub-stepped continuous swept movement + 5-point hair surface & solid collider resolution!
      // Eliminates high-speed boost tunneling through thin arches, ribs, girders & overhanging hair scales.
      const moveDist = this.velocity.length() * cdt;
      const substeps = Math.min(8, Math.max(1, Math.ceil(moveDist / 1.1)));
      const subDt = cdt / substeps;
      const shipColRadius = 1.28;
      let hitRes = null;

      for (let step = 0; step < substeps; step++) {
        this.position.addScaledVector(this.velocity, subDt);

        if (colliders && colliders.length > 0) {
          const colRes = resolveSphereVsColliders(this.position, this.velocity, shipColRadius, colliders);
          if (colRes.hit && (!hitRes || colRes.impactSpeed > hitRes.impactSpeed)) {
            hitRes = colRes;
          }
        }

        // 9-Point Overhang-Aware Colossal Hair Shaft Cuticle Surface Collision!
        // Uses `rActual` (fixing prior `pCenter.r === undefined` NaN bug) + anti-pinch outward glide.
        const pEnv = queryMaxHairRadiusNear(this.position.x, this.position.y, this.position.z, 6.0, 4.2);
        const minClear = 4.8;
        const distSurf = pEnv.rActual - pEnv.maxSurfR;
        if (distSurf < minClear) {
          const targetR = pEnv.maxSurfR + minClear;
          this.position.x = pEnv.outX * targetR;
          this.position.z = pEnv.outZ * targetR;
          const inDot = this.velocity.x * pEnv.outX + this.velocity.z * pEnv.outZ;
          if (inDot < 0) {
            const impactSpd = -inDot;
            this.velocity.x -= pEnv.outX * inDot * 1.18;
            this.velocity.z -= pEnv.outZ * inDot * 1.18;
            if (!hitRes || impactSpd > hitRes.impactSpeed) {
              hitRes = { hit: true, impactSpeed: impactSpd, label: '巨毛鱗壁' };
            }
          }
          // Anti-pinch pass: if a clinging ruin pushed the ship into the hair wall, glide radially clear!
          if (colliders && colliders.length > 0) {
            const pinCheck = resolveSphereVsColliders(this.position, this.velocity, shipColRadius * 0.9, colliders);
            if (pinCheck.hit) {
              const pAfter = queryMaxHairRadiusNear(this.position.x, this.position.y, this.position.z, 6.0, 4.2);
              if (pAfter.rActual < pAfter.maxSurfR + minClear) {
                const escapeR = pAfter.maxSurfR + minClear + 1.2;
                this.position.x = pAfter.outX * escapeR;
                this.position.z = pAfter.outZ * escapeR;
              }
            }
          }
        } else if (pEnv.distFromSurface > maxR + 24.0) {
          const capR = pEnv.surfR + maxR + 24.0;
          this.position.x = pEnv.outX * capR;
          this.position.z = pEnv.outZ * capR;
        }
        this.position.y = THREE.MathUtils.clamp(
          this.position.y,
          DARK_FOREST_CONFIG.playableYMin - 24.0,
          DARK_FOREST_CONFIG.playableYMax + 24.0
        );
      }

      if (hitRes && hitRes.impactSpeed > 13.0 && this.collisionCooldown <= 0) {
        this.collisionCooldown = 0.52;
        this.camShake = Math.max(this.camShake, Math.min(0.32, hitRes.impactSpeed * 0.008));
        this.shieldFlash = Math.max(this.shieldFlash, 0.60);
        const scrapeDmg = Math.min(9, Math.max(2, Math.round((hitRes.impactSpeed - 11.0) * 0.22)));
        this.applyDamage(scrapeDmg, false);
        if (onCollide) onCollide(hitRes);
      }
    } else {
      // =========================================================================
      // SECTOR 01 TERRAIN DOMAIN — Relative-to-Ground Gravity Well & Soft Edge Boundary
      // =========================================================================
      const rawGroundY = this.sampleHeight(this.position.x, this.position.z);
      if (rawGroundY > this._aglRefGroundY) {
        this._aglRefGroundY = THREE.MathUtils.lerp(this._aglRefGroundY, rawGroundY, 1.0 - Math.exp(-6.5 * cdt));
      } else {
        this._aglRefGroundY = THREE.MathUtils.lerp(this._aglRefGroundY, rawGroundY, 1.0 - Math.exp(-1.5 * cdt));
      }
      const refGroundY = Math.max(rawGroundY, this._aglRefGroundY);
      const agl = this.position.y - refGroundY;
      this.currentAgl = Math.max(0, this.position.y - rawGroundY);
      this.aglRatio = Math.max(0, agl / this.maxAgl);

      const warnAgl = this.maxAgl * this.warnAglRatio;
      const gravT = THREE.MathUtils.clamp((agl - warnAgl) / (this.maxAgl - warnAgl), 0.0, 1.6);
      this.gravityOverload = THREE.MathUtils.clamp(gravT, 0.0, 1.0);

      if (gravT > 0.001) {
        if (desiredVel.y > 0) {
          const upFactor = Math.pow(Math.max(0.0, 1.0 - gravT * 0.96), 1.55);
          desiredVel.y *= upFactor;
        }
        desiredVel.y -= (14.0 * gravT + 38.0 * gravT * gravT);
        desiredVel.x += Math.sin(time * 17.0) * gravT * 2.4;
        desiredVel.z += Math.cos(time * 15.3) * gravT * 2.4;
        this.camShake = Math.max(this.camShake, 0.028 + Math.min(1.0, gravT) * 0.095);
      }

      const edgeBand = 85.0;
      let pushX = 0.0;
      let pushZ = 0.0;
      let edgeT = 0.0;
      if (this.position.x > 675.0) {
        const t = (this.position.x - 675.0) / edgeBand;
        pushX -= t;
        edgeT = Math.max(edgeT, t);
      } else if (this.position.x < -675.0) {
        const t = (-675.0 - this.position.x) / edgeBand;
        pushX += t;
        edgeT = Math.max(edgeT, t);
      }
      if (this.position.z < -775.0) {
        const t = (-775.0 - this.position.z) / edgeBand;
        pushZ += t;
        edgeT = Math.max(edgeT, t);
      } else if (this.position.z > 575.0) {
        const t = (this.position.z - 575.0) / edgeBand;
        pushZ -= t;
        edgeT = Math.max(edgeT, t);
      }
      edgeT = THREE.MathUtils.clamp(edgeT, 0.0, 1.6);
      this.boundaryOverload = THREE.MathUtils.clamp(edgeT, 0.0, 1.0);

      let inNormX = 0.0;
      let inNormZ = 0.0;
      if (edgeT > 0.001) {
        const pLen = Math.hypot(pushX, pushZ) || 1.0;
        inNormX = pushX / pLen;
        inNormZ = pushZ / pLen;

        const outwardDot = -(desiredVel.x * inNormX + desiredVel.z * inNormZ);
        if (outwardDot > 0) {
          const keepRatio = Math.pow(Math.max(0.0, 1.0 - edgeT * 0.96), 1.5);
          const reduce = outwardDot * (1.0 - keepRatio);
          desiredVel.x += inNormX * reduce;
          desiredVel.z += inNormZ * reduce;
        }

        const pushSpeed = 16.0 * edgeT + 56.0 * edgeT * edgeT;
        desiredVel.x += inNormX * pushSpeed + Math.sin(time * 13.7) * edgeT * 3.0;
        desiredVel.z += inNormZ * pushSpeed + Math.cos(time * 16.1) * edgeT * 3.0;
        this.camShake = Math.max(this.camShake, 0.025 + Math.min(1.0, edgeT) * 0.09);
      }

      this.velocity.lerp(desiredVel, 1.0 - Math.exp(-4.8 * cdt));

      if (gravT > 0.001) {
        this.velocity.y -= (10.0 * gravT + 30.0 * gravT * gravT) * cdt;
      }
      if (edgeT > 0.001) {
        const impulse = (18.0 * edgeT + 62.0 * edgeT * edgeT) * cdt;
        this.velocity.x += inNormX * impulse;
        this.velocity.z += inNormZ * impulse;
      }

      // Sub-stepped continuous swept movement + 5-point terrain & solid collider resolution!
      const moveDist = this.velocity.length() * cdt;
      const substeps = Math.min(8, Math.max(1, Math.ceil(moveDist / 1.1)));
      const subDt = cdt / substeps;
      const shipColRadius = 1.28;
      let hitRes = null;

      for (let step = 0; step < substeps; step++) {
        this.position.addScaledVector(this.velocity, subDt);

        this.position.x = THREE.MathUtils.clamp(this.position.x, -782, 782);
        this.position.z = THREE.MathUtils.clamp(this.position.z, -882, 682);

        if (colliders && colliders.length > 0) {
          const colRes = resolveSphereVsColliders(this.position, this.velocity, shipColRadius, colliders);
          if (colRes.hit && (!hitRes || colRes.impactSpeed > hitRes.impactSpeed)) {
            hitRes = colRes;
          }
        }

        // 5-Point Dermal Ridge Footprint Sampling (prevents wingtips/bow from grazing into steep slopes!)
        const px = this.position.x;
        const pz = this.position.z;
        const groundY = Math.max(
          this.sampleHeight(px, pz),
          this.sampleHeight(px + 1.4, pz),
          this.sampleHeight(px - 1.4, pz),
          this.sampleHeight(px, pz + 1.4),
          this.sampleHeight(px, pz - 1.4)
        );
        const minAlt = groundY + 2.05;
        const emergencyCeilY = Math.max(groundY, this._aglRefGroundY) + this.maxAgl + 18.0;
        if (this.position.y < minAlt) {
          this.position.y = minAlt;
          if (this.velocity.y < 0) this.velocity.y *= -0.25;
        } else if (this.position.y > emergencyCeilY) {
          this.position.y = emergencyCeilY;
          if (this.velocity.y > 0) this.velocity.y *= 0.2;
        }
      }

      if (hitRes && hitRes.impactSpeed > 13.0 && this.collisionCooldown <= 0) {
        this.collisionCooldown = 0.52;
        this.camShake = Math.max(this.camShake, Math.min(0.32, hitRes.impactSpeed * 0.008));
        this.shieldFlash = Math.max(this.shieldFlash, 0.60);
        const scrapeDmg = Math.min(9, Math.max(2, Math.round((hitRes.impactSpeed - 11.0) * 0.22)));
        this.applyDamage(scrapeDmg, false);
        if (onCollide) onCollide(hitRes);
      }
    }

    // Dignified capital-ship roll inertia (±0.24 rad instead of twitchy fighter roll)
    const targetRoll = -strafeIn * 0.24;
    this.bankRoll = THREE.MathUtils.lerp(this.bankRoll, targetRoll, 1.0 - Math.exp(-5.0 * cdt));

    // Molten ion-furnace exhaust plume animation
    const thrustAmt = this.isBoosting ? 1.85 : (Math.abs(fwdIn) > 0.05 ? 1.15 : 0.62);
    for (let i = 0; i < this.thrusters.length; i++) {
      const plume = this.thrusters[i];
      const flicker = 0.88 + 0.22 * Math.sin(time * 32.0 + i * 1.9);
      plume.scale.set(0.88 + thrustAmt * 0.14, 0.88 + thrustAmt * 0.14, thrustAmt * flicker);
    }

    this.shieldFlash = Math.max(0, this.shieldFlash - cdt * 2.5);
    this.acidFlash = Math.max(0, this.acidFlash - cdt * 1.9);
    if (this.acidFlash > this.shieldFlash) {
      this.shieldMat.color.set('#e59a3a');
      this.shieldMat.opacity = this.acidFlash * 0.34;
    } else {
      this.shieldMat.color.set('#5ec8d4');
      this.shieldMat.opacity = this.shieldFlash * 0.36;
    }

    const targetFov = this.isBoosting ? 67 : 62;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, 1.0 - Math.exp(-6.0 * cdt));
      this.camera.updateProjectionMatrix();
    }

    this._syncShipAndCamera(cdt, time, tremorStrength, colliders);
    this._updateTrailRibbons(cdt);
  }

  _syncShipAndCamera(cdt, time, tremorStrength, colliders = null) {
    // Visible hull micro-shudder when straining against Gravity Well or Unstable Map Edge!
    const strain = Math.max(this.gravityOverload, this.boundaryOverload);
    const hullJx = strain > 0.01 ? Math.sin(time * 51.0) * strain * 0.055 : 0;
    const hullJy = strain > 0.01 ? Math.cos(time * 47.0) * strain * 0.048 : 0;
    const hullJRoll = strain > 0.01 ? Math.sin(time * 39.0) * strain * 0.032 : 0;

    this.mesh.position.set(this.position.x + hullJx, this.position.y + hullJy, this.position.z);
    this.mesh.rotation.order = 'YXZ';
    this.mesh.rotation.set(this.pitch, this.yaw, this.bankRoll + hullJRoll);
    this.mesh.visible = this.active && this.camMode === 'chase';

    this.camShake = Math.max(0, this.camShake - cdt * 1.8);
    const totalShake = this.camShake * 0.45 + tremorStrength * 0.22;
    const sx = totalShake > 0.001 ? Math.sin(time * 43.0) * totalShake : 0;
    const sy = totalShake > 0.001 ? Math.cos(time * 37.0) * totalShake : 0;

    if (this.camMode === 'cockpit') {
      // Bridge Deck First-Person View overlooking the long industrial bow!
      this.camera.position.set(this.position.x + sx, this.position.y + 0.68 + sy, this.position.z);
      this._euler.set(this.pitch, this.yaw, this.bankRoll * 0.2, 'YXZ');
      this.camera.quaternion.setFromEuler(this._euler);
    } else {
      // Low-Y Upward-Gazing Megalophobia Chase Camera (62° telephoto compression + ~40% smaller ship!)
      const backDist = this.isBoosting ? 6.5 : 5.5;
      this._camTargetPos
        .copy(this.position)
        .addScaledVector(this._forward, -backDist)
        .addScaledVector(this._right, -0.64)
        .addScaledVector(this._up, 0.36);

      if (this.flightDomain === 'hair_cylinder') {
        const camEnv = queryMaxHairRadiusNear(this._camTargetPos.x, this._camTargetPos.y, this._camTargetPos.z, 3.8, 3.0);
        if (camEnv.rActual < camEnv.maxSurfR + 3.4) {
          const safeR = camEnv.maxSurfR + 3.4;
          this._camTargetPos.x = camEnv.outX * safeR;
          this._camTargetPos.z = camEnv.outZ * safeR;
        }
      } else {
        const camGround = this.sampleHeight(this._camTargetPos.x, this._camTargetPos.z) + 1.15;
        if (this._camTargetPos.y < camGround) this._camTargetPos.y = camGround;
      }

      // Prevent chase camera from clipping inside solid ruins, arches, or mineral outcrops!
      if (colliders && colliders.length > 0) {
        const camZeroVel = new THREE.Vector3();
        resolveSphereVsColliders(this._camTargetPos, camZeroVel, 0.85, colliders);
      }

      this._camCurrentPos.lerp(this._camTargetPos, 1.0 - Math.exp(-9.5 * cdt));
      if (this.flightDomain === 'hair_cylinder') {
        const curEnv = queryMaxHairRadiusNear(this._camCurrentPos.x, this._camCurrentPos.y, this._camCurrentPos.z, 3.8, 3.0);
        if (curEnv.rActual < curEnv.maxSurfR + 3.2) {
          const safeR2 = curEnv.maxSurfR + 3.2;
          this._camCurrentPos.x = curEnv.outX * safeR2;
          this._camCurrentPos.z = curEnv.outZ * safeR2;
        }
      }
      if (colliders && colliders.length > 0) {
        const camZeroVel2 = new THREE.Vector3();
        resolveSphereVsColliders(this._camCurrentPos, camZeroVel2, 0.72, colliders);
      }
      this.camera.position.set(
        this._camCurrentPos.x + sx,
        this._camCurrentPos.y + sy,
        this._camCurrentPos.z
      );

      this._camLookAt
        .copy(this.position)
        .addScaledVector(this._forward, 46.0)
        .addScaledVector(this._up, 7.8);
      this.camera.lookAt(this._camLookAt);
    }
  }
}
