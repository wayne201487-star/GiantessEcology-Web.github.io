import * as THREE from '../../vendor/three/build/three.module.js';
import { StudioBuilder, makeBeveledOctagon, makeChamferedBox, makePipeFromPoints, addMegaSmokestack, addMicroTowerCrane, scaleRadialUVs } from './cad_builder.js';

export const MODEL_META = {
  slug: 'heavy-armory',
  title: '通用軍備中樞 · 2×2 重工軍工廠',
  footprint: '2×2 (3.30m)',
  gridCells: 2,
  stage: 5,
  coreGlowColor: '#a25ee8',
  coreGlowPos: [0.0, 2.15, 0.15],
  note: 'Stage 5 / 5 寫實巨物重工版 · 斜裝甲彈藥堡壘廳、巨型龍門校砲橋吊、磁軌試射砲管架、紫能電容核與雙聯重金屬煙囪',
};

function addMicroTower(b, { x, y, z, w, h, d, label = '微型附屬副塔' }, palette) {
  const grp = new THREE.Group();
  grp.position.set(x, y, z);
  const base = new THREE.Mesh(makeChamferedBox(w * 1.12, h * 0.24, d * 1.12, 0.012, 0.85), palette.darkChassis);
  base.position.y = h * 0.12; grp.add(base);
  const shaft = new THREE.Mesh(makeChamferedBox(w, h * 0.66, d, 0.012, 0.48), palette.microDeckViolet || palette.microDeckHull);
  shaft.position.y = h * 0.24 + h * 0.33; grp.add(shaft);
  const crown = new THREE.Mesh(makeChamferedBox(w * 0.78, h * 0.14, d * 0.78, 0.01, 0.85), palette.titaniumTrim);
  crown.position.y = h * 0.90; grp.add(crown);
  b.addGroup(grp, { label });
}

export function buildModel(palette) {
  const b = new StudioBuilder(palette);
  const deckKey = palette.microDeckViolet || palette.microDeckHull ? 'microDeckViolet' : 'gunmetal';
  const padKey = palette.urbanDeck ? 'urbanDeck' : 'darkChassis';

  // STAGE 1: BLAST-PROOF ORDNANCE FOUNDATION & AMMO BUNKER WALLS
  b.setStage(1, '防爆裝甲基座與外圍微塔');
  b.add(makeChamferedBox(3.22, 0.28, 3.22, 0.04, 1.6), 'darkChassis', { pos: [0, 0.14, 0], label: '防爆重裝基礎台' });
  b.add(makeChamferedBox(2.98, 0.14, 2.98, 0.025, 1.5), padKey, { pos: [0, 0.34, 0], label: '重型軍備甲板' });

  // Heavy sloped side blast shields
  [-1.28, 1.28].forEach((sx, i) => {
    b.add(makeChamferedBox(0.38, 1.42, 2.48, 0.03, 1.1), 'gunmetal', { pos: [sx, 1.06, -0.06], label: `側翼防爆裝甲牆 #${i + 1}` });
    for (let r = -2; r <= 2; r++) {
      b.add(makeChamferedBox(0.46, 1.52, 0.16, 0.015, 0.8), 'darkChassis', { pos: [sx, 1.08, -0.06 + r * 0.52], label: '防爆牆扶壁肋' });
    }
  });

  // 4 Tiny perimeter micro-towers
  addMicroTower(b, { x: -1.30, y: 0.40, z: 1.28, w: 0.28, h: 0.92, d: 0.28, label: '西南彈藥檢核微塔' }, palette);
  addMicroTower(b, { x: 1.30, y: 0.40, z: 1.28, w: 0.26, h: 0.84, d: 0.26, label: '東南裝載微塔' }, palette);
  addMicroTower(b, { x: -1.32, y: 0.40, z: -1.32, w: 0.26, h: 0.98, d: 0.26, label: '西北測試監控微塔' }, palette);
  addMicroTower(b, { x: 1.32, y: 0.40, z: -1.32, w: 0.28, h: 0.90, d: 0.28, label: '東北能源調度微塔' }, palette);

  // STAGE 2: ARMORED ORDNANCE ASSEMBLY HALL & VIOLET CAPACITOR CORE
  b.setStage(2, '軍工裝配主廳與紫能電容核');
  b.add(makeChamferedBox(2.12, 1.72, 1.78, 0.04, 0.95), deckKey, { pos: [0, 1.24, -0.34], label: '重工軍備裝配主廳' });
  b.add(makeChamferedBox(2.26, 0.24, 1.88, 0.025, 1.2), 'titaniumTrim', { pos: [0, 2.20, -0.34], label: '裝配廳裝甲頂冠' });

  // Recessed armored violet capacitor core vault on upper deck
  b.add(makeBeveledOctagon(0.68, 0.44, 0.025), 'darkChassis', { pos: [0, 2.52, -0.34], label: '高能電容裝甲井' });
  b.add(scaleRadialUVs(new THREE.CylinderGeometry(0.42, 0.46, 0.86, 16), 2, 2), 'pheromoneViolet', { pos: [0, 2.86, -0.34], label: '紫能磁軌電容核心', anim: { type: 'pulse', speed: 2.2, amp: 0.16 } });
  b.add(new THREE.TorusGeometry(0.54, 0.048, 8, 24), 'titaniumTrim', { pos: [0, 2.94, -0.34], rot: [Math.PI / 2, 0, 0], label: '磁束約束線圈環' });
  b.add(new THREE.TorusGeometry(0.50, 0.042, 8, 24), 'titaniumTrim', { pos: [0, 2.66, -0.34], rot: [Math.PI / 2, 0, 0], label: '磁束約束線圈環' });

  // STAGE 3: GIGANTIC OVERHEAD ORDNANCE GANTRY & TEST RAIL-BARREL RIG
  b.setStage(3, '巨型龍門吊架與磁軌試射砲管');
  // Twin vertical gantry pylons straddling front test bay
  [-0.96, 0.96].forEach((gx, i) => {
    b.add(makeChamferedBox(0.28, 3.25, 0.42, 0.02, 1.0), 'gunmetal', { pos: [gx, 2.02, 0.78], label: `龍門巨柱 #${i + 1}` });
    b.add(makeChamferedBox(0.34, 0.22, 0.50, 0.015, 1.0), 'titaniumTrim', { pos: [gx, 3.72, 0.78], label: `龍門頂枕 #${i + 1}` });
  });
  // Twin heavy overhead bridge girders
  b.add(makeChamferedBox(2.44, 0.34, 0.46, 0.025, 1.2), 'darkChassis', { pos: [0, 3.92, 0.78], label: '重型龍門橋樑' });
  b.add(makeChamferedBox(2.50, 0.10, 0.52, 0.015, 1.2), 'hazardTrim', { pos: [0, 3.74, 0.78], label: '龍門警示橫梁' });
  // Hoist carriage
  b.add(makeChamferedBox(0.56, 0.28, 0.56, 0.02, 0.9), 'gunmetal', { pos: [0, 3.60, 0.78], label: '砲管吊裝滑車' });

  // Massive elevated test railgun barrel cradle angled skyward!
  const barrelGrp = new THREE.Group();
  barrelGrp.position.set(0, 2.05, 0.62);
  barrelGrp.rotation.x = -0.42;
  const breech = new THREE.Mesh(makeChamferedBox(0.64, 0.56, 0.96, 0.025, 0.9), palette.gunmetal);
  barrelGrp.add(breech);
  [-0.14, 0.14].forEach((bx) => {
    const rail = new THREE.Mesh(makeChamferedBox(0.14, 0.18, 2.55, 0.015, 1.1), palette.titaniumTrim);
    rail.position.set(bx, 0.04, 1.28); barrelGrp.add(rail);
    const coil = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 2.30), palette.pheromoneViolet);
    coil.position.set(bx * 0.35, 0.04, 1.25); coil.userData.pbrMat = coil.material; barrelGrp.add(coil);
  });
  for (let c = 0; c < 4; c++) {
    const collar = new THREE.Mesh(makeChamferedBox(0.46, 0.30, 0.14, 0.012, 0.8), palette.darkChassis);
    collar.position.set(0, 0.04, 0.65 + c * 0.52); barrelGrp.add(collar);
  }
  b.addGroup(barrelGrp, { label: '試射型雙軌磁能砲管總成' });

  // STAGE 4: TWIN HEAVY METAL INDUSTRIAL SMOKESTACKS & EXHAUST DUCTS
  b.setStage(4, '雙聯重金屬工業煙囪與排熱管');
  addMegaSmokestack(b, { x: -0.78, y: 2.30, z: -1.16, h: 3.85, baseR: 0.28, topR: 0.20, label: '西側重型鑄造煙囪' }, palette);
  addMegaSmokestack(b, { x: 0.78, y: 2.30, z: -1.16, h: 3.45, baseR: 0.26, topR: 0.19, label: '東側重型鑄造煙囪' }, palette);
  [-1, 1].forEach((s) => {
    b.add(makePipeFromPoints([
      [s * 0.52, 2.86, -0.34], [s * 0.96, 2.86, -0.34], [s * 0.96, 1.80, -1.16], [s * 0.78, 1.80, -1.16],
    ], 0.075, 10), 'bronzePipe', { label: '高壓冷卻導管' });
  });

  // STAGE 5: ARMORED MUNITIONS SILOS, COMMAND SPIRE & MINIATURE CRANE
  b.setStage(5, '彈藥儲筒、校準指揮塔與吊臂');
  [-0.56, 0.56].forEach((sx, i) => {
    b.add(scaleRadialUVs(new THREE.CylinderGeometry(0.24, 0.26, 1.05, 12), 2, 2), 'gunmetal', { pos: [sx, 0.92, 1.18], label: `重型彈藥儲筒 #${i + 1}` });
    b.add(makeBeveledOctagon(0.27, 0.10, 0.012), 'titaniumTrim', { pos: [sx, 1.48, 1.18], label: '彈藥儲筒防爆蓋' });
  });
  b.add(makeChamferedBox(0.68, 1.15, 0.58, 0.02, 0.75), deckKey, { pos: [0, 3.88, -0.34], label: '火控研發指揮堡' });
  addMicroTowerCrane(b, { x: -1.18, y: 1.78, z: 0.12, mastH: 1.25, jibLen: 0.88, rotY: 0.65, label: '微型裝配塔吊' }, palette);

  return b;
}
