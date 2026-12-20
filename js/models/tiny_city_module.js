import * as THREE from '../../vendor/three/build/three.module.js';
import { StudioBuilder, applyWorldBoxUVs } from './cad_builder.js';

export const MODEL_META = {
  slug: 'tiny-city-module',
  title: '階梯模組街區 · 1×1 雙翼微住複合區',
  footprint: '1×1 (1.65m)',
  gridCells: 1,
  stage: 5,
  coreGlowColor: '#48dff5',
  coreGlowPos: [0.0, 0.04, 0.0],
  note: '雙翼交錯階梯微住複合街區 · 低矮斜坡護牆＋下沉中央光帶廣場（青藍／暖琥珀）＋雙翼階梯住宅巨塊（0.28m）＋極密微縮住宅塊群（0.024~0.072m，零天線）',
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
  s.moveTo(0, 0);
  s.lineTo(dBot, 0);
  s.lineTo(dTop, h);
  s.lineTo(0, h);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false });
  g.translate(0, 0, -w * 0.5);
  g.computeVertexNormals();
  return applyWorldBoxUVs(g, tile);
}

/**
 * Model 14: Interlocking Brutalist Terraced Micro-Habitat Compound (1×1 Tiny City Module)
 * - Footprint: 1.65m × 1.65m, Max Stepped Monolith: 0.276m, Micro-blocks: 0.024–0.072m
 * - Low sloped perimeter curtain walls with rhythmic ribs & cyan entry portals
 * - Twin cross-wing stepped residential monoliths straddling a sunken central light-strip plaza
 * - Dense carpet of tiny residential micro-blocks (ZERO antennas, ZERO sticks, ZERO stairs!)
 */
export function buildModel(palette) {
  const b = new StudioBuilder(palette);
  const deckKey = palette.urbanDeck ? 'urbanDeck' : 'darkChassis';
  const facKey = palette.tinyCityFacade ? 'tinyCityFacade' : (palette.microDeckHull ? 'microDeckHull' : 'gunmetal');
  const canalKey = palette.canalGlow ? 'canalGlow' : 'tealBeacon';
  const amberKey = palette.amberGlow ? 'amberGlow' : 'workLamp';
  const facMat = palette[facKey];

  // STAGE 1: THIN ARMORED PERIMETER DECK & SUNKEN CENTRAL PLAZA WITH CYAN/AMBER LIGHT STRIPS
  b.setStage(1, '裝甲基板與下沉中央光帶廣場');
  b.add(uvBox(1.62, 0.024, 0.54, 0.85), deckKey, { pos: [0, 0.012, -0.54], label: '北側街區甲板' });
  b.add(uvBox(1.62, 0.024, 0.54, 0.85), deckKey, { pos: [0, 0.012,  0.54], label: '南側街區甲板' });
  b.add(uvBox(0.54, 0.024, 0.54, 0.85), deckKey, { pos: [-0.54, 0.012, 0], label: '西側街區甲板' });
  b.add(uvBox(0.54, 0.024, 0.54, 0.85), deckKey, { pos: [ 0.54, 0.012, 0], label: '東側街區甲板' });

  // Sunken central plaza basin
  b.add(uvBox(0.56, 0.010, 0.56, 0.45), 'darkChassis', { pos: [0, 0.005, 0], label: '下沉中央廣場底板' });
  b.add(new THREE.BoxGeometry(0.48, 0.004, 0.022), canalKey, { pos: [0, 0.012, 0], label: '廣場東西青藍光帶' });
  b.add(new THREE.BoxGeometry(0.022, 0.004, 0.48), canalKey, { pos: [0, 0.012, 0], label: '廣場南北青藍光帶' });

  const plazaGrp = new THREE.Group();
  [
    [-0.15, -0.15], [0.15, -0.15],
    [-0.15,  0.15], [0.15,  0.15],
  ].forEach(([ax, az]) => {
    const pad = new THREE.Mesh(uvBox(0.13, 0.008, 0.13, 0.30), palette.gunmetal);
    pad.position.set(ax, 0.014, az);
    plazaGrp.add(pad);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.004, 0.014), palette[amberKey]);
    strip.position.set(ax, 0.019, az);
    strip.userData.pbrMat = strip.material;
    plazaGrp.add(strip);
  });
  // Central low terraced concrete plinth
  const plinth = new THREE.Mesh(uvBox(0.11, 0.016, 0.11, 0.28), palette.titaniumTrim);
  plinth.position.set(0, 0.018, 0);
  plazaGrp.add(plinth);
  b.addGroup(plazaGrp, { label: '廣場暖琥珀光帶與低矮基台' });

  // STAGE 2: LOW SLOPED PERIMETER CURTAIN WALLS WITH GATE BREAKS
  b.setStage(2, '低矮斜坡外圍護牆與閘口');
  const wallGrp = new THREE.Group();
  const wallSegs = [
    // North & South segmented curtain walls
    { x: -0.44, z: -0.74, len: 0.56, rotY: Math.PI / 2 },
    { x:  0.44, z: -0.74, len: 0.56, rotY: Math.PI / 2 },
    { x: -0.44, z:  0.74, len: 0.56, rotY: Math.PI / 2 },
    { x:  0.44, z:  0.74, len: 0.56, rotY: Math.PI / 2 },
    // West & East segmented curtain walls
    { x: -0.74, z: -0.44, len: 0.56, rotY: 0 },
    { x: -0.74, z:  0.44, len: 0.56, rotY: 0 },
    { x:  0.74, z: -0.44, len: 0.56, rotY: 0 },
    { x:  0.74, z:  0.44, len: 0.56, rotY: 0 },
  ];
  wallSegs.forEach((w) => {
    const wm = new THREE.Mesh(makeSlopedWallGeo(w.len, 0.082, 0.10, 0.052, 0.45), palette.gunmetal);
    wm.position.set(w.x, 0.024, w.z);
    wm.rotation.y = w.rotY;
    wallGrp.add(wm);
    const count = 4;
    for (let k = 0; k < count; k++) {
      const off = -w.len * 0.40 + k * (w.len * 0.80 / (count - 1));
      const rib = new THREE.Mesh(uvBox(0.112, 0.086, 0.026, 0.4), palette.darkChassis);
      if (w.rotY === 0) rib.position.set(w.x, 0.067, w.z + off);
      else { rib.position.set(w.x + off, 0.067, w.z); rib.rotation.y = Math.PI / 2; }
      wallGrp.add(rib);
    }
  });
  // Corner bastions + recessed cyan entry gates
  [[-0.74, -0.74], [0.74, -0.74], [-0.74, 0.74], [0.74, 0.74]].forEach(([cx, cz]) => {
    const bast = new THREE.Mesh(uvBox(0.125, 0.094, 0.125, 0.35), palette.darkChassis);
    bast.position.set(cx, 0.024 + 0.047, cz);
    wallGrp.add(bast);
  });
  [[0, -0.74], [0, 0.74], [-0.74, 0], [0.74, 0]].forEach(([gx, gz]) => {
    const gate = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.026, 0.048), palette[canalKey]);
    gate.position.set(gx, 0.037, gz);
    gate.userData.pbrMat = gate.material;
    wallGrp.add(gate);
  });
  b.addGroup(wallGrp, { label: '四向低矮斜坡圍牆與青藍閘口' });

  // STAGE 3: TWIN CROSS-WING STEPPED RESIDENTIAL MONOLITHS (MAX HEIGHT 0.276m!)
  b.setStage(3, '雙翼交錯階梯微住巨構（0.28m）');
  const wingGrp = new THREE.Group();

  // Wing A (NW Monolith, E-W elongated, max Y = 0.276m)
  const ax = -0.34, az = -0.32;
  const tiersA = [
    { w: 0.44, d: 0.30, h: 0.068, y: 0.024, ox: 0.00, oz: 0.00 },
    { w: 0.33, d: 0.22, h: 0.068, y: 0.092, ox: 0.02, oz: 0.01 },
    { w: 0.22, d: 0.15, h: 0.064, y: 0.160, ox: 0.03, oz: 0.01 },
    { w: 0.13, d: 0.10, h: 0.044, y: 0.224, ox: 0.03, oz: 0.01 },
  ];
  tiersA.forEach((t) => {
    const body = new THREE.Mesh(uvBox(t.w, t.h, t.d, 0.20), facMat);
    body.position.set(ax + t.ox, t.y + t.h * 0.5, az + t.oz);
    wingGrp.add(body);
    const slab = new THREE.Mesh(uvBox(t.w + 0.016, 0.012, t.d + 0.016, 0.35), palette.titaniumTrim);
    slab.position.set(ax + t.ox, t.y + t.h - 0.004, az + t.oz);
    wingGrp.add(slab);
  });
  const capA = new THREE.Mesh(uvBox(0.11, 0.008, 0.08, 0.30), palette.darkChassis);
  capA.position.set(ax + 0.03, 0.272, az + 0.01);
  wingGrp.add(capA);
  // Sloped buttress spines on Wing A (North & South faces)
  [-0.08, 0.08].forEach((ox) => {
    [-1, 1].forEach((dir) => {
      const r = new THREE.Mesh(makeSlopedRampGeo(0.022, 0.14, 0.032, 0.19, 0.30), palette.darkChassis);
      r.position.set(ax + ox, 0.024, az + dir * 0.05);
      r.rotation.y = dir > 0 ? -Math.PI / 2 : Math.PI / 2;
      wingGrp.add(r);
    });
  });

  // Wing B (SE Monolith, N-S elongated cross-wing, max Y = 0.254m)
  const bx0 = 0.34, bz0 = 0.32;
  const tiersB = [
    { w: 0.30, d: 0.44, h: 0.064, y: 0.024, ox: 0.00, oz: 0.00 },
    { w: 0.22, d: 0.33, h: 0.064, y: 0.088, ox: -0.01, oz: -0.02 },
    { w: 0.15, d: 0.21, h: 0.056, y: 0.152, ox: -0.01, oz: -0.03 },
    { w: 0.10, d: 0.12, h: 0.038, y: 0.208, ox: -0.01, oz: -0.03 },
  ];
  tiersB.forEach((t) => {
    const body = new THREE.Mesh(uvBox(t.w, t.h, t.d, 0.20), facMat);
    body.position.set(bx0 + t.ox, t.y + t.h * 0.5, bz0 + t.oz);
    wingGrp.add(body);
    const slab = new THREE.Mesh(uvBox(t.w + 0.016, 0.012, t.d + 0.016, 0.35), palette.titaniumTrim);
    slab.position.set(bx0 + t.ox, t.y + t.h - 0.004, bz0 + t.oz);
    wingGrp.add(slab);
  });
  const capB = new THREE.Mesh(uvBox(0.08, 0.008, 0.10, 0.30), palette.darkChassis);
  capB.position.set(bx0 - 0.01, 0.250, bz0 - 0.03);
  wingGrp.add(capB);
  // Sloped buttress spines on Wing B (West & East faces)
  [-0.08, 0.08].forEach((oz) => {
    [-1, 1].forEach((dir) => {
      const r = new THREE.Mesh(makeSlopedRampGeo(0.022, 0.14, 0.032, 0.175, 0.30), palette.darkChassis);
      r.position.set(bx0 + dir * 0.05, 0.024, bz0 + oz);
      r.rotation.y = dir > 0 ? 0 : Math.PI;
      wingGrp.add(r);
    });
  });

  // Auxiliary balanced stepped sub-modules in NE & SW quadrants (max Y = 0.156m)
  [
    { x:  0.42, z: -0.40 },
    { x: -0.42, z:  0.40 },
  ].forEach(({ x, z }) => {
    const t1 = new THREE.Mesh(uvBox(0.24, 0.062, 0.22, 0.20), facMat);
    t1.position.set(x, 0.024 + 0.031, z); wingGrp.add(t1);
    const l1 = new THREE.Mesh(uvBox(0.254, 0.010, 0.234, 0.35), palette.titaniumTrim);
    l1.position.set(x, 0.084, z); wingGrp.add(l1);
    const t2 = new THREE.Mesh(uvBox(0.15, 0.056, 0.14, 0.20), facMat);
    t2.position.set(x, 0.086 + 0.028, z); wingGrp.add(t2);
    const l2 = new THREE.Mesh(uvBox(0.162, 0.010, 0.152, 0.35), palette.darkChassis);
    l2.position.set(x, 0.145, z); wingGrp.add(l2);
  });
  b.addGroup(wingGrp, { label: '雙翼階梯住宅巨構與對角副模組' });

  // STAGE 4: ULTRA-DENSE TINY RESIDENTIAL MICRO-BLOCK CARPET (0.024–0.072m!)
  b.setStage(4, '超密集微縮住宅塊群');
  let seed = 51409;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const blocksGrp = new THREE.Group();
  for (let gx = 0; gx < 12; gx++) {
    for (let gz = 0; gz < 12; gz++) {
      const mx = -0.66 + gx * 0.120 + (rnd() - 0.5) * 0.010;
      const mz = -0.66 + gz * 0.120 + (rnd() - 0.5) * 0.010;
      // Clear sunken central plaza
      if (Math.abs(mx) < 0.30 && Math.abs(mz) < 0.30) continue;
      // Clear perimeter curtain walls
      if (Math.abs(mx) > 0.66 || Math.abs(mz) > 0.66) continue;
      // Clear Wing A & Wing B footprints
      if (Math.abs(mx - ax) < 0.25 && Math.abs(mz - az) < 0.19) continue;
      if (Math.abs(mx - bx0) < 0.19 && Math.abs(mz - bz0) < 0.25) continue;
      // Clear NE & SW sub-modules
      if (Math.abs(mx - 0.42) < 0.15 && Math.abs(mz + 0.40) < 0.14) continue;
      if (Math.abs(mx + 0.42) < 0.15 && Math.abs(mz - 0.40) < 0.14) continue;

      const w = 0.046 + rnd() * 0.046;
      const d = 0.046 + rnd() * 0.046;
      const h = 0.024 + rnd() * 0.048; // 0.024–0.072m
      const m = new THREE.Mesh(uvBox(w, h, d, 0.16), facMat);
      m.position.set(mx, 0.024 + h * 0.5, mz);
      blocksGrp.add(m);
      if (rnd() > 0.52) {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(w * 0.64, 0.010, d * 0.64), palette.darkChassis);
        cap.position.set(mx, 0.024 + h + 0.005, mz);
        blocksGrp.add(cap);
      }
    }
  }
  b.addGroup(blocksGrp, { label: '超密集微縮住宅街塊群' });

  // STAGE 5: INTERLOCKING SKY-BRIDGE LINKING TWIN WINGS & MICRO UTILITY CISTERNS
  b.setStage(5, '跨廣場連廊與微型公用儲槽');
  const bridgeGrp = new THREE.Group();
  // L-shaped elevated module sky-bridge connecting Wing A (NW) to Wing B (SE) along plaza rim
  const spanN = new THREE.Mesh(uvBox(0.68, 0.016, 0.036, 0.35), palette.gunmetal);
  spanN.position.set(0.0, 0.112, -0.26);
  bridgeGrp.add(spanN);
  const spanE = new THREE.Mesh(uvBox(0.036, 0.016, 0.68, 0.35), palette.gunmetal);
  spanE.position.set(0.26, 0.112, 0.0);
  bridgeGrp.add(spanE);
  const spanS = new THREE.Mesh(uvBox(0.68, 0.014, 0.032, 0.35), palette.darkChassis);
  spanS.position.set(0.0, 0.098, 0.26);
  bridgeGrp.add(spanS);
  const spanW = new THREE.Mesh(uvBox(0.032, 0.014, 0.68, 0.35), palette.darkChassis);
  spanW.position.set(-0.26, 0.098, 0.0);
  bridgeGrp.add(spanW);
  // Support piers at plaza corners
  [[-0.26, -0.26], [0.26, -0.26], [-0.26, 0.26], [0.26, 0.26]].forEach(([px, pz]) => {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.094, 0.028), palette.darkChassis);
    pier.position.set(px, 0.062, pz);
    bridgeGrp.add(pier);
  });
  b.addGroup(bridgeGrp, { label: '環廣場高架模組連廊' });

  const siloGrp = new THREE.Group();
  [[-0.58, -0.14], [-0.58, -0.09], [0.58, 0.09], [0.58, 0.14]].forEach(([sx, sz]) => {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.044, 8), palette.ceramicIvory);
    s.position.set(sx, 0.024 + 0.022, sz);
    siloGrp.add(s);
  });
  b.addGroup(siloGrp, { label: '微型維生儲槽' });

  return b;
}
