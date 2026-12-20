import * as THREE from '../../vendor/three/build/three.module.js';
import { StudioBuilder, makeBeveledOctagon, makeChamferedBox, makePipeFromPoints, addMicroTowerCrane, scaleRadialUVs } from './cad_builder.js';

export const MODEL_META = {
  slug: 'comms-array',
  title: '深空星港中樞 · 2×2 星港通訊陣列',
  footprint: '2×2 (3.30m)',
  gridCells: 2,
  stage: 5,
  coreGlowColor: '#4ad6f5',
  coreGlowPos: [0.0, 5.40, 0.0],
  note: 'Stage 5 / 5 寫實巨物重工版 · 三聯深空拋物面雷達碟、高聳桁架訊號尖塔、青藍軌道上行光環、星港遙測停機坪與微觀副塔群',
};

function makeParabolicDishGroup(radius, depth, palette) {
  const grp = new THREE.Group();
  const pts = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const r = t * radius;
    const y = (t * t) * depth;
    pts.push(new THREE.Vector2(r, y));
  }
  const dishGeo = new THREE.LatheGeometry(pts, 24);
  dishGeo.computeVertexNormals();
  const dish = new THREE.Mesh(dishGeo, palette.ceramicIvory);
  dish.material.side = THREE.DoubleSide;
  grp.add(dish);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.032, 8, 24), palette.darkChassis);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = depth;
  grp.add(rim);

  // 3 Feed-horn tripod legs + central receiver emitter
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, radius * 0.92, 6), palette.titaniumTrim);
    leg.position.set(Math.cos(a) * radius * 0.42, depth + radius * 0.34, Math.sin(a) * radius * 0.42);
    leg.rotation.z = Math.cos(a) * 0.56;
    leg.rotation.x = -Math.sin(a) * 0.56;
    grp.add(leg);
  }
  const horn = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.032, 0.22, 10), palette.darkChassis);
  horn.position.y = depth + radius * 0.68;
  grp.add(horn);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), palette.tealBeacon);
  tip.position.y = depth + radius * 0.80; tip.userData.pbrMat = tip.material;
  grp.add(tip);
  return grp;
}

export function buildModel(palette) {
  const b = new StudioBuilder(palette);
  const deckKey = palette.microDeckHull ? 'microDeckHull' : 'gunmetal';
  const padKey = palette.urbanDeck ? 'urbanDeck' : 'darkChassis';

  // STAGE 1: STEPPED RADAR BASTION PLINTH & TELEMETRY PAD
  b.setStage(1, '星港雷達堡壘基座與甲板');
  b.add(makeChamferedBox(3.18, 0.26, 3.18, 0.04, 1.6), 'darkChassis', { pos: [0, 0.13, 0], label: '深空基座地台' });
  b.add(makeChamferedBox(2.94, 0.16, 2.94, 0.025, 1.5), padKey, { pos: [0, 0.32, 0], label: '星港遙測甲板' });
  b.add(makeBeveledOctagon(1.36, 0.72, 0.035), deckKey, { pos: [0, 0.74, -0.18], label: '八角訊號運算堡壘' });
  b.add(makeBeveledOctagon(1.42, 0.12, 0.02), 'titaniumTrim', { pos: [0, 1.14, -0.18], label: '堡壘裝甲頂緣' });

  // Front shuttle telemetry landing pad with corner lights
  b.add(makeChamferedBox(1.42, 0.14, 0.92, 0.02, 1.1), padKey, { pos: [0, 0.44, 1.02], label: '穿梭艇遙測停機坪' });
  [[-0.64, 0.62], [0.64, 0.62], [-0.64, 1.42], [0.64, 1.42]].forEach(([lx, lz]) => {
    b.add(new THREE.BoxGeometry(0.06, 0.05, 0.06), 'amberGlow', { pos: [lx, 0.53, lz], label: '停機坪導航燈' });
  });

  // STAGE 2: STEPPED OCTAGONAL RELAY TOWER CORE & 4 BUTTRESS LEGS
  b.setStage(2, '八角中繼主塔與四向扶壁');
  b.add(makeBeveledOctagon(0.84, 1.65, 0.03), deckKey, { pos: [0, 2.02, -0.18], label: '中層訊號處理塔身' });
  b.add(makeBeveledOctagon(0.56, 1.45, 0.025), 'gunmetal', { pos: [0, 3.55, -0.18], label: '高層相位陣列塔段' });
  b.addRadial(4, (i, ang, ca, sa) => {
    b.add(makeChamferedBox(0.24, 2.85, 0.42, 0.02, 1.0), 'darkChassis', {
      pos: [ca * 0.92, 1.82, -0.18 + sa * 0.92],
      rot: [0, -ang + Math.PI / 2, 0],
      label: `主塔防風扶壁 #${i + 1}`,
    });
  }, { startAngle: Math.PI / 4 });

  // STAGE 3: TRIPLE CANTILEVERED PARABOLIC DEEP-SPACE DISH ARRAY
  b.setStage(3, '三聯深空拋物面天線陣列');
  // Main colossal tilted orbital dish
  const mainDish = makeParabolicDishGroup(0.92, 0.34, palette);
  mainDish.position.set(0.0, 3.92, 0.28);
  mainDish.rotation.set(0.92, 0.18, 0.0);
  b.addGroup(mainDish, { label: '主星港深空拋物面巨碟', anim: { type: 'sway', axis: 'y', speed: 0.45, amp: 0.18 } });

  // Two flanking secondary tracking dishes
  [-1.08, 1.08].forEach((dx, i) => {
    b.add(makeChamferedBox(0.32, 0.95, 0.32, 0.02, 0.8), 'gunmetal', { pos: [dx, 1.62, 0.56], label: `副天線基柱 #${i + 1}` });
    const subDish = makeParabolicDishGroup(0.46, 0.18, palette);
    subDish.position.set(dx, 2.26, 0.62);
    subDish.rotation.set(0.84, dx < 0 ? -0.45 : 0.45, 0);
    b.addGroup(subDish, { label: `輔助追蹤雷達碟 #${i + 1}` });
  });

  // STAGE 4: TOWERING ORBITAL BROADCAST SPIRE & CYAN UPLINK HALO RINGS
  b.setStage(4, '軌道上行尖塔與青藍發射光環');
  b.add(scaleRadialUVs(new THREE.CylinderGeometry(0.18, 0.34, 2.65, 10), 2, 3), 'titaniumTrim', { pos: [0, 5.58, -0.18], label: '高空星港廣播桅塔' });
  // 4 Tapered lattice ribs around upper spire
  b.addRadial(4, (i, ang, ca, sa) => {
    b.add(new THREE.BoxGeometry(0.045, 2.55, 0.055), 'darkChassis', { pos: [ca * 0.26, 5.52, -0.18 + sa * 0.26], rot: [0, -ang, 0], label: '尖塔桁架骨肋' });
  });
  // 3 Stacked glowing cyan orbital uplink rings
  [[4.75, 0.56], [5.45, 0.44], [6.15, 0.32]].forEach(([hy, hr], i) => {
    b.add(new THREE.TorusGeometry(hr, 0.036, 8, 24), 'tealBeacon', { pos: [0, hy, -0.18], rot: [Math.PI / 2, 0, 0], label: `軌道上行光環 #${i + 1}` });
  });
  // Armored upper cap on broadcast mast (clean brutalist crown, no thin lollipop needle)
  b.add(makeBeveledOctagon(0.28, 0.26, 0.015), 'darkChassis', { pos: [0, 6.96, -0.18], label: '頂部訊號發射裝甲冠' });

  // STAGE 5: WAVEGUIDE CONDUITS, BASE MICRO-TOWERS & MINIATURE CRANE
  b.setStage(5, '波導管線、微觀副塔與檢修吊臂');
  [-1, 1].forEach((s) => {
    b.add(makePipeFromPoints([
      [s * 1.08, 1.45, 0.56], [s * 1.08, 0.72, 0.56], [s * 0.85, 0.72, -0.18],
    ], 0.052, 8), 'bronzePipe', { label: '高頻訊號波導管' });
    b.add(makeChamferedBox(0.28, 0.82, 0.28, 0.015, 0.6), deckKey, { pos: [s * 1.24, 0.80, -1.16], label: '外圍機房微塔' });
  });
  addMicroTowerCrane(b, { x: 1.24, y: 0.40, z: -0.25, mastH: 1.65, jibLen: 0.92, rotY: 2.6, label: '微型高空檢修塔吊' }, palette);

  return b;
}
