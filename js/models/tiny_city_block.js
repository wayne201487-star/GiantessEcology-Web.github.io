import * as THREE from '../../vendor/three/build/three.module.js';
import { StudioBuilder, applyWorldBoxUVs } from './cad_builder.js';

export const MODEL_META = {
  slug: 'tiny-city-block',
  title: '微型拓荒街區 · 1×1 階梯城牆街區',
  footprint: '1×1 (1.65m)',
  gridCells: 1,
  stage: 5,
  coreGlowColor: '#48dff5',
  coreGlowPos: [0.36, 0.05, 0.0],
  note: '嚴格對照城市參考圖重製 · 斜坡重裝圍牆＋沉降青藍運河＋低矮四層階梯金字塔核心（0.34m）＋極密超微縮街塊群（0.025~0.08m，零天線）',
};

function uvBox(w, h, d, tile = 0.24) {
  return applyWorldBoxUVs(new THREE.BoxGeometry(w, h, d), tile);
}

function makeSlopedWallGeo(len, h, botThick, topThick, tile = 0.45) {
  const s = new THREE.Shape();
  s.moveTo(-botThick * 0.5, 0);
  s.lineTo(botThick * 0.5, 0);
  s.lineTo(topThick * 0.5, h);
  s.lineTo(-topThick * 0.5, h);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false });
  g.translate(0, 0, -len * 0.5);
  g.computeVertexNormals();
  return applyWorldBoxUVs(g, tile);
}

function makeSlopedRampGeo(w, dBot, dTop, h, tile = 0.35) {
  const s = new THREE.Shape();
  s.moveTo(0, 0); s.lineTo(dBot, 0); s.lineTo(dTop, h); s.lineTo(0, h);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false });
  g.translate(0, 0, -w * 0.5);
  g.computeVertexNormals();
  return applyWorldBoxUVs(g, tile);
}

/**
 * Reference-Faithful Compact 1×1 Tiny City Block (對照城市參考圖重製)
 * - Footprint: 1.65m × 1.65m, Max Ziggurat Core: 0.34m, Micro-blocks: 0.025–0.085m
 * - Sloped armored fortress curtain wall with rhythmic ribs & glowing cyan gate tunnels
 * - Stepped pyramidal Ziggurat core with 4-way sloped spine buttresses
 * - Dense ultra-tiny low-poly residential/factory grid + sunken cyan canal + elevated viaducts (ZERO antennas!)
 */
export function buildModel(palette) {
  const b = new StudioBuilder(palette);
  const deckKey = palette.urbanDeck ? 'urbanDeck' : 'darkChassis';
  const facKey = palette.tinyCityFacade ? 'tinyCityFacade' : (palette.microDeckHull ? 'microDeckHull' : 'gunmetal');
  const canalKey = palette.canalGlow ? 'canalGlow' : 'tealBeacon';
  const facMat = palette[facKey];

  // STAGE 1: THIN ARMORED BASE DECK & SUNKEN CYAN CANAL
  b.setStage(1, '超薄裝甲基板與沉降青藍運河');
  b.add(uvBox(1.06, 0.024, 1.62, 0.85), deckKey, { pos: [-0.28, 0.012, 0], label: '西側主街區甲板' });
  b.add(uvBox(0.38, 0.024, 1.62, 0.85), deckKey, { pos: [0.62, 0.012, 0], label: '東岸副街區甲板' });
  b.add(new THREE.BoxGeometry(0.18, 0.008, 1.62), 'darkChassis', { pos: [0.34, 0.004, 0], label: '沉降運河槽' });
  b.add(new THREE.BoxGeometry(0.055, 0.006, 1.61), canalKey, { pos: [0.34, 0.010, 0], label: '沉降青藍運河光帶' });
  [-0.54, 0.0, 0.54].forEach((bz, i) => {
    b.add(new THREE.BoxGeometry(0.20, 0.014, 0.065), 'gunmetal', { pos: [0.34, 0.024, bz], label: `運河跨橋 #${i + 1}` });
  });

  // STAGE 2: SLOPED ARMORED FORTRESS CURTAIN WALLS FRAMING THE INNER WARD (EXACT REFERENCE!)
  b.setStage(2, '斜坡重裝城牆與青藍閘洞');
  const wallGrp = new THREE.Group();
  // North, South, West & East canal-side sloped fortress embankments enclosing the main block
  const walls = [
    { x: -0.28, z: -0.68, len: 1.02, rotY: Math.PI / 2 },
    { x: -0.28, z:  0.68, len: 1.02, rotY: Math.PI / 2 },
    { x: -0.76, z:  0.00, len: 1.38, rotY: 0 },
    { x:  0.20, z:  0.00, len: 1.38, rotY: 0 },
  ];
  walls.forEach((w) => {
    const wm = new THREE.Mesh(makeSlopedWallGeo(w.len, 0.11, 0.12, 0.06, 0.45), palette.gunmetal);
    wm.position.set(w.x, 0.024, w.z);
    wm.rotation.y = w.rotY;
    wallGrp.add(wm);
    // Rhythmic vertical armor ribs along each curtain wall
    const count = Math.floor(w.len / 0.14);
    for (let k = 0; k < count; k++) {
      const off = -w.len * 0.44 + k * (w.len * 0.88 / Math.max(1, count - 1));
      const rib = new THREE.Mesh(uvBox(0.135, 0.115, 0.032, 0.4), palette.darkChassis);
      if (w.rotY === 0) rib.position.set(w.x, 0.082, w.z + off);
      else { rib.position.set(w.x + off, 0.082, w.z); rib.rotation.y = Math.PI / 2; }
      wallGrp.add(rib);
    }
    // Central glowing cyan tunnel gate under wall
    const gate = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.042, 0.06), palette[canalKey]);
    gate.position.set(w.x, 0.045, w.z); gate.userData.pbrMat = gate.material;
    wallGrp.add(gate);
  });
  b.addGroup(wallGrp, { label: '四向斜坡裝甲圍牆與肋柱' });

  // STAGE 3: COMPACT 4-TIER STEPPED PYRAMIDAL ZIGGURAT CORE (MAX HEIGHT 0.34m!)
  b.setStage(3, '低矮階梯金字塔核心巨構（0.34m）');
  const zigGrp = new THREE.Group();
  const cx = -0.28, cz = -0.06;
  const tiers = [
    { w: 0.44, h: 0.068, y: 0.024 },
    { w: 0.32, h: 0.072, y: 0.092 },
    { w: 0.21, h: 0.076, y: 0.164 },
    { w: 0.13, h: 0.088, y: 0.240 },
  ];
  tiers.forEach((t) => {
    const body = new THREE.Mesh(uvBox(t.w, t.h, t.w, 0.20), facMat);
    body.position.set(cx, t.y + t.h * 0.5, cz); zigGrp.add(body);
    const slab = new THREE.Mesh(uvBox(t.w + 0.018, 0.014, t.w + 0.018, 0.35), palette.titaniumTrim);
    slab.position.set(cx, t.y + t.h - 0.004, cz); zigGrp.add(slab);
  });
  // 4-Way twin sloped buttress spines climbing the ziggurat (signature reference look!)
  for (let side = 0; side < 4; side++) {
    const h = new THREE.Group();
    h.position.set(cx, 0.024, cz);
    h.rotation.y = (side * Math.PI) / 2;
    [-0.032, 0.032].forEach((oz) => {
      const r = new THREE.Mesh(makeSlopedRampGeo(0.022, 0.23, 0.045, 0.24, 0.3), palette.darkChassis);
      r.position.set(0.06, 0, oz); h.add(r);
    });
    zigGrp.add(h);
  }
  b.addGroup(zigGrp, { label: '微型四層階梯金字塔核心' });

  // STAGE 4: ULTRA-DENSE TINY LOW-POLY CITY CARPET INSIDE & OUTSIDE WALLS (0.024–0.072m!)
  b.setStage(4, '超密集微縮底層街塊群');
  let seed = 40271;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const blocksGrp = new THREE.Group();
  for (let gx = 0; gx < 12; gx++) {
    for (let gz = 0; gz < 12; gz++) {
      const bx = -0.72 + gx * 0.132 + (rnd() - 0.5) * 0.012;
      const bz = -0.72 + gz * 0.132 + (rnd() - 0.5) * 0.012;
      // Clear canal, curtain wall strips, and ziggurat footprint
      if (Math.abs(bx - 0.34) < 0.12) continue;
      if (Math.abs(bx + 0.76) < 0.08 || Math.abs(bx - 0.20) < 0.08) continue;
      if (bx < 0.24 && (Math.abs(bz + 0.68) < 0.08 || Math.abs(bz - 0.68) < 0.08)) continue;
      if (Math.hypot(bx - cx, bz - cz) < 0.28) continue;

      const w = 0.048 + rnd() * 0.048;
      const d = 0.048 + rnd() * 0.048;
      const h = 0.024 + rnd() * 0.050;
      const m = new THREE.Mesh(uvBox(w, h, d, 0.16), facMat);
      m.position.set(bx, 0.024 + h * 0.5, bz);
      blocksGrp.add(m);
      if (rnd() > 0.58) {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, 0.010, d * 0.62), palette.darkChassis);
        cap.position.set(bx, 0.024 + h + 0.005, bz);
        blocksGrp.add(cap);
      }
    }
  }
  b.addGroup(blocksGrp, { label: '城牆內外極密微縮街塊群' });

  // STAGE 5: ELEVATED VIADUCT BRIDGES CROSSING WALLS & MICRO SILOS
  b.setStage(5, '跨牆高架幹道與微型儲槽');
  b.add(new THREE.BoxGeometry(1.62, 0.014, 0.038), 'gunmetal', { pos: [0, 0.135, 0.32], label: '跨牆高架磁浮主幹道' });
  [-0.72, -0.34, 0.04, 0.48, 0.74].forEach((px, i) => {
    b.add(new THREE.BoxGeometry(0.018, 0.11, 0.026), 'darkChassis', { pos: [px, 0.078, 0.32], label: `高架橋墩 #${i + 1}` });
  });
  const siloGrp = new THREE.Group();
  [[-0.56, 0.44], [-0.51, 0.44], [-0.535, 0.49]].forEach(([sx, sz]) => {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.056, 8), palette.ceramicIvory);
    s.position.set(sx, 0.024 + 0.028, sz); siloGrp.add(s);
  });
  b.addGroup(siloGrp, { label: '微型儲槽群' });

  return b;
}
