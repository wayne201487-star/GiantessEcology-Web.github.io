import * as THREE from '../../vendor/three/build/three.module.js';
import { StudioBuilder, makeBeveledOctagon, makeChamferedBox, makePipeFromPoints, addMicroTowerCrane, scaleRadialUVs } from './cad_builder.js';

export const MODEL_META = {
  slug: 'o2-dome',
  title: '殖民地維生中樞 · 2×2 維生供氧穹頂',
  footprint: '2×2 (3.30m)',
  gridCells: 2,
  stage: 5,
  coreGlowColor: '#3ee6a8',
  coreGlowPos: [0.0, 1.55, 0.0],
  note: 'Stage 5 / 5 寫實巨物重工版（face/CITY 圓頂生態反應艙概念）· 八角沉降底座、裝甲肋骨生態供氧穹頂、四向大氣濾淨塔與高壓供氣管網',
};

export function buildModel(palette) {
  const b = new StudioBuilder(palette);
  const serumKey = palette.bioSerum ? 'bioSerum' : 'brineLiquid';
  const deckKey = palette.microDeckHull ? 'microDeckHull' : 'gunmetal';
  const padKey = palette.urbanDeck ? 'urbanDeck' : 'darkChassis';

  // STAGE 1: HEAVY OCTAGONAL CONTAINMENT RING & FOUNDATION DECK
  b.setStage(1, '重裝八角地基與供氣環溝');
  b.add(makeChamferedBox(3.20, 0.26, 3.20, 0.04, 1.6), 'darkChassis', { pos: [0, 0.13, 0], label: '維生穹頂重裝基礎' });
  b.add(makeChamferedBox(2.96, 0.14, 2.96, 0.025, 1.5), padKey, { pos: [0, 0.32, 0], label: '外圍維生甲板' });
  b.add(makeBeveledOctagon(1.38, 0.44, 0.035), 'gunmetal', { pos: [0, 0.56, 0], label: '加壓氣密八角裙座' });
  b.add(new THREE.TorusGeometry(1.26, 0.075, 8, 32), 'titaniumTrim', { pos: [0, 0.80, 0], rot: [Math.PI / 2, 0, 0], label: '穹頂氣密鎖固法蘭' });

  // STAGE 2: INNER BIO-OXYGEN HYDROPONIC CORE & PRESSURIZED GLASS SHELL
  b.setStage(2, '內部生態供氧核心與耐壓玻璃穹頂');
  // Central bio-oxygen photobioreactor pillar glowing softly inside the dome
  b.add(scaleRadialUVs(new THREE.CylinderGeometry(0.42, 0.56, 1.65, 16), 2, 2), serumKey, {
    pos: [0, 1.55, 0], label: '光合藻類供氧核心柱', anim: { type: 'pulse', speed: 1.5, amp: 0.12 },
  });
  b.add(new THREE.TorusGeometry(0.84, 0.08, 8, 24), serumKey, { pos: [0, 1.05, 0], rot: [Math.PI / 2, 0, 0], label: '環形生態水培光環' });

  // Translucent hemispherical pressure dome
  const domeGeo = new THREE.SphereGeometry(1.18, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.52);
  b.add(domeGeo, 'glassVessel', { pos: [0, 0.78, 0], label: '高壓氣密強化玻璃穹頂', isGlass: true });

  // STAGE 3: ARMORED GEODESIC RIB CAGE & STEPPED CAP RING (face/CITY tinycity (2)!)
  b.setStage(3, '裝甲肋骨護籠與多層頂蓋');
  // 12 Curved heavy cast-iron armor ribs hugging the dome
  b.addRadial(12, (i, ang) => {
    const ribGeo = new THREE.TorusGeometry(1.21, 0.042, 6, 20, Math.PI * 0.48);
    b.add(ribGeo, i % 2 === 0 ? 'gunmetal' : 'darkChassis', {
      pos: [0, 0.78, 0],
      rot: [0, ang, 0],
      label: `穹頂裝甲肋骨 #${i + 1}`,
    });
  });
  // 2 Horizontal concentric steel tension bands
  b.add(new THREE.TorusGeometry(1.06, 0.055, 8, 32), 'darkChassis', { pos: [0, 1.38, 0], rot: [Math.PI / 2, 0, 0], label: '中層裝甲抗壓環' });
  b.add(new THREE.TorusGeometry(0.72, 0.055, 8, 28), 'titaniumTrim', { pos: [0, 1.76, 0], rot: [Math.PI / 2, 0, 0], label: '上層氣密抗壓環' });
  // Heavy circular armored crown cupola on top of dome
  b.add(scaleRadialUVs(new THREE.CylinderGeometry(0.46, 0.62, 0.34, 16), 3, 1), 'gunmetal', { pos: [0, 2.04, 0], label: '穹頂中央排氣裝甲冠' });
  b.add(scaleRadialUVs(new THREE.CylinderGeometry(0.24, 0.36, 0.24, 12), 2, 1), 'titaniumTrim', { pos: [0, 2.32, 0], label: '中央大氣調壓閥' });
  b.add(new THREE.TorusGeometry(0.32, 0.028, 8, 20), 'tealBeacon', { pos: [0, 2.44, 0], rot: [Math.PI / 2, 0, 0], label: '維生正常指示光環' });

  // STAGE 4: 4 RADIAL ATMOSPHERIC SCRUBBER TOWERS & O2 DISTRIBUTION PIPES
  b.setStage(4, '四向大氣濾淨塔與輸氣管網');
  b.addRadial(4, (i, ang, ca, sa) => {
    const sx = ca * 1.24, sz = sa * 1.24;
    b.add(makeChamferedBox(0.46, 1.85, 0.46, 0.025, 0.75), deckKey, {
      pos: [sx, 1.28, sz], rot: [0, -ang, 0], label: `大氣濾淨塔 #${i + 1}`,
    });
    b.add(makeChamferedBox(0.52, 0.14, 0.52, 0.015, 0.8), 'titaniumTrim', {
      pos: [sx, 2.26, sz], rot: [0, -ang, 0], label: `濾淨塔進氣帽 #${i + 1}`,
    });
    // Overhead curved O2 feed conduit into dome shoulder
    b.add(makePipeFromPoints([
      [sx, 2.05, sz], [ca * 0.92, 2.15, sa * 0.92], [ca * 0.62, 1.82, sa * 0.62],
    ], 0.058, 8), 'bronzePipe', { label: `高壓純氧輸入管 #${i + 1}` });
  }, { startAngle: Math.PI / 4 });

  // STAGE 5: PERIMETER O2 PRESSURE TANKS, MICRO-CRANE & TELEMETRY MAST
  b.setStage(5, '高壓儲氧球罐、微型吊臂與信標');
  [[0, 1.38], [0, -1.38], [1.38, 0], [-1.38, 0]].forEach(([px, pz], i) => {
    b.add(makeChamferedBox(0.56, 0.42, 0.34, 0.02, 0.7), 'darkChassis', {
      pos: [px, 0.58, pz], rot: [0, px !== 0 ? Math.PI / 2 : 0, 0], label: `氣密維生閘門 #${i + 1}`,
    });
    b.add(new THREE.BoxGeometry(0.28, 0.05, 0.36), 'tealBeacon', {
      pos: [px, 0.72, pz], rot: [0, px !== 0 ? Math.PI / 2 : 0, 0], label: '氣閘狀態燈條',
    });
  });
  addMicroTowerCrane(b, { x: 1.24, y: 0.38, z: 0.62, mastH: 1.22, jibLen: 0.78, rotY: -2.4, label: '微型穹頂檢修吊臂' }, palette);

  return b;
}
