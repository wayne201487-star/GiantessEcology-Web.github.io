import * as THREE from '../../vendor/three/build/three.module.js';
import { createIndustrialPalette } from './cad_builder.js';

// All 17 CAD Colony Models (01–17)
import { buildModel as buildFrankincenseCondenser } from './frankincense_condenser.js'; // 01
import { buildModel as buildSedimentAcidExtractor } from './sediment_acid_extractor.js'; // 02
import { buildModel as buildBrineSiphonStation }    from './brine_siphon_station.js';    // 03
import { buildModel as buildCrudeOilCracker }       from './crude_oil_cracker.js';       // 04
import { buildModel as buildOreRefinery }           from './ore_refinery.js';            // 05
import { buildModel as buildInhibitorLab }          from './inhibitor_lab.js';           // 06
import { buildModel as buildHeavyArmory }           from './heavy_armory.js';            // 07
import { buildModel as buildCommsArray }            from './comms_array.js';             // 08
import { buildModel as buildDefenseTurret }         from './defense_turret.js';          // 09
import { buildModel as buildCommandSpire }          from './command_spire.js';           // 10 (ringCore)
import { buildModel as buildO2Dome }                from './o2_dome.js';                 // 11
import { buildModel as buildTinyCityBlock }         from './tiny_city_block.js';         // 12
import { buildModel as buildTinyCityTransit }       from './tiny_city_transit.js';       // 13
import { buildModel as buildTinyCityModule }        from './tiny_city_module.js';        // 14
import { buildModel as buildTinyCityHangar }        from './tiny_city_hangar.js';        // 15
import { buildModel as buildCommandSpireExoskel }   from './command_spire_exoskel.js';   // 16 (exoskel)
import { buildModel as buildCommandSpireTwin }      from './command_spire_twin.js';      // 17 (twinPylon)

const CELL_UNIT = 1.65;
const WHITE = new THREE.Color(0xffffff);

const MODEL_REGISTRY = [
  // Extractors (3×3 native CAD megastructures)
  { key: 'condenser',     build: buildFrankincenseCondenser, nominalCells: 3, maxInstances: 600,  supportsTint: false },
  { key: 'acidExtractor', build: buildSedimentAcidExtractor, nominalCells: 3, maxInstances: 600,  supportsTint: false },
  { key: 'brineSiphon',   build: buildBrineSiphonStation,    nominalCells: 3, maxInstances: 600,  supportsTint: false },
  { key: 'oilCracker',    build: buildCrudeOilCracker,       nominalCells: 3, maxInstances: 600,  supportsTint: false },

  // Industry & Strategic Hero Megastructures (2×2 native CAD)
  { key: 'oreRefinery',         build: buildOreRefinery,           nominalCells: 2, maxInstances: 420,  supportsTint: false },
  { key: 'inhibitorLab',        build: buildInhibitorLab,          nominalCells: 2, maxInstances: 600,  supportsTint: true  },
  { key: 'heavyArmory',         build: buildHeavyArmory,           nominalCells: 2, maxInstances: 420,  supportsTint: false },
  { key: 'commsArray',          build: buildCommsArray,            nominalCells: 2, maxInstances: 420,  supportsTint: false },
  { key: 'defenseTurret',       build: buildDefenseTurret,         nominalCells: 2, maxInstances: 500,  supportsTint: true  },
  { key: 'commandSpire',        build: buildCommandSpire,          nominalCells: 2, maxInstances: 300,  supportsTint: true  },
  { key: 'commandSpireExoskel', build: buildCommandSpireExoskel,   nominalCells: 2, maxInstances: 300,  supportsTint: true  },
  { key: 'commandSpireTwin',    build: buildCommandSpireTwin,      nominalCells: 2, maxInstances: 300,  supportsTint: true  },
  { key: 'o2Dome',              build: buildO2Dome,                nominalCells: 2, maxInstances: 450,  supportsTint: false },

  // Ultra-Compact 1×1 Tiny City Districts (12–15)
  { key: 'tinyCityBlock',   build: buildTinyCityBlock,       nominalCells: 1, maxInstances: 2400, supportsTint: true  },
  { key: 'tinyCityTransit', build: buildTinyCityTransit,     nominalCells: 1, maxInstances: 1200, supportsTint: true  },
  { key: 'tinyCityModule',  build: buildTinyCityModule,      nominalCells: 1, maxInstances: 2400, supportsTint: true  },
  { key: 'tinyCityHangar',  build: buildTinyCityHangar,      nominalCells: 1, maxInstances: 2400, supportsTint: true  },
];

/**
 * Merges multiple BufferGeometries sharing the same material into a single non-indexed
 * BufferGeometry, baking each mesh's world matrix + normal matrix and grounding minY to 0.
 */
function mergeBucketGeometries(items, groundOffsetY) {
  let totalVerts = 0;
  for (let i = 0; i < items.length; i++) {
    const g = items[i].geo;
    if (!g || !g.attributes.position) continue;
    totalVerts += g.index ? g.index.count : g.attributes.position.count;
  }
  if (totalVerts === 0) return null;

  const posOut = new Float32Array(totalVerts * 3);
  const nrmOut = new Float32Array(totalVerts * 3);
  const uvOut  = new Float32Array(totalVerts * 2);

  const vPos = new THREE.Vector3();
  const vNrm = new THREE.Vector3();
  const nrmMat = new THREE.Matrix3();
  let writeIdx = 0;

  for (let i = 0; i < items.length; i++) {
    const { geo, matrix } = items[i];
    const posAttr = geo.attributes.position;
    if (!posAttr) continue;
    if (!geo.attributes.normal) geo.computeVertexNormals();
    const nrmAttr = geo.attributes.normal;
    const uvAttr  = geo.attributes.uv;
    const index   = geo.index;
    const count   = index ? index.count : posAttr.count;

    nrmMat.getNormalMatrix(matrix);
    const flipWinding = matrix.determinant() < 0;

    for (let k = 0; k < count; k += 3) {
      const k0 = k;
      const k1 = flipWinding ? Math.min(k + 2, count - 1) : Math.min(k + 1, count - 1);
      const k2 = flipWinding ? Math.min(k + 1, count - 1) : Math.min(k + 2, count - 1);
      const tri = [k0, k1, k2];

      for (let t = 0; t < 3; t++) {
        const kk = tri[t];
        if (kk >= count) break;
        const srcIdx = index ? index.getX(kk) : kk;

        vPos.fromBufferAttribute(posAttr, srcIdx).applyMatrix4(matrix);
        const o3 = writeIdx * 3;
        posOut[o3]     = vPos.x;
        posOut[o3 + 1] = vPos.y - groundOffsetY;
        posOut[o3 + 2] = vPos.z;

        if (nrmAttr) {
          vNrm.fromBufferAttribute(nrmAttr, srcIdx).applyMatrix3(nrmMat).normalize();
          nrmOut[o3]     = vNrm.x;
          nrmOut[o3 + 1] = vNrm.y;
          nrmOut[o3 + 2] = vNrm.z;
        } else {
          nrmOut[o3]     = 0;
          nrmOut[o3 + 1] = 1;
          nrmOut[o3 + 2] = 0;
        }

        const o2 = writeIdx * 2;
        if (uvAttr) {
          uvOut[o2]     = uvAttr.getX(srcIdx);
          uvOut[o2 + 1] = uvAttr.getY(srcIdx);
        } else {
          uvOut[o2]     = 0;
          uvOut[o2 + 1] = 0;
        }
        writeIdx++;
      }
    }
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(posOut, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(nrmOut, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvOut, 2));
  merged.computeBoundingSphere();
  return merged;
}

/**
 * High-performance instanced CAD model bridge for colony_proto.html.
 * Builds each of the 15 models ONCE, flattens each prototype into per-material
 * merged InstancedMeshes with exact Box3 grounding (min.y === 0), and batches
 * hundreds of colony buildings in minimal draw calls at 60+ FPS.
 */
export class ColonyModelBridge {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.name = 'ColonyCADModels';
    this.scene.add(this.group);

    this.palette = createIndustrialPalette();
    this.protos = new Map();
    this._dummy = new THREE.Object3D();
    this._tmpColor = new THREE.Color();

    this._initPrototypes();
  }

  _initPrototypes() {
    const tmpBox = new THREE.Box3();

    for (const def of MODEL_REGISTRY) {
      let builder;
      try {
        builder = def.build(this.palette);
      } catch (err) {
        console.error(`[ColonyModelBridge] Failed to build model "${def.key}":`, err);
        continue;
      }

      const root = builder && builder.root ? builder.root : builder;
      if (!root) continue;

      root.updateMatrixWorld(true);
      tmpBox.setFromObject(root);
      const minY = Number.isFinite(tmpBox.min.y) ? tmpBox.min.y : 0;
      const rawHeight = Number.isFinite(tmpBox.max.y) ? Math.max(0.05, tmpBox.max.y - minY) : 1.0;
      const rawSizeX = Number.isFinite(tmpBox.max.x) ? Math.max(0.1, tmpBox.max.x - tmpBox.min.x) : def.nominalCells * CELL_UNIT;
      const rawSizeZ = Number.isFinite(tmpBox.max.z) ? Math.max(0.1, tmpBox.max.z - tmpBox.min.z) : def.nominalCells * CELL_UNIT;
      const nominalFootprint = def.nominalCells * CELL_UNIT;

      // Collect all mesh geometries grouped by exact material instance
      const buckets = new Map();
      const sourceGeos = new Set();

      root.traverse((obj) => {
        if (!obj.isMesh || !obj.visible || !obj.geometry) return;
        sourceGeos.add(obj.geometry);
        const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
        if (!mat) return;
        let list = buckets.get(mat);
        if (!list) {
          list = [];
          buckets.set(mat, list);
        }
        list.push({ geo: obj.geometry, matrix: obj.matrixWorld.clone() });
      });

      const instMeshes = [];
      for (const [mat, items] of buckets.entries()) {
        const mergedGeo = mergeBucketGeometries(items, minY);
        if (!mergedGeo) continue;
        const inst = new THREE.InstancedMesh(mergedGeo, mat, def.maxInstances);
        inst.count = 0;
        inst.visible = false;
        inst.frustumCulled = false;
        // Keep transparent glass/liquid domes rendering after opaque hulls cleanly
        if (mat.transparent) inst.renderOrder = 2;
        this.group.add(inst);
        instMeshes.push(inst);
      }

      // Free temporary prototype geometries now that merged buffers are built
      for (const g of sourceGeos) {
        if (g && typeof g.dispose === 'function') g.dispose();
      }

      this.protos.set(def.key, {
        key: def.key,
        nominalCells: def.nominalCells,
        nominalFootprint,
        rawSizeX,
        rawSizeZ,
        rawHeight,
        maxInstances: def.maxInstances,
        supportsTint: def.supportsTint,
        instMeshes,
        count: 0,
      });
    }
  }

  /** Reset all instance counters before a rebuildCityInstances() pass. */
  beginBatch() {
    for (const p of this.protos.values()) {
      p.count = 0;
    }
  }

  /**
   * Queue one building instance grounded flush on `y` (deckY).
   * `targetFootprint` scales the model's nominal XZ footprint cleanly to the target world width.
   */
  addInstance(key, {
    x,
    y,
    z,
    rotY = 0,
    targetFootprint = CELL_UNIT * 0.96,
    scaleYMult = 1.0,
    tintHex = null,
  }) {
    const p = this.protos.get(key);
    if (!p || p.count >= p.maxInstances) return false;

    const idx = p.count++;
    const sXZ = targetFootprint / p.nominalFootprint;
    const sY = sXZ * scaleYMult;

    const d = this._dummy;
    d.position.set(x, y, z);
    d.rotation.set(0, rotY, 0);
    d.scale.set(sXZ, sY, sXZ);
    d.updateMatrix();

    const useTint = p.supportsTint;
    const col = tintHex !== null ? this._tmpColor.setHex(tintHex) : WHITE;

    const meshes = p.instMeshes;
    for (let i = 0; i < meshes.length; i++) {
      const m = meshes[i];
      m.setMatrixAt(idx, d.matrix);
      if (useTint) {
        m.setColorAt(idx, col);
      }
    }
    return true;
  }

  /** Commit all queued instance matrices & colors to GPU. */
  commitBatch() {
    for (const p of this.protos.values()) {
      const cnt = p.count;
      const meshes = p.instMeshes;
      for (let i = 0; i < meshes.length; i++) {
        const m = meshes[i];
        m.count = cnt;
        m.visible = cnt > 0;
        if (cnt > 0) {
          m.instanceMatrix.needsUpdate = true;
          if (m.instanceColor) m.instanceColor.needsUpdate = true;
        }
      }
    }
  }

  /** Diagnostic stats for verification and FPS profiling. */
  getStats() {
    let totalInstances = 0;
    let activeDrawCalls = 0;
    const perModel = {};
    for (const [key, p] of this.protos.entries()) {
      totalInstances += p.count;
      if (p.count > 0) activeDrawCalls += p.instMeshes.length;
      perModel[key] = {
        count: p.count,
        drawCalls: p.count > 0 ? p.instMeshes.length : 0,
        rawHeight: Number(p.rawHeight.toFixed(3)),
        nominalFootprint: p.nominalFootprint,
      };
    }
    return { totalInstances, activeDrawCalls, perModel };
  }
}
