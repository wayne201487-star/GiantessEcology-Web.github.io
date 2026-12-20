import * as THREE from '../../vendor/three/build/three.module.js';
import { StudioBuilder, makeBeveledOctagon, makeChamferedBox, addMicroTowerCrane, scaleRadialUVs } from './cad_builder.js';

export const MODEL_META = {
  slug: 'defense-turret',
  title: '要塞防禦陣地 · 2×2 重型軌道防禦砲台',
  footprint: '2×2 (3.30m)',
  gridCells: 2,
  stage: 5,
  coreGlowColor: '#ff963c',
  coreGlowPos: [0.0, 2.55, 0.35],
  note: 'Stage 5 / 5 寫實巨物重工版（face/CITY 雙聯巨砲概念）· 八角斜裝甲砲座堡壘、徑向制退扶壁、低矮多面裝甲砲塔與雙聯重型磁軌砲管',
};

export function buildModel(palette) {
  const b = new StudioBuilder(palette);
  const deckKey = palette.microDeckHull ? 'microDeckHull' : 'gunmetal';
  const padKey = palette.urbanDeck ? 'urbanDeck' : 'darkChassis';

  // STAGE 1: HEAVY OCTAGONAL ARMORED BARBETTE FOUNDATION & RADIAL RECOIL RIBS
  b.setStage(1, '八角防爆砲座與制退扶壁');
  b.add(makeChamferedBox(3.22, 0.28, 3.22, 0.04, 1.6), 'darkChassis', { pos: [0, 0.14, 0], label: '要塞抗衝擊地台' });
  b.add(makeChamferedBox(2.96, 0.14, 2.96, 0.025, 1.5), padKey, { pos: [0, 0.34, 0], label: '砲座裝甲甲板' });

  // Massive stepped octagonal sloped bunker barbette
  b.add(makeBeveledOctagon(1.42, 0.88, 0.045), deckKey, { pos: [0, 0.82, 0], label: '底層裝甲彈藥堡壘' });
  b.add(makeBeveledOctagon(1.22, 0.56, 0.035), 'gunmetal', { pos: [0, 1.52, 0], label: '中層旋轉承重砲座' });

  // 8 Massive radial recoil shock-absorber buttresses anchoring barbette to deck
  b.addRadial(8, (i, ang, ca, sa) => {
    b.add(makeChamferedBox(0.24, 1.18, 0.54, 0.02, 0.9), 'darkChassis', {
      pos: [ca * 1.24, 0.92, sa * 1.24],
      rot: [0, -ang + Math.PI / 2, 0],
      label: `徑向制退扶壁 #${i + 1}`,
    });
  }, { startAngle: Math.PI / 8 });

  // STAGE 2: SLEWING RING GEAR & ARMORED AMMO FEED DRUMS
  b.setStage(2, '重型旋轉齒環與彈藥鼓');
  b.add(scaleRadialUVs(new THREE.CylinderGeometry(1.06, 1.14, 0.24, 24), 4, 1), 'titaniumTrim', { pos: [0, 1.92, 0], label: '重型液壓旋轉齒環' });
  b.add(new THREE.TorusGeometry(1.09, 0.045, 8, 32), 'darkChassis', { pos: [0, 1.92, 0], rot: [Math.PI / 2, 0, 0], label: '齒環護箍' });

  // 4 Tiny corner fire-control micro-towers to establish kilometer-scale gigantism!
  [[-1.32, -1.32], [1.32, -1.32], [-1.32, 1.32], [1.32, 1.32]].forEach(([cx, cz], i) => {
    b.add(makeChamferedBox(0.32, 0.68, 0.32, 0.015, 0.6), deckKey, { pos: [cx, 0.74, cz], label: `角落火控微堡 #${i + 1}` });
    b.add(new THREE.BoxGeometry(0.05, 0.05, 0.05), 'amberGlow', { pos: [cx, 1.11, cz], label: '警戒燈' });
  });

  // STAGE 3: LOW-SLUNG FACETED ARMORED GUNHOUSE (ROTATING ASSEMBLY)
  b.setStage(3, '重裝多面體砲塔主艙');
  const turretGrp = new THREE.Group();
  turretGrp.position.set(0, 2.04, 0);

  // Main heavy beveled armored turret hull
  const hullMain = new THREE.Mesh(makeChamferedBox(1.96, 0.92, 2.24, 0.08, 1.1), palette.gunmetal);
  hullMain.position.set(0, 0.48, -0.14);
  turretGrp.add(hullMain);

  // Side sloped reactive armor cheeks
  [-1.02, 1.02].forEach((sx) => {
    const cheek = new THREE.Mesh(makeChamferedBox(0.36, 0.72, 1.86, 0.04, 1.0), palette.darkChassis);
    cheek.position.set(sx, 0.44, -0.18);
    cheek.rotation.z = sx < 0 ? -0.22 : 0.22;
    turretGrp.add(cheek);
  });

  // Rear armored counterweight & cooling exhaust bustle
  const bustle = new THREE.Mesh(makeChamferedBox(1.62, 0.76, 0.74, 0.05, 0.9), palette.microDeckHull || palette.gunmetal);
  bustle.position.set(0, 0.52, -1.42);
  turretGrp.add(bustle);
  [-0.48, 0.48].forEach((ex) => {
    const vent = new THREE.Mesh(makeChamferedBox(0.36, 0.42, 0.16, 0.015, 0.7), palette.furnaceGrate || palette.darkChassis);
    vent.position.set(ex, 0.52, -1.80); vent.userData.pbrMat = vent.material;
    turretGrp.add(vent);
  });

  // Top armored cupola & optical rangefinder block
  const roofCap = new THREE.Mesh(makeChamferedBox(1.36, 0.24, 1.48, 0.04, 1.0), palette.titaniumTrim);
  roofCap.position.set(0, 1.02, -0.22);
  turretGrp.add(roofCap);

  // STAGE 4: TWIN COLOSSAL RIBBED HYPER-VELOCITY RAILGUN BARRELS
  const gunPivot = new THREE.Group();
  gunPivot.position.set(0, 0.56, 0.76);
  gunPivot.rotation.x = -0.34; // Menacing skyward elevation!

  // Heavy armored gun mantlet
  const mantlet = new THREE.Mesh(makeChamferedBox(1.48, 0.64, 0.56, 0.04, 0.9), palette.darkChassis);
  gunPivot.add(mantlet);

  [-0.42, 0.42].forEach((bx) => {
    // Heavy breech jacket
    const jacket = new THREE.Mesh(makeChamferedBox(0.38, 0.44, 1.18, 0.03, 0.9), palette.gunmetal);
    jacket.position.set(bx, 0, 0.64);
    gunPivot.add(jacket);

    // Main rifled/ribbed heavy barrel tube
    const barrel = new THREE.Mesh(scaleRadialUVs(new THREE.CylinderGeometry(0.145, 0.185, 2.75, 14), 2, 4), palette.titaniumTrim);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(bx, 0.02, 2.10);
    gunPivot.add(barrel);

    // Twin hydraulic recoil recuperator cylinders under each barrel
    const rec = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1.45, 10), palette.bronzePipe);
    rec.rotation.x = Math.PI / 2;
    rec.position.set(bx, -0.19, 1.12);
    gunPivot.add(rec);

    // 4 Cooling & electromagnetic accelerator collars along barrel
    for (let k = 0; k < 4; k++) {
      const col = new THREE.Mesh(makeChamferedBox(0.32, 0.34, 0.14, 0.015, 0.7), palette.darkChassis);
      col.position.set(bx, 0.02, 1.28 + k * 0.48);
      gunPivot.add(col);
    }
    // Recessed glowing rail-charge strip along top of barrel
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.04, 2.05), palette.tealBeacon);
    strip.position.set(bx, 0.18, 2.05); strip.userData.pbrMat = strip.material;
    gunPivot.add(strip);

    // Brutalist slotted muzzle brake
    const muzzle = new THREE.Mesh(makeChamferedBox(0.34, 0.34, 0.44, 0.02, 0.8), palette.darkChassis);
    muzzle.position.set(bx, 0.02, 3.48);
    gunPivot.add(muzzle);
  });
  turretGrp.add(gunPivot);

  // Fire-control radar block on turret roof
  const rMast = new THREE.Mesh(makeChamferedBox(0.32, 0.44, 0.32, 0.02, 0.8), palette.darkChassis);
  rMast.position.set(-0.46, 1.30, -0.68);
  turretGrp.add(rMast);
  const rBar = new THREE.Mesh(makeChamferedBox(0.76, 0.14, 0.14, 0.015, 0.8), palette.titaniumTrim);
  rBar.position.set(-0.46, 1.56, -0.68);
  turretGrp.add(rBar);

  b.setStage(4, '雙聯超高速磁軌巨砲與火控雷達');
  b.addGroup(turretGrp, { label: '雙聯重型防禦砲塔總成', anim: { type: 'sway', axis: 'y', speed: 0.35, amp: 0.26 } });

  // STAGE 5: PERIMETER BLAST SHIELDS & MINIATURE RELOAD CRANE
  b.setStage(5, '裝甲彈藥通道與微型補彈吊臂');
  b.add(makeChamferedBox(1.24, 0.32, 0.42, 0.02, 1.0), 'hazardTrim', { pos: [0, 0.56, -1.34], label: '後方裝甲彈藥補給口' });
  addMicroTowerCrane(b, { x: 1.28, y: 0.40, z: -0.18, mastH: 1.38, jibLen: 0.85, rotY: 2.9, label: '微型砲管檢修吊臂' }, palette);

  return b;
}
