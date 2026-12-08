import * as THREE from 'three';
import { getIndustrialMaterials } from './industrialMaterials.js';
import { sampleHairSurface, queryHairProximity } from './darkForestWorld.js';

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
    const glowCol = isElite ? new THREE.Color(1.85, 0.65, 2.25) : new THREE.Color(2.2, 0.42, 0.24);
    const engineGlow = new THREE.MeshBasicMaterial({ color: glowCol });

    if (kind === 'swarmer') {
      // Nimble insectoid-industrial relic guardian drone nesting in trapped planets & fossils!
      const body = new THREE.Mesh(new THREE.OctahedronGeometry(1.25, 0), mats.chitinShell);
      body.scale.set(1.1, 0.65, 1.55);
      grp.add(body);
      for (const s of [-1, 1]) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.14, 0.85), mats.pirateArmor);
        blade.position.set(s * 1.45, 0.0, 0.15);
        blade.rotation.z = s * 0.24;
        grp.add(blade);
      }
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), engineGlow);
      eye.position.set(0, 0.1, -1.65);
      grp.add(eye);
    } else if (kind === 'drone') {
      const core = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.05, 3.4), mats.pirateHull);
      grp.add(core);
      const wing = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.22, 1.15), mats.darkIron);
      wing.position.set(0, 0.05, 0.2);
      grp.add(wing);
      for (const s of [-1, 1]) {
        const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 2.2, 8), mats.copperPipe);
        tank.rotation.x = Math.PI / 2;
        tank.position.set(s * 1.45, -0.15, 0.1);
        grp.add(tank);
      }
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.22, 0.18), engineGlow);
      eye.position.set(0, 0.12, -1.72);
      grp.add(eye);
    } else if (kind === 'frigate') {
      const hull = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.65, 7.2), mats.pirateHull);
      grp.add(hull);
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.25, 2.1), mats.pirateHull);
      bridge.position.set(-0.55, 1.35, 1.8);
      grp.add(bridge);
      for (const s of [-1, 1]) {
        const prong = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.15, 4.4), mats.pirateArmor);
        prong.position.set(s * 2.15, -0.1, -2.2);
        grp.add(prong);
        const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 6.4, 8), mats.copperPipe);
        pipe.rotation.x = Math.PI / 2;
        pipe.position.set(s * 1.85, 0.72, 0.2);
        grp.add(pipe);
        const thruster = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 0.7, 8), mats.darkIron);
        thruster.rotation.x = Math.PI / 2;
        thruster.position.set(s * 1.1, 0, 3.85);
        grp.add(thruster);
        const flame = new THREE.Mesh(new THREE.CircleGeometry(0.42, 8), engineGlow);
        flame.position.set(s * 1.1, 0, 4.22);
        grp.add(flame);
      }
    } else {
      const hull = new THREE.Mesh(new THREE.BoxGeometry(6.4, 3.2, 14.2), mats.pirateHull);
      grp.add(hull);
      const bow = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.4, 5.2), mats.pirateHull);
      bow.position.set(0, -0.2, -9.2);
      grp.add(bow);
      const tower = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.4, 4.4), mats.pirateHull);
      tower.position.set(0.8, 3.1, 3.4);
      grp.add(tower);
      for (const s of [-1, 1]) {
        const outrigger = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.4, 8.6), mats.pirateArmor);
        outrigger.position.set(s * 5.2, -0.2, 0.4);
        grp.add(outrigger);
        const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 13.5, 8), mats.copperPipe);
        pipe.rotation.x = Math.PI / 2;
        pipe.position.set(s * 3.5, 1.4, -0.4);
        grp.add(pipe);
      }
      const coreOrb = new THREE.Mesh(
        new THREE.OctahedronGeometry(1.85, 1),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(1.65, 0.35, 2.35) })
      );
      coreOrb.position.set(-0.6, 2.55, -2.5);
      grp.add(coreOrb);
    }

    if (isElite && kind !== 'cruiser') {
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(kind === 'frigate' ? 3.8 : 2.1, 0.14, 6, 18),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(1.85, 0.72, 2.35) })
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
        maxHp: 96,
        maxShield: 36,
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
        maxHp: 260,
        maxShield: 105,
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

  resetForSortie(landmarks = [], sectorMode = 'sector_01') {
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
    let bestAlign = 0.85;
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

      if (m.target && !m.target.dead && m.age > 0.14) {
        const desired = m.target.position.clone().sub(m.mesh.position).normalize().multiplyScalar(118);
        m.vel.lerp(desired, 1.0 - Math.exp(-5.8 * dt));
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
