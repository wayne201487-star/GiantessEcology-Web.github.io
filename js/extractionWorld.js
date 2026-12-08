import * as THREE from 'three';
import { getIndustrialMaterials, getGeologicalRockGeometry } from './industrialMaterials.js';
import { makeSphereCollider, makeCapsuleCollider } from './colliders.js';
import { findGentleTerrainSpot, alignObjectToSlope } from './terrain.js';

/**
 * Rich, Detailed Space-Opera Geological & Industrial Extraction World:
 * - T1 表皮角質巨脈 (KERATIN — multi-tiered geological rock shelf + glowing raw amber-gold keratin crystal
 *   seams + weathered abandoned colonial mining drill derrick, rusted ore-pipes & warm worklight gantry!)
 * - T2 高純度腳汗滷水湖 (SWEAT — valley-snapped geothermal caustic brine spring ringed by terraced white-ivory
 *   mineral salt-crust banks, corroded siphon pipes, mineral chimneys & rising animated thermal steam plumes!)
 * - T3 巨型「黑色形體」礦構 (DARK_CORE — towering fractured obsidian basalt spires with deep glowing thermal
 *   fissures and slowly orbiting gravity-suspended carbon rock shards!)
 * - Heavy Industrial Orbital Extraction Rig (steel gantry + restrained searchlight haze)
 */
export class ExtractionWorld {
  constructor(worldScene, sampleHeight) {
    this.worldScene = worldScene;
    this.sampleHeight = sampleHeight;

    this.root = new THREE.Group();
    this.root.name = 'Extraction_World_Objects';
    this.worldScene.add(this.root);

    this.nodes = [];
    this.nodeLods = [];
    this.lootPods = [];
    this.strobes = [];
    this.orbitShards = [];
    this.colliders = [];
    this.beaconColliders = [];
    this.beaconPos = new THREE.Vector3(0, 0, 535);
    this.beaconRadius = 11.0;
    this.beaconMesh = this._createExtractionBeacon();
    this.root.add(this.beaconMesh.group);

    this.sweatPoolMats = [];
    this.monolithMats = [];

    // Shared mineral materials (created once for top performance!)
    this._sharedMats = this._buildMineralMaterials();
  }

  getLodStats() {
    let lod0 = 0, lod1 = 0, lod2 = 0;
    for (const lod of this.nodeLods) {
      if (!lod.parent) continue;
      const lvl = lod.getCurrentLevel();
      if (lvl === 0) lod0++;
      else if (lvl === 1) lod1++;
      else lod2++;
    }
    return { total: this.nodeLods.length, lod0, lod1, lod2 };
  }

  getColliders() {
    return this.beaconColliders.concat(this.colliders);
  }

  removeNode(node) {
    if (!node) return;
    if (node.group) this.root.remove(node.group);
    if (node.id) {
      this.colliders = this.colliders.filter((c) => c.nodeId !== node.id);
    }
  }

  _buildMineralMaterials() {
    const mats = getIndustrialMaterials();

    const workLampMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(1.95, 1.32, 0.52),
    });

    return {
      shaleRock: mats.planetCrust,
      ochreShelf: mats.keratinOre,
      keratinCrystal: mats.keratinCrystal,
      saltCrust: mats.saltCrust,
      workLampMat,
      darkShardMat: mats.darkShard,
    };
  }

  _rebuildBeaconColliders(bx, by, bz) {
    const s = 0.36;
    this.beaconColliders = [
      makeSphereCollider(new THREE.Vector3(bx, by + 0.5 * s, bz), 5.0 * s, '撤離平台'),
    ];
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      const px = bx + Math.cos(a) * 8.4 * s;
      const pz = bz + Math.sin(a) * 8.4 * s;
      this.beaconColliders.push(
        makeCapsuleCollider(
          new THREE.Vector3(px, by, pz),
          new THREE.Vector3(px, by + 15.0 * s, pz),
          0.65 * s,
          '撤離塔架'
        )
      );
    }
  }

  _createExtractionBeacon() {
    const mats = getIndustrialMaterials();
    const group = new THREE.Group();
    const spot = findGentleTerrainSpot(this.beaconPos.x, this.beaconPos.z, {
      maxSlopeDeg: 18,
      searchRadius: 55,
      maxRetries: 24,
      boundsZMax: 580,
    });
    this.beaconPos.set(spot.x, spot.y, spot.z);
    group.position.set(spot.x, spot.y - 0.45, spot.z);
    alignObjectToSlope(group, spot.normal, 0, 8);
    group.scale.setScalar(0.36);
    this._rebuildBeaconColliders(spot.x, spot.y, spot.z);

    const pad = new THREE.Mesh(new THREE.CylinderGeometry(9.2, 11.4, 2.0, 12), mats.colonyHull);
    pad.position.y = 0.8;
    group.add(pad);

    const strobeGreenMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(0.35, 1.35, 0.72),
    });
    const strobeAmberMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(1.65, 1.05, 0.30),
    });

    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.95, 14.5, 0.95), mats.darkIron);
      pylon.position.set(Math.cos(a) * 8.4, 7.2, Math.sin(a) * 8.4);
      group.add(pylon);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.55, 1.15), i % 2 === 0 ? strobeGreenMat : strobeAmberMat);
      cap.position.set(Math.cos(a) * 8.4, 14.8, Math.sin(a) * 8.4);
      group.add(cap);
      this.strobes.push(cap);
    }

    const ringMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(0.24, 1.15, 0.68),
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const baseRing = new THREE.Mesh(new THREE.RingGeometry(7.8, 8.8, 36), ringMat);
    baseRing.rotation.x = -Math.PI / 2;
    baseRing.position.y = 1.85;
    group.add(baseRing);

    const beamMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(0.20, 0.85, 0.56),
      transparent: true,
      opacity: 0.055,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(5.0, 8.2, 135, 20, 1, true), beamMat);
    beam.position.y = 68;
    group.add(beam);

    const holoRings = [];
    for (let i = 0; i < 2; i++) {
      const hr = new THREE.Mesh(new THREE.TorusGeometry(7.0, 0.12, 6, 32), ringMat);
      hr.rotation.x = Math.PI / 2;
      hr.position.y = 5 + i * 24;
      group.add(hr);
      holoRings.push(hr);
    }

    return { group, beam, beamMat, ringMat, holoRings };
  }

  _snapToValleyTrough(x0, z0) {
    let x = x0;
    let z = z0;
    const eps = 2.0;
    for (let step = 0; step < 32; step++) {
      const hx = this.sampleHeight(x + eps, z) - this.sampleHeight(x - eps, z);
      const hz = this.sampleHeight(x, z + eps) - this.sampleHeight(x, z - eps);
      const gradLen = Math.hypot(hx, hz);
      if (gradLen < 0.05) break;
      const move = Math.min(3.2, gradLen * 1.6);
      x -= (hx / gradLen) * move;
      z -= (hz / gradLen) * move;
      x = THREE.MathUtils.clamp(x, -710, 710);
      z = THREE.MathUtils.clamp(z, -810, 540);
    }
    const spot = findGentleTerrainSpot(x, z, {
      maxSlopeDeg: 22,
      searchRadius: 72,
      maxRetries: 26,
      sampleDist: 4.5,
      rand: () => ((Math.sin((x + z) * 12.9898) * 43758.5453) % 1 + 1) % 1,
      boundsX: 710,
      boundsZMin: -810,
      boundsZMax: 545,
    });
    return spot;
  }

  // =========================================================================
  // T1 表皮角質巨脈 — Multi-Tiered THREE.LOD Terraced Rock Shelf + Derrick Rig!
  // =========================================================================
  _createKeratinVeinNode(x0, z0, id, rand = Math.random, scaleMul = 1.0) {
    const mats = getIndustrialMaterials();
    const dMats = mats.distant;
    const sm = this._sharedMats;
    const nodeScale = 0.28 * scaleMul; // Proportional to 0.145x starship with organic size variety!
    const spot = findGentleTerrainSpot(x0, z0, {
      maxSlopeDeg: 22,
      searchRadius: 82,
      maxRetries: 26,
      sampleDist: 4.0,
      rand,
      boundsX: 710,
      boundsZMin: -810,
      boundsZMax: 550,
    });
    const x = spot.x;
    const z = spot.z;
    const gy = spot.y;

    const lod = new THREE.LOD();
    lod.position.set(x, gy - 1.15 * scaleMul, z);
    alignObjectToSlope(lod, spot.normal, ((x * 13.7 + z * 7.3) % 6.28), 15);
    lod.scale.setScalar(nodeScale);

    // --- LOD0 (< 280m): Full PBR geological outcrop + crystals + colonial mining derrick ---
    const group = new THREE.Group();

    const baseSlabs = [
      [0.0, 2.2, 0.0, 10.5, 4.8, 7.6, 0.06, 0.25, -0.05, sm.ochreShelf],
      [-6.8, 1.6, 3.6, 7.2, 3.6, 5.4, -0.10, 1.05, 0.08, sm.ochreShelf],
      [7.2, 1.8, -3.2, 7.8, 3.8, 5.2, 0.09, -0.65, -0.07, sm.ochreShelf],
      [1.2, 4.4, -1.0, 6.4, 3.6, 4.6, -0.05, 0.80, 0.06, sm.ochreShelf],
      [-3.8, 3.4, -4.4, 5.4, 3.0, 4.0, 0.08, 2.15, -0.08, sm.shaleRock],
      [4.5, 3.2, 4.2, 5.0, 2.8, 3.8, -0.12, -1.35, 0.10, sm.shaleRock],
    ];
    baseSlabs.forEach(([ox, oy, oz, sx, sy, sz, rx, ry, rz, mat], idx) => {
      const m = new THREE.Mesh(getGeologicalRockGeometry(idx % 4, 0.25, true, 2), mat);
      m.scale.set(sx, sy, sz);
      m.position.set(ox, oy, oz);
      m.rotation.set(rx, ry, rz);
      group.add(m);
    });

    const crystalConfigs = [
      [-1.5, 5.4, 0.8, 1.9, 5.6, 1.6, 0.22, 0.4, -0.28],
      [2.6, 5.0, -1.4, 1.6, 4.8, 1.5, -0.24, 1.2, 0.24],
      [-4.6, 3.8, 2.2, 1.4, 3.8, 1.3, 0.30, -0.6, 0.22],
      [5.2, 3.6, 1.8, 1.5, 4.0, 1.4, -0.18, 0.9, -0.32],
      [0.4, 6.2, -2.6, 1.3, 4.2, 1.2, 0.16, 1.8, 0.18],
      [-0.8, 4.2, 4.0, 1.8, 2.6, 1.5, -0.35, 0.2, 0.14],
    ];
    for (const [cx, cy, cz, sx, sy, sz, rx, ry, rz] of crystalConfigs) {
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(sx * 0.26, sx, sy, 8), sm.keratinCrystal);
      spire.position.set(cx, cy, cz);
      spire.rotation.set(rx, ry, rz);
      group.add(spire);
    }

    const derrick = new THREE.Group();
    derrick.position.set(4.8, 3.4, 2.8);
    derrick.rotation.set(0.06, -0.5, -0.09);

    for (const [lx, lz] of [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 10.5, 5), mats.darkIron);
      leg.position.set(lx * 0.72, 4.6, lz * 0.72);
      leg.rotation.set(lz * 0.08, 0, -lx * 0.08);
      derrick.add(leg);
    }
    const platform = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.38, 3.2), mats.colonyHull);
    platform.position.y = 5.4;
    derrick.add(platform);

    const drillShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 9.2, 6), mats.copperPipe);
    drillShaft.position.y = 4.2;
    derrick.add(drillShaft);

    const oreHopper = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.8, 1.6), mats.cargoHull);
    oreHopper.position.set(-2.4, 1.6, 0.6);
    derrick.add(oreHopper);

    const chutePipe = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 4.2, 6), mats.copperPipe);
    chutePipe.position.set(-1.3, 3.4, 0.3);
    chutePipe.rotation.z = 0.75;
    derrick.add(chutePipe);

    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.42, 0.55), sm.workLampMat);
    lamp.position.set(0, 9.8, 0);
    derrick.add(lamp);
    this.strobes.push(lamp);
    group.add(derrick);

    // --- LOD1 (280m..640m): Low-poly rock mounds + 2 matte crystals + simplified derrick (-94% tris!) ---
    const lod1 = new THREE.Group();
    for (let idx = 0; idx < 3; idx++) {
      const [ox, oy, oz, sx, sy, sz, rx, ry, rz] = baseSlabs[idx];
      const m1 = new THREE.Mesh(getGeologicalRockGeometry(idx, 0.25, false, 0), dMats.keratinOre);
      m1.scale.set(sx, sy, sz); m1.position.set(ox, oy, oz); m1.rotation.set(rx, ry, rz);
      lod1.add(m1);
    }
    for (let idx = 0; idx < 2; idx++) {
      const [cx, cy, cz, sx, sy, , rx, ry, rz] = crystalConfigs[idx];
      const sp1 = new THREE.Mesh(new THREE.ConeGeometry(sx, sy, 5), dMats.keratinCrystal);
      sp1.position.set(cx, cy, cz); sp1.rotation.set(rx, ry, rz);
      lod1.add(sp1);
    }
    const derrickProxy = new THREE.Mesh(new THREE.BoxGeometry(2.6, 9.5, 2.6), dMats.darkIron);
    derrickProxy.position.set(4.8, 7.8, 2.8);
    lod1.add(derrickProxy);

    // --- LOD2 (640m..1020m): Single 20-tri matte amber rock silhouette; culled past 1020m ---
    const lod2 = new THREE.Group();
    const farMound = new THREE.Mesh(getGeologicalRockGeometry(0, 0.22, false, 0), dMats.keratinOre);
    farMound.scale.set(12.5, 5.8, 9.5);
    farMound.position.set(0, 2.8, 0);
    lod2.add(farMound);

    const lod3Empty = new THREE.Group();

    lod.addLevel(group, 0);
    lod.addLevel(lod1, 260);
    lod.addLevel(lod2, 560);
    lod.addLevel(lod3Empty, 920);
    lod.updateMatrixWorld(true);

    // Solid colliders covering central shelf, both flanking rock terraces, upper crystals & drill derrick!
    const tag = (c) => { c.nodeId = id; return c; };
    const rockCenter = new THREE.Vector3(0, 2.8, 0).applyMatrix4(lod.matrixWorld);
    this.colliders.push(tag(makeSphereCollider(rockCenter, 3.25 * scaleMul, '表皮角質礦脈')));
    const leftRock = new THREE.Vector3(-6.4, 2.0, 2.8).applyMatrix4(lod.matrixWorld);
    this.colliders.push(tag(makeSphereCollider(leftRock, 2.25 * scaleMul, '表皮角質礦脈')));
    const rightRock = new THREE.Vector3(6.6, 2.0, -2.6).applyMatrix4(lod.matrixWorld);
    this.colliders.push(tag(makeSphereCollider(rightRock, 2.35 * scaleMul, '表皮角質礦脈')));
    const crystalTop = new THREE.Vector3(0.4, 6.2, -0.4).applyMatrix4(lod.matrixWorld);
    this.colliders.push(tag(makeSphereCollider(crystalTop, 1.85 * scaleMul, '角質結晶簇')));
    const derrickBot = new THREE.Vector3(4.8, 2.5, 2.8).applyMatrix4(lod.matrixWorld);
    const derrickTop = new THREE.Vector3(4.8, 12.5, 2.8).applyMatrix4(lod.matrixWorld);
    this.colliders.push(tag(makeCapsuleCollider(derrickBot, derrickTop, 1.05 * scaleMul, '採礦鑽井架')));

    this.root.add(lod);
    this.nodeLods.push(lod);
    return {
      id,
      type: 'keratin',
      tier: 1,
      label: '表皮角質巨脈',
      colorHex: '#e59a3a',
      position: new THREE.Vector3(x, gy + 1.55 * scaleMul, z),
      group: lod,
      mineTime: 2.8,
      progress: 0,
      depleted: false,
      yieldMin: 2,
      yieldMax: 3,
      hazardRadius: 0,
    };
  }

  // =========================================================================
  // T2 高純度腳汗滷水池 — Enlarged Basin-Flooded Geothermal Valley Brine Lake!
  // =========================================================================
  _createSweatLagoonNode(x0, z0, id, scaleMul = 1.0) {
    const mats = getIndustrialMaterials();
    const dMats = mats.distant;
    const sm = this._sharedMats;
    // Grand valley-lake scale (~54m–68m wide!) flooded naturally up into the dermal trough!
    const nodeScale = 0.96 * scaleMul;
    const trough = this._snapToValleyTrough(x0, z0);
    const x = trough.x;
    const z = trough.z;
    const gy = trough.y;

    // Measure surrounding basin rim height so the water floods UP into the canyon depression
    // naturally (instead of getting buried under sloping valley walls!)
    const probeR = 16.0 * scaleMul;
    const ringHeights = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ringHeights.push(this.sampleHeight(x + Math.cos(a) * probeR, z + Math.sin(a) * probeR));
    }
    ringHeights.sort((a, b) => a - b);
    const basinRimY = (ringHeights[2] + ringHeights[3] + ringHeights[4]) / 3.0;
    const fillDepth = THREE.MathUtils.clamp((basinRimY - gy) * 0.78 + 2.4, 3.6, 11.5);
    const waterY = gy + fillDepth;

    const lod = new THREE.LOD();
    lod.position.set(x, waterY, z);
    lod.scale.setScalar(nodeScale);

    // --- LOD0 (< 480m): Full Dual-Scrolling Rippling Water + Normal Map + Shoreline Salt Banks ---
    const group = new THREE.Group();

    const poolMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uWaterMap: { value: mats.textures.sweatWaterAlb },
        uWaterNormal: { value: mats.textures.sweatWaterNrm },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        varying vec3 vWorldPos;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform sampler2D uWaterMap;
        uniform sampler2D uWaterNormal;
        varying vec2 vUv;
        varying vec3 vWorldPos;

        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          float r = length(p);
          if (r > 1.0) discard;
          float ang = atan(p.y, p.x + 0.0001);
          float shoreWarp = 0.86 + 0.09 * sin(ang * 3.0 + 0.8) + 0.06 * cos(ang * 5.0 - 1.2);
          float nr = r / max(shoreWarp, 0.2);
          if (nr > 1.0) discard;

          vec3 viewVec = cameraPosition - vWorldPos;
          float dist = length(viewVec);
          float mipBias = smoothstep(110.0, 480.0, dist) * 3.0;
          float fineFade = 1.0 - smoothstep(200.0, 470.0, dist);

          // Crisp high-tiling photographic water ripples matched to the enlarged geothermal lake
          vec2 uvA = vUv * 5.2 + vec2(uTime * 0.022, uTime * 0.013);
          vec2 uvB = vUv * 6.8 + vec2(-uTime * 0.016, uTime * 0.024) + vec2(0.37, 0.61);

          vec3 texA = texture2D(uWaterMap, uvA, mipBias).rgb;
          vec3 texB = texture2D(uWaterMap, uvB, mipBias).rgb;
          vec3 waterAlb = mix(texA, texB, 0.46);
          waterAlb = pow(max(waterAlb, vec3(0.0001)), vec3(2.05)) * 1.55;

          vec3 N = vec3(0.0, 1.0, 0.0);
          float spec = 0.0;
          float fres = 0.0;
          vec3 L = normalize(vec3(-0.42, 0.35, 0.84));
          if (fineFade > 0.01) {
            vec3 nA = texture2D(uWaterNormal, uvA, mipBias).rgb * 2.0 - 1.0;
            vec3 nB = texture2D(uWaterNormal, uvB, mipBias).rgb * 2.0 - 1.0;
            N = normalize(vec3((nA.x + nB.x) * 0.52 * fineFade, 1.0, (nA.y + nB.y) * 0.52 * fineFade));
            vec3 V = viewVec / max(dist, 0.0001);
            vec3 H = normalize(L + V);
            spec = pow(max(dot(N, H), 0.0), 56.0) * 0.68 * fineFade;
            fres = pow(max(1.0 - clamp(dot(N, V), 0.0, 1.0), 0.0001), 3.0) * fineFade;
          }

          vec3 skyRefl = vec3(0.20, 0.28, 0.38);
          float wetEdge = smoothstep(1.0, 0.72, nr);
          float foamEdge = smoothstep(0.72, 0.90, nr) * smoothstep(1.0, 0.86, nr);

          vec3 col = waterAlb * (0.76 + 0.36 * max(dot(N, L), 0.0))
                   + skyRefl * fres * 0.72
                   + vec3(0.75, 0.94, 0.96) * spec
                   + vec3(0.45, 0.54, 0.52) * foamEdge * 0.45;

          float fogT = 1.0 - exp(-pow(dist * 0.00105, 2.0));
          col = mix(col, vec3(0.095, 0.078, 0.108), clamp(fogT, 0.0, 0.88));

          float alpha = clamp(wetEdge * 0.92 + foamEdge * 0.22, 0.0, 0.95);
          gl_FragColor = vec4(clamp(col, vec3(0.0), vec3(2.2)), alpha);
        }
      `,
    });
    this.sweatPoolMats.push(poolMat);

    const pool = new THREE.Mesh(new THREE.CircleGeometry(30.0, 48), poolMat);
    pool.rotation.x = -Math.PI / 2;
    group.add(pool);

    // Ray-march 12 rays outward from basin center to place salt-crust ledges right on the REAL waterline!
    const shorePoints = [];
    const rimCount = 12;
    for (let i = 0; i < rimCount; i++) {
      const a = (i / rimCount) * Math.PI * 2 + 0.15;
      let hitR = 23.0;
      for (let stepR = 7.0; stepR <= 26.5; stepR += 2.2) {
        const wx = x + Math.cos(a) * stepR * nodeScale;
        const wz = z + Math.sin(a) * stepR * nodeScale;
        if (this.sampleHeight(wx, wz) >= waterY - 0.55) {
          hitR = stepR;
          break;
        }
      }
      shorePoints.push({ a, r: hitR });
      const shelf = new THREE.Mesh(getGeologicalRockGeometry(i % 4, 0.20, true, 2), sm.saltCrust);
      shelf.scale.set(4.6 + (i % 2) * 1.6, 0.95 + (i % 3) * 0.30, 3.1);
      shelf.position.set(Math.cos(a) * hitR, -0.25, Math.sin(a) * hitR);
      shelf.rotation.set(0.05, -a, 0.05);
      group.add(shelf);
    }

    // --- LOD1 (480m..1050m): Lightweight matte lake disc + 6 low-poly shoreline salt mounds ---
    const lod1 = new THREE.Group();
    const pool1 = new THREE.Mesh(new THREE.CircleGeometry(28.5, 18), dMats.sweatWater);
    pool1.rotation.x = -Math.PI / 2;
    lod1.add(pool1);
    for (let i = 0; i < rimCount; i += 2) {
      const sp = shorePoints[i];
      const sh1 = new THREE.Mesh(getGeologicalRockGeometry(i % 4, 0.20, false, 0), dMats.saltCrust);
      sh1.scale.set(5.6, 1.10, 3.4);
      sh1.position.set(Math.cos(sp.a) * sp.r, -0.25, Math.sin(sp.a) * sp.r);
      sh1.rotation.y = -sp.a;
      lod1.add(sh1);
    }

    // --- LOD2 (>= 1050m): Single 14-tri soft matte brine lake disc ---
    const lod2 = new THREE.Group();
    const pool2 = new THREE.Mesh(new THREE.CircleGeometry(27.5, 14), dMats.sweatWater);
    pool2.rotation.x = -Math.PI / 2;
    lod2.add(pool2);

    lod.addLevel(group, 0);
    lod.addLevel(lod1, 480);
    lod.addLevel(lod2, 1050);
    lod.updateMatrixWorld(true);

    const tag = (c) => { c.nodeId = id; return c; };
    // Solid colliders for ALL 12 shoreline salt-crust rock ledges!
    for (let i = 0; i < shorePoints.length; i++) {
      const sp = shorePoints[i];
      const shW = new THREE.Vector3(Math.cos(sp.a) * sp.r, 0.1, Math.sin(sp.a) * sp.r).applyMatrix4(lod.matrixWorld);
      this.colliders.push(tag(makeSphereCollider(shW, (3.2 + (i % 2) * 0.9) * nodeScale, '滷水湖鹽結晶岸岩')));
    }

    for (let i = 0; i < 3; i++) {
      const sp = shorePoints[(i * 4) % rimCount];
      const rad = Math.max(5.5, sp.r * 0.62);
      const cx = Math.cos(sp.a) * rad;
      const cz = Math.sin(sp.a) * rad;
      const h = 3.6 + i * 0.85;

      const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.75, h, 9), sm.saltCrust);
      chimney.position.set(cx, h * 0.32, cz);
      group.add(chimney);

      const cBot = new THREE.Vector3(cx, -1.0, cz).applyMatrix4(lod.matrixWorld);
      const cTop = new THREE.Vector3(cx, h * 0.85, cz).applyMatrix4(lod.matrixWorld);
      this.colliders.push(tag(makeCapsuleCollider(cBot, cTop, 1.65 * scaleMul, '地熱礦鹽煙囪')));
    }

    // Keep the industrial siphon pump rig realistically proportioned right along the waterline!
    const pumpShore = shorePoints[1];
    const px = Math.cos(pumpShore.a) * Math.max(8.0, pumpShore.r * 0.88);
    const pz = Math.sin(pumpShore.a) * Math.max(8.0, pumpShore.r * 0.88);
    const pumpRig = new THREE.Group();
    pumpRig.position.set(px, 0.25, pz);
    pumpRig.rotation.y = -pumpShore.a + Math.PI;
    pumpRig.scale.setScalar(0.52);
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.5, 4.6, 10), mats.colonyHull);
    tank.position.y = 2.0;
    pumpRig.add(tank);
    const siphonArm = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 9.0, 7), mats.copperPipe);
    siphonArm.rotation.z = 1.05;
    siphonArm.position.set(-3.6, 1.4, 0);
    pumpRig.add(siphonArm);
    const beaconLed = new THREE.Mesh(
      new THREE.SphereGeometry(0.34, 8, 6),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0.38, 1.48, 1.42) })
    );
    beaconLed.position.set(0, 4.6, 0);
    pumpRig.add(beaconLed);
    this.strobes.push(beaconLed);
    group.add(pumpRig);

    const pumpCenter = new THREE.Vector3(px, 1.5, pz).applyMatrix4(lod.matrixWorld);
    this.colliders.push(tag(makeSphereCollider(pumpCenter, 2.0 * scaleMul, '滷水抽吸泵')));

    this.root.add(lod);
    this.nodeLods.push(lod);
    return {
      id,
      type: 'sweat',
      tier: 2,
      label: '高純度腳汗滷水湖',
      colorHex: '#5ec8b8',
      position: new THREE.Vector3(x, waterY + 1.8, z),
      group: lod,
      mineTime: 4.5,
      progress: 0,
      depleted: false,
      yieldMin: 2,
      yieldMax: 3,
      hazardRadius: 28.5 * scaleMul,
    };
  }

  // =========================================================================
  // T3 巨型「黑色形體」礦構 — Multi-Tiered THREE.LOD Fractured Obsidian Spires
  // =========================================================================
  _createDarkMonolithNode(x0, z0, id, rand = Math.random, scaleMul = 1.0) {
    const mats = getIndustrialMaterials();
    const dMats = mats.distant;
    const sm = this._sharedMats;
    const nodeScale = 0.38 * scaleMul;
    const spot = findGentleTerrainSpot(x0, z0, {
      maxSlopeDeg: 22,
      searchRadius: 88,
      maxRetries: 26,
      sampleDist: 5.0,
      rand,
      boundsX: 710,
      boundsZMin: -815,
      boundsZMax: 520,
    });
    const x = spot.x;
    const z = spot.z;
    const gy = spot.y;

    const lod = new THREE.LOD();
    lod.position.set(x, gy - 2.4 * scaleMul, z);
    alignObjectToSlope(lod, spot.normal, (x * 0.05 + z * 0.03), 12);
    lod.scale.setScalar(nodeScale);

    // --- LOD0 (< 360m): Full PBR obsidian spires + pulsing emissive veins + 5 orbiting shards ---
    const group = new THREE.Group();

    const darkMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color().setRGB(1.58, 1.52, 1.84),
      map: mats.textures.chitinAlb,
      normalMap: mats.textures.chitinNrm,
      normalScale: new THREE.Vector2(1.55, 1.55),
      emissive: new THREE.Color('#a442f5'),
      emissiveMap: mats.textures.keratinEms,
      emissiveIntensity: 1.15,
      roughness: 0.46,
      metalness: 0.30,
      envMapIntensity: 0.95,
      flatShading: false,
    });
    this.monolithMats.push(darkMat);

    const pillars = [
      [0.0, 17.0, 0.0, 6.8, 38.0, 0.08, -0.06],
      [-7.8, 11.5, 4.2, 4.8, 25.5, -0.24, 0.18],
      [7.4, 10.6, -4.4, 4.4, 23.0, 0.20, -0.25],
      [2.2, 8.2, 6.8, 3.8, 17.5, 0.14, 0.22],
      [-4.2, 7.6, -6.5, 3.6, 16.5, -0.18, -0.16],
    ];
    pillars.forEach(([ox, oy, oz, r, h, rx, rz], idx) => {
      const m = new THREE.Mesh(getGeologicalRockGeometry(idx % 4, 0.28, true, 2), darkMat);
      m.scale.set(r * 0.92, h * 0.5, r * 0.90);
      m.position.set(ox, oy, oz);
      m.rotation.set(rx, idx * 1.15, rz);
      group.add(m);
    });

    for (let k = 0; k < 5; k++) {
      const shard = new THREE.Mesh(getGeologicalRockGeometry((k + 2) % 4, 0.32, false, 1), sm.darkShardMat);
      const baseR = 1.4 + (k % 2) * 0.75;
      shard.scale.set(baseR * 0.7, baseR * 1.8, baseR * 0.8);
      group.add(shard);
      this.orbitShards.push({
        mesh: shard,
        radius: 10.5 + (k % 3) * 3.4,
        baseY: 22.0 + k * 3.2,
        speed: 0.35 + k * 0.09,
        phase: k * 1.25,
      });
    }

    // --- LOD1 (360m..820m): 3 low-poly matte obsidian spires (-92% tris, no normal/specular!) ---
    const lod1 = new THREE.Group();
    for (let idx = 0; idx < 3; idx++) {
      const [ox, oy, oz, r, h, rx, rz] = pillars[idx];
      const sp = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.25, r * 0.95, h, 5), dMats.darkMonolith);
      sp.position.set(ox, oy, oz);
      sp.rotation.set(rx, idx * 1.15, rz);
      lod1.add(sp);
    }

    // --- LOD2 (>= 820m): Single towering matte obelisk silhouette (10 tris!) ---
    const lod2 = new THREE.Group();
    const obelisk = new THREE.Mesh(new THREE.ConeGeometry(8.5, 42.0, 5), dMats.darkMonolith);
    obelisk.position.set(0, 19.0, 0);
    lod2.add(obelisk);

    lod.addLevel(group, 0);
    lod.addLevel(lod1, 360);
    lod.addLevel(lod2, 820);
    lod.updateMatrixWorld(true);

    const tag = (c) => { c.nodeId = id; return c; };
    pillars.forEach(([ox, oy, oz, r, h]) => {
      const bot = new THREE.Vector3(ox, Math.max(0, oy - h * 0.44), oz).applyMatrix4(lod.matrixWorld);
      const top = new THREE.Vector3(ox, oy + h * 0.44, oz).applyMatrix4(lod.matrixWorld);
      this.colliders.push(tag(makeCapsuleCollider(bot, top, r * 0.92 * nodeScale, '黑色形體礦構')));
    });

    this.root.add(lod);
    this.nodeLods.push(lod);
    return {
      id,
      type: 'darkCore',
      tier: 3,
      label: '巨型「黑色形體」礦構',
      colorHex: '#b47fe8',
      position: new THREE.Vector3(x, gy + 6.8, z),
      group: lod,
      darkMat,
      mineTime: 8.0,
      progress: 0,
      depleted: false,
      yieldMin: 2,
      yieldMax: 3,
      hazardRadius: 0,
    };
  }

  resetForSortie(runSeed = 1337) {
    for (const n of this.nodes) this.root.remove(n.group);
    for (const p of this.lootPods) this.root.remove(p.mesh);
    this.nodes = [];
    this.nodeLods = [];
    this.lootPods = [];
    this.sweatPoolMats = [];
    this.monolithMats = [];
    this.orbitShards = [];
    this.colliders = [];
    // Keep only extraction beacon strobes (first 4)
    this.strobes = this.strobes.slice(0, 4);

    let s = (runSeed * 7919 + 104729) >>> 0;
    const rand = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };

    const bSpot = findGentleTerrainSpot(0, 535, {
      maxSlopeDeg: 18,
      searchRadius: 55,
      maxRetries: 24,
      boundsZMax: 580,
      rand,
    });
    this.beaconPos.set(bSpot.x, bSpot.y, bSpot.z);
    this.beaconMesh.group.position.set(bSpot.x, bSpot.y - 0.45, bSpot.z);
    alignObjectToSlope(this.beaconMesh.group, bSpot.normal, 0, 8);
    this._rebuildBeaconColliders(bSpot.x, bSpot.y, bSpot.z);

    // Helper to keep spawn/extraction corridor clear & prevent overlapping resource nodes
    const placedNodes = [
      { x: 0, z: 460, r: 65 },
      { x: bSpot.x, z: bSpot.z, r: 65 },
    ];
    const isFarEnough = (px, pz, minR = 54) => {
      for (const p of placedNodes) {
        if (Math.hypot(px - p.x, pz - p.z) < Math.max(minR, p.r)) return false;
      }
      return true;
    };

    // 1. Stratified 6×6 Grid of T1 Keratin Veins (~34 nodes) evenly carpeting the ENTIRE flight zone!
    const kCols = 6, kRows = 6;
    const kxMin = -695, kxMax = 695, kzMin = -795, kzMax = 535;
    const kCellW = (kxMax - kxMin) / kCols;
    const kCellH = (kzMax - kzMin) / kRows;
    let kIdx = 0;
    for (let r = 0; r < kRows; r++) {
      for (let c = 0; c < kCols; c++) {
        const tx = kxMin + (c + 0.16 + rand() * 0.68) * kCellW;
        const tz = kzMin + (r + 0.16 + rand() * 0.68) * kCellH;
        if (!isFarEnough(tx, tz, 58)) continue;
        const scaleMul = 0.82 + rand() * 0.46;
        const node = this._createKeratinVeinNode(tx, tz, `keratin_${kIdx++}`, rand, scaleMul);
        placedNodes.push({ x: node.position.x, z: node.position.z, r: 52 });
        this.nodes.push(node);
      }
    }

    // 2. Stratified 4×4 Grid of T2 Geothermal Sweat Lagoons (~16 pools) nestled across all canyon valleys!
    const sCols = 4, sRows = 4;
    const sxMin = -650, sxMax = 650, szMin = -760, szMax = 460;
    const sCellW = (sxMax - sxMin) / sCols;
    const sCellH = (szMax - szMin) / sRows;
    let sIdx = 0;
    for (let r = 0; r < sRows; r++) {
      for (let c = 0; c < sCols; c++) {
        const tx = sxMin + (c + 0.18 + rand() * 0.64) * sCellW;
        const tz = szMin + (r + 0.18 + rand() * 0.64) * sCellH;
        if (!isFarEnough(tx, tz, 82)) continue;
        const scaleMul = 0.85 + rand() * 0.42;
        const node = this._createSweatLagoonNode(tx, tz, `sweat_${sIdx++}`, scaleMul);
        placedNodes.push({ x: node.position.x, z: node.position.z, r: 80 });
        this.nodes.push(node);
      }
    }

    // 3. Stratified Spread of 12 × T3 Dark Monoliths across the Deep North & Outer East/West Frontiers!
    const monolithCells = [
      [-610, -745], [-215, -760], [210, -755], [610, -730],
      [-590, -490], [-160, -520], [175, -510], [595, -475],
      [-620, -195], [615, -185], [-585, 165], [585, 145],
    ];
    monolithCells.forEach(([x, z], idx) => {
      const jx = x + (rand() - 0.5) * 85;
      const jz = z + (rand() - 0.5) * 75;
      const scaleMul = 0.82 + rand() * 0.48;
      const node = this._createDarkMonolithNode(jx, jz, `dark_${idx}`, rand, scaleMul);
      placedNodes.push({ x: node.position.x, z: node.position.z, r: 60 });
      this.nodes.push(node);
    });
  }

  spawnLootPod(worldPos, type, amount) {
    const mats = getIndustrialMaterials();
    const colorMap = {
      keratin: '#e59a3a',
      sweat: '#5ec8b8',
      darkCore: '#b47fe8',
      scrap: '#e86258',
    };
    const col = colorMap[type] || '#e59a3a';

    const grp = new THREE.Group();
    const drum = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.45, 1.15, 8),
      type === 'scrap' ? mats.darkIron : mats.cargoHull
    );
    drum.rotation.z = Math.PI / 2;
    grp.add(drum);

    const led = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 6, 6),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(1.6) })
    );
    led.position.set(0, 0.52, 0);
    grp.add(led);

    grp.position.copy(worldPos);
    grp.scale.setScalar(0.58);
    this.root.add(grp);

    const vel = new THREE.Vector3(
      (Math.random() - 0.5) * 14,
      6 + Math.random() * 6,
      (Math.random() - 0.5) * 14
    );
    this.lootPods.push({ mesh: grp, vel, type, amount, age: 0 });
  }

  setVisible(vis) {
    this.root.visible = Boolean(vis);
  }

  setBeaconVisible(vis) {
    this.beaconMesh.group.visible = Boolean(vis);
  }

  updateAmbient(dt, time) {
    const blink = Math.sin(time * 4.2) > 0.25;
    for (const st of this.strobes) st.visible = blink;
    for (const m of this.sweatPoolMats) m.uniforms.uTime.value = time;
    for (const sh of this.orbitShards) {
      const a = time * sh.speed + sh.phase;
      sh.mesh.position.set(
        Math.cos(a) * sh.radius,
        sh.baseY + Math.sin(time * 1.1 + sh.phase) * 1.6,
        Math.sin(a) * sh.radius
      );
      sh.mesh.rotation.y += dt * 0.6;
      sh.mesh.rotation.x += dt * 0.35;
    }
  }

  findBestMineableNode(shipPos, aimDir, maxRange = 42) {
    let best = null;
    let bestScore = Infinity;
    for (const n of this.nodes) {
      if (n.depleted) continue;
      const toNode = n.position.clone().sub(shipPos);
      const dist = toNode.length();
      const effRange = n.type === 'sweat' ? maxRange + 22 : maxRange;
      if (dist > effRange) continue;
      const align = toNode.normalize().dot(aimDir);
      if (align < 0.44) continue;
      const score = dist * (1.35 - align);
      if (score < bestScore) {
        bestScore = score;
        best = n;
      }
    }
    return best;
  }

  update(dt, time, shipPos, onLootCollect, tractorRadius = 34) {
    const blink = Math.sin(time * 4.2) > 0.25;
    for (const st of this.strobes) st.visible = blink;

    for (let i = 0; i < this.beaconMesh.holoRings.length; i++) {
      const hr = this.beaconMesh.holoRings[i];
      hr.position.y = ((time * 7.5 + i * 24) % 48) + 2.0;
      const s = 0.90 + 0.16 * Math.sin(time * 2.5 + i);
      hr.scale.set(s, s, 1);
    }

    for (const m of this.sweatPoolMats) m.uniforms.uTime.value = time;
    for (const n of this.nodes) {
      if (n.depleted) continue;
      if (n.darkMat) {
        const pulse = 0.78 + 0.28 * Math.sin(time * 2.4 + n.position.x * 0.1);
        n.darkMat.emissiveIntensity = (0.95 + n.progress * 2.1) * pulse;
        n.darkMat.emissive.setRGB(
          0.60 + n.progress * 0.36,
          0.21 + n.progress * 0.24,
          0.92 - n.progress * 0.68
        );
      }
    }

    // Animate gravity-suspended dark monolith shards
    for (const sh of this.orbitShards) {
      const a = time * sh.speed + sh.phase;
      sh.mesh.position.set(
        Math.cos(a) * sh.radius,
        sh.baseY + Math.sin(time * 1.1 + sh.phase) * 1.6,
        Math.sin(a) * sh.radius
      );
      sh.mesh.rotation.y += dt * 0.6;
      sh.mesh.rotation.x += dt * 0.35;
    }

    // Update Magnetized Salvage Canisters
    for (let i = this.lootPods.length - 1; i >= 0; i--) {
      const p = this.lootPods[i];
      p.age += dt;
      p.mesh.rotation.y += dt * 1.8;
      p.mesh.rotation.x += dt * 1.1;

      const toShip = shipPos.clone().sub(p.mesh.position);
      const dist = toShip.length();
      if (dist < tractorRadius && p.age > 0.25) {
        const pullSpeed = tractorRadius > 50 ? 64 : 44;
        p.vel.lerp(toShip.normalize().multiplyScalar(pullSpeed), 1.0 - Math.exp(-8.5 * dt));
      } else {
        p.vel.multiplyScalar(Math.exp(-3.2 * dt));
      }
      p.mesh.position.addScaledVector(p.vel, dt);

      const gy = this.sampleHeight(p.mesh.position.x, p.mesh.position.z) + 1.5;
      if (p.mesh.position.y < gy) p.mesh.position.y = gy;

      if (dist < 5.0 && p.age > 0.2) {
        const accepted = onLootCollect(p.type, p.amount);
        if (accepted) {
          this.root.remove(p.mesh);
          this.lootPods.splice(i, 1);
        }
      }
    }
  }
}
