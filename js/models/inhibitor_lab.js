import * as THREE from '../../vendor/three/build/three.module.js';
import { StudioBuilder, makeBeveledOctagon, makeChamferedBox, makePipeFromPoints, addMicroTowerCrane, scaleRadialUVs } from './cad_builder.js';

export const MODEL_META = {
  slug: 'inhibitor-lab',
  title: '通用生化中樞 · 2×2 抑制劑合成廠',
  footprint: '2×2 (3.30m)',
  gridCells: 2,
  stage: 5,
  coreGlowColor: '#2ee0a5',
  coreGlowPos: [0.0, 2.35, 0.0],
  note: 'Stage 5 / 5 寫實巨物重工版 · 雙聯高壓生物抑制劑反應柱、裝甲冷卻桁架、低溫分餾橋接室與微觀星點舷窗附屬塔群',
};

function addMicroTower(b, { x, y, z, w, h, d, label = '微型附屬副塔' }, palette) {
  const grp = new THREE.Group();
  grp.position.set(x, y, z);
  const deckMat = palette.microDeckHull || palette.gunmetal;
  const base = new THREE.Mesh(makeChamferedBox(w * 1.12, h * 0.24, d * 1.12, 0.012, 0.85), palette.darkChassis);
  base.position.y = h * 0.12; grp.add(base);
  const shaft = new THREE.Mesh(makeChamferedBox(w, h * 0.68, d, 0.012, 0.48), deckMat);
  shaft.position.y = h * 0.24 + h * 0.34; grp.add(shaft);
  const crown = new THREE.Mesh(makeChamferedBox(w * 0.78, h * 0.14, d * 0.78, 0.01, 0.85), palette.titaniumTrim);
  crown.position.y = h * 0.92; grp.add(crown);
  b.addGroup(grp, { label });
}

export function buildModel(palette) {
  const b = new StudioBuilder(palette);
  const serumKey = palette.bioSerum ? 'bioSerum' : 'brineLiquid';
  const deckKey = palette.microDeckHull ? 'microDeckHull' : 'gunmetal';
  const padKey = palette.urbanDeck ? 'urbanDeck' : 'darkChassis';

  // STAGE 1: HEAVY BIO-CONTAINMENT FOUNDATION & CORNER MICRO-TOWERS
  b.setStage(1, '生化圍堵基座與微觀副塔');
  b.add(makeChamferedBox(3.18, 0.24, 3.18, 0.04, 1.6), 'darkChassis', { pos: [0, 0.12, 0], label: '重裝基礎底座' });
  b.add(makeChamferedBox(2.96, 0.16, 2.96, 0.03, 1.5), padKey, { pos: [0, 0.30, 0], label: '防滲漏裝甲甲板' });
  b.add(makeBeveledOctagon(1.32, 0.22, 0.03), 'gunmetal', { pos: [0, 0.38, 0], label: '中央八角穩壓基台' });

  // 4 Armored corner clamp buttresses
  [[-1.34, -1.34], [1.34, -1.34], [-1.34, 1.34], [1.34, 1.34]].forEach(([cx, cz], i) => {
    b.add(makeChamferedBox(0.42, 0.56, 0.42, 0.025, 0.9), 'gunmetal', { pos: [cx, 0.28, cz], label: `錨定護墩 #${i + 1}` });
  });

  // 4 Tiny kilometer-scale base micro-towers around perimeter
  addMicroTower(b, { x: -1.32, y: 0.38, z: 0.48, w: 0.26, h: 0.88, d: 0.28, label: '西側檢測微塔' }, palette);
  addMicroTower(b, { x: 1.32, y: 0.38, z: -0.44, w: 0.28, h: 0.96, d: 0.26, label: '東側監控微塔' }, palette);
  addMicroTower(b, { x: -0.52, y: 0.38, z: 1.30, w: 0.24, h: 0.72, d: 0.24, label: '南側泵站微塔' }, palette);
  addMicroTower(b, { x: 0.56, y: 0.38, z: -1.30, w: 0.26, h: 0.82, d: 0.24, label: '北側低溫微塔' }, palette);

  // STAGE 2: TWIN PRESSURIZED BIO-INHIBITOR REACTION COLUMNS
  b.setStage(2, '雙聯高壓抑制劑反應柱');
  [-0.68, 0.68].forEach((tx, idx) => {
    // Pedestal ring
    b.add(makeBeveledOctagon(0.56, 0.32, 0.02), 'darkChassis', { pos: [tx, 0.56, -0.08], label: `反應柱基座 #${idx + 1}` });
    // Glowing inner serum reaction core
    const coreGeo = scaleRadialUVs(new THREE.CylinderGeometry(0.32, 0.34, 3.65, 20), 2, 3);
    b.add(coreGeo, serumKey, { pos: [tx, 2.68, -0.08], label: `抑制劑原液核心 #${idx + 1}`, anim: { type: 'pulse', speed: 1.8, amp: 0.14 } });
    // Outer translucent armored pressure glass sleeve
    const glassGeo = new THREE.CylinderGeometry(0.41, 0.42, 3.60, 20, 1, true);
    b.add(glassGeo, 'glassVessel', { pos: [tx, 2.68, -0.08], label: `耐壓視窗套筒 #${idx + 1}`, isGlass: true });

    // 5 Heavy cast-iron clamping rings wrapping each column
    for (let r = 0; r < 5; r++) {
      const ry = 1.05 + r * 0.82;
      b.add(makeBeveledOctagon(0.50, 0.14, 0.018), 'gunmetal', { pos: [tx, ry, -0.08], label: `反應柱緊固環` });
    }
    // 4 Vertical armored cage ribs per column
    b.addRadial(4, (ri, ang, ca, sa) => {
      b.add(makeChamferedBox(0.085, 3.75, 0.11, 0.012, 1.0), 'titaniumTrim', {
        pos: [tx + ca * 0.45, 2.70, -0.08 + sa * 0.45],
        rot: [0, -ang, 0],
        label: '反應柱外裝甲肋柱',
      });
    }, { startAngle: Math.PI / 4 });

    // Heavy stepped pressure dome cap
    b.add(makeBeveledOctagon(0.48, 0.34, 0.025), 'gunmetal', { pos: [tx, 4.58, -0.08], label: `頂部穩壓蓋 #${idx + 1}` });
    b.add(scaleRadialUVs(new THREE.CylinderGeometry(0.18, 0.34, 0.42, 12), 2, 1), 'titaniumTrim', { pos: [tx, 5.05, -0.08], label: `減壓閥冠 #${idx + 1}` });
  });

  // STAGE 3: CENTRAL CRYO-SYNTHESIS BRIDGE & MICRO-WINDOW LAB CITADEL
  b.setStage(3, '中央分餾合成廳與指揮堡');
  b.add(makeChamferedBox(1.24, 1.48, 1.18, 0.03, 0.9), deckKey, { pos: [0, 1.32, 0.34], label: '微觀舷窗合成主廳' });
  b.add(makeChamferedBox(1.36, 0.22, 1.26, 0.02, 1.2), 'titaniumTrim', { pos: [0, 2.12, 0.34], label: '合成廳裝甲簷頂' });

  // High-altitude cantilevered synthesis manifold bridge connecting twin columns
  b.add(makeChamferedBox(2.04, 0.46, 0.62, 0.025, 1.0), deckKey, { pos: [0, 3.36, -0.08], label: '高空分餾橋接指揮室' });
  b.add(makeChamferedBox(2.12, 0.10, 0.68, 0.015, 1.2), 'darkChassis', { pos: [0, 3.64, -0.08], label: '橋接室裝甲頂蓋' });
  b.add(makeChamferedBox(0.92, 0.56, 0.54, 0.02, 0.8), deckKey, { pos: [0, 3.96, -0.08], label: '上層分子校準艙' });
  // Recessed glowing bio-diagnostic slit
  b.add(new THREE.BoxGeometry(0.76, 0.06, 0.57), 'tealBeacon', { pos: [0, 3.98, -0.08], label: '生化診斷發光帶' });

  // STAGE 4: CRYO-COOLANT RADIATOR FINS & SERUM TRANSFER PIPING
  b.setStage(4, '冷卻散熱翼與高壓輸液管網');
  // Rear cryo-radiator fin bank (6 armored cooling blades)
  for (let i = 0; i < 6; i++) {
    const fx = -0.80 + i * 0.32;
    b.add(makeChamferedBox(0.08, 1.85, 0.68, 0.012, 1.0), 'darkChassis', { pos: [fx, 1.42, -1.04], label: `低溫散熱翼 #${i + 1}` });
  }
  b.add(makeChamferedBox(1.92, 0.18, 0.44, 0.02, 1.1), 'gunmetal', { pos: [0, 2.38, -1.04], label: '散熱總管樑' });

  // Heavy sweeping bronze-steel transfer manifolds connecting columns to main hall
  b.add(makePipeFromPoints([
    [-0.68, 4.92, -0.08], [-0.68, 5.42, -0.08], [0.0, 5.62, -0.08], [0.68, 5.42, -0.08], [0.68, 4.92, -0.08],
  ], 0.072, 10), 'bronzePipe', { label: '頂部氣相平衡迴管' });
  [-1, 1].forEach((sgn) => {
    b.add(makePipeFromPoints([
      [sgn * 0.68, 1.85, 0.34], [sgn * 1.12, 1.85, 0.34], [sgn * 1.12, 0.92, 1.08], [sgn * 0.48, 0.92, 1.08],
    ], 0.062, 10), 'bronzePipe', { label: '成品抑制劑匯流管' });
  });

  // STAGE 5: PRESSURIZED SERUM SILOS, MINIATURE CRANE & BEACONS
  b.setStage(5, '儲液罐群、微型吊臂與航標');
  [-0.74, -0.26, 0.26, 0.74].forEach((sx, i) => {
    b.add(scaleRadialUVs(new THREE.CylinderGeometry(0.16, 0.16, 0.78, 12), 2, 2), 'ceramicIvory', { pos: [sx, 0.78, 1.18], label: `成品儲罐 #${i + 1}` });
    b.add(new THREE.CylinderGeometry(0.175, 0.175, 0.06, 12), 'darkChassis', { pos: [sx, 1.16, 1.18], label: '儲罐頂法蘭' });
  });
  addMicroTowerCrane(b, { x: 1.18, y: 0.38, z: 1.02, mastH: 1.45, jibLen: 0.95, rotY: -2.2, label: '微型高空檢修塔吊' }, palette);

  return b;
}
