import * as THREE from '../../vendor/three/build/three.module.js';
import { StudioBuilder, applyWorldBoxUVs } from './cad_builder.js';

export const MODEL_META = {
  slug: 'tiny-city-hangar',
  title: '裝甲穹頂機庫區 · 1×1 拱頂裝甲機坪',
  footprint: '1×1 (1.65m)',
  gridCells: 1,
  stage: 5,
  coreGlowColor: '#e8a848',
  coreGlowPos: [0.22, 0.05, 0.18],
  note: '裝甲穹頂拓荒機庫區 · 三座低矮肋拱裝甲機庫（0.17~0.23m）＋雙座微型裝甲圓頂＋停機坪貨櫃儲槽＋外圍地堡護牆＋極密工業微縮街塊群（0.024~0.068m，零天線）',
};

function uvBox(w, h, d, tile = 0.24) {
  return applyWorldBoxUVs(new THREE.BoxGeometry(w, h, d), tile);
}

function makeSlopedWallGeo(len, h, botThick, topThick, tile = 0.45) {
  const s = new THREE.Shape();
  s.moveTo(-botThick * 0.5, 0);
  s.lineTo(botThick * 0.5, 0);
  s.lineTo(topThick * 0.5, h);
  s.lineTo(-topThick * 0.5, h);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false });
  g.translate(0, 0, -len * 0.5);
  g.computeVertexNormals();
  return applyWorldBoxUVs(g, tile);
}

function makeVaultGeo(width, length, wallH, archH, segs = 8, tile = 0.35) {
  const hw = width * 0.5;
  const s = new THREE.Shape();
  s.moveTo(-hw, 0);
  s.lineTo(hw, 0);
  s.lineTo(hw, wallH);
  for (let i = 1; i < segs; i++) {
    const a = (i / segs) * Math.PI;
    s.lineTo(Math.cos(a) * hw, wallH + Math.sin(a) * archH);
  }
  s.lineTo(-hw, wallH);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: length, bevelEnabled: false });
  g.translate(0, 0, -length * 0.5);
  g.computeVertexNormals();
  return applyWorldBoxUVs(g, tile);
}

/**
 * Model 15: Armored Vaulted Pioneer Hangar Ward (1×1 Tiny City Hangar)
 * - Footprint: 1.65m × 1.65m, Max Vaulted Hangar: 0.232m, Micro-blocks: 0.024–0.068m
 * - 3 low-profile ribbed vaulted steel hangar bays + 2 compact circular mini-domes
 * - Tarmac deck with cargo silos/containers + perimeter bunker wall
 * - Dense carpet of tiny industrial-city micro-blocks (ZERO antennas, ZERO sticks, ZERO stairs!)
 */
export function buildModel(palette) {
  const b = new StudioBuilder(palette);
  const deckKey = palette.urbanDeck ? 'urbanDeck' : 'darkChassis';
  const facKey = palette.tinyCityFacade ? 'tinyCityFacade' : (palette.microDeckHull ? 'microDeckHull' : 'gunmetal');
  const canalKey = palette.canalGlow ? 'canalGlow' : 'tealBeacon';
  const amberKey = palette.amberGlow ? 'amberGlow' : 'workLamp';
  const facMat = palette[facKey];

  // STAGE 1: ARMORED BASE DECK & TARMAC APRON
  b.setStage(1, '裝甲基板與停機坪作業甲板');
  b.add(uvBox(1.62, 0.024, 1.62, 0.85), deckKey, { pos: [0, 0.012, 0], label: '機庫區裝甲主基板' });
  b.add(uvBox(0.66, 0.008, 0.62, 0.45), 'darkChassis', { pos: [0.24, 0.028, 0.22], label: '停機坪重載作業甲板' });
  b.add(uvBox(0.58, 0.004, 0.024, 0.30), 'hazardTrim', { pos: [0.24, 0.033, -0.05], label: '停機坪北緣警戒帶' });
  b.add(uvBox(0.58, 0.004, 0.024, 0.30), 'hazardTrim', { pos: [0.24, 0.033,  0.49], label: '停機坪南緣警戒帶' });
  b.add(new THREE.BoxGeometry(0.46, 0.004, 0.014), amberKey, { pos: [0.24, 0.034, 0.22], label: '停機坪暖琥珀導引光條' });
  b.add(new THREE.BoxGeometry(0.014, 0.004, 0.42), canalKey, { pos: [0.24, 0.034, 0.22], label: '停機坪青藍中軸導引光條' });

  // STAGE 2: PERIMETER BUNKER WALL & CORNER BASTIONS
  b.setStage(2, '外圍裝甲地堡護牆與角堡');
  const bunkerGrp = new THREE.Group();
  const walls = [
    { x:  0.00, z: -0.74, len: 1.44, rotY: Math.PI / 2 },
    { x: -0.74, z:  0.00, len: 1.44, rotY: 0 },
    { x: -0.34, z:  0.74, len: 0.78, rotY: Math.PI / 2 },
    { x:  0.74, z: -0.44, len: 0.56, rotY: 0 },
  ];
  walls.forEach((w) => {
    const wm = new THREE.Mesh(makeSlopedWallGeo(w.len, 0.078, 0.11, 0.056, 0.45), palette.gunmetal);
    wm.position.set(w.x, 0.024, w.z);
    wm.rotation.y = w.rotY;
    bunkerGrp.add(wm);
    const count = Math.max(3, Math.floor(w.len / 0.16));
    for (let k = 0; k < count; k++) {
      const off = -w.len * 0.43 + k * (w.len * 0.86 / Math.max(1, count - 1));
      const rib = new THREE.Mesh(uvBox(0.122, 0.082, 0.026, 0.4), palette.darkChassis);
      if (w.rotY === 0) rib.position.set(w.x, 0.065, w.z + off);
      else { rib.position.set(w.x + off, 0.065, w.z); rib.rotation.y = Math.PI / 2; }
      bunkerGrp.add(rib);
    }
  });
  [[-0.74, -0.74], [0.74, -0.74], [-0.74, 0.74]].forEach(([bx, bz]) => {
    const bast = new THREE.Mesh(uvBox(0.14, 0.092, 0.14, 0.35), palette.darkChassis);
    bast.position.set(bx, 0.024 + 0.046, bz);
    bunkerGrp.add(bast);
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.014, 0.146), palette[amberKey]);
    slit.position.set(bx, 0.082, bz);
    slit.userData.pbrMat = slit.material;
    bunkerGrp.add(slit);
  });
  b.addGroup(bunkerGrp, { label: '裝甲地堡護牆與三向角堡' });

  // STAGE 3: 3 RIBBED VAULTED STEEL HANGAR BAYS (0.17–0.23m) & 2 COMPACT MINI-DOMES
  b.setStage(3, '三座肋拱裝甲機庫與雙微型圓頂');
  const hangarGrp = new THREE.Group();

  const buildVaultBay = ({ x, z, width, length, wallH, archH, rotY = 0, ribCount = 5, glowKey = amberKey }) => {
    const bay = new THREE.Group();
    bay.position.set(x, 0.024, z);
    bay.rotation.y = rotY;

    const shell = new THREE.Mesh(makeVaultGeo(width, length, wallH, archH, 8, 0.35), palette.gunmetal);
    bay.add(shell);

    // External heavy steel ribs arching over the vault
    for (let i = 0; i < ribCount; i++) {
      const rz = -length * 0.44 + i * (length * 0.88 / Math.max(1, ribCount - 1));
      const rib = new THREE.Mesh(makeVaultGeo(width + 0.024, 0.026, wallH, archH + 0.008, 8, 0.30), palette.darkChassis);
      rib.position.set(0, 0, rz);
      bay.add(rib);
    }

    // Recessed armored hangar blast door frame + subtle warm glow strip at front (+Z)
    const frame = new THREE.Mesh(uvBox(width * 0.72, wallH * 0.92, 0.022, 0.30), palette.darkChassis);
    frame.position.set(0, wallH * 0.46, length * 0.5 + 0.002);
    bay.add(frame);

    const doorLight = new THREE.Mesh(new THREE.BoxGeometry(width * 0.54, wallH * 0.48, 0.014), palette[glowKey]);
    doorLight.position.set(0, wallH * 0.36, length * 0.5 + 0.009);
    doorLight.userData.pbrMat = doorLight.material;
    bay.add(doorLight);

    // Rear bulkhead cap
    const rear = new THREE.Mesh(uvBox(width * 0.82, wallH * 0.90, 0.020, 0.30), palette.titaniumTrim);
    rear.position.set(0, wallH * 0.45, -length * 0.5 - 0.002);
    bay.add(rear);

    hangarGrp.add(bay);
  };

  // Hangar Bay #1 (Primary NW Vault, oriented E-W facing tarmac, max Y = 0.232m)
  buildVaultBay({ x: -0.32, z: -0.36, width: 0.34, length: 0.50, wallH: 0.085, archH: 0.115, rotY: Math.PI / 2, ribCount: 5, glowKey: amberKey });
  // Hangar Bay #2 (Secondary SW Vault, oriented E-W facing tarmac, max Y = 0.199m)
  buildVaultBay({ x: -0.30, z:  0.14, width: 0.28, length: 0.46, wallH: 0.072, archH: 0.095, rotY: Math.PI / 2, ribCount: 4, glowKey: canalKey });
  // Hangar Bay #3 (Auxiliary NE Vault, oriented N-S facing tarmac, max Y = 0.174m)
  buildVaultBay({ x:  0.38, z: -0.36, width: 0.24, length: 0.36, wallH: 0.062, archH: 0.080, rotY: 0, ribCount: 3, glowKey: amberKey });

  b.addGroup(hangarGrp, { label: '三座低矮肋拱裝甲機庫（0.17~0.23m）' });

  // Twin Compact Circular Mini-Domes
  const domeGrp = new THREE.Group();
  // Mini-Dome A (central-north junction, max Y = 0.174m)
  const d1Base = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.126, 0.046, 12), palette.gunmetal);
  d1Base.position.set(0.08, 0.024 + 0.023, -0.08); domeGrp.add(d1Base);
  const d1Ring = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.118, 0.012, 12), palette.darkChassis);
  d1Ring.position.set(0.08, 0.068, -0.08); domeGrp.add(d1Ring);
  const d1Cap = new THREE.Mesh(new THREE.SphereGeometry(0.102, 12, 7, 0, Math.PI * 2, 0, Math.PI * 0.46), palette.titaniumTrim);
  d1Cap.position.set(0.08, 0.070, -0.08); domeGrp.add(d1Cap);

  // Mini-Dome B (south-west flank, max Y = 0.134m)
  const d2Base = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.094, 0.036, 10), palette.gunmetal);
  d2Base.position.set(-0.46, 0.024 + 0.018, 0.48); domeGrp.add(d2Base);
  const d2Cap = new THREE.Mesh(new THREE.SphereGeometry(0.074, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.46), palette.ceramicIvory);
  d2Cap.position.set(-0.46, 0.060, 0.48); domeGrp.add(d2Cap);

  b.addGroup(domeGrp, { label: '雙座微型裝甲圓頂艙' });

  // STAGE 4: ULTRA-DENSE TINY INDUSTRIAL-CITY MICRO-BLOCK CARPET (0.024–0.068m!)
  b.setStage(4, '超密集工業微縮街塊群');
  let seed = 61907;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const blocksGrp = new THREE.Group();
  for (let gx = 0; gx < 12; gx++) {
    for (let gz = 0; gz < 12; gz++) {
      const mx = -0.66 + gx * 0.120 + (rnd() - 0.5) * 0.010;
      const mz = -0.66 + gz * 0.120 + (rnd() - 0.5) * 0.010;
      // Clear perimeter bunker walls
      if (mx < -0.64 || mz < -0.64) continue;
      if (mz > 0.64 && mx < 0.12) continue;
      if (mx > 0.64 && mz < -0.10) continue;
      // Clear tarmac apron
      if (mx > -0.10 && mx < 0.60 && mz > -0.10 && mz < 0.56) continue;
      // Clear 3 vaulted hangar bays
      if (Math.abs(mx + 0.32) < 0.28 && Math.abs(mz + 0.36) < 0.20) continue;
      if (Math.abs(mx + 0.30) < 0.26 && Math.abs(mz - 0.14) < 0.17) continue;
      if (Math.abs(mx - 0.38) < 0.15 && Math.abs(mz + 0.36) < 0.21) continue;
      // Clear 2 mini-domes
      if (Math.hypot(mx - 0.08, mz + 0.08) < 0.16) continue;
      if (Math.hypot(mx + 0.46, mz - 0.48) < 0.13) continue;

      const w = 0.044 + rnd() * 0.044;
      const d = 0.044 + rnd() * 0.044;
      const h = 0.024 + rnd() * 0.044; // 0.024–0.068m
      const m = new THREE.Mesh(uvBox(w, h, d, 0.16), facMat);
      m.position.set(mx, 0.024 + h * 0.5, mz);
      blocksGrp.add(m);
      if (rnd() > 0.56) {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(w * 0.58, 0.009, d * 0.58), palette.darkChassis);
        cap.position.set(mx, 0.024 + h + 0.0045, mz);
        blocksGrp.add(cap);
      }
    }
  }
  b.addGroup(blocksGrp, { label: '機庫外圍極密工業微縮街塊群' });

  // STAGE 5: CARGO SILOS, MICRO CONTAINERS & ARMORED FUEL CONDUIT
  b.setStage(5, '停機坪儲槽、貨櫃陣列與燃料管橋');
  const cargoGrp = new THREE.Group();
  // Cargo silo cluster along east tarmac flank
  [
    [0.64, 0.02], [0.64, 0.09], [0.64, 0.16],
    [0.64, 0.28], [0.64, 0.35],
  ].forEach(([sx, sz]) => {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.062, 8), palette.ceramicIvory);
    body.position.set(sx, 0.024 + 0.031, sz); cargoGrp.add(body);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.023, 0.008, 8), palette.darkChassis);
    cap.position.set(sx, 0.024 + 0.064, sz); cargoGrp.add(cap);
  });
  // Micro cargo containers neatly stacked near tarmac south-west corner
  const containerSpecs = [
    { x: 0.02, z: 0.42, mat: palette.gunmetal, y: 0.044 },
    { x: 0.02, z: 0.46, mat: palette.industrialYellow, y: 0.044 },
    { x: 0.02, z: 0.44, mat: palette.titaniumTrim, y: 0.066 },
    { x: 0.12, z: 0.44, mat: palette.gunmetal, y: 0.044 },
  ];
  containerSpecs.forEach((c) => {
    const box = new THREE.Mesh(uvBox(0.064, 0.022, 0.026, 0.18), c.mat);
    box.position.set(c.x, c.y, c.z);
    cargoGrp.add(box);
  });
  // Armored fuel/service pipe bridge linking Hangar #1 to Mini-Dome A
  const pipeBeam = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.014, 0.028), palette.gunmetal);
  pipeBeam.position.set(-0.04, 0.088, -0.22);
  pipeBeam.rotation.y = -0.52;
  cargoGrp.add(pipeBeam);
  const fuelLine = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.18, 6), palette.bronzePipe);
  fuelLine.position.set(-0.04, 0.098, -0.22);
  fuelLine.rotation.z = Math.PI / 2;
  fuelLine.rotation.y = -0.52;
  cargoGrp.add(fuelLine);

  b.addGroup(cargoGrp, { label: '停機坪儲槽、微貨櫃與裝甲管橋' });

  return b;
}
