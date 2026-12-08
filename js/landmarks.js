import * as THREE from 'three';
import {
  getIndustrialMaterials,
  getGeologicalRockGeometry,
  createCappedTorusGeometry,
} from './industrialMaterials.js';
import {
  makeSphereCollider,
  makeCapsuleCollider,
  makeObbColliderFromMesh,
  makeAutoObbColliderFromMesh,
  makeTorusArcColliderFromMesh,
} from './colliders.js';
import { findGentleTerrainSpot, alignObjectToSlope } from './terrain.js';

/**
 * 100% Watertight Solid Sculpted Planetary Crust Monolith (replaces old open paper-thin half-sphere dome!):
 * Built from a completely closed sphere deformed into a craggy, stratified, cratered basalt chunk
 * so it NEVER shows a hollow paper-thin underside from any flight angle!
 */
function createMoonletShellGeo(radius, seed = 1.0, widthSegs = 22, heightSegs = 16) {
  const geo = new THREE.SphereGeometry(radius, widthSegs, heightSegs);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const len = Math.hypot(x, y, z) || 1;
    const nx = x / len, ny = y / len, nz = z / len;
    const n1 = Math.sin(nx * 3.4 + seed) * Math.cos(ny * 3.1 - seed) * Math.sin(nz * 3.2 + seed * 1.4);
    const n2 = Math.cos(nx * 7.6 - nz * 6.9 + seed * 2.1) * Math.sin(ny * 7.2);
    const ridge = 1.0 - Math.abs(Math.sin(nx * 2.9 + nz * 2.6 + seed));
    const disp = 0.88 + n1 * 0.14 + n2 * 0.055 + (ridge - 0.5) * 0.10;
    // Slightly flatten bottom & compress height into a monumental solid rocky planetary crust mass
    const yScale = ny < 0 ? 0.62 : 0.78;
    pos.setXYZ(i, x * disp * 0.92, y * disp * yScale, z * disp * 0.95);
  }
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Samples terrain height across a 9-point footprint around (x, z) and returns the minimum height
 * so wide multi-part ruin complexes NEVER hover in mid-air on sloping dermal ridges!
 */
function sampleFootprintMinY(sampleHeight, x, z, radius) {
  let minY = sampleHeight(x, z);
  const diag = radius * 0.707;
  const pts = [
    [radius, 0], [-radius, 0], [0, radius], [0, -radius],
    [diag, diag], [-diag, diag], [diag, -diag], [-diag, -diag],
  ];
  for (const [ox, oz] of pts) {
    const h = sampleHeight(x + ox, z + oz);
    if (h < minY) minY = h;
  }
  return minY;
}

/**
 * Colossal Trapped Space-Opera Landmarks & Per-Run Randomized Interior Salvage:
 * Because our starship is tiny relative to Cosmic Giantess Alicia, her toe crevice acts as a
 * monumental planetary-scale graveyard trapping shattered moons, unknown cosmic leviathan skeletons,
 * snapped ancient orbital rings, and derelict arks directly inside her skin ridges!
 *
 * Every sortie uses a fresh random seed (`resetForSortie(runSeed)`) to randomize:
 *  - Hot-Zone Anomaly Modifiers across the 5 landmarks
 *  - Interior randomized collectible substance caches (fly INSIDE crevices/ribcages to harvest!)
 *  - Hidden Roguelike Tactical Overclock Cores (collecting triggers a 3-choice Roguelike Augment draft!)
 *  - Landmark Guardian spawn points for AlienFleetManager
 */

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Randomized interior substance archetypes discovered inside trapped wrecks & fossils
export const RELIC_CACHE_TYPES = [
  {
    id: 'star_shard',
    name: '破碎星核碎晶',
    rewardType: 'keratin',
    amountMin: 3,
    amountMax: 5,
    creditBonus: 26,
    xp: 28,
    colorHex: '#f0a64b',
  },
  {
    id: 'leviathan_marrow',
    name: '巨獸骨髓結晶',
    rewardType: 'sweat',
    amountMin: 2,
    amountMax: 4,
    creditBonus: 34,
    xp: 34,
    colorHex: '#63d2c6',
  },
  {
    id: 'ancient_alloy',
    name: '古星環合金黑盒',
    rewardType: 'scrap',
    amountMin: 3,
    amountMax: 6,
    creditBonus: 32,
    xp: 30,
    colorHex: '#e86f58',
  },
  {
    id: 'void_singularity',
    name: '殘骸暗質奇點',
    rewardType: 'darkCore',
    amountMin: 1,
    amountMax: 2,
    creditBonus: 55,
    xp: 48,
    colorHex: '#c084fc',
  },
];

const HOT_MODIFIERS = [
  { id: 'rich', label: '富礦異常 · 物質產量 +1', yieldBonus: 1, color: '#f0a64b' },
  { id: 'alloy', label: '高密度金屬殘骸 · 金屬產量加倍', alloyBias: true, yieldBonus: 1, color: '#d4c3a3' },
  { id: 'void', label: '深空裂縫 · 高機率出現暗質奇點', rareBias: true, color: '#c084fc' },
];

export class CreviceLandmarks {
  constructor(worldScene, sampleHeight) {
    this.worldScene = worldScene;
    this.sampleHeight = sampleHeight;

    this.root = new THREE.Group();
    this.root.name = 'Trapped_Cosmic_Landmarks';
    this.worldScene.add(this.root);

    this.lootRoot = new THREE.Group();
    this.lootRoot.name = 'Landmark_Randomized_Loot';
    this.worldScene.add(this.lootRoot);

    this.landmarks = [];
    this.ruinOutposts = [];
    this.lods = [];
    this.caches = []; // Per-run randomized interior caches & augment cores
    this.beaconStrobes = [];
    this.driftingDebris = [];
    this.colliders = [];
    this.runSeed = 1000;

    this._buildAllStaticLandmarks();
    this._buildDistributedRuinField();
    this._buildScatteredDebrisField();
  }

  getLodStats() {
    let lod0 = 0, lod1 = 0, lod2 = 0;
    for (const lod of this.lods) {
      const lvl = lod.getCurrentLevel();
      if (lvl === 0) lod0++;
      else if (lvl === 1) lod1++;
      else lod2++;
    }
    return {
      total: this.lods.length,
      heroLandmarks: this.landmarks.length,
      ruinOutposts: this.ruinOutposts.length,
      lod0,
      lod1,
      lod2,
    };
  }

  getColliders() {
    return this.colliders;
  }

  _buildAllStaticLandmarks() {
    // 5 Colossal Hero Landmarks anchoring all 5 major quadrants across the reachable flight zone!
    this.landmarks.push(this._buildShatteredMoonlet(-340, 310));
    this.landmarks.push(this._buildCosmicLeviathan(330, 220));
    this.landmarks.push(this._buildAncientRingArch(-15, 65));
    this.landmarks.push(this._buildDerelictArk(-470, -420));
    this.landmarks.push(this._buildTitanCarapace(465, -455));
  }

  // =========================================================================
  // 1. 破碎衛星殘骸 (Shattered Moonlet Crust & Fractured Ring — West Foreground)
  // =========================================================================
  _buildShatteredMoonlet(cx0, cz0) {
    const mats = getIndustrialMaterials();
    const dMats = mats.distant;
    const spot = findGentleTerrainSpot(cx0, cz0, { maxSlopeDeg: 22, searchRadius: 90, maxRetries: 28, sampleDist: 8.0 });
    const cx = spot.x, cz = spot.z, gy = spot.y;

    const lod = new THREE.LOD();
    const minGy = sampleFootprintMinY(this.sampleHeight, cx, cz, 28.0);
    lod.position.set(cx, Math.min(gy, minGy) - 6.5, cz);
    alignObjectToSlope(lod, spot.normal, 0.42, 12);

    // --- LOD0 (Near < 400m): Full PBR detail + floating boulders + beacon ---
    const group = new THREE.Group();

    const westHalf = new THREE.Mesh(createMoonletShellGeo(28, 1.4, 28, 22), mats.planetCrust);
    westHalf.scale.set(1.15, 0.96, 1.35);
    westHalf.position.set(-16.5, 9.0, 0);
    westHalf.rotation.set(0.28, Math.PI * 0.5, 0.24);
    group.add(westHalf);

    const eastHalf = new THREE.Mesh(createMoonletShellGeo(24, 3.7, 28, 22), mats.planetCrust);
    eastHalf.scale.set(1.08, 0.92, 1.28);
    eastHalf.position.set(17.5, 7.5, -4.0);
    eastHalf.rotation.set(-0.22, -Math.PI * 0.5, -0.18);
    group.add(eastHalf);

    const slabConfigs = [
      [-12.5, 11.5, -14, 7.5, 13.5, 8.5, 0.14, 0.3, -0.22],
      [13.5, 10.5, 11, 7.0, 12.0, 7.8, -0.16, -0.4, 0.18],
      [-14.5, 8.0, 15, 6.2, 9.5, 6.8, 0.22, 0.9, -0.15],
      [12.0, 14.5, -15, 6.8, 14.0, 6.5, -0.12, 1.2, 0.24],
    ];
    slabConfigs.forEach(([ox, oy, oz, sx, sy, sz, rx, ry, rz], idx) => {
      const rock = new THREE.Mesh(getGeologicalRockGeometry(idx % 4, 0.28, true, 2), mats.planetCrust);
      rock.scale.set(sx, sy, sz);
      rock.position.set(ox, oy, oz);
      rock.rotation.set(rx, ry, rz);
      group.add(rock);
    });

    for (let i = 0; i < 4; i++) {
      const ember = new THREE.Mesh(getGeologicalRockGeometry((i + 1) % 4, 0.22, true, 2), mats.magmaVein);
      ember.scale.set(3.4 + (i % 2) * 1.4, 1.8, 6.2);
      ember.position.set((i % 2 === 0 ? -3.2 : 3.4), 3.6, -16 + i * 10.5);
      ember.rotation.set(0.1, i * 0.6, -0.12);
      group.add(ember);
    }

    const ringArc = new THREE.Mesh(
      createCappedTorusGeometry(42, 2.8, 12, 36, Math.PI * 0.62),
      mats.planetCrust
    );
    ringArc.position.set(-2, 18, -6);
    ringArc.rotation.set(0.55, 0.35, -0.25);
    group.add(ringArc);

    for (let i = 0; i < 5; i++) {
      const ang = i * 1.25;
      const chunk = new THREE.Mesh(getGeologicalRockGeometry(i % 4, 0.30, false, 1), mats.planetCrust);
      const rad = 2.2 + (i % 3) * 1.1;
      chunk.scale.set(rad, rad * 0.88, rad * 1.08);
      chunk.position.set(Math.cos(ang) * 20, 32 + (i % 3) * 7, Math.sin(ang) * 18);
      group.add(chunk);
      this.driftingDebris.push({ mesh: chunk, baseY: chunk.position.y, phase: i * 1.4, speed: 0.4 + i * 0.08 });
    }

    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.42, 11.0, 6), mats.darkIron);
    mast.position.set(16.5, 25.0, 4.0);
    mast.rotation.z = -0.28;
    group.add(mast);
    const strobe = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 8, 6),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1.75, 0.95, 0.25) })
    );
    strobe.position.set(18.0, 30.2, 4.0);
    group.add(strobe);
    this.beaconStrobes.push(strobe);

    // --- LOD1 (Mid 400m..820m): Simplified mesh + soft matte distant material (no normal/spec) ---
    const lod1 = new THREE.Group();
    const w1 = new THREE.Mesh(createMoonletShellGeo(28, 1.4, 10, 8), dMats.planetCrust);
    w1.scale.copy(westHalf.scale); w1.position.copy(westHalf.position); w1.rotation.copy(westHalf.rotation);
    lod1.add(w1);
    const e1 = new THREE.Mesh(createMoonletShellGeo(24, 3.7, 10, 8), dMats.planetCrust);
    e1.scale.copy(eastHalf.scale); e1.position.copy(eastHalf.position); e1.rotation.copy(eastHalf.rotation);
    lod1.add(e1);
    const r1 = new THREE.Mesh(createCappedTorusGeometry(42, 2.8, 6, 14, Math.PI * 0.62), dMats.planetCrust);
    r1.position.copy(ringArc.position); r1.rotation.copy(ringArc.rotation);
    lod1.add(r1);
    for (let idx = 0; idx < 2; idx++) {
      const [ox, oy, oz, sx, sy, sz, rx, ry, rz] = slabConfigs[idx];
      const rk = new THREE.Mesh(getGeologicalRockGeometry(idx, 0.25, false, 0), dMats.planetCrust);
      rk.scale.set(sx, sy, sz); rk.position.set(ox, oy, oz); rk.rotation.set(rx, ry, rz);
      lod1.add(rk);
    }

    // --- LOD2 (Far >= 820m): Ultra-low-poly monumental silhouette proxy ---
    const lod2 = new THREE.Group();
    const w2 = new THREE.Mesh(createMoonletShellGeo(28, 1.4, 6, 5), dMats.planetCrust);
    w2.scale.copy(westHalf.scale); w2.position.copy(westHalf.position); w2.rotation.copy(westHalf.rotation);
    lod2.add(w2);
    const e2 = new THREE.Mesh(createMoonletShellGeo(24, 3.7, 6, 5), dMats.planetCrust);
    e2.scale.copy(eastHalf.scale); e2.position.copy(eastHalf.position); e2.rotation.copy(eastHalf.rotation);
    lod2.add(e2);
    const r2 = new THREE.Mesh(createCappedTorusGeometry(42, 3.0, 5, 8, Math.PI * 0.62), dMats.planetCrust);
    r2.position.copy(ringArc.position); r2.rotation.copy(ringArc.rotation);
    lod2.add(r2);

    lod.addLevel(group, 0);
    lod.addLevel(lod1, 400);
    lod.addLevel(lod2, 820);
    this.root.add(lod);
    this.lods.push(lod);

    const localSlots = [
      new THREE.Vector3(0, 12.5, 14),
      new THREE.Vector3(-2.5, 14.0, 2),
      new THREE.Vector3(2.8, 13.0, -10),
      new THREE.Vector3(-1.5, 19.5, -20),
      new THREE.Vector3(4.5, 16.5, 8),
    ];
    lod.updateMatrixWorld(true);
    const worldSlots = localSlots.map((p) => p.clone().applyMatrix4(lod.matrixWorld));

    // Cover full elongated West & East curved planetary shells (front, mid, back!), all 4 slabs, magma ridges & mast!
    for (const [wx, wy, wz, wr] of [
      [-26.5, 13.5, 0, 17.5],
      [-23.0, 10.5, -18.0, 14.5],
      [-23.0, 10.5, 18.0, 14.5],
    ]) {
      this.colliders.push(makeSphereCollider(new THREE.Vector3(wx, wy, wz).applyMatrix4(lod.matrixWorld), wr, '破碎衛星西側地殼'));
    }
    for (const [ex, ey, ez, er] of [
      [26.0, 12.0, -4.0, 16.0],
      [23.0, 9.5, -19.5, 13.0],
      [23.0, 9.5, 11.5, 13.0],
    ]) {
      this.colliders.push(makeSphereCollider(new THREE.Vector3(ex, ey, ez).applyMatrix4(lod.matrixWorld), er, '破碎衛星東側地殼'));
    }
    slabConfigs.forEach(([ox, oy, oz, sx, sy, sz]) => {
      const cPos = new THREE.Vector3(ox, oy, oz).applyMatrix4(lod.matrixWorld);
      this.colliders.push(makeSphereCollider(cPos, Math.max(sx, sy * 0.72, sz) * 0.94, '破碎衛星岩壁'));
    });
    for (let i = 0; i < 4; i++) {
      const ePos = new THREE.Vector3(i % 2 === 0 ? -3.2 : 3.4, 3.6, -16 + i * 10.5).applyMatrix4(lod.matrixWorld);
      this.colliders.push(makeSphereCollider(ePos, 4.4, '地殼熔岩裂脊'));
    }
    const mastA = new THREE.Vector3(15.2, 19.5, 4.0).applyMatrix4(lod.matrixWorld);
    const mastB = new THREE.Vector3(18.0, 30.2, 4.0).applyMatrix4(lod.matrixWorld);
    this.colliders.push(makeCapsuleCollider(mastA, mastB, 0.85, '衛星殘骸信標塔'));
    this.colliders.push(makeTorusArcColliderFromMesh(ringArc, 42, 3.1, Math.PI * 0.62, '衛星斷裂星環'));

    return {
      id: 'moonlet',
      name: '破碎衛星殘骸',
      subtitle: '卡在皮紋間的碎裂衛星地殼裂縫',
      commsEvent: 'enter_moonlet',
      center: new THREE.Vector3(cx, gy + 14.0, cz),
      entryRadius: 34.0,
      markerPos: new THREE.Vector3(cx, gy + 36.0, cz),
      group: lod,
      slots: worldSlots,
      hotMod: null,
    };
  }

  // =========================================================================
  // 2. 未知星海巨獸肋骨遺骸 (Unknown Cosmic Leviathan Ribcage Corridor)
  // =========================================================================
  _buildCosmicLeviathan(cx0, cz0) {
    const mats = getIndustrialMaterials();
    const dMats = mats.distant;
    const spot = findGentleTerrainSpot(cx0, cz0, { maxSlopeDeg: 22, searchRadius: 95, maxRetries: 28, sampleDist: 8.0 });
    const cx = spot.x, cz = spot.z, gy = spot.y;

    const lod = new THREE.LOD();
    lod.position.set(cx, gy - 6.0, cz);
    alignObjectToSlope(lod, spot.normal, -0.34, 12);

    const group = new THREE.Group();
    const lod1 = new THREE.Group();
    const lod2 = new THREE.Group();

    const ribCount = 9;
    const ribSpecs = [];
    const spineSpecs = [];
    for (let i = 0; i < ribCount; i++) {
      const zOff = 48 - i * 11.8;
      const t = i / (ribCount - 1);
      const archScale = 0.68 + 0.44 * Math.sin(t * Math.PI);
      const ribRadius = 25.0 * archScale;
      const ribThick = 1.65 * archScale;

      for (const side of [-1, 1]) {
        const arcLen = Math.PI * (0.42 + (i % 2 === 0 ? 0.045 : -0.035));
        const rotY = side === -1 ? 0 : Math.PI;

        const rib = new THREE.Mesh(
          createCappedTorusGeometry(ribRadius, ribThick, 12, 30, arcLen),
          mats.fossilBone
        );
        rib.position.set(side * 1.8, 3.8, zOff);
        rib.rotation.set(0.14, rotY, Math.PI * 0.56);
        group.add(rib);
        ribSpecs.push({ mesh: rib, r: ribRadius, tube: ribThick * 1.08, arc: arcLen });

        // LOD1: 85% fewer triangles, matte no-normal fossil material
        const rib1 = new THREE.Mesh(
          createCappedTorusGeometry(ribRadius, ribThick, 5, 11, arcLen),
          dMats.fossilBone
        );
        rib1.position.copy(rib.position);
        rib1.rotation.copy(rib.rotation);
        lod1.add(rib1);

        // LOD2: Every 2nd rib arch (~93% fewer triangles) preserving the cathedral rib silhouette!
        if (i % 2 === 0) {
          const rib2 = new THREE.Mesh(
            createCappedTorusGeometry(ribRadius, ribThick * 1.12, 4, 8, arcLen),
            dMats.fossilBone
          );
          rib2.position.copy(rib.position);
          rib2.rotation.copy(rib.rotation);
          lod2.add(rib2);
        }
      }

      const vertebra = new THREE.Mesh(
        new THREE.CylinderGeometry(2.6 * archScale, 3.2 * archScale, 5.8, 14),
        mats.fossilBone
      );
      vertebra.rotation.x = Math.PI / 2;
      vertebra.position.set(0, 2.4, zOff);
      group.add(vertebra);
      spineSpecs.push({ pos: new THREE.Vector3(0, 2.4, zOff), r: 3.1 * archScale });
    }

    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 8, 6),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 1.45, 1.35) })
    );
    beacon.position.set(0, 12.0, 6);
    group.add(beacon);
    this.beaconStrobes.push(beacon);

    lod.addLevel(group, 0);
    lod.addLevel(lod1, 400);
    lod.addLevel(lod2, 820);
    this.root.add(lod);
    this.lods.push(lod);

    const localSlots = [
      new THREE.Vector3(0, 12.5, 34),
      new THREE.Vector3(-4.5, 15.0, 16),
      new THREE.Vector3(4.5, 14.5, -2),
      new THREE.Vector3(0, 15.5, -20),
      new THREE.Vector3(2.5, 11.5, -36),
    ];
    lod.updateMatrixWorld(true);
    const worldSlots = localSlots.map((p) => p.clone().applyMatrix4(lod.matrixWorld));

    for (const rs of ribSpecs) {
      this.colliders.push(makeTorusArcColliderFromMesh(rs.mesh, rs.r, rs.tube, rs.arc, '巨獸化石肋骨'));
    }
    for (const sp of spineSpecs) {
      this.colliders.push(makeSphereCollider(sp.pos.clone().applyMatrix4(lod.matrixWorld), sp.r, '巨獸脊椎骨'));
    }

    return {
      id: 'leviathan',
      name: '未知星海巨獸肋骨遺骸',
      subtitle: '嵌在足底峽谷中的遠古巨獸肋骨長廊',
      commsEvent: 'enter_leviathan',
      center: new THREE.Vector3(cx, gy + 14.0, cz),
      entryRadius: 46.0,
      markerPos: new THREE.Vector3(cx, gy + 35.0, cz),
      group: lod,
      slots: worldSlots,
      hotMod: null,
    };
  }

  // =========================================================================
  // 3. 失事古代星環巨拱 (Wedged Ancient Ringworld Megastructure Arc — Central Gorge)
  // =========================================================================
  _buildAncientRingArch(cx0, cz0) {
    const mats = getIndustrialMaterials();
    const dMats = mats.distant;
    const spot = findGentleTerrainSpot(cx0, cz0, { maxSlopeDeg: 22, searchRadius: 85, maxRetries: 28, sampleDist: 8.0 });
    const cx = spot.x, cz = spot.z, gy = spot.y;

    const lod = new THREE.LOD();
    lod.position.set(cx, gy - 11.5, cz);
    alignObjectToSlope(lod, spot.normal, 0.22, 10);

    const group = new THREE.Group();

    const archSpan = new THREE.Mesh(
      createCappedTorusGeometry(46, 4.6, 12, 40, Math.PI * 0.82),
      mats.megastructureHull
    );
    archSpan.position.set(0, 6.0, 0);
    archSpan.rotation.z = Math.PI * 0.09;
    group.add(archSpan);

    const innerRib = new THREE.Mesh(
      createCappedTorusGeometry(40.5, 1.35, 8, 36, Math.PI * 0.78),
      mats.darkIron
    );
    innerRib.position.set(0, 6.0, 4.2);
    innerRib.rotation.z = Math.PI * 0.11;
    group.add(innerRib);

    const rearRib = innerRib.clone();
    rearRib.position.z = -4.2;
    group.add(rearRib);

    const ringBlocks = [];
    for (let i = 0; i < 5; i++) {
      const a = 0.45 + i * 0.56;
      const rx = Math.cos(a) * 44.5;
      const ry = Math.sin(a) * 44.5 + 6.0;
      const block = new THREE.Mesh(new THREE.BoxGeometry(5.5, 9.5, 10.5), i % 2 === 0 ? mats.darkIron : mats.cargoHull);
      block.position.set(rx, ry, 0);
      block.rotation.z = a - Math.PI / 2;
      group.add(block);
      ringBlocks.push(block);
    }

    for (const sx of [-28, 0, 28]) {
      const sy = sx === 0 ? 52.5 : 40.0;
      const st = new THREE.Mesh(
        new THREE.SphereGeometry(0.55, 8, 6),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(2.0, 0.38, 0.25) })
      );
      st.position.set(sx, sy, 0);
      group.add(st);
      this.beaconStrobes.push(st);
    }

    // --- LOD1 (Mid 400m..820m): Simplified ring + 3 matte structural blocks ---
    const lod1 = new THREE.Group();
    const arch1 = new THREE.Mesh(createCappedTorusGeometry(46, 4.6, 6, 16, Math.PI * 0.82), dMats.megastructureHull);
    arch1.position.copy(archSpan.position); arch1.rotation.copy(archSpan.rotation);
    lod1.add(arch1);
    for (let i = 0; i < 5; i += 2) {
      const b0 = ringBlocks[i];
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(5.5, 9.5, 10.5), i % 2 === 0 ? dMats.darkIron : dMats.cargoHull);
      b1.position.copy(b0.position); b1.rotation.copy(b0.rotation);
      lod1.add(b1);
    }

    // --- LOD2 (Far >= 820m): Single ultra-low-poly matte ring silhouette ---
    const lod2 = new THREE.Group();
    const arch2 = new THREE.Mesh(createCappedTorusGeometry(46, 4.8, 5, 10, Math.PI * 0.82), dMats.megastructureHull);
    arch2.position.copy(archSpan.position); arch2.rotation.copy(archSpan.rotation);
    lod2.add(arch2);

    lod.addLevel(group, 0);
    lod.addLevel(lod1, 400);
    lod.addLevel(lod2, 820);
    this.root.add(lod);
    this.lods.push(lod);

    const localSlots = [
      new THREE.Vector3(-18, 17, 2),
      new THREE.Vector3(0, 22, 0),
      new THREE.Vector3(18, 16, -2),
      new THREE.Vector3(-6, 32, 0),
      new THREE.Vector3(10, 27, 4),
    ];
    lod.updateMatrixWorld(true);
    const worldSlots = localSlots.map((p) => p.clone().applyMatrix4(lod.matrixWorld));

    this.colliders.push(makeTorusArcColliderFromMesh(archSpan, 46, 4.9, Math.PI * 0.82, '古代星環巨拱'));
    this.colliders.push(makeTorusArcColliderFromMesh(innerRib, 40.5, 1.5, Math.PI * 0.78, '星環內骨架'));
    this.colliders.push(makeTorusArcColliderFromMesh(rearRib, 40.5, 1.5, Math.PI * 0.78, '星環內骨架'));
    for (const blk of ringBlocks) {
      this.colliders.push(makeObbColliderFromMesh(blk, 2.75, 4.75, 5.25, '星環結構塊'));
    }

    return {
      id: 'ring_arch',
      name: '失事古代星環巨拱',
      subtitle: '橫跨裂谷中央的斷裂軌道星環殘片',
      commsEvent: 'enter_ring',
      center: new THREE.Vector3(cx, gy + 20.0, cz),
      entryRadius: 42.0,
      markerPos: new THREE.Vector3(cx, gy + 50.0, cz),
      group: lod,
      slots: worldSlots,
      hotMod: null,
    };
  }

  // =========================================================================
  // 4. 擱淺星際方舟殘骸 (Snapped Kilometer Derelict Ark Hulk — West-North Gorge)
  // =========================================================================
  _buildDerelictArk(cx0, cz0) {
    const mats = getIndustrialMaterials();
    const dMats = mats.distant;
    const spot = findGentleTerrainSpot(cx0, cz0, { maxSlopeDeg: 22, searchRadius: 105, maxRetries: 28, sampleDist: 8.0 });
    const cx = spot.x, cz = spot.z, gy = spot.y;

    const lod = new THREE.LOD();
    lod.position.set(cx, gy - 10.0, cz);
    alignObjectToSlope(lod, spot.normal, 0.72, 12);

    const group = new THREE.Group();

    const bowHalf = new THREE.Mesh(new THREE.BoxGeometry(16, 12, 30), mats.megastructureHull);
    bowHalf.position.set(-10.5, 11.5, -14);
    bowHalf.rotation.set(0.28, 0.22, -0.34);
    group.add(bowHalf);

    const sternHalf = new THREE.Mesh(new THREE.BoxGeometry(18, 14, 28), mats.pirateHull);
    sternHalf.position.set(11.5, 9.5, 14);
    sternHalf.rotation.set(-0.22, -0.18, 0.30);
    group.add(sternHalf);

    const arkGirders = [];
    for (let i = 0; i < 4; i++) {
      const girder = new THREE.Mesh(new THREE.BoxGeometry(24, 1.4, 1.8), mats.darkIron);
      girder.position.set(0, 17 + i * 2.4, -10 + i * 7.2);
      girder.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.22;
      group.add(girder);
      arkGirders.push(girder);
    }

    const arkSilos = [];
    for (let i = 0; i < 4; i++) {
      const silo = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 11.0, 10), mats.cargoHull);
      silo.position.set(-4 + i * 4.5, 4.5, 6 - i * 5.0);
      silo.rotation.set(0.6 + i * 0.3, i * 0.8, 0.5);
      group.add(silo);
      arkSilos.push(silo);
    }

    const distress = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 8, 6),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 0.85, 0.24) })
    );
    distress.position.set(-12, 23.0, -16);
    group.add(distress);
    this.beaconStrobes.push(distress);

    // --- LOD1 (Mid 400m..820m): Matte hull halves + 2 girders (no silos/strobe/normal maps) ---
    const lod1 = new THREE.Group();
    const bow1 = new THREE.Mesh(new THREE.BoxGeometry(16, 12, 30), dMats.megastructureHull);
    bow1.position.copy(bowHalf.position); bow1.rotation.copy(bowHalf.rotation);
    lod1.add(bow1);
    const stern1 = new THREE.Mesh(new THREE.BoxGeometry(18, 14, 28), dMats.pirateHull);
    stern1.position.copy(sternHalf.position); stern1.rotation.copy(sternHalf.rotation);
    lod1.add(stern1);
    for (let i = 0; i < 4; i += 2) {
      const g = new THREE.Mesh(new THREE.BoxGeometry(24, 1.4, 1.8), dMats.darkIron);
      g.position.copy(arkGirders[i].position); g.rotation.copy(arkGirders[i].rotation);
      lod1.add(g);
    }

    // --- LOD2 (Far >= 820m): Pure 2-box matte snapped ark silhouette (24 tris!) ---
    const lod2 = new THREE.Group();
    const bow2 = new THREE.Mesh(new THREE.BoxGeometry(16, 12, 30), dMats.megastructureHull);
    bow2.position.copy(bowHalf.position); bow2.rotation.copy(bowHalf.rotation);
    lod2.add(bow2);
    const stern2 = new THREE.Mesh(new THREE.BoxGeometry(18, 14, 28), dMats.pirateHull);
    stern2.position.copy(sternHalf.position); stern2.rotation.copy(sternHalf.rotation);
    lod2.add(stern2);

    lod.addLevel(group, 0);
    lod.addLevel(lod1, 400);
    lod.addLevel(lod2, 820);
    this.root.add(lod);
    this.lods.push(lod);

    const localSlots = [
      new THREE.Vector3(0, 12.5, 0),
      new THREE.Vector3(-4, 14.5, -10),
      new THREE.Vector3(4, 13.0, 10),
      new THREE.Vector3(1, 20.5, -2),
    ];
    lod.updateMatrixWorld(true);
    const worldSlots = localSlots.map((p) => p.clone().applyMatrix4(lod.matrixWorld));

    this.colliders.push(makeObbColliderFromMesh(bowHalf, 8, 6, 15, '方舟船首殘骸'));
    this.colliders.push(makeObbColliderFromMesh(sternHalf, 9, 7, 14, '方舟船尾殘骸'));
    for (const g of arkGirders) {
      this.colliders.push(makeObbColliderFromMesh(g, 12, 0.75, 0.95, '方舟鋼梁'));
    }
    for (const sl of arkSilos) {
      sl.updateMatrixWorld(true);
      const a = new THREE.Vector3(0, -5.0, 0).applyMatrix4(sl.matrixWorld);
      const b = new THREE.Vector3(0, 5.0, 0).applyMatrix4(sl.matrixWorld);
      this.colliders.push(makeCapsuleCollider(a, b, 3.3, '方舟貨櫃槽'));
    }

    return {
      id: 'derelict_ark',
      name: '擱淺星際方舟殘骸',
      subtitle: '腰斬卡在深谷紋路中的古代運輸方舟',
      commsEvent: 'enter_ark',
      center: new THREE.Vector3(cx, gy + 13.0, cz),
      entryRadius: 34.0,
      markerPos: new THREE.Vector3(cx, gy + 30.0, cz),
      group: lod,
      slots: worldSlots,
      hotMod: null,
    };
  }

  // =========================================================================
  // 5. 未知異星巨蟲甲殼遺骸 (Petrified Titan Carapace — East-North Foothills)
  // =========================================================================
  _buildTitanCarapace(cx0, cz0) {
    const mats = getIndustrialMaterials();
    const dMats = mats.distant;
    const spot = findGentleTerrainSpot(cx0, cz0, { maxSlopeDeg: 22, searchRadius: 105, maxRetries: 28, sampleDist: 8.0 });
    const cx = spot.x, cz = spot.z, gy = spot.y;

    const lod = new THREE.LOD();
    lod.position.set(cx, gy - 10.5, cz);
    alignObjectToSlope(lod, spot.normal, -0.68, 12);

    const group = new THREE.Group();
    const lod1 = new THREE.Group();
    const lod2 = new THREE.Group();

    const carapacePlates = [];
    for (let i = 0; i < 4; i++) {
      const majorR = 23 - i * 2.2;
      const tubeR = 4.0 - i * 0.35;
      const plate = new THREE.Mesh(
        createCappedTorusGeometry(majorR, tubeR, 12, 26, Math.PI * 0.86),
        mats.chitinShell
      );
      plate.position.set(0, 1.5, -16 + i * 10.5);
      plate.rotation.set(0.14, 0, Math.PI * 0.07);
      group.add(plate);
      carapacePlates.push({ mesh: plate, majorR, tubeR });

      const plate1 = new THREE.Mesh(
        createCappedTorusGeometry(majorR, tubeR, 5, 10, Math.PI * 0.86),
        dMats.chitinShell
      );
      plate1.position.copy(plate.position);
      plate1.rotation.copy(plate.rotation);
      lod1.add(plate1);

      if (i % 2 === 0) {
        const plate2 = new THREE.Mesh(
          createCappedTorusGeometry(majorR, tubeR * 1.15, 4, 8, Math.PI * 0.86),
          dMats.chitinShell
        );
        plate2.position.copy(plate.position);
        plate2.rotation.copy(plate.rotation);
        lod2.add(plate2);
      }
    }

    const tusks = [];
    for (const s of [-1, 1]) {
      const tusk = new THREE.Mesh(new THREE.ConeGeometry(3.4, 28.0, 12), mats.fossilBone);
      tusk.position.set(s * 16.0, 11.0, 22.0);
      tusk.rotation.set(0.42, 0, -s * 0.44);
      group.add(tusk);
      tusks.push(tusk);

      const tusk1 = new THREE.Mesh(new THREE.ConeGeometry(3.4, 28.0, 5), dMats.fossilBone);
      tusk1.position.copy(tusk.position);
      tusk1.rotation.copy(tusk.rotation);
      lod1.add(tusk1);
    }

    const spore = new THREE.Mesh(
      new THREE.SphereGeometry(0.48, 8, 6),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1.35, 0.55, 1.85) })
    );
    spore.position.set(0, 17.5, 0);
    group.add(spore);
    this.beaconStrobes.push(spore);

    lod.addLevel(group, 0);
    lod.addLevel(lod1, 400);
    lod.addLevel(lod2, 820);
    this.root.add(lod);
    this.lods.push(lod);

    const localSlots = [
      new THREE.Vector3(0, 11.5, 12),
      new THREE.Vector3(-3.5, 13.0, 0),
      new THREE.Vector3(3.5, 12.5, -12),
      new THREE.Vector3(0, 16.5, -4),
    ];
    lod.updateMatrixWorld(true);
    const worldSlots = localSlots.map((p) => p.clone().applyMatrix4(lod.matrixWorld));

    for (const cp of carapacePlates) {
      this.colliders.push(makeTorusArcColliderFromMesh(cp.mesh, cp.majorR, cp.tubeR, Math.PI * 0.86, '異星巨蟲甲殼'));
    }
    for (const tk of tusks) {
      tk.updateMatrixWorld(true);
      const a = new THREE.Vector3(0, -12, 0).applyMatrix4(tk.matrixWorld);
      const b = new THREE.Vector3(0, 12, 0).applyMatrix4(tk.matrixWorld);
      this.colliders.push(makeCapsuleCollider(a, b, 2.6, '巨蟲大顎'));
    }

    return {
      id: 'titan_carapace',
      name: '未知異星甲殼遺骸',
      subtitle: '石化深埋於東北深谷的異星巨蟲背甲',
      commsEvent: 'enter_carapace',
      center: new THREE.Vector3(cx, gy + 12.0, cz),
      entryRadius: 34.0,
      markerPos: new THREE.Vector3(cx, gy + 28.0, cz),
      group: lod,
      slots: worldSlots,
      hotMod: null,
    };
  }

  // =========================================================================
  // 6. Evenly Distributed Multi-Scale Planetary Ruin Field (6 Reusable Archetypes
  //    across the ENTIRE reachable flight zone `x: -700..+700, z: -805..+545`!)
  // =========================================================================
  _buildDistributedRuinField() {
    const mats = getIndustrialMaterials();
    const dMats = mats.distant;
    const rand = mulberry32(91827);

    // Reusable shared watertight geometries for fast GPU memory & zero open-tube backface glitches!
    const shared = {
      ringArc0: createCappedTorusGeometry(28, 3.1, 10, 22, Math.PI * 0.58),
      ringArc1: createCappedTorusGeometry(28, 3.1, 5, 11, Math.PI * 0.58),
      ringArc2: createCappedTorusGeometry(28, 3.4, 4, 7, Math.PI * 0.58),
      ringRib0: createCappedTorusGeometry(23.5, 1.0, 6, 18, Math.PI * 0.54),
      hullMain: new THREE.BoxGeometry(13.5, 9.5, 22.0),
      hullRear: new THREE.BoxGeometry(10.5, 8.0, 14.5),
      hullGirder: new THREE.BoxGeometry(16.0, 1.25, 1.5),
      silo0: new THREE.CylinderGeometry(2.6, 2.6, 9.2, 10),
      silo1: new THREE.CylinderGeometry(2.6, 2.6, 9.2, 6),
      padBase: new THREE.BoxGeometry(16.0, 3.2, 14.0),
      refinery0: new THREE.CylinderGeometry(3.1, 3.8, 17.5, 10),
      refinery1: new THREE.CylinderGeometry(3.1, 3.8, 17.5, 6),
      gantryLeg: new THREE.BoxGeometry(1.4, 15.0, 1.4),
      gantryCross: new THREE.BoxGeometry(13.5, 1.5, 1.6),
      pipe0: new THREE.CylinderGeometry(0.65, 0.65, 12.0, 6),
      rib0: createCappedTorusGeometry(19.0, 1.35, 10, 22, Math.PI * 0.44),
      rib1: createCappedTorusGeometry(19.0, 1.35, 5, 9, Math.PI * 0.44),
      rib2: createCappedTorusGeometry(19.0, 1.55, 4, 6, Math.PI * 0.44),
      spine0: new THREE.CylinderGeometry(2.2, 2.6, 5.2, 10),
      crustDome0: createMoonletShellGeo(16.5, 2.3, 18, 14),
      crustDome1: createMoonletShellGeo(16.5, 2.3, 8, 6),
      crustDome2: createMoonletShellGeo(16.5, 2.3, 5, 4),
      chitin0: createCappedTorusGeometry(18.0, 3.1, 10, 20, Math.PI * 0.80),
      chitin1: createCappedTorusGeometry(18.0, 3.1, 5, 9, Math.PI * 0.80),
      chitin2: createCappedTorusGeometry(18.0, 3.4, 4, 7, Math.PI * 0.80),
      tusk0: new THREE.ConeGeometry(2.6, 20.0, 9),
      tusk1: new THREE.ConeGeometry(2.6, 20.0, 5),
      strobeGeo: new THREE.SphereGeometry(0.45, 7, 5),
      amberStrobeMat: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.85, 0.92, 0.28) }),
      redStrobeMat: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.95, 0.36, 0.25) }),
    };

    const occupied = this.landmarks.map((lm) => ({ x: lm.center.x, z: lm.center.z, minDist: 105 }));
    // Keep launch & extraction beacon corridor clean
    occupied.push({ x: 0, z: 460, minDist: 86 });
    occupied.push({ x: 0, z: 535, minDist: 86 });

    // Stratified 8×7 grid (~50 varied-scale ruin complexes!) blanketing the entire reachable valley
    const cols = 8;
    const rows = 7;
    const xMin = -705, xMax = 705;
    const zMin = -805, zMax = 545;
    const cellW = (xMax - xMin) / cols;
    const cellH = (zMax - zMin) / rows;

    let archetypeIdx = 0;

    for (let rz = 0; rz < rows; rz++) {
      for (let cx = 0; cx < cols; cx++) {
        const baseX = xMin + (cx + 0.14 + rand() * 0.72) * cellW;
        const baseZ = zMin + (rz + 0.14 + rand() * 0.72) * cellH;

        const spot = findGentleTerrainSpot(baseX, baseZ, {
          maxSlopeDeg: 22,
          searchRadius: 68,
          maxRetries: 24,
          sampleDist: 6.0,
          rand,
          boundsX: 715,
          boundsZMin: -815,
          boundsZMax: 560,
        });

        let tooClose = false;
        for (const oc of occupied) {
          const d = Math.hypot(spot.x - oc.x, spot.z - oc.z);
          if (d < oc.minDist) {
            tooClose = true;
            break;
          }
        }
        if (tooClose) continue;

        occupied.push({ x: spot.x, z: spot.z, minDist: 82 });

        const kind = (archetypeIdx + Math.floor(rand() * 2)) % 6;
        archetypeIdx++;
        const s = 0.68 + rand() * 0.64; // Bold monumental scale variety (0.68x .. 1.32x) so ruins read clearly!
        const yaw = rand() * Math.PI * 2;

        const lod = new THREE.LOD();
        // Anchor to minimum terrain height across the ruin's full footprint so outer pieces NEVER float on slopes!
        const anchorY = sampleFootprintMinY(this.sampleHeight, spot.x, spot.z, 15.0 * s);
        lod.position.set(spot.x, anchorY - 4.2 * s, spot.z);
        alignObjectToSlope(lod, spot.normal, yaw, 13);
        lod.scale.setScalar(s);

        const g0 = new THREE.Group();
        const g1 = new THREE.Group();
        const g2 = new THREE.Group();

        if (kind === 0) {
          // Archetype 0: Broken Orbital Ring Segment (斷裂星環殘段 — watertight capped ends & grounded!)
          const arc0 = new THREE.Mesh(shared.ringArc0, mats.megastructureHull);
          arc0.position.set(0, 0.5, 0);
          arc0.rotation.set(0.24 + (rand() - 0.5) * 0.28, 0, 0.14);
          g0.add(arc0);

          const rib0 = new THREE.Mesh(shared.ringRib0, mats.darkIron);
          rib0.position.set(0, 0.5, 3.0);
          rib0.rotation.copy(arc0.rotation);
          g0.add(rib0);

          const blk = new THREE.Mesh(shared.hullRear, mats.cargoHull);
          blk.scale.set(0.62, 0.78, 0.62);
          blk.position.set(17.5, 2.2, -1.5);
          blk.rotation.set(0.18, 0.45, -0.35);
          g0.add(blk);

          if (rand() < 0.55) {
            // Attach warning strobe directly onto the rotated ring's outer crest so it NEVER floats detached!
            const st = new THREE.Mesh(shared.strobeGeo, shared.redStrobeMat);
            const midA = Math.PI * 0.30;
            st.position.set(Math.cos(midA) * 31.4, Math.sin(midA) * 31.4, 0);
            arc0.add(st);
            this.beaconStrobes.push(st);
          }

          const arc1 = new THREE.Mesh(shared.ringArc1, dMats.megastructureHull);
          arc1.position.copy(arc0.position); arc1.rotation.copy(arc0.rotation);
          g1.add(arc1);
          const blk1 = new THREE.Mesh(shared.hullRear, dMats.cargoHull);
          blk1.scale.copy(blk.scale); blk1.position.copy(blk.position); blk1.rotation.copy(blk.rotation);
          g1.add(blk1);

          const arc2 = new THREE.Mesh(shared.ringArc2, dMats.megastructureHull);
          arc2.position.copy(arc0.position); arc2.rotation.copy(arc0.rotation);
          g2.add(arc2);

          lod.addLevel(g0, 0); lod.addLevel(g1, 360); lod.addLevel(g2, 760);
          lod.updateMatrixWorld(true);
          this.colliders.push(makeTorusArcColliderFromMesh(arc0, 28, 3.2 * s, Math.PI * 0.58, '斷裂星環廢墟'));
          this.colliders.push(makeTorusArcColliderFromMesh(rib0, 23.5, 1.15 * s, Math.PI * 0.54, '星環內骨架'));
          this.colliders.push(makeObbColliderFromMesh(blk, 5.25, 4.0, 7.25, '星環殘骸塊'));
        } else if (kind === 1) {
          // Archetype 1: Collapsed Freighter / Ark Hulk (半埋星艦廢墟)
          const main0 = new THREE.Mesh(shared.hullMain, rand() < 0.55 ? mats.megastructureHull : mats.pirateHull);
          main0.position.set(-5.5, 7.5, -6.0);
          main0.rotation.set(0.24, 0.25, -0.32);
          g0.add(main0);

          const rear0 = new THREE.Mesh(shared.hullRear, mats.cargoHull);
          rear0.position.set(8.5, 6.2, 8.5);
          rear0.rotation.set(-0.22, -0.35, 0.28);
          g0.add(rear0);

          const gdr0 = new THREE.Mesh(shared.hullGirder, mats.darkIron);
          gdr0.position.set(1.0, 12.8, 1.0);
          gdr0.rotation.set(0.12, 0.3, -0.26);
          g0.add(gdr0);

          const sl0 = new THREE.Mesh(shared.silo0, mats.cargoHull);
          sl0.position.set(-12.0, 4.5, 7.0);
          sl0.rotation.set(0.75, 0.4, 0.55);
          g0.add(sl0);

          const dHull = rand() < 0.55 ? dMats.megastructureHull : dMats.pirateHull;
          const main1 = new THREE.Mesh(shared.hullMain, dHull);
          main1.position.copy(main0.position); main1.rotation.copy(main0.rotation);
          g1.add(main1);
          const rear1 = new THREE.Mesh(shared.hullRear, dMats.cargoHull);
          rear1.position.copy(rear0.position); rear1.rotation.copy(rear0.rotation);
          g1.add(rear1);

          const main2 = new THREE.Mesh(shared.hullMain, dHull);
          main2.position.copy(main0.position); main2.rotation.copy(main0.rotation);
          g2.add(main2);

          lod.addLevel(g0, 0); lod.addLevel(g1, 360); lod.addLevel(g2, 760);
          lod.updateMatrixWorld(true);
          this.colliders.push(makeObbColliderFromMesh(main0, 6.75, 4.75, 11.0, '半埋星艦船體'));
          this.colliders.push(makeObbColliderFromMesh(rear0, 5.25, 4.0, 7.25, '星艦貨艙殘骸'));
          this.colliders.push(makeObbColliderFromMesh(gdr0, 8.0, 0.65, 0.80, '星艦殘骸鋼梁'));
          const slA = new THREE.Vector3(0, -4.6, 0).applyMatrix4(sl0.matrixWorld);
          const slB = new THREE.Vector3(0, 4.6, 0).applyMatrix4(sl0.matrixWorld);
          this.colliders.push(makeCapsuleCollider(slA, slB, 2.75 * s, '星艦貨櫃槽'));
        } else if (kind === 2) {
          // Archetype 2: Abandoned Colonial Mining Outpost & Refinery Ruin (廢棄殖民前哨遺跡)
          const pad0 = new THREE.Mesh(shared.padBase, mats.colonyHull);
          pad0.position.set(0, 2.2, 0);
          g0.add(pad0);

          const tower0 = new THREE.Mesh(shared.refinery0, mats.megastructureHull);
          tower0.position.set(-4.5, 10.5, -2.5);
          tower0.rotation.set(0.16, 0.2, -0.22);
          g0.add(tower0);

          const legA = new THREE.Mesh(shared.gantryLeg, mats.darkIron);
          legA.position.set(5.5, 9.0, -4.5);
          legA.rotation.z = 0.12;
          g0.add(legA);
          const legB = new THREE.Mesh(shared.gantryLeg, mats.darkIron);
          legB.position.set(5.5, 9.0, 4.5);
          legB.rotation.z = 0.14;
          g0.add(legB);
          const cross = new THREE.Mesh(shared.gantryCross, mats.darkIron);
          cross.position.set(4.5, 15.8, 0);
          cross.rotation.set(0.18, Math.PI / 2, 0.08);
          g0.add(cross);

          const tank0 = new THREE.Mesh(shared.silo0, mats.copperPipe);
          tank0.position.set(3.2, 5.2, 5.2);
          tank0.rotation.set(0.08, 0.3, -0.14);
          g0.add(tank0);
          const pipe0 = new THREE.Mesh(shared.pipe0, mats.copperPipe);
          pipe0.position.set(-0.6, 6.8, 1.6);
          pipe0.rotation.set(0.35, 0.4, 1.15);
          g0.add(pipe0);

          if (rand() < 0.65) {
            const st = new THREE.Mesh(shared.strobeGeo, shared.amberStrobeMat);
            st.position.set(-6.4, 19.2, -1.2);
            g0.add(st);
            this.beaconStrobes.push(st);
          }

          const pad1 = new THREE.Mesh(shared.padBase, dMats.darkIron);
          pad1.position.copy(pad0.position);
          g1.add(pad1);
          const tower1 = new THREE.Mesh(shared.refinery1, dMats.megastructureHull);
          tower1.position.copy(tower0.position); tower1.rotation.copy(tower0.rotation);
          g1.add(tower1);
          const cross1 = new THREE.Mesh(shared.gantryCross, dMats.darkIron);
          cross1.position.copy(cross.position); cross1.rotation.copy(cross.rotation);
          g1.add(cross1);

          const tower2 = new THREE.Mesh(shared.refinery1, dMats.megastructureHull);
          tower2.position.copy(tower0.position); tower2.rotation.copy(tower0.rotation);
          g2.add(tower2);
          const pad2 = new THREE.Mesh(shared.padBase, dMats.darkIron);
          pad2.position.copy(pad0.position);
          g2.add(pad2);

          lod.addLevel(g0, 0); lod.addLevel(g1, 360); lod.addLevel(g2, 760);
          lod.updateMatrixWorld(true);
          this.colliders.push(makeObbColliderFromMesh(pad0, 8.0, 1.6, 7.0, '前哨基座'));
          this.colliders.push(makeObbColliderFromMesh(legA, 0.75, 7.5, 0.75, '龍門吊架柱'));
          this.colliders.push(makeObbColliderFromMesh(legB, 0.75, 7.5, 0.75, '龍門吊架柱'));
          this.colliders.push(makeObbColliderFromMesh(cross, 6.8, 0.80, 0.85, '龍門吊架橫梁'));
          const tBot = new THREE.Vector3(-4.5, 2.0, -2.5).applyMatrix4(lod.matrixWorld);
          const tTop = new THREE.Vector3(-6.2, 18.8, -1.0).applyMatrix4(lod.matrixWorld);
          this.colliders.push(makeCapsuleCollider(tBot, tTop, 3.8 * s, '精煉廢塔'));
          const tkA = new THREE.Vector3(0, -4.6, 0).applyMatrix4(tank0.matrixWorld);
          const tkB = new THREE.Vector3(0, 4.6, 0).applyMatrix4(tank0.matrixWorld);
          this.colliders.push(makeCapsuleCollider(tkA, tkB, 2.7 * s, '前哨儲槽'));
          const ppA = new THREE.Vector3(0, -6.0, 0).applyMatrix4(pipe0.matrixWorld);
          const ppB = new THREE.Vector3(0, 6.0, 0).applyMatrix4(pipe0.matrixWorld);
          this.colliders.push(makeCapsuleCollider(ppA, ppB, 0.8 * s, '前哨輸油管'));
        } else if (kind === 3) {
          // Archetype 3: Scattered Leviathan Fossil Rib Cluster (散落巨獸化石骨塚)
          const ribs = [];
          for (let r = 0; r < 3; r++) {
            const zOff = (r - 1) * 9.5;
            const sc = 0.82 + (r === 1 ? 0.24 : 0.0);
            for (const side of [-1, 1]) {
              if (r === 2 && side === 1 && rand() < 0.5) continue; // Broken asymmetric fossil feel!
              const rb = new THREE.Mesh(shared.rib0, mats.fossilBone);
              rb.scale.setScalar(sc);
              rb.position.set(side * 1.4, 3.2, zOff);
              rb.rotation.set(0.16, side === -1 ? 0 : Math.PI, Math.PI * 0.55);
              g0.add(rb);
              ribs.push({ mesh: rb, r: 19.0, tube: 1.45 * sc * s });

              const rb1 = new THREE.Mesh(shared.rib1, dMats.fossilBone);
              rb1.scale.setScalar(sc); rb1.position.copy(rb.position); rb1.rotation.copy(rb.rotation);
              g1.add(rb1);

              if (r !== 2) {
                const rb2 = new THREE.Mesh(shared.rib2, dMats.fossilBone);
                rb2.scale.setScalar(sc); rb2.position.copy(rb.position); rb2.rotation.copy(rb.rotation);
                g2.add(rb2);
              }
            }
            const sp = new THREE.Mesh(shared.spine0, mats.fossilBone);
            sp.rotation.x = Math.PI / 2;
            sp.position.set(0, 2.2, zOff);
            g0.add(sp);
          }

          lod.addLevel(g0, 0); lod.addLevel(g1, 360); lod.addLevel(g2, 760);
          lod.updateMatrixWorld(true);
          for (const rb of ribs) {
            this.colliders.push(makeTorusArcColliderFromMesh(rb.mesh, rb.r, rb.tube, Math.PI * 0.44, '散落巨獸肋骨'));
          }
          for (let r = 0; r < 3; r++) {
            const spW = new THREE.Vector3(0, 2.2, (r - 1) * 9.5).applyMatrix4(lod.matrixWorld);
            this.colliders.push(makeSphereCollider(spW, 2.9 * s, '散落巨獸脊椎'));
          }
        } else if (kind === 4) {
          // Archetype 4: Solid Shattered Planetary Crust & Magma Fissure Outcrop (崩裂衛星岩殼廢墟 — firmly grounded!)
          const shell0 = new THREE.Mesh(shared.crustDome0, mats.planetCrust);
          shell0.scale.set(1.12, 0.90, 1.20);
          shell0.position.set(-4.0, 2.2, 0);
          shell0.rotation.set(0.22, Math.PI * 0.42, 0.16);
          g0.add(shell0);

          const slabPositions = [
            [8.2, 3.4, -5.0, 6.2, 9.2, 6.0, -0.18, 0.4, 0.22],
            [6.2, 2.6, 7.0, 5.2, 7.4, 5.4, 0.20, -0.8, -0.15],
            [-8.4, 2.4, 7.6, 4.8, 6.8, 5.0, -0.12, 1.2, 0.18],
          ];
          slabPositions.forEach(([ox, oy, oz, sx, sy, sz, rx, ry, rz], idx) => {
            const rk = new THREE.Mesh(getGeologicalRockGeometry(idx % 4, 0.28, true, 2), mats.planetCrust);
            rk.scale.set(sx, sy, sz); rk.position.set(ox, oy, oz); rk.rotation.set(rx, ry, rz);
            g0.add(rk);

            if (idx < 2) {
              const rk1 = new THREE.Mesh(getGeologicalRockGeometry(idx % 4, 0.26, false, 0), dMats.planetCrust);
              rk1.scale.copy(rk.scale); rk1.position.copy(rk.position); rk1.rotation.copy(rk.rotation);
              g1.add(rk1);
            }
          });
          const ember = new THREE.Mesh(getGeologicalRockGeometry(1, 0.22, true, 1), mats.magmaVein);
          ember.scale.set(3.5, 1.8, 5.8);
          ember.position.set(1.5, 2.8, 0.5);
          g0.add(ember);

          const shell1 = new THREE.Mesh(shared.crustDome1, dMats.planetCrust);
          shell1.scale.copy(shell0.scale); shell1.position.copy(shell0.position); shell1.rotation.copy(shell0.rotation);
          g1.add(shell1);
          const shell2 = new THREE.Mesh(shared.crustDome2, dMats.planetCrust);
          shell2.scale.copy(shell0.scale); shell2.position.copy(shell0.position); shell2.rotation.copy(shell0.rotation);
          g2.add(shell2);

          lod.addLevel(g0, 0); lod.addLevel(g1, 360); lod.addLevel(g2, 760);
          lod.updateMatrixWorld(true);
          // Exact watertight OBB for the solid grounded planetary crust monolith + ALL 3 basalt slabs + magma core!
          this.colliders.push(makeAutoObbColliderFromMesh(shell0, '崩裂衛星岩殼', 0.90));
          for (const [ox, oy, oz, sx, sy, sz] of slabPositions) {
            const slWorld = new THREE.Vector3(ox, oy, oz).applyMatrix4(lod.matrixWorld);
            this.colliders.push(makeSphereCollider(slWorld, Math.max(sx, sy * 0.68, sz) * 0.94 * s, '行星地殼岩柱'));
          }
          this.colliders.push(makeSphereCollider(new THREE.Vector3(1.5, 2.8, 0.5).applyMatrix4(lod.matrixWorld), 4.6 * s, '地殼熔岩脈'));
        } else {
          // Archetype 5: Petrified Chitin Carapace & Broken Mandible Ruin (異星甲殼廢墟)
          const plates = [];
          for (let p = 0; p < 3; p++) {
            const sc = 1.0 - p * 0.14;
            const pl = new THREE.Mesh(shared.chitin0, mats.chitinShell);
            pl.scale.setScalar(sc);
            pl.position.set(0, 1.5, -9.5 + p * 9.5);
            pl.rotation.set(0.18, 0, Math.PI * 0.10);
            g0.add(pl);
            plates.push({ mesh: pl, r: 18.0, tube: 3.1 * sc * s });

            const pl1 = new THREE.Mesh(shared.chitin1, dMats.chitinShell);
            pl1.scale.setScalar(sc); pl1.position.copy(pl.position); pl1.rotation.copy(pl.rotation);
            g1.add(pl1);

            if (p !== 1) {
              const pl2 = new THREE.Mesh(shared.chitin2, dMats.chitinShell);
              pl2.scale.setScalar(sc); pl2.position.copy(pl.position); pl2.rotation.copy(pl.rotation);
              g2.add(pl2);
            }
          }
          const tk = new THREE.Mesh(shared.tusk0, mats.fossilBone);
          tk.position.set(11.5, 8.5, 13.5);
          tk.rotation.set(0.38, 0, -0.46);
          g0.add(tk);
          const tk1 = new THREE.Mesh(shared.tusk1, dMats.fossilBone);
          tk1.position.copy(tk.position); tk1.rotation.copy(tk.rotation);
          g1.add(tk1);

          lod.addLevel(g0, 0); lod.addLevel(g1, 360); lod.addLevel(g2, 760);
          lod.updateMatrixWorld(true);
          for (const cp of plates) {
            this.colliders.push(makeTorusArcColliderFromMesh(cp.mesh, cp.r, cp.tube, Math.PI * 0.80, '異星甲殼殘片'));
          }
          const tkA = new THREE.Vector3(0, -9.5, 0).applyMatrix4(tk.matrixWorld);
          const tkB = new THREE.Vector3(0, 9.5, 0).applyMatrix4(tk.matrixWorld);
          this.colliders.push(makeCapsuleCollider(tkA, tkB, 2.2 * s, '異星巨蟲斷顎'));
        }

        this.root.add(lod);
        this.lods.push(lod);
        this.ruinOutposts.push({ x: spot.x, y: spot.y, z: spot.z, kind, scale: s, lod });
      }
    }
  }

  // =========================================================================
  // 7. Evenly Distributed Environmental Micro-Debris (48 Varied-Scale Props across
  //    Full Flight Zone — 8×6 Stratified Grid + Multi-tier THREE.LOD + Far Cull!)
  // =========================================================================
  _buildScatteredDebrisField() {
    const mats = getIndustrialMaterials();
    const dMats = mats.distant;
    const rand = mulberry32(42077);

    const spurGeo0 = createCappedTorusGeometry(9.5, 0.95, 10, 18, Math.PI * 0.48);
    const spurGeo1 = createCappedTorusGeometry(9.5, 0.95, 5, 8, Math.PI * 0.48);
    const beamGeo = new THREE.BoxGeometry(1.9, 13.5, 2.1);
    const plateGeo = new THREE.BoxGeometry(5.2, 3.4, 0.9);
    const siloGeo0 = new THREE.CylinderGeometry(2.2, 2.2, 7.6, 9);
    const siloGeo1 = new THREE.CylinderGeometry(2.2, 2.2, 7.6, 5);
    const mastGeo = new THREE.CylinderGeometry(0.28, 0.55, 15.0, 6);
    const dishGeo = new THREE.ConeGeometry(2.8, 1.4, 8);

    // Stratified 10×9 grid (~86 varied-scale debris clusters) carpeting ground between major ruins!
    const cols = 10;
    const rows = 9;
    const xMin = -720, xMax = 720;
    const zMin = -815, zMax = 565;
    const cellW = (xMax - xMin) / cols;
    const cellH = (zMax - zMin) / rows;

    let idx = 0;
    for (let rz = 0; rz < rows; rz++) {
      for (let cx = 0; cx < cols; cx++) {
        const x0 = xMin + (cx + 0.12 + rand() * 0.76) * cellW;
        const z0 = zMin + (rz + 0.12 + rand() * 0.76) * cellH;
        // Keep immediate spawn/extraction pads clear
        if (Math.hypot(x0, z0 - 460) < 62 || Math.hypot(x0, z0 - 535) < 62) continue;

        const spot = findGentleTerrainSpot(x0, z0, {
          maxSlopeDeg: 22,
          searchRadius: 60,
          maxRetries: 22,
          sampleDist: 4.5,
          rand,
          boundsX: 720,
          boundsZMin: -818,
          boundsZMax: 568,
        });

        const s = 0.88 + rand() * 0.92; // Bold 0.88x .. 1.80x ruin debris scale variation!
        const lod = new THREE.LOD();
        const anchorY = sampleFootprintMinY(this.sampleHeight, spot.x, spot.z, 4.8 * s);
        lod.position.set(spot.x, anchorY - 1.8 * s, spot.z);
        alignObjectToSlope(lod, spot.normal, rand() * Math.PI * 2, 15);
        lod.scale.setScalar(s);

        const grp = new THREE.Group();
        const lod1 = new THREE.Group();
        const lod2Empty = new THREE.Group(); // Culled past 820m inside thick FogExp2!

        const kind = idx % 5;
        idx++;

        if (kind === 0) {
          // Fractured planetary rock shard cluster
          const rad = 4.6 + rand() * 3.4;
          const rx = rand() * 0.6, ry = rand(), rzA = rand() * 0.5;
          const rock = new THREE.Mesh(getGeologicalRockGeometry(idx % 4, 0.28, true, 2), mats.planetCrust);
          rock.scale.set(rad * 1.35, rad * 0.82, rad * 0.92);
          rock.position.y = 2.6;
          rock.rotation.set(rx, ry, rzA);
          grp.add(rock);

          const rock1 = new THREE.Mesh(getGeologicalRockGeometry(idx % 4, 0.28, false, 0), dMats.planetCrust);
          rock1.scale.copy(rock.scale); rock1.position.copy(rock.position); rock1.rotation.copy(rock.rotation);
          lod1.add(rock1);

          lod.addLevel(grp, 0); lod.addLevel(lod1, 300); lod.addLevel(lod2Empty, 820);
          lod.updateMatrixWorld(true);
          this.colliders.push(makeAutoObbColliderFromMesh(rock, '碎裂行星岩塊', 0.94));
        } else if (kind === 1) {
          // Broken calcified fossil bone rib spur
          const spur = new THREE.Mesh(spurGeo0, mats.fossilBone);
          spur.position.y = 1.6;
          spur.rotation.set(0.25, 0, 0.35);
          grp.add(spur);

          const spur1 = new THREE.Mesh(spurGeo1, dMats.fossilBone);
          spur1.position.copy(spur.position); spur1.rotation.copy(spur.rotation);
          lod1.add(spur1);

          lod.addLevel(grp, 0); lod.addLevel(lod1, 300); lod.addLevel(lod2Empty, 820);
          lod.updateMatrixWorld(true);
          this.colliders.push(makeTorusArcColliderFromMesh(spur, 9.5, 1.05 * s, Math.PI * 0.48, '斷裂骨刺'));
        } else if (kind === 2) {
          // Snapped megastructure steel girder + busted armor plate
          const beam = new THREE.Mesh(beamGeo, mats.darkIron);
          beam.position.y = 5.4;
          beam.rotation.set(0.32, 0.2, 0.42);
          grp.add(beam);
          const plate = new THREE.Mesh(plateGeo, mats.colonyHull);
          plate.position.set(2.0, 2.8, 0.4);
          plate.rotation.set(-0.2, 0.4, -0.35);
          grp.add(plate);

          const beam1 = new THREE.Mesh(beamGeo, dMats.darkIron);
          beam1.position.copy(beam.position); beam1.rotation.copy(beam.rotation);
          lod1.add(beam1);

          lod.addLevel(grp, 0); lod.addLevel(lod1, 300); lod.addLevel(lod2Empty, 820);
          lod.updateMatrixWorld(true);
          this.colliders.push(makeObbColliderFromMesh(beam, 0.95, 6.75, 1.05, '星環殘骸鋼梁'));
          this.colliders.push(makeObbColliderFromMesh(plate, 2.6, 1.7, 0.45, '殘骸裝甲板'));
        } else if (kind === 3) {
          // Toppled weathered cargo container silo + snapped copper conduit
          const silo = new THREE.Mesh(siloGeo0, mats.cargoHull);
          silo.position.set(0, 2.8, 0);
          silo.rotation.set(0.75, 0.3, 0.95);
          grp.add(silo);
          const plate = new THREE.Mesh(plateGeo, mats.pirateHull);
          plate.position.set(-3.2, 2.0, 2.2);
          plate.rotation.set(0.4, 0.9, -0.25);
          grp.add(plate);

          const silo1 = new THREE.Mesh(siloGeo1, dMats.cargoHull);
          silo1.position.copy(silo.position); silo1.rotation.copy(silo.rotation);
          lod1.add(silo1);

          lod.addLevel(grp, 0); lod.addLevel(lod1, 300); lod.addLevel(lod2Empty, 820);
          lod.updateMatrixWorld(true);
          const siA = new THREE.Vector3(0, -3.8, 0).applyMatrix4(silo.matrixWorld);
          const siB = new THREE.Vector3(0, 3.8, 0).applyMatrix4(silo.matrixWorld);
          this.colliders.push(makeCapsuleCollider(siA, siB, 2.3 * s, '翻覆貨櫃槽'));
          this.colliders.push(makeObbColliderFromMesh(plate, 2.6, 1.7, 0.45, '殘骸裝甲板'));
        } else {
          // Leaning derelict planetary survey / comms mast
          const mast = new THREE.Mesh(mastGeo, mats.darkIron);
          mast.position.set(0, 6.2, 0);
          mast.rotation.set(0.18, 0, -0.28);
          grp.add(mast);
          const dish = new THREE.Mesh(dishGeo, mats.copperPipe);
          dish.position.set(2.2, 11.4, 1.1);
          dish.rotation.set(0.85, 0.4, -0.45);
          grp.add(dish);

          const mast1 = new THREE.Mesh(mastGeo, dMats.darkIron);
          mast1.position.copy(mast.position); mast1.rotation.copy(mast.rotation);
          lod1.add(mast1);

          lod.addLevel(grp, 0); lod.addLevel(lod1, 300); lod.addLevel(lod2Empty, 820);
          lod.updateMatrixWorld(true);
          const mBot = new THREE.Vector3(0, -7.2, 0).applyMatrix4(mast.matrixWorld);
          const mTop = new THREE.Vector3(0, 7.2, 0).applyMatrix4(mast.matrixWorld);
          this.colliders.push(makeCapsuleCollider(mBot, mTop, 0.9 * s, '廢棄通訊塔'));
          const dPos = new THREE.Vector3(0, 0, 0).applyMatrix4(dish.matrixWorld);
          this.colliders.push(makeSphereCollider(dPos, 2.6 * s, '通訊碟盤'));
        }

        this.root.add(lod);
        this.lods.push(lod);
      }
    }
  }

  // =========================================================================
  // 7. Per-Run Randomized Collectible Caches & Roguelike Augment Cores!
  // =========================================================================
  _buildCacheVisual(isAugmentCore, colorHex) {
    const mats = getIndustrialMaterials();
    const group = new THREE.Group();

    if (isAugmentCore) {
      // Heavy Industrial Golden-Teal Tactical Overclock Core (Gyroscopic Relic Capsule!)
      const coreMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(0.45, 1.75, 1.65),
      });
      const oct = new THREE.Mesh(new THREE.OctahedronGeometry(1.45, 0), coreMat);
      group.add(oct);

      const cageA = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.14, 6, 18), mats.darkIron);
      group.add(cageA);
      const cageB = new THREE.Mesh(new THREE.TorusGeometry(2.85, 0.12, 6, 18), mats.copperPipe);
      cageB.rotation.x = Math.PI / 2;
      group.add(cageB);

      const glowHalo = new THREE.Mesh(
        new THREE.RingGeometry(2.9, 3.3, 24),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(0.38, 1.45, 1.38),
          transparent: true,
          opacity: 0.55,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      );
      group.add(glowHalo);
      return { group, spinA: cageA, spinB: cageB, inner: oct };
    }

    // Randomized Interior Substance Salvage Capsule (Bolted industrial relic container + tinted beacon ring!)
    const shell = new THREE.Mesh(new THREE.OctahedronGeometry(1.35, 0), mats.cargoHull);
    shell.scale.set(1.0, 1.25, 1.0);
    group.add(shell);

    const band = new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.11, 6, 16), mats.darkIron);
    band.rotation.x = Math.PI / 2;
    group.add(band);

    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 8, 6),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(colorHex).multiplyScalar(1.75) })
    );
    beacon.position.y = 1.95;
    group.add(beacon);

    return { group, spinA: band, spinB: null, inner: shell };
  }

  resetForSortie(runSeed = Math.floor(1000 + Math.random() * 8999)) {
    this.runSeed = runSeed;
    const rand = mulberry32(runSeed);

    for (const c of this.caches) this.lootRoot.remove(c.group);
    this.caches = [];

    // 1. Randomly pick 2 Landmarks as this run's "Hot Anomaly Zones"!
    for (const lm of this.landmarks) lm.hotMod = null;
    const shuffledLm = [...this.landmarks].sort(() => rand() - 0.5);
    shuffledLm[0].hotMod = HOT_MODIFIERS[Math.floor(rand() * HOT_MODIFIERS.length)];
    shuffledLm[1].hotMod = HOT_MODIFIERS[(Math.floor(rand() * HOT_MODIFIERS.length) + 1) % HOT_MODIFIERS.length];

    // 2. Populate each landmark's interior with per-run randomized substance caches!
    for (const lm of this.landmarks) {
      const slotIndices = lm.slots.map((_, i) => i).sort(() => rand() - 0.5);
      const numCaches = 2 + (rand() < 0.60 ? 1 : 0);

      for (let k = 0; k < Math.min(numCaches, slotIndices.length); k++) {
        const baseSlot = lm.slots[slotIndices[k]];
        const jitterX = (rand() - 0.5) * 6.0;
        const jitterZ = (rand() - 0.5) * 6.0;
        const px = baseSlot.x + jitterX;
        const pz = baseSlot.z + jitterZ;
        const minGy = this.sampleHeight(px, pz) + 4.5;
        const py = Math.max(minGy, baseSlot.y + (rand() - 0.5) * 3.5);

        // Pick randomized substance weighted by landmark lore & hot-zone modifier
        const pool = RELIC_CACHE_TYPES;
        let picked;
        const r = rand();
        if (lm.hotMod && lm.hotMod.rareBias && r < 0.45) {
          picked = pool[3]; // void_singularity
        } else if (lm.hotMod && lm.hotMod.alloyBias && r < 0.62) {
          picked = pool[2]; // ancient_alloy (metal)
        } else if (lm.id === 'leviathan' && r < 0.52) {
          picked = pool[1]; // leviathan_marrow
        } else if (lm.id === 'moonlet' && r < 0.52) {
          picked = pool[0]; // star_shard
        } else if ((lm.id === 'ring_arch' || lm.id === 'derelict_ark') && r < 0.55) {
          picked = pool[2]; // ancient_alloy
        } else {
          picked = pool[Math.floor(rand() * pool.length)];
        }

        const yieldBonus = lm.hotMod && lm.hotMod.yieldBonus ? lm.hotMod.yieldBonus : 0;
        const amount =
          picked.amountMin +
          Math.floor(rand() * (picked.amountMax - picked.amountMin + 1)) +
          yieldBonus;

        const vis = this._buildCacheVisual(false, picked.colorHex);
        vis.group.position.set(px, py, pz);
        this.lootRoot.add(vis.group);
        this.caches.push({
          id: `cache_${lm.id}_${k}`,
          landmarkId: lm.id,
          landmarkName: lm.name,
          isAugmentCore: false,
          archetype: picked,
          rewardType: picked.rewardType,
          amount,
          creditBonus: picked.creditBonus,
          label: picked.name,
          colorHex: picked.colorHex,
          position: new THREE.Vector3(px, py, pz),
          baseY: py,
          phase: rand() * Math.PI * 2,
          collected: false,
          ...vis,
        });
      }
    }

    return {
      runSeed,
      hotLandmarks: this.landmarks.filter((l) => l.hotMod).map((l) => ({ name: l.name, mod: l.hotMod.label })),
    };
  }

  setLootVisible(vis) {
    this.lootRoot.visible = Boolean(vis);
  }

  getLandmarkAt(pos) {
    for (const lm of this.landmarks) {
      if (pos.distanceTo(lm.center) <= lm.entryRadius) {
        return lm;
      }
    }
    return null;
  }

  update(dt, time, shipPos, tractorRadius, onCollectCache) {
    // Animate subtle aviation beacons & floating orbital rock debris
    const blink = Math.sin(time * 3.4) > 0.35;
    for (const st of this.beaconStrobes) st.visible = blink;

    for (const d of this.driftingDebris) {
      d.mesh.position.y = d.baseY + Math.sin(time * d.speed + d.phase) * 1.4;
      d.mesh.rotation.y += dt * 0.14;
      d.mesh.rotation.x += dt * 0.08;
    }

    if (!this.lootRoot.visible || !shipPos) return;

    const pullRange = Math.max(16, tractorRadius * 0.55);
    for (const c of this.caches) {
      if (c.collected) continue;
      c.inner.rotation.y += dt * (c.isAugmentCore ? 1.8 : 1.1);
      c.spinA.rotation.z += dt * 1.3;
      if (c.spinB) c.spinB.rotation.y -= dt * 1.6;

      // Gentle hover + magnetic pull when player flies inside the wreck/ribcage!
      const dist = shipPos.distanceTo(c.position);
      if (dist < pullRange) {
        const pullDir = shipPos.clone().sub(c.position).normalize();
        c.position.addScaledVector(pullDir, Math.min(dist, 34 * dt));
      } else {
        c.position.y = c.baseY + Math.sin(time * 2.1 + c.phase) * 0.65;
      }
      c.group.position.copy(c.position);

      if (dist < 7.2) {
        const ok = onCollectCache(c);
        if (ok) {
          c.collected = true;
          this.lootRoot.remove(c.group);
        }
      }
    }
  }
}
