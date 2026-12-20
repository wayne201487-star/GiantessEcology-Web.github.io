import * as THREE from '../../vendor/three/build/three.module.js';
import { StudioBuilder, makeBeveledOctagon, makeChamferedBox, makePipeFromPoints } from './cad_builder.js';

export const MODEL_META = {
  slug: 'frankincense-condenser',
  title: '01 胸口安定區 · 3×3 乳香冷凝反應塔',
  footprint: '3×3 (4.95m)',
  stage: 5,
  note: 'Stage 5 / 5 公里級巨構版 · 雙層環形裝甲天橋、垂直貨運電梯井、多層甲板艦橋艙、巨型維護吊臂與液壓伺服閥組',
};

function makeHelixPipeGeo(radius, yStart, yEnd, turns, phaseOffset, tubeRadius = 0.052, tubularSegs = 104) {
  const pts = [];
  const samples = 64;
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const ang = phaseOffset + t * turns * Math.PI * 2;
    const y = yStart + t * (yEnd - yStart);
    pts.push(new THREE.Vector3(Math.cos(ang) * radius, y, Math.sin(ang) * radius));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, tubularSegs, tubeRadius, 12, false);
}

function makeExoskeletonArchGeo() {
  // Sculpted outward-curving structural steel arch rib in XY plane (X = radial distance, Y = height)
  const s = new THREE.Shape();
  s.moveTo(1.44, 1.06);
  s.lineTo(1.86, 1.06);
  s.quadraticCurveTo(2.14, 2.38, 1.98, 3.92);
  s.quadraticCurveTo(1.84, 4.98, 1.42, 5.92);
  s.lineTo(1.14, 5.92);
  s.lineTo(1.14, 5.62);
  s.quadraticCurveTo(1.52, 4.78, 1.64, 3.84);
  s.quadraticCurveTo(1.76, 2.42, 1.44, 1.06);
  s.closePath();

  const depth = 0.24;
  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.028,
    bevelSegments: 2,
    curveSegments: 18,
  });
  geo.translate(0, 0, -depth * 0.5);
  geo.computeVertexNormals();
  return geo;
}

function makeCrownFinGeo() {
  // Swept trapezoidal industrial heat-exchanger radiator fin in XY plane
  const s = new THREE.Shape();
  s.moveTo(1.16, 5.54);
  s.lineTo(1.56, 5.74);
  s.lineTo(1.66, 6.26);
  s.lineTo(1.54, 6.96);
  s.lineTo(1.12, 7.14);
  s.lineTo(1.06, 7.04);
  s.lineTo(1.06, 5.62);
  s.closePath();

  const depth = 0.068;
  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 1,
  });
  geo.translate(0, 0, -depth * 0.5);
  geo.computeVertexNormals();
  return geo;
}

/**
 * High-Precision 3×3 Frankincense Condensation Reactor Tower (乳香冷凝反應塔)
 * Footprint: 4.95m × 4.95m (3×3 cells @ CELL_SIZE = 1.65m), Height: ~9.1m
 */
export function buildFrankincenseCondenser(palette, { cellSize = 1.65 } = {}) {
  const b = new StudioBuilder(palette);

  // =========================================================================
  // STAGE 1: HEAVY OCTAGONAL ARMOR PLINTH & 4-CORNER ANCHOR BUTTRESSES
  // =========================================================================
  b.setStage(1, '底座與團塊定位');

  b.add(makeBeveledOctagon(2.34, 0.34, 0.06), 'darkChassis', {
    pos: [0, 0, 0],
    label: '基礎八角裝甲底盤',
  });
  b.add(makeBeveledOctagon(1.94, 0.42, 0.07), 'gunmetal', {
    pos: [0, 0.30, 0],
    label: '中階反應基座平台',
  });
  b.add(new THREE.CylinderGeometry(1.42, 1.58, 0.34, 24), 'darkChassis', {
    pos: [0, 0.85, 0],
    label: '底座集液環領口',
  });

  // 4 Heavy Corner Anchor Buttresses (45° diagonals)
  b.addRadial(4, (i, ang, cx, cz) => {
    b.add(makeChamferedBox(0.94, 0.28, 1.00, 0.05), 'darkChassis', {
      pos: [cx * 2.02, 0.14, cz * 2.02],
      rot: [0, -ang + Math.PI / 2, 0],
      label: `角位錨定踏板 #${i + 1}`,
    });
    b.add(makeChamferedBox(0.56, 1.12, 0.74, 0.05), 'gunmetal', {
      pos: [cx * 1.72, 0.62, cz * 1.72],
      rot: [0, -ang + Math.PI / 2, 0],
      label: `重型角位斜撐肋 #${i + 1}`,
    });
    b.add(makeChamferedBox(0.64, 0.18, 0.46, 0.03), 'titaniumTrim', {
      pos: [cx * 1.62, 1.14, cz * 1.62],
      rot: [0, -ang + Math.PI / 2, 0],
      label: `鈦合金壓緊鎖塊 #${i + 1}`,
    });
  }, { startAngle: Math.PI / 4 });

  // 4 Cardinal Access Aprons & Hazard Threshold Pads
  b.addRadial(4, (i, ang, cx, cz) => {
    b.add(makeChamferedBox(1.18, 0.22, 0.54, 0.04), 'gunmetal', {
      pos: [cx * 2.12, 0.11, cz * 2.12],
      rot: [0, -ang + Math.PI / 2, 0],
      label: `四向檢修引道基座 #${i + 1}`,
    });
    b.add(new THREE.BoxGeometry(1.06, 0.08, 0.14), 'hazardTrim', {
      pos: [cx * 2.34, 0.12, cz * 2.34],
      rot: [0, -ang + Math.PI / 2, 0],
      label: `警示條防撞緣 #${i + 1}`,
    });
  });

  // =========================================================================
  // STAGE 2: TWIN-WALL GLASS CONDENSATION CORE, HELICAL COILS & TURBINE CROWN
  // =========================================================================
  b.setStage(2, '主核雙層玻璃腔與渦輪冠');

  // 2A. Precision-machined lower pressure manifold collar (LatheGeometry)
  const lowerHeadPts = [
    new THREE.Vector2(0.20, 1.00),
    new THREE.Vector2(1.26, 1.00),
    new THREE.Vector2(1.26, 1.16),
    new THREE.Vector2(1.14, 1.24),
    new THREE.Vector2(1.14, 1.38),
    new THREE.Vector2(0.96, 1.44),
    new THREE.Vector2(0.20, 1.44),
  ];
  b.add(new THREE.LatheGeometry(lowerHeadPts, 32), 'titaniumTrim', {
    label: '下腔高壓法蘭承盤',
  });

  // 2B. Central catalytic spine + 6 precision brass fractionating diffuser plates
  b.add(new THREE.CylinderGeometry(0.18, 0.22, 3.72, 20), 'titaniumTrim', {
    pos: [0, 3.24, 0],
    label: '中央催化主軸柱',
  });
  for (let p = 0; p < 6; p++) {
    const py = 1.72 + p * 0.60;
    b.add(new THREE.CylinderGeometry(0.54, 0.48, 0.055, 24), 'bronzePipe', {
      pos: [0, py, 0],
      label: `分餾擴散銅盤 #${p + 1}`,
    });
    b.add(new THREE.TorusGeometry(0.24, 0.032, 8, 20), 'amberGlow', {
      pos: [0, py + 0.04, 0],
      rot: [Math.PI / 2, 0, 0],
      label: `催化溫控發光環 #${p + 1}`,
      castShadow: false,
    });
  }

  // 2C. Glowing pearl-ivory frankincense liquid column + pulsing mist core
  b.add(new THREE.CylinderGeometry(0.36, 0.42, 3.44, 24), 'frankincenseLiquid', {
    pos: [0, 3.22, 0],
    label: '乳香高純度冷凝液柱',
    castShadow: false,
  });
  b.add(new THREE.CylinderGeometry(0.74, 0.78, 3.48, 28, 1, true), 'frankincenseMist', {
    pos: [0, 3.22, 0],
    label: '內腔乳香微霧輝光層',
    isGlass: true,
    anim: 'pulseGlow',
  });

  // 2D. Twin intertwined 3D helical bronze heat-exchanger condenser coils!
  b.add(makeHelixPipeGeo(0.66, 1.50, 4.92, 3.5, 0, 0.052, 112), 'bronzePipe', {
    label: '主雙螺旋熱交換銅管 A',
  });
  b.add(makeHelixPipeGeo(0.66, 1.50, 4.92, 3.5, Math.PI, 0.052, 112), 'bronzePipe', {
    label: '主雙螺旋熱交換銅管 B',
  });

  // 2E. Outer thick borosilicate glass pressure cylinder + 3 bolted compression collars
  b.add(new THREE.CylinderGeometry(0.94, 0.94, 3.66, 40, 1, true), 'glassVessel', {
    pos: [0, 3.24, 0],
    label: '厚壁硼矽玻璃冷凝外腔',
    isGlass: true,
  });
  for (const [idx, cy] of [[0, 2.28], [1, 3.22], [2, 4.16]]) {
    b.add(new THREE.TorusGeometry(0.96, 0.052, 12, 36), 'darkChassis', {
      pos: [0, cy, 0],
      rot: [Math.PI / 2, 0, 0],
      label: `玻璃腔高壓箍環 #${idx + 1}`,
    });
    // 8 machined clamping bosses around each pressure ring
    b.addRadial(8, (k, ang, cx, cz) => {
      b.add(makeChamferedBox(0.14, 0.16, 0.14, 0.015), 'titaniumTrim', {
        pos: [cx * 0.98, cy, cz * 0.98],
        rot: [0, -ang, 0],
        label: `箍環緊固座 ${idx + 1}-${k + 1}`,
      });
    });
  }

  // 2F. Upper Pressure Manifold Head & Multi-Tier Atmospheric Intake Turbine Crown
  const upperHeadPts = [
    new THREE.Vector2(0.20, 5.02),
    new THREE.Vector2(1.00, 5.02),
    new THREE.Vector2(1.18, 5.10),
    new THREE.Vector2(1.22, 5.30),
    new THREE.Vector2(1.08, 5.44),
    new THREE.Vector2(1.34, 5.62),
    new THREE.Vector2(1.38, 5.96),
    new THREE.Vector2(1.14, 6.08),
    new THREE.Vector2(1.14, 6.46),
    new THREE.Vector2(1.32, 6.60),
    new THREE.Vector2(1.32, 6.96),
    new THREE.Vector2(1.06, 7.12),
    new THREE.Vector2(0.20, 7.12),
  ];
  b.add(new THREE.LatheGeometry(upperHeadPts, 32), 'gunmetal', {
    label: '上腔壓力蓋與進氣渦輪機匣',
  });

  // Warm pearl-ivory atmospheric intake glow gallery band
  b.add(new THREE.CylinderGeometry(1.17, 1.17, 0.32, 32), 'pearlGlow', {
    pos: [0, 6.27, 0],
    label: '吸氣渦輪光帶腔',
    castShadow: false,
  });

  // Rotating 12-Blade Atmospheric Intake Compressor Rotor (animated!)
  const rotorGroup = new THREE.Group();
  rotorGroup.position.set(0, 6.27, 0);
  const rotorHub = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.42, 16), palette.titaniumTrim);
  rotorGroup.add(rotorHub);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI * 2) / 12;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.045, 0.18), palette.darkChassis);
    blade.position.set(Math.cos(a) * 0.72, 0, Math.sin(a) * 0.72);
    blade.rotation.set(0.38, -a, 0);
    rotorGroup.add(blade);
  }
  if (typeof b.addGroup === 'function') {
    b.addGroup(rotorGroup, { label: '12 葉高速進氣渦輪葉輪', anim: 'spinY' });
  } else {
    b.root.add(rotorGroup);
    b.animatedParts.push({ mesh: rotorGroup, anim: 'spinY', basePos: rotorGroup.position.clone(), baseRot: rotorGroup.rotation.clone() });
  }

  // 16 Swept Radial Heat-Exchanger Cooling Fins around the upper crown!
  const finGeo = makeCrownFinGeo();
  b.addRadial(16, (i, ang) => {
    b.add(finGeo, i % 2 === 0 ? 'gunmetal' : 'titaniumTrim', {
      rot: [0, -ang, 0],
      label: `頂冠輻射散熱鰭片 #${i + 1}`,
    });
  });

  // Upper domed collector cupola (LatheGeometry) + twin pressure relief stacks + telemetry spire
  const cupolaPts = [
    new THREE.Vector2(1.06, 7.10),
    new THREE.Vector2(1.00, 7.34),
    new THREE.Vector2(0.82, 7.62),
    new THREE.Vector2(0.54, 7.82),
    new THREE.Vector2(0.30, 7.90),
    new THREE.Vector2(0.0, 7.92),
  ];
  b.add(new THREE.LatheGeometry(cupolaPts, 24), 'darkChassis', {
    label: '頂冠流線壓力穹頂',
  });
  // Ceramic ivory accent crown cap collar
  b.add(new THREE.TorusGeometry(0.80, 0.048, 10, 32), 'ceramicIvory', {
    pos: [0, 7.56, 0],
    rot: [Math.PI / 2, 0, 0],
    label: '頂冠瓷白飾環',
  });
  // Twin angled exhaust stacks
  for (const s of [-1, 1]) {
    b.add(new THREE.CylinderGeometry(0.11, 0.14, 0.78, 14), 'titaniumTrim', {
      pos: [s * 0.56, 7.84, 0],
      rot: [0, 0, -s * 0.24],
      label: `雙聯高壓洩氣煙囪 ${s < 0 ? 'L' : 'R'}`,
    });
    b.add(new THREE.TorusGeometry(0.125, 0.024, 8, 16), 'bronzePipe', {
      pos: [s * 0.65, 8.20, 0],
      rot: [Math.PI / 2, s * 0.24, 0],
      label: `洩氣口銅環 ${s < 0 ? 'L' : 'R'}`,
    });
  }
  // Central armored top cap (clean brutalist crown)
  b.add(new THREE.CylinderGeometry(0.18, 0.28, 0.36, 16), 'titaniumTrim', {
    pos: [0, 8.05, 0],
    label: '頂冠裝甲封帽',
  });

  // =========================================================================
  // STAGE 3: 4 CURVED EXOSKELETON ARCHES, 4 PRESSURIZED TANKS & 3D TRANSFER PIPES
  // =========================================================================
  b.setStage(3, '球罐與外骨骼結構');

  // 3A. 4 Heavy Curved Structural Exoskeleton Gantry Arches (45° diagonals rising from corner anchors!)
  const archGeo = makeExoskeletonArchGeo();
  b.addRadial(4, (i, ang, cx, cz) => {
    b.add(archGeo, 'gunmetal', {
      rot: [0, -ang, 0],
      label: `重裝甲彎弧外骨骼主拱 #${i + 1}`,
    });
    // Outer spine ceramic-ivory armor strip along the curve
    b.add(makePipeFromPoints([
      [cx * 1.88, 1.18, cz * 1.88],
      [cx * 2.08, 2.48, cz * 2.08],
      [cx * 1.98, 3.92, cz * 1.98],
      [cx * 1.46, 5.76, cz * 1.46],
    ], 0.056, 26, 8), 'ceramicIvory', {
      label: `外骨骼裝甲背脊條 #${i + 1}`,
    });
    // 3 horizontal structural tie-struts bracing the exoskeleton to the glass pressure rings
    for (const [k, sy, rOut] of [[0, 2.28, 1.66], [1, 3.22, 1.70], [2, 4.16, 1.56]]) {
      const midR = (0.98 + rOut) * 0.5;
      const len = rOut - 0.98;
      b.add(makeChamferedBox(len, 0.11, 0.12, 0.015), 'titaniumTrim', {
        pos: [cx * midR, sy, cz * midR],
        rot: [0, -ang, 0],
        label: `外骨骼橫向拉桿 ${i + 1}-${k + 1}`,
      });
    }
  }, { startAngle: Math.PI / 4 });

  // 3B. 4 Flanking Pressurized Frankincense Spherical Condensate Tanks (0°, 90°, 180°, 270°)
  const TANK_R = 1.66;
  const TANK_Y = 1.92;
  const SPHERE_R = 0.54;

  b.addRadial(4, (i, ang, cx, cz) => {
    const tx = cx * TANK_R, tz = cz * TANK_R;

    // Upper ceramic-ivory pressure dome hemisphere
    b.add(new THREE.SphereGeometry(SPHERE_R, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.52), 'ceramicIvory', {
      pos: [tx, TANK_Y, tz],
      label: `高壓冷凝球罐上殼 #${i + 1}`,
    });
    // Lower dark gunmetal sump hemisphere
    b.add(new THREE.SphereGeometry(SPHERE_R * 0.995, 28, 16, 0, Math.PI * 2, Math.PI * 0.48, Math.PI * 0.52), 'gunmetal', {
      pos: [tx, TANK_Y, tz],
      label: `高壓冷凝球罐下槽 #${i + 1}`,
    });
    // Bolted bronze equatorial belly-band flange
    b.add(new THREE.TorusGeometry(SPHERE_R + 0.018, 0.044, 10, 28), 'bronzePipe', {
      pos: [tx, TANK_Y, tz],
      rot: [Math.PI / 2, 0, 0],
      label: `球罐赤道法蘭束帶 #${i + 1}`,
    });
    // Top machined valve bonnet on tank apex
    b.add(new THREE.CylinderGeometry(0.14, 0.22, 0.20, 16), 'titaniumTrim', {
      pos: [tx, TANK_Y + SPHERE_R + 0.04, tz],
      label: `球罐頂部閥蓋 #${i + 1}`,
    });

    // Illuminated vertical liquid-level sight-glass gauge on outward side of each sphere!
    b.add(makeChamferedBox(0.14, 0.48, 0.16, 0.015), 'darkChassis', {
      pos: [cx * (TANK_R + SPHERE_R - 0.02), TANK_Y + 0.02, cz * (TANK_R + SPHERE_R - 0.02)],
      rot: [0, -ang, 0],
      label: `液位檢視窗框 #${i + 1}`,
    });
    b.add(new THREE.BoxGeometry(0.06, 0.36, 0.08), 'amberGlow', {
      pos: [cx * (TANK_R + SPHERE_R + 0.04), TANK_Y + 0.02, cz * (TANK_R + SPHERE_R + 0.04)],
      rot: [0, -ang, 0],
      label: `乳香液位發光視窗 #${i + 1}`,
      castShadow: false,
    });

    // Twin heavy structural saddle legs anchoring tank cleanly onto the octagonal plinth!
    const px = -cz, pz = cx; // tangent direction perpendicular to radial
    for (const side of [-1, 1]) {
      b.add(makeChamferedBox(0.22, 1.06, 0.14, 0.018), 'darkChassis', {
        pos: [tx + px * side * 0.34, 1.20, tz + pz * side * 0.34],
        rot: [0, -ang, 0],
        label: `球罐鞍座支腿 ${i + 1}-${side < 0 ? 'L' : 'R'}`,
      });
    }
    // Lower cradle collar band under tank
    b.add(new THREE.CylinderGeometry(0.32, 0.38, 0.66, 16), 'darkChassis', {
      pos: [tx, 1.08, tz],
      label: `球罐底排支撐筒 #${i + 1}`,
    });

    // Sweeping 3D Curved Bronze Transfer Conduit from tank apex -> mid-upper glass collector manifold!
    b.add(makePipeFromPoints([
      [cx * TANK_R, TANK_Y + SPHERE_R + 0.12, cz * TANK_R],
      [cx * (TANK_R + 0.04), 3.04, cz * (TANK_R + 0.04)],
      [cx * 1.48, 3.74, cz * 1.48],
      [cx * 1.00, 4.16, cz * 1.00],
    ], 0.062, 30, 12), 'bronzePipe', {
      label: `高壓輸液彎管 #${i + 1}`,
    });
    // Machined coupling flange ring mid-pipe
    b.add(new THREE.TorusGeometry(0.082, 0.024, 8, 16), 'titaniumTrim', {
      pos: [cx * 1.69, 3.06, cz * 1.69],
      rot: [Math.PI / 2, 0, 0],
      label: `輸液管法蘭接頭 #${i + 1}`,
    });

    // Lower return feed pipe from bottom sump -> central base collector manifold!
    b.add(makePipeFromPoints([
      [cx * (TANK_R - 0.18), 1.44, cz * (TANK_R - 0.18)],
      [cx * 1.32, 1.24, cz * 1.32],
      [cx * 1.06, 1.22, cz * 1.06],
    ], 0.056, 16, 10), 'titaniumTrim', {
      label: `底槽迴流導管 #${i + 1}`,
    });
  });

  // =========================================================================
  // STAGE 4: ARMORED RING SKY-DECKS, VERTICAL FREIGHT LIFT SHAFT, MULTI-DECK BRIDGE, CRANE & SERVO VALVES
  // (100% Kilometer-Scale Megastructure — ZERO human ladders, railings, or hand-wheels!)
  // =========================================================================
  b.setStage(4, '裝甲環橋、貨運井道與吊臂');

  // 4A. Dual Heavy Armored Annular Structural Sky-Decks (y = 2.68m & y = 4.86m)
  const addArmoredSkyDeck = (cy, rIn, rOut, ribCount, tag) => {
    const ringShape = new THREE.Shape();
    ringShape.absarc(0, 0, rOut, 0, Math.PI * 2, false);
    const hole = new THREE.Path();
    hole.absarc(0, 0, rIn, 0, Math.PI * 2, true);
    ringShape.holes.push(hole);
    const deckGeo = new THREE.ExtrudeGeometry(ringShape, { depth: 0.12, bevelEnabled: false, curveSegments: 36 });
    deckGeo.rotateX(-Math.PI / 2);
    b.add(deckGeo, 'grating', { pos: [0, cy, 0], label: `${tag}重型鋼構環層甲板` });

    // Solid armored bulkhead parapet wall + ceramic ivory trim rim (replaces human handrails!)
    b.add(new THREE.CylinderGeometry(rOut + 0.02, rOut + 0.04, 0.24, 36, 1, true), 'gunmetal', {
      pos: [0, cy + 0.14, 0], label: `${tag}裝甲外圍防爆牆`,
    });
    b.add(new THREE.TorusGeometry(rOut + 0.02, 0.036, 8, 40), 'ceramicIvory', {
      pos: [0, cy + 0.26, 0], rot: [Math.PI / 2, 0, 0], label: `${tag}瓷白裝甲頂緣`,
    });
    // Heavy radial structural deck ribs + pinpoint micro-deck navigation lights
    const ribGeo = makeChamferedBox(0.10, 0.26, 0.09, 0.012);
    b.addRadial(ribCount, (i, ang, cx, cz) => {
      b.add(ribGeo, 'darkChassis', {
        pos: [cx * (rOut + 0.03), cy + 0.14, cz * (rOut + 0.03)],
        rot: [0, -ang, 0],
        label: `${tag}裝甲加強肋 #${i + 1}`,
      });
    });
  };
  addArmoredSkyDeck(2.68, 1.06, 1.46, 16, '中層環形裝甲天橋');
  addArmoredSkyDeck(4.86, 1.12, 1.54, 16, '高層環形裝甲天橋');

  // 4B. Enclosed Vertical Heavy Freight Elevator Shaft & High-Voltage Busbar Spine (replaces human caged ladder!)
  {
    const lAng = (22 * Math.PI) / 180;
    const lx = Math.cos(lAng), lz = Math.sin(lAng);
    const lr = 1.60;
    const shaftGrp = new THREE.Group();
    shaftGrp.position.set(lx * lr, 2.86, lz * lr);
    shaftGrp.rotation.y = -lAng + Math.PI / 2;

    const core = new THREE.Mesh(makeChamferedBox(0.32, 4.30, 0.26, 0.025), palette.darkChassis);
    shaftGrp.add(core);
    for (const ox of [-0.17, 0.17]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 4.32, 0.12), palette.titaniumTrim);
      rail.position.set(ox, 0, 0.06); shaftGrp.add(rail);
    }
    // Heavy armored freight elevator car docked mid-shaft with tiny micro-status strips
    const car = new THREE.Mesh(makeChamferedBox(0.38, 0.56, 0.32, 0.025), palette.ceramicIvory);
    car.position.set(0, 0.35, 0.08); shaftGrp.add(car);
    const carLight = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.035, 0.03), palette.tealBeacon);
    carLight.position.set(0, 0.44, 0.245); carLight.userData.pbrMat = palette.tealBeacon; shaftGrp.add(carLight);
    // 6 horizontal heavy transfer collars clamping elevator shaft along its height
    for (let k = 0; k < 6; k++) {
      const col = new THREE.Mesh(makeChamferedBox(0.40, 0.10, 0.32, 0.015), palette.gunmetal);
      col.position.set(0, -1.75 + k * 0.72, 0); shaftGrp.add(col);
    }
    if (typeof b.addGroup === 'function') b.addGroup(shaftGrp, { label: '垂直重型貨運電梯井道與電磁導軌' });
    else b.root.add(shaftGrp);
  }

  // 4C. Asymmetric Cantilevered Multi-Deck Sky-Bridge Command Citadel (perched at upper deck y=4.92!)
  {
    const cAng = (118 * Math.PI) / 180;
    const cx = Math.cos(cAng), cz = Math.sin(cAng);
    const cr = 1.52;
    const podGroup = new THREE.Group();
    podGroup.position.set(cx * cr, 5.26, cz * cr);
    podGroup.rotation.y = -cAng + Math.PI / 2;

    const hull = new THREE.Mesh(makeChamferedBox(0.96, 0.68, 0.74, 0.045), palette.gunmetal);
    podGroup.add(hull);
    const roof = new THREE.Mesh(makeChamferedBox(1.02, 0.12, 0.80, 0.03), palette.ceramicIvory);
    roof.position.set(0, 0.36, 0); podGroup.add(roof);
    // 3 ULTRA-THIN stacked multi-deck bridge porthole light strips (kilometer-scale ship-bridge cue!)
    for (const [idx, wy] of [[0, -0.14], [1, 0.04], [2, 0.20]]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.028, 0.04), idx === 2 ? palette.tealBeacon : (palette.workLamp || palette.amberGlow));
      strip.position.set(0, wy, 0.365); strip.userData.pbrMat = strip.material; podGroup.add(strip);
    }
    // Small shuttle docking pad on top of sky-bridge roof
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.04, 16), palette.darkChassis);
    pad.position.set(0, 0.43, 0); podGroup.add(pad);
    const hvac = new THREE.Mesh(makeChamferedBox(0.32, 0.26, 0.24, 0.02), palette.darkChassis);
    hvac.position.set(0.36, -0.06, -0.38); podGroup.add(hvac);
    const strutL = new THREE.Mesh(makeChamferedBox(0.12, 0.46, 0.12, 0.015), palette.titaniumTrim);
    strutL.position.set(-0.30, -0.46, -0.18); strutL.rotation.x = 0.48; podGroup.add(strutL);
    const strutR = strutL.clone(); strutR.position.x = 0.30; podGroup.add(strutR);

    if (typeof b.addGroup === 'function') b.addGroup(podGroup, { label: '上層多層甲板懸臂指揮艦橋艙' });
    else b.root.add(podGroup);
  }

  // 4D. Overhead Rotating Heavy Industrial Cargo Crane Jib Boom (mounted on upper crown shoulder y=7.12!)
  {
    const craneGroup = new THREE.Group();
    craneGroup.position.set(-0.88, 7.12, -0.42);
    craneGroup.rotation.y = 0.45;

    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.26, 0.36, 16), palette.darkChassis);
    ped.position.y = 0.18; craneGroup.add(ped);
    const cab = new THREE.Mesh(makeChamferedBox(0.46, 0.34, 0.42, 0.03), palette.gunmetal);
    cab.position.set(0, 0.46, 0); craneGroup.add(cab);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.10, 0.44), palette.hazardTrim);
    stripe.position.set(0, 0.36, 0); craneGroup.add(stripe);

    const boomL = new THREE.Mesh(makeChamferedBox(1.85, 0.10, 0.07, 0.01), palette.titaniumTrim);
    boomL.position.set(-0.78, 0.92, 0.11); boomL.rotation.z = -0.34; craneGroup.add(boomL);
    const boomR = boomL.clone(); boomR.position.z = -0.11; craneGroup.add(boomR);
    const boomTop = new THREE.Mesh(makeChamferedBox(1.82, 0.08, 0.24, 0.01), palette.gunmetal);
    boomTop.position.set(-0.78, 1.04, 0); boomTop.rotation.z = -0.34; craneGroup.add(boomTop);

    const cw = new THREE.Mesh(makeChamferedBox(0.36, 0.26, 0.38, 0.025), palette.darkChassis);
    cw.position.set(0.38, 0.46, 0); craneGroup.add(cw);

    const pulley = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.22, 12), palette.bronzePipe);
    pulley.rotation.x = Math.PI / 2; pulley.position.set(-1.56, 1.20, 0); craneGroup.add(pulley);
    for (const cz of [-0.05, 0.05]) {
      const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.48, 6), palette.titaniumTrim);
      cable.position.set(-1.56, 0.46, cz); craneGroup.add(cable);
    }
    const hookBlock = new THREE.Mesh(makeChamferedBox(0.22, 0.24, 0.18, 0.02), palette.hazardTrim);
    hookBlock.position.set(-1.56, -0.30, 0); craneGroup.add(hookBlock);

    if (typeof b.addGroup === 'function') b.addGroup(craneGroup, { label: '頂冠重型維護吊臂總成', anim: 'spinSlowY' });
    else b.root.add(craneGroup);
  }

  // 4E. 4 Heavy Motorized Hydraulic Servo-Valve Actuators (replaces giant human hand-wheels!) + 32 Flange Bolts
  b.addRadial(4, (i, ang, cx, cz) => {
    const vx = cx * 1.76, vz = cz * 1.76;
    const vGrp = new THREE.Group();
    vGrp.position.set(vx, 3.06, vz);
    vGrp.rotation.y = -ang + Math.PI / 2;
    const box = new THREE.Mesh(makeChamferedBox(0.22, 0.24, 0.18, 0.02), palette.darkChassis);
    vGrp.add(box);
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.068, 0.22, 10), palette.bronzePipe);
    cyl.rotation.z = Math.PI / 2; cyl.position.set(0.12, 0.02, 0); vGrp.add(cyl);
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.032, 0.03), palette.amberGlow);
    led.position.set(0, 0.04, 0.095); led.userData.pbrMat = palette.amberGlow; vGrp.add(led);
    if (typeof b.addGroup === 'function') b.addGroup(vGrp, { label: `高壓液壓伺服洩壓閥組 #${i + 1}` });
    else b.root.add(vGrp);
  });

  // 16 Lower Flange Hex Bolts + 16 Upper Manifold Hex Bolts
  const boltGeo = new THREE.CylinderGeometry(0.038, 0.038, 0.07, 6);
  b.addRadial(16, (i, ang, cx, cz) => {
    b.add(boltGeo, 'bronzePipe', {
      pos: [cx * 1.19, 1.18, cz * 1.19],
      label: `底座高壓螺栓 #${i + 1}`,
    });
    b.add(boltGeo, 'bronzePipe', {
      pos: [cx * 1.13, 5.33, cz * 1.13],
      label: `上蓋法蘭螺栓 #${i + 1}`,
    });
  });

  // Twin Rear-Flank High-Pressure Auxiliary Thermal Bypass Conduits (sweeping from crown -> plinth)
  for (const [idx, deg] of [[0, -155], [1, -25]]) {
    const a = (deg * Math.PI) / 180;
    const cx = Math.cos(a), cz = Math.sin(a);
    b.add(makePipeFromPoints([
      [cx * 1.24, 5.72, cz * 1.24],
      [cx * 1.66, 5.20, cz * 1.66],
      [cx * 1.74, 3.45, cz * 1.74],
      [cx * 1.56, 1.65, cz * 1.56],
      [cx * 1.22, 1.18, cz * 1.22],
    ], 0.048, 34, 10), 'titaniumTrim', {
      label: `輔助熱回收旁通管 #${idx + 1}`,
    });
  }

  // =========================================================================
  // STAGE 5: CROWN LOUVER REFINEMENT, BEVEL ACCENT BANDS & INDUSTRIAL WORK-LAMPS
  // =========================================================================
  b.setStage(5, '材質與微光精修');

  // 5A. 24 Fine Vertical Intake Louver Slats wrapping in front of the warm honey-gold intake gallery!
  // Replaces the blocky bright band with crisp mechanical turbine intake grille detail!
  const louverGeo = makeChamferedBox(0.06, 0.38, 0.038, 0.008);
  b.addRadial(24, (i, ang, cx, cz) => {
    b.add(louverGeo, 'darkChassis', {
      pos: [cx * 1.23, 6.27, cz * 1.23],
      rot: [0, -ang + 0.35, 0],
      label: `渦輪進氣精細百葉片 #${i + 1}`,
    });
  });

  // 5B. Upper & Lower Machined Bronze-Titanium Crown Trim Rings (sharp specular catchlights on upper silhouette!)
  b.add(new THREE.TorusGeometry(1.38, 0.042, 10, 36), 'bronzePipe', {
    pos: [0, 5.62, 0], rot: [Math.PI / 2, 0, 0], label: '頂冠下緣鍛銅飾環',
  });
  b.add(new THREE.TorusGeometry(1.35, 0.038, 10, 36), 'ceramicIvory', {
    pos: [0, 6.00, 0], rot: [Math.PI / 2, 0, 0], label: '渦輪腔瓷白環帶',
  });
  b.add(new THREE.TorusGeometry(1.34, 0.038, 10, 36), 'ceramicIvory', {
    pos: [0, 6.56, 0], rot: [Math.PI / 2, 0, 0], label: '渦輪頂瓷白環帶',
  });
  b.add(new THREE.TorusGeometry(1.32, 0.042, 10, 36), 'bronzePipe', {
    pos: [0, 6.96, 0], rot: [Math.PI / 2, 0, 0], label: '頂冠上緣鍛銅飾環',
  });

  // 5C. 4 Recessed Warm Industrial Floodlamps on the exoskeleton shoulders illuminating the glass core!
  const lampKey = palette.workLamp ? 'workLamp' : 'amberGlow';
  b.addRadial(4, (i, ang, cx, cz) => {
    b.add(makeChamferedBox(0.18, 0.12, 0.22, 0.015), 'darkChassis', {
      pos: [cx * 1.54, 5.26, cz * 1.54],
      rot: [0, -ang, 0.42],
      label: `工地探照燈罩 #${i + 1}`,
    });
    b.add(new THREE.BoxGeometry(0.06, 0.08, 0.16), lampKey, {
      pos: [cx * 1.47, 5.22, cz * 1.47],
      rot: [0, -ang, 0.42],
      label: `暖光工地投射燈 #${i + 1}`,
      castShadow: false,
    });
  }, { startAngle: Math.PI / 4 });

  return b;
}
export { buildFrankincenseCondenser as buildModel };

