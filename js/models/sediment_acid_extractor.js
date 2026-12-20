import * as THREE from '../../vendor/three/build/three.module.js';
import { StudioBuilder, makeBeveledOctagon, makeChamferedBox, makePipeFromPoints } from './cad_builder.js';

export const MODEL_META = {
  slug: 'sediment-acid-extractor',
  title: '02 腳底前哨 · 3×3 沉積酸萃取廠',
  footprint: '3×3 (4.95m)',
  stage: 5,
  coreGlowColor: '#d4ec38',
  coreGlowPos: [-0.66, 2.55, -0.08],
  note: 'Stage 5 / 5 公里級巨構版 · 沉降攪拌釜、雙洗滌塔、X 桁架天車、斜向裝甲礦運道、多層甲板指揮堡與液壓閥組',
};

// Kilometer-scale armored deck parapet wall with hairline multi-deck navigation light strip (replaces human railings!)
function addArmoredParapet(b, x0, y0, z0, x1, y1, z1, labelPrefix, palette) {
  const grp = new THREE.Group();
  const v0 = new THREE.Vector3(x0, y0, z0);
  const v1 = new THREE.Vector3(x1, y1, z1);
  const diff = new THREE.Vector3().subVectors(v1, v0);
  const len = diff.length();
  if (len < 0.05) return;
  const mid = new THREE.Vector3().addVectors(v0, v1).multiplyScalar(0.5);
  const ang = Math.atan2(diff.x, diff.z);

  const wall = new THREE.Mesh(makeChamferedBox(0.075, 0.24, len, 0.012), palette.acidArmor || palette.gunmetal);
  wall.position.set(mid.x, mid.y + 0.12, mid.z);
  wall.rotation.y = ang;
  grp.add(wall);

  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.045, len + 0.02), palette.industrialYellow || palette.titaniumTrim);
  cap.position.set(mid.x, mid.y + 0.25, mid.z);
  cap.rotation.y = ang;
  grp.add(cap);

  // Subtle heavy structural rib buttresses along parapet (kilometer-scale blast shields!)
  const ribs = Math.max(2, Math.round(len / 0.48));
  const ribGeo = new THREE.BoxGeometry(0.11, 0.22, 0.055);
  for (let i = 0; i <= ribs; i++) {
    const t = i / ribs;
    const rib = new THREE.Mesh(ribGeo, palette.darkChassis);
    rib.position.set(x0 + (x1 - x0) * t, y0 + 0.12, z0 + (z1 - z0) * t);
    rib.rotation.y = ang;
    grp.add(rib);
  }
  b.addGroup(grp, { label: `${labelPrefix}重裝甲防爆胸牆` });
}

// Heavy Kilometer-Scale Motorized Hydraulic Servo-Valve Actuator Housing (replaces human hand-wheel!)
function addHydraulicActuator(b, pos, rot, label, palette) {
  const grp = new THREE.Group();
  grp.position.set(pos[0], pos[1], pos[2]);
  grp.rotation.set(rot[0], rot[1], rot[2]);
  const body = new THREE.Mesh(makeChamferedBox(0.20, 0.22, 0.18, 0.02), palette.darkChassis);
  grp.add(body);
  const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.068, 0.22, 10), palette.industrialYellow || palette.bronzePipe);
  motor.rotation.z = Math.PI / 2; motor.position.set(0.12, 0.02, 0); grp.add(motor);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.12), palette.acidGlow || palette.amberGlow);
  cap.position.set(0, 0.115, 0); cap.userData.pbrMat = palette.acidGlow || palette.amberGlow; grp.add(cap);
  b.addGroup(grp, { label });
}

/**
 * High-Precision 3×3 Sediment Acid Extractor Plant (02 腳底【酸氣】專屬：沉積酸萃取廠)
 * Brutalist heavy-chemical asymmetric refinery silhouette contrasting sharply with the sleek Condenser Tower!
 * Footprint: 4.95m × 4.95m (3×3 cells @ CELL_SIZE = 1.65m), Height: ~8.2m
 */
export function buildModel(palette, { cellSize = 1.65 } = {}) {
  const b = new StudioBuilder(palette);
  const armorKey = palette.acidArmor ? 'acidArmor' : 'gunmetal';
  const yellowKey = palette.industrialYellow ? 'industrialYellow' : 'bronzePipe';
  const acidLiqKey = palette.acidLiquid ? 'acidLiquid' : 'amberGlow';
  const acidGlowKey = palette.acidGlow ? 'acidGlow' : 'amberGlow';
  const acidMistKey = palette.acidMist ? 'acidMist' : 'frankincenseMist';

  // =========================================================================
  // STAGE 1: ACID-CONTAINMENT BUND BASIN, DRAINAGE TRENCH & HYDRAULIC ANCHOR LEGS
  // =========================================================================
  b.setStage(1, '防酸集液基座與錨腳');

  // 1A. Heavy reinforced acid-containment foundation slab (fits cleanly inside 4.95×4.95m!)
  b.add(makeChamferedBox(4.62, 0.26, 4.62, 0.05), 'darkChassis', {
    pos: [0, 0.13, 0],
    label: '重型防酸鋼構底板',
  });

  // 1B. Sunken glowing caustic acid drainage moat visible beneath deck perimeter grating!
  b.add(new THREE.BoxGeometry(4.24, 0.08, 4.24), acidLiqKey, {
    pos: [0, 0.27, 0],
    label: '沉積酸滲漏集液溝槽',
    castShadow: false,
  });
  b.add(new THREE.BoxGeometry(4.28, 0.04, 4.28), 'grating', {
    pos: [0, 0.33, 0],
    label: '防酸集液溝格柵蓋板',
  });

  // 1C. Raised perimeter acid-containment bund curbs + hazard warning kickers
  for (const [idx, px, pz, sx, sz] of [
    [0, 0,  2.22, 4.46, 0.22],
    [1, 0, -2.22, 4.46, 0.22],
    [2,  2.22, 0, 0.22, 4.24],
    [3, -2.22, 0, 0.22, 4.24],
  ]) {
    b.add(makeChamferedBox(sx, 0.24, sz, 0.03), armorKey, {
      pos: [px, 0.36, pz],
      label: `外圍防溢堤牆 #${idx + 1}`,
    });
  }
  b.add(new THREE.BoxGeometry(2.60, 0.10, 0.06), 'hazardTrim', {
    pos: [0.35, 0.36, 2.34],
    label: '前緣防酸警示條',
  });

  // 1D. Central raised armored equipment deck (top surface y = 0.74m)
  b.add(makeChamferedBox(3.86, 0.42, 3.86, 0.05), armorKey, {
    pos: [0, 0.53, 0],
    label: '主機組抬升裝甲平台',
  });

  // 1E. 4 Heavy Corner Hydraulic Stabilizer Anchor Claws biting into foot-skin terrain!
  for (const [idx, sx, sz] of [[0, -1, -1], [1, 1, -1], [2, 1, 1], [3, -1, 1]]) {
    const legGrp = new THREE.Group();
    const ang = Math.atan2(sz, sx);
    legGrp.position.set(sx * 2.02, 0, sz * 2.02);
    legGrp.rotation.y = -ang + Math.PI / 2;

    const pad = new THREE.Mesh(makeChamferedBox(0.76, 0.22, 0.84, 0.04), palette.darkChassis);
    pad.position.set(0, 0.11, 0.14); legGrp.add(pad);
    const housing = new THREE.Mesh(makeChamferedBox(0.52, 0.88, 0.56, 0.04), palette[armorKey]);
    housing.position.set(0, 0.56, -0.06); housing.rotation.x = 0.22; legGrp.add(housing);
    const cap = new THREE.Mesh(makeChamferedBox(0.58, 0.16, 0.42, 0.025), palette[yellowKey]);
    cap.position.set(0, 0.94, -0.18); legGrp.add(cap);
    const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.72, 12), palette.titaniumTrim);
    piston.position.set(0, 0.46, 0.16); piston.rotation.x = -0.18; legGrp.add(piston);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.14, 0.06), palette.hazardTrim);
    stripe.position.set(0, 0.52, 0.24); legGrp.add(stripe);

    b.addGroup(legGrp, { label: `角位液壓穩固錨腳 #${idx + 1}` });
  }

  // Front loading access ramp
  b.add(makeChamferedBox(0.96, 0.18, 0.72, 0.025), 'grating', {
    pos: [-0.28, 0.42, 2.08],
    rot: [0.46, 0, 0],
    label: '正面檢修斜坡引道',
  });

  // =========================================================================
  // STAGE 2: MAIN AGITATED ACID SETTLING VAT + TWIN STAGGERED SCRUBBER TOWERS
  // =========================================================================
  b.setStage(2, '沉降反應釜與雙洗滌塔');

  // --- 2A. Hero Main Agitated Acid Settling Reactor Vat (Left-Center: x=-0.66, z=-0.08) ---
  const VX = -0.66, VZ = -0.08;

  // 6 heavy steel support piers cradling the conical sludge hopper
  b.addRadial(6, (i, ang, cx, cz) => {
    b.add(makeChamferedBox(0.24, 0.92, 0.30, 0.02), 'darkChassis', {
      pos: [VX + cx * 0.98, 1.18, VZ + cz * 0.98],
      rot: [0, -ang, 0],
      label: `反應釜重型支撐墩 #${i + 1}`,
    });
  });

  // Conical lower sludge hopper & armored lower body (LatheGeometry)
  const vatLowerPts = [
    new THREE.Vector2(0.22, 0.88),
    new THREE.Vector2(0.36, 0.94),
    new THREE.Vector2(0.52, 1.12),
    new THREE.Vector2(1.12, 1.56),
    new THREE.Vector2(1.20, 1.66),
    new THREE.Vector2(1.20, 2.04),
    new THREE.Vector2(1.12, 2.04),
    new THREE.Vector2(0.22, 1.12),
  ];
  b.add(new THREE.LatheGeometry(vatLowerPts, 32), armorKey, {
    pos: [VX, 0, VZ],
    label: '沉降反應釜錐形下槽體',
  });
  // Industrial yellow corrosion-resistant belly band
  b.add(new THREE.CylinderGeometry(1.22, 1.22, 0.24, 32), yellowKey, {
    pos: [VX, 1.82, VZ],
    label: '反應釜耐酸黃色護帶',
  });

  // Wide thick acid-proof sight-glass drum (y = 2.04 -> 3.04) revealing bubbling caustic acid!
  b.add(new THREE.CylinderGeometry(1.04, 1.04, 0.84, 28), acidLiqKey, {
    pos: [VX, 2.46, VZ],
    label: '高濃度發光沉積酸液體',
    castShadow: false,
  });
  b.add(new THREE.CylinderGeometry(1.08, 1.08, 0.96, 28, 1, true), acidMistKey, {
    pos: [VX, 2.54, VZ],
    label: '反應釜酸霧微光層',
    isGlass: true,
    anim: 'pulseGlow',
  });

  // Animated 4-blade mechanical agitator shaft churning inside the glowing acid vat!
  {
    const mixerGrp = new THREE.Group();
    mixerGrp.position.set(VX, 2.54, VZ);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 2.15, 14), palette.titaniumTrim);
    mixerGrp.add(shaft);
    for (const by of [-0.30, 0.14]) {
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.14, 12), palette.darkChassis);
      hub.position.y = by; mixerGrp.add(hub);
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2;
        const paddle = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.22, 0.045), palette.titaniumTrim);
        paddle.position.set(Math.cos(a) * 0.46, by, Math.sin(a) * 0.46);
        paddle.rotation.set(0.32, -a, 0);
        mixerGrp.add(paddle);
      }
    }
    b.addGroup(mixerGrp, { label: '雙層耐酸機械攪拌葉輪', anim: 'spinSlowY' });
  }

  // Thick borosilicate acid-proof glass wall + 12 vertical titanium blast guard bars
  b.add(new THREE.CylinderGeometry(1.14, 1.14, 1.02, 36, 1, true), 'glassVessel', {
    pos: [VX, 2.54, VZ],
    label: '防爆耐酸玻璃觀測桶壁',
    isGlass: true,
  });
  const guardBarGeo = new THREE.CylinderGeometry(0.026, 0.026, 1.06, 8);
  b.addRadial(12, (i, ang, cx, cz) => {
    b.add(guardBarGeo, 'darkChassis', {
      pos: [VX + cx * 1.18, 2.54, VZ + cz * 1.18],
      label: `玻璃防撞鋼條 #${i + 1}`,
    });
  });

  // Heavy bolted dome reactor lid (LatheGeometry) + Overhead Finned Agitator Gearbox Motor
  const vatLidPts = [
    new THREE.Vector2(1.24, 3.02),
    new THREE.Vector2(1.24, 3.16),
    new THREE.Vector2(1.06, 3.38),
    new THREE.Vector2(0.74, 3.56),
    new THREE.Vector2(0.46, 3.62),
    new THREE.Vector2(0.0, 3.62),
  ];
  b.add(new THREE.LatheGeometry(vatLidPts, 32), 'gunmetal', {
    pos: [VX, 0, VZ],
    label: '反應釜重型拱頂壓力蓋',
  });
  b.add(new THREE.TorusGeometry(1.22, 0.055, 10, 36), 'titaniumTrim', {
    pos: [VX, 3.06, VZ], rot: [Math.PI / 2, 0, 0], label: '上蓋法蘭緊固環',
  });
  // Gearbox + finned yellow electric drive motor atop dome lid
  b.add(new THREE.CylinderGeometry(0.38, 0.44, 0.44, 16), 'darkChassis', {
    pos: [VX, 3.82, VZ], label: '攪拌減速齒輪箱',
  });
  b.add(new THREE.CylinderGeometry(0.30, 0.30, 0.56, 20), yellowKey, {
    pos: [VX, 4.30, VZ], label: '高扭矩攪拌主馬達',
  });
  b.addRadial(8, (i, ang, cx, cz) => {
    b.add(new THREE.BoxGeometry(0.09, 0.48, 0.035), 'darkChassis', {
      pos: [VX + cx * 0.32, 4.30, VZ + cz * 0.32],
      rot: [0, -ang, 0],
      label: `馬達散熱肋 #${i + 1}`,
    });
  });

  // --- 2B. Hero Tall Acid-Mist Scrubber Column A (Right-Rear: x=+1.28, z=-0.82, height ~8.15m!) ---
  const SX1 = 1.28, SZ1 = -0.82;
  b.add(makeBeveledOctagon(0.76, 0.68, 0.05), 'darkChassis', {
    pos: [SX1, 0.72, SZ1],
    label: '主酸霧洗滌塔八角裙座',
  });
  const scrubAPts = [
    new THREE.Vector2(0.58, 1.38),
    new THREE.Vector2(0.64, 1.48),
    new THREE.Vector2(0.60, 2.72),
    new THREE.Vector2(0.68, 2.82),
    new THREE.Vector2(0.68, 3.04),
    new THREE.Vector2(0.58, 3.14),
    new THREE.Vector2(0.58, 4.46),
    new THREE.Vector2(0.66, 4.56),
    new THREE.Vector2(0.66, 4.78),
    new THREE.Vector2(0.52, 4.92),
    new THREE.Vector2(0.52, 5.42),
    new THREE.Vector2(0.62, 5.52),
    new THREE.Vector2(0.62, 6.22),
    new THREE.Vector2(0.46, 6.56),
    new THREE.Vector2(0.32, 7.18),
    new THREE.Vector2(0.18, 7.22),
  ];
  b.add(new THREE.LatheGeometry(scrubAPts, 28), armorKey, {
    pos: [SX1, 0, SZ1],
    label: '主高聳酸霧洗滌塔身 A',
  });
  // Yellow-armor & ceramic bands on Tall Scrubber A
  b.add(new THREE.CylinderGeometry(0.635, 0.635, 0.42, 28), yellowKey, {
    pos: [SX1, 2.08, SZ1], label: '洗滌塔 A 防腐黃帶',
  });
  b.add(new THREE.TorusGeometry(0.67, 0.042, 8, 28), 'bronzePipe', {
    pos: [SX1, 2.93, SZ1], rot: [Math.PI / 2, 0, 0], label: '洗滌塔 A 膨脹節法蘭',
  });
  b.add(new THREE.TorusGeometry(0.65, 0.042, 8, 28), 'bronzePipe', {
    pos: [SX1, 4.67, SZ1], rot: [Math.PI / 2, 0, 0], label: '洗滌塔 A 高層壓力法蘭',
  });
  // Acid demister glowing band + 14 vertical corrosion louver slats near top (y=5.55..6.15)
  b.add(new THREE.CylinderGeometry(0.54, 0.54, 0.42, 24), acidGlowKey, {
    pos: [SX1, 5.86, SZ1], label: '洗滌塔 A 除霧催化光芯', castShadow: false,
  });
  const slatGeo = makeChamferedBox(0.08, 0.56, 0.04, 0.008);
  b.addRadial(14, (i, ang, cx, cz) => {
    b.add(slatGeo, 'darkChassis', {
      pos: [SX1 + cx * 0.61, 5.86, SZ1 + cz * 0.61],
      rot: [0, -ang + 0.25, 0],
      label: `除霧百葉柵片 #${i + 1}`,
    });
  });
  // Exhaust muzzle ring
  b.add(new THREE.TorusGeometry(0.32, 0.045, 8, 20), 'titaniumTrim', {
    pos: [SX1, 7.18, SZ1], rot: [Math.PI / 2, 0, 0], label: '文氏管排氣口環',
  });

  // --- 2C. Secondary Medium Acid-Neutralizer Column B (Right-Mid: x=+1.36, z=+0.52, height ~5.85m!) ---
  const SX2 = 1.36, SZ2 = 0.52;
  b.add(makeBeveledOctagon(0.60, 0.58, 0.04), 'darkChassis', {
    pos: [SX2, 0.72, SZ2],
    label: '副中和塔基座 B',
  });
  const scrubBPts = [
    new THREE.Vector2(0.46, 1.28),
    new THREE.Vector2(0.50, 1.38),
    new THREE.Vector2(0.47, 3.05),
    new THREE.Vector2(0.54, 3.16),
    new THREE.Vector2(0.54, 3.38),
    new THREE.Vector2(0.45, 3.48),
    new THREE.Vector2(0.45, 4.86),
    new THREE.Vector2(0.50, 4.96),
    new THREE.Vector2(0.34, 5.48),
    new THREE.Vector2(0.24, 5.64),
  ];
  b.add(new THREE.LatheGeometry(scrubBPts, 24), 'gunmetal', {
    pos: [SX2, 0, SZ2],
    label: '副酸氣中和柱 B',
  });
  b.add(new THREE.CylinderGeometry(0.495, 0.495, 0.34, 24), 'ceramicIvory', {
    pos: [SX2, 2.38, SZ2], label: '耐酸瓷白絕緣環帶 B',
  });
  b.add(new THREE.TorusGeometry(0.53, 0.036, 8, 24), yellowKey, {
    pos: [SX2, 3.27, SZ2], rot: [Math.PI / 2, 0, 0], label: '中和柱中腰法蘭環 B',
  });
  // Twin angled side relief nozzles atop Column B
  for (const s of [-1, 1]) {
    b.add(new THREE.CylinderGeometry(0.085, 0.11, 0.56, 12), 'titaniumTrim', {
      pos: [SX2 + s * 0.24, 5.66, SZ2],
      rot: [0, 0, -s * 0.34],
      label: `中和塔雙洩壓噴嘴 ${s < 0 ? 'L' : 'R'}`,
    });
  }

  // =========================================================================
  // STAGE 3: X-BRACED PORTAL GANTRY, HORIZONTAL BUFFER DRUM, SLURRY PUMP & 3D PIPING
  // =========================================================================
  b.setStage(3, '桁架龍門、臥式槽與管廊');

  // 3A. Brutalist Portal Gantry Frame spanning right over the Main Settling Vat!
  const GX_L = -1.94, GX_R = 0.62, GZ_B = -1.24, GZ_F = 1.06, G_TOP = 5.26;
  const colPositions = [[GX_L, GZ_B], [GX_R, GZ_B], [GX_L, GZ_F], [GX_R, GZ_F]];
  colPositions.forEach(([px, pz], idx) => {
    b.add(makeChamferedBox(0.24, G_TOP - 0.72, 0.24, 0.025), 'darkChassis', {
      pos: [px, (G_TOP + 0.72) * 0.5, pz],
      label: `龍門重型 H 型鋼主柱 #${idx + 1}`,
    });
    // Heavy bolted column base gusset collar
    b.add(makeChamferedBox(0.38, 0.34, 0.38, 0.03), yellowKey, {
      pos: [px, 0.90, pz],
      label: `龍門柱腳加勁套筒 #${idx + 1}`,
    });
    // Upper corner shoulder bracket
    b.add(makeChamferedBox(0.32, 0.30, 0.32, 0.025), yellowKey, {
      pos: [px, G_TOP - 0.12, pz],
      label: `龍門頂角承重節點 #${idx + 1}`,
    });
  });

  // Top perimeter box-girders + overhead hoist bridge beam
  const spanX = GX_R - GX_L; // 2.56m
  const spanZ = GZ_F - GZ_B; // 2.30m
  const midX = (GX_L + GX_R) * 0.5;
  const midZ = (GZ_B + GZ_F) * 0.5;
  for (const [idx, pz] of [[0, GZ_B], [1, GZ_F]]) {
    b.add(makeChamferedBox(spanX + 0.26, 0.26, 0.22, 0.025), yellowKey, {
      pos: [midX, G_TOP, pz],
      label: `龍門頂部橫向主大樑 #${idx + 1}`,
    });
  }
  for (const [idx, px] of [[0, GX_L], [1, GX_R]]) {
    b.add(makeChamferedBox(0.22, 0.24, spanZ + 0.24, 0.025), 'gunmetal', {
      pos: [px, G_TOP, midZ],
      label: `龍門縱向連繫樑 #${idx + 1}`,
    });
  }

  // Diagonal X-Bracing steel struts on Left & Rear bays (classic heavy industrial steelwork!)
  const addBrace = (p0, p1, label) => {
    const v0 = new THREE.Vector3(...p0), v1 = new THREE.Vector3(...p1);
    const diff = new THREE.Vector3().subVectors(v1, v0);
    const len = diff.length();
    const mid = new THREE.Vector3().addVectors(v0, v1).multiplyScalar(0.5);
    const geo = new THREE.BoxGeometry(0.065, len, 0.065);
    const m = b.add(geo, 'titaniumTrim', { pos: [mid.x, mid.y, mid.z], label });
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), diff.normalize());
  };
  // Left bay X-brace (upper bay y=3.38..5.14)
  addBrace([GX_L, 3.42, GZ_B], [GX_L, 5.14, GZ_F], '左側桁架斜撐 A');
  addBrace([GX_L, 3.42, GZ_F], [GX_L, 5.14, GZ_B], '左側桁架斜撐 B');
  // Rear bay X-brace (lower & upper)
  addBrace([GX_L, 1.05, GZ_B], [GX_R, 3.35, GZ_B], '背側下層桁架斜撐 A');
  addBrace([GX_R, 1.05, GZ_B], [GX_L, 3.35, GZ_B], '背側下層桁架斜撐 B');
  addBrace([GX_L, 3.42, GZ_B], [GX_R, 5.14, GZ_B], '背側上層桁架斜撐 A');
  addBrace([GX_R, 3.42, GZ_B], [GX_L, 5.14, GZ_B], '背側上層桁架斜撐 B');

  // Overhead Traveling Hoist Bridge Beam + Winch Trolley directly over Main Vat!
  b.add(makeChamferedBox(spanX, 0.18, 0.30, 0.02), 'darkChassis', {
    pos: [midX, G_TOP - 0.14, VZ],
    label: '行車天車橋樑軌道',
  });
  {
    const winchGrp = new THREE.Group();
    winchGrp.position.set(VX, G_TOP - 0.34, VZ);
    const body = new THREE.Mesh(makeChamferedBox(0.68, 0.28, 0.48, 0.025), palette[yellowKey]);
    winchGrp.add(body);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.44, 14), palette.bronzePipe);
    drum.rotation.z = Math.PI / 2; drum.position.set(0, -0.14, 0); winchGrp.add(drum);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.09, 0.50), palette.hazardTrim);
    stripe.position.y = -0.06; winchGrp.add(stripe);
    b.addGroup(winchGrp, { label: '天車防爆絞盤吊組' });
  }

  // 3B. Front-Right Horizontal Pressurized Acid Buffer Tank (x=+0.92, y=1.48, z=+1.58)
  const BX = 0.92, BY = 1.48, BZ = 1.58, BLEN = 1.44, BRAD = 0.42;
  {
    const cylGeo = new THREE.CylinderGeometry(BRAD, BRAD, BLEN, 28);
    cylGeo.rotateZ(Math.PI / 2);
    b.add(cylGeo, yellowKey, { pos: [BX, BY, BZ], label: '臥式高壓沉積酸緩衝儲罐' });

    // Hemispherical pressure end-caps
    const capGeo = new THREE.SphereGeometry(BRAD, 24, 14);
    b.add(capGeo, armorKey, { pos: [BX - BLEN * 0.5, BY, BZ], scale: [0.65, 1, 1], label: '臥式儲罐左封頭' });
    b.add(capGeo, armorKey, { pos: [BX + BLEN * 0.5, BY, BZ], scale: [0.65, 1, 1], label: '臥式儲罐右封頭' });

    // 3 bolted bronze-steel belly bands
    for (const [i, ox] of [[0, -0.52], [1, 0], [2, 0.52]]) {
      b.add(new THREE.TorusGeometry(BRAD + 0.018, 0.032, 8, 28), 'darkChassis', {
        pos: [BX + ox, BY, BZ], rot: [0, Math.PI / 2, 0], label: `臥罐緊固束環 #${i + 1}`,
      });
    }
    // Twin heavy concrete-steel saddle piers anchoring buffer tank down to deck y=0.74
    for (const [i, ox] of [[0, -0.48], [1, 0.48]]) {
      b.add(makeChamferedBox(0.24, 0.64, 0.72, 0.025), 'darkChassis', {
        pos: [BX + ox, 1.04, BZ], label: `臥罐重型鞍座墩 #${i + 1}`,
      });
    }
    // Top manway / relief dome + Front-facing illuminated acid sight-glass gauge
    b.add(new THREE.CylinderGeometry(0.14, 0.18, 0.20, 14), 'titaniumTrim', {
      pos: [BX + 0.22, BY + BRAD + 0.06, BZ], label: '臥罐頂部安全洩壓閥座',
    });
    b.add(makeChamferedBox(0.56, 0.14, 0.10, 0.012), 'darkChassis', {
      pos: [BX, BY + 0.04, BZ + BRAD + 0.01], label: '臥罐液位視窗框',
    });
    b.add(new THREE.BoxGeometry(0.46, 0.07, 0.05), acidGlowKey, {
      pos: [BX, BY + 0.04, BZ + BRAD + 0.04], label: '臥罐酸液發光液位尺', castShadow: false,
    });
  }

  // 3C. Heavy Centrifugal Acid Slurry Pump Skid (between Vat hopper & Buffer Tank: x=-0.22, z=+1.38)
  {
    const pumpGrp = new THREE.Group();
    pumpGrp.position.set(-0.22, 0.74, 1.38);
    const skid = new THREE.Mesh(makeChamferedBox(0.74, 0.14, 0.54, 0.02), palette.darkChassis);
    skid.position.y = 0.07; pumpGrp.add(skid);
    const volute = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.20, 18), palette.bronzePipe);
    volute.rotation.x = Math.PI / 2; volute.position.set(0.16, 0.36, 0); pumpGrp.add(volute);
    const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.42, 16), palette[armorKey]);
    motor.rotation.z = Math.PI / 2; motor.position.set(-0.14, 0.34, 0); pumpGrp.add(motor);
    b.addGroup(pumpGrp, { label: '重型離心酸漿輸送泵機組' });
  }

  // 3D. Sweeping Multi-Level 3D Corrosion-Resistant Pipe Manifold Network!
  // Main overhead acid vapor duct: Vat Lid -> Tall Scrubber A
  b.add(makePipeFromPoints([
    [VX + 0.48, 3.44, VZ - 0.38],
    [VX + 0.62, 4.52, VZ - 0.56],
    [0.54, 4.64, -0.78],
    [SX1 - 0.50, 4.64, SZ1],
  ], 0.105, 32, 14), 'bronzePipe', { label: '主酸氣高架輸送總管' });

  // Interconnect gas duct: Tall Scrubber A -> Medium Scrubber B
  b.add(makePipeFromPoints([
    [SX1, 4.24, SZ1 + 0.52],
    [1.32, 4.28, -0.14],
    [SX2, 4.18, SZ2 - 0.42],
  ], 0.088, 22, 12), 'titaniumTrim', { label: '雙洗滌塔串聯氣道' });

  // Slurry extraction pipe: Vat lower hopper -> Centrifugal Pump -> Buffer Tank
  b.add(makePipeFromPoints([
    [VX + 0.18, 1.18, VZ + 0.52],
    [-0.36, 1.12, 0.88],
    [-0.08, 1.12, 1.38],
  ], 0.072, 22, 12), 'bronzePipe', { label: '沉積酸泥漿抽取管' });
  b.add(makePipeFromPoints([
    [-0.04, 1.24, 1.38],
    [0.06, 1.48, 1.56],
    [BX - BLEN * 0.5 - 0.18, 1.48, BZ],
  ], 0.068, 20, 12), 'bronzePipe', { label: '加壓入槽輸送管' });

  // External high-pressure acid recirculation risers climbing Scrubber A & B
  b.add(makePipeFromPoints([
    [SX1 + 0.58, 1.18, SZ1 + 0.24],
    [SX1 + 0.78, 1.28, SZ1 + 0.32],
    [SX1 + 0.78, 5.18, SZ1 + 0.32],
    [SX1 + 0.48, 5.24, SZ1 + 0.20],
  ], 0.056, 30, 10), 'bronzePipe', { label: '洗滌塔 A 外置循環酸液立管' });
  b.add(makePipeFromPoints([
    [SX2 + 0.42, 1.18, SZ2 - 0.24],
    [SX2 + 0.62, 1.28, SZ2 - 0.28],
    [SX2 + 0.62, 4.56, SZ2 - 0.28],
    [SX2 + 0.38, 4.62, SZ2 - 0.18],
  ], 0.052, 26, 10), 'titaniumTrim', { label: '中和塔 B 外置迴流立管' });

  // =========================================================================
  // STAGE 4: ARMORED SKY-DECK, ENCLOSED MAGLEV ORE CONVEYOR, MULTI-DECK CITADEL & SERVO VALVES
  // (100% Kilometer-Scale Megastructure — ZERO human-scale stairs, railings, or hand-wheels!)
  // =========================================================================
  b.setStage(4, '裝甲甲板、電磁礦運道與指揮堡');

  // 4A. Elevated Heavy Armored Industrial Deck (y = 3.38m) wrapping Front & Right of Main Vat
  const CAT_Y = 3.38;
  b.add(makeChamferedBox(2.82, 0.12, 0.56, 0.02), 'grating', {
    pos: [-0.62, CAT_Y, 1.12],
    label: '上層重型裝甲管廊甲板',
  });
  b.add(makeChamferedBox(0.54, 0.12, 1.54, 0.02), 'grating', {
    pos: [0.82, CAT_Y, 0.40],
    label: '洗滌塔跨距重型管橋',
  });
  b.add(makeChamferedBox(0.56, 0.14, 0.72, 0.02), armorKey, {
    pos: [-2.10, CAT_Y, -0.84],
    label: '電磁礦運道頂層卸料艙',
  });
  b.add(makeChamferedBox(0.46, 0.12, 1.90, 0.02), 'grating', {
    pos: [-2.06, CAT_Y, 0.44],
    label: '左側重裝甲連通甲板',
  });

  // Heavy structural cantilever support struts under elevated deck
  for (const [i, bx] of [[0, -1.65], [1, -0.62], [2, 0.42]]) {
    b.add(makeChamferedBox(0.11, 0.62, 0.11, 0.015), 'darkChassis', {
      pos: [bx, CAT_Y - 0.26, 1.04],
      rot: [0.58, 0, 0],
      label: `重裝甲甲板懸臂斜撐 #${i + 1}`,
    });
  }

  // Kilometer-scale armored blast parapets along elevated sky-decks (replaces human waist railings!)
  addArmoredParapet(b, -2.24, CAT_Y + 0.04, 1.38, 0.80, CAT_Y + 0.04, 1.38, '前甲板外緣', palette);
  addArmoredParapet(b, 1.06, CAT_Y + 0.04, 1.14, 1.06, CAT_Y + 0.04, -0.32, '連通管橋右側', palette);
  addArmoredParapet(b, -2.26, CAT_Y + 0.04, 1.38, -2.26, CAT_Y + 0.04, -0.52, '左側甲板外緣', palette);

  // 4B. Enclosed Armored Maglev Ore-Conveyor Incline Chute along Left Flank (replaces human staircase!)
  {
    const convGrp = new THREE.Group();
    const sx = -2.14, zBot = 1.02, yBot = 0.82, zTop = -0.60, yTop = CAT_Y;
    const len = Math.hypot(zTop - zBot, yTop - yBot);
    const pitch = Math.atan2(yTop - yBot, zBot - zTop);
    const midY = (yBot + yTop) * 0.5, midZ = (zBot + zTop) * 0.5;

    // Main enclosed armored hexagonal/chamfered ore conveyor tunnel
    const chute = new THREE.Mesh(makeChamferedBox(0.42, 0.34, len, 0.03), palette[armorKey]);
    chute.position.set(sx, midY, midZ);
    chute.rotation.x = pitch;
    convGrp.add(chute);

    // Lower heavy structural support girder spine beneath conveyor tunnel
    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, len * 0.96), palette.darkChassis);
    spine.position.set(sx, midY - 0.18, midZ);
    spine.rotation.x = pitch;
    convGrp.add(spine);

    // 7 heavy yellow-steel exterior structural rib frames + tiny pinpoint telemetry guide lights along conveyor!
    const ribGeo = makeChamferedBox(0.48, 0.40, 0.10, 0.015);
    const ledGeo = new THREE.BoxGeometry(0.03, 0.035, 0.10);
    for (let k = 0; k < 7; k++) {
      const t = (k + 0.5) / 7;
      const py = yBot + (yTop - yBot) * t;
      const pz = zBot + (zTop - zBot) * t;
      const rib = new THREE.Mesh(ribGeo, k % 2 === 0 ? palette[yellowKey] : palette.darkChassis);
      rib.position.set(sx, py, pz);
      rib.rotation.x = pitch;
      convGrp.add(rib);

      const led = new THREE.Mesh(ledGeo, palette.amberGlow);
      led.position.set(sx - 0.245, py + 0.04, pz);
      led.rotation.x = pitch;
      led.userData.pbrMat = palette.amberGlow;
      convGrp.add(led);
    }
    // Lower intake hopper & upper transfer discharge housing
    const intake = new THREE.Mesh(makeChamferedBox(0.56, 0.44, 0.48, 0.03), palette.darkChassis);
    intake.position.set(sx, 0.96, 1.06); convGrp.add(intake);

    b.addGroup(convGrp, { label: '側翼斜向裝甲電磁礦運通道' });
  }

  // 4C. Front-Left Multi-Deck Armored Refinery Command Citadel (reads as 20-story kilometer-scale block!)
  {
    const citadel = new THREE.Group();
    citadel.position.set(-1.44, 0.74, 1.64);
    const body = new THREE.Mesh(makeChamferedBox(1.18, 1.12, 0.86, 0.04), palette[armorKey]);
    body.position.y = 0.56; citadel.add(body);
    const upperTier = new THREE.Mesh(makeChamferedBox(0.94, 0.34, 0.68, 0.03), palette.gunmetal);
    upperTier.position.set(-0.06, 1.24, -0.04); citadel.add(upperTier);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(1.20, 0.10, 0.88), palette.hazardTrim);
    trim.position.y = 0.12; citadel.add(trim);

    // 4 ULTRA-THIN stacked micro-deck illuminated porthole strips (kilometer-scale multi-story cue!)
    for (const [idx, wy, ww] of [[0, 0.38, 0.82], [1, 0.58, 0.82], [2, 0.78, 0.82], [3, 1.24, 0.64]]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(ww, 0.032, 0.03), idx === 3 ? palette.tealBeacon : palette.workLamp || palette.amberGlow);
      strip.position.set(idx === 3 ? -0.06 : 0, wy, idx === 3 ? 0.31 : 0.435);
      strip.userData.pbrMat = strip.material;
      citadel.add(strip);
      // Side micro-deck strip too
      if (idx < 3) {
        const sStrip = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.032, 0.54), palette.workLamp || palette.amberGlow);
        sStrip.position.set(-0.595, wy, 0);
        sStrip.userData.pbrMat = sStrip.material;
        citadel.add(sStrip);
      }
    }
    // Rooftop micro-shuttle landing pad + comms dish on command citadel
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.04, 16), palette.darkChassis);
    pad.position.set(0.24, 1.14, 0.12); citadel.add(pad);
    const padRing = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.014, 6, 16), palette.amberGlow);
    padRing.rotation.x = Math.PI / 2; padRing.position.set(0.24, 1.165, 0.12);
    padRing.userData.pbrMat = palette.amberGlow; citadel.add(padRing);

    b.addGroup(citadel, { label: '前左多層甲板裝甲指揮碉堡（附停機坪）' });
  }

  // 4D. 6 Heavy Motorized Hydraulic Servo-Valve Actuators + 28 Flange Bolts + 4 Heavy Armor Bumpers
  addHydraulicActuator(b, [-0.08, 1.30, 1.54], [0, 0, 0], '離心泵液壓伺服閘閥組', palette);
  addHydraulicActuator(b, [0.10, 1.66, 1.64], [0, -Math.PI / 2, 0], '緩衝儲罐輸入液壓閥組', palette);
  addHydraulicActuator(b, [BX + 0.22, BY + BRAD + 0.22, BZ], [0, 0, 0], '緩衝儲罐頂部伺服洩壓閥', palette);
  addHydraulicActuator(b, [SX1 + 0.84, 2.38, SZ1 + 0.34], [0, Math.PI / 2, 0], '洗滌塔 A 循環液壓閥組', palette);
  addHydraulicActuator(b, [SX2 + 0.68, 2.38, SZ2 - 0.28], [0, Math.PI / 2, 0], '中和塔 B 循環液壓閥組', palette);
  addHydraulicActuator(b, [VX + 0.56, 3.84, VZ - 0.44], [0, Math.PI / 4, 0], '主氣道隔離液壓閘閥', palette);

  const boltGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.065, 6);
  b.addRadial(16, (i, ang, cx, cz) => {
    b.add(boltGeo, 'bronzePipe', {
      pos: [VX + cx * 1.19, 3.12, VZ + cz * 1.19],
      label: `反應釜上蓋螺栓 #${i + 1}`,
    });
  });
  b.addRadial(12, (i, ang, cx, cz) => {
    b.add(boltGeo, 'titaniumTrim', {
      pos: [SX1 + cx * 0.65, 1.44, SZ1 + cz * 0.65],
      label: `洗滌塔基座螺栓 #${i + 1}`,
    });
  });

  // 4 Heavy Armored Blast Bollard Pylons guarding Front Buffer Drum
  for (const [i, px] of [[0, 0.22], [1, 0.68], [2, 1.14], [3, 1.60]]) {
    b.add(makeChamferedBox(0.14, 0.54, 0.16, 0.02), yellowKey, {
      pos: [px, 1.01, 2.10],
      label: `緩衝罐裝甲防撞樁 #${i + 1}`,
    });
  }

  // =========================================================================
  // STAGE 5: INDUSTRIAL WORK-LAMPS, SAFETY STROBES & ACCENT DETAIL POLISH
  // =========================================================================
  b.setStage(5, '工地燈、警示信標與精修');

  // 4 Overhead Work-Lamps mounted under the Portal Gantry Girders illuminating the Acid Vat!
  const lampKey = palette.workLamp ? 'workLamp' : 'amberGlow';
  for (const [i, lx, lz] of [[0, -1.32, GZ_F], [1, 0.02, GZ_F], [2, -1.32, GZ_B], [3, 0.02, GZ_B]]) {
    b.add(makeChamferedBox(0.28, 0.10, 0.18, 0.015), 'darkChassis', {
      pos: [lx, G_TOP - 0.16, lz],
      label: `天車投射燈殼 #${i + 1}`,
    });
    b.add(new THREE.BoxGeometry(0.22, 0.05, 0.12), lampKey, {
      pos: [lx, G_TOP - 0.22, lz],
      label: `天車暖光照明燈 #${i + 1}`,
      castShadow: false,
    });
  }

  // Twin Amber Hazard Warning Beacons atop the Front Portal Gantry Corners
  for (const [i, px] of [[0, GX_L], [1, GX_R]]) {
    b.add(new THREE.CylinderGeometry(0.06, 0.08, 0.12, 12), 'darkChassis', {
      pos: [px, G_TOP + 0.18, GZ_F],
      label: `龍門警示燈座 #${i + 1}`,
    });
    b.add(new THREE.SphereGeometry(0.075, 14, 10), 'amberGlow', {
      pos: [px, G_TOP + 0.28, GZ_F],
      label: `防酸區琥珀警示燈 #${i + 1}`,
      castShadow: false,
    });
  }

  // Subtle glowing acid status strip along the front gantry main girder
  b.add(new THREE.BoxGeometry(1.86, 0.055, 0.04), acidGlowKey, {
    pos: [midX, G_TOP, GZ_F + 0.12],
    label: '龍門主樑酸度狀態燈條',
    castShadow: false,
  });

  return b;
}
