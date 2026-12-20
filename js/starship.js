import * as THREE from 'three';
import { getIndustrialMaterials, applyWorldBoxUVs, scaleRadialUVs } from './industrialMaterials.js';
import { resolveSphereVsColliders } from './colliders.js';
import {
  DARK_FOREST_CONFIG,
  sampleHairSurface,
  queryHairProximity,
  queryMaxHairRadiusNear,
} from './darkForestWorld.js';

function _uvBox(w, h, d, tile = 2.0) {
  return applyWorldBoxUVs(new THREE.BoxGeometry(w, h, d), tile);
}

function _extrudeProfileYZ(pts, widthX, { bevel = 0.0, tile = 2.2 } = {}) {
  const shape = new THREE.Shape();
  for (let i = 0; i < pts.length; i++) {
    if (i === 0) shape.moveTo(pts[i][0], pts[i][1]);
    else shape.lineTo(pts[i][0], pts[i][1]);
  }
  shape.closePath();
  const depth = Math.max(0.04, widthX - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 1,
    curveSegments: 4,
  });
  geo.rotateY(-Math.PI / 2);
  geo.translate(depth * 0.5, 0, 0);
  geo.computeVertexNormals();
  return applyWorldBoxUVs(geo, tile);
}

function _extrudeCrossSectionXY(pts, lengthZ, { bevel = 0.0, tile = 2.2 } = {}) {
  const shape = new THREE.Shape();
  for (let i = 0; i < pts.length; i++) {
    if (i === 0) shape.moveTo(pts[i][0], pts[i][1]);
    else shape.lineTo(pts[i][0], pts[i][1]);
  }
  shape.closePath();
  const depth = Math.max(0.04, lengthZ - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 1,
    curveSegments: 4,
  });
  geo.translate(0, 0, -depth * 0.5);
  geo.computeVertexNormals();
  return applyWorldBoxUVs(geo, tile);
}

function _makePlanarDiskGeo(radius, depth, radialSegs = 16) {
  const pts = [
    new THREE.Vector2(0.001, -depth * 0.54),
    new THREE.Vector2(radius * 0.48, -depth * 0.40),
    new THREE.Vector2(radius * 0.96, -depth * 0.04),
    new THREE.Vector2(radius * 1.00,  depth * 0.24),
    new THREE.Vector2(radius * 0.56,  depth * 0.44),
    new THREE.Vector2(0.001, depth * 0.44),
  ];
  const geo = new THREE.LatheGeometry(pts, radialSegs);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const invD = 1.0 / (radius * 2.02);
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, pos.getX(i) * invD + 0.5, pos.getZ(i) * invD + 0.5);
  }
  uv.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function _makeArchRibGeo(p0, p1, p2, thick = 0.16, width = 0.22, segs = 6) {
  const curve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(p0[0], p0[1], p0[2]),
    new THREE.Vector3(p1[0], p1[1], p1[2]),
    new THREE.Vector3(p2[0], p2[1], p2[2])
  );
  return applyWorldBoxUVs(new THREE.TubeGeometry(curve, segs, (thick + width) * 0.26, 4, false), 1.8);
}

function _mkMesh(geo, mat, { pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1] } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(pos[0], pos[1], pos[2]);
  m.rotation.set(rot[0], rot[1], rot[2]);
  m.scale.set(scale[0], scale[1], scale[2]);
  return m;
}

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
    this.salvoCooldown = 0;
    this.salvoMaxCooldown = 2.5;
    this.salvoRequested = false;
    this.dashCooldown = 0;
    this.dashMaxCooldown = 3.2;
    this.dashInvuln = 0;
    this.moduleSpeedMult = 1.0;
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
    this.quakeForceDropTimer = 0;
    this.boostDrainMult = 1.0;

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
    this.isPointerLocked = false;
    this.boostHeld = false;      // Right Mouse Button or Touch Boost -> Accelerate!
    this.miningHeld = false;     // E / Touch Mine -> Tethered Mining Beam (supports 1-tap toggle or hold)
    this._minePressTs = 0;
    this._mineKeyDown = false;
    this.touchMoveX = 0;         // Mobile virtual joystick [-1..1]
    this.touchMoveY = 0;         // Mobile virtual joystick [-1..1]
    this.touchBoost = false;
    this.cursorSteerX = 0;       // Fallback cursor steering when PointerLock is inactive
    this.cursorSteerY = 0;
    this.cursorSteerActive = false;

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
    this._moduleGroups = {};
    this._moduleLevels = { salvo: 0, armor: 0, mining: 0, dash: 0, inhibitor: 0, cargo: 0 };
    this._shipMats = null;

    this.mesh = this._buildHeavyIndustrialCruiser();
    // Same visual presence (~2.0m in-game) so 100m dermal ridges still tower 15~25x overhead!
    this.mesh.scale.setScalar(0.158);
    this.worldScene.add(this.mesh);

    this.trailRibbons = this._buildEngineTrailRibbons();
    this.worldScene.add(this.trailRibbons.group);

    this.miningBeam = this._buildMiningBeam();
    this.worldScene.add(this.miningBeam.group);

    this.scanPulse = this._buildScanPulseDome();
    this.worldScene.add(this.scanPulse.mesh);

    this._bindEvents();
  }

  _getGothicShipMaterials() {
    if (this._shipMats) return this._shipMats;
    const base = getIndustrialMaterials();

    const darkIronDS = base.darkIron.clone();
    darkIronDS.side = THREE.DoubleSide;

    const armorSteel = base.gothicShipHull.clone();
    armorSteel.color = new THREE.Color().setRGB(1.12, 1.10, 1.06);
    armorSteel.emissiveIntensity = 0.0;
    armorSteel.metalness = 0.58;
    armorSteel.roughness = 0.56;

    // Bloom-safe HDR emissive materials (gritty amber / teal / emerald so UnrealBloomPass never blows out white!)
    const mkGlow = (hex, emiHex, intensity) => new THREE.MeshStandardMaterial({
      color: new THREE.Color(hex),
      emissive: new THREE.Color(emiHex),
      emissiveIntensity: intensity,
      roughness: 0.26,
      metalness: 0.18,
    });

    this._shipMats = {
      gothicHull: base.gothicShipHull,
      collectorDish: base.gothicShipDish,
      cargoAtlas: base.gothicShipTanks,
      darkIron: darkIronDS,
      agedBrass: base.copperPipe,
      armorSteel,
      warmWindow: mkGlow('#d9ab62', '#c8802c', 1.15),
      strobeRed: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.85, 0.26, 0.20) }),
      // Salvo capacitor progression: dark rust-amber -> warm furnace gold -> gritty plasma teal
      salvoLv1: mkGlow('#944f1c', '#853c0e', 0.85),
      salvoLv2: mkGlow('#d9a440', '#bf7a18', 1.10),
      salvoLv3: mkGlow('#48c2c8', '#1d8f9e', 1.28),
      // Armor deflector shield trim (subdued industrial emerald-teal)
      shieldLv2: mkGlow('#3aa89f', '#1d7d76', 0.95),
      shieldLv3: mkGlow('#4ed4c4', '#22a696', 1.22),
      // Mining collector focus rings & aperture core
      miningLv1: mkGlow('#b57730', '#965416', 0.88),
      miningLv2: mkGlow('#d9a440', '#bf7f1c', 1.15),
      miningLv3: mkGlow('#ebd072', '#d49a2a', 1.35),
      miningBeam: new THREE.MeshBasicMaterial({
        color: new THREE.Color(1.15, 0.86, 0.36),
        transparent: true,
        opacity: 0.18,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
      // Dash thruster cores & plumes (amber -> teal -> gritty emerald-teal ion)
      dashLv0: mkGlow('#66341c', '#52220d', 0.58),
      dashLv1: mkGlow('#c97a38', '#ad5618', 1.05),
      dashLv2: mkGlow('#42b8c4', '#20889c', 1.22),
      dashLv3: mkGlow('#5ad6cc', '#29ada6', 1.38),
      plumeWarm: new THREE.MeshBasicMaterial({
        color: new THREE.Color(1.45, 0.72, 0.26),
        transparent: true,
        opacity: 0.64,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
      plumeIon: new THREE.MeshBasicMaterial({
        color: new THREE.Color(0.38, 1.18, 1.14),
        transparent: true,
        opacity: 0.62,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
      // Inhibitor stabilizer canisters (muted teal -> rich emerald)
      inhibLv1: mkGlow('#449e94', '#22756c', 0.92),
      inhibLv2: mkGlow('#36bd88', '#199464', 1.15),
      inhibLv3: mkGlow('#44d97e', '#1eb85c', 1.32),
    };
    return this._shipMats;
  }

  _populateModuleSlot(id, grp, level, mats) {
    const lv = Math.max(0, Math.min(3, level | 0));
    const addSym = (fn) => { for (const s of [-1, 1]) fn(s); };

    if (id === 'salvo') {
      if (lv === 0) {
        addSym((s) => {
          grp.add(_mkMesh(_uvBox(0.32, 0.12, 1.85, 1.8), mats.darkIron, { pos: [s * 0.72, 1.16, -4.15], rot: [0, 0, -s * 0.22] }));
          grp.add(_mkMesh(_uvBox(0.18, 0.08, 1.65, 1.6), mats.agedBrass, { pos: [s * 0.76, 1.21, -4.15], rot: [0, 0, -s * 0.22] }));
        });
        return;
      }
      const capMat = lv === 1 ? mats.salvoLv1 : (lv === 2 ? mats.salvoLv2 : mats.salvoLv3);
      const zStations = lv === 1 ? [-4.20] : (lv === 2 ? [-4.68, -3.52] : [-5.00, -4.08, -3.16]);
      addSym((s) => {
        grp.add(_mkMesh(_uvBox(0.36, 0.14, lv === 1 ? 1.25 : (lv === 2 ? 2.25 : 2.95), 1.8), mats.darkIron, {
          pos: [s * 0.78, 1.16, -4.08], rot: [0, 0, -s * 0.22],
        }));
        for (const z of zStations) {
          const podH = 0.34 + lv * 0.05;
          const podW = 0.36 + lv * 0.04;
          const podL = 0.74;
          grp.add(_mkMesh(_uvBox(podW, podH, podL, 1.6), mats.armorSteel, {
            pos: [s * (0.86 + lv * 0.03), 1.32 + lv * 0.03, z], rot: [0.06, 0, -s * 0.24],
          }));
          grp.add(_mkMesh(_uvBox(podW + 0.06, 0.08, podL + 0.08, 1.6), mats.agedBrass, {
            pos: [s * (0.84 + lv * 0.03), 1.50 + lv * 0.05, z], rot: [0.06, 0, -s * 0.24],
          }));
          grp.add(_mkMesh(new THREE.BoxGeometry(0.06, 0.11, podL * 0.84), capMat, {
            pos: [s * (1.04 + lv * 0.05), 1.32 + lv * 0.03, z], rot: [0.06, 0, -s * 0.24],
          }));
          grp.add(_mkMesh(new THREE.BoxGeometry(podW * 0.66, podH * 0.50, 0.05), lv >= 2 ? capMat : mats.darkIron, {
            pos: [s * (0.86 + lv * 0.03), 1.32 + lv * 0.03, z - podL * 0.51], rot: [0.06, 0, -s * 0.24],
          }));
        }
        if (lv === 3) {
          grp.add(_mkMesh(new THREE.BoxGeometry(0.08, 0.08, 2.75), capMat, {
            pos: [s * 0.74, 1.60, -4.08], rot: [0, 0, -s * 0.16],
          }));
          grp.add(_mkMesh(_uvBox(0.14, 0.22, 2.55, 1.6), mats.darkIron, {
            pos: [s * 1.12, 1.18, -4.08], rot: [0, 0, -s * 0.32],
          }));
        }
      });
    } else if (id === 'armor') {
      if (lv === 0) {
        addSym((s) => {
          grp.add(_mkMesh(_uvBox(0.10, 0.75, 1.80, 1.8), mats.darkIron, { pos: [s * 0.82, 0.35, -4.65] }));
          grp.add(_mkMesh(_uvBox(0.10, 0.45, 2.20, 1.8), mats.darkIron, { pos: [s * 0.94, 0.20, 0.15] }));
        });
        return;
      }
      const prowPlatePts = [
        [-5.92, 1.15], [-5.62, -0.35], [-5.32, -1.68], [-4.42, -1.68],
        [-3.95, -0.65], [-3.38, -0.42], [-3.38, 1.05],
      ];
      addSym((s) => {
        grp.add(_mkMesh(_extrudeProfileYZ(prowPlatePts, 0.14, { tile: 2.0 }), mats.armorSteel, {
          pos: [s * 0.90, 0.0, 0.0], rot: [0, 0, -s * 0.06],
        }));
        grp.add(_mkMesh(_uvBox(0.16, 0.88, 3.50, 1.8), mats.armorSteel, {
          pos: [s * 1.04, 0.14, 0.35], rot: [0, 0, -s * 0.18],
        }));
        grp.add(_mkMesh(_uvBox(0.12, 0.22, 3.62, 1.8), mats.agedBrass, {
          pos: [s * 1.08, 0.56, 0.35], rot: [0, 0, -s * 0.18],
        }));
        if (lv >= 2) {
          const shieldMat = lv === 2 ? mats.shieldLv2 : mats.shieldLv3;
          grp.add(_mkMesh(_uvBox(0.16, 1.25, 2.15, 1.8), mats.darkIron, {
            pos: [s * 1.05, 0.12, -4.60], rot: [0, s * 0.08, -s * 0.14],
          }));
          grp.add(_mkMesh(_uvBox(0.20, 0.62, 4.40, 1.8), mats.darkIron, {
            pos: [s * 1.18, -0.05, 0.45], rot: [0, 0, -s * 0.24],
          }));
          grp.add(_mkMesh(new THREE.BoxGeometry(0.05, 0.07, 2.25), shieldMat, {
            pos: [s * 1.15, 0.48, -4.55], rot: [0, s * 0.08, 0],
          }));
          grp.add(_mkMesh(new THREE.BoxGeometry(0.05, 0.07, 4.10), shieldMat, {
            pos: [s * 1.29, 0.14, 0.45],
          }));
          for (const nz of [-4.65, -0.65, 1.55]) {
            grp.add(_mkMesh(_uvBox(0.18, 0.24, 0.26, 1.4), mats.agedBrass, {
              pos: [s * (nz < -2 ? 1.10 : 1.22), nz < -2 ? 0.48 : 0.14, nz],
            }));
          }
        }
        if (lv === 3) {
          grp.add(_mkMesh(_uvBox(0.20, 1.75, 1.55, 1.8), mats.armorSteel, {
            pos: [s * 1.18, -0.18, -5.05], rot: [0.08, s * 0.14, -s * 0.16],
          }));
          grp.add(_mkMesh(_uvBox(0.14, 1.55, 0.24, 1.6), mats.agedBrass, {
            pos: [s * 1.26, -0.18, -5.78], rot: [0.08, s * 0.14, -s * 0.16],
          }));
          grp.add(_mkMesh(_uvBox(0.22, 0.72, 2.45, 1.8), mats.armorSteel, {
            pos: [s * 1.24, 0.18, 3.15], rot: [0, -s * 0.06, -s * 0.22],
          }));
          grp.add(_mkMesh(new THREE.BoxGeometry(0.06, 1.42, 0.07), mats.shieldLv3, {
            pos: [s * 1.32, -0.18, -5.85], rot: [0.08, s * 0.14, -s * 0.16],
          }));
          grp.add(_mkMesh(new THREE.BoxGeometry(0.05, 0.08, 4.45), mats.shieldLv3, {
            pos: [s * 1.32, -0.18, 0.45],
          }));
          grp.add(_mkMesh(new THREE.BoxGeometry(0.05, 0.07, 2.20), mats.shieldLv3, {
            pos: [s * 1.36, 0.22, 3.15], rot: [0, -s * 0.06, 0],
          }));
        }
      });
    } else if (id === 'mining') {
      const dishY = -1.86;
      const dishZ = -0.25;
      const radius = [1.85, 2.00, 2.15, 2.32][lv];
      const depth = 0.42 + lv * 0.03;

      grp.add(_mkMesh(_makePlanarDiskGeo(radius, depth, 16), mats.collectorDish, { pos: [0, dishY, dishZ] }));
      const rimOuter = scaleRadialUVs(new THREE.CylinderGeometry(radius * 1.03, radius * 1.05, 0.20, 16, 1, true), radius, 0.20, 1.6);
      grp.add(_mkMesh(rimOuter, mats.darkIron, { pos: [0, dishY + 0.04, dishZ] }));

      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        grp.add(_mkMesh(_uvBox(0.18, 0.26, 0.22, 1.4), i % 2 === 0 ? mats.agedBrass : mats.darkIron, {
          pos: [Math.cos(a) * (radius * 1.02), dishY + 0.02, dishZ + Math.sin(a) * (radius * 1.02)],
          rot: [0, -a, 0],
        }));
      }

      const hubMat = lv === 0 ? mats.darkIron : (lv === 1 ? mats.miningLv1 : (lv === 2 ? mats.miningLv2 : mats.miningLv3));
      grp.add(_mkMesh(new THREE.CylinderGeometry(0.32 + lv * 0.06, 0.24 + lv * 0.06, 0.16, 10), mats.agedBrass, {
        pos: [0, dishY - depth * 0.50, dishZ],
      }));
      grp.add(_mkMesh(new THREE.CylinderGeometry(0.20 + lv * 0.06, 0.16 + lv * 0.05, 0.08, 10), hubMat, {
        pos: [0, dishY - depth * 0.58, dishZ],
      }));

      if (lv >= 1) {
        const ringFracs = [0.46, 0.72, 0.92];
        const ringYOffs = [-depth * 0.44, -depth * 0.27, -depth * 0.09];
        for (let r = 0; r < lv; r++) {
          grp.add(_mkMesh(new THREE.TorusGeometry(radius * ringFracs[r], 0.035 + lv * 0.008, 4, 16), hubMat, {
            pos: [0, dishY + ringYOffs[r], dishZ],
            rot: [Math.PI / 2, 0, 0],
          }));
        }
      }
      if (lv >= 2) {
        const prongCount = lv === 2 ? 4 : 6;
        for (let i = 0; i < prongCount; i++) {
          const a = (i * Math.PI * 2) / prongCount + Math.PI / prongCount;
          grp.add(_mkMesh(_uvBox(0.16, 0.44, 0.20, 1.4), mats.armorSteel, {
            pos: [Math.cos(a) * (radius * 0.96), dishY - 0.16, dishZ + Math.sin(a) * (radius * 0.96)],
            rot: [0, -a, 0.34],
          }));
          grp.add(_mkMesh(new THREE.BoxGeometry(0.07, 0.28, 0.07), hubMat, {
            pos: [Math.cos(a) * (radius * 0.88), dishY - 0.28, dishZ + Math.sin(a) * (radius * 0.88)],
            rot: [0, -a, 0.42],
          }));
        }
      }
      if (lv === 3) {
        grp.add(_mkMesh(new THREE.ConeGeometry(0.62, 0.78, 12, 1, true), mats.miningBeam, {
          pos: [0, dishY - depth * 0.56 - 0.38, dishZ],
          rot: [Math.PI, 0, 0],
        }));
      }
    } else if (id === 'dash') {
      const coreMat = [mats.dashLv0, mats.dashLv1, mats.dashLv2, mats.dashLv3][lv];
      const plumeMat = lv >= 2 ? mats.plumeIon : mats.plumeWarm;
      const sternZ = 5.15;
      const nozzles = lv <= 1
        ? [
            [-0.46,  0.34, 0.0, 0.26 + lv * 0.05, 0.32 + lv * 0.06, 0.72 + lv * 0.16],
            [ 0.46,  0.34, 0.0, 0.26 + lv * 0.05, 0.32 + lv * 0.06, 0.72 + lv * 0.16],
            [-0.46, -0.34, 0.0, 0.26 + lv * 0.05, 0.32 + lv * 0.06, 0.72 + lv * 0.16],
            [ 0.46, -0.34, 0.0, 0.26 + lv * 0.05, 0.32 + lv * 0.06, 0.72 + lv * 0.16],
          ]
        : [
            [ 0.00,  0.34, 0.14, 0.34 + (lv - 2) * 0.05, 0.44 + (lv - 2) * 0.06, 0.96 + (lv - 2) * 0.18],
            [ 0.00, -0.34, 0.14, 0.34 + (lv - 2) * 0.05, 0.44 + (lv - 2) * 0.06, 0.96 + (lv - 2) * 0.18],
            [-0.68,  0.38, -0.06, 0.24 + (lv - 2) * 0.04, 0.31 + (lv - 2) * 0.05, 0.80 + (lv - 2) * 0.14],
            [ 0.68,  0.38, -0.06, 0.24 + (lv - 2) * 0.04, 0.31 + (lv - 2) * 0.05, 0.80 + (lv - 2) * 0.14],
            [-0.68, -0.38, -0.06, 0.24 + (lv - 2) * 0.04, 0.31 + (lv - 2) * 0.05, 0.80 + (lv - 2) * 0.14],
            [ 0.68, -0.38, -0.06, 0.24 + (lv - 2) * 0.04, 0.31 + (lv - 2) * 0.05, 0.80 + (lv - 2) * 0.14],
          ];

      this.thrusters = [];
      for (const [nx, ny, nz, rT, rB, len] of nozzles) {
        const bellGeo = scaleRadialUVs(new THREE.CylinderGeometry(rT, rB, len, 10, 1, true), rB, len, 1.4);
        grp.add(_mkMesh(bellGeo, mats.darkIron, { pos: [nx, ny, sternZ + nz + len * 0.5], rot: [-Math.PI / 2, 0, 0] }));
        grp.add(_mkMesh(new THREE.CylinderGeometry(rT * 1.14, rT * 1.14, 0.16, 8), lv >= 1 ? mats.agedBrass : mats.darkIron, {
          pos: [nx, ny, sternZ + nz + 0.12], rot: [Math.PI / 2, 0, 0],
        }));
        grp.add(_mkMesh(new THREE.CircleGeometry(rB * 0.86, 10), coreMat, { pos: [nx, ny, sternZ + nz + len - 0.03] }));

        // Dynamic exhaust plume anchored at nozzle exit (+Z) so update() smoothly stretches plume.scale.z!
        const pLen = 1.65 + lv * 0.28;
        const plumeGeo = new THREE.ConeGeometry(rB * 0.72, pLen, 8, 1, true);
        plumeGeo.rotateX(Math.PI / 2);
        plumeGeo.translate(0, 0, pLen * 0.5);
        const plume = _mkMesh(plumeGeo, plumeMat, { pos: [nx, ny, sternZ + nz + len - 0.04] });
        grp.add(plume);
        this.thrusters.push(plume);
      }

      if (lv >= 1) {
        addSym((s) => {
          const finSpan = lv === 1 ? 0.48 : (lv === 2 ? 0.92 : 1.48);
          const finLen = lv === 1 ? 0.95 : (lv === 2 ? 1.40 : 1.85);
          grp.add(_mkMesh(_uvBox(finSpan, 0.10, finLen, 1.6), mats.armorSteel, {
            pos: [s * (0.94 + finSpan * 0.42), 0.0, sternZ + 0.15], rot: [0, -s * 0.26, 0],
          }));
          if (lv >= 2) {
            grp.add(_mkMesh(new THREE.BoxGeometry(0.06, 0.08, finLen * 0.86), coreMat, {
              pos: [s * (0.94 + finSpan * 0.88), 0.0, sternZ + 0.28], rot: [0, -s * 0.26, 0],
            }));
            const dSpan = lv === 2 ? 0.72 : 1.18;
            for (const vy of [-1, 1]) {
              grp.add(_mkMesh(_uvBox(dSpan, 0.09, 1.15 + (lv - 2) * 0.35, 1.6), mats.darkIron, {
                pos: [s * (0.76 + dSpan * 0.36), vy * (0.56 + dSpan * 0.30), sternZ + 0.08],
                rot: [0, -s * 0.22, s * vy * 0.62],
              }));
              if (lv === 3) {
                grp.add(_mkMesh(new THREE.BoxGeometry(0.06, 0.06, 1.25), coreMat, {
                  pos: [s * (0.78 + dSpan * 0.76), vy * (0.60 + dSpan * 0.58), sternZ + 0.18],
                  rot: [0, -s * 0.22, s * vy * 0.62],
                }));
              }
            }
          }
        });
      }
    } else if (id === 'inhibitor') {
      const baseY = 1.15;
      for (const [sx, sz] of [[-0.22, 0.20], [0.22, 0.85]]) {
        grp.add(_mkMesh(new THREE.CylinderGeometry(0.11, 0.14, 0.78, 6), mats.darkIron, { pos: [sx, baseY + 0.39, sz] }));
        grp.add(_mkMesh(new THREE.CylinderGeometry(0.14, 0.14, 0.10, 6), mats.agedBrass, { pos: [sx, baseY + 0.76, sz] }));
      }
      if (lv === 0) {
        grp.add(_mkMesh(new THREE.CylinderGeometry(0.09, 0.12, 0.52, 6), mats.darkIron, { pos: [0.22, baseY + 0.26, 0.20] }));
        grp.add(_mkMesh(new THREE.CylinderGeometry(0.09, 0.12, 0.52, 6), mats.darkIron, { pos: [-0.22, baseY + 0.26, 0.85] }));
        return;
      }
      const glowMat = lv === 1 ? mats.inhibLv1 : (lv === 2 ? mats.inhibLv2 : mats.inhibLv3);
      const zRows = lv === 1 ? [0.55] : (lv === 2 ? [0.18, 0.98] : [-0.14, 0.56, 1.26]);
      const canH = 0.58 + lv * 0.10;
      const canR = 0.16 + lv * 0.015;
      grp.add(_mkMesh(_uvBox(1.16, 0.16, lv === 1 ? 0.72 : (lv === 2 ? 1.48 : 2.12), 1.6), mats.darkIron, {
        pos: [0, baseY + 0.08, 0.56],
      }));
      addSym((s) => {
        for (const z of zRows) {
          const cx = s * 0.44;
          grp.add(_mkMesh(new THREE.CylinderGeometry(canR, canR, canH, 8, 1, true), glowMat, { pos: [cx, baseY + 0.16 + canH * 0.5, z] }));
          grp.add(_mkMesh(new THREE.CylinderGeometry(canR * 1.18, canR * 1.18, 0.10, 6), mats.agedBrass, { pos: [cx, baseY + 0.20, z] }));
          grp.add(_mkMesh(new THREE.CylinderGeometry(canR * 1.16, canR * 1.22, 0.12, 6), mats.agedBrass, { pos: [cx, baseY + 0.16 + canH, z] }));
          grp.add(_mkMesh(_uvBox(0.06, canH + 0.10, 0.08, 1.2), mats.darkIron, { pos: [cx + s * (canR + 0.03), baseY + 0.16 + canH * 0.5, z] }));
        }
        if (lv >= 2) {
          grp.add(_mkMesh(new THREE.CylinderGeometry(0.05, 0.05, lv === 2 ? 1.05 : 1.72, 6, 1, true), mats.agedBrass, {
            pos: [s * 0.44, baseY + 0.18 + canH, 0.56], rot: [Math.PI / 2, 0, 0],
          }));
        }
      });
      if (lv === 3) {
        grp.add(_mkMesh(_uvBox(0.46, 0.42, 1.56, 1.6), mats.armorSteel, { pos: [0, baseY + 0.48, 0.56] }));
        grp.add(_mkMesh(new THREE.BoxGeometry(0.24, 0.18, 1.38), glowMat, { pos: [0, baseY + 0.72, 0.56] }));
      }
    } else if (id === 'cargo') {
      const addBank = (side, zC, len, yC, h, d) => {
        const xP = side * (0.94 + d * 0.5);
        grp.add(_mkMesh(_uvBox(d, h, len, 1.35), mats.cargoAtlas, { pos: [xP, yC, zC] }));
        grp.add(_mkMesh(_uvBox(d + 0.08, 0.09, len + 0.08, 1.6), mats.darkIron, { pos: [xP, yC + h * 0.5 + 0.02, zC] }));
        grp.add(_mkMesh(_uvBox(d + 0.08, 0.09, len + 0.08, 1.6), mats.darkIron, { pos: [xP, yC - h * 0.5 - 0.02, zC] }));
        for (const endS of [-1, 1]) {
          grp.add(_mkMesh(_uvBox(d + 0.10, h + 0.06, 0.08, 1.4), mats.darkIron, { pos: [xP, yC, zC + endS * len * 0.48] }));
        }
      };
      addSym((s) => {
        if (lv === 0) addBank(s, -1.78, 1.05, 0.02, 0.68, 0.24);
        else if (lv === 1) addBank(s, -1.65, 2.05, 0.02, 0.78, 0.28);
        else if (lv === 2) {
          addBank(s, -1.68, 2.10, 0.04, 0.84, 0.30);
          addBank(s,  2.85, 1.68, 0.06, 0.74, 0.28);
        } else {
          addBank(s, -1.68, 2.25,  0.34, 0.56, 0.34);
          addBank(s, -1.68, 2.15, -0.30, 0.52, 0.30);
          addBank(s,  2.85, 1.85,  0.32, 0.52, 0.32);
          addBank(s,  2.85, 1.75, -0.26, 0.48, 0.28);
          grp.add(_mkMesh(_uvBox(0.10, 1.24, 0.18, 1.4), mats.agedBrass, { pos: [s * 1.24, 0.02, -2.86] }));
          grp.add(_mkMesh(_uvBox(0.10, 1.24, 0.18, 1.4), mats.agedBrass, { pos: [s * 1.24, 0.02, -0.50] }));
          grp.add(_mkMesh(_uvBox(0.10, 1.12, 0.18, 1.4), mats.agedBrass, { pos: [s * 1.22, 0.04,  1.88] }));
          grp.add(_mkMesh(_uvBox(0.10, 1.12, 0.18, 1.4), mats.agedBrass, { pos: [s * 1.22, 0.04,  3.82] }));
        }
      });
    }
  }

  _applyModuleLevels(levels = {}) {
    const mats = this._getGothicShipMaterials();
    for (const id of ['salvo', 'armor', 'mining', 'dash', 'inhibitor', 'cargo']) {
      if (levels[id] === undefined) continue;
      const clamped = Math.max(0, Math.min(3, levels[id] | 0));
      const grp = this._moduleGroups[id];
      if (!grp) continue;
      if (grp.children.length > 0 && this._moduleLevels[id] === clamped) continue;
      this._moduleLevels[id] = clamped;
      while (grp.children.length > 0) {
        const ch = grp.children[0];
        grp.remove(ch);
        ch.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
      }
      this._populateModuleSlot(id, grp, clamped, mats);
    }
  }

  _buildHeavyIndustrialCruiser() {
    const mats = this._getGothicShipMaterials();
    const ship = new THREE.Group();
    ship.name = 'Player_Heavy_Industrial_Cruiser';
    const addSym = (parent, fn) => { for (const s of [-1, 1]) fn(s, parent); };

    // 1. SWEEPING GOTHIC PROW RAM & CENTRAL ARMORED KEEL SPINE (-Z bow to +Z stern)
    const prowPts = [
      [-6.02, 1.42], [-5.82, 0.55], [-5.58, -0.35], [-5.32, -1.96],
      [-4.34, -2.04], [-4.06, -1.42], [-3.72, -0.96], [-3.12, -0.78],
      [-3.12, 1.26], [-5.95, 1.42],
    ];
    ship.add(_mkMesh(_extrudeProfileYZ(prowPts, 1.48, { bevel: 0.04, tile: 2.1 }), mats.gothicHull));

    const prowEdgePts = [
      [-6.16, 1.48], [-5.92, 0.52], [-5.68, -0.40], [-5.44, -2.02],
      [-4.46, -2.14], [-4.22, -1.85], [-5.18, -1.80], [-5.44, -0.30], [-5.76, 1.38],
    ];
    ship.add(_mkMesh(_extrudeProfileYZ(prowEdgePts, 0.36, { tile: 1.8 }), mats.darkIron));

    // Prow gothic parapet cornice + warm multi-deck window galleries + pilasters
    ship.add(_mkMesh(_uvBox(1.74, 0.24, 2.95, 1.8), mats.agedBrass, { pos: [0, 1.38, -4.55] }));
    ship.add(_mkMesh(_uvBox(1.86, 0.12, 3.05, 1.8), mats.darkIron,  { pos: [0, 1.50, -4.55] }));
    addSym(ship, (s) => {
      for (let k = 0; k < 3; k++) {
        const gy = 0.88 - k * 0.32;
        const gLen = 2.40 - k * 0.14;
        const gz = -4.55 + k * 0.08;
        ship.add(_mkMesh(_uvBox(0.14, 0.08, gLen, 1.6), mats.darkIron, { pos: [s * 0.80, gy + 0.08, gz] }));
        ship.add(_mkMesh(new THREE.BoxGeometry(0.04, 0.06, gLen * 0.88), mats.warmWindow, { pos: [s * 0.77, gy, gz] }));
      }
      ship.add(_mkMesh(_uvBox(0.24, 1.92, 0.38, 1.6), mats.darkIron, { pos: [s * 0.78, 0.16, -3.45] }));
      ship.add(_mkMesh(_uvBox(0.28, 0.14, 0.44, 1.4), mats.agedBrass, { pos: [s * 0.78, 1.12, -3.45] }));

      // Forward weapon muzzle anchor points
      const muzzle = new THREE.Object3D();
      muzzle.position.set(s * 0.94, 0.96, -5.85);
      ship.add(muzzle);
      this.muzzlePoints.push(muzzle);
    });
    ship.add(_mkMesh(new THREE.ConeGeometry(0.09, 0.44, 4), mats.darkIron, {
      pos: [0, -2.28, -4.78], rot: [Math.PI, Math.PI / 4, 0],
    }));

    // Central armored hull girder + rib collars + stern housing & skeg
    const mainHullProfile = [
      [-0.86, 0.88], [0.86, 0.88], [0.96, 0.32], [0.92, -0.44],
      [0.56, -0.84], [-0.56, -0.84], [-0.92, -0.44], [-0.96, 0.32],
    ];
    ship.add(_mkMesh(_extrudeCrossSectionXY(mainHullProfile, 8.30, { tile: 2.2 }), mats.gothicHull, { pos: [0, 0.02, 0.95] }));
    for (const rz of [-2.85, -0.65, 0.55, 1.75, 3.85, 4.95]) {
      ship.add(_mkMesh(_uvBox(1.98, 0.20, 0.18, 1.6), mats.darkIron,  { pos: [0, 0.86, rz] }));
      ship.add(_mkMesh(_uvBox(1.22, 0.22, 0.20, 1.6), mats.agedBrass, { pos: [0, -0.84, rz] }));
    }
    ship.add(_mkMesh(_uvBox(1.66, 1.48, 1.24, 1.8), mats.darkIron,  { pos: [0, 0.04, 4.65] }));
    ship.add(_mkMesh(_uvBox(1.78, 0.16, 1.32, 1.6), mats.agedBrass, { pos: [0, 0.78, 4.65] }));
    ship.add(_mkMesh(_extrudeProfileYZ([[3.65, -0.78], [3.92, -1.62], [4.68, -1.56], [4.92, -0.78]], 0.68, { tile: 1.8 }), mats.darkIron));
    ship.add(_mkMesh(new THREE.ConeGeometry(0.11, 0.36, 4), mats.darkIron, { pos: [0, -1.78, 4.25], rot: [Math.PI, Math.PI / 4, 0] }));

    // 2. TIERED DORSAL GOTHIC CATHEDRAL SUPERSTRUCTURE & SPIRES
    const addGothicSpire = (x, yBase, z, w, hTower, hPeak, matTower = mats.gothicHull) => {
      ship.add(_mkMesh(_uvBox(w, hTower, w, 1.6), matTower, { pos: [x, yBase + hTower * 0.5, z] }));
      ship.add(_mkMesh(_uvBox(w * 1.12, 0.08, w * 1.12, 1.4), mats.agedBrass, { pos: [x, yBase + hTower, z] }));
      ship.add(_mkMesh(new THREE.ConeGeometry(w * 0.72, hPeak, 4), mats.darkIron, {
        pos: [x, yBase + hTower + hPeak * 0.5, z], rot: [0, Math.PI / 4, 0],
      }));
    };

    // Fore nave + twin belfries
    ship.add(_mkMesh(_extrudeCrossSectionXY([[-0.64, 0.0], [0.64, 0.0], [0.64, 0.34], [0.0, 0.66], [-0.64, 0.34]], 2.55, { tile: 1.8 }), mats.gothicHull, { pos: [0, 1.44, -3.88] }));
    addSym(ship, (s) => {
      addGothicSpire(s * 0.44, 1.44, -4.45, 0.30, 0.52, 0.46);
      addGothicSpire(s * 0.46, 1.44, -3.30, 0.34, 0.64, 0.52);
    });
    ship.add(_mkMesh(new THREE.BoxGeometry(0.24, 0.24, 0.05), mats.warmWindow, { pos: [0, 1.72, -5.17] }));

    // Central grand cathedral citadel + main spire + corner pinnacles + flying buttresses
    ship.add(_mkMesh(_uvBox(1.48, 0.74, 2.25, 1.9), mats.gothicHull, { pos: [0, 1.24, -1.48] }));
    ship.add(_mkMesh(_uvBox(1.06, 0.62, 1.65, 1.8), mats.gothicHull, { pos: [0, 1.88, -1.52] }));
    ship.add(_mkMesh(_uvBox(1.56, 0.10, 2.34, 1.6), mats.agedBrass,  { pos: [0, 1.60, -1.48] }));
    addGothicSpire(0.0, 2.18, -1.58, 0.56, 0.68, 0.78, mats.gothicHull);
    addSym(ship, (s) => {
      for (const pz of [-1.92, -1.24]) addGothicSpire(s * 0.34, 2.18, pz, 0.16, 0.24, 0.28, mats.darkIron);
      addGothicSpire(s * 0.52, 1.60, -2.18, 0.28, 0.46, 0.44);
      addGothicSpire(s * 0.52, 1.60, -0.88, 0.28, 0.44, 0.42);
      for (const bz of [-2.12, -1.48, -0.84]) {
        ship.add(_mkMesh(_uvBox(0.38, 0.12, 0.14, 1.4), mats.darkIron, { pos: [s * 0.70, 1.84, bz], rot: [0, 0, -s * 0.58] }));
      }
      ship.add(_mkMesh(new THREE.BoxGeometry(0.04, 0.12, 1.48), mats.warmWindow, { pos: [s * 0.54, 1.92, -1.52] }));
    });

    // Mid-ship spine deck & aft grand basilica citadel
    ship.add(_mkMesh(_uvBox(1.34, 0.34, 2.10, 1.8), mats.darkIron,   { pos: [0, 1.02, 0.60] }));
    ship.add(_mkMesh(_uvBox(1.52, 0.72, 2.15, 1.9), mats.gothicHull, { pos: [0, 1.24, 2.68] }));
    ship.add(_mkMesh(_uvBox(1.12, 0.56, 1.48, 1.8), mats.gothicHull, { pos: [0, 1.84, 2.62] }));
    ship.add(_mkMesh(_uvBox(1.58, 0.10, 2.24, 1.6), mats.agedBrass,  { pos: [0, 1.58, 2.68] }));
    addGothicSpire(0.0, 2.10, 2.58, 0.52, 0.56, 0.68, mats.gothicHull);
    addSym(ship, (s) => {
      addGothicSpire(s * 0.50, 1.58, 2.02, 0.26, 0.42, 0.38);
      addGothicSpire(s * 0.50, 1.58, 3.22, 0.26, 0.38, 0.36);
      ship.add(_mkMesh(new THREE.BoxGeometry(0.04, 0.10, 1.32), mats.warmWindow, { pos: [s * 0.57, 1.86, 2.62] }));
    });
    ship.add(_mkMesh(_uvBox(1.22, 0.46, 1.24, 1.8), mats.gothicHull, { pos: [0, 1.08, 4.32] }));
    addGothicSpire(0.0, 1.30, 4.38, 0.32, 0.32, 0.34, mats.darkIron);

    // Rotating gothic astrolabe scanner dish perched atop aft cathedral spire
    const radarGroup = new THREE.Group();
    radarGroup.position.set(0, 3.36, 2.58);
    const radarRing = _mkMesh(new THREE.TorusGeometry(0.26, 0.03, 5, 12), mats.agedBrass, { rot: [Math.PI * 0.35, 0, 0] });
    radarGroup.add(radarRing);
    ship.add(radarGroup);
    this.radarDish = radarGroup;

    // 3. VENTRAL ARCHED TRUSS RIBS & COLLECTOR DISH CRADLE
    const dishZ = -0.25;
    ship.add(_mkMesh(new THREE.CylinderGeometry(0.54, 0.72, 0.88, 8), mats.darkIron,  { pos: [0, -1.24, dishZ], rot: [0, Math.PI / 8, 0] }));
    ship.add(_mkMesh(new THREE.CylinderGeometry(0.62, 0.62, 0.14, 8), mats.agedBrass, { pos: [0, -1.04, dishZ], rot: [0, Math.PI / 8, 0] }));
    ship.add(_mkMesh(_makeArchRibGeo([0, -0.78, -2.95], [0, -0.96, -2.30], [0, -1.80, -2.02], 0.20, 0.28, 6), mats.darkIron));
    ship.add(_mkMesh(_makeArchRibGeo([0, -0.78, -2.55], [0, -1.16, -2.05], [0, -1.78, -1.82], 0.12, 0.16, 5), mats.agedBrass));
    ship.add(_mkMesh(_makeArchRibGeo([0, -0.78,  2.35], [0, -0.96,  1.80], [0, -1.80,  1.52], 0.20, 0.28, 6), mats.darkIron));
    ship.add(_mkMesh(_makeArchRibGeo([0, -0.78,  1.95], [0, -1.16,  1.55], [0, -1.78,  1.32], 0.12, 0.16, 5), mats.agedBrass));
    addSym(ship, (s) => {
      ship.add(_mkMesh(_makeArchRibGeo([s * 0.82, -0.42, dishZ - 0.35], [s * 1.62, -0.78, dishZ - 0.15], [s * 1.82, -1.80, dishZ], 0.22, 0.30, 6), mats.darkIron));
      ship.add(_mkMesh(_makeArchRibGeo([s * 0.78, -0.44, dishZ + 0.55], [s * 1.54, -0.82, dishZ + 0.35], [s * 1.68, -1.80, dishZ + 0.24], 0.18, 0.24, 6), mats.agedBrass));
      ship.add(_mkMesh(_uvBox(0.95, 0.12, 0.14, 1.4), mats.darkIron, { pos: [s * 0.92, -1.32, dishZ], rot: [0, 0, -s * 0.42] }));
    });

    // Mining beam origin right at the ventral circular collector dish aperture!
    this.miningOrigin = new THREE.Object3D();
    this.miningOrigin.position.set(0, -2.14, dishZ);
    ship.add(this.miningOrigin);

    // 4. MID-HULL REFINERY PIPE TERRACE & BLINKING AVIATION OBSTRUCTION STROBES
    addSym(ship, (s) => {
      ship.add(_mkMesh(_uvBox(0.24, 0.42, 1.92, 1.6), mats.darkIron, { pos: [s * 1.00, 0.44, 0.68] }));
      for (let p = 0; p < 3; p++) {
        ship.add(_mkMesh(new THREE.CylinderGeometry(0.042, 0.042, 2.05, 6), mats.agedBrass, {
          pos: [s * 1.12, 0.30 + p * 0.14, 0.68], rot: [Math.PI / 2, 0, 0],
        }));
      }
      ship.add(_mkMesh(new THREE.BoxGeometry(0.04, 0.07, 1.75), mats.warmWindow, { pos: [s * 0.94, -0.22, 0.68] }));

      // Stern engine-bank trail ribbon anchors
      const anchor = new THREE.Object3D();
      anchor.position.set(s * 1.02, 0.0, 6.08);
      ship.add(anchor);
      this.trailAnchors.push(anchor);
    });

    const strobeCoords = [
      [0.0, 3.66, -1.58],
      [-0.88, 1.58, -5.85],
      [ 0.88, 1.58, -5.85],
      [-0.86, 0.88,  5.18],
      [ 0.86, 0.88,  5.18],
    ];
    for (const [sx, sy, sz] of strobeCoords) {
      const sMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), mats.strobeRed);
      sMesh.position.set(sx, sy, sz);
      ship.add(sMesh);
      this.strobeLights.push(sMesh);
    }

    // 5. SIX DYNAMIC MODULAR UPGRADE SLOTS (Lv.0..Lv.3 driven by computedStats!)
    for (const id of ['salvo', 'armor', 'mining', 'dash', 'inhibitor', 'cargo']) {
      const slot = new THREE.Group();
      slot.name = `ship_module_${id}`;
      ship.add(slot);
      this._moduleGroups[id] = slot;
    }
    this._applyModuleLevels(this._moduleLevels);

    // 6. ELECTRO-STATIC ENERGY SHIELD ENVELOPE
    const shieldGeo = new THREE.SphereGeometry(5.6, 20, 14);
    this.shieldMat = new THREE.MeshBasicMaterial({
      color: '#5ec8d4',
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      wireframe: true,
    });
    this.shieldMesh = new THREE.Mesh(shieldGeo, this.shieldMat);
    this.shieldMesh.scale.set(0.58, 0.56, 1.38);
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

  toggleMining() {
    this.miningHeld = !this.miningHeld;
    return this.miningHeld;
  }

  setMining(active) {
    this.miningHeld = Boolean(active);
  }

  triggerDash() {
    if (this.active && !this.paused && this.dashCooldown <= 0) {
      this._triggerEvasiveDash();
      return true;
    }
    return false;
  }

  _bindEvents() {
    window.addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      this.keys.add(e.code);
      if (!this.active || this.paused) return;
      if (e.code === 'KeyE' && !e.repeat) {
        this._mineKeyDown = true;
        this._minePressTs = performance.now();
        this.miningHeld = !this.miningHeld;
      }
      if (e.code === 'KeyR') this.salvoRequested = true;
      if (e.code === 'KeyX' || e.code === 'Tab') {
        e.preventDefault();
        this.scanRequested = true;
      }
      if ((e.code === 'KeyF' || e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') && this.dashCooldown <= 0) {
        if (e.code === 'Space') e.preventDefault();
        this._triggerEvasiveDash();
      }
      if (e.code === 'KeyV') {
        this.camMode = this.camMode === 'chase' ? 'cockpit' : 'chase';
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      if (e.code === 'KeyE' && this._mineKeyDown) {
        this._mineKeyDown = false;
        // If user held E (> 320ms), releasing stops mining; quick tap keeps toggle ON!
        if (performance.now() - this._minePressTs > 320) {
          this.miningHeld = false;
        }
      }
    });

    document.addEventListener('pointerlockchange', () => {
      this.isPointerLocked = document.pointerLockElement === this.domElement;
      if (this.isPointerLocked) {
        this.cursorSteerActive = false;
        this.cursorSteerX = 0;
        this.cursorSteerY = 0;
      }
    });

    this.domElement.addEventListener('contextmenu', (e) => {
      if (this.active) e.preventDefault();
    });

    this.domElement.addEventListener('mousedown', (e) => {
      if (!this.active || this.paused) return;
      if (e.button === 0) {
        // Left Mouse Button -> Lock reticle steering if unlocked AND fire Cooldown Salvo!
        if (!this.isPointerLocked && this.domElement.requestPointerLock) {
          try {
            this.domElement.requestPointerLock();
          } catch (_) {}
        }
        this.salvoRequested = true;
      } else if (e.button === 1) {
        e.preventDefault();
        this.salvoRequested = true;
      } else if (e.button === 2) {
        // Right Mouse Button -> Boost / Accelerate!
        this.boostHeld = true;
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 2) {
        this.boostHeld = false;
      }
    });

    window.addEventListener('mousemove', (e) => {
      if (!this.active || this.paused) return;
      if (this.isPointerLocked) {
        const sens = 0.0022;
        this.yaw -= e.movementX * sens;
        this.pitch -= e.movementY * sens;
        this.pitch = THREE.MathUtils.clamp(this.pitch, -0.98, 1.08);
        this.cursorSteerActive = false;
        return;
      }

      // Seamless non-PointerLock cursor steering (no need to hold LMB!)
      if (e.target !== this.domElement) {
        this.cursorSteerActive = false;
        return;
      }
      const hw = Math.max(1, window.innerWidth * 0.5);
      const hh = Math.max(1, window.innerHeight * 0.5);
      const nx = THREE.MathUtils.clamp((e.clientX - hw) / hw, -1, 1);
      const ny = THREE.MathUtils.clamp((e.clientY - hh) / hh, -1, 1);
      const mag = Math.hypot(nx, ny);
      const dead = 0.08;
      if (mag <= dead) {
        this.cursorSteerX = 0;
        this.cursorSteerY = 0;
      } else {
        const scale = (mag - dead) / (1 - dead);
        this.cursorSteerX = (nx / mag) * scale;
        this.cursorSteerY = (ny / mag) * scale;
      }
      this.cursorSteerActive = true;
    });

    this.domElement.addEventListener('mouseleave', () => {
      this.cursorSteerActive = false;
      this.cursorSteerX = 0;
      this.cursorSteerY = 0;
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.boostHeld = false;
      this.touchBoost = false;
      this.touchMoveX = 0;
      this.touchMoveY = 0;
      this.cursorSteerActive = false;
      this.cursorSteerX = 0;
      this.cursorSteerY = 0;
      this.miningHeld = false;
      this._mineKeyDown = false;
    });
  }

  resetForSortie(computedStats, sectorId = 'sector_01', spawnPose = null) {
    this.flightDomain = sectorId === 'sector_02' ? 'hair_cylinder' : 'terrain';
    this.maxHull = computedStats.maxHull;
    this.hull = computedStats.maxHull;
    this.maxShield = computedStats.maxShield;
    this.shield = computedStats.maxShield;
    this.weaponDps = computedStats.weaponDps;
    this.salvoMaxCooldown = (computedStats.salvoMaxCooldown || 2.5) * (computedStats.salvoCdMult || 1.0);
    this.dashMaxCooldown = computedStats.dashCooldown || 3.2;
    this.scanMaxCooldown = 12.0 * (computedStats.scanCdMult || 1.0);
    this.boostDrainMult = computedStats.boostDrainMult || 1.0;
    this.moduleSpeedMult = computedStats.speedBonus || 1.0;
    this.quakeForceDropTimer = 0;

    // Apply equipped 6-module visual tiers directly (0..3)
    if (computedStats.moduleLevels) {
      this._applyModuleLevels(computedStats.moduleLevels);
    } else {
      this._applyModuleLevels({ salvo: 0, armor: 0, mining: 0, dash: 0, inhibitor: 0, cargo: 0 });
    }
    this.boostEnergy = 100;
    this.timeSinceDamage = 99;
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
    this.touchBoost = false;
    this.touchMoveX = 0;
    this.touchMoveY = 0;
    this.cursorSteerActive = false;
    this.cursorSteerX = 0;
    this.cursorSteerY = 0;
    this.miningHeld = false;
    this._mineKeyDown = false;

    this.gravityOverload = 0.0;
    this.boundaryOverload = 0.0;
    this.velocity.set(0, 0, 0);
    this.bankRoll = 0.0;

    if (this.flightDomain === 'hair_cylinder') {
      const sTheta = spawnPose?.theta ?? DARK_FOREST_CONFIG.spawnTheta;
      const sY = spawnPose?.y ?? DARK_FOREST_CONFIG.spawnY;
      const surf = sampleHairSurface(sTheta, sY);
      const dist = DARK_FOREST_CONFIG.spawnDistFromSurface;
      this.position.copy(surf.pos).addScaledVector(surf.radialOut, dist);
      this.currentAgl = dist;
      this.aglRatio = dist / DARK_FOREST_CONFIG.maxRadialDist;
      this.yaw = spawnPose?.yaw ?? DARK_FOREST_CONFIG.spawnYaw;
      this.pitch = 0.03;
    } else {
      const startX = spawnPose?.x ?? 0;
      const startZ = spawnPose?.z ?? 460;
      const groundY = this.sampleHeight(startX, startZ);
      this._aglRefGroundY = groundY;
      this.currentAgl = 11.5;
      this.aglRatio = 11.5 / this.maxAgl;
      this.position.set(startX, groundY + 11.5, startZ);
      this.yaw = spawnPose?.yaw ?? 0.0;
      this.pitch = 0.04;
    }

    this._euler.set(this.pitch, this.yaw, 0, 'YXZ');
    this._forward.set(0, 0, -1).applyEuler(this._euler).normalize();
    this._right.set(1, 0, 0).applyEuler(this._euler).normalize();
    this._camCurrentPos
      .copy(this.position)
      .addScaledVector(this._forward, -5.5)
      .addScaledVector(this._right, -0.64)
      .add(new THREE.Vector3(0, 0.36, 0));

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
      this.touchBoost = false;
      this.touchMoveX = 0;
      this.touchMoveY = 0;
      this.cursorSteerActive = false;
      this.miningHeld = false;
      this._mineKeyDown = false;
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
      this.touchBoost = false;
      this.touchMoveX = 0;
      this.touchMoveY = 0;
      this.cursorSteerActive = false;
      this.miningHeld = false;
      this._mineKeyDown = false;
      this.salvoRequested = false;
      if (document.pointerLockElement === this.domElement && document.exitPointerLock) {
        try { document.exitPointerLock(); } catch (_) {}
      }
    }
  }

  _triggerEvasiveDash() {
    this.dashCooldown = this.dashMaxCooldown || 3.2;
    this.dashInvuln = 0.50;
    this.shieldFlash = 0.85;
    this.camShake = Math.max(this.camShake, 0.24);
    this._euler.set(this.pitch, this.yaw, 0, 'YXZ');
    const fwd = new THREE.Vector3(0, 0, -1).applyEuler(this._euler).normalize();
    const right = new THREE.Vector3(1, 0, 0).applyEuler(this._euler).normalize();
    let strafe = 0;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) strafe += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) strafe -= 1;
    if (Math.abs(this.touchMoveX) > 0.25) strafe = Math.sign(this.touchMoveX);
    const dashDir = strafe !== 0 ? right.multiplyScalar(strafe) : fwd;
    this.velocity.addScaledVector(dashDir, 74);
  }

  triggerQuakeDrop(duration = 1.05, shake = 0.85) {
    this.quakeForceDropTimer = Math.max(this.quakeForceDropTimer, duration);
    this.camShake = Math.max(this.camShake, shake);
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
    this.salvoCooldown = Math.max(0, this.salvoCooldown - cdt);
    this.dashCooldown = Math.max(0, this.dashCooldown - cdt);
    this.dashInvuln = Math.max(0, this.dashInvuln - cdt);
    this.scanCooldown = Math.max(0, this.scanCooldown - cdt);
    this.scanActiveTimer = Math.max(0, this.scanActiveTimer - cdt);

    // Smooth non-PointerLock cursor steering (reticle follows cursor without holding LMB)
    if (!this.isPointerLocked && this.cursorSteerActive) {
      this.yaw -= this.cursorSteerX * 2.15 * cdt;
      this.pitch -= this.cursorSteerY * 1.55 * cdt;
      this.pitch = THREE.MathUtils.clamp(this.pitch, -0.98, 1.08);
    }

    // Animate expanding 3D sonar pulse sphere across the 3x canyon!
    if (this.scanWaveAge < this.scanWaveDur) {
      this.scanWaveAge += cdt;
      const t = Math.min(1, this.scanWaveAge / this.scanWaveDur);
      const easeOut = 1 - Math.pow(1 - t, 2.2);
      this.scanPulse.mesh.scale.setScalar(4.0 + easeOut * 620.0);
      this.scanPulse.mat.uniforms.uOpacity.value = Math.max(0, (1 - t) * 0.92);
      if (t >= 1) this.scanPulse.mesh.visible = false;
    }

    // Flight basis (direction locked directly to reticle / aim!)
    this._euler.set(this.pitch, this.yaw, 0, 'YXZ');
    this._forward.set(0, 0, -1).applyEuler(this._euler).normalize();
    this._right.set(1, 0, 0).applyEuler(this._euler).normalize();
    this._up.set(0, 1, 0);

    let fwdIn = this.touchMoveY;
    let strafeIn = this.touchMoveX;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) fwdIn += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) fwdIn -= 0.78;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) strafeIn += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) strafeIn -= 1;
    fwdIn = THREE.MathUtils.clamp(fwdIn, -1, 1);
    strafeIn = THREE.MathUtils.clamp(strafeIn, -1, 1);

    // Right Mouse Button / Touch Boost -> Heavy Reactor Overdrive Boost / Accelerate!
    const wantsBoost = this.boostHeld || this.touchBoost;
    if (wantsBoost && this.boostEnergy > 4) {
      this.isBoosting = true;
      this.boostEnergy = Math.max(0, this.boostEnergy - 22 * (this.boostDrainMult || 1.0) * cdt);
      if (Math.abs(fwdIn) < 0.12 && Math.abs(strafeIn) < 0.12) fwdIn = 1;
    } else {
      this.isBoosting = false;
      this.boostEnergy = Math.min(100, this.boostEnergy + 26 * cdt);
    }

    const hasMoveInput = Math.abs(fwdIn) > 0.04 || Math.abs(strafeIn) > 0.04;

    // Sweeping cruise speed scaled for monumental worlds (+ Sector 02 high-humidity drag factor & Dash Core!)
    const cargoFactor = (cargoRatio > 0.8 ? 0.92 : 1.0) * speedMult * (this.moduleSpeedMult || 1.0);
    const cruiseSpeed = (this.isBoosting ? 105.0 : 58.0) * cargoFactor;
    const strafeSpeed = (this.isBoosting ? 48.0 : 34.0) * cargoFactor;

    const desiredVel = new THREE.Vector3()
      .addScaledVector(this._forward, fwdIn * cruiseSpeed)
      .addScaledVector(this._right, strafeIn * strafeSpeed);

    if (tremorStrength > 0.01) {
      desiredVel.x += Math.sin(time * 5.2) * tremorStrength * 4.5;
      desiredVel.y += Math.cos(time * 4.1) * tremorStrength * 2.5;
    }

    // Environmental Quake forced landing / downward gravity slam!
    if (this.quakeForceDropTimer > 0) {
      this.quakeForceDropTimer = Math.max(0, this.quakeForceDropTimer - cdt);
      if (this.flightDomain === 'hair_cylinder') {
        const qProx = queryHairProximity(this.position.x, this.position.y, this.position.z);
        desiredVel.x -= qProx.outX * 48.0;
        desiredVel.z -= qProx.outZ * 48.0;
        desiredVel.y -= 18.0;
      } else {
        desiredVel.y = Math.min(desiredVel.y, -46.0);
      }
      this.camShake = Math.max(this.camShake, 0.38);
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

      this.velocity.lerp(desiredVel, 1.0 - Math.exp(-(hasMoveInput ? 6.4 : 9.6) * cdt));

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
            this.velocity.x -= pEnv.outX * inDot;
            this.velocity.z -= pEnv.outZ * inDot;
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

      this.velocity.lerp(desiredVel, 1.0 - Math.exp(-(hasMoveInput ? 6.4 : 9.6) * cdt));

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
          if (this.velocity.y < 0) this.velocity.y = 0;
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
      // Reticle-Aligned Chase Camera: center crosshair points straight along ship._forward!
      const backDist = this.isBoosting ? 7.8 : 6.6;
      this._camTargetPos
        .copy(this.position)
        .addScaledVector(this._forward, -backDist)
        .addScaledVector(this._right, -0.35)
        .addScaledVector(this._up, 0.68);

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
        .addScaledVector(this._forward, 80.0)
        .addScaledVector(this._up, 0.68);
      this.camera.lookAt(this._camLookAt);
    }
  }
}

/**
 * Lightweight standalone Gothic Modular Cruiser showcase for the Sortie Prep 3D Hangar.
 * Shares 100% of the in-game cruiser geometry, PBR textures, and 6-module hot-swap slots.
 */
export function createGothicCruiserShowcase(initialLevels = {}) {
  const host = {
    radarDish: null,
    strobeLights: [],
    thrusters: [],
    muzzlePoints: [],
    trailAnchors: [],
    _moduleGroups: {},
    _moduleLevels: { salvo: 0, armor: 0, mining: 0, dash: 0, inhibitor: 0, cargo: 0 },
    _shipMats: null,
    _getGothicShipMaterials: PlayerStarship.prototype._getGothicShipMaterials,
    _populateModuleSlot: PlayerStarship.prototype._populateModuleSlot,
    _applyModuleLevels: PlayerStarship.prototype._applyModuleLevels,
    _buildHeavyIndustrialCruiser: PlayerStarship.prototype._buildHeavyIndustrialCruiser,
  };

  const root = host._buildHeavyIndustrialCruiser();
  host._applyModuleLevels({
    salvo: initialLevels.salvo || 0,
    armor: initialLevels.armor || 0,
    mining: initialLevels.mining || 0,
    dash: initialLevels.dash || 0,
    inhibitor: initialLevels.inhibitor || 0,
    cargo: initialLevels.cargo || 0,
  });

  return {
    root,
    setModuleLevels(levels) {
      host._applyModuleLevels(levels || {});
    },
    update(time) {
      if (host.radarDish) host.radarDish.rotation.y = time * 1.05;
      const strobeOn = Math.sin(time * 4.5) > 0.35;
      for (const st of host.strobeLights) st.visible = strobeOn;
      for (let i = 0; i < host.thrusters.length; i++) {
        const pulse = 0.92 + 0.12 * Math.sin(time * 9.0 + i * 1.1);
        host.thrusters[i].scale.set(1, pulse, 1);
      }
    },
    dispose() {
      root.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
      });
    },
  };
}
