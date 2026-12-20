import * as THREE from '../../vendor/three/build/three.module.js';
import { StudioBuilder, applyWorldBoxUVs, scaleRadialUVs, makeChamferedBox } from './cad_builder.js';

export const MODEL_META = {
  slug: 'command-spire-twin',
  title: '雙聯指揮巨塔 · 2×2 雙柱空橋能源塔',
  footprint: '2×2 (3.30m)',
  gridCells: 2,
  stage: 5,
  coreGlowColor: '#8d7af5',
  coreGlowPos: [0.0, 5.4, 0.0],
  note: '共用斜坡重裝矩形切角基座、左右對稱雙聯粗獷主義錐形巨柱、三層重裝空橋懸掛紫青中央能量柱與雙聯平斜堡壘頂冠（零細天線／零紅點桿）',
};

function uvBox(w, h, d, tile = 0.85) {
  return applyWorldBoxUVs(new THREE.BoxGeometry(w, h, d), tile);
}

// Guaranteed outward-wound tapered rectangular monolith prism (y: 0 -> h), optional top X offset for inward batter
function makeTaperedBoxGeo(wBot, dBot, wTop, dTop, h, topOffsetX = 0, tile = 0.85) {
  const g = new THREE.BoxGeometry(1, h, 1);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (y > 0) {
      pos.setXYZ(i, x * wTop + topOffsetX, y + h * 0.5, z * dTop);
    } else {
      pos.setXYZ(i, x * wBot, y + h * 0.5, z * dBot);
    }
  }
  pos.needsUpdate = true;
  g.computeVertexNormals();
  return applyWorldBoxUVs(g, tile);
}

// Sloped trapezoidal buttress fin sweeping along +X (y: 0 -> yH)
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

// Sloped bunker roof hood with raked top surface (flat-sloped crown, thicker on inner/outer side)
function makeSlopedCrownGeo(w, d, hLeft, hRight, tile = 0.80) {
  const s = new THREE.Shape();
  const hw = w * 0.5;
  s.moveTo(-hw, 0);
  s.lineTo(hw, 0);
  s.lineTo(hw, hRight);
  s.lineTo(-hw, hLeft);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
  g.translate(0, 0, -d * 0.5);
  g.computeVertexNormals();
  return applyWorldBoxUVs(g, tile);
}

/**
 * Model 17: 雙聯指揮巨塔 (buffTower: twinPylon)
 * - Footprint: ~3.28m × 3.16m (2×2 cells), Total Height: ~9.95m
 * - Heavy shared sloped rectangular/chamfered fortress plinth with central energy receiver bay
 * - TWO distinct parallel tapered brutalist monolithic pylons rising symmetrically on ±X
 * - Heavy exterior armor ribs & sloped flank shoulders on both pylons
 * - 3 heavy armored sky-bridges spanning between the twin pylons, cradling a suspended glowing
 *   violet/cyan vertical energy core column/conduit between them
 * - Capped by twin flat-sloped armored bunker crowns + upper armored portal lintel (ZERO thin antennas)
 */
export function buildModel(palette) {
  const b = new StudioBuilder(palette);
  const facKey = palette.tinyCityFacade ? 'tinyCityFacade' : (palette.microDeckHull ? 'microDeckHull' : 'gunmetal');
  const violetKey = palette.pheromoneViolet ? 'pheromoneViolet' : 'tealBeacon';
  const cyanKey = palette.canalGlow ? 'canalGlow' : 'tealBeacon';

  // STAGE 1: HEAVY SHARED SLOPED RECTANGULAR / CHAMFERED FORTRESS PLINTH (y = 0.0 -> 1.62m)
  b.setStage(1, '共用斜坡重裝矩形切角基座');
  // Lower wide sloped fortress plinth (3.26m X × 3.04m Z tapering inward)
  b.add(makeTaperedBoxGeo(3.26, 3.04, 2.86, 2.54, 0.56, 0, 0.90), 'darkChassis', {
    pos: [0, 0, 0],
    label: '底層共用斜坡矩形要塞基座',
  });
  // Second chamfered armored deck
  b.add(makeChamferedBox(2.74, 0.52, 2.34, 0.08, 0.85), 'gunmetal', {
    pos: [0, 0.82, 0],
    label: '二層切角裝甲要塞平台',
  });

  // 4 Outer side sloped bastion toes on ±X and 4 front/back armor piers on ±Z
  const plinthGrp = new THREE.Group();
  [-1, 1].forEach((sx) => {
    // Side bastion shoulders anchoring the twin pylons on ±X
    [-0.74, 0.74].forEach((oz) => {
      const toe = new THREE.Mesh(makeSweptFinGeo(0.48, 1.64, 1.18, 0.96, 0.8), palette.gunmetal);
      toe.rotation.y = sx > 0 ? 0 : Math.PI;
      toe.position.set(0, 0, oz);
      plinthGrp.add(toe);
      const rib = new THREE.Mesh(makeSweptFinGeo(0.10, 1.66, 1.10, 1.24, 0.75), palette.titaniumTrim);
      rib.rotation.y = sx > 0 ? 0 : Math.PI;
      rib.position.set(0, 0, oz);
      plinthGrp.add(rib);
    });
    // Twin elevated pylon foundation pedestals on ±X (y = 1.04 -> 1.62m)
    const ped = new THREE.Mesh(makeTaperedBoxGeo(1.16, 1.76, 1.02, 1.56, 0.58, -sx * 0.03, 0.85), palette.darkChassis);
    ped.position.set(sx * 0.86, 1.04, 0);
    plinthGrp.add(ped);
  });

  // Front & back central armored intake bunkers flanking the central conduit pit on ±Z
  [-1, 1].forEach((sz) => {
    const bunker = new THREE.Mesh(makeSweptFinGeo(1.18, 1.58, 1.02, 0.78, 0.85), palette.darkChassis);
    bunker.rotation.y = sz > 0 ? -Math.PI / 2 : Math.PI / 2;
    plinthGrp.add(bunker);
    const brow = new THREE.Mesh(uvBox(0.96, 0.14, 0.34, 0.7), palette.titaniumTrim);
    brow.position.set(0, 0.82, sz * 1.04);
    plinthGrp.add(brow);
  });

  // Central energy core emitter pedestal in the chasm between twin pylons (x = 0, y = 1.06 -> 1.56m)
  const emitterBase = new THREE.Mesh(scaleRadialUVs(new THREE.CylinderGeometry(0.36, 0.46, 0.38, 8), 2.5, 1), palette.darkChassis);
  emitterBase.position.set(0, 1.25, 0);
  emitterBase.rotation.y = Math.PI / 8;
  plinthGrp.add(emitterBase);
  const emitterRing = new THREE.Mesh(scaleRadialUVs(new THREE.CylinderGeometry(0.28, 0.32, 0.14, 8), 2, 1), palette[cyanKey]);
  emitterRing.position.set(0, 1.50, 0);
  emitterRing.rotation.y = Math.PI / 8;
  emitterRing.userData.pbrMat = emitterRing.material;
  plinthGrp.add(emitterRing);

  b.addGroup(plinthGrp, { label: '基座護腳、雙柱基墩與中央能源發射座' });

  // STAGE 2: TWO DISTINCT PARALLEL TAPERED BRUTALIST MONOLITHIC PYLONS (y = 1.58 -> 8.75m)
  b.setStage(2, '左右對稱雙聯粗獷主義巨柱');
  const pylonsGrp = new THREE.Group();
  [-1, 1].forEach((sx) => {
    const px = sx * 0.86;
    const batter = -sx * 0.08; // Subtle monumental inward taper toward center

    // Main tapered pylon micro-window superstructure shaft
    const shaft = new THREE.Mesh(makeTaperedBoxGeo(0.94, 1.46, 0.62, 0.96, 7.18, batter, 0.85), palette[facKey]);
    shaft.position.set(px, 1.58, 0);
    pylonsGrp.add(shaft);

    // Thick armored outer flank shell sheathing the exterior side of each pylon
    const outerPlate = new THREE.Mesh(makeTaperedBoxGeo(0.22, 1.26, 0.16, 0.82, 7.12, batter, 0.85), palette.gunmetal);
    outerPlate.position.set(px + sx * 0.42, 1.60, 0);
    pylonsGrp.add(outerPlate);

    // Horizontal wind-break armor belt ledges banding each pylon
    [
      { y: 3.20, w: 0.96, d: 1.44, ox: -sx * 0.02 },
      { y: 5.45, w: 0.86, d: 1.28, ox: -sx * 0.05 },
      { y: 7.65, w: 0.76, d: 1.12, ox: -sx * 0.07 },
    ].forEach((belt) => {
      const ledge = new THREE.Mesh(makeChamferedBox(belt.w, 0.22, belt.d, 0.03, 0.8), palette.darkChassis);
      ledge.position.set(px + belt.ox, belt.y, 0);
      pylonsGrp.add(ledge);
    });
  });
  b.addGroup(pylonsGrp, { label: '左右雙聯錐形微觀窗巨柱與抗風腰帶' });

  // STAGE 3: EXTERIOR ARMOR RIBS & SLOPED FLANK BUTTRESSES ON BOTH PYLONS
  b.setStage(3, '雙塔外裝甲巨肋與護角斜撐');
  const ribsGrp = new THREE.Group();
  [-1, 1].forEach((sx) => {
    const px = sx * 0.86;
    const batter = -sx * 0.08;

    // 2 Tall vertical exterior flank armor spine ribs on outer ±X face
    [-0.36, 0.36].forEach((oz) => {
      const rib = new THREE.Mesh(makeTaperedBoxGeo(0.18, 0.16, 0.14, 0.12, 7.10, batter, 0.8), palette.darkChassis);
      rib.position.set(px + sx * 0.50, 1.60, oz);
      ribsGrp.add(rib);
      const trim = new THREE.Mesh(makeTaperedBoxGeo(0.06, 0.08, 0.05, 0.07, 7.04, batter, 0.7), palette.titaniumTrim);
      trim.position.set(px + sx * 0.59, 1.62, oz);
      ribsGrp.add(trim);
    });

    // Lower heavy sloped flank buttress climbing outer ±X from plinth to y = 3.6m
    const shoulder = new THREE.Mesh(makeSweptFinGeo(0.62, 0.68, 0.14, 2.25, 0.85), palette.gunmetal);
    shoulder.rotation.y = sx > 0 ? 0 : Math.PI;
    shoulder.position.set(px + sx * 0.26, 1.45, 0);
    ribsGrp.add(shoulder);

    // Front & back vertical armored corner pilasters on ±Z faces of each pylon
    [-1, 1].forEach((sz) => {
      const pilaster = new THREE.Mesh(makeTaperedBoxGeo(0.24, 0.18, 0.18, 0.14, 7.14, batter, 0.8), palette.gunmetal);
      pilaster.position.set(px, 1.58, sz * 0.66);
      ribsGrp.add(pilaster);
      const flange = new THREE.Mesh(makeTaperedBoxGeo(0.09, 0.07, 0.07, 0.06, 7.06, batter, 0.75), palette.titaniumTrim);
      flange.position.set(px, 1.60, sz * 0.75);
      ribsGrp.add(flange);
    });
  });
  b.addGroup(ribsGrp, { label: '雙塔外側面裝甲巨肋、斜撐肩甲與前後護柱' });

  // STAGE 4: 3 HEAVY ARMORED SKY-BRIDGES & SUSPENDED CENTRAL VIOLET/CYAN ENERGY CONDUIT
  b.setStage(4, '三層重裝空橋與懸浮中央能量核心柱');
  const bridgeGrp = new THREE.Group();
  const bridgeHeights = [3.20, 5.45, 7.65];

  bridgeHeights.forEach((by, idx) => {
    const bDepth = 0.78 - idx * 0.06;
    const bSpan = 1.28;
    // Main armored bridge deck & underside keel
    const deck = new THREE.Mesh(makeChamferedBox(bSpan, 0.30, bDepth, 0.03, 0.8), palette.gunmetal);
    deck.position.set(0, by, 0);
    bridgeGrp.add(deck);

    const keel = new THREE.Mesh(uvBox(bSpan - 0.12, 0.18, bDepth * 0.68, 0.75), palette.darkChassis);
    keel.position.set(0, by - 0.22, 0);
    bridgeGrp.add(keel);

    // Underside diagonal haunch brackets locking the sky-bridge into both pylons
    [-1, 1].forEach((sx) => {
      const haunch = new THREE.Mesh(makeSweptFinGeo(bDepth * 0.56, 0.34, 0.08, 0.42, 0.75), palette.darkChassis);
      haunch.rotation.y = sx > 0 ? Math.PI : 0;
      haunch.position.set(sx * 0.56, by - 0.46, 0);
      bridgeGrp.add(haunch);
    });

    // Armored conduit clamp collar integrated into center of each sky-bridge
    const collar = new THREE.Mesh(scaleRadialUVs(new THREE.CylinderGeometry(0.32, 0.32, 0.42, 8), 2.2, 1), palette.titaniumTrim);
    collar.position.set(0, by, 0);
    collar.rotation.y = Math.PI / 8;
    bridgeGrp.add(collar);

    // Recessed cyan status light strips on ±Z faces of each sky-bridge
    [-1, 1].forEach((sz) => {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.06, 0.04), palette[cyanKey]);
      strip.position.set(0, by + 0.02, sz * (bDepth * 0.5 + 0.005));
      strip.userData.pbrMat = strip.material;
      bridgeGrp.add(strip);
    });
  });
  b.addGroup(bridgeGrp, { label: '三層重裝橫跨空橋與斜撐托座' });

  // Suspended vertical glowing violet/cyan energy core column/conduit running between the twin pylons (y = 1.54 -> 8.58m)
  const conduitGrp = new THREE.Group();
  const coreCol = new THREE.Mesh(scaleRadialUVs(new THREE.CylinderGeometry(0.14, 0.14, 7.04, 8), 1.2, 7), palette[violetKey]);
  coreCol.position.set(0, 5.06, 0);
  coreCol.userData.pbrMat = coreCol.material;
  conduitGrp.add(coreCol);

  // Twin parallel vertical cyan plasma rails flanking the violet core on ±Z
  [-0.21, 0.21].forEach((oz) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.055, 6.72, 0.055), palette[cyanKey]);
    rail.position.set(0, 5.06, oz);
    rail.userData.pbrMat = rail.material;
    conduitGrp.add(rail);
  });

  // Heavy dark-steel containment rings spaced evenly along the suspended energy conduit
  for (let y = 2.15; y <= 8.20; y += 0.58) {
    const ring = new THREE.Mesh(scaleRadialUVs(new THREE.CylinderGeometry(0.24, 0.24, 0.11, 8), 1.8, 1), palette.darkChassis);
    ring.position.set(0, y, 0);
    ring.rotation.y = Math.PI / 8;
    conduitGrp.add(ring);
  }

  // 4 Vertical dark armored shield struts caging the energy conduit
  for (let k = 0; k < 4; k++) {
    const a = Math.PI / 4 + (k * Math.PI) / 2;
    const strut = new THREE.Mesh(uvBox(0.06, 6.90, 0.06, 0.7), palette.darkChassis);
    strut.position.set(Math.cos(a) * 0.22, 5.06, Math.sin(a) * 0.22);
    conduitGrp.add(strut);
  }
  b.addGroup(conduitGrp, { label: '中央懸浮紫青能量核心柱與裝甲束籠' });

  // STAGE 5: TWIN FLAT-SLOPED ARMORED BUNKER CROWNS & UPPER PORTAL LINTEL (y = 8.60 -> 9.95m, ZERO THIN ANTENNAS!)
  b.setStage(5, '雙聯平斜重裝堡壘頂冠');
  const crownsGrp = new THREE.Group();

  // Heavy upper armored portal lintel beam capping the central conduit at y = 8.62m
  const lintel = new THREE.Mesh(makeChamferedBox(1.36, 0.42, 0.86, 0.04, 0.8), palette.darkChassis);
  lintel.position.set(0, 8.66, 0);
  crownsGrp.add(lintel);
  const lintelCap = new THREE.Mesh(uvBox(0.92, 0.14, 0.64, 0.75), palette.titaniumTrim);
  lintelCap.position.set(0, 8.94, 0);
  crownsGrp.add(lintelCap);
  const topReceiver = new THREE.Mesh(scaleRadialUVs(new THREE.CylinderGeometry(0.26, 0.30, 0.18, 8), 2, 1), palette[violetKey]);
  topReceiver.position.set(0, 8.42, 0);
  topReceiver.rotation.y = Math.PI / 8;
  topReceiver.userData.pbrMat = topReceiver.material;
  crownsGrp.add(topReceiver);

  // Twin symmetrical flat-sloped armored bunker crowns capping each pylon (±X)
  [-1, 1].forEach((sx) => {
    const cx = sx * 0.78;
    // Cantilevered bunker overhang base
    const overhang = new THREE.Mesh(makeChamferedBox(0.84, 0.34, 1.18, 0.04, 0.8), palette.darkChassis);
    overhang.position.set(cx, 8.86, 0);
    crownsGrp.add(overhang);

    // Recessed command observation deck
    const obsDeck = new THREE.Mesh(uvBox(0.72, 0.26, 1.04, 0.8), palette[facKey]);
    obsDeck.position.set(cx, 9.16, 0);
    crownsGrp.add(obsDeck);

    // Recessed violet/cyan command visor slits on ±Z faces
    [-1, 1].forEach((sz) => {
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.09, 0.05), palette[cyanKey]);
      visor.position.set(cx, 9.16, sz * 0.52);
      visor.userData.pbrMat = visor.material;
      crownsGrp.add(visor);
    });

    // Flat-sloped heavy armored bunker roof hood (higher toward center, raked down outward — monumental brutalist silhouette!)
    const hLeft = sx > 0 ? 0.64 : 0.36;
    const hRight = sx > 0 ? 0.36 : 0.64;
    const hood = new THREE.Mesh(makeSlopedCrownGeo(0.92, 1.24, hLeft, hRight, 0.8), palette.gunmetal);
    hood.position.set(cx, 9.29, 0);
    crownsGrp.add(hood);

    // Thick beveled upper armor cap plate resting solidly on the sloped bunker roof (blunt, NO spikes/antennas)
    const capHLeft = sx > 0 ? 0.38 : 0.16;
    const capHRight = sx > 0 ? 0.16 : 0.38;
    const roofPlate = new THREE.Mesh(makeSlopedCrownGeo(0.68, 0.94, capHLeft, capHRight, 0.75), palette.titaniumTrim);
    roofPlate.position.set(cx - sx * 0.04, 9.62, 0);
    crownsGrp.add(roofPlate);
  });

  b.addGroup(crownsGrp, { label: '雙聯平斜重裝堡壘頂冠與上跨裝甲門楣' });

  return b;
}
