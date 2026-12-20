import * as THREE from 'three';
import { getIndustrialMaterials, applyWorldBoxUVs, scaleRadialUVs } from './industrialMaterials.js';
import { sampleHairSurface, queryHairProximity } from './darkForestWorld.js';

function _eUvBox(w, h, d, tile = 1.8) {
  return applyWorldBoxUVs(new THREE.BoxGeometry(w, h, d), tile);
}

function _eExtrudeXZ(pts, heightY, tile = 1.8) {
  // pts: [x, z] planform polygon extruded vertically along Y centered at 0
  const s = new THREE.Shape();
  for (let i = 0; i < pts.length; i++) {
    if (i === 0) s.moveTo(pts[i][0], pts[i][1]);
    else s.lineTo(pts[i][0], pts[i][1]);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: heightY, bevelEnabled: false });
  g.rotateX(Math.PI / 2);
  g.translate(0, heightY * 0.5, 0);
  g.computeVertexNormals();
  return applyWorldBoxUVs(g, tile);
}

function _eExtrudeYZ(pts, widthX, tile = 2.0) {
  // pts: [z, y] side profile extruded symmetrically along X
  const s = new THREE.Shape();
  for (let i = 0; i < pts.length; i++) {
    if (i === 0) s.moveTo(pts[i][0], pts[i][1]);
    else s.lineTo(pts[i][0], pts[i][1]);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: widthX, bevelEnabled: false });
  g.rotateY(-Math.PI / 2);
  g.translate(widthX * 0.5, 0, 0);
  g.computeVertexNormals();
  return applyWorldBoxUVs(g, tile);
}

function _eExtrudeXY(pts, lengthZ, tile = 2.2) {
  // pts: [x, y] cross-section extruded along Z centered at 0
  const s = new THREE.Shape();
  for (let i = 0; i < pts.length; i++) {
    if (i === 0) s.moveTo(pts[i][0], pts[i][1]);
    else s.lineTo(pts[i][0], pts[i][1]);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: lengthZ, bevelEnabled: false });
  g.translate(0, 0, -lengthZ * 0.5);
  g.computeVertexNormals();
  return applyWorldBoxUVs(g, tile);
}

function _eMesh(geo, mat, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1]) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(pos[0], pos[1], pos[2]);
  m.rotation.set(rot[0], rot[1], rot[2]);
  m.scale.set(scale[0], scale[1], scale[2]);
  return m;
}

/**
 * Heavy-Industrial Roguelike Alien Fleet AI, Multi-Mod Weapons, Homing Micro-Missiles,
 * Chain-Arc Lightning, Point-Defense Turret & Dynamic Reinforcements:
 * - 4 distinct enemy classes:
 *   1. 拾荒無人艇 (drone) — outer ridge pirate gunboat
 *   2. 遺骸寄生無人機 (swarmer) — fast agile flanker nesting inside trapped planets & leviathan skeletons!
 *   3. 非法採汗護衛艦 (frigate) — twin-prong sweat-siphon barge
 *   4. 暗核掠奪巡洋艦 (cruiser) — elite capital dreadnought patrolling the Northern Monoliths
 * - Plus per-run randomized Elite Landmark Guardians (drop extra XP + guaranteed Relic Core / high loot!)
 */
export class AlienFleetManager {
  constructor(worldScene, sampleHeight) {
    this.worldScene = worldScene;
    this.sampleHeight = sampleHeight;

    this.root = new THREE.Group();
    this.root.name = 'Alien_Pirate_Fleet';
    this.worldScene.add(this.root);

    this.enemies = [];
    this.bolts = [];
    this.missiles = [];
    this.explosions = [];
    this.arcs = [];
    this.sectorMode = 'sector_01';

    this._playerBoltGeo = new THREE.CylinderGeometry(0.065, 0.065, 2.7, 6);
    this._playerBoltGeo.rotateX(Math.PI / 2);
    this._playerBoltMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(2.15, 1.28, 0.36),
    });
    this._critBoltMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(2.45, 0.85, 0.25),
    });
    this._pdBoltMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(0.45, 1.85, 1.75),
    });

    this._enemyBoltGeo = new THREE.CylinderGeometry(0.085, 0.085, 2.2, 6);
    this._enemyBoltGeo.rotateX(Math.PI / 2);
    this._enemyBoltMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(2.05, 0.34, 0.24),
    });

    this._missileBodyGeo = new THREE.ConeGeometry(0.16, 1.35, 6);
    this._missileBodyGeo.rotateX(Math.PI / 2);
    this._missileMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(0.55, 1.85, 1.70),
    });
  }

  _buildEnemyMesh(kind, isElite = false) {
    const mats = getIndustrialMaterials();
    const grp = new THREE.Group();
    const glowCol = isElite ? new THREE.Color(1.45, 0.48, 1.85) : new THREE.Color(1.75, 0.36, 0.22);
    const engineGlow = new THREE.MeshBasicMaterial({ color: glowCol });
    const tankGlow = new THREE.MeshBasicMaterial({
      color: isElite ? new THREE.Color(1.15, 0.48, 1.65) : new THREE.Color(1.45, 0.88, 0.28),
    });

    if (kind === 'swarmer') {
      // 1. SWARMER (~224 tris): Angular biomechanical insectoid hunter wedge (enemyChitinBio)
      const carapace = _eExtrudeXZ([
        [0.0, -2.05], [1.08, -0.35], [0.86, 1.15], [0.0, 1.65], [-0.86, 1.15], [-1.08, -0.35],
      ], 0.58, 1.6);
      grp.add(_eMesh(carapace, mats.enemyChitinBio, [0, 0.06, 0]));
      grp.add(_eMesh(_eUvBox(0.84, 0.34, 2.35, 1.5), mats.darkIron, [0, -0.26, 0.10]));
      grp.add(_eMesh(_eUvBox(0.32, 0.28, 2.10, 1.4), mats.enemyChitinBio, [0, 0.42, 0.22]));

      for (const s of [-1, 1]) {
        // Swept chitin hunter scythe blades
        const blade = _eExtrudeXZ([
          [s * 0.72, -0.45], [s * 2.55, 0.65], [s * 2.20, 1.25], [s * 0.68, 0.80],
        ], 0.14, 1.5);
        grp.add(_eMesh(blade, mats.enemyChitinBio, [0, 0.02, 0], [0, 0, s * 0.14]));
        // Forward curved bio-mandibles
        grp.add(_eMesh(new THREE.ConeGeometry(0.18, 0.92, 4), mats.darkIron, [s * 0.46, -0.06, -2.18], [-Math.PI / 2, 0, s * 0.22]));
        // Dorsal chitin rib ridge & rear stabilizer fin
        grp.add(_eMesh(_eUvBox(0.16, 0.22, 1.45, 1.4), mats.darkIron, [s * 0.58, 0.30, 0.25], [0, 0, -s * 0.28]));
        grp.add(_eMesh(_eUvBox(0.10, 0.52, 0.82, 1.4), mats.enemyChitinBio, [s * 0.68, 0.28, 1.25], [0.22, 0, -s * 0.35]));
      }
      // Glowing cyclops optic + flanking slit eyes + rear bio-thruster vent
      grp.add(_eMesh(new THREE.OctahedronGeometry(0.28, 0), engineGlow, [0, 0.12, -1.92]));
      grp.add(_eMesh(new THREE.BoxGeometry(0.76, 0.10, 0.12), engineGlow, [0, 0.22, -1.68]));
      grp.add(_eMesh(new THREE.CylinderGeometry(0.30, 0.22, 0.46, 6), mats.darkIron, [0, -0.04, 1.72], [Math.PI / 2, 0, 0]));
      grp.add(_eMesh(new THREE.CircleGeometry(0.24, 6), engineGlow, [0, -0.04, 1.96]));
    } else if (kind === 'drone') {
      // 2. DRONE (~376 tris): Brutalist pirate gunboat (enemyPirateHull + twin outriggers + slung fuel tanks)
      const hullProf = [
        [-2.05, 0.32], [-1.85, -0.52], [1.75, -0.56], [2.00, -0.15], [1.85, 0.62], [-1.25, 0.64],
      ];
      grp.add(_eMesh(_eExtrudeYZ(hullProf, 1.85, 1.8), mats.enemyPirateHull));
      grp.add(_eMesh(_eUvBox(1.25, 0.34, 2.25, 1.6), mats.darkIron, [0, 0.72, 0.35]));
      grp.add(_eMesh(_eUvBox(2.05, 0.18, 0.58, 1.6), mats.darkIron, [0, 0.48, -1.68]));
      // Glowing crimson visor slit
      grp.add(_eMesh(new THREE.BoxGeometry(1.16, 0.18, 0.14), engineGlow, [0, 0.24, -1.96]));

      for (const s of [-1, 1]) {
        // Armored outrigger wing spar + outer weapon pod + forward autocannon barrel
        grp.add(_eMesh(_eUvBox(1.45, 0.20, 1.35, 1.6), mats.darkIron, [s * 1.55, 0.08, 0.25], [0, 0, -s * 0.12]));
        grp.add(_eMesh(_eUvBox(0.58, 0.54, 2.15, 1.6), mats.enemyPirateHull, [s * 2.28, -0.04, 0.05]));
        grp.add(_eMesh(new THREE.CylinderGeometry(0.08, 0.10, 1.35, 6), mats.darkIron, [s * 2.28, -0.04, -1.55], [Math.PI / 2, 0, 0]));
        // Slung pressurized amber fuel tank (gothicShipTanks) + iron clamps
        const tankGeo = scaleRadialUVs(new THREE.CylinderGeometry(0.32, 0.32, 2.05, 8), 0.32, 2.05, 1.2);
        grp.add(_eMesh(tankGeo, mats.gothicShipTanks, [s * 1.38, -0.34, 0.20], [Math.PI / 2, 0, 0]));
        grp.add(_eMesh(_eUvBox(0.72, 0.14, 0.22, 1.4), mats.darkIron, [s * 1.38, -0.34, -0.42]));
        grp.add(_eMesh(_eUvBox(0.72, 0.14, 0.22, 1.4), mats.darkIron, [s * 1.38, -0.34,  0.82]));
        // Dorsal copper fuel conduit
        grp.add(_eMesh(new THREE.CylinderGeometry(0.07, 0.07, 2.45, 6), mats.copperPipe, [s * 0.78, 0.68, 0.25], [Math.PI / 2, 0, 0]));
        // Twin stern exhaust nozzles
        grp.add(_eMesh(new THREE.CylinderGeometry(0.28, 0.36, 0.62, 8), mats.darkIron, [s * 0.56, 0.02, 2.20], [-Math.PI / 2, 0, 0]));
        grp.add(_eMesh(new THREE.CircleGeometry(0.30, 8), engineGlow, [s * 0.56, 0.02, 2.52]));
      }
    } else if (kind === 'frigate') {
      // 3. FRIGATE (~704 tris): Asymmetric twin-prong sweat-siphon barge (enemyPirateHull + gothicShipTanks)
      const hullSec = [
        [-1.55, 0.78], [1.55, 0.78], [1.78, 0.12], [1.55, -0.72],
        [0.92, -1.05], [-0.92, -1.05], [-1.55, -0.72], [-1.78, 0.12],
      ];
      grp.add(_eMesh(_eExtrudeXY(hullSec, 6.8, 2.4), mats.enemyPirateHull, [0, 0, 0.25]));
      grp.add(_eMesh(_eUvBox(1.15, 0.55, 5.4, 2.0), mats.darkIron, [0, -1.18, 0.45]));
      for (const rz of [-2.4, 0.2, 2.7]) {
        grp.add(_eMesh(_eUvBox(3.76, 0.26, 0.32, 1.8), mats.darkIron, [0, 0.84, rz]));
      }

      // Asymmetric port-offset brutalist bridge tower + comms mast
      grp.add(_eMesh(_eUvBox(1.65, 1.38, 2.35, 2.0), mats.enemyPirateHull, [-0.88, 1.48, 1.55]));
      grp.add(_eMesh(_eUvBox(2.05, 0.48, 1.45, 1.8), mats.darkIron, [-0.88, 2.32, 1.35]));
      grp.add(_eMesh(new THREE.BoxGeometry(1.55, 0.18, 0.12), engineGlow, [-0.88, 2.30, 0.60]));
      grp.add(_eMesh(new THREE.CylinderGeometry(0.06, 0.10, 1.45, 6), mats.darkIron, [-1.35, 3.15, 1.65]));

      // Starboard dorsal siphon condenser pipes & manifold
      grp.add(_eMesh(_eUvBox(1.05, 0.58, 2.65, 1.8), mats.darkIron, [0.92, 1.08, 0.85]));
      grp.add(_eMesh(new THREE.CylinderGeometry(0.18, 0.18, 3.65, 6), mats.copperPipe, [0.92, 1.44, 0.25], [Math.PI / 2, 0, 0]));

      // Twin massive forward sweat-siphon mandibles + glowing flank siphon tanks
      const prongProf = [
        [-5.35, 0.28], [-5.10, -0.58], [-1.35, -0.78], [-1.35, 0.65], [-4.55, 0.55],
      ];
      for (const s of [-1, 1]) {
        grp.add(_eMesh(_eExtrudeYZ(prongProf, 0.88, 2.0), mats.enemyPirateHull, [s * 2.05, -0.06, 0]));
        grp.add(_eMesh(_eUvBox(1.04, 0.96, 0.42, 1.6), mats.darkIron, [s * 2.05, -0.10, -5.32]));
        // Glowing siphon collector emitter ring between the prong tips
        grp.add(_eMesh(new THREE.BoxGeometry(0.14, 0.56, 2.45), tankGlow, [s * 1.56, -0.12, -3.85]));
        // Glowing flank pressurized sweat tanks (gothicShipTanks + iron rails + copper siphon pipe)
        const flankTank = scaleRadialUVs(new THREE.CylinderGeometry(0.56, 0.56, 3.85, 8), 0.56, 3.85, 1.6);
        grp.add(_eMesh(flankTank, mats.gothicShipTanks, [s * 2.18, -0.15, 0.85], [Math.PI / 2, 0, 0]));
        grp.add(_eMesh(_eUvBox(0.24, 1.25, 4.05, 1.8), mats.darkIron, [s * 2.70, -0.15, 0.85]));
        grp.add(_eMesh(new THREE.BoxGeometry(0.08, 0.20, 3.45), tankGlow, [s * 2.84, -0.15, 0.85]));
        grp.add(_eMesh(new THREE.CylinderGeometry(0.16, 0.16, 5.4, 6), mats.copperPipe, [s * 1.78, 0.72, -0.35], [Math.PI / 2, 0, 0]));
      }

      // Stern engine block + 4 clustered exhaust bells
      grp.add(_eMesh(_eUvBox(3.15, 1.68, 1.25, 2.0), mats.darkIron, [0, 0.0, 3.65]));
      for (const nx of [-1.05, 1.05]) {
        for (const ny of [-0.42, 0.44]) {
          grp.add(_eMesh(new THREE.CylinderGeometry(0.34, 0.46, 0.78, 8), mats.darkIron, [nx, ny, 4.55], [-Math.PI / 2, 0, 0]));
          grp.add(_eMesh(new THREE.CylinderGeometry(0.42, 0.42, 0.16, 8), mats.copperPipe, [nx, ny, 4.24], [Math.PI / 2, 0, 0]));
          grp.add(_eMesh(new THREE.CircleGeometry(0.38, 8), engineGlow, [nx, ny, 4.95]));
        }
      }
    } else {
      // 4. CRUISER (~1,384 tris): Elite Dark-Core Pirate Dreadnought (enemyPirateHull + enemyChitinBio trim + caged dark-core)
      const dreadSec = [
        [-2.85, 1.48], [2.85, 1.48], [3.35, 0.25], [2.95, -1.35],
        [1.65, -2.05], [-1.65, -2.05], [-2.95, -1.35], [-3.35, 0.25],
      ];
      grp.add(_eMesh(_eExtrudeXY(dreadSec, 13.8, 3.2), mats.enemyPirateHull, [0, 0, 0.2]));
      grp.add(_eMesh(_eUvBox(2.45, 1.15, 10.6, 2.6), mats.darkIron, [0, -2.25, 0.4]));
      for (const rz of [-4.8, -1.4, 2.2, 5.4]) {
        grp.add(_eMesh(_eUvBox(6.95, 0.45, 0.55, 2.4), mats.darkIron, [0, 1.56, rz]));
        grp.add(_eMesh(_eUvBox(3.85, 0.42, 0.55, 2.2), mats.copperPipe, [0, -2.18, rz]));
      }

      // Horned brutalist prow ram with twin jagged enemyChitinBio armored prow tusks
      const bowProf = [
        [-11.8, 1.25], [-10.8, -0.55], [-9.9, -2.35], [-6.4, -1.95], [-6.4, 1.45],
      ];
      grp.add(_eMesh(_eExtrudeYZ(bowProf, 4.35, 2.8), mats.enemyPirateHull));
      grp.add(_eMesh(_eUvBox(1.15, 3.25, 2.65, 2.2), mats.enemyChitinBio, [0, -0.45, -10.8]));
      for (const s of [-1, 1]) {
        // Jagged horned prow tusks (enemyChitinBio)
        const horn = _eExtrudeYZ([[-13.4, 1.65], [-12.2, -0.95], [-8.8, -0.85], [-9.2, 1.35]], 0.92, 2.2);
        grp.add(_eMesh(horn, mats.enemyChitinBio, [s * 2.55, 0.15, 0], [0, s * 0.12, -s * 0.14]));
        grp.add(_eMesh(new THREE.BoxGeometry(0.18, 1.55, 0.24), engineGlow, [s * 2.92, 0.15, -12.6]));
        // Broadside armored weapon & pressurized tank blisters
        grp.add(_eMesh(_eUvBox(2.65, 1.45, 8.8, 2.6), mats.enemyChitinBio, [s * 4.45, -0.15, 0.45], [0, 0, -s * 0.12]));
        grp.add(_eMesh(_eUvBox(1.15, 1.55, 5.8, 2.2), mats.gothicShipTanks, [s * 5.82, -0.15, 0.45]));
        grp.add(_eMesh(_eUvBox(1.32, 0.24, 6.1, 2.0), mats.darkIron, [s * 5.82,  0.68, 0.45]));
        grp.add(_eMesh(_eUvBox(1.32, 0.24, 6.1, 2.0), mats.darkIron, [s * 5.82, -0.98, 0.45]));
        // Longitudinal copper propellant conduits
        grp.add(_eMesh(new THREE.CylinderGeometry(0.32, 0.32, 12.2, 6), mats.copperPipe, [s * 3.35, 1.42, -0.35], [Math.PI / 2, 0, 0]));
        // 2 Broadside dual-barrel heavy turret emplacements per flank
        for (const tz of [-3.4, 1.6]) {
          grp.add(_eMesh(_eUvBox(1.15, 0.65, 1.25, 1.8), mats.darkIron, [s * 4.25, 0.82, tz]));
          grp.add(_eMesh(new THREE.CylinderGeometry(0.14, 0.16, 2.15, 6), mats.darkIron, [s * 4.25, 0.86, tz - 1.35], [Math.PI / 2, 0, 0]));
        }
      }

      // Towering asymmetric dorsal brutalist citadel superstructure
      grp.add(_eMesh(_eUvBox(3.45, 2.55, 4.65, 2.6), mats.enemyPirateHull, [0.55, 2.68, 3.35]));
      grp.add(_eMesh(_eUvBox(4.25, 1.15, 2.65, 2.4), mats.enemyChitinBio,  [0.55, 4.25, 3.05]));
      grp.add(_eMesh(_eUvBox(2.25, 1.35, 2.15, 2.2), mats.darkIron,        [0.55, 5.35, 3.45]));
      grp.add(_eMesh(new THREE.BoxGeometry(3.55, 0.34, 0.22), engineGlow,  [0.55, 4.25, 1.68]));
      for (const s of [-1, 1]) {
        grp.add(_eMesh(_eUvBox(0.65, 2.25, 1.85, 2.0), mats.darkIron, [0.55 + s * 2.15, 2.85, 3.45]));
      }

      // Caged glowing Dark-Core Reactor Orb nestled mid-dorsal
      const darkCoreMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.38, 0.34, 1.95) });
      grp.add(_eMesh(new THREE.OctahedronGeometry(1.72, 1), darkCoreMat, [-0.45, 2.65, -2.55]));
      grp.add(_eMesh(new THREE.TorusGeometry(2.28, 0.16, 4, 14), mats.darkIron, [-0.45, 2.65, -2.55], [0.55, 0.35, 0]));
      grp.add(_eMesh(new THREE.TorusGeometry(2.28, 0.14, 4, 14), mats.copperPipe, [-0.45, 2.65, -2.55], [-0.55, -0.35, 0.6]));
      for (let c = 0; c < 4; c++) {
        const a = (c * Math.PI) / 2 + Math.PI / 4;
        grp.add(_eMesh(_eUvBox(0.38, 2.15, 0.44, 1.8), mats.enemyChitinBio, [
          -0.45 + Math.cos(a) * 2.32, 2.15, -2.55 + Math.sin(a) * 2.32,
        ], [0, -a, 0.22]));
      }

      // 4 Heavy Armored Stern Engine Nacelles + Exhaust Bells
      grp.add(_eMesh(_eUvBox(6.25, 2.65, 2.25, 2.6), mats.darkIron, [0, 0.0, 6.95]));
      for (const s of [-1, 1]) {
        grp.add(_eMesh(_eUvBox(2.25, 0.38, 2.85, 2.0), mats.darkIron, [s * 4.25, 0.0, 6.25]));
        for (const vy of [-1, 1]) {
          const nx = s * (vy > 0 ? 4.85 : 2.35);
          const ny = vy * 1.15;
          grp.add(_eMesh(_eUvBox(1.55, 1.38, 3.65, 2.2), mats.enemyPirateHull, [nx, ny, 6.65]));
          grp.add(_eMesh(_eUvBox(1.85, 0.22, 2.45, 2.0), mats.enemyChitinBio, [nx + s * 0.45, ny + vy * 0.65, 6.95], [0, 0, s * vy * 0.38]));
          grp.add(_eMesh(new THREE.CylinderGeometry(0.58, 0.78, 1.25, 8), mats.darkIron, [nx, ny, 8.95], [-Math.PI / 2, 0, 0]));
          grp.add(_eMesh(new THREE.CircleGeometry(0.68, 8), darkCoreMat, [nx, ny, 9.59]));
        }
      }
    }

    if (isElite && kind !== 'cruiser') {
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(kind === 'frigate' ? 3.8 : 2.1, 0.14, 6, 18),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(1.55, 0.62, 1.95) })
      );
      halo.rotation.x = Math.PI / 2;
      halo.position.y = kind === 'frigate' ? 1.8 : 1.0;
      grp.add(halo);
    }

    return grp;
  }

  _spawnEnemy(kind, x, z, isElite = false, exactY = null) {
    const cfgMap = {
      swarmer: {
        name: '遺骸寄生無人機',
        maxHp: 28,
        maxShield: 10,
        speed: 23.0,
        fireInterval: 1.05,
        boltDmg: 6,
        hitRadius: 2.7,
        aggroRange: 58,
        awarenessOnKill: 3,
        xp: 24,
        metalOnKill: 2,
        drops: [{ type: 'scrap', amount: 1 }, { type: 'keratin', amount: 1 }],
      },
      drone: {
        name: '拾荒無人艇',
        maxHp: 38,
        maxShield: 0,
        speed: 17.5,
        fireInterval: 1.35,
        boltDmg: 7,
        hitRadius: 2.9,
        aggroRange: 56,
        awarenessOnKill: 4,
        xp: 26,
        metalOnKill: 2,
        drops: [{ type: 'scrap', amount: 1 }, { type: 'keratin', amount: 1 }],
      },
      frigate: {
        name: '非法採汗護衛艦',
        maxHp: 135,
        maxShield: 50,
        speed: 12.5,
        fireInterval: 1.02,
        boltDmg: 11,
        hitRadius: 4.5,
        aggroRange: 78,
        awarenessOnKill: 7,
        xp: 52,
        metalOnKill: 4,
        drops: [{ type: 'scrap', amount: 2 }, { type: 'sweat', amount: 2 }],
      },
      cruiser: {
        name: '暗核掠奪巡洋艦 (菁英)',
        maxHp: 390,
        maxShield: 160,
        speed: 8.5,
        fireInterval: 0.78,
        boltDmg: 15,
        hitRadius: 7.5,
        aggroRange: 96,
        awarenessOnKill: 15,
        xp: 125,
        metalOnKill: 10,
        drops: [{ type: 'scrap', amount: 4 }, { type: 'darkCore', amount: 2 }],
      },
    };
    const cfg = cfgMap[kind];
    const hpScale = isElite && kind !== 'cruiser' ? 1.65 : 1.0;
    const alt = kind === 'cruiser' ? 28 : (kind === 'frigate' ? 17 : 13);
    const spawnY = exactY !== null ? exactY : (this.sampleHeight(x, z) + alt);
    const mesh = this._buildEnemyMesh(kind, isElite);
    const baseScale = kind === 'cruiser' ? 0.32 : (kind === 'frigate' ? 0.22 : (kind === 'swarmer' ? 0.21 : 0.20));
    mesh.scale.setScalar(baseScale * (isElite && kind !== 'cruiser' ? 1.22 : 1.0));
    mesh.position.set(x, spawnY, z);
    this.root.add(mesh);

    let drops = cfg.drops;
    if (this.sectorMode === 'sector_02') {
      drops =
        kind === 'cruiser'
          ? [{ type: 'scrap', amount: 4 }, { type: 'condensate', amount: 2 }]
          : kind === 'frigate'
          ? [{ type: 'scrap', amount: 2 }, { type: 'sebum', amount: 2 }]
          : [{ type: 'scrap', amount: 1 }, { type: 'sebum', amount: 1 }];
    }
    if (isElite && kind !== 'cruiser') {
      drops = [...drops, { type: 'scrap', amount: 2 }];
    }

    const enemy = {
      id: `${kind}_${Math.random().toString(36).slice(2, 7)}`,
      kind,
      isElite: isElite || kind === 'cruiser',
      name: isElite && kind !== 'cruiser' ? `★ ${cfg.name} [菁英]` : cfg.name,
      mesh,
      homePos: new THREE.Vector3(x, spawnY, z),
      position: mesh.position,
      hp: Math.round(cfg.maxHp * hpScale),
      maxHp: Math.round(cfg.maxHp * hpScale),
      shield: Math.round((cfg.maxShield + (isElite ? 28 : 0)) * hpScale),
      maxShield: Math.round((cfg.maxShield + (isElite ? 28 : 0)) * hpScale),
      speed: cfg.speed,
      fireInterval: cfg.fireInterval,
      fireTimer: Math.random() * cfg.fireInterval,
      boltDmg: cfg.boltDmg,
      hitRadius: cfg.hitRadius,
      aggroRange: cfg.aggroRange,
      awarenessOnKill: cfg.awarenessOnKill,
      xp: Math.round(cfg.xp * (isElite ? 1.6 : 1.0)),
      metalOnKill: cfg.metalOnKill + (isElite && kind !== 'cruiser' ? 2 : 0),
      drops,
      orbitPhase: Math.random() * Math.PI * 2,
      orbitSign: Math.random() < 0.5 ? 1 : -1,
      dead: false,
    };
    this.enemies.push(enemy);
    return enemy;
  }

  resetForSortie(landmarks = [], sectorMode = 'sector_01', enemyMult = 1.0) {
    for (const e of this.enemies) this.root.remove(e.mesh);
    for (const b of this.bolts) this.root.remove(b.mesh);
    for (const m of this.missiles) this.root.remove(m.mesh);
    for (const ex of this.explosions) this.root.remove(ex.group);
    for (const a of this.arcs) this.root.remove(a.line);
    this.enemies = [];
    this.bolts = [];
    this.missiles = [];
    this.explosions = [];
    this.arcs = [];
    this.sectorMode = sectorMode;

    if (sectorMode === 'sector_02') {
      // SECTOR 02 — Dark Forest Ambush Fleet patrolling 360° around the colossal vertical hair shaft!
      const patrolSlots = [
        { kind: 'drone',   theta: Math.PI * 1.08, y: 45,   dist: 34, elite: false },
        { kind: 'drone',   theta: Math.PI * 0.58, y: -55,  dist: 38, elite: false },
        { kind: 'drone',   theta: Math.PI * 0.25, y: 95,   dist: 36, elite: false },
        { kind: 'drone',   theta: -Math.PI * 0.12, y: -115, dist: 38, elite: false },
        { kind: 'drone',   theta: -Math.PI * 0.52, y: 145,  dist: 34, elite: false },
        { kind: 'drone',   theta: -Math.PI * 0.88, y: -175, dist: 36, elite: false },
        { kind: 'frigate', theta: Math.PI * 0.36, y: 165,  dist: 42, elite: false },
        { kind: 'frigate', theta: -Math.PI * 0.28, y: -60,  dist: 42, elite: false },
        { kind: 'frigate', theta: -Math.PI * 0.72, y: 80,   dist: 44, elite: false },
        { kind: 'frigate', theta: Math.PI * 1.26, y: -180, dist: 42, elite: false },
      ];
      for (const p of patrolSlots) {
        const s = sampleHairSurface(p.theta, p.y);
        const pos = s.pos.clone().addScaledVector(s.radialOut, p.dist);
        this._spawnEnemy(p.kind, pos.x, pos.z, p.elite, pos.y);
      }
      if (enemyMult > 1.05) {
        const extra = Math.max(1, Math.round((enemyMult - 1.0) * 10));
        for (let i = 0; i < extra; i++) {
          const th = Math.random() * Math.PI * 2;
          const yy = -160 + Math.random() * 320;
          const s = sampleHairSurface(th, yy);
          const pos = s.pos.clone().addScaledVector(s.radialOut, 34 + Math.random() * 10);
          this._spawnEnemy(i % 3 === 0 ? 'frigate' : 'drone', pos.x, pos.z, false, pos.y);
        }
      }

      // Clinging Landmark Guardians perched right around planetary wrecks & outposts
      for (const lm of landmarks) {
        const prox = queryHairProximity(lm.center.x, lm.center.y, lm.center.z);
        const isHot = Boolean(lm.hotMod);
        const s1 = sampleHairSurface(prox.theta + 0.09, THREE.MathUtils.clamp(lm.center.y + 16, -310, 310));
        const p1 = s1.pos.clone().addScaledVector(s1.radialOut, 30);
        this._spawnEnemy('swarmer', p1.x, p1.z, false, p1.y);
        if (isHot) {
          const s2 = sampleHairSurface(prox.theta - 0.08, THREE.MathUtils.clamp(lm.center.y - 12, -310, 310));
          const p2 = s2.pos.clone().addScaledVector(s2.radialOut, 38);
          this._spawnEnemy('frigate', p2.x, p2.z, true, p2.y);
        } else if (Math.random() < 0.75) {
          const s2 = sampleHairSurface(prox.theta - 0.10, THREE.MathUtils.clamp(lm.center.y - 18, -310, 310));
          const p2 = s2.pos.clone().addScaledVector(s2.radialOut, 34);
          this._spawnEnemy('swarmer', p2.x, p2.z, Math.random() < 0.35, p2.y);
        }
      }

      // Upper Canopy Dark-Energy Pirate Dreadnought patrolling the far side of the hair shaft!
      const bossS = sampleHairSurface(-Math.PI * 0.44, 185);
      const bossP = bossS.pos.clone().addScaledVector(bossS.radialOut, 48);
      this._spawnEnemy('cruiser', bossP.x, bossP.z, true, bossP.y);
      return;
    }

    // Outer & canyon pirate gunboats distributed evenly across the entire reachable flight zone!
    this._spawnEnemy('drone', -340, 345);
    this._spawnEnemy('drone', 355, 315);
    this._spawnEnemy('drone', -145, 160);
    this._spawnEnemy('drone', 520, 45);
    this._spawnEnemy('drone', -535, -65);
    this._spawnEnemy('drone', 240, -210);
    this._spawnEnemy('drone', -365, -545);
    this._spawnEnemy('drone', 425, -585);

    // Landmark Relic Swarmers & Elite Guardians nested right around trapped planets & leviathan ribs!
    for (const lm of landmarks) {
      const c = lm.center;
      const isHot = Boolean(lm.hotMod);
      this._spawnEnemy('swarmer', c.x + (Math.random() - 0.5) * 36, c.z + (Math.random() - 0.5) * 36, false);
      if (isHot) {
        this._spawnEnemy('frigate', c.x + (Math.random() - 0.5) * 28, c.z + (Math.random() - 0.5) * 28, true);
      } else if (Math.random() < 0.72) {
        this._spawnEnemy('swarmer', c.x + (Math.random() - 0.5) * 40, c.z + (Math.random() - 0.5) * 40, Math.random() < 0.35);
      }
    }

    // Illegal Sweat-Siphon Frigates spread across West, East, Central & Deep North sectors
    this._spawnEnemy('frigate', -420, 95);
    this._spawnEnemy('frigate', 435, -95);
    this._spawnEnemy('frigate', -95, -320);
    this._spawnEnemy('frigate', 260, -640);

    // Colossal Black-Core Pirate Dreadnought patrolling the Deep Northern Monoliths
    this._spawnEnemy('cruiser', 24, -670, true);

    if (enemyMult > 1.05) {
      const extra = Math.max(1, Math.round((enemyMult - 1.0) * 12));
      for (let i = 0; i < extra; i++) {
        const ex = -460 + Math.random() * 920;
        const ez = -580 + Math.random() * 880;
        this._spawnEnemy(i % 3 === 0 ? 'frigate' : 'drone', ex, ez, false);
      }
    }
  }

  applyGlobalQuakeDamage(dmg = 24) {
    let kills = 0;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (!e || e.dead || e.hp <= 0) continue;
      e.hitFlash = 0.55;
      const shdAbsorb = Math.min(e.shield || 0, dmg);
      e.shield = Math.max(0, (e.shield || 0) - shdAbsorb);
      const overflow = dmg - shdAbsorb;
      if (overflow > 0) e.hp = Math.max(0, e.hp - overflow);
      if (e.hp <= 0) {
        e.dead = true;
        this.spawnExplosion(e.position, e.kind === 'cruiser', e.isElite ? 0xb47aff : 0xff7b4d);
        this.root.remove(e.mesh);
        this.enemies.splice(i, 1);
        kills++;
      }
    }
    return kills;
  }

  spawnReinforcementSquad(shipPos) {
    const spawned = [];
    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2 + Math.random() * 0.6;
      const dist = 65 + Math.random() * 28;
      let x, z, y = null;
      if (this.sectorMode === 'sector_02') {
        const prox = queryHairProximity(shipPos.x, shipPos.y, shipPos.z);
        const th = prox.theta + (i - 1) * 0.24;
        y = THREE.MathUtils.clamp(shipPos.y + (Math.random() - 0.5) * 60, -300, 300);
        const s = sampleHairSurface(th, y);
        const p = s.pos.clone().addScaledVector(s.radialOut, 38 + Math.random() * 20);
        x = p.x; z = p.z; y = p.y;
      } else {
        x = THREE.MathUtils.clamp(shipPos.x + Math.cos(ang) * dist, -680, 680);
        z = THREE.MathUtils.clamp(shipPos.z + Math.sin(ang) * dist, -740, 480);
      }
      const kind = i === 0 ? 'frigate' : 'swarmer';
      const e = this._spawnEnemy(kind, x, z, i === 0, y);
      this.spawnExplosion(e.position, false, this.sectorMode === 'sector_02' ? '#6ee7e7' : '#b47fe8');
      spawned.push(e);
    }
    return spawned;
  }

  setVisible(vis) {
    this.root.visible = Boolean(vis);
  }

  _findAimAssistedDir(aimOrigin, aimDir) {
    let targetDir = aimDir.clone();
    let bestAlign = 0.94;
    for (const e of this.enemies) {
      if (e.dead) continue;
      const toE = e.position.clone().sub(aimOrigin);
      const dist = toE.length();
      if (dist > 155) continue;
      const align = toE.normalize().dot(aimDir);
      if (align > bestAlign) {
        bestAlign = align;
        targetDir = toE;
      }
    }
    return targetDir;
  }

  firePlayerVolley(muzzlePositions, aimOrigin, aimDir, damagePerBolt, mods) {
    const baseDir = this._findAimAssistedDir(aimOrigin, aimDir);
    const up = new THREE.Vector3(0, 1, 0);
    const right = new THREE.Vector3().crossVectors(baseDir, up).normalize();
    const speed = 160 * (mods ? mods.boltSpeedMult : 1.0);
    const pierce = mods ? mods.pierceCount : 0;
    const spread = mods ? mods.spreadLevel : 0;

    // Angles for main + roguelike spread extra barrels
    const angleOffsets = [0];
    if (spread >= 1) angleOffsets.push(-0.075, 0.075);
    if (spread >= 2) angleOffsets.push(-0.145, 0.145);

    for (const ang of angleOffsets) {
      const dir = baseDir.clone().addScaledVector(right, ang).normalize();
      const positions = ang === 0 ? muzzlePositions : [muzzlePositions[ang < 0 ? 0 : 1]];
      for (const pos of positions) {
        const isCrit = Math.random() < (mods ? mods.critChance : 0.08);
        const dmg = damagePerBolt * (mods ? mods.damageMult : 1.0) * (isCrit ? (mods ? mods.critMult : 1.85) : 1.0);
        const mesh = new THREE.Mesh(this._playerBoltGeo, isCrit ? this._critBoltMat : this._playerBoltMat);
        mesh.position.copy(pos);
        mesh.lookAt(pos.clone().add(dir));
        if (isCrit) mesh.scale.set(1.35, 1.35, 1.3);
        this.root.add(mesh);
        this.bolts.push({
          isPlayer: true,
          isCrit,
          mesh,
          vel: dir.clone().multiplyScalar(speed),
          damage: dmg,
          pierceLeft: pierce,
          hitIds: new Set(),
          splashRadius: mods ? mods.splashRadius : 0,
          splashDmgRatio: mods ? mods.splashDmgRatio : 0,
          chainChance: mods ? mods.chainChance : 0,
          chainJumps: mods ? mods.chainJumps : 0,
          life: 1.4,
        });
      }
    }
  }

  firePointDefenseTurret(shipPos, dmg, mods) {
    let nearest = null;
    let bestD = 84;
    for (const e of this.enemies) {
      if (e.dead) continue;
      const d = shipPos.distanceTo(e.position);
      if (d < bestD) {
        bestD = d;
        nearest = e;
      }
    }
    if (!nearest) return false;
    const origin = shipPos.clone().add(new THREE.Vector3(0, 1.4, 0));
    const dir = nearest.position.clone().sub(origin).normalize();
    const mesh = new THREE.Mesh(this._playerBoltGeo, this._pdBoltMat);
    mesh.position.copy(origin);
    mesh.lookAt(origin.clone().add(dir));
    this.root.add(mesh);
    this.bolts.push({
      isPlayer: true,
      isCrit: false,
      mesh,
      vel: dir.multiplyScalar(195),
      damage: dmg,
      pierceLeft: 0,
      hitIds: new Set(),
      splashRadius: 0,
      splashDmgRatio: 0,
      chainChance: mods ? mods.chainChance * 0.5 : 0,
      chainJumps: 1,
      life: 0.85,
    });
    return true;
  }

  fireHomingMissiles(shipPos, forwardDir, count, damagePerMissile, preferredTarget = null) {
    const liveEnemies = this.enemies
      .filter((e) => !e.dead && e.position.distanceTo(shipPos) < 185)
      .sort((a, b) => a.position.distanceTo(shipPos) - b.position.distanceTo(shipPos));

    const right = new THREE.Vector3().crossVectors(forwardDir, new THREE.Vector3(0, 1, 0)).normalize();
    const up = new THREE.Vector3(0, 1, 0);

    for (let i = 0; i < count; i++) {
      let target = preferredTarget && !preferredTarget.dead ? preferredTarget : null;
      if (!target && liveEnemies.length > 0) {
        target = liveEnemies[i % liveEnemies.length];
      } else if (liveEnemies.length > 1 && i > 0) {
        target = liveEnemies[i % liveEnemies.length];
      }

      const grp = new THREE.Group();
      const body = new THREE.Mesh(this._missileBodyGeo, this._missileMat);
      grp.add(body);
      const spreadSign = i % 2 === 0 ? -1 : 1;
      const launchPos = shipPos
        .clone()
        .addScaledVector(right, spreadSign * (1.2 + (i % 3) * 0.45))
        .addScaledVector(up, 0.8 + Math.floor(i / 2) * 0.35);
      grp.position.copy(launchPos);
      this.root.add(grp);

      const initDir = forwardDir
        .clone()
        .addScaledVector(right, spreadSign * (0.35 + Math.random() * 0.25))
        .addScaledVector(up, 0.28 + Math.random() * 0.2)
        .normalize();

      this.missiles.push({
        mesh: grp,
        vel: initDir.multiplyScalar(68),
        target,
        damage: damagePerMissile,
        age: 0,
        life: 3.4,
      });
    }
  }

  triggerEmpNova(center, radius, dmg, callbacks) {
    // 1. Wipe all enemy projectiles within EMP radius!
    let cleared = 0;
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i];
      if (!b.isPlayer && b.mesh.position.distanceTo(center) <= radius) {
        this.root.remove(b.mesh);
        this.bolts.splice(i, 1);
        cleared++;
      }
    }
    // 2. Shockwave visual & damage nearby enemies
    this.spawnExplosion(center, true, '#5ec8b8');
    for (const e of this.enemies) {
      if (e.dead) continue;
      if (e.position.distanceTo(center) <= radius) {
        this._applyDamageToEnemy(e, dmg, false, e.position, callbacks);
      }
    }
    return cleared;
  }

  spawnArcVisual(fromPos, toPos) {
    const mid = fromPos.clone().lerp(toPos, 0.5);
    mid.x += (Math.random() - 0.5) * 3.5;
    mid.y += (Math.random() - 0.5) * 3.5;
    mid.z += (Math.random() - 0.5) * 3.5;
    const geo = new THREE.BufferGeometry().setFromPoints([fromPos.clone(), mid, toPos.clone()]);
    const mat = new THREE.LineBasicMaterial({
      color: '#78f0e8',
      transparent: true,
      opacity: 0.95,
    });
    const line = new THREE.Line(geo, mat);
    this.root.add(line);
    this.arcs.push({ line, mat, age: 0, dur: 0.22 });
  }

  spawnExplosion(worldPos, big = false, colorHex = '#ff7b54') {
    const group = new THREE.Group();
    group.position.copy(worldPos);

    const ringMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(colorHex).multiplyScalar(1.75),
      transparent: true,
      opacity: 0.90,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.6, 1.8, 24), ringMat);
    ring.rotation.x = Math.random() * Math.PI;
    ring.rotation.y = Math.random() * Math.PI;
    group.add(ring);

    const flashMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(colorHex).multiplyScalar(1.9),
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const flash = new THREE.Mesh(new THREE.SphereGeometry(big ? 2.8 : 1.4, 12, 10), flashMat);
    group.add(flash);

    this.root.add(group);
    this.explosions.push({
      group,
      ring,
      ringMat,
      flash,
      flashMat,
      age: 0,
      dur: big ? 0.65 : 0.36,
      maxScale: big ? 7.4 : 3.6,
    });
  }

  getLockedTarget(shipPos, aimDir) {
    let best = null;
    let bestAlign = 0.80;
    for (const e of this.enemies) {
      if (e.dead) continue;
      const toE = e.position.clone().sub(shipPos);
      const dist = toE.length();
      if (dist > 155) continue;
      const align = toE.normalize().dot(aimDir);
      if (align > bestAlign) {
        bestAlign = align;
        best = { enemy: e, dist };
      }
    }
    return best;
  }

  _applyDamageToEnemy(e, rawDmg, isCrit, hitPos, callbacks) {
    if (e.dead) return;
    let dmg = rawDmg;
    const hitShield = e.shield > 0;
    if (e.shield > 0) {
      const abs = Math.min(e.shield, dmg);
      e.shield -= abs;
      dmg -= abs;
    }
    if (dmg > 0) e.hp -= dmg;

    if (callbacks.onEnemyHit) callbacks.onEnemyHit(e, hitShield, Math.round(rawDmg), isCrit, hitPos.clone());
    if (e.hp <= 0) {
      e.dead = true;
      this.root.remove(e.mesh);
      this.spawnExplosion(e.position, e.isElite, e.isElite ? '#d946ef' : '#ff7b54');
      if (callbacks.onEnemyDestroyed) callbacks.onEnemyDestroyed(e);
    }
  }

  update(dt, time, ship, callbacks) {
    const shipPos = ship.position;

    // 1. Update Enemy AI
    for (const e of this.enemies) {
      if (e.dead) continue;
      const toShip = shipPos.clone().sub(e.position);
      const dist = toShip.length();

      if (dist < e.aggroRange) {
        e.orbitPhase += dt * (e.kind === 'swarmer' ? 1.55 : e.kind === 'drone' ? 1.15 : 0.58) * e.orbitSign;
        const idealDist = e.kind === 'cruiser' ? 42 : (e.kind === 'frigate' ? 32 : (e.kind === 'swarmer' ? 19 : 24));
        const targetOffset = new THREE.Vector3(
          Math.cos(e.orbitPhase) * idealDist,
          (e.kind === 'cruiser' ? 10 : 5) + Math.sin(time * 1.6 + e.orbitPhase) * 3.8,
          Math.sin(e.orbitPhase) * idealDist
        );
        const goal = shipPos.clone().add(targetOffset);
        if (this.sectorMode === 'sector_02') {
          goal.y = THREE.MathUtils.clamp(goal.y, -325, 325);
          const prox = queryHairProximity(goal.x, goal.y, goal.z);
          const minR = prox.surfR + (e.kind === 'cruiser' ? 24 : 15);
          const maxR = prox.surfR + 82;
          const clampedR = THREE.MathUtils.clamp(prox.rActual, minR, maxR);
          goal.x = prox.outX * clampedR;
          goal.z = prox.outZ * clampedR;
        } else {
          goal.x = THREE.MathUtils.clamp(goal.x, -700, 700);
          goal.z = THREE.MathUtils.clamp(goal.z, -780, 520);
          const gy = this.sampleHeight(goal.x, goal.z) + (e.kind === 'cruiser' ? 16 : 7);
          if (goal.y < gy) goal.y = gy;
        }

        const moveDir = goal.sub(e.position);
        const step = Math.min(moveDir.length(), e.speed * dt);
        if (step > 0.01) e.position.addScaledVector(moveDir.normalize(), step);
        if (this.sectorMode === 'sector_02') {
          const ep = queryHairProximity(e.position.x, e.position.y, e.position.z);
          if (ep.distFromSurface < 14) {
            const safeR = ep.surfR + 14;
            e.position.x = ep.outX * safeR;
            e.position.z = ep.outZ * safeR;
          }
        }

        e.mesh.lookAt(shipPos);

        e.fireTimer -= dt;
        if (e.fireTimer <= 0 && dist < e.aggroRange * 0.95) {
          e.fireTimer = e.fireInterval + Math.random() * 0.32;
          const dir = shipPos.clone().sub(e.position).normalize();
          dir.x += (Math.random() - 0.5) * 0.075;
          dir.y += (Math.random() - 0.5) * 0.06;
          dir.z += (Math.random() - 0.5) * 0.075;
          dir.normalize();

          const shots = e.kind === 'cruiser' ? 2 : 1;
          for (let s = 0; s < shots; s++) {
            const bMesh = new THREE.Mesh(this._enemyBoltGeo, this._enemyBoltMat);
            bMesh.position.copy(e.position);
            if (shots === 2) bMesh.position.x += (s === 0 ? -2.2 : 2.2);
            bMesh.lookAt(bMesh.position.clone().add(dir));
            this.root.add(bMesh);
            this.bolts.push({
              isPlayer: false,
              mesh: bMesh,
              vel: dir.clone().multiplyScalar(e.kind === 'cruiser' ? 84 : 72),
              damage: e.boltDmg,
              life: 2.1,
            });
          }
          if (callbacks.onEnemyFire) callbacks.onEnemyFire();
        }
      } else {
        e.orbitPhase += dt * (e.kind === 'swarmer' ? 0.62 : 0.35) * e.orbitSign;
        const patrolR = e.kind === 'cruiser' ? 18 : 14;
        const px = e.homePos.x + Math.cos(e.orbitPhase) * patrolR;
        const pz = e.homePos.z + Math.sin(e.orbitPhase) * patrolR;
        let py;
        if (this.sectorMode === 'sector_02') {
          py = e.homePos.y + Math.sin(e.orbitPhase * 1.3) * 12;
          const nextPos = new THREE.Vector3(px, py, pz);
          const np = queryHairProximity(nextPos.x, nextPos.y, nextPos.z);
          if (np.distFromSurface < 16) {
            nextPos.x = np.outX * (np.surfR + 16);
            nextPos.z = np.outZ * (np.surfR + 16);
          }
          e.mesh.lookAt(nextPos);
          e.position.lerp(nextPos, 1.0 - Math.exp(-2.0 * dt));
        } else {
          py = this.sampleHeight(px, pz) + (e.kind === 'cruiser' ? 22 : 13);
          const nextPos = new THREE.Vector3(px, py, pz);
          e.mesh.lookAt(nextPos);
          e.position.lerp(nextPos, 1.0 - Math.exp(-2.0 * dt));
        }
      }
    }

    // 2. Update Homing Micro-Missiles
    for (let i = this.missiles.length - 1; i >= 0; i--) {
      const m = this.missiles[i];
      m.age += dt;
      m.life -= dt;

      // Retarget if current target died
      if (!m.target || m.target.dead) {
        let best = null;
        let bestD = 160;
        for (const e of this.enemies) {
          if (e.dead) continue;
          const d = m.mesh.position.distanceTo(e.position);
          if (d < bestD) {
            bestD = d;
            best = e;
          }
        }
        m.target = best;
      }

      if (m.target && !m.target.dead && m.age > 0.08) {
        const desired = m.target.position.clone().sub(m.mesh.position).normalize().multiplyScalar(126);
        m.vel.lerp(desired, 1.0 - Math.exp(-7.8 * dt));
      }

      m.mesh.position.addScaledVector(m.vel, dt);
      m.mesh.lookAt(m.mesh.position.clone().add(m.vel));

      let explode = m.life <= 0;
      const gy = this.sampleHeight(m.mesh.position.x, m.mesh.position.z);
      if (m.mesh.position.y < gy) explode = true;

      if (!explode) {
        for (const e of this.enemies) {
          if (e.dead) continue;
          if (m.mesh.position.distanceTo(e.position) <= e.hitRadius + 2.4) {
            explode = true;
            this._applyDamageToEnemy(e, m.damage, false, m.mesh.position, callbacks);
            // Small missile blast splash
            for (const other of this.enemies) {
              if (other.dead || other === e) continue;
              if (other.position.distanceTo(m.mesh.position) <= 12.0) {
                this._applyDamageToEnemy(other, m.damage * 0.45, false, other.position, callbacks);
              }
            }
            break;
          }
        }
      }

      if (explode) {
        this.spawnExplosion(m.mesh.position, false, '#5ec8b8');
        this.root.remove(m.mesh);
        this.missiles.splice(i, 1);
      }
    }

    // 3. Update Projectile Bolts & Collisions (Pierce, Explosive Splash & Chain Arc!)
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i];
      b.life -= dt;
      b.mesh.position.addScaledVector(b.vel, dt);

      let remove = b.life <= 0;
      const gy = this.sampleHeight(b.mesh.position.x, b.mesh.position.z);
      if (b.mesh.position.y < gy) remove = true;

      if (!remove && b.isPlayer) {
        for (const e of this.enemies) {
          if (e.dead || b.hitIds.has(e.id)) continue;
          if (b.mesh.position.distanceTo(e.position) <= e.hitRadius) {
            b.hitIds.add(e.id);
            this._applyDamageToEnemy(e, b.damage, b.isCrit, b.mesh.position, callbacks);

            // Roguelike Explosive Shrapnel Rounds
            if (b.splashRadius > 0) {
              this.spawnExplosion(b.mesh.position, false, '#f0a64b');
              for (const other of this.enemies) {
                if (other.dead || other === e) continue;
                if (other.position.distanceTo(b.mesh.position) <= b.splashRadius) {
                  this._applyDamageToEnemy(other, b.damage * b.splashDmgRatio, false, other.position, callbacks);
                }
              }
            }

            // Roguelike High-Voltage Chain Arc Lightning
            if (b.chainChance > 0 && Math.random() < b.chainChance) {
              let jumps = b.chainJumps;
              let prevPos = e.position.clone();
              const chained = new Set([e.id]);
              while (jumps > 0) {
                let nextTarget = null;
                let bestD = 38;
                for (const other of this.enemies) {
                  if (other.dead || chained.has(other.id)) continue;
                  const d = other.position.distanceTo(prevPos);
                  if (d < bestD) {
                    bestD = d;
                    nextTarget = other;
                  }
                }
                if (!nextTarget) break;
                chained.add(nextTarget.id);
                this.spawnArcVisual(prevPos, nextTarget.position);
                this._applyDamageToEnemy(nextTarget, b.damage * 0.70, false, nextTarget.position, callbacks);
                prevPos = nextTarget.position.clone();
                jumps--;
              }
            }

            if (b.pierceLeft > 0) {
              b.pierceLeft--;
            } else {
              remove = true;
              break;
            }
          }
        }
      } else if (!remove && !b.isPlayer) {
        if (b.mesh.position.distanceTo(shipPos) <= 3.1) {
          remove = true;
          if (callbacks.onPlayerHit) callbacks.onPlayerHit(b.damage);
        }
      }

      if (remove) {
        this.root.remove(b.mesh);
        this.bolts.splice(i, 1);
      }
    }

    // 4. Update Explosion & Chain-Arc VFX
    for (let i = this.explosions.length - 1; i >= 0; i--) {
      const ex = this.explosions[i];
      ex.age += dt;
      const t = Math.min(1, ex.age / ex.dur);
      const scale = 1.0 + t * ex.maxScale;
      ex.ring.scale.setScalar(scale);
      ex.ringMat.opacity = (1 - t) * 0.9;
      ex.flash.scale.setScalar(1.0 + t * ex.maxScale * 0.45);
      ex.flashMat.opacity = (1 - t) * (1 - t) * 0.95;
      if (t >= 1) {
        this.root.remove(ex.group);
        this.explosions.splice(i, 1);
      }
    }

    for (let i = this.arcs.length - 1; i >= 0; i--) {
      const a = this.arcs[i];
      a.age += dt;
      a.mat.opacity = Math.max(0, 1 - a.age / a.dur);
      if (a.age >= a.dur) {
        this.root.remove(a.line);
        a.line.geometry.dispose();
        this.arcs.splice(i, 1);
      }
    }
  }
}

export function createEnemyMeshShowcase(kind, isElite = false) {
  return AlienFleetManager.prototype._buildEnemyMesh(kind, isElite);
}
