import * as THREE from '../../vendor/three/build/three.module.js';
import { StudioBuilder, applyWorldBoxUVs, scaleRadialUVs } from './cad_builder.js';

export const MODEL_META = {
  slug: 'player-starship-gothic',
  title: '18 主角哥德巡洋艦 · 模組化原型',
  footprint: '巡洋艦 (12.0m)',
  stage: 5,
  isSpaceship: true,
  modular: true,
  coreGlowColor: '#e8a848',
  coreGlowPos: [0.0, -1.65, -0.25],
  note: '哥德重工低模模組化玩家巡洋艦 · 貼圖驅動裝甲微窗／腹面採礦盤／6大可升級外部模組 (Lv.0~Lv.3)',
  moduleDefs: [
    { id: 'salvo',     label: '全彈齊射電容',     max: 3 },
    { id: 'armor',     label: '複合裝甲與偏導護盾', max: 3 },
    { id: 'mining',    label: '高壓採礦聚焦陣列',   max: 3 },
    { id: 'dash',      label: '微觀閃避推進核心',   max: 3 },
    { id: 'inhibitor', label: '神經抑制劑穩定艙',   max: 3 },
    { id: 'cargo',     label: '倉儲擴建模組',       max: 3 },
  ],
};

// ==================== 1. BESPOKE SHIP PBR TEXTURES (SOBEL NORMAL + WARM WINDOW EMISSIVE) ====================
const _shipTexLoader = new THREE.TextureLoader();
let _cachedShipMats = null;

function loadShipPbrSet(relPath, {
  repeat = 1.0,
  normalStrength = 2.6,
  makeEmissive = false,
  clampEdge = false,
} = {}) {
  if (typeof document === 'undefined') {
    return { map: null, normalMap: null, emissiveMap: null };
  }
  const url = new URL(relPath, import.meta.url).href;
  const wrap = clampEdge ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  const setupTex = (t, isSRGB) => {
    t.wrapS = wrap;
    t.wrapT = wrap;
    t.repeat.set(repeat, repeat);
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.anisotropy = 8;
    if (isSRGB) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };

  const nCanvas = document.createElement('canvas');
  nCanvas.width = nCanvas.height = 4;
  const ng0 = nCanvas.getContext('2d');
  ng0.fillStyle = 'rgb(128,128,255)';
  ng0.fillRect(0, 0, 4, 4);
  const normalMap = setupTex(new THREE.CanvasTexture(nCanvas), false);

  let emissiveMap = null;
  let eCanvas = null;
  if (makeEmissive) {
    eCanvas = document.createElement('canvas');
    eCanvas.width = eCanvas.height = 4;
    eCanvas.getContext('2d').fillRect(0, 0, 4, 4);
    emissiveMap = setupTex(new THREE.CanvasTexture(eCanvas), true);
  }

  const map = setupTex(_shipTexLoader.load(url, (loadedTex) => {
    const img = loadedTex.image;
    if (!img) return;
    const S = 512;
    const srcC = document.createElement('canvas');
    srcC.width = srcC.height = S;
    const sg = srcC.getContext('2d');
    sg.drawImage(img, 0, 0, S, S);
    const src = sg.getImageData(0, 0, S, S).data;
    const lum = new Float32Array(S * S);
    for (let i = 0; i < S * S; i++) {
      const o = i * 4;
      lum[i] = (src[o] * 0.299 + src[o + 1] * 0.587 + src[o + 2] * 0.114) / 255.0;
    }

    // Toroidal / clamped Sobel normal map aligned pixel-for-pixel with armor seams & arches
    nCanvas.width = nCanvas.height = S;
    const ng = nCanvas.getContext('2d');
    const nImg = ng.createImageData(S, S);
    const nd = nImg.data;
    for (let y = 0; y < S; y++) {
      const ym = clampEdge ? Math.max(0, y - 1) : (y - 1 + S) % S;
      const yp = clampEdge ? Math.min(S - 1, y + 1) : (y + 1) % S;
      for (let x = 0; x < S; x++) {
        const xm = clampEdge ? Math.max(0, x - 1) : (x - 1 + S) % S;
        const xp = clampEdge ? Math.min(S - 1, x + 1) : (x + 1) % S;
        const gx = (lum[y * S + xp] - lum[y * S + xm]) * normalStrength;
        const gy = (lum[yp * S + x] - lum[ym * S + x]) * normalStrength;
        const inv = 1.0 / Math.sqrt(gx * gx + gy * gy + 1.0);
        const o = (y * S + x) * 4;
        nd[o]     = Math.max(0, Math.min(255, Math.round((-gx * inv * 0.5 + 0.5) * 255)));
        nd[o + 1] = Math.max(0, Math.min(255, Math.round((-gy * inv * 0.5 + 0.5) * 255)));
        nd[o + 2] = Math.max(0, Math.min(255, Math.round((inv * 0.5 + 0.5) * 255)));
        nd[o + 3] = 255;
      }
    }
    ng.putImageData(nImg, 0, 0);
    normalMap.needsUpdate = true;

    // Warm amber pinpoint porthole window extraction from hull texture
    if (makeEmissive && eCanvas) {
      eCanvas.width = eCanvas.height = S;
      const eg = eCanvas.getContext('2d');
      const eImg = eg.createImageData(S, S);
      const ed = eImg.data;
      for (let i = 0; i < S * S; i++) {
        const o = i * 4;
        const r = src[o] / 255, g = src[o + 1] / 255, b = src[o + 2] / 255;
        const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
        const sat = mx - mn;
        const warmBias = r > b ? 1.0 : 0.35;
        const m = Math.max(0, Math.min(1, (mx - 0.50) * 4.0))
                * Math.max(0, Math.min(1, (sat - 0.08) * 5.0 + (mx - 0.78) * 3.0))
                * warmBias;
        ed[o]     = Math.min(255, Math.round(r * m * 410));
        ed[o + 1] = Math.min(255, Math.round(g * m * 360));
        ed[o + 2] = Math.min(255, Math.round(b * m * 240));
        ed[o + 3] = 255;
      }
      eg.putImageData(eImg, 0, 0);
      emissiveMap.needsUpdate = true;
    }
  }), true);

  return { map, normalMap, emissiveMap };
}

function getShipMaterials(palette) {
  if (_cachedShipMats) return _cachedShipMats;

  const hullSet  = loadShipPbrSet('../../assets/textures_shared/tex_ship_gothic_hull.webp',    { repeat: 1.0, normalStrength: 2.9, makeEmissive: true });
  const dishSet  = loadShipPbrSet('../../assets/textures_shared/tex_ship_collector_dish.webp', { repeat: 1.0, normalStrength: 2.8, clampEdge: true });
  const cargoSet = loadShipPbrSet('../../assets/textures_shared/tex_ship_modules_atlas.webp',  { repeat: 1.0, normalStrength: 2.6, makeEmissive: false });

  const gothicHull = new THREE.MeshStandardMaterial({
    map: hullSet.map,
    normalMap: hullSet.normalMap,
    normalScale: new THREE.Vector2(1.45, 1.45),
    emissiveMap: hullSet.emissiveMap,
    emissive: new THREE.Color('#ffcf84'),
    emissiveIntensity: 1.45,
    color: 0xc8c0b4,
    roughness: 0.66,
    metalness: 0.52,
    envMapIntensity: 0.90,
  });

  const darkIron = new THREE.MeshStandardMaterial({
    map: hullSet.map,
    normalMap: hullSet.normalMap,
    normalScale: new THREE.Vector2(1.55, 1.55),
    color: 0x6f6c68,
    roughness: 0.72,
    metalness: 0.58,
    envMapIntensity: 0.85,
    side: THREE.DoubleSide,
  });

  const agedBrass = new THREE.MeshStandardMaterial({
    map: hullSet.map,
    normalMap: hullSet.normalMap,
    normalScale: new THREE.Vector2(1.20, 1.20),
    color: 0xb79a72,
    roughness: 0.54,
    metalness: 0.66,
    envMapIntensity: 1.05,
  });

  const armorSteel = new THREE.MeshStandardMaterial({
    map: hullSet.map,
    normalMap: hullSet.normalMap,
    normalScale: new THREE.Vector2(1.40, 1.40),
    color: 0x9b9892,
    roughness: 0.60,
    metalness: 0.62,
    envMapIntensity: 0.95,
  });

  const collectorDish = new THREE.MeshStandardMaterial({
    map: dishSet.map,
    normalMap: dishSet.normalMap,
    normalScale: new THREE.Vector2(1.50, 1.50),
    color: 0xc8bca6,
    roughness: 0.58,
    metalness: 0.56,
    envMapIntensity: 0.95,
    side: THREE.DoubleSide,
  });

  const cargoAtlas = new THREE.MeshStandardMaterial({
    map: cargoSet.map,
    normalMap: cargoSet.normalMap,
    normalScale: new THREE.Vector2(1.35, 1.35),
    color: 0xd8c69e,
    roughness: 0.62,
    metalness: 0.44,
    envMapIntensity: 0.88,
  });

  const mkGlow = (hex, emiHex, intensity, { transparent = false, opacity = 1, additive = false } = {}) => {
    if (additive) {
      return new THREE.MeshBasicMaterial({
        color: new THREE.Color(emiHex),
        transparent: true,
        opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
    }
    return new THREE.MeshStandardMaterial({
      color: new THREE.Color(hex),
      emissive: new THREE.Color(emiHex),
      emissiveIntensity: intensity,
      roughness: 0.22,
      metalness: 0.15,
      transparent,
      opacity,
    });
  };

  _cachedShipMats = {
    gothicHull,
    darkIron,
    agedBrass,
    armorSteel,
    collectorDish,
    cargoAtlas,
    warmWindow:   mkGlow('#f5d08a', '#e89e3c', 1.75),
    // Salvo capacitor progression: dark amber -> bright gold -> cyan plasma
    salvoLv1:     mkGlow('#b56224', '#a84e14', 1.25),
    salvoLv2:     mkGlow('#f7cc5c', '#eba021', 1.85),
    salvoLv3:     mkGlow('#9cf5ff', '#32d9ff', 2.40),
    // Armor deflector shield glow lines (Lv.2 / Lv.3)
    shieldLv2:    mkGlow('#5cdbd2', '#28b8b0', 1.55),
    shieldLv3:    mkGlow('#9efff6', '#3ef2e4', 2.30),
    // Mining collector focus rings & golden aperture core
    miningLv1:    mkGlow('#d99848', '#bf7220', 1.35),
    miningLv2:    mkGlow('#f7cb60', '#e8a224', 1.95),
    miningLv3:    mkGlow('#fff0a8', '#ffca42', 2.65),
    miningBeam:   mkGlow('#ffe088', '#ffd262', 1.0, { additive: true, opacity: 0.22 }),
    // Dash thruster cores: dull pilot -> warm boost -> cyan -> ion cyan-white
    dashLv0:      mkGlow('#6e3a20', '#5c2810', 0.65),
    dashLv1:      mkGlow('#e69d50', '#d97224', 1.55),
    dashLv2:      mkGlow('#74e8ff', '#2ac6f0', 2.15),
    dashLv3:      mkGlow('#e0fcff', '#8af2ff', 2.85),
    dashPlume:    mkGlow('#9cf4ff', '#62e2ff', 1.0, { additive: true, opacity: 0.28 }),
    // Inhibitor stabilizer canisters: soft teal -> vivid emerald
    inhibLv1:     mkGlow('#5ac2b8', '#2c968d', 1.45),
    inhibLv2:     mkGlow('#4ce8ac', '#1ec982', 2.00),
    inhibLv3:     mkGlow('#8affb5', '#2eff78', 2.60),
    // Fallback references
    clayMat:      palette ? palette.clayMat : null,
    clayGlassMat: palette ? palette.clayGlassMat : null,
  };
  return _cachedShipMats;
}

// ==================== 2. LOW-POLY GEOMETRY HELPERS ====================
function uvBox(w, h, d, tile = 2.0) {
  return applyWorldBoxUVs(new THREE.BoxGeometry(w, h, d), tile);
}

function extrudeProfileYZ(pts, widthX, { bevel = 0.0, tile = 2.2 } = {}) {
  // pts: array of [z, y] in ship side-profile space; extruded symmetrically along X
  const shape = new THREE.Shape();
  for (let i = 0; i < pts.length; i++) {
    if (i === 0) shape.moveTo(pts[i][0], pts[i][1]);
    else shape.lineTo(pts[i][0], pts[i][1]);
  }
  shape.closePath();
  const depth = Math.max(0.04, widthX - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 1,
    curveSegments: 4,
  });
  // ExtrudeGeometry builds shape in XY and extrudes along +Z.
  // Rotate +90° around Y so shape X -> -Z? Wait:
  // rotateY(-PI/2): (x, y, z) -> (-z, y, x). Then shape.x maps to +Z, shape.y maps to +Y, extrude +Z maps to -X!
  geo.rotateY(-Math.PI / 2);
  geo.translate(depth * 0.5, 0, 0);
  geo.computeVertexNormals();
  return applyWorldBoxUVs(geo, tile);
}

function extrudeCrossSectionXY(pts, lengthZ, { bevel = 0.0, tile = 2.2 } = {}) {
  // pts: [x, y] cross-section extruded along Z centered at 0
  const shape = new THREE.Shape();
  for (let i = 0; i < pts.length; i++) {
    if (i === 0) shape.moveTo(pts[i][0], pts[i][1]);
    else shape.lineTo(pts[i][0], pts[i][1]);
  }
  shape.closePath();
  const depth = Math.max(0.04, lengthZ - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 1,
    curveSegments: 4,
  });
  geo.translate(0, 0, -depth * 0.5);
  geo.computeVertexNormals();
  return applyWorldBoxUVs(geo, tile);
}

function makePlanarDiskGeo(radius, depth, radialSegs = 16) {
  // Shallow inverted saucer/dish whose circular face has centered [0..1, 0..1] planar UVs
  // matching tex_ship_collector_dish.jpg! (6 pts x 16 segs = 160 tris)
  const pts = [
    new THREE.Vector2(0.001, -depth * 0.54),
    new THREE.Vector2(radius * 0.48, -depth * 0.40),
    new THREE.Vector2(radius * 0.96, -depth * 0.04),
    new THREE.Vector2(radius * 1.00,  depth * 0.24),
    new THREE.Vector2(radius * 0.56,  depth * 0.44),
    new THREE.Vector2(0.001, depth * 0.44),
  ];
  const geo = new THREE.LatheGeometry(pts, radialSegs);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const invD = 1.0 / (radius * 2.02);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    uv.setXY(i, x * invD + 0.5, z * invD + 0.5);
  }
  uv.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function makeArchRibGeo(p0, p1, p2, thick = 0.16, width = 0.22, segs = 6) {
  // Low-poly sweeping gothic arch rib along a quadratic bezier in YZ (or any 3D plane via Catmull/Tube or extruded quad strip)
  // Build clean quad-tube along quadratic bezier curve (segs * 8 tris = ~48 tris!)
  const curve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(p0[0], p0[1], p0[2]),
    new THREE.Vector3(p1[0], p1[1], p1[2]),
    new THREE.Vector3(p2[0], p2[1], p2[2])
  );
  const geo = new THREE.TubeGeometry(curve, segs, (thick + width) * 0.26, 4, false);
  return applyWorldBoxUVs(geo, 1.8);
}

function mkMesh(geo, mat, { pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], isGlass = false } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(pos[0], pos[1], pos[2]);
  m.rotation.set(rot[0], rot[1], rot[2]);
  m.scale.set(scale[0], scale[1], scale[2]);
  m.castShadow = !isGlass;
  m.receiveShadow = !isGlass;
  m.userData.pbrMat = mat;
  m.userData.isGlass = isGlass;
  return m;
}

function addSymmetric(grp, buildOne) {
  for (const side of [-1, 1]) {
    buildOne(side, grp);
  }
}

// ==================== 3. MODULAR UPGRADE BUILDERS (LV.0 ~ LV.3 EACH) ====================
function populateSalvoModule(grp, level, mats) {
  const lv = Math.max(0, Math.min(3, level | 0));
  if (lv === 0) {
    // Lv.0: Flat armored flush hatches on prow dorsal shoulders
    addSymmetric(grp, (s) => {
      grp.add(mkMesh(uvBox(0.32, 0.12, 1.85, 1.8), mats.darkIron, { pos: [s * 0.72, 1.16, -4.15], rot: [0, 0, -s * 0.22] }));
      grp.add(mkMesh(uvBox(0.18, 0.08, 1.65, 1.6), mats.agedBrass, { pos: [s * 0.76, 1.21, -4.15], rot: [0, 0, -s * 0.22] }));
    });
    return;
  }

  const capMat = lv === 1 ? mats.salvoLv1 : (lv === 2 ? mats.salvoLv2 : mats.salvoLv3);
  const zStations = lv === 1 ? [-4.20] : (lv === 2 ? [-4.68, -3.52] : [-5.00, -4.08, -3.16]);

  addSymmetric(grp, (s) => {
    // Mounting base rail
    grp.add(mkMesh(uvBox(0.36, 0.14, lv === 1 ? 1.25 : (lv === 2 ? 2.25 : 2.95), 1.8), mats.darkIron, {
      pos: [s * 0.78, 1.16, -4.08], rot: [0, 0, -s * 0.22],
    }));

    for (let i = 0; i < zStations.length; i++) {
      const z = zStations[i];
      // Angled armored missile bay pod
      const podH = 0.34 + lv * 0.05;
      const podW = 0.36 + lv * 0.04;
      const podL = 0.74;
      grp.add(mkMesh(uvBox(podW, podH, podL, 1.6), mats.armorSteel, {
        pos: [s * (0.86 + lv * 0.03), 1.32 + lv * 0.03, z], rot: [0.06, 0, -s * 0.24],
      }));
      // Heavy top armored blast hood
      grp.add(mkMesh(uvBox(podW + 0.06, 0.08, podL + 0.08, 1.6), mats.agedBrass, {
        pos: [s * (0.84 + lv * 0.03), 1.50 + lv * 0.05, z], rot: [0.06, 0, -s * 0.24],
      }));
      // Emissive capacitor strip running along outer flank of pod
      grp.add(mkMesh(new THREE.BoxGeometry(0.06, 0.11, podL * 0.84), capMat, {
        pos: [s * (1.04 + lv * 0.05), 1.32 + lv * 0.03, z], rot: [0.06, 0, -s * 0.24],
      }));
      // Forward warhead cell muzzle plate (2 cells per pod, glowing at Lv.2/3)
      const muzzleMat = lv >= 2 ? capMat : mats.darkIron;
      grp.add(mkMesh(new THREE.BoxGeometry(podW * 0.66, podH * 0.50, 0.05), muzzleMat, {
        pos: [s * (0.86 + lv * 0.03), 1.32 + lv * 0.03, z - podL * 0.51], rot: [0.06, 0, -s * 0.24],
      }));
    }

    // Lv.3 dorsal capacitor busbar + plasma recoil shroud
    if (lv === 3) {
      grp.add(mkMesh(new THREE.BoxGeometry(0.08, 0.08, 2.75), capMat, {
        pos: [s * 0.74, 1.60, -4.08], rot: [0, 0, -s * 0.16],
      }));
      grp.add(mkMesh(uvBox(0.14, 0.22, 2.55, 1.6), mats.darkIron, {
        pos: [s * 1.12, 1.18, -4.08], rot: [0, 0, -s * 0.32],
      }));
    }
  });
}

function populateArmorModule(grp, level, mats) {
  const lv = Math.max(0, Math.min(3, level | 0));
  if (lv === 0) {
    // Lv.0: Minimal base prow bumper trim strips
    addSymmetric(grp, (s) => {
      grp.add(mkMesh(uvBox(0.10, 0.75, 1.80, 1.8), mats.darkIron, { pos: [s * 0.82, 0.35, -4.65] }));
      grp.add(mkMesh(uvBox(0.10, 0.45, 2.20, 1.8), mats.darkIron, { pos: [s * 0.94, 0.20, 0.15] }));
    });
    return;
  }

  addSymmetric(grp, (s) => {
    // Lv.1+: Heavy slanted prow outer cheek armor skirts
    const prowPlatePts = [
      [-5.92,  1.15],
      [-5.62, -0.35],
      [-5.32, -1.68],
      [-4.42, -1.68],
      [-3.95, -0.65],
      [-3.38, -0.42],
      [-3.38,  1.05],
    ];
    grp.add(mkMesh(extrudeProfileYZ(prowPlatePts, 0.14, { tile: 2.0 }), mats.armorSteel, {
      pos: [s * 0.90, 0.0, 0.0], rot: [0, 0, -s * 0.06],
    }));

    // Mid-flank slanted reactive skirt armor
    grp.add(mkMesh(uvBox(0.16, 0.88, 3.50, 1.8), mats.armorSteel, {
      pos: [s * 1.04, 0.14, 0.35], rot: [0, 0, -s * 0.18],
    }));
    grp.add(mkMesh(uvBox(0.12, 0.22, 3.62, 1.8), mats.agedBrass, {
      pos: [s * 1.08, 0.56, 0.35], rot: [0, 0, -s * 0.18],
    }));

    // Lv.2+: Secondary outer layered turtleback armor + deflector shield lines
    if (lv >= 2) {
      const shieldMat = lv === 2 ? mats.shieldLv2 : mats.shieldLv3;
      // Layered outer prow glacis plate
      grp.add(mkMesh(uvBox(0.16, 1.25, 2.15, 1.8), mats.darkIron, {
        pos: [s * 1.05, 0.12, -4.60], rot: [0, s * 0.08, -s * 0.14],
      }));
      // Heavy mid-hull armored belt apron
      grp.add(mkMesh(uvBox(0.20, 0.62, 4.40, 1.8), mats.darkIron, {
        pos: [s * 1.18, -0.05, 0.45], rot: [0, 0, -s * 0.24],
      }));
      // Subtle cyan-teal deflector shield glow lines along prow & mid-flank edges
      grp.add(mkMesh(new THREE.BoxGeometry(0.05, 0.07, 2.25), shieldMat, {
        pos: [s * 1.15, 0.48, -4.55], rot: [0, s * 0.08, 0],
      }));
      grp.add(mkMesh(new THREE.BoxGeometry(0.05, 0.07, 4.10), shieldMat, {
        pos: [s * 1.29, 0.14, 0.45],
      }));
      // Shield emitter nodes
      for (const nz of [-4.65, -0.65, 1.55]) {
        grp.add(mkMesh(uvBox(0.18, 0.24, 0.26, 1.4), mats.agedBrass, {
          pos: [s * (nz < -2 ? 1.10 : 1.22), nz < -2 ? 0.48 : 0.14, nz],
        }));
      }
    }

    // Lv.3: Full heavy gothic cataphract prow shields + wide outer sponson skirts + dual deflector rails
    if (lv === 3) {
      // Massive prow wing-ram shields framing the bow
      grp.add(mkMesh(uvBox(0.20, 1.75, 1.55, 1.8), mats.armorSteel, {
        pos: [s * 1.18, -0.18, -5.05], rot: [0.08, s * 0.14, -s * 0.16],
      }));
      grp.add(mkMesh(uvBox(0.14, 1.55, 0.24, 1.6), mats.agedBrass, {
        pos: [s * 1.26, -0.18, -5.78], rot: [0.08, s * 0.14, -s * 0.16],
      }));
      // Aft flank heavy turtleback bumper
      grp.add(mkMesh(uvBox(0.22, 0.72, 2.45, 1.8), mats.armorSteel, {
        pos: [s * 1.24, 0.18, 3.15], rot: [0, -s * 0.06, -s * 0.22],
      }));
      // Dual bright cyan-teal deflector shield glow arcs
      grp.add(mkMesh(new THREE.BoxGeometry(0.06, 1.42, 0.07), mats.shieldLv3, {
        pos: [s * 1.32, -0.18, -5.85], rot: [0.08, s * 0.14, -s * 0.16],
      }));
      grp.add(mkMesh(new THREE.BoxGeometry(0.05, 0.08, 4.45), mats.shieldLv3, {
        pos: [s * 1.32, -0.18, 0.45],
      }));
      grp.add(mkMesh(new THREE.BoxGeometry(0.05, 0.07, 2.20), mats.shieldLv3, {
        pos: [s * 1.36, 0.22, 3.15], rot: [0, -s * 0.06, 0],
      }));
    }
  });
}

function populateMiningModule(grp, level, mats) {
  const lv = Math.max(0, Math.min(3, level | 0));
  const dishCenterY = -1.86;
  const dishCenterZ = -0.25;
  const radius = [1.85, 2.00, 2.15, 2.32][lv];
  const depth = 0.42 + lv * 0.03;

  // Main iconic ventral circular collector dish mapped with tex_ship_collector_dish.jpg!
  const dishGeo = makePlanarDiskGeo(radius, depth, 16);
  grp.add(mkMesh(dishGeo, mats.collectorDish, { pos: [0, dishCenterY, dishCenterZ] }));

  // Outer armored gothic collar rim around dish circumference
  const rimOuter = new THREE.CylinderGeometry(radius * 1.03, radius * 1.05, 0.20, 16, 1, true);
  scaleRadialUVs(rimOuter, radius, 0.20, 1.6);
  grp.add(mkMesh(rimOuter, mats.darkIron, { pos: [0, dishCenterY + 0.04, dishCenterZ] }));

  // 8 Heavy perimeter clamp lugs around the dish rim (matching reference!)
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const lx = Math.cos(a) * (radius * 1.02);
    const lz = dishCenterZ + Math.sin(a) * (radius * 1.02);
    grp.add(mkMesh(uvBox(0.18, 0.26, 0.22, 1.4), i % 2 === 0 ? mats.agedBrass : mats.darkIron, {
      pos: [lx, dishCenterY + 0.02, lz], rot: [0, -a, 0],
    }));
  }

  // Center ventral aperture hub
  const hubMat = lv === 0 ? mats.darkIron : (lv === 1 ? mats.miningLv1 : (lv === 2 ? mats.miningLv2 : mats.miningLv3));
  grp.add(mkMesh(new THREE.CylinderGeometry(0.32 + lv * 0.06, 0.24 + lv * 0.06, 0.16, 10), mats.agedBrass, {
    pos: [0, dishCenterY - depth * 0.50, dishCenterZ],
  }));
  grp.add(mkMesh(new THREE.CylinderGeometry(0.20 + lv * 0.06, 0.16 + lv * 0.05, 0.08, 10), hubMat, {
    pos: [0, dishCenterY - depth * 0.58, dishCenterZ],
  }));

  // Lv.1+: Glowing concentric focus rings underneath dish (low-poly 4x16 torus = 128 tris each)
  if (lv >= 1) {
    const ringCount = lv;
    const ringFracs = [0.46, 0.72, 0.92];
    const ringYOffs = [-depth * 0.44, -depth * 0.27, -depth * 0.09];
    for (let r = 0; r < ringCount; r++) {
      const rr = radius * ringFracs[r];
      const tubeR = 0.035 + lv * 0.008;
      const ringGeo = new THREE.TorusGeometry(rr, tubeR, 4, 16);
      grp.add(mkMesh(ringGeo, hubMat, {
        pos: [0, dishCenterY + ringYOffs[r], dishCenterZ],
        rot: [Math.PI / 2, 0, 0],
      }));
    }
  }

  // Lv.2+: Articulated armored focus collector pylons gripping the outer rim
  if (lv >= 2) {
    const prongCount = lv === 2 ? 4 : 6;
    for (let i = 0; i < prongCount; i++) {
      const a = (i * Math.PI * 2) / prongCount + Math.PI / prongCount;
      const px = Math.cos(a) * (radius * 0.96);
      const pz = dishCenterZ + Math.sin(a) * (radius * 0.96);
      grp.add(mkMesh(uvBox(0.16, 0.44, 0.20, 1.4), mats.armorSteel, {
        pos: [px, dishCenterY - 0.16, pz], rot: [0, -a, 0.34],
      }));
      grp.add(mkMesh(new THREE.BoxGeometry(0.07, 0.28, 0.07), hubMat, {
        pos: [Math.cos(a) * (radius * 0.88), dishCenterY - 0.28, dishCenterZ + Math.sin(a) * (radius * 0.88)],
        rot: [0, -a, 0.42],
      }));
    }
  }

  // Lv.3: Intense golden aperture focus halo cone
  if (lv === 3) {
    const coneGeo = new THREE.ConeGeometry(0.68, 0.88, 12, 1, true);
    grp.add(mkMesh(coneGeo, mats.miningBeam, {
      pos: [0, dishCenterY - depth * 0.56 - 0.42, dishCenterZ],
      rot: [Math.PI, 0, 0],
      isGlass: true,
    }));
  }
}

function populateDashModule(grp, level, mats) {
  const lv = Math.max(0, Math.min(3, level | 0));
  const coreMat = [mats.dashLv0, mats.dashLv1, mats.dashLv2, mats.dashLv3][lv];
  const sternZ = 5.15;

  // Nozzle specs: [x, y, zOff, rTop, rBot, len]
  const nozzles = lv <= 1
    ? [
        [-0.46,  0.34, 0.0, 0.26 + lv * 0.05, 0.32 + lv * 0.06, 0.72 + lv * 0.16],
        [ 0.46,  0.34, 0.0, 0.26 + lv * 0.05, 0.32 + lv * 0.06, 0.72 + lv * 0.16],
        [-0.46, -0.34, 0.0, 0.26 + lv * 0.05, 0.32 + lv * 0.06, 0.72 + lv * 0.16],
        [ 0.46, -0.34, 0.0, 0.26 + lv * 0.05, 0.32 + lv * 0.06, 0.72 + lv * 0.16],
      ]
    : [
        [ 0.00,  0.34, 0.14, 0.34 + (lv - 2) * 0.05, 0.44 + (lv - 2) * 0.06, 0.96 + (lv - 2) * 0.18],
        [ 0.00, -0.34, 0.14, 0.34 + (lv - 2) * 0.05, 0.44 + (lv - 2) * 0.06, 0.96 + (lv - 2) * 0.18],
        [-0.68,  0.38, -0.06, 0.24 + (lv - 2) * 0.04, 0.31 + (lv - 2) * 0.05, 0.80 + (lv - 2) * 0.14],
        [ 0.68,  0.38, -0.06, 0.24 + (lv - 2) * 0.04, 0.31 + (lv - 2) * 0.05, 0.80 + (lv - 2) * 0.14],
        [-0.68, -0.38, -0.06, 0.24 + (lv - 2) * 0.04, 0.31 + (lv - 2) * 0.05, 0.80 + (lv - 2) * 0.14],
        [ 0.68, -0.38, -0.06, 0.24 + (lv - 2) * 0.04, 0.31 + (lv - 2) * 0.05, 0.80 + (lv - 2) * 0.14],
      ];

  for (const [nx, ny, nz, rT, rB, len] of nozzles) {
    const zCenter = sternZ + nz + len * 0.5;
    // Open-ended 10-sided tapered bell nozzle (narrow at -Z hull, wide flared bell at +Z exit)
    const bellGeo = scaleRadialUVs(new THREE.CylinderGeometry(rT, rB, len, 10, 1, true), rB, len, 1.4);
    grp.add(mkMesh(bellGeo, mats.darkIron, { pos: [nx, ny, zCenter], rot: [-Math.PI / 2, 0, 0] }));
    const collarGeo = new THREE.CylinderGeometry(rT * 1.14, rT * 1.14, 0.16, 8);
    grp.add(mkMesh(collarGeo, lv >= 1 ? mats.agedBrass : mats.darkIron, { pos: [nx, ny, sternZ + nz + 0.12], rot: [Math.PI / 2, 0, 0] }));
    // Emissive thruster throat core circle facing +Z (10 tris!)
    const coreGeo = new THREE.CircleGeometry(rB * 0.86, 10);
    grp.add(mkMesh(coreGeo, coreMat, { pos: [nx, ny, sternZ + nz + len - 0.03] }));

    // Lv.3 subtle ion exhaust plumes
    if (lv === 3) {
      const plumeGeo = new THREE.ConeGeometry(rB * 0.68, len * 0.85, 8, 1, true);
      grp.add(mkMesh(plumeGeo, mats.dashPlume, {
        pos: [nx, ny, sternZ + nz + len + len * 0.42],
        rot: [Math.PI / 2, 0, 0],
        isGlass: true,
      }));
    }
  }

  // Side armored engine cowlings & stabilizer vanes
  if (lv >= 1) {
    addSymmetric(grp, (s) => {
      const finSpan = lv === 1 ? 0.48 : (lv === 2 ? 0.92 : 1.48);
      const finLen = lv === 1 ? 0.95 : (lv === 2 ? 1.40 : 1.85);
      grp.add(mkMesh(uvBox(finSpan, 0.10, finLen, 1.6), mats.armorSteel, {
        pos: [s * (0.94 + finSpan * 0.42), 0.0, sternZ + 0.15],
        rot: [0, -s * 0.26, 0],
      }));
      if (lv >= 2) {
        grp.add(mkMesh(new THREE.BoxGeometry(0.06, 0.08, finLen * 0.86), coreMat, {
          pos: [s * (0.94 + finSpan * 0.88), 0.0, sternZ + 0.28],
          rot: [0, -s * 0.26, 0],
        }));
        const dSpan = lv === 2 ? 0.72 : 1.18;
        for (const vy of [-1, 1]) {
          grp.add(mkMesh(uvBox(dSpan, 0.09, 1.15 + (lv - 2) * 0.35, 1.6), mats.darkIron, {
            pos: [s * (0.76 + dSpan * 0.36), vy * (0.56 + dSpan * 0.30), sternZ + 0.08],
            rot: [0, -s * 0.22, s * vy * 0.62],
          }));
          if (lv === 3) {
            grp.add(mkMesh(new THREE.BoxGeometry(0.06, 0.06, 1.25), coreMat, {
              pos: [s * (0.78 + dSpan * 0.76), vy * (0.60 + dSpan * 0.58), sternZ + 0.18],
              rot: [0, -s * 0.22, s * vy * 0.62],
            }));
          }
        }
      }
    });
  }
}

function populateInhibitorModule(grp, level, mats) {
  const lv = Math.max(0, Math.min(3, level | 0));
  const baseY = 1.15;

  // Base industrial twin smokestack vent pipes (6-sided low-poly)
  const stackPositions = [[-0.22, 0.20], [0.22, 0.85]];
  for (const [sx, sz] of stackPositions) {
    grp.add(mkMesh(new THREE.CylinderGeometry(0.11, 0.14, 0.78, 6), mats.darkIron, {
      pos: [sx, baseY + 0.39, sz],
    }));
    grp.add(mkMesh(new THREE.CylinderGeometry(0.14, 0.14, 0.10, 6), mats.agedBrass, {
      pos: [sx, baseY + 0.76, sz],
    }));
  }

  if (lv === 0) {
    grp.add(mkMesh(new THREE.CylinderGeometry(0.09, 0.12, 0.52, 6), mats.darkIron, { pos: [0.22, baseY + 0.26, 0.20] }));
    grp.add(mkMesh(new THREE.CylinderGeometry(0.09, 0.12, 0.52, 6), mats.darkIron, { pos: [-0.22, baseY + 0.26, 0.85] }));
    return;
  }

  // Lv.1 / Lv.2 / Lv.3: 2 / 4 / 6 glowing cylindrical stabilizer canisters (soft teal -> vivid emerald)
  const glowMat = lv === 1 ? mats.inhibLv1 : (lv === 2 ? mats.inhibLv2 : mats.inhibLv3);
  const zRows = lv === 1 ? [0.55] : (lv === 2 ? [0.18, 0.98] : [-0.14, 0.56, 1.26]);
  const canH = 0.58 + lv * 0.10;
  const canR = 0.16 + lv * 0.015;

  grp.add(mkMesh(uvBox(1.16, 0.16, lv === 1 ? 0.72 : (lv === 2 ? 1.48 : 2.12), 1.6), mats.darkIron, {
    pos: [0, baseY + 0.08, 0.56],
  }));

  addSymmetric(grp, (s) => {
    for (const z of zRows) {
      const cx = s * 0.44;
      // Open-ended 8-sided glowing core (16 tris) + top/bottom 6-sided brass containment end-caps (24 tris each)
      grp.add(mkMesh(new THREE.CylinderGeometry(canR, canR, canH, 8, 1, true), glowMat, {
        pos: [cx, baseY + 0.16 + canH * 0.5, z],
      }));
      grp.add(mkMesh(new THREE.CylinderGeometry(canR * 1.18, canR * 1.18, 0.10, 6), mats.agedBrass, {
        pos: [cx, baseY + 0.20, z],
      }));
      grp.add(mkMesh(new THREE.CylinderGeometry(canR * 1.16, canR * 1.22, 0.12, 6), mats.agedBrass, {
        pos: [cx, baseY + 0.16 + canH, z],
      }));
      grp.add(mkMesh(uvBox(0.06, canH + 0.10, 0.08, 1.2), mats.darkIron, {
        pos: [cx + s * (canR + 0.03), baseY + 0.16 + canH * 0.5, z],
      }));
    }

    if (lv >= 2) {
      const pipeLen = lv === 2 ? 1.05 : 1.72;
      grp.add(mkMesh(new THREE.CylinderGeometry(0.05, 0.05, pipeLen, 6, 1, true), mats.agedBrass, {
        pos: [s * 0.44, baseY + 0.18 + canH, 0.56], rot: [Math.PI / 2, 0, 0],
      }));
    }
  });

  if (lv === 3) {
    grp.add(mkMesh(uvBox(0.46, 0.42, 1.56, 1.6), mats.armorSteel, { pos: [0, baseY + 0.48, 0.56] }));
    grp.add(mkMesh(new THREE.BoxGeometry(0.24, 0.18, 1.38), glowMat, { pos: [0, baseY + 0.72, 0.56] }));
  }
}

function populateCargoModule(grp, level, mats) {
  const lv = Math.max(0, Math.min(3, level | 0));

  const addCanisterBank = (side, zCenter, len, yCenter, height, depth) => {
    const xPos = side * (0.94 + depth * 0.5);
    // Main textured yellow canister rack block mapped cleanly with tex_ship_modules_atlas.jpg!
    grp.add(mkMesh(uvBox(depth, height, len, 1.35), mats.cargoAtlas, {
      pos: [xPos, yCenter, zCenter],
    }));
    // Top & bottom dark iron armored clamp rails + 2 end frame ribs (5 boxes = 60 tris per bank)
    grp.add(mkMesh(uvBox(depth + 0.08, 0.09, len + 0.08, 1.6), mats.darkIron, {
      pos: [xPos, yCenter + height * 0.5 + 0.02, zCenter],
    }));
    grp.add(mkMesh(uvBox(depth + 0.08, 0.09, len + 0.08, 1.6), mats.darkIron, {
      pos: [xPos, yCenter - height * 0.5 - 0.02, zCenter],
    }));
    for (const endS of [-1, 1]) {
      grp.add(mkMesh(uvBox(depth + 0.10, height + 0.06, 0.08, 1.4), mats.darkIron, {
        pos: [xPos, yCenter, zCenter + endS * len * 0.48],
      }));
    }
  };

  addSymmetric(grp, (s) => {
    if (lv === 0) {
      // Lv.0: 1 compact yellow canister rack on mid-fore flank
      addCanisterBank(s, -1.78, 1.05, 0.02, 0.68, 0.24);
    } else if (lv === 1) {
      // Lv.1: Double-length mid-fore canister rack
      addCanisterBank(s, -1.65, 2.05, 0.02, 0.78, 0.28);
    } else if (lv === 2) {
      // Lv.2: Fore + Aft yellow canister racks (classic artwork silhouette!)
      addCanisterBank(s, -1.68, 2.10, 0.04, 0.84, 0.30);
      addCanisterBank(s,  2.85, 1.68, 0.06, 0.74, 0.28);
    } else {
      // Lv.3: Full twin-tier armored canister banks (fore + aft, stacked upper & lower!)
      addCanisterBank(s, -1.68, 2.25,  0.34, 0.56, 0.34);
      addCanisterBank(s, -1.68, 2.15, -0.30, 0.52, 0.30);
      addCanisterBank(s,  2.85, 1.85,  0.32, 0.52, 0.32);
      addCanisterBank(s,  2.85, 1.75, -0.26, 0.48, 0.28);
      // Heavy brass armor guard bumpers framing the twin-tier banks
      grp.add(mkMesh(uvBox(0.10, 1.24, 0.18, 1.4), mats.agedBrass, { pos: [s * 1.24, 0.02, -2.86] }));
      grp.add(mkMesh(uvBox(0.10, 1.24, 0.18, 1.4), mats.agedBrass, { pos: [s * 1.24, 0.02, -0.50] }));
      grp.add(mkMesh(uvBox(0.10, 1.12, 0.18, 1.4), mats.agedBrass, { pos: [s * 1.22, 0.04,  1.88] }));
      grp.add(mkMesh(uvBox(0.10, 1.12, 0.18, 1.4), mats.agedBrass, { pos: [s * 1.22, 0.04,  3.82] }));
    }
  });
}

const MODULE_BUILDERS = {
  salvo:     populateSalvoModule,
  armor:     populateArmorModule,
  mining:    populateMiningModule,
  dash:      populateDashModule,
  inhibitor: populateInhibitorModule,
  cargo:     populateCargoModule,
};

// ==================== 4. MAIN MODEL BUILDER ====================
export function buildModel(palette, opts = {}) {
  const b = new StudioBuilder(palette);
  const mats = getShipMaterials(palette);

  const initialLevels = Object.assign(
    { salvo: 0, armor: 0, mining: 0, dash: 0, inhibitor: 0, cargo: 0 },
    opts.moduleLevels || {}
  );

  // ============================================================================
  // STAGE 1: HEAVY SWEEPING GOTHIC PROW & CENTRAL ARMORED KEEL SPINE (-Z bow to +Z stern)
  // ============================================================================
  b.setStage(1, '艦首哥德衝角與裝甲龍骨');

  // 1A. Sweeping Gothic Cathedral Prow Mass (z = -6.00 to -3.10, y = -2.05 to +1.42)
  const prowPts = [
    [-6.02,  1.42],
    [-5.82,  0.55],
    [-5.58, -0.35],
    [-5.32, -1.96],
    [-4.34, -2.04],
    [-4.06, -1.42],
    [-3.72, -0.96],
    [-3.12, -0.78],
    [-3.12,  1.26],
    [-5.95,  1.42],
  ];
  b.add(extrudeProfileYZ(prowPts, 1.48, { bevel: 0.04, tile: 2.1 }), mats.gothicHull, {
    label: '艦首巨型哥德裝甲衝角主體',
  });

  // 1B. Sharp Forward Bow Knife-Edge Crest & Chin Keel Blade
  const prowEdgePts = [
    [-6.16,  1.48],
    [-5.92,  0.52],
    [-5.68, -0.40],
    [-5.44, -2.02],
    [-4.46, -2.14],
    [-4.22, -1.85],
    [-5.18, -1.80],
    [-5.44, -0.30],
    [-5.76,  1.38],
  ];
  b.add(extrudeProfileYZ(prowEdgePts, 0.36, { tile: 1.8 }), mats.darkIron, {
    label: '艦首前緣破冰衝角刃脊',
  });

  // 1C. Prow Stepped Gothic Frieze Cornice, Warm Window Gallery Strips & Side Pilasters
  const prowTrimGrp = new THREE.Group();
  // Upper stepped gothic frieze parapet crowning the prow
  prowTrimGrp.add(mkMesh(uvBox(1.74, 0.24, 2.95, 1.8), mats.agedBrass, { pos: [0, 1.38, -4.55] }));
  prowTrimGrp.add(mkMesh(uvBox(1.86, 0.12, 3.05, 1.8), mats.darkIron,  { pos: [0, 1.50, -4.55] }));
  // Horizontal armored overhang deck galleries + warm deck window glow strips on bow flanks
  addSymmetric(prowTrimGrp, (s) => {
    for (let k = 0; k < 3; k++) {
      const gy = 0.88 - k * 0.32;
      const gLen = 2.40 - k * 0.14;
      const gz = -4.55 + k * 0.08;
      prowTrimGrp.add(mkMesh(uvBox(0.14, 0.08, gLen, 1.6), mats.darkIron, { pos: [s * 0.80, gy + 0.08, gz] }));
      prowTrimGrp.add(mkMesh(new THREE.BoxGeometry(0.04, 0.06, gLen * 0.88), mats.warmWindow, { pos: [s * 0.77, gy, gz] }));
    }
    // Vertical gothic buttress pilaster flanking the bow cutaway
    prowTrimGrp.add(mkMesh(uvBox(0.24, 1.92, 0.38, 1.6), mats.darkIron, { pos: [s * 0.78, 0.16, -3.45] }));
    prowTrimGrp.add(mkMesh(uvBox(0.28, 0.14, 0.44, 1.4), mats.agedBrass, { pos: [s * 0.78, 1.12, -3.45] }));
  });
  // Small ventral antenna/keel spike under chin matching artwork
  prowTrimGrp.add(mkMesh(new THREE.ConeGeometry(0.09, 0.44, 4), mats.darkIron, {
    pos: [0, -2.28, -4.78], rot: [Math.PI, Math.PI / 4, 0],
  }));
  b.addGroup(prowTrimGrp, { label: '艦首哥德拱飾眉緣與微光甲板窗帶' });

  // 1D. Central Armored Hull Girder & Tapered Ventral Keel Spine (z = -3.20 to +5.15)
  const mainHullProfile = [
    [-0.86,  0.88],
    [ 0.86,  0.88],
    [ 0.96,  0.32],
    [ 0.92, -0.44],
    [ 0.56, -0.84],
    [-0.56, -0.84],
    [-0.92, -0.44],
    [-0.96,  0.32],
  ];
  b.add(extrudeCrossSectionXY(mainHullProfile, 8.30, { tile: 2.2 }), mats.gothicHull, {
    pos: [0, 0.02, 0.95], label: '中央裝甲主艦身龍骨段',
  });

  // 1E. Longitudinal Keel Rib Collars + Stern Ventral Skeg Fin
  const keelGrp = new THREE.Group();
  for (const rz of [-2.85, -0.65, 0.55, 1.75, 3.85, 4.95]) {
    keelGrp.add(mkMesh(uvBox(1.98, 0.20, 0.18, 1.6), mats.darkIron, { pos: [0, 0.86, rz] }));
    keelGrp.add(mkMesh(uvBox(1.22, 0.22, 0.20, 1.6), mats.agedBrass, { pos: [0, -0.84, rz] }));
  }
  // Stern armored engine block housing (z = +4.10 to +5.25)
  keelGrp.add(mkMesh(uvBox(1.66, 1.48, 1.24, 1.8), mats.darkIron, { pos: [0, 0.04, 4.65] }));
  keelGrp.add(mkMesh(uvBox(1.78, 0.16, 1.32, 1.6), mats.agedBrass, { pos: [0, 0.78, 4.65] }));
  // Stern ventral stabilizing skeg fin (matching reference lower stern citadel fin!)
  const skegPts = [
    [3.65, -0.78],
    [3.92, -1.62],
    [4.68, -1.56],
    [4.92, -0.78],
  ];
  keelGrp.add(mkMesh(extrudeProfileYZ(skegPts, 0.68, { tile: 1.8 }), mats.darkIron));
  keelGrp.add(mkMesh(new THREE.ConeGeometry(0.11, 0.36, 4), mats.darkIron, {
    pos: [0, -1.78, 4.25], rot: [Math.PI, Math.PI / 4, 0],
  }));
  b.addGroup(keelGrp, { label: '艦身環肋束箍與艦尾腹鰭' });

  // ============================================================================
  // STAGE 2: TIERED DORSAL GOTHIC CATHEDRAL SUPERSTRUCTURE & SPIRES
  // ============================================================================
  b.setStage(2, '哥德教堂上層建築與尖塔群');

  // Helper for crisp low-poly gothic cathedral spire (prism base + 4-sided pyramid pinnacle = ~18 tris!)
  const addGothicSpire = (grp, x, yBase, z, w, hTower, hPeak, matTower = mats.gothicHull) => {
    grp.add(mkMesh(uvBox(w, hTower, w, 1.6), matTower, { pos: [x, yBase + hTower * 0.5, z] }));
    grp.add(mkMesh(uvBox(w * 1.12, 0.08, w * 1.12, 1.4), mats.agedBrass, { pos: [x, yBase + hTower, z] }));
    grp.add(mkMesh(new THREE.ConeGeometry(w * 0.72, hPeak, 4), mats.darkIron, {
      pos: [x, yBase + hTower + hPeak * 0.5, z], rot: [0, Math.PI / 4, 0],
    }));
  };

  // 2A. Fore Cathedral Nave & Twin Belfry Towers (z = -5.15 to -2.55)
  const foreCathGrp = new THREE.Group();
  const naveGable = [
    [-0.64, 0.0], [0.64, 0.0], [0.64, 0.34], [0.0, 0.66], [-0.64, 0.34],
  ];
  foreCathGrp.add(mkMesh(extrudeCrossSectionXY(naveGable, 2.55, { tile: 1.8 }), mats.gothicHull, {
    pos: [0, 1.44, -3.88],
  }));
  addSymmetric(foreCathGrp, (s) => {
    addGothicSpire(foreCathGrp, s * 0.44, 1.44, -4.45, 0.30, 0.52, 0.46);
    addGothicSpire(foreCathGrp, s * 0.46, 1.44, -3.30, 0.34, 0.64, 0.52);
  });
  // Warm gothic lancet window at fore nave gable
  foreCathGrp.add(mkMesh(new THREE.BoxGeometry(0.24, 0.24, 0.05), mats.warmWindow, { pos: [0, 1.72, -5.17] }));
  b.addGroup(foreCathGrp, { label: '艦首前殿哥德中殿與雙鐘樓尖塔' });

  // 2B. Grand Central Cathedral Citadel & Main Tall Spire (z = -2.60 to -0.35)
  const mainCathGrp = new THREE.Group();
  mainCathGrp.add(mkMesh(uvBox(1.48, 0.74, 2.25, 1.9), mats.gothicHull, { pos: [0, 1.24, -1.48] }));
  mainCathGrp.add(mkMesh(uvBox(1.06, 0.62, 1.65, 1.8), mats.gothicHull, { pos: [0, 1.88, -1.52] }));
  mainCathGrp.add(mkMesh(uvBox(1.56, 0.10, 2.34, 1.6), mats.agedBrass,  { pos: [0, 1.60, -1.48] }));
  // Iconic tall central gothic cathedral spire rising to y = +3.18 + 4 corner mini-pinnacles
  addGothicSpire(mainCathGrp, 0.0, 2.18, -1.58, 0.56, 0.68, 0.78, mats.gothicHull);
  addSymmetric(mainCathGrp, (s) => {
    for (const pz of [-1.92, -1.24]) {
      addGothicSpire(mainCathGrp, s * 0.34, 2.18, pz, 0.16, 0.24, 0.28, mats.darkIron);
    }
  });
  // Flanking secondary spires + flying buttress ribs
  addSymmetric(mainCathGrp, (s) => {
    addGothicSpire(mainCathGrp, s * 0.52, 1.60, -2.18, 0.28, 0.46, 0.44);
    addGothicSpire(mainCathGrp, s * 0.52, 1.60, -0.88, 0.28, 0.44, 0.42);
    // 3 Low-poly angled flying buttresses per flank
    for (const bz of [-2.12, -1.48, -0.84]) {
      mainCathGrp.add(mkMesh(uvBox(0.38, 0.12, 0.14, 1.4), mats.darkIron, {
        pos: [s * 0.70, 1.84, bz], rot: [0, 0, -s * 0.58],
      }));
    }
    // Recessed warm cathedral stained-glass gallery strip
    mainCathGrp.add(mkMesh(new THREE.BoxGeometry(0.04, 0.12, 1.48), mats.warmWindow, { pos: [s * 0.54, 1.92, -1.52] }));
  });
  b.addGroup(mainCathGrp, { label: '中央大教堂主堡與主尖塔飛扶壁' });

  // 2C. Mid-Ship Spine Deck & Aft Grand Basilica Superstructure (z = -0.35 to +4.85)
  const aftCathGrp = new THREE.Group();
  // Mid-ship industrial spine bridge deck (clean bed for inhibitor canisters at z = -0.2 to +1.5)
  aftCathGrp.add(mkMesh(uvBox(1.34, 0.34, 2.10, 1.8), mats.darkIron, { pos: [0, 1.02, 0.60] }));
  // Aft tiered grand basilica citadel (z = +1.65 to +3.85)
  aftCathGrp.add(mkMesh(uvBox(1.52, 0.72, 2.15, 1.9), mats.gothicHull, { pos: [0, 1.24, 2.68] }));
  aftCathGrp.add(mkMesh(uvBox(1.12, 0.56, 1.48, 1.8), mats.gothicHull, { pos: [0, 1.84, 2.62] }));
  aftCathGrp.add(mkMesh(uvBox(1.58, 0.10, 2.24, 1.6), mats.agedBrass,  { pos: [0, 1.58, 2.68] }));
  // Aft basilica crown spire + twin side turrets
  addGothicSpire(aftCathGrp, 0.0, 2.10, 2.58, 0.52, 0.56, 0.68, mats.gothicHull);
  addSymmetric(aftCathGrp, (s) => {
    addGothicSpire(aftCathGrp, s * 0.50, 1.58, 2.02, 0.26, 0.42, 0.38);
    addGothicSpire(aftCathGrp, s * 0.50, 1.58, 3.22, 0.26, 0.38, 0.36);
    aftCathGrp.add(mkMesh(new THREE.BoxGeometry(0.04, 0.10, 1.32), mats.warmWindow, { pos: [s * 0.57, 1.86, 2.62] }));
  });
  // Stepped stern clerestory tapering toward thruster housing (z = +3.75 to +4.95)
  aftCathGrp.add(mkMesh(uvBox(1.22, 0.46, 1.24, 1.8), mats.gothicHull, { pos: [0, 1.08, 4.32] }));
  addGothicSpire(aftCathGrp, 0.0, 1.30, 4.38, 0.32, 0.32, 0.34, mats.darkIron);
  b.addGroup(aftCathGrp, { label: '艦尾大聖堂艦橋與階梯尖塔群' });

  // ============================================================================
  // STAGE 3: ICONIC VENTRAL ARCHED TRUSS RIBS & COLLECTOR DISH CRADLE
  // ============================================================================
  b.setStage(3, '艦腹巨型拱肋桁架與接收盤吊架');

  const cradleGrp = new THREE.Group();
  const dishZ = -0.25;
  // Central armored suspension pylon dropping from keel spine to dish dorsal hub
  cradleGrp.add(mkMesh(new THREE.CylinderGeometry(0.54, 0.72, 0.88, 8), mats.darkIron, {
    pos: [0, -1.24, dishZ], rot: [0, Math.PI / 8, 0],
  }));
  cradleGrp.add(mkMesh(new THREE.CylinderGeometry(0.62, 0.62, 0.14, 8), mats.agedBrass, {
    pos: [0, -1.04, dishZ], rot: [0, Math.PI / 8, 0],
  }));

  // 4 Sweeping Heavy Gothic Arched Truss Ribs curving down from hull to collector dish rim!
  // Fore arch rib
  cradleGrp.add(mkMesh(makeArchRibGeo([0, -0.78, -2.95], [0, -0.96, -2.30], [0, -1.80, -2.02], 0.20, 0.28, 6), mats.darkIron));
  cradleGrp.add(mkMesh(makeArchRibGeo([0, -0.78, -2.55], [0, -1.16, -2.05], [0, -1.78, -1.82], 0.12, 0.16, 5), mats.agedBrass));
  // Aft arch rib
  cradleGrp.add(mkMesh(makeArchRibGeo([0, -0.78,  2.35], [0, -0.96,  1.80], [0, -1.80,  1.52], 0.20, 0.28, 6), mats.darkIron));
  cradleGrp.add(mkMesh(makeArchRibGeo([0, -0.78,  1.95], [0, -1.16,  1.55], [0, -1.78,  1.32], 0.12, 0.16, 5), mats.agedBrass));
  // Twin iconic sweeping port & starboard curved bridge arches (prominent in artwork!)
  addSymmetric(cradleGrp, (s) => {
    cradleGrp.add(mkMesh(makeArchRibGeo([s * 0.82, -0.42, dishZ - 0.35], [s * 1.62, -0.78, dishZ - 0.15], [s * 1.82, -1.80, dishZ], 0.22, 0.30, 6), mats.darkIron));
    cradleGrp.add(mkMesh(makeArchRibGeo([s * 0.78, -0.44, dishZ + 0.55], [s * 1.54, -0.82, dishZ + 0.35], [s * 1.68, -1.80, dishZ + 0.24], 0.18, 0.24, 6), mats.agedBrass));
    // Diagonal truss cross-strut linking side arch back into central pylon
    cradleGrp.add(mkMesh(uvBox(0.95, 0.12, 0.14, 1.4), mats.darkIron, {
      pos: [s * 0.92, -1.32, dishZ], rot: [0, 0, -s * 0.42],
    }));
  });
  b.addGroup(cradleGrp, { label: '艦腹拱形桁架肋與懸吊支柱' });

  // ============================================================================
  // STAGE 4: 6 MODULAR UPGRADE SLOTS (DYNAMIC LV.0 ~ LV.3)
  // ============================================================================
  b.setStage(4, '六大模組化升級插槽');

  const moduleGroups = {};
  const moduleLabels = {
    salvo:     '模組① 全彈齊射電容',
    armor:     '模組② 複合裝甲與偏導護盾',
    mining:    '模組③ 高壓採礦聚焦陣列',
    dash:      '模組④ 微觀閃避推進核心',
    inhibitor: '模組⑤ 神經抑制劑穩定艙',
    cargo:     '模組⑥ 倉儲擴建模組',
  };

  for (const def of MODEL_META.moduleDefs) {
    const slotGrp = new THREE.Group();
    slotGrp.name = `module_${def.id}`;
    MODULE_BUILDERS[def.id](slotGrp, initialLevels[def.id] || 0, mats);
    b.addGroup(slotGrp, { label: moduleLabels[def.id] });
    moduleGroups[def.id] = slotGrp;
  }

  // ============================================================================
  // STAGE 5: INDUSTRIAL PIPING TERRACE, EXHAUST LOUVERS & NAVIGATION BEACONS
  // ============================================================================
  b.setStage(5, '重工管線層、散熱格柵與導航微光');

  const detailGrp = new THREE.Group();
  // Mid-hull industrial refinery pipe terrace sitting between fore & aft cargo bays (z = -0.35 to +1.75)
  addSymmetric(detailGrp, (s) => {
    detailGrp.add(mkMesh(uvBox(0.24, 0.42, 1.92, 1.6), mats.darkIron, { pos: [s * 1.00, 0.44, 0.68] }));
    // 3 Horizontal aged-brass pressure pipes along the terrace
    for (let p = 0; p < 3; p++) {
      detailGrp.add(mkMesh(new THREE.CylinderGeometry(0.042, 0.042, 2.05, 6), mats.agedBrass, {
        pos: [s * 1.12, 0.30 + p * 0.14, 0.68], rot: [Math.PI / 2, 0, 0],
      }));
    }
    // Lower hull recessed warm porthole strips along mid-ship flanks
    detailGrp.add(mkMesh(new THREE.BoxGeometry(0.04, 0.07, 1.75), mats.warmWindow, { pos: [s * 0.94, -0.22, 0.68] }));
    // Fore & aft subtle warm navigation beacon lanterns on superstructure crests
    detailGrp.add(mkMesh(new THREE.BoxGeometry(0.08, 0.08, 0.08), mats.warmWindow, { pos: [s * 0.86, 1.56, -5.85] }));
    detailGrp.add(mkMesh(new THREE.BoxGeometry(0.08, 0.08, 0.08), mats.warmWindow, { pos: [s * 0.78, 0.86, 5.18] }));
  });
  b.addGroup(detailGrp, { label: '中段工業管排、舷窗微光與導航燈' });

  // ============================================================================
  // DYNAMIC MODULE LEVEL UPDATER (instant swap + preserves render mode + accurate tris!)
  // ============================================================================
  b.moduleLevels = { ...initialLevels };
  b._renderMode = 'pbr';

  const origApplyRenderMode = b.applyRenderMode.bind(b);
  b.applyRenderMode = (mode) => {
    b._renderMode = mode;
    origApplyRenderMode(mode);
  };

  b.applyModuleLevels = (nextLevels = {}) => {
    for (const def of MODEL_META.moduleDefs) {
      const id = def.id;
      if (nextLevels[id] === undefined) continue;
      const clamped = Math.max(0, Math.min(def.max, nextLevels[id] | 0));
      b.moduleLevels[id] = clamped;
      const grp = moduleGroups[id];
      if (!grp) continue;
      // Dispose old children cleanly
      while (grp.children.length > 0) {
        const ch = grp.children[0];
        grp.remove(ch);
        ch.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
      }
      // Rebuild module at new level
      MODULE_BUILDERS[id](grp, clamped, mats);
    }
    // Re-apply active Clay / PBR / Wire render mode cleanly
    origApplyRenderMode(b._renderMode);
    return b.getStats();
  };

  return b;
}
