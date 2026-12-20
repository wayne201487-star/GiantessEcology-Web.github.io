import * as THREE from '../../vendor/three/build/three.module.js';
import { StudioBuilder, makeBeveledOctagon, makeChamferedBox, makePipeFromPoints, addMegaSmokestack, scaleRadialUVs } from './cad_builder.js';

export const MODEL_META = {
  slug: 'crude-oil-cracker',
  title: '03 黑暗毛冠 · 3×3 原油裂解塔',
  footprint: '3×3 (4.95m)',
  stage: 5,
  coreGlowColor: '#ff7028',
  coreGlowPos: [-0.42, 4.6, -0.18],
  note: 'Stage 5 / 5 寫實巨物重工版 · 1024px 鉚釘裝甲法線材質、微觀星點舷窗塔樓群、雙聯巨型重金屬工業煙囪（移除卡通火焰）',
};

// Kilometer-scale micro-tower clad in REAL riveted armor + ultra-dense microscopic pinpoint porthole windows!
function addMicroTower(b, { x, y, z, w, h, d, accent = 'amber', hasSpire = true, label = '微型附屬塔樓' }, palette) {
  const grp = new THREE.Group();
  grp.position.set(x, y, z);

  const deckMat = accent === 'violet'
    ? (palette.microDeckViolet || palette.microDeckHull || palette.gunmetal)
    : (palette.microDeckHull || palette.gunmetal);

  const base = new THREE.Mesh(makeChamferedBox(w * 1.12, h * 0.22, d * 1.12, 0.015, 0.85), palette.darkChassis);
  base.position.y = h * 0.11; grp.add(base);
  // Tile micro-window hull at 0.55m -> packs dozens of razor-sharp pinpoint skyscraper windows onto each miniature tower!
  const shaft = new THREE.Mesh(makeChamferedBox(w, h * 0.72, d, 0.015, 0.52), deckMat);
  shaft.position.y = h * 0.22 + h * 0.36; grp.add(shaft);
  const crown = new THREE.Mesh(makeChamferedBox(w * 0.76, h * 0.16, d * 0.76, 0.012, 0.90), palette.titaniumTrim);
  crown.position.y = h * 0.94; grp.add(crown);
  b.addGroup(grp, { label });
}

function addStrut(b, p0, p1, thick, matKey, label) {
  const v0 = new THREE.Vector3(...p0), v1 = new THREE.Vector3(...p1);
  const diff = new THREE.Vector3().subVectors(v1, v0);
  const len = diff.length();
  const mid = new THREE.Vector3().addVectors(v0, v1).multiplyScalar(0.5);
  const m = b.add(new THREE.BoxGeometry(thick, len, thick), matKey, { pos: [mid.x, mid.y, mid.z], label });
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), diff.normalize());
  return m;
}

/**
 * High-Precision 3×3 Crude Oil Catalytic Cracker Megastructure (03 黑暗毛冠【魅氣】專屬：原油裂解塔)
 * Blade-Runner-inspired kilometer-scale dark petrochemical monolith:
 * - Towering multi-stage stepped catalytic fractionation spire + fiery furnace louver galleries
 * - Cantilevered high-altitude lattice gas flare stack boom with pulsing molten plasma flare
 * - Bulbous FCC catalytic regenerator vessel with Dark-Forest pheromone-violet intake collar
 * - Stacked glossy obsidian crude-oil storage drums + 7 tiny multi-story base micro-towers!
 */
export function buildModel(palette, { cellSize = 1.65 } = {}) {
  const b = new StudioBuilder(palette);
  const oilKey = palette.crudeOil ? 'crudeOil' : 'darkChassis';
  const flareKey = palette.flareGlow ? 'flareGlow' : 'amberGlow';
  const flareCoreKey = palette.flareCore ? 'flareCore' : 'frankincenseMist';
  const violetKey = palette.pheromoneViolet ? 'pheromoneViolet' : 'tealBeacon';
  const lampKey = palette.workLamp ? 'workLamp' : 'amberGlow';

  // =========================================================================
  // STAGE 1: HEAVY KERATIN-CLAMP FOUNDATION, CRUDE SUMPS & 7 BASE MICRO-TOWERS
  // =========================================================================
  b.setStage(1, '黑金集油基座與微型副塔群');

  // 1A. Heavy reinforced obsidian-steel foundation slab (4.72m × 4.72m inside 4.95m 3×3 pad!)
  b.add(makeChamferedBox(4.72, 0.30, 4.72, 0.06), 'darkChassis', {
    pos: [0, 0.15, 0],
    label: '重型毛冠錨固裝甲底板',
  });

  // Recessed glossy black crude-oil thermal sump channels crossed by grating decks
  b.add(new THREE.BoxGeometry(4.24, 0.08, 4.24), oilKey, {
    pos: [0, 0.31, 0],
    label: '黑金原油熱沉集油池',
  });
  b.add(makeChamferedBox(3.96, 0.24, 3.96, 0.04), 'gunmetal', {
    pos: [0, 0.44, 0],
    label: '主裂解組抬升鋼甲平台',
  });

  // Perimeter dark armor curbing + front hazard edge
  for (const [idx, px, pz, sx, sz] of [
    [0, 0,  2.24, 4.54, 0.22],
    [1, 0, -2.24, 4.54, 0.22],
    [2,  2.24, 0, 0.22, 4.28],
    [3, -2.24, 0, 0.22, 4.28],
  ]) {
    b.add(makeChamferedBox(sx, 0.26, sz, 0.03), 'darkChassis', {
      pos: [px, 0.34, pz],
      label: `外圍防火油堤牆 #${idx + 1}`,
    });
  }
  b.add(new THREE.BoxGeometry(2.80, 0.09, 0.05), 'hazardTrim', {
    pos: [-0.20, 0.35, 2.36],
    label: '前緣高溫防爆警示條',
  });

  // 4 Heavy Keratin-Grip Corner Pincer Buttresses biting deep into the snapped hair shaft!
  for (const [idx, sx, sz] of [[0, -1, -1], [1, 1, -1], [2, 1, 1], [3, -1, 1]]) {
    const claw = new THREE.Group();
    const ang = Math.atan2(sz, sx);
    claw.position.set(sx * 2.02, 0, sz * 2.02);
    claw.rotation.y = -ang + Math.PI / 2;
    const foot = new THREE.Mesh(makeChamferedBox(0.74, 0.24, 0.88, 0.04), palette.darkChassis);
    foot.position.set(0, 0.12, 0.12); claw.add(foot);
    const arm = new THREE.Mesh(makeChamferedBox(0.46, 0.96, 0.52, 0.04), palette.gunmetal);
    arm.position.set(0, 0.56, -0.06); arm.rotation.x = 0.24; claw.add(arm);
    const cap = new THREE.Mesh(makeChamferedBox(0.50, 0.16, 0.36, 0.025), palette.bronzePipe);
    cap.position.set(0, 0.96, -0.18); claw.add(cap);
    b.addGroup(claw, { label: `毛鱗角位抓地巨爪 #${idx + 1}` });
  }

  // 1B. MEGALOPHOBIA SCALE CONTRAST: 7 TINY MULTI-STORY MICRO-TOWERS & MINI-BLOCKS HUDDLED AROUND BASE!
  addMicroTower(b, { x: -1.92, y: 0.54, z:  1.42, w: 0.44, h: 1.28, d: 0.40, floors: 7, accent: 'amber',  label: '微型煉油調度塔 A（尺度對照）' }, palette);
  addMicroTower(b, { x: -1.24, y: 0.54, z:  1.88, w: 0.40, h: 0.86, d: 0.36, floors: 5, accent: 'violet', label: '微型魅氣過濾樓 B（尺度對照）' }, palette);
  addMicroTower(b, { x: -0.58, y: 0.54, z:  1.92, w: 0.36, h: 1.08, d: 0.36, floors: 6, accent: 'amber',  label: '微型壓縮泵控塔 C（尺度對照）' }, palette);
  addMicroTower(b, { x:  0.14, y: 0.54, z:  1.94, w: 0.34, h: 0.72, d: 0.34, floors: 4, accent: 'amber',  label: '微型熱能變電樓 D（尺度對照）' }, palette);
  addMicroTower(b, { x:  1.96, y: 0.54, z:  1.82, w: 0.40, h: 0.96, d: 0.36, floors: 5, accent: 'violet', label: '微型倉儲監控塔 E（尺度對照）' }, palette);
  // Remove the back-left micro-tower that would collide with Smokestack #1 (-1.44, -1.26) -> move cleanly to Far-Left Front (-1.94, -0.58)
  addMicroTower(b, { x: -1.94, y: 0.54, z: -0.52, w: 0.42, h: 1.14, d: 0.38, accent: 'amber',  label: '微型左翼發電塔 F（尺度對照）' }, palette);
  addMicroTower(b, { x:  0.18, y: 0.54, z: -1.92, w: 0.46, h: 0.92, d: 0.36, floors: 5, accent: 'violet', label: '微型背側催化副樓 G（尺度對照）' }, palette);

  // =========================================================================
  // STAGE 2: COLOSSAL STEPPED FRACTIONATION SPIRE, FLARE BOOM & FCC REGENERATOR
  // =========================================================================
  b.setStage(2, '分餾巨柱、高空火炬與催化球');

  // --- 2A. Hero Center-Left Multi-Stage Catalytic Fractionation Cracker Spire (x=-0.42, z=-0.18, h=9.15m!) ---
  const CX = -0.42, CZ = -0.18;
  b.add(makeBeveledOctagon(1.24, 0.88, 0.06), 'darkChassis', {
    pos: [CX, 0.54, CZ],
    label: '主分餾裂解塔八角重座',
  });

  // Stepped cylindrical-conical petrochemical fractionation tower profile (LatheGeometry)
  const fracPts = [
    new THREE.Vector2(1.06, 1.38),
    new THREE.Vector2(1.02, 2.42),
    new THREE.Vector2(1.12, 2.52),
    new THREE.Vector2(1.12, 2.94),
    new THREE.Vector2(0.92, 3.10),
    new THREE.Vector2(0.88, 4.46),
    new THREE.Vector2(0.98, 4.56),
    new THREE.Vector2(0.98, 4.96),
    new THREE.Vector2(0.76, 5.14),
    new THREE.Vector2(0.72, 6.40),
    new THREE.Vector2(0.82, 6.50),
    new THREE.Vector2(0.82, 6.86),
    new THREE.Vector2(0.54, 7.12),
    new THREE.Vector2(0.46, 8.22),
    new THREE.Vector2(0.32, 8.58),
    new THREE.Vector2(0.22, 8.64),
  ];
  const fracGeo = scaleRadialUVs(new THREE.LatheGeometry(fracPts, 32), 0.92, 7.3, 1.35);
  b.add(fracGeo, 'gunmetal', {
    pos: [CX, 0, CZ],
    label: '多級催化分餾巨柱主體',
  });

  // 3 Fiery Molten-Orange Catalytic Furnace Louver Galleries along the spire (y = 2.73, 4.76, 6.68)!
  for (const [gi, gy, gr, slatN] of [[0, 2.73, 1.04, 18], [1, 4.76, 0.90, 16], [2, 6.68, 0.74, 14]]) {
    b.add(new THREE.CylinderGeometry(gr, gr, 0.34, 28), flareKey, {
      pos: [CX, gy, CZ], label: `高溫催化裂解爐膛光芯 #${gi + 1}`, castShadow: false,
    });
    const slatG = makeChamferedBox(0.08, 0.42, 0.045, 0.008);
    b.addRadial(slatN, (k, ang, cx, cz) => {
      b.add(slatG, 'darkChassis', {
        pos: [CX + cx * (gr + 0.09), gy, CZ + cz * (gr + 0.09)],
        rot: [0, -ang + 0.22, 0],
        label: `裂解爐防爆散熱百葉 ${gi + 1}-${k + 1}`,
      });
    });
    // Heavy forged bronze expansion flange bands above & below each furnace gallery
    b.add(new THREE.TorusGeometry(gr + 0.11, 0.042, 8, 32), 'bronzePipe', {
      pos: [CX, gy + 0.22, CZ], rot: [Math.PI / 2, 0, 0], label: `爐膛上壓環 #${gi + 1}`,
    });
    b.add(new THREE.TorusGeometry(gr + 0.11, 0.042, 8, 32), 'bronzePipe', {
      pos: [CX, gy - 0.22, CZ], rot: [Math.PI / 2, 0, 0], label: `爐膛下壓環 #${gi + 1}`,
    });
  }

  // 4 Vertical Armored Heat-Shield Buttress Ribs clinging up the sides of the main cracker!
  b.addRadial(4, (i, ang, cx, cz) => {
    b.add(makeChamferedBox(0.24, 5.45, 0.18, 0.02), 'darkChassis', {
      pos: [CX + cx * 1.02, 4.18, CZ + cz * 1.02],
      rot: [0, -ang, 0],
      label: `分餾柱垂直防熱裝甲肋 #${i + 1}`,
    });
  }, { startAngle: Math.PI / 4 });

  // Vertical Multi-Deck Brutalist Control Spine clad in real riveted micro-porthole hull (hundreds of pinpoint windows!)
  {
    const spine = new THREE.Group();
    spine.position.set(CX - 0.72, 4.10, CZ + 0.72);
    spine.rotation.y = -Math.PI / 4;
    const body = new THREE.Mesh(makeChamferedBox(0.58, 5.10, 0.46, 0.03, 0.92), palette.microDeckViolet || palette.microDeckHull || palette.darkChassis);
    spine.add(body);
    const cap = new THREE.Mesh(makeChamferedBox(0.64, 0.24, 0.52, 0.025, 1.1), palette.titaniumTrim);
    cap.position.y = 2.62; spine.add(cap);
    // External vertical armor edge buttresses framing the micro-window wall
    for (const ox of [-0.28, 0.28]) {
      const rib = new THREE.Mesh(makeChamferedBox(0.08, 5.14, 0.50, 0.012, 1.2), palette.darkChassis);
      rib.position.x = ox; spine.add(rib);
    }
    b.addGroup(spine, { label: '主分餾柱微觀星點舷窗指揮脊' });
  }

  // Top Heavy Armored Exhaust Shroud + Recessed Furnace Grate on Main Fractionator
  b.add(new THREE.TorusGeometry(0.32, 0.048, 8, 20), 'titaniumTrim', {
    pos: [CX, 8.60, CZ], rot: [Math.PI / 2, 0, 0], label: '主分餾柱頂排氣口環',
  });

  // --- 2B. TWIN MONUMENTAL BRUTALIST HEAVY-METAL INDUSTRIAL SMOKESTACKS (Replaces cartoon oval flame!) ---
  // Colossal riveted steel chimneys braced with external trusses, bolted thermal collars & deep incandescent exhaust grates!
  addMegaSmokestack(b, {
    x: -1.44, y: 0.54, z: -1.26,
    baseR: 0.48, topR: 0.30, height: 8.65,
    ribs: 8, hasGlowThroat: true, collarMatKey: 'bronzePipe',
    label: '一號巨型重金屬排氣主煙囪（9.2m 公里級巨構）',
  }, palette);
  addMegaSmokestack(b, {
    x: -0.46, y: 0.54, z: -1.56,
    baseR: 0.38, topR: 0.24, height: 7.35,
    ribs: 8, hasGlowThroat: true, collarMatKey: 'titaniumTrim',
    label: '二號重金屬輔助高溫煙囪',
  }, palette);
  // Heavy structural steel truss bridges bracing BOTH colossal smokestacks cleanly back into the main fractionator!
  for (const [bi, by] of [[0, 3.35], [1, 5.45], [2, 7.15]]) {
    addStrut(b, [-1.44, by, -1.26], [CX, by, CZ], 0.12, 'darkChassis', `主煙囪抗風桁架連桿 #${bi + 1}`);
    if (by < 7.0) {
      addStrut(b, [-0.46, by, -1.56], [CX, by, CZ], 0.10, 'darkChassis', `副煙囪抗風桁架連桿 #${bi + 1}`);
      addStrut(b, [-1.44, by, -1.26], [-0.46, by, -1.56], 0.10, 'titaniumTrim', `雙煙囪橫向聯結樑 #${bi + 1}`);
    }
  }
  // Massive heavy exhaust breech ducts routing hot catalytic exhaust from main cracker directly into both giant smokestacks!
  b.add(makePipeFromPoints([
    [CX - 0.52, 2.24, CZ - 0.68],
    [-1.02, 2.38, -0.96],
    [-1.44, 1.92, -1.26],
  ], 0.16, 22, 12), 'smokestackSteel', { label: '一號巨煙囪高溫廢氣總煙道' });
  b.add(makePipeFromPoints([
    [CX + 0.05, 1.98, CZ - 0.84],
    [-0.24, 2.08, -1.22],
    [-0.46, 1.72, -1.56],
  ], 0.13, 18, 12), 'smokestackSteel', { label: '二號巨煙囪廢氣匯流煙道' });

  // --- 2C. HERO BULBOUS FCC CATALYTIC REGENERATOR VESSEL (Right-Rear: x=+1.22, z=-0.88, h=7.15m!) ---
  const RX = 1.22, RZ = -0.88;
  b.add(makeBeveledOctagon(0.82, 0.72, 0.05), 'darkChassis', {
    pos: [RX, 0.54, RZ], label: 'FCC 催化再生塔八角基座',
  });
  const fccPts = [
    new THREE.Vector2(0.56, 1.24),
    new THREE.Vector2(0.50, 3.05),
    new THREE.Vector2(0.56, 3.22),
    new THREE.Vector2(0.84, 3.88), // Iconic wide bulbous FCC regenerator drum!
    new THREE.Vector2(0.86, 5.18),
    new THREE.Vector2(0.66, 5.66),
    new THREE.Vector2(0.36, 6.24),
    new THREE.Vector2(0.30, 6.82),
    new THREE.Vector2(0.18, 6.86),
  ];
  const fccGeo = scaleRadialUVs(new THREE.LatheGeometry(fccPts, 28), 0.76, 5.6, 1.35);
  b.add(fccGeo, 'gunmetal', {
    pos: [RX, 0, RZ], label: 'FCC 流體催化再生巨球塔',
  });
  // Glowing Dark-Forest 【魅氣】 Violet-Magenta Pheromone Catalyst Intake Collar wrapping the FCC drum!
  b.add(new THREE.TorusGeometry(0.88, 0.045, 10, 32), violetKey, {
    pos: [RX, 4.52, RZ], rot: [Math.PI / 2, 0, 0], label: '魅氣催化再生紫光感測環', castShadow: false,
  });
  b.add(new THREE.TorusGeometry(0.86, 0.048, 10, 32), 'bronzePipe', {
    pos: [RX, 3.92, RZ], rot: [Math.PI / 2, 0, 0], label: 'FCC 巨球下鍛銅承壓環',
  });
  b.add(new THREE.TorusGeometry(0.86, 0.048, 10, 32), 'bronzePipe', {
    pos: [RX, 5.14, RZ], rot: [Math.PI / 2, 0, 0], label: 'FCC 巨球上鍛銅承壓環',
  });

  // =========================================================================
  // STAGE 3: TWIN STACKED GLOSSY CRUDE DRUMS, HEAT EXCHANGER & MEGA OVERHEAD PIPE RACK
  // =========================================================================
  b.setStage(3, '黑金臥罐群、熱交陣與巨管廊');

  // 3A. Twin Piggyback Stacked Glossy Pitch-Black Pressurized Crude-Oil Storage Drums (Front-Right: x=+1.06, z=+1.22)
  const BX = 1.06, BZ = 1.22, BLEN = 1.48, BRAD = 0.38;
  for (const [ti, by] of [[0, 1.12], [1, 2.08]]) {
    const cGeo = new THREE.CylinderGeometry(BRAD, BRAD, BLEN, 28);
    cGeo.rotateZ(Math.PI / 2);
    b.add(cGeo, oilKey, { pos: [BX, by, BZ], label: `黑金高壓原油臥式儲罐 #${ti + 1}` });
    const capG = new THREE.SphereGeometry(BRAD, 20, 12);
    b.add(capG, 'gunmetal', { pos: [BX - BLEN * 0.5, by, BZ], scale: [0.62, 1, 1], label: `原油臥罐左封頭 #${ti + 1}` });
    b.add(capG, 'gunmetal', { pos: [BX + BLEN * 0.5, by, BZ], scale: [0.62, 1, 1], label: `原油臥罐右封頭 #${ti + 1}` });
    for (const ox of [-0.50, 0, 0.50]) {
      b.add(new THREE.TorusGeometry(BRAD + 0.018, 0.032, 8, 28), 'bronzePipe', {
        pos: [BX + ox, by, BZ], rot: [0, Math.PI / 2, 0], label: `原油臥罐加熱箍環 #${ti + 1}`,
      });
    }
    // Fiery molten-amber thermal jacket strip facing front
    b.add(new THREE.BoxGeometry(0.92, 0.045, 0.04), flareKey, {
      pos: [BX, by, BZ + BRAD + 0.02], label: `原油加熱溫控光帶 #${ti + 1}`, castShadow: false,
    });
  }
  // Twin tall heavy steel frame cradles supporting BOTH stacked crude oil drums from deck y=0.54 -> 2.15!
  for (const [ci, ox] of [[0, -0.48], [1, 0.48]]) {
    b.add(makeChamferedBox(0.18, 1.62, 0.86, 0.025), 'darkChassis', {
      pos: [BX + ox, 1.35, BZ], label: `雙層原油儲罐重型鞍架 #${ci + 1}`,
    });
  }

  // 3B. Dark-Forest Pheromone-Vapor Tubular Heat-Exchanger Bank (Left-Mid: x=-1.64, z=+0.32, y=1.05..3.55)
  {
    const hxGrp = new THREE.Group();
    hxGrp.position.set(-1.66, 2.28, 0.34);
    const frame = new THREE.Mesh(makeChamferedBox(0.62, 2.68, 1.18, 0.03), palette.darkChassis);
    hxGrp.add(frame);
    const tubeGeo = new THREE.CylinderGeometry(0.16, 0.16, 1.08, 16);
    tubeGeo.rotateX(Math.PI / 2);
    for (let r = 0; r < 5; r++) {
      const py = -0.96 + r * 0.48;
      const drum = new THREE.Mesh(tubeGeo, r % 2 === 0 ? palette.bronzePipe : palette.titaniumTrim);
      drum.position.set(0.06, py, 0); hxGrp.add(drum);
      const glow = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.02, 6, 16), palette[violetKey]);
      glow.position.set(0.06, py, 0.54); glow.userData.pbrMat = palette[violetKey]; hxGrp.add(glow);
    }
    b.addGroup(hxGrp, { label: '五層魅氣冷凝管殼式熱交換陣' });
  }

  // 3C. GIGANTIC CURVED OVERHEAD CATALYTIC CROSSOVER DUCT (Fractionation Spire -> Bulbous FCC Regenerator!)
  b.add(makePipeFromPoints([
    [CX + 0.72, 5.42, CZ - 0.28],
    [0.36, 6.28, -0.58],
    [RX - 0.18, 6.08, RZ],
    [RX - 0.28, 5.36, RZ],
  ], 0.155, 34, 14), 'bronzePipe', { label: '巨口徑高架催化裂解跨接總管' });

  // Twin parallel lower return feed conduits (FCC Regenerator -> Fractionator & Crude Storage Drums)
  b.add(makePipeFromPoints([
    [RX - 0.46, 3.22, RZ + 0.22],
    [0.44, 3.16, -0.42],
    [CX + 0.88, 3.16, CZ - 0.24],
  ], 0.095, 22, 12), 'titaniumTrim', { label: '催化劑高溫迴流主管' });
  b.add(makePipeFromPoints([
    [CX + 0.78, 2.18, CZ + 0.62],
    [0.52, 2.52, 0.56],
    [BX - 0.28, 2.52, BZ],
    [BX - 0.28, 2.42, BZ],
  ], 0.088, 26, 12), 'bronzePipe', { label: '成品重質原油輸出高架管' });
  b.add(makePipeFromPoints([
    [-1.44, 3.32, 0.34],
    [-1.12, 3.48, 0.08],
    [CX - 0.72, 3.48, CZ + 0.12],
  ], 0.082, 20, 10), 'titaniumTrim', { label: '熱交換陣高壓進料管' });

  // =========================================================================
  // STAGE 4: ARMORED SKY-DECKS, CANTILEVERED CARGO SHUTTLE DOCK & SERVO VALVES
  // (100% Kilometer-Scale Megastructure — ZERO human stairs, railings, or hand-wheels!)
  // =========================================================================
  b.setStage(4, '重裝甲環橋、貨運停機坪與閥組');

  // 4A. Dual Heavy Armored Structural Ring Decks around the Fractionation Spire (y = 3.24m & y = 5.26m)
  for (const [di, dy, rIn, rOut] of [[0, 3.24, 0.94, 1.38], [1, 5.26, 0.78, 1.24]]) {
    const sh = new THREE.Shape();
    sh.absarc(0, 0, rOut, 0, Math.PI * 2, false);
    const hl = new THREE.Path();
    hl.absarc(0, 0, rIn, 0, Math.PI * 2, true);
    sh.holes.push(hl);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: false, curveSegments: 32 });
    g.rotateX(-Math.PI / 2);
    b.add(g, 'grating', { pos: [CX, dy, CZ], label: `分餾塔第 ${di + 1} 層裝甲環橋` });
    b.add(new THREE.CylinderGeometry(rOut + 0.02, rOut + 0.04, 0.24, 32, 1, true), 'darkChassis', {
      pos: [CX, dy + 0.14, CZ], label: `環橋重裝甲防爆胸牆 #${di + 1}`,
    });
    b.add(new THREE.TorusGeometry(rOut + 0.02, 0.032, 8, 36), 'bronzePipe', {
      pos: [CX, dy + 0.26, CZ], rot: [Math.PI / 2, 0, 0], label: `環橋鍛銅頂緣 #${di + 1}`,
    });
  }

  // Heavy Armored Pipe-Bridge Deck connecting Fractionation Spire -> FCC Regenerator at y = 3.24m!
  b.add(makeChamferedBox(1.56, 0.16, 0.56, 0.02), 'darkChassis', {
    pos: [0.46, 3.24, -0.54], rot: [0, 0.36, 0], label: '分餾塔－再生球重型連通橋',
  });

  // 4B. Cantilevered Armored Heavy Cargo-Shuttle Dock jutting cleanly out Right-Mid Flank (x=+1.84, y=3.68, z=+0.34)!
  // Zero overlap with FCC Regenerator (z=-0.88) or Stacked Crude Drums (y_top=2.46, z=+1.22)!
  {
    const dock = new THREE.Group();
    dock.position.set(1.84, 3.68, 0.34);

    const pad = new THREE.Mesh(makeBeveledOctagon(0.72, 0.16, 0.03), palette.darkChassis);
    pad.position.y = -0.08; dock.add(pad);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.60, 0.03, 16), palette.gunmetal);
    top.position.y = 0.085; dock.add(top);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.02, 6, 24), palette[flareKey]);
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.105; ring.userData.pbrMat = palette[flareKey]; dock.add(ring);
    const bridge = new THREE.Mesh(makeChamferedBox(0.84, 0.18, 0.44, 0.02), palette.gunmetal);
    bridge.position.set(-0.62, 0, -0.28); bridge.rotation.y = -0.42; dock.add(bridge);
    // Massive diagonal structural support struts anchoring dock cleanly down into the FCC tower base & bridge!
    for (const oz of [-0.26, 0.26]) {
      const st = new THREE.Mesh(makeChamferedBox(0.11, 1.38, 0.11, 0.015), palette.titaniumTrim);
      st.position.set(-0.46, -0.58, oz - 0.12); st.rotation.z = -0.58; dock.add(st);
    }
    for (const [cx, cz] of [[-0.52, 0.52], [0.52, 0.52], [0.52, -0.52], [-0.52, -0.52]]) {
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), palette.amberGlow);
      led.position.set(cx, 0.13, cz); led.userData.pbrMat = palette.amberGlow; dock.add(led);
    }
    b.addGroup(dock, { label: '側翼懸臂式重載油輪穿梭艇停機坪' });
  }

  // 4C. 4 Heavy Hydraulic Servo-Valve Actuators + 24 Forged Flange Hex Bolts
  for (const [idx, px, py, pz, ry] of [
    [0, BX - 0.28, 2.52, BZ + 0.24, 0],
    [1, BX + 0.78, 1.12, BZ, Math.PI / 2],
    [2, RX + 0.58, 2.28, RZ, Math.PI / 2],
    [3, CX + 0.96, 2.18, CZ + 0.62, 0.5],
  ]) {
    const vGrp = new THREE.Group();
    vGrp.position.set(px, py, pz); vGrp.rotation.y = ry;
    vGrp.add(new THREE.Mesh(makeChamferedBox(0.20, 0.22, 0.18, 0.02), palette.darkChassis));
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.062, 0.22, 10), palette.bronzePipe);
    cyl.rotation.z = Math.PI / 2; cyl.position.x = 0.12; vGrp.add(cyl);
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.03, 0.03), palette[flareKey]);
    led.position.set(0, 0.05, 0.095); led.userData.pbrMat = palette[flareKey]; vGrp.add(led);
    b.addGroup(vGrp, { label: `高溫高壓液壓伺服閘閥 #${idx + 1}` });
  }
  const boltGeo = new THREE.CylinderGeometry(0.034, 0.034, 0.065, 6);
  b.addRadial(16, (i, ang, cx, cz) => {
    b.add(boltGeo, 'bronzePipe', { pos: [CX + cx * 1.12, 1.44, CZ + cz * 1.12], label: `分餾基座螺栓 #${i + 1}` });
  });

  // =========================================================================
  // STAGE 5: BLADE-RUNNER AVIATION STROBES, DOWN-LAMPS & PHEROMONE ACCENTS
  // =========================================================================
  b.setStage(5, '高空防撞信標與暗森微光精修');

  // Pinpoint aviation obstruction beacons at high extremities
  for (const [idx, px, py, pz, mk] of [
    [0, CX, 9.56, CZ, 'redValve'],
    [1, RX, 6.92, RZ, violetKey],
  ]) {
    b.add(new THREE.SphereGeometry(0.055, 10, 8), mk, {
      pos: [px, py, pz], label: `高空航空防撞信標 #${idx + 1}`, castShadow: false,
    });
  }

  // 4 Recessed Warm Furnace-Amber Down-Lamps illuminating the stacked black crude drums & micro-towers!
  for (const [idx, ang] of [[0, 0.4], [1, 1.9], [2, 3.5], [3, 5.1]]) {
    b.add(new THREE.BoxGeometry(0.22, 0.05, 0.14), lampKey, {
      pos: [CX + Math.cos(ang) * 1.24, 3.16, CZ + Math.sin(ang) * 1.24],
      rot: [0, -ang, 0],
      label: `環橋向下工業探照燈 #${idx + 1}`,
      castShadow: false,
    });
  }

  return b;
}
