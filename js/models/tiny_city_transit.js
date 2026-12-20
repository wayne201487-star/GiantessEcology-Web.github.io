import * as THREE from '../../vendor/three/build/three.module.js';
import { StudioBuilder, applyWorldBoxUVs } from './cad_builder.js';

export const MODEL_META = {
  slug: 'tiny-city-transit',
  title: '微型重工城區 · 1×1 雙牆運河轉運區',
  footprint: '1×1 (1.65m)',
  gridCells: 1,
  stage: 5,
  coreGlowColor: '#48dff5',
  coreGlowPos: [0.0, 0.05, -0.22],
  note: '嚴格對照城市參考圖重製 · 橫向青藍運河＋斜坡護堤城牆＋十字高架幹道＋低矮階梯次核心（0.28m）與超密集微縮建築群（零天線）',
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

/**
 * Reference-Faithful Compact 1×1 Canal & Curtain-Wall Transit City Tile
 * - Footprint: 1.65m × 1.65m, Max Secondary Ziggurat: 0.28m, Micro-blocks: 0.024–0.078m
 * - Twin sloped armored canal embankments with rhythmic buttress ribs & cyan tunnel portals
 * - Intersecting cross elevated viaducts + stepped mini-ziggurat + mini armored dome (ZERO antennas!)
 */
export function buildModel(palette) {
  const b = new StudioBuilder(palette);
  const deckKey = palette.urbanDeck ? 'urbanDeck' : 'darkChassis';
  const facKey = palette.tinyCityFacade ? 'tinyCityFacade' : (palette.microDeckHull ? 'microDeckHull' : 'gunmetal');
  const canalKey = palette.canalGlow ? 'canalGlow' : 'tealBeacon';
  const facMat = palette[facKey];

  // STAGE 1: THIN ARMORED BASE DECK & HORIZONTAL SUNKEN CYAN CANAL
  b.setStage(1, '超薄裝甲甲板與橫向青藍運河');
  b.add(uvBox(1.62, 0.024, 0.52, 0.85), deckKey, { pos: [0, 0.012, -0.55], label: '北岸街區甲板' });
  b.add(uvBox(1.62, 0.024, 0.90, 0.85), deckKey, { pos: [0, 0.012, 0.36], label: '南岸主街區甲板' });
  b.add(new THREE.BoxGeometry(1.62, 0.008, 0.20), 'darkChassis', { pos: [0, 0.004, -0.19], label: '橫向運河沉降槽' });
  b.add(new THREE.BoxGeometry(1.61, 0.006, 0.060), canalKey, { pos: [0, 0.010, -0.19], label: '橫向青藍運河光流' });

  // STAGE 2: TWIN PARALLEL SLOPED ARMORED CANAL WALLS (EXACT REFERENCE!)
  b.setStage(2, '雙岸斜坡裝甲護堤城牆');
  const wallGrp = new THREE.Group();
  [-0.31, -0.07].forEach((wz) => {
    const wm = new THREE.Mesh(makeSlopedWallGeo(1.60, 0.115, 0.12, 0.06, 0.45), palette.gunmetal);
    wm.position.set(0, 0.024, wz);
    wm.rotation.y = Math.PI / 2;
    wallGrp.add(wm);
    for (let k = -5; k <= 5; k++) {
      const rib = new THREE.Mesh(uvBox(0.032, 0.12, 0.135, 0.4), palette.darkChassis);
      rib.position.set(k * 0.145, 0.084, wz);
      wallGrp.add(rib);
    }
    const gate = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.045, 0.07), palette[canalKey]);
    gate.position.set(0, 0.048, wz); gate.userData.pbrMat = gate.material;
    wallGrp.add(gate);
  });
  b.addGroup(wallGrp, { label: '運河兩岸斜坡重裝城牆' });

  // STAGE 3: COMPACT STEPPED ZIGGURAT SUB-HUB (0.28m) & MINI ARMORED DOME
  b.setStage(3, '次級階梯巨構與微型裝甲圓頂');
  const hubGrp = new THREE.Group();
  const hx = 0.34, hz = 0.34;
  [
    { w: 0.34, h: 0.065, y: 0.024 },
    { w: 0.24, h: 0.070, y: 0.089 },
    { w: 0.15, h: 0.078, y: 0.159 },
    { w: 0.09, h: 0.045, y: 0.237 },
  ].forEach((t) => {
    const m = new THREE.Mesh(uvBox(t.w, t.h, t.w, 0.20), facMat);
    m.position.set(hx, t.y + t.h * 0.5, hz); hubGrp.add(m);
    const l = new THREE.Mesh(uvBox(t.w + 0.016, 0.012, t.w + 0.016, 0.35), palette.titaniumTrim);
    l.position.set(hx, t.y + t.h - 0.004, hz); hubGrp.add(l);
  });
  b.addGroup(hubGrp, { label: '微型階梯次核心' });

  const domeGrp = new THREE.Group();
  const dBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.125, 0.04, 12), palette.gunmetal);
  dBase.position.set(-0.38, 0.044, 0.32); domeGrp.add(dBase);
  const dTop = new THREE.Mesh(new THREE.SphereGeometry(0.098, 12, 7, 0, Math.PI * 2, 0, Math.PI * 0.45), palette.titaniumTrim);
  dTop.position.set(-0.38, 0.060, 0.32); domeGrp.add(dTop);
  b.addGroup(domeGrp, { label: '微型裝甲圓頂艙' });

  // STAGE 4: ULTRA-DENSE TINY LOW-POLY URBAN CARPET (0.024–0.075m!)
  b.setStage(4, '超密集微縮底層街區群');
  let seed = 88123;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const cityGrp = new THREE.Group();
  for (let gx = 0; gx < 12; gx++) {
    for (let gz = 0; gz < 12; gz++) {
      const bx = -0.72 + gx * 0.132 + (rnd() - 0.5) * 0.012;
      const bz = -0.72 + gz * 0.132 + (rnd() - 0.5) * 0.012;
      if (bz > -0.39 && bz < 0.02) continue; // Clear canal & twin sloped walls
      if (Math.abs(bx + 0.04) < 0.06) continue; // Clear N-S viaduct
      if (Math.hypot(bx - hx, bz - hz) < 0.24) continue;
      if (Math.hypot(bx + 0.38, bz - 0.32) < 0.17) continue;

      const w = 0.048 + rnd() * 0.048;
      const d = 0.048 + rnd() * 0.048;
      const h = 0.024 + rnd() * 0.052;
      const m = new THREE.Mesh(uvBox(w, h, d, 0.16), facMat);
      m.position.set(bx, 0.024 + h * 0.5, bz);
      cityGrp.add(m);
    }
  }
  b.addGroup(cityGrp, { label: '兩岸超密集微縮街塊群' });

  // STAGE 5: CROSS ELEVATED VIADUCTS SPANNING WALLS & CANAL
  b.setStage(5, '十字跨牆高架幹道與微儲槽');
  b.add(new THREE.BoxGeometry(0.038, 0.015, 1.62), 'gunmetal', { pos: [-0.04, 0.148, 0], label: '南北跨牆高架主幹道' });
  b.add(new THREE.BoxGeometry(1.62, 0.014, 0.034), 'darkChassis', { pos: [0, 0.125, 0.12], label: '東西向高架聯絡道' });
  [-0.64, -0.19, 0.28, 0.68].forEach((p, i) => {
    b.add(new THREE.BoxGeometry(0.024, 0.125, 0.018), 'darkChassis', { pos: [-0.04, 0.086, p], label: `南北高架橋墩 #${i + 1}` });
  });
  const siloGrp = new THREE.Group();
  [[-0.58, 0.54], [-0.53, 0.54], [-0.555, 0.59]].forEach(([sx, sz]) => {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.048, 8), palette.ceramicIvory);
    s.position.set(sx, 0.024 + 0.024, sz); siloGrp.add(s);
  });
  b.addGroup(siloGrp, { label: '微型儲槽簇' });

  return b;
}
