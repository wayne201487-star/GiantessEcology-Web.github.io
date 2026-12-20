import * as THREE from '../../vendor/three/build/three.module.js';
import { StudioBuilder, applyWorldBoxUVs, scaleRadialUVs } from './cad_builder.js';

export const MODEL_META = {
  slug: 'command-spire',
  title: '環冠指揮巨塔 · 2×2 星際觀測尖塔',
  footprint: '2×2 (3.30m)',
  gridCells: 2,
  stage: 5,
  coreGlowColor: '#66def8',
  coreGlowPos: [0.0, 7.55, 0.0],
  note: '嚴格對照 face/CITY/yy31f7 (1).png 重製 · 十字斜坡重裝裙座、單一修長錐形裝甲主塔身、貫通全高四向巨肋與中空裝甲環形觀測冠',
};

function uvBox(w, h, d, tile = 0.85) {
  return applyWorldBoxUVs(new THREE.BoxGeometry(w, h, d), tile);
}

// Hollow flat-sided architectural ring (NOT a round donut torus — matches yy31f7 (1) armored observation ring!)
function makeHollowRingGeo(outerR, innerR, height, segs = 32) {
  const s = new THREE.Shape();
  s.absarc(0, 0, outerR, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
  s.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(s, { depth: height, bevelEnabled: false, curveSegments: segs });
  g.rotateX(-Math.PI / 2);
  g.computeVertexNormals();
  return applyWorldBoxUVs(g, 0.75);
}

// Sloped trapezoidal buttress fin sweeping smoothly along +X
function makeSweptFinGeo(width, xBot, xTop, yH, tile = 0.85) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(xBot, 0);
  s.lineTo(xTop, yH);
  s.lineTo(0, yH);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: width, bevelEnabled: false });
  g.translate(0, 0, -width * 0.5);
  g.computeVertexNormals();
  return applyWorldBoxUVs(g, tile);
}

/**
 * 1:1 Reference Match to face/CITY/Gemini_Generated_Image_yy31f7yy31f7yy31 (1).png
 * - Footprint: 3.30m × 3.30m (2×2 cells), Total Height: ~9.45m
 * - Stepped sloped octagonal + cruciform flaring fortress base
 * - Single continuously tapered tall brutalist shaft with 4 full-height swept structural spine buttresses
 * - Flat-walled hollow armored circular observation ring linked by 4 radial truss bridges + 8 rim clamps
 * - Stepped ribbed central pinnacle crown above the ring (zero floating sub-towers, zero cranes, zero lollipop balls!)
 */
export function buildModel(palette) {
  const b = new StudioBuilder(palette);
  const facKey = palette.tinyCityFacade ? 'tinyCityFacade' : (palette.microDeckHull ? 'microDeckHull' : 'gunmetal');
  const canalKey = palette.canalGlow ? 'canalGlow' : 'tealBeacon';

  // STAGE 1: STEPPED SLOPED FORTRESS BASE & CRUCIFORM FLARING BUTTRESS LEGS
  b.setStage(1, '多層斜坡裝甲裙座與十字巨腳');
  // Lower wide octagonal sloped fortress plinth
  const base1 = scaleRadialUVs(new THREE.CylinderGeometry(1.36, 1.56, 0.44, 8), 5, 1);
  b.add(base1, 'darkChassis', { pos: [0, 0.22, 0], rot: [0, Math.PI / 8, 0], label: '底層斜坡八角要塞基座' });
  const base2 = scaleRadialUVs(new THREE.CylinderGeometry(1.04, 1.24, 0.54, 8), 4, 1);
  b.add(base2, 'gunmetal', { pos: [0, 0.71, 0], rot: [0, Math.PI / 8, 0], label: '二層內縮裝甲裙座' });
  const base3 = scaleRadialUVs(new THREE.CylinderGeometry(0.76, 0.96, 0.72, 8), 4, 1);
  b.add(base3, 'darkChassis', { pos: [0, 1.34, 0], rot: [0, Math.PI / 8, 0], label: '三層塔基收束座' });

  // 4 Massive stepped cruciform radial buttress toes extending outward on N/S/E/W
  const legsGrp = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2;
    const h = new THREE.Group();
    h.rotation.y = ang;
    // Wide outer sloped bastion toe
    const toe = new THREE.Mesh(makeSweptFinGeo(0.54, 1.62, 1.18, 0.48, 0.8), palette.gunmetal);
    toe.position.set(0, 0, 0); h.add(toe);
    // Mid sloped buttress shoulder climbing into shaft
    const mid = new THREE.Mesh(makeSweptFinGeo(0.38, 1.24, 0.64, 1.28, 0.8), palette.darkChassis);
    mid.position.set(0, 0.46, 0); h.add(mid);
    // Twin parallel outer vertical armor ribs on the sloped skirt
    [-0.19, 0.19].forEach((oz) => {
      const r1 = new THREE.Mesh(makeSweptFinGeo(0.08, 1.66, 0.72, 1.65, 0.7), palette.titaniumTrim);
      r1.position.set(0, 0, oz); h.add(r1);
    });
    legsGrp.add(h);
  }
  b.addGroup(legsGrp, { label: '四向十字斜坡重裝巨腳' });

  // 4 Secondary diagonal corner bunker piers
  const diagGrp = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const ang = Math.PI / 4 + (i * Math.PI) / 2;
    const h = new THREE.Group();
    h.rotation.y = ang;
    const pier = new THREE.Mesh(makeSweptFinGeo(0.46, 1.48, 0.98, 0.56, 0.8), palette.gunmetal);
    h.add(pier);
    const upper = new THREE.Mesh(makeSweptFinGeo(0.28, 1.06, 0.58, 1.25, 0.8), palette.darkChassis);
    upper.position.y = 0.54; h.add(upper);
    diagGrp.add(h);
  }
  b.addGroup(diagGrp, { label: '四向對角斜坡護角基墩' });

  // STAGE 2: SINGLE CONTINUOUSLY TAPERED TALL TOWER SHAFT (y = 1.65 -> 7.45m)
  b.setStage(2, '修長錐形微觀窗塔身');
  // Smooth continuous tapered octagonal core (exact silhouette of yy31f7 (1)!)
  const shaftGeo = scaleRadialUVs(new THREE.CylinderGeometry(0.36, 0.72, 5.95, 8), 3, 6);
  b.add(shaftGeo, facKey, { pos: [0, 4.62, 0], rot: [0, Math.PI / 8, 0], label: '修長錐形微觀窗主塔身' });

  // Horizontal structural collar rings banding the tapered shaft every ~1.3m
  [[2.55, 0.66], [3.85, 0.58], [5.15, 0.50], [6.45, 0.42]].forEach(([cy, cr], i) => {
    const col = scaleRadialUVs(new THREE.CylinderGeometry(cr, cr + 0.025, 0.14, 8), 4, 1);
    b.add(col, 'darkChassis', { pos: [0, cy, 0], rot: [0, Math.PI / 8, 0], label: `塔身抗風結構腰環 #${i + 1}` });
  });

  // STAGE 3: 4 FULL-HEIGHT SWEPT VERTICAL SPINE BUTTRESSES (RUNNING BASE -> RING!)
  b.setStage(3, '貫通全高四向裝甲巨肋');
  const spineGrp = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2;
    const h = new THREE.Group();
    h.rotation.y = ang;
    // Main tapered spine fin hugging the entire shaft up to the ring
    const mainFin = new THREE.Mesh(makeSweptFinGeo(0.22, 0.86, 0.44, 6.05, 0.85), palette.gunmetal);
    mainFin.position.set(0, 1.50, 0); h.add(mainFin);
    // Flanking recessed armor channels along each spine
    [-0.13, 0.13].forEach((oz) => {
      const flange = new THREE.Mesh(makeSweptFinGeo(0.055, 0.90, 0.47, 5.95, 0.8), palette.titaniumTrim);
      flange.position.set(0, 1.50, oz); h.add(flange);
    });
    spineGrp.add(h);
  }
  b.addGroup(spineGrp, { label: '四向貫通裝甲主脊肋' });

  // STAGE 4: SIGNATURE HOLLOW ARMORED CIRCULAR OBSERVATION RING-CROWN (y = 7.22 -> 7.76m)
  b.setStage(4, '中空裝甲環形觀測巨冠');
  const ringY = 7.24;
  // Lower armor keel ring + upper armor cap ring framing a recessed window gallery
  b.add(makeHollowRingGeo(1.14, 0.78, 0.15, 32), 'darkChassis', { pos: [0, ringY, 0], label: '環冠底層裝甲龍骨環' });
  b.add(makeHollowRingGeo(1.08, 0.82, 0.24, 32), facKey, { pos: [0, ringY + 0.15, 0], label: '環冠觀測全景窗廊' });
  b.add(makeHollowRingGeo(1.16, 0.76, 0.14, 32), 'gunmetal', { pos: [0, ringY + 0.39, 0], label: '環冠頂層重裝甲護緣' });

  // 4 Heavy radial structural truss bridge arms linking central shaft to hollow observation ring
  const spokesGrp = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2;
    const h = new THREE.Group();
    h.rotation.y = ang;
    const arm = new THREE.Mesh(uvBox(0.68, 0.28, 0.22, 0.7), palette.darkChassis);
    arm.position.set(0.56, ringY + 0.26, 0); h.add(arm);
    // Angled underside knee brace supporting the ring from the shaft
    const brace = new THREE.Mesh(makeSweptFinGeo(0.16, 0.44, 0.92, 0.55, 0.7), palette.gunmetal);
    brace.position.set(0, ringY - 0.52, 0); h.add(brace);
    spokesGrp.add(h);
  }
  b.addGroup(spokesGrp, { label: '環冠四向懸臂支撐橋與斜撐' });

  // 8 Armored outer rib clamps + subtle cyan underside beacon strips around the observation ring
  const clampGrp = new THREE.Group();
  for (let i = 0; i < 8; i++) {
    const ang = (i * Math.PI) / 4;
    const h = new THREE.Group();
    h.rotation.y = ang;
    const cl = new THREE.Mesh(uvBox(0.14, 0.56, 0.14, 0.6), palette.titaniumTrim);
    cl.position.set(1.14, ringY + 0.27, 0); h.add(cl);
    if (i % 2 === 0) {
      const lit = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.12), palette[canalKey]);
      lit.position.set(1.14, ringY + 0.04, 0); lit.userData.pbrMat = lit.material; h.add(lit);
    }
    clampGrp.add(h);
  }
  b.addGroup(clampGrp, { label: '環冠外緣裝甲扣肋與青藍指示燈' });

  // STAGE 5: STEPPED RIBBED CENTRAL PINNACLE CROWN ABOVE RING (y = 7.75 -> 9.40m)
  b.setStage(5, '環頂多層裝甲核心尖冠');
  const crownBase = scaleRadialUVs(new THREE.CylinderGeometry(0.30, 0.42, 0.75, 8), 3, 2);
  b.add(crownBase, 'gunmetal', { pos: [0, 8.12, 0], rot: [0, Math.PI / 8, 0], label: '環頂指揮核心艙' });
  const crownUpper = scaleRadialUVs(new THREE.CylinderGeometry(0.16, 0.28, 0.68, 8), 2, 2);
  b.add(crownUpper, 'darkChassis', { pos: [0, 8.82, 0], rot: [0, Math.PI / 8, 0], label: '頂冠收束裝甲段' });

  // 4 Vertical stepped armor fins framing the upper pinnacle (matching yy31f7 (1) top cluster!)
  const finGrp = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2;
    const h = new THREE.Group();
    h.rotation.y = ang;
    const f = new THREE.Mesh(makeSweptFinGeo(0.11, 0.42, 0.14, 1.35, 0.7), palette.titaniumTrim);
    f.position.set(0, 7.76, 0); h.add(f);
    finGrp.add(h);
  }
  b.addGroup(finGrp, { label: '頂冠四向收束裝甲翼' });

  // Tapered blunt armored pinnacle tip (heavy structural mast, no lollipop spheres)
  b.add(scaleRadialUVs(new THREE.CylinderGeometry(0.035, 0.12, 0.72, 6), 1, 2), 'titaniumTrim', { pos: [0, 9.52, 0], label: '頂冠主收束尖頂' });

  return b;
}
