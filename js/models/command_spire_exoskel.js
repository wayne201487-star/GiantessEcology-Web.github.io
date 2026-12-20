import * as THREE from '../../vendor/three/build/three.module.js';
import { StudioBuilder, applyWorldBoxUVs, scaleRadialUVs, makeChamferedBox } from './cad_builder.js';

export const MODEL_META = {
  slug: 'command-spire-exoskel',
  title: '外骨骼指揮巨塔 · 2×2 重裝斜撐堡壘塔',
  footprint: '2×2 (3.30m)',
  gridCells: 2,
  stage: 5,
  coreGlowColor: '#a66cf2',
  coreGlowPos: [0.0, 5.4, 0.0],
  note: '重裝八角要塞基座、四向巨型外骨骼斜撐桁架腿夾持內縮裝甲指揮核、多層外骨骼束箍能量環與懸臂重裝八角堡壘頂冠（零細天線／零紅點桿）',
};

function uvBox(w, h, d, tile = 0.85) {
  return applyWorldBoxUVs(new THREE.BoxGeometry(w, h, d), tile);
}

// Hollow flat-sided octagonal structural collar ring
function makeHollowOctRingGeo(outerR, innerR, height, tile = 0.80) {
  const s = new THREE.Shape();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    const x = Math.cos(a) * outerR;
    const y = Math.sin(a) * outerR;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();

  const hole = new THREE.Path();
  for (let i = 7; i >= 0; i--) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    const x = Math.cos(a) * innerR;
    const y = Math.sin(a) * innerR;
    if (i === 7) hole.moveTo(x, y);
    else hole.lineTo(x, y);
  }
  hole.closePath();
  s.holes.push(hole);

  const g = new THREE.ExtrudeGeometry(s, { depth: height, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  g.computeVertexNormals();
  return applyWorldBoxUVs(g, tile);
}

// Sloped trapezoidal buttress fin sweeping along +X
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

// Angled hollow-gap exoskeleton leg strut running from (x0, y0) to (x1, y1) along +X plane
function makeAngledLegGeo(x0, y0, x1, y1, thicknessX, widthZ, tile = 0.85) {
  const halfT = thicknessX * 0.5;
  const s = new THREE.Shape();
  s.moveTo(x0 - halfT, y0);
  s.lineTo(x0 + halfT, y0);
  s.lineTo(x1 + halfT, y1);
  s.lineTo(x1 - halfT, y1);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: widthZ, bevelEnabled: false });
  g.translate(0, 0, -widthZ * 0.5);
  g.computeVertexNormals();
  return applyWorldBoxUVs(g, tile);
}

/**
 * Model 16: 外骨骼指揮巨塔 (buffTower: exoskel)
 * - Footprint: ~3.28m × 3.28m (2×2 cells), Total Height: ~9.85m
 * - Heavy sloped octagonal fortress plinth with 4 diagonal anchor bastions
 * - Recessed armored octagonal command core with subtle violet/cyan recessed energy channels
 * - 4 massive exterior angled exoskeleton truss-legs clamping around the core with open structural gap
 * - Horizontal heavy octagonal exoskeleton collar rings at mid/upper heights with recessed violet/cyan energy strips
 * - Armored cantilevered octagonal command citadel crown with thick stepped armor plates (ZERO thin antennas)
 */
export function buildModel(palette) {
  const b = new StudioBuilder(palette);
  const facKey = palette.tinyCityFacade ? 'tinyCityFacade' : (palette.microDeckViolet ? 'microDeckViolet' : 'gunmetal');
  const violetKey = palette.pheromoneViolet ? 'pheromoneViolet' : 'tealBeacon';
  const cyanKey = palette.canalGlow ? 'canalGlow' : 'tealBeacon';

  // STAGE 1: HEAVY SLOPED OCTAGONAL FORTRESS PLINTH & ANCHOR SHOES (y = 0.0 -> 1.78m)
  b.setStage(1, '重裝八角要塞基座與外骨骼錨座');
  const base1 = scaleRadialUVs(new THREE.CylinderGeometry(1.34, 1.56, 0.48, 8), 5, 1);
  b.add(base1, 'darkChassis', { pos: [0, 0.24, 0], rot: [0, Math.PI / 8, 0], label: '底層重裝斜坡八角基座' });
  const base2 = scaleRadialUVs(new THREE.CylinderGeometry(1.06, 1.26, 0.56, 8), 4, 1);
  b.add(base2, 'gunmetal', { pos: [0, 0.76, 0], rot: [0, Math.PI / 8, 0], label: '二層裝甲要塞裙座' });
  const base3 = scaleRadialUVs(new THREE.CylinderGeometry(0.82, 0.98, 0.74, 8), 4, 1);
  b.add(base3, 'darkChassis', { pos: [0, 1.41, 0], rot: [0, Math.PI / 8, 0], label: '三層核心收束座' });

  // 4 Diagonal exoskeleton leg anchor shoes at 45° corners (extending to ~1.62m)
  const anchorGrp = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const ang = Math.PI / 4 + (i * Math.PI) / 2;
    const h = new THREE.Group();
    h.rotation.y = ang;
    const shoe = new THREE.Mesh(makeSweptFinGeo(0.56, 1.62, 1.22, 0.62, 0.8), palette.gunmetal);
    h.add(shoe);
    const socket = new THREE.Mesh(makeChamferedBox(0.46, 0.48, 0.46, 0.035, 0.8), palette.darkChassis);
    socket.position.set(1.34, 0.56, 0);
    h.add(socket);
    // Flanking clamp ribs on each anchor shoe
    [-0.26, 0.26].forEach((oz) => {
      const rib = new THREE.Mesh(makeSweptFinGeo(0.08, 1.64, 1.12, 0.92, 0.75), palette.titaniumTrim);
      rib.position.set(0, 0, oz);
      h.add(rib);
    });
    anchorGrp.add(h);
  }
  b.addGroup(anchorGrp, { label: '四向對角外骨骼巨足錨座' });

  // 4 Cardinal low armored intake bunkers with recessed violet energy vents
  const bunkerGrp = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2;
    const h = new THREE.Group();
    h.rotation.y = ang;
    const hood = new THREE.Mesh(makeSweptFinGeo(0.54, 1.54, 1.06, 0.72, 0.85), palette.darkChassis);
    h.add(hood);
    const brow = new THREE.Mesh(uvBox(0.32, 0.14, 0.44, 0.7), palette.titaniumTrim);
    brow.position.set(1.16, 0.74, 0);
    h.add(brow);
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.28), palette[violetKey]);
    vent.position.set(1.26, 0.44, 0);
    vent.userData.pbrMat = vent.material;
    h.add(vent);
    bunkerGrp.add(h);
  }
  b.addGroup(bunkerGrp, { label: '四向進氣裝甲堡與紫光散熱口' });

  // STAGE 2: RECESSED ARMORED OCTAGONAL COMMAND CORE (y = 1.68 -> 8.18m)
  b.setStage(2, '內縮裝甲八角指揮主核');
  const coreShaft = scaleRadialUVs(new THREE.CylinderGeometry(0.48, 0.74, 6.50, 8), 3.4, 6.5);
  b.add(coreShaft, facKey, { pos: [0, 4.93, 0], rot: [0, Math.PI / 8, 0], label: '內縮微觀窗八角指揮主核' });

  // Heavy armored ribs hugging the recessed core on 4 cardinal faces + recessed vertical violet/cyan conduits
  const coreRibGrp = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2;
    const h = new THREE.Group();
    h.rotation.y = ang;
    // Twin vertical armored channel walls framing a recessed glowing energy slit
    [-0.14, 0.14].forEach((oz) => {
      const wall = new THREE.Mesh(makeSweptFinGeo(0.08, 0.78, 0.54, 6.40, 0.85), palette.darkChassis);
      wall.position.set(0, 1.72, oz);
      h.add(wall);
    });
    // Recessed vertical violet energy strip running up the cardinal face
    const vStrip = new THREE.Mesh(makeAngledLegGeo(0.71, 1.95, 0.49, 7.85, 0.05, 0.10, 0.7), palette[violetKey]);
    vStrip.userData.pbrMat = vStrip.material;
    h.add(vStrip);
    // Thin cyan center pulse rail inside the channel
    const cStrip = new THREE.Mesh(makeAngledLegGeo(0.73, 2.30, 0.51, 7.50, 0.03, 0.04, 0.7), palette[cyanKey]);
    cStrip.userData.pbrMat = cStrip.material;
    h.add(cStrip);
    coreRibGrp.add(h);
  }
  b.addGroup(coreRibGrp, { label: '主核四向裝甲導槽與紫青能量脈衝條' });

  // STAGE 3: 4 MASSIVE EXTERIOR ANGLED EXOSKELETON TRUSS-LEGS (y = 0.45 -> 8.35m)
  b.setStage(3, '四向巨型外骨骼斜撐桁架腿');
  const exoGrp = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const ang = Math.PI / 4 + (i * Math.PI) / 2;
    const h = new THREE.Group();
    h.rotation.y = ang;

    // Lower heavy angled exoskeleton leg chord (stands clear outside core!)
    const lowerLeg = new THREE.Mesh(makeAngledLegGeo(1.36, 0.48, 1.06, 4.75, 0.30, 0.34, 0.85), palette.gunmetal);
    h.add(lowerLeg);
    // Outer raised titanium armor spine along lower leg
    const lowerSpine = new THREE.Mesh(makeAngledLegGeo(1.50, 0.48, 1.20, 4.75, 0.09, 0.18, 0.75), palette.titaniumTrim);
    h.add(lowerSpine);

    // Massive articulated exoskeleton knee knuckle at mid-height (y = 4.75m)
    const knee = new THREE.Mesh(makeChamferedBox(0.46, 0.62, 0.44, 0.04, 0.8), palette.darkChassis);
    knee.position.set(1.06, 4.75, 0);
    h.add(knee);
    const kneeCap = new THREE.Mesh(uvBox(0.14, 0.44, 0.32, 0.7), palette.titaniumTrim);
    kneeCap.position.set(1.28, 4.75, 0);
    h.add(kneeCap);

    // Upper angled exoskeleton leg chord clamping upward into the citadel crown
    const upperLeg = new THREE.Mesh(makeAngledLegGeo(1.06, 4.85, 0.90, 8.30, 0.26, 0.30, 0.85), palette.gunmetal);
    h.add(upperLeg);
    const upperSpine = new THREE.Mesh(makeAngledLegGeo(1.19, 4.85, 1.03, 8.30, 0.08, 0.16, 0.75), palette.titaniumTrim);
    h.add(upperSpine);

    // Heavy horizontal + diagonal cross-truss struts tying exoskeleton leg to inner core
    const braceLevels = [
      { y: 2.55, rIn: 0.64, rOut: 1.20 },
      { y: 4.75, rIn: 0.56, rOut: 1.06 },
      { y: 6.95, rIn: 0.48, rOut: 0.96 },
    ];
    braceLevels.forEach(({ y, rIn, rOut }) => {
      const span = rOut - rIn + 0.12;
      const tie = new THREE.Mesh(uvBox(span, 0.22, 0.22, 0.75), palette.darkChassis);
      tie.position.set((rIn + rOut) * 0.5, y, 0);
      h.add(tie);
      // Angled K-brace diagonal strut beneath each tie
      const diag = new THREE.Mesh(makeAngledLegGeo(rIn, y - 0.72, rOut - 0.06, y - 0.08, 0.14, 0.14, 0.75), palette.gunmetal);
      h.add(diag);
    });

    exoGrp.add(h);
  }
  b.addGroup(exoGrp, { label: '四向巨型外骨骼斜撐主腿與桁架連桿' });

  // STAGE 4: HORIZONTAL EXOSKELETON COLLAR RINGS WITH RECESSED VIOLET/CYAN ENERGY STRIPS
  b.setStage(4, '外骨骼重裝束箍環與紫青能量條');
  const collars = [
    { y: 2.72, outerR: 1.28, innerR: 0.82, h: 0.34, glow: false, name: '下層外骨骼抗風束箍環' },
    { y: 4.96, outerR: 1.22, innerR: 0.76, h: 0.44, glow: true,  name: '中層重裝外骨骼能量束箍環' },
    { y: 7.08, outerR: 1.12, innerR: 0.68, h: 0.42, glow: true,  name: '上層重裝外骨骼能量束箍環' },
  ];

  collars.forEach((c) => {
    const grp = new THREE.Group();
    if (c.glow) {
      // Lower & upper overhanging armor flanges framing a recessed glowing energy channel
      const botRim = new THREE.Mesh(makeHollowOctRingGeo(c.outerR, c.innerR, 0.14, 0.8), palette.darkChassis);
      botRim.position.y = c.y;
      grp.add(botRim);

      const midEnergy = new THREE.Mesh(makeHollowOctRingGeo(c.outerR - 0.05, c.innerR + 0.02, 0.14, 0.7), palette[violetKey]);
      midEnergy.position.y = c.y + 0.14;
      midEnergy.userData.pbrMat = midEnergy.material;
      grp.add(midEnergy);

      const topRim = new THREE.Mesh(makeHollowOctRingGeo(c.outerR + 0.03, c.innerR - 0.02, 0.16, 0.8), palette.gunmetal);
      topRim.position.y = c.y + 0.28;
      grp.add(topRim);

      // 8 Heavy perimeter armor clamp lugs with recessed cyan indicator bars
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4;
        const lh = new THREE.Group();
        lh.rotation.y = a;
        const lug = new THREE.Mesh(uvBox(0.16, c.h + 0.08, 0.18, 0.7), palette.titaniumTrim);
        lug.position.set(c.outerR - 0.04, c.y + c.h * 0.5, 0);
        lh.add(lug);
        if (k % 2 === 0) {
          const cBar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 0.34), palette[cyanKey]);
          cBar.position.set(c.outerR - 0.04, c.y + 0.21, 0);
          cBar.userData.pbrMat = cBar.material;
          lh.add(cBar);
        }
        grp.add(lh);
      }
    } else {
      const ring = new THREE.Mesh(makeHollowOctRingGeo(c.outerR, c.innerR, c.h, 0.8), palette.darkChassis);
      ring.position.y = c.y;
      grp.add(ring);
      const cap = new THREE.Mesh(makeHollowOctRingGeo(c.outerR + 0.02, c.innerR + 0.04, 0.10, 0.8), palette.titaniumTrim);
      cap.position.y = c.y + c.h;
      grp.add(cap);
    }
    b.addGroup(grp, { label: c.name });
  });

  // STAGE 5: ARMORED CANTILEVERED OCTAGONAL COMMAND CITADEL CROWN (y = 8.02 -> 9.85m, ZERO THIN ANTENNAS!)
  b.setStage(5, '懸臂重裝八角指揮堡壘頂冠');
  // Underside flared armored corbel expanding from shaft out to the citadel rim
  const corbel = scaleRadialUVs(new THREE.CylinderGeometry(1.16, 0.62, 0.52, 8), 4.2, 1.2);
  b.add(corbel, 'darkChassis', { pos: [0, 8.28, 0], rot: [0, Math.PI / 8, 0], label: '頂冠懸臂斜撐裝甲底裙' });

  // Main armored octagonal command citadel drum + recessed observation gallery band
  const citadelLow = scaleRadialUVs(new THREE.CylinderGeometry(1.18, 1.18, 0.22, 8), 4.5, 1);
  b.add(citadelLow, 'gunmetal', { pos: [0, 8.65, 0], rot: [0, Math.PI / 8, 0], label: '指揮堡壘下裝甲護牆' });

  const citadelGallery = scaleRadialUVs(new THREE.CylinderGeometry(1.08, 1.08, 0.26, 8), 4.2, 1);
  b.add(citadelGallery, facKey, { pos: [0, 8.89, 0], rot: [0, Math.PI / 8, 0], label: '指揮堡壘內縮觀測裝甲窗帶' });

  // Recessed cyan/violet command slit beacons on 4 cardinal faces of the citadel
  const crownGlowGrp = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2;
    const h = new THREE.Group();
    h.rotation.y = ang;
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.10, 0.48), palette[cyanKey]);
    slit.position.set(1.03, 8.89, 0);
    slit.userData.pbrMat = slit.material;
    h.add(slit);
    // Heavy armor brow shield above each cardinal command slit
    const shield = new THREE.Mesh(uvBox(0.24, 0.14, 0.66, 0.75), palette.titaniumTrim);
    shield.position.set(1.10, 9.04, 0);
    h.add(shield);
    crownGlowGrp.add(h);
  }
  b.addGroup(crownGlowGrp, { label: '頂冠指揮觀測窗青光條與裝甲護眉' });

  // Thick stepped brutalist octagonal roof armor plates (blunt fortress silhouette, NO spikes/antennas)
  const roof1 = scaleRadialUVs(new THREE.CylinderGeometry(1.04, 1.22, 0.30, 8), 4.5, 1);
  b.add(roof1, 'gunmetal', { pos: [0, 9.17, 0], rot: [0, Math.PI / 8, 0], label: '頂冠一層斜坡重裝甲蓋' });

  const roof2 = scaleRadialUVs(new THREE.CylinderGeometry(0.76, 0.94, 0.30, 8), 3.6, 1);
  b.add(roof2, 'darkChassis', { pos: [0, 9.47, 0], rot: [0, Math.PI / 8, 0], label: '頂冠二層階梯裝甲堡頂' });

  const roofCap = scaleRadialUVs(new THREE.CylinderGeometry(0.46, 0.62, 0.24, 8), 2.8, 1);
  b.add(roofCap, 'titaniumTrim', { pos: [0, 9.74, 0], rot: [0, Math.PI / 8, 0], label: '頂冠厚重裝甲平頂蓋板' });

  // 4 Heavy diagonal armored crown cheek-buttresses locking the exoskeleton legs into the roof armor
  const crownRibGrp = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const ang = Math.PI / 4 + (i * Math.PI) / 2;
    const h = new THREE.Group();
    h.rotation.y = ang;
    const cheek = new THREE.Mesh(makeSweptFinGeo(0.26, 1.24, 0.72, 1.08, 0.8), palette.darkChassis);
    cheek.position.set(0, 8.54, 0);
    h.add(cheek);
    const crest = new THREE.Mesh(uvBox(0.42, 0.16, 0.20, 0.7), palette.titaniumTrim);
    crest.position.set(0.84, 9.52, 0);
    h.add(crest);
    crownRibGrp.add(h);
  }
  b.addGroup(crownRibGrp, { label: '頂冠四向對角裝甲護頰肋' });

  return b;
}
