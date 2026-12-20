import * as THREE from '../../vendor/three/build/three.module.js';
import { StudioBuilder, makeBeveledOctagon, makeChamferedBox, makePipeFromPoints } from './cad_builder.js';

export const MODEL_META = {
  slug: 'brine-siphon-station',
  title: '02 腳底前哨 · 3×3 工業滷水抽吸站',
  footprint: '3×3 (4.95m)',
  stage: 5,
  coreGlowColor: '#42e8d8',
  coreGlowPos: [0, 3.4, 0],
  note: 'Stage 5 / 5 巨物工業版 · 公里級深井抽吸鑽塔、基座微型附屬塔樓群、發光青藍滷水蒸發池、穿梭艇停機坪與旋轉螺旋泵軸',
};

/**
 * Miniature Multi-Story Auxiliary Tower (巨物工業核心尺度技巧！)
 * Tiny 15–30 story micro-towers with ultra-thin hairline window bands clustered around the ankles
 * of the colossal megastructure, visually multiplying perceived scale to multiple kilometers!
 */
function addMicroScaleTower(b, { x, y, z, w, h, d, floors = 5, rotY = 0, accent = 'amber', hasSpire = true, label = '微型附屬塔樓' }, palette) {
  const grp = new THREE.Group();
  grp.position.set(x, y, z);
  grp.rotation.y = rotY;

  const mainMat = palette.gunmetal;
  const darkMat = palette.darkChassis;
  const trimMat = palette.ceramicIvory;
  const lightMat = accent === 'teal' ? palette.tealBeacon : (palette.workLamp || palette.amberGlow);

  // Lower podium + main micro-tower shaft + upper stepped setback
  const base = new THREE.Mesh(makeChamferedBox(w * 1.12, h * 0.24, d * 1.12, 0.015), darkMat);
  base.position.y = h * 0.12; grp.add(base);

  const shaft = new THREE.Mesh(makeChamferedBox(w, h * 0.72, d, 0.015), mainMat);
  shaft.position.y = h * 0.24 + h * 0.36; grp.add(shaft);

  const crown = new THREE.Mesh(makeChamferedBox(w * 0.74, h * 0.16, d * 0.74, 0.012), trimMat);
  crown.position.y = h * 0.96; grp.add(crown);

  // Ultra-thin hairline multi-story window slits on all 4 faces (instant kilometer-scale cue!)
  for (let f = 0; f < floors; f++) {
    const fy = h * (0.30 + (f / Math.max(1, floors - 1)) * 0.56);
    const slitFB = new THREE.Mesh(new THREE.BoxGeometry(w * 0.76, 0.018, d + 0.012), lightMat);
    slitFB.position.y = fy; slitFB.userData.pbrMat = lightMat; grp.add(slitFB);
    const slitLR = new THREE.Mesh(new THREE.BoxGeometry(w + 0.012, 0.018, d * 0.76), lightMat);
    slitLR.position.y = fy; slitLR.userData.pbrMat = lightMat; grp.add(slitLR);
  }

  b.addGroup(grp, { label });
}

function addStrutBeam(b, p0, p1, thick, matKey, label) {
  const v0 = new THREE.Vector3(...p0), v1 = new THREE.Vector3(...p1);
  const diff = new THREE.Vector3().subVectors(v1, v0);
  const len = diff.length();
  const mid = new THREE.Vector3().addVectors(v0, v1).multiplyScalar(0.5);
  const geo = new THREE.BoxGeometry(thick, len, thick);
  const m = b.add(geo, matKey, { pos: [mid.x, mid.y, mid.z], label });
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), diff.normalize());
  return m;
}

function makeAugerHelixGeo(radius, y0, y1, turns, phase, tubeR = 0.055) {
  const pts = [];
  const N = 64;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const a = phase + t * turns * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * radius, y0 + t * (y1 - y0), Math.sin(a) * radius));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 96, tubeR, 10, false);
}

/**
 * High-Precision 3×3 Industrial Brine Siphon Station (02 腳底【酸氣】專屬：工業滷水抽吸站)
 * Megalophobia Heavy-Industrial Aesthetic:
 * - Towering 9.6m tapered 4-leg planetary extraction derrick + cantilevered brutalist crown monolith
 * - Sunken glowing cyan-teal geothermal brine evaporation terrace pool
 * - Clusters of tiny multi-deck auxiliary micro-towers huddled around its ankles for overwhelming scale contrast!
 * - Cantilevered starship shuttle docking pad halfway up the flank + zero human stairs/railings!
 */
export function buildModel(palette, { cellSize = 1.65 } = {}) {
  const b = new StudioBuilder(palette);
  const brineKey = palette.brineLiquid ? 'brineLiquid' : 'tealBeacon';
  const lampKey = palette.workLamp ? 'workLamp' : 'amberGlow';

  // =========================================================================
  // STAGE 1: BRINE EVAPORATION BASIN, CAISSON PIERS & TINY BASE MICRO-TOWERS
  // =========================================================================
  b.setStage(1, '滷水蒸發池與微型附屬塔群');

  // 1A. Heavy armored geothermal foundation slab (4.74m × 4.74m inside 4.95m 3×3 pad!)
  b.add(makeChamferedBox(4.72, 0.28, 4.72, 0.06), 'darkChassis', {
    pos: [0, 0.14, 0],
    label: '深井防滲裝甲底盤',
  });

  // 1B. Sunken Glowing Cyan-Teal Geothermal Brine Crystallization Pool + Salt-Crust Ceramic Baffles!
  b.add(new THREE.BoxGeometry(4.16, 0.12, 4.16), brineKey, {
    pos: [0, 0.30, 0],
    label: '發光高濃工業滷水蒸發池',
    castShadow: false,
  });
  // Perimeter armored basin seawall curbs
  for (const [idx, px, pz, sx, sz] of [
    [0, 0,  2.24, 4.56, 0.24],
    [1, 0, -2.24, 4.56, 0.24],
    [2,  2.24, 0, 0.24, 4.30],
    [3, -2.24, 0, 0.24, 4.30],
  ]) {
    b.add(makeChamferedBox(sx, 0.32, sz, 0.03), 'gunmetal', {
      pos: [px, 0.34, pz],
      label: `滷水蒸發池防波堤牆 #${idx + 1}`,
    });
  }
  // White salt-crust ceramic evaporation baffles subdividing the glowing brine pool
  for (const [idx, ox] of [[0, -1.10], [1, 1.10]]) {
    b.add(makeChamferedBox(0.14, 0.22, 4.02, 0.02), 'ceramicIvory', {
      pos: [ox, 0.36, 0],
      label: `鹽晶析出陶瓷導流堤 #${idx + 1}`,
    });
  }
  // Cross-axis armored service causeways spanning the brine pool
  b.add(makeChamferedBox(4.24, 0.18, 0.62, 0.025), 'grating', { pos: [0, 0.44, 0], label: '東西向跨池裝甲運輸橋道' });
  b.add(makeChamferedBox(0.62, 0.18, 4.24, 0.025), 'grating', { pos: [0, 0.44, 0], label: '南北向跨池裝甲運輸橋道' });

  // 1C. 4 Massive Corner Brutalist Derrick Caisson Piers biting deep into the terrain!
  for (const [idx, sx, sz] of [[0, -1, -1], [1, 1, -1], [2, 1, 1], [3, -1, 1]]) {
    b.add(makeChamferedBox(0.96, 0.86, 0.96, 0.06), 'darkChassis', {
      pos: [sx * 1.72, 0.43, sz * 1.72],
      label: `主鑽塔重型沉箱巨墩 #${idx + 1}`,
    });
    b.add(makeChamferedBox(0.76, 0.26, 0.76, 0.04), 'titaniumTrim', {
      pos: [sx * 1.66, 0.94, sz * 1.66],
      label: `沉箱巨墩承壓鋼帽 #${idx + 1}`,
    });
  }

  // 1D. MEGALOPHOBIA SCALE CONTRAST: 6 TINY MULTI-STORY AUXILIARY MICRO-TOWERS HUDDLED AROUND THE ANKLES!!
  // Each miniature block has 4–6 razor-thin hairline glowing deck slits -> makes the 9.6m derrick look 3 KILOMETERS TALL!
  addMicroScaleTower(b, { x: -1.96, y: 0.48, z:  1.10, w: 0.42, h: 1.18, d: 0.38, floors: 6, rotY: 0.08,  accent: 'amber', label: '微型附屬中繼塔樓 A（尺度對照）' }, palette);
  addMicroScaleTower(b, { x: -1.52, y: 0.48, z:  1.96, w: 0.36, h: 0.82, d: 0.34, floors: 4, rotY: 0.0,   accent: 'teal',  label: '微型附屬鹽分分析樓 B（尺度對照）' }, palette);
  addMicroScaleTower(b, { x:  0.86, y: 0.48, z:  1.96, w: 0.46, h: 1.04, d: 0.40, floors: 5, rotY: 0.0,   accent: 'amber', label: '微型附屬調度塔樓 C（尺度對照）' }, palette);
  addMicroScaleTower(b, { x:  1.96, y: 0.48, z:  0.82, w: 0.38, h: 1.32, d: 0.38, floors: 7, rotY: -0.05, accent: 'teal',  label: '微型附屬高層觀測塔 D（尺度對照）' }, palette);
  addMicroScaleTower(b, { x: -0.92, y: 0.48, z: -1.96, w: 0.44, h: 0.96, d: 0.38, floors: 5, rotY: 0.0,   accent: 'amber', label: '微型附屬變電塔樓 E（尺度對照）' }, palette);
  addMicroScaleTower(b, { x:  1.96, y: 0.48, z: -1.04, w: 0.36, h: 0.88, d: 0.36, floors: 4, rotY: 0.0,   accent: 'amber', label: '微型附屬泵控副樓 F（尺度對照）' }, palette);

  // =========================================================================
  // STAGE 2: COLOSSAL 4-LEG DEEP-WELL SIPHON DERRICK, AUGER CORE & CROWN MONOLITH
  // =========================================================================
  b.setStage(2, '巨型深井鑽塔與旋轉螺旋泵');

  // 2A. Central Armored Borehole Wellhead & Transparent High-Pressure Brine Riser Column
  b.add(makeBeveledOctagon(1.06, 0.92, 0.06), 'darkChassis', {
    pos: [0, 0.36, 0],
    label: '中央深井防噴井口基座',
  });
  b.add(new THREE.CylinderGeometry(0.76, 0.88, 0.42, 24), 'titaniumTrim', {
    pos: [0, 1.44, 0],
    label: '井口高壓法蘭承環',
  });

  // Glowing cyan rising brine core + animated twin-helix Archimedes extraction auger!
  b.add(new THREE.CylinderGeometry(0.32, 0.36, 5.10, 24), brineKey, {
    pos: [0, 4.12, 0],
    label: '高壓抽吸發光滷水柱',
    castShadow: false,
  });
  {
    const augerGrp = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 5.20, 14), palette.titaniumTrim);
    shaft.position.y = 4.15; augerGrp.add(shaft);
    const helixA = new THREE.Mesh(makeAugerHelixGeo(0.42, 1.65, 6.55, 5.5, 0, 0.052), palette.bronzePipe);
    const helixB = new THREE.Mesh(makeAugerHelixGeo(0.42, 1.65, 6.55, 5.5, Math.PI, 0.052), palette.titaniumTrim);
    augerGrp.add(helixA, helixB);
    b.addGroup(augerGrp, { label: '深井雙螺旋阿基米德抽吸軸', anim: 'spinY' });
  }

  // Thick transparent armored pressure shaft + 5 heavy bolted ring clamps
  b.add(new THREE.CylinderGeometry(0.58, 0.58, 5.08, 32, 1, true), 'glassVessel', {
    pos: [0, 4.16, 0],
    label: '高壓透明滷水抽吸主管壁',
    isGlass: true,
  });
  for (const [idx, ry] of [[0, 2.20], [1, 3.16], [2, 4.12], [3, 5.08], [4, 6.04]]) {
    b.add(new THREE.TorusGeometry(0.61, 0.048, 10, 32), 'darkChassis', {
      pos: [0, ry, 0], rot: [Math.PI / 2, 0, 0], label: `抽吸主管高壓箍環 #${idx + 1}`,
    });
  }

  // 2B. COLOSSAL TAPERED 4-LEG BRUTALIST PLANETARY SIPHON DERRICK (y = 0.96 -> 7.05m!)
  const legBotR = 1.62, legTopR = 0.88, legY0 = 0.96, legY1 = 7.05;
  const legPts = (t) => {
    const r = legBotR + (legTopR - legBotR) * t;
    const y = legY0 + (legY1 - legY0) * t;
    return [[-r, y, -r], [r, y, -r], [r, y, r], [-r, y, r]];
  };
  const bCorners = legPts(0), tCorners = legPts(1);
  for (let i = 0; i < 4; i++) {
    // Primary massive sloped corner derrick leg
    addStrutBeam(b, bCorners[i], tCorners[i], 0.24, 'gunmetal', `巨型鑽塔傾斜主鋼腿 #${i + 1}`);
    // Outer ceramic-ivory armored spine plate running up each main leg
    const bOut = [bCorners[i][0] * 1.07, bCorners[i][1] + 0.1, bCorners[i][2] * 1.07];
    const tOut = [tCorners[i][0] * 1.09, tCorners[i][1] - 0.1, tCorners[i][2] * 1.09];
    addStrutBeam(b, bOut, tOut, 0.11, 'ceramicIvory', `主鋼腿外甲瓷白護脊 #${i + 1}`);
  }

  // 4 Tiers of Heavy Horizontal Derrick Collar Beams + Dense X-Truss Bracing on ALL 4 Faces!
  const tierTs = [0.22, 0.48, 0.74, 0.96];
  for (let ti = 0; ti < tierTs.length; ti++) {
    const pts = legPts(tierTs[ti]);
    const prevPts = legPts(ti === 0 ? 0.02 : tierTs[ti - 1]);
    for (let s = 0; s < 4; s++) {
      const n = (s + 1) % 4;
      addStrutBeam(b, pts[s], pts[n], 0.14, 'darkChassis', `鑽塔第 ${ti + 1} 層橫向環樑 #${s + 1}`);
      // X-bracing inside upper 3 structural bays
      if (ti >= 1) {
        addStrutBeam(b, prevPts[s], pts[n], 0.058, 'titaniumTrim', `鑽塔第 ${ti + 1} 層交叉斜撐 A-${s + 1}`);
        addStrutBeam(b, prevPts[n], pts[s], 0.058, 'titaniumTrim', `鑽塔第 ${ti + 1} 層交叉斜撐 B-${s + 1}`);
      }
    }
  }

  // 2C. MONUMENTAL CANTILEVERED BRUTALIST CROWN BLOCK MONOLITH (y = 6.75 -> 9.65m!)
  // Studded with razor-thin hairline multi-deck command windows -> reads like a kilometer-class hovering fortress atop the drill!
  {
    const crownGrp = new THREE.Group();
    crownGrp.position.set(0, 6.85, 0);

    // Lower heavy tapered collar housing
    const sub = new THREE.Mesh(makeBeveledOctagon(1.36, 0.56, 0.06), palette.darkChassis);
    crownGrp.add(sub);

    // Massive cantilevered asymmetric brutalist machinery citadel head (w=2.45, h=1.18, d=2.05)
    const head = new THREE.Mesh(makeChamferedBox(2.46, 1.18, 2.04, 0.08), palette.gunmetal);
    head.position.set(0, 1.04, 0); crownGrp.add(head);

    // Upper stepped ceramic-ivory armor roof cap
    const roof = new THREE.Mesh(makeChamferedBox(2.14, 0.30, 1.72, 0.05), palette.ceramicIvory);
    roof.position.set(0, 1.74, 0); crownGrp.add(roof);

    // Side armored turbine/intake pods jutting left & right with dense horizontal armored louver grilles!
    for (const sx of [-1, 1]) {
      const pod = new THREE.Mesh(makeChamferedBox(0.46, 0.86, 1.38, 0.04), palette.darkChassis);
      pod.position.set(sx * 1.34, 1.04, 0); crownGrp.add(pod);
      // Recessed glowing cyan geothermal radiator core inside intake bay
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.56, 0.96), palette[brineKey]);
      vent.position.set(sx * 1.56, 1.04, 0); vent.userData.pbrMat = palette[brineKey]; crownGrp.add(vent);
      // 7 dense dark-titanium armored louver slats across each intake vent (crisp kilometer-scale grille!)
      for (let lv = 0; lv < 7; lv++) {
        const slat = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.032, 1.04), palette.titaniumTrim);
        slat.position.set(sx * 1.59, 0.79 + lv * 0.083, 0);
        crownGrp.add(slat);
      }
      // Vertical center divider mullion bar
      const div = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.62, 0.055), palette.darkChassis);
      div.position.set(sx * 1.59, 1.04, 0); crownGrp.add(div);
    }

    // 4 RAZOR-THIN MULTI-DECK HAIRLINE WINDOW STRIPS across front & back of Crown Monolith (extreme megalophobia cue!)
    for (const [fi, fy] of [[0, 0.72], [1, 0.92], [2, 1.12], [3, 1.32]]) {
      const mat = fi === 3 ? palette.tealBeacon : palette[lampKey];
      const strip = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.024, 2.07), mat);
      strip.position.set(0, fy, 0); strip.userData.pbrMat = mat; crownGrp.add(strip);
    }

    // Twin vertical pressure-equalizer cylinders rising through roof + towering telemetry spire (reaches y = 9.7m!)
    for (const ox of [-0.56, 0.56]) {
      const eq = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.82, 18), palette.titaniumTrim);
      eq.position.set(ox, 2.12, -0.18); crownGrp.add(eq);
      const eqCap = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.032, 8, 18), palette.bronzePipe);
      eqCap.rotation.x = Math.PI / 2; eqCap.position.set(ox, 2.48, -0.18); crownGrp.add(eqCap);
    }
    const mastBase = new THREE.Mesh(makeBeveledOctagon(0.36, 0.42, 0.04), palette.darkChassis);
    mastBase.position.set(0, 1.88, 0.22); crownGrp.add(mastBase);

    b.addGroup(crownGrp, { label: '鑽塔頂部巨構主控冠堡' });
  }

  // =========================================================================
  // STAGE 3: 3 CERAMIC DESALINATION SILOS, RADIATOR FIN BANK & SWEEPING CONDUITS
  // =========================================================================
  b.setStage(3, '高壓脫鹽巨罐、散熱陣與輸液管');

  // 3A. 3 Monumental Vertical Pressurized Brine Desalination Silos (Asymmetric framing!)
  const siloSpecs = [
    { x: -1.48, z: -1.36, r: 0.48, h: 3.95, tag: '脫鹽高壓巨罐 A' },
    { x:  0.14, z: -1.66, r: 0.52, h: 4.55, tag: '主高壓濃縮罐 B' },
    { x:  1.54, z: -0.22, r: 0.46, h: 3.65, tag: '鹵水沉澱緩衝罐 C' },
  ];
  siloSpecs.forEach((s, idx) => {
    const yBase = 0.48;
    // Lower dark ribbed skirt
    b.add(new THREE.CylinderGeometry(s.r * 1.06, s.r * 1.14, 0.72, 24), 'darkChassis', {
      pos: [s.x, yBase + 0.36, s.z], label: `${s.tag}裝甲裙座`,
    });
    // Ceramic-ivory salt-proof upper vessel cylinder
    b.add(new THREE.CylinderGeometry(s.r, s.r, s.h - 0.95, 28), 'ceramicIvory', {
      pos: [s.x, yBase + 0.72 + (s.h - 0.95) * 0.5, s.z], label: `${s.tag}防鹽瓷白主筒`,
    });
    // Hemispherical top dome
    b.add(new THREE.SphereGeometry(s.r, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.52), 'gunmetal', {
      pos: [s.x, yBase + s.h - 0.24, s.z], label: `${s.tag}高壓拱頂封頭`,
    });
    // Twin forged bronze clamping collar bands
    for (const f of [0.38, 0.72]) {
      b.add(new THREE.TorusGeometry(s.r + 0.025, 0.036, 8, 28), 'bronzePipe', {
        pos: [s.x, yBase + s.h * f, s.z], rot: [Math.PI / 2, 0, 0], label: `${s.tag}箍環`,
      });
    }
    // Glowing vertical cyan brine level gauge facing outward
    const angOut = Math.atan2(s.z, s.x);
    b.add(new THREE.BoxGeometry(0.06, s.h * 0.42, 0.10), 'tealBeacon', {
      pos: [s.x + Math.cos(angOut) * (s.r + 0.02), yBase + s.h * 0.54, s.z + Math.sin(angOut) * (s.r + 0.02)],
      rot: [0, -angOut, 0],
      label: `${s.tag}發光滷水液位窗`,
      castShadow: false,
    });
    // Grand sweeping overhead pressurized transfer pipe from central riser manifold -> silo top dome!
    b.add(makePipeFromPoints([
      [Math.cos(angOut) * 0.62, 5.08 - idx * 0.32, Math.sin(angOut) * 0.62],
      [s.x * 0.72, 5.26 - idx * 0.25, s.z * 0.72],
      [s.x, yBase + s.h + 0.44, s.z],
      [s.x, yBase + s.h + 0.12, s.z],
    ], 0.082, 30, 12), 'bronzePipe', { label: `${s.tag}高架高壓輸液總管` });
  });

  // 3B. Multi-Fin Geothermal Brine Cooling Radiator Bank on Left Flank (x=-1.68, z=-0.12, y=1.35..4.15m)
  {
    const radGrp = new THREE.Group();
    radGrp.position.set(-1.66, 2.75, -0.10);
    const frame = new THREE.Mesh(makeChamferedBox(0.56, 2.72, 1.24, 0.03), palette.darkChassis);
    radGrp.add(frame);
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.42, 1.04), palette[brineKey]);
    core.userData.pbrMat = palette[brineKey]; radGrp.add(core);
    for (let k = 0; k < 9; k++) {
      const fin = new THREE.Mesh(makeChamferedBox(0.66, 0.075, 1.32, 0.012), k % 2 === 0 ? palette.titaniumTrim : palette.gunmetal);
      fin.position.y = -1.16 + k * 0.29;
      radGrp.add(fin);
    }
    b.addGroup(radGrp, { label: '側翼九層地熱滷水冷卻散熱陣列' });

    // Thick feeder & return conduits tying radiator bank to central riser
    b.add(makePipeFromPoints([
      [-0.60, 4.12, -0.10],
      [-1.12, 4.24, -0.10],
      [-1.54, 4.02, -0.10],
    ], 0.078, 18, 10), 'titaniumTrim', { label: '散熱陣上行進液主管' });
    b.add(makePipeFromPoints([
      [-1.54, 1.48, -0.10],
      [-1.12, 1.32, -0.10],
      [-0.78, 1.32, -0.10],
    ], 0.078, 18, 10), 'titaniumTrim', { label: '散熱陣下行回流主管' });
  }

  // =========================================================================
  // STAGE 4: CANTILEVERED SHUTTLE DOCKING BAY, SKY-DECK, FREIGHT SHAFT & SERVO VALVES
  // (100% Kilometer-Scale Megastructure — ZERO human stairs, railings, or hand-wheels!)
  // =========================================================================
  b.setStage(4, '穿梭艇停機坪與重型貨運井');

  // 4A. High-Altitude Armored Operations Deck Ring at Derrick Waist (y = 4.12m)
  b.add(makeChamferedBox(2.58, 0.16, 2.58, 0.04), 'darkChassis', {
    pos: [0, 4.08, 0],
    label: '中層重裝甲鑽塔環層甲板',
  });
  // Solid armored perimeter blast parapet wall + micro-deck hairline window strip
  for (const [idx, px, pz, sx, sz] of [
    [0, 0,  1.26, 2.54, 0.10],
    [1, 0, -1.26, 2.54, 0.10],
    [2,  1.26, 0, 0.10, 2.44],
    [3, -1.26, 0, 0.10, 2.44],
  ]) {
    b.add(makeChamferedBox(sx, 0.28, sz, 0.015), 'gunmetal', {
      pos: [px, 4.28, pz],
      label: `中層甲板裝甲防爆胸牆 #${idx + 1}`,
    });
  }
  b.add(new THREE.BoxGeometry(2.60, 0.026, 2.60), lampKey, {
    pos: [0, 4.24, 0], label: '中層甲板微觀舷窗燈帶', castShadow: false,
  });

  // 4B. CANTILEVERED CARGO-SHUTTLE DOCKING BAY JUTTING CLEANLY OUT FRONT-MID DECK (x=+0.46, y=4.06, z=+2.02!)
  // Completely clear of all 4 sloped derrick legs and aligned directly with the mid-altitude armored deck!
  {
    const dockGrp = new THREE.Group();
    dockGrp.position.set(0.46, 4.06, 2.02);

    const pad = new THREE.Mesh(makeBeveledOctagon(0.76, 0.18, 0.03), palette.darkChassis);
    pad.position.y = -0.09; dockGrp.add(pad);
    const surface = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.64, 0.03, 16), palette.gunmetal);
    surface.position.y = 0.095; dockGrp.add(surface);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.022, 6, 24), palette.amberGlow);
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.115; ring.userData.pbrMat = palette.amberGlow; dockGrp.add(ring);
    const hazard = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.12, 0.06), palette.hazardTrim);
    hazard.position.set(0, 0, 0.73); dockGrp.add(hazard);

    // Armored docking bridge connecting shuttle pad straight into mid-deck blast doors (z = 2.02 -> 1.26)
    const bridge = new THREE.Mesh(makeChamferedBox(0.58, 0.18, 0.64, 0.02), palette.gunmetal);
    bridge.position.set(0, 0, -0.68); dockGrp.add(bridge);

    // Twin massive diagonal cantilever support trusses anchoring dock cleanly back to the front derrick cross-girder!
    for (const ox of [-0.30, 0.30]) {
      const strut = new THREE.Mesh(makeChamferedBox(0.11, 1.38, 0.12, 0.015), palette.titaniumTrim);
      strut.position.set(ox, -0.56, -0.44);
      strut.rotation.x = -0.62;
      dockGrp.add(strut);
    }

    // 4 pinpoint corner landing guide strobe lights
    for (const [cx, cz] of [[-0.56, 0.56], [0.56, 0.56], [0.56, -0.56], [-0.56, -0.56]]) {
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), palette.amberGlow);
      led.position.set(cx, 0.14, cz); led.userData.pbrMat = palette.amberGlow; dockGrp.add(led);
    }
    b.addGroup(dockGrp, { label: '半空懸臂式星艦運輸艇停機坪' });
  }

  // 4C. Enclosed Vertical Maglev Freight Lift Spine running along Front Face of Derrick (x=-0.36, z=+1.18, y=0.52..6.88)
  {
    const liftGrp = new THREE.Group();
    liftGrp.position.set(-0.42, 3.72, 1.12);
    const shaft = new THREE.Mesh(makeChamferedBox(0.28, 6.26, 0.24, 0.02), palette.darkChassis);
    liftGrp.add(shaft);
    for (const ox of [-0.15, 0.15]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.045, 6.28, 0.10), palette.titaniumTrim);
      rail.position.set(ox, 0, 0.06); liftGrp.add(rail);
    }
    // Armored cargo lift pod docked at mid-elevation
    const pod = new THREE.Mesh(makeChamferedBox(0.36, 0.52, 0.30, 0.02), palette.ceramicIvory);
    pod.position.set(0, -0.65, 0.08); liftGrp.add(pod);
    const podGlow = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.03, 0.03), palette.tealBeacon);
    podGlow.position.set(0, -0.56, 0.235); podGlow.userData.pbrMat = palette.tealBeacon; liftGrp.add(podGlow);
    b.addGroup(liftGrp, { label: '正面貫穿式重型電磁貨運井道' });
  }

  // 4D. 4 Heavy Motorized Hydraulic Servo-Valve Actuators + 24 Wellhead Flange Hex Bolts
  for (const [idx, angDeg] of [[0, 45], [1, 135], [2, 225], [3, 315]]) {
    const a = (angDeg * Math.PI) / 180;
    const cx = Math.cos(a), cz = Math.sin(a);
    const vGrp = new THREE.Group();
    vGrp.position.set(cx * 0.86, 1.48, cz * 0.86);
    vGrp.rotation.y = -a + Math.PI / 2;
    const box = new THREE.Mesh(makeChamferedBox(0.22, 0.24, 0.20, 0.02), palette.darkChassis);
    vGrp.add(box);
    const act = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.068, 0.24, 10), palette.bronzePipe);
    act.rotation.z = Math.PI / 2; act.position.set(0.14, 0.02, 0); vGrp.add(act);
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.03), palette.tealBeacon);
    led.position.set(0, 0.05, 0.105); led.userData.pbrMat = palette.tealBeacon; vGrp.add(led);
    b.addGroup(vGrp, { label: `井口高壓防噴液壓伺服閥 #${idx + 1}` });
  }
  const boltGeo = new THREE.CylinderGeometry(0.034, 0.034, 0.065, 6);
  b.addRadial(16, (i, ang, cx, cz) => {
    b.add(boltGeo, 'bronzePipe', {
      pos: [cx * 0.84, 1.66, cz * 0.84],
      label: `井口主法蘭螺栓 #${i + 1}`,
    });
  });

  // =========================================================================
  // STAGE 5: MEGALOPHOBIA PINPOINT AVIATION BEACONS & DOWN-FLOODLAMP ARRAYS
  // =========================================================================
  b.setStage(5, '航空警示微光與巨物光影精修');

  // 4 Pinpoint Amber Aviation Obstruction Beacons on the 4 upper Crown Block corners
  for (const [idx, sx, sz] of [[0, -1, -1], [1, 1, -1], [2, 1, 1], [3, -1, 1]]) {
    b.add(new THREE.SphereGeometry(0.048, 10, 8), 'amberGlow', {
      pos: [sx * 1.18, 8.76, sz * 0.96],
      label: `頂冠航空防撞信標 #${idx + 1}`,
      castShadow: false,
    });
  }

  // 4 Recessed High-Output Industrial Down-Lamps under the Mid-Deck & Crown illuminating the Brine Pool & Micro-Towers!
  for (const [idx, sx, sz] of [[0, -1, 1], [1, 1, 1], [2, -1, -1], [3, 1, -1]]) {
    b.add(new THREE.BoxGeometry(0.24, 0.05, 0.14), lampKey, {
      pos: [sx * 0.96, 3.98, sz * 1.10],
      label: `中層向下探照燈組 #${idx + 1}`,
      castShadow: false,
    });
  }

  // Subtle glowing brine flow indicator collar encircling the base of the Crown Monolith
  b.add(new THREE.TorusGeometry(1.16, 0.035, 8, 32), 'tealBeacon', {
    pos: [0, 6.86, 0], rot: [Math.PI / 2, 0, 0], label: '頂冠液壓壓力發光環', castShadow: false,
  });

  return b;
}
