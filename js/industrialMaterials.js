import * as THREE from 'three';

/**
 * Photorealistic Heavy-Industrial & Geological PBR Material Library:
 * Loads real seamless 1024x1024 photorealistic albedo maps + multi-scale Sobel tangent-space
 * normal maps (+ extracted amber ore emissive mask) from `assets/tex_*.{jpg,png}` so every
 * starship hull, megastructure wreck, mineral vein, planetary shard, fossil rib, and alien
 * carapace matches the photorealistic fidelity of the dermal canyon floor.
 */

const _texLoader = new THREE.TextureLoader();

function loadPbrTex(url, { isSRGB = false, repeatX = 1, repeatY = 1, rotation = 0, anisotropy = 2 } = {}) {
  const tex = _texLoader.load(url);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (rotation !== 0) {
    tex.center.set(0.5, 0.5);
    tex.rotation = rotation;
  }
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = anisotropy;
  if (isSRGB) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Creates a lightweight mipmap-softened albedo texture (`anisotropy = 1`) for distant LOD1/LOD2
 * matte materials so far geometry samples coarser, blurrier mip levels directly from GPU cache.
 */
function loadSoftDistantTex(url, { repeatX = 1, repeatY = 1, rotation = 0 } = {}) {
  const tex = _texLoader.load(url);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (rotation !== 0) {
    tex.center.set(0.5, 0.5);
    tex.rotation = rotation;
  }
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 1;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Generates a crisp black-background multi-deck porthole emissive overlay so kilometer-class
 * freighters & snapped megastructures retain unmistakable microscopic deck lights on top of
 * real photorealistic riveted hull steel.
 */
function buildDeckPortholeEmissive({
  size = 512,
  seed = 2077,
  windowColor = '#ffd27d',
  accentColor = '#9be7ff',
  density = 1.0,
  repeatX = 1,
  repeatY = 1,
} = {}) {
  const rand = seededRandom(seed);
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  g.fillStyle = '#000000';
  g.fillRect(0, 0, size, size);

  const rows = Math.floor(26 * density);
  for (let r = 0; r < rows; r++) {
    const wy = Math.floor(rand() * (size / 12)) * 12 + 4;
    const wxStart = Math.floor(rand() * (size / 24)) * 24 + 4;
    const count = 4 + Math.floor(rand() * 12);
    for (let k = 0; k < count; k++) {
      if (rand() < 0.36) continue;
      const wx = (wxStart + k * 5) % (size - 5);
      g.fillStyle = rand() < 0.84 ? windowColor : accentColor;
      g.fillRect(wx, wy, 2.4, 1.5);
    }
  }

  for (let i = 0; i < 10; i++) {
    const wx = rand() * (size - 12);
    const wy = rand() * (size - 12);
    g.fillStyle = rand() < 0.42 ? '#ff4433' : '#ffaa44';
    g.fillRect(wx, wy, 3.5, 1.8);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Lightweight 512px Sobel Normal Map (+ optional warm window emissive extraction) helper
 * derived directly from a 1024px PBR albedo texture on load.
 */
function loadSobelPbrSet(url, {
  repeatX = 1,
  repeatY = 1,
  normalStrength = 2.6,
  clampEdge = false,
  makeEmissive = false,
  anisotropy = 4,
} = {}) {
  const wrap = clampEdge ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  const setupTex = (t, isSRGB) => {
    t.wrapS = wrap;
    t.wrapT = wrap;
    t.repeat.set(repeatX, repeatY);
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.anisotropy = anisotropy;
    if (isSRGB) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };

  if (typeof document === 'undefined') {
    return { map: null, normalMap: null, emissiveMap: null };
  }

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

  const map = setupTex(_texLoader.load(url, (loadedTex) => {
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
        ed[o]     = Math.min(255, Math.round(r * m * 390));
        ed[o + 1] = Math.min(255, Math.round(g * m * 340));
        ed[o + 2] = Math.min(255, Math.round(b * m * 220));
        ed[o + 3] = 255;
      }
      eg.putImageData(eImg, 0, 0);
      emissiveMap.needsUpdate = true;
    }
  }), true);

  return { map, normalMap, emissiveMap };
}

/**
 * Triplanar / world-scaled box UV projection so low-poly extruded ship hulls & boxes
 * display crisp, uniform-scale armor plating with zero stretching.
 */
export function applyWorldBoxUVs(geo, tileMeters = 2.0) {
  if (!geo.attributes.normal) geo.computeVertexNormals();
  const pos = geo.attributes.position;
  const nrm = geo.attributes.normal;
  let uv = geo.attributes.uv;
  if (!uv) {
    uv = new THREE.BufferAttribute(new Float32Array(pos.count * 2), 2);
    geo.setAttribute('uv', uv);
  }
  const inv = 1.0 / Math.max(0.1, tileMeters);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const ax = Math.abs(nrm.getX(i)), ay = Math.abs(nrm.getY(i)), az = Math.abs(nrm.getZ(i));
    if (ay >= ax && ay >= az) {
      uv.setXY(i, x * inv, z * inv);
    } else if (ax >= az) {
      uv.setXY(i, z * inv, y * inv);
    } else {
      uv.setXY(i, x * inv, y * inv);
    }
  }
  uv.needsUpdate = true;
  return geo;
}

export function scaleRadialUVs(geo, radius, height, tileMeters = 1.65) {
  const uv = geo.attributes.uv;
  if (!uv) return geo;
  const su = Math.max(1.0, (2 * Math.PI * radius) / tileMeters);
  const sv = Math.max(0.6, height / tileMeters);
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  }
  uv.needsUpdate = true;
  return geo;
}

/**
 * Generates and caches organic stratified geological rock BufferGeometries across multiple LOD
 * detail tiers (`detail = 2` near 320 tris, `detail = 1` mid 80 tris, `detail = 0` far 20 tris)
 * with deterministic multi-octave rock displacement so LOD transitions preserve exact silhouettes.
 */
const _rockGeoCache = new Map();

export function getGeologicalRockGeometry(variant = 0, ruggedness = 0.24, stratified = true, detail = 2) {
  const key = `${variant}_${ruggedness.toFixed(2)}_${stratified ? 1 : 0}_d${detail}`;
  if (_rockGeoCache.has(key)) return _rockGeoCache.get(key);

  const geo = new THREE.IcosahedronGeometry(1.0, detail);
  const pos = geo.attributes.position;
  const p = variant * 1.93 + 0.7;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);

    // Multi-frequency rocky crag & angular ridge displacement
    const n1 = Math.sin(x * 2.6 + p) * Math.cos(y * 2.3 - p * 0.7) * Math.sin(z * 2.5 + p * 1.3);
    const n2 = Math.cos(x * 5.2 - z * 4.7 + p * 2.1) * Math.sin(y * 4.9 + x * 3.1);
    const ridge = 1.0 - Math.abs(Math.sin(x * 3.1 + z * 2.8 + p));
    const strata = stratified ? Math.sin(y * 7.5 + n1 * 1.4) * 0.065 : 0.0;

    const disp = 1.0 + (n1 * 0.58 + n2 * 0.24 + (ridge - 0.5) * 0.34) * ruggedness + strata;
    pos.setXYZ(i, x * disp, y * disp, z * disp);
  }

  geo.computeVertexNormals();
  _rockGeoCache.set(key, geo);
  return geo;
}

/**
 * Watertight Solid Partial-Torus Geometry with Flat Sealed End-Caps:
 * Standard `THREE.TorusGeometry(..., arc < 2π)` leaves BOTH cut ends completely open,
 * exposing hollow backface-culled interiors that look like broken thin paper ribbons!
 * This builder seals both `u = 0` and `u = arc` cross-sections with outward-facing circular caps.
 */
export function createCappedTorusGeometry(radius, tube, radialSegments = 10, tubularSegments = 24, arc = Math.PI * 2) {
  const base = new THREE.TorusGeometry(radius, tube, radialSegments, tubularSegments, arc);
  if (arc >= Math.PI * 1.999) return base;

  const basePos = base.attributes.position.array;
  const baseNrm = base.attributes.normal.array;
  const baseUv  = base.attributes.uv.array;
  const baseIdx = base.index.array;
  const baseVertCount = base.attributes.position.count;

  const capVertsPerEnd = radialSegments + 2; // 1 center + (radialSegments + 1) ring perimeter
  const totalVerts = baseVertCount + capVertsPerEnd * 2;
  const positions = new Float32Array(totalVerts * 3);
  const normals   = new Float32Array(totalVerts * 3);
  const uvs       = new Float32Array(totalVerts * 2);

  positions.set(basePos, 0);
  normals.set(baseNrm, 0);
  uvs.set(baseUv, 0);

  const indices = new Uint32Array(baseIdx.length + radialSegments * 3 * 2);
  indices.set(baseIdx, 0);

  let vCursor = baseVertCount;
  let iCursor = baseIdx.length;

  const appendCap = (uAng, flipWinding) => {
    const cu = Math.cos(uAng);
    const su = Math.sin(uAng);
    // Outward tangent normal at u=0 is (0, -1, 0); at u=arc is (-sin(arc), cos(arc), 0)
    const nx = flipWinding ? -su : su;
    const ny = flipWinding ? cu : -cu;
    const nz = 0;

    const centerIdx = vCursor++;
    positions[centerIdx * 3 + 0] = radius * cu;
    positions[centerIdx * 3 + 1] = radius * su;
    positions[centerIdx * 3 + 2] = 0;
    normals[centerIdx * 3 + 0] = nx;
    normals[centerIdx * 3 + 1] = ny;
    normals[centerIdx * 3 + 2] = nz;
    uvs[centerIdx * 2 + 0] = 0.5;
    uvs[centerIdx * 2 + 1] = 0.5;

    const ringStart = vCursor;
    for (let j = 0; j <= radialSegments; j++) {
      const vAng = (j / radialSegments) * Math.PI * 2;
      const cv = Math.cos(vAng);
      const sv = Math.sin(vAng);
      const rOuter = radius + tube * cv;
      const idx = vCursor++;
      positions[idx * 3 + 0] = rOuter * cu;
      positions[idx * 3 + 1] = rOuter * su;
      positions[idx * 3 + 2] = tube * sv;
      normals[idx * 3 + 0] = nx;
      normals[idx * 3 + 1] = ny;
      normals[idx * 3 + 2] = nz;
      uvs[idx * 2 + 0] = 0.5 + 0.45 * cv;
      uvs[idx * 2 + 1] = 0.5 + 0.45 * sv;
    }

    for (let j = 0; j < radialSegments; j++) {
      const a = ringStart + j;
      const b = ringStart + j + 1;
      if (flipWinding) {
        indices[iCursor++] = centerIdx;
        indices[iCursor++] = b;
        indices[iCursor++] = a;
      } else {
        indices[iCursor++] = centerIdx;
        indices[iCursor++] = a;
        indices[iCursor++] = b;
      }
    }
  };

  // Start cap (u = 0, outward normal -Y) & End cap (u = arc, outward normal +tangent)
  appendCap(0, false);
  appendCap(arc, true);

  base.dispose();
  const capped = new THREE.BufferGeometry();
  capped.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  capped.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  capped.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  capped.setIndex(new THREE.BufferAttribute(indices, 1));
  capped.computeBoundingSphere();
  capped.computeBoundingBox();
  return capped;
}

let _cachedIndustrial = null;

export function getIndustrialMaterials() {
  if (_cachedIndustrial) return _cachedIndustrial;

  // --- Shared Photorealistic PBR Image Texture Sets ---
  // Keep higher anisotropy (4) only on close-up hull metal; geological & distant structures use
  // gentle anisotropy (2) so mipmap downsampling naturally softens mid/far textures and saves bandwidth!
  const hullAlb = loadPbrTex('./assets/textures_shared/tex_industrial_hull.webp', { isSRGB: true, repeatX: 2, repeatY: 2, anisotropy: 4 });
  const hullNrm = loadPbrTex('./assets/textures_shared/tex_industrial_hull_normal.webp', { repeatX: 2, repeatY: 2, anisotropy: 4 });

  // Higher-tiling hull maps for colossal 90m+ wrecked orbital megastructures (huge scale!)
  const megaAlb = loadPbrTex('./assets/textures_shared/tex_industrial_hull.webp', { isSRGB: true, repeatX: 10, repeatY: 3, anisotropy: 2 });
  const megaNrm = loadPbrTex('./assets/textures_shared/tex_industrial_hull_normal.webp', { repeatX: 10, repeatY: 3, anisotropy: 2 });

  const planetAlb = loadPbrTex('./assets/textures_shared/tex_planet_crust.webp', { isSRGB: true, repeatX: 3, repeatY: 3, anisotropy: 2 });
  const planetNrm = loadPbrTex('./assets/textures_shared/tex_planet_crust_normal.webp', { repeatX: 3, repeatY: 3, anisotropy: 2 });

  // Align longitudinal bone grain cleanly along curved rib arcs (90-degree UV rotation)
  const boneAlb = loadPbrTex('./assets/textures_shared/tex_fossil_bone.webp', { isSRGB: true, repeatX: 2, repeatY: 4, rotation: Math.PI / 2, anisotropy: 2 });
  const boneNrm = loadPbrTex('./assets/textures_shared/tex_fossil_bone_normal.webp', { repeatX: 2, repeatY: 4, rotation: Math.PI / 2, anisotropy: 2 });

  const saltAlb = loadPbrTex('./assets/textures_shared/tex_fossil_bone.webp', { isSRGB: true, repeatX: 2, repeatY: 2, anisotropy: 2 });
  const saltNrm = loadPbrTex('./assets/textures_shared/tex_fossil_bone_normal.webp', { repeatX: 2, repeatY: 2, anisotropy: 2 });

  const chitinAlb = loadPbrTex('./assets/textures_shared/tex_obsidian_chitin.webp', { isSRGB: true, repeatX: 3, repeatY: 2, anisotropy: 2 });
  const chitinNrm = loadPbrTex('./assets/textures_shared/tex_obsidian_chitin_normal.webp', { repeatX: 3, repeatY: 2, anisotropy: 2 });

  const keratinAlb = loadPbrTex('./assets/sector01_toe_crevice/tex_keratin_ore.webp', { isSRGB: true, repeatX: 2, repeatY: 2, anisotropy: 2 });
  const keratinNrm = loadPbrTex('./assets/sector01_toe_crevice/tex_keratin_ore_normal.webp', { repeatX: 2, repeatY: 2, anisotropy: 2 });
  const keratinEms = loadPbrTex('./assets/sector01_toe_crevice/tex_keratin_ore_emissive.webp', { isSRGB: true, repeatX: 2, repeatY: 2, anisotropy: 2 });

  const sweatWaterAlb = loadPbrTex('./assets/sector01_toe_crevice/tex_sweat_water.webp', { isSRGB: true, repeatX: 1, repeatY: 1, anisotropy: 2 });
  const sweatWaterNrm = loadPbrTex('./assets/sector01_toe_crevice/tex_sweat_water_normal.webp', { repeatX: 1, repeatY: 1, anisotropy: 2 });

  // Sector 02 (Dark Forest) Photorealistic PBR Mineral & Cuticle Texture Sets
  const sebumAlb = loadPbrTex('./assets/sector02_dark_forest/tex_sebum_oil.webp', { isSRGB: true, repeatX: 2, repeatY: 2, anisotropy: 2 });
  const sebumNrm = loadPbrTex('./assets/sector02_dark_forest/tex_sebum_oil_normal.webp', { repeatX: 2, repeatY: 2, anisotropy: 2 });
  const sebumEms = loadPbrTex('./assets/sector02_dark_forest/tex_sebum_oil_emissive.webp', { isSRGB: true, repeatX: 2, repeatY: 2, anisotropy: 2 });

  const condAlb = loadPbrTex('./assets/sector02_dark_forest/tex_dark_condensate.webp', { isSRGB: true, repeatX: 2, repeatY: 2, anisotropy: 2 });
  const condNrm = loadPbrTex('./assets/sector02_dark_forest/tex_dark_condensate_normal.webp', { repeatX: 2, repeatY: 2, anisotropy: 2 });
  const condEms = loadPbrTex('./assets/sector02_dark_forest/tex_dark_condensate_emissive.webp', { isSRGB: true, repeatX: 2, repeatY: 2, anisotropy: 2 });

  // Tiny illuminated deck porthole emissive overlays (zero impact on photorealistic albedo!)
  const colonyWindows = buildDeckPortholeEmissive({
    seed: 2077,
    windowColor: '#ffd27d',
    accentColor: '#9be7ff',
    density: 1.15,
    repeatX: 2,
    repeatY: 2,
  });
  const megaWindows = buildDeckPortholeEmissive({
    seed: 3119,
    windowColor: '#ffcc72',
    accentColor: '#ff7744',
    density: 0.72,
    repeatX: 10,
    repeatY: 3,
  });
  const pirateWindows = buildDeckPortholeEmissive({
    seed: 9913,
    windowColor: '#ff5d42',
    accentColor: '#ffaa48',
    density: 0.95,
    repeatX: 2,
    repeatY: 2,
  });

  // 1. Player Kilometer-Class Industrial Mining Cruiser Hull PBR
  const colonyHull = new THREE.MeshStandardMaterial({
    color: new THREE.Color().setRGB(1.58, 1.62, 1.70),
    map: hullAlb,
    normalMap: hullNrm,
    normalScale: new THREE.Vector2(1.30, 1.30),
    roughness: 0.62,
    metalness: 0.34,
    envMapIntensity: 0.92,
    emissive: new THREE.Color('#ffda96'),
    emissiveMap: colonyWindows,
    emissiveIntensity: 1.85,
  });

  // 2. Colossal Wrecked Orbital Ring / Derelict Ark Megastructure Plating (dense scale tiling!)
  const megastructureHull = new THREE.MeshStandardMaterial({
    color: new THREE.Color().setRGB(1.75, 1.80, 1.88),
    map: megaAlb,
    normalMap: megaNrm,
    normalScale: new THREE.Vector2(1.40, 1.40),
    roughness: 0.66,
    metalness: 0.32,
    envMapIntensity: 0.95,
    emissive: new THREE.Color('#ffc476'),
    emissiveMap: megaWindows,
    emissiveIntensity: 1.45,
  });

  // 3. Heavy Weathered Ochre-Brass Industrial Ore Cargo Containers
  const cargoHull = new THREE.MeshStandardMaterial({
    color: new THREE.Color().setRGB(1.65, 1.24, 0.78),
    map: hullAlb,
    normalMap: hullNrm,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughness: 0.70,
    metalness: 0.24,
    envMapIntensity: 0.75,
  });

  // 4. Forged Gunmetal Structural Trusses, Girders & Turret Mounts
  const darkIron = new THREE.MeshStandardMaterial({
    color: new THREE.Color().setRGB(1.22, 1.28, 1.36),
    map: hullAlb,
    normalMap: hullNrm,
    normalScale: new THREE.Vector2(1.05, 1.05),
    metalness: 0.38,
    roughness: 0.54,
    envMapIntensity: 0.88,
  });

  // 5. Oxidized Industrial Copper-Bronze Fuel Conduits & Siphon Pipes
  const copperPipe = new THREE.MeshStandardMaterial({
    color: new THREE.Color().setRGB(1.48, 1.02, 0.72),
    map: hullAlb,
    normalMap: hullNrm,
    normalScale: new THREE.Vector2(0.85, 0.85),
    metalness: 0.38,
    roughness: 0.46,
    envMapIntensity: 0.90,
  });

  // 6. Gritty Oxidized Crimson-Iron Alien Raider Warship Hull PBR
  const pirateHull = new THREE.MeshStandardMaterial({
    color: new THREE.Color().setRGB(1.62, 1.05, 1.08),
    map: hullAlb,
    normalMap: hullNrm,
    normalScale: new THREE.Vector2(1.25, 1.25),
    roughness: 0.62,
    metalness: 0.34,
    envMapIntensity: 0.90,
    emissive: new THREE.Color('#ff6a4c'),
    emissiveMap: pirateWindows,
    emissiveIntensity: 1.75,
  });

  // 7. Armored Alien Crimson-Obsidian Outriggers & Blades
  const pirateArmor = new THREE.MeshStandardMaterial({
    color: new THREE.Color().setRGB(1.68, 0.84, 0.92),
    map: chitinAlb,
    normalMap: chitinNrm,
    normalScale: new THREE.Vector2(1.20, 1.20),
    metalness: 0.30,
    roughness: 0.54,
    envMapIntensity: 0.88,
  });

  // 8. Real Photorealistic Shattered-Planet Cratered Basalt Crust PBR
  const planetCrust = new THREE.MeshStandardMaterial({
    color: new THREE.Color().setRGB(1.72, 1.66, 1.60),
    map: planetAlb,
    normalMap: planetNrm,
    normalScale: new THREE.Vector2(1.50, 1.50),
    roughness: 0.88,
    metalness: 0.10,
    envMapIntensity: 0.58,
    flatShading: false,
  });

  // 9. Real Photorealistic Bleached Fossilized Cosmic-Leviathan Bone PBR
  const fossilBone = new THREE.MeshStandardMaterial({
    color: new THREE.Color().setRGB(1.18, 1.14, 1.08),
    map: boneAlb,
    normalMap: boneNrm,
    normalScale: new THREE.Vector2(1.30, 1.30),
    roughness: 0.82,
    metalness: 0.06,
    envMapIntensity: 0.50,
    flatShading: false,
  });

  // 10. Real Photorealistic Petrified Alien Titan Obsidian-Chitin Carapace PBR
  const chitinShell = new THREE.MeshStandardMaterial({
    color: new THREE.Color().setRGB(1.88, 1.94, 2.08),
    map: chitinAlb,
    normalMap: chitinNrm,
    normalScale: new THREE.Vector2(1.55, 1.55),
    roughness: 0.56,
    metalness: 0.28,
    envMapIntensity: 0.95,
    flatShading: false,
  });

  // 11. Real Photorealistic Stratified Shale + Glowing Raw Amber-Gold Keratin Ore Veins!
  const keratinOre = new THREE.MeshStandardMaterial({
    color: new THREE.Color().setRGB(1.65, 1.58, 1.48),
    map: keratinAlb,
    normalMap: keratinNrm,
    normalScale: new THREE.Vector2(1.55, 1.55),
    emissive: new THREE.Color('#ff9d36'),
    emissiveMap: keratinEms,
    emissiveIntensity: 0.92,
    roughness: 0.80,
    metalness: 0.16,
    envMapIntensity: 0.62,
    flatShading: false,
  });

  // 12. Exposed Rich Amber-Gold Keratin Crystal Strata Spires
  const keratinCrystal = new THREE.MeshStandardMaterial({
    color: new THREE.Color().setRGB(1.45, 1.08, 0.58),
    map: keratinAlb,
    normalMap: keratinNrm,
    normalScale: new THREE.Vector2(1.30, 1.30),
    emissive: new THREE.Color('#dc7f1e'),
    emissiveMap: keratinEms,
    emissiveIntensity: 1.35,
    roughness: 0.38,
    metalness: 0.28,
    envMapIntensity: 0.85,
    flatShading: false,
  });

  // 13. Real Travertine / Mineral Salt-Crust Banks around Geothermal Sweat Lagoons
  const saltCrust = new THREE.MeshStandardMaterial({
    color: new THREE.Color().setRGB(1.12, 1.09, 1.02),
    map: saltAlb,
    normalMap: saltNrm,
    normalScale: new THREE.Vector2(1.35, 1.35),
    roughness: 0.86,
    metalness: 0.06,
    envMapIntensity: 0.52,
    flatShading: false,
  });

  // 14. Cooled Cracked Volcanic Planetary Mantle Vein (warm fissure glow inside Moonlet rift)
  const magmaVein = new THREE.MeshStandardMaterial({
    color: new THREE.Color().setRGB(1.25, 0.78, 0.58),
    map: keratinAlb,
    normalMap: keratinNrm,
    normalScale: new THREE.Vector2(1.40, 1.40),
    emissive: new THREE.Color('#e8541e'),
    emissiveMap: keratinEms,
    emissiveIntensity: 1.55,
    roughness: 0.76,
    metalness: 0.16,
    envMapIntensity: 0.55,
    flatShading: false,
  });

  // 15. Floating Charred Obsidian Rock Splinters (orbiting T3 Dark Monoliths)
  const darkShard = new THREE.MeshStandardMaterial({
    color: new THREE.Color().setRGB(1.65, 1.58, 1.92),
    map: chitinAlb,
    normalMap: chitinNrm,
    normalScale: new THREE.Vector2(1.45, 1.45),
    emissive: new THREE.Color('#9642ee'),
    emissiveMap: keratinEms,
    emissiveIntensity: 1.05,
    roughness: 0.50,
    metalness: 0.28,
    envMapIntensity: 0.92,
    flatShading: false,
  });

  // 16. Sector 02 Viscous Golden-Amber Sebum Lipid Resin Ore clinging to Hair Cuticle Scales!
  const sebumOre = new THREE.MeshStandardMaterial({
    color: new THREE.Color().setRGB(1.62, 1.48, 1.18),
    map: sebumAlb,
    normalMap: sebumNrm,
    normalScale: new THREE.Vector2(1.55, 1.55),
    emissive: new THREE.Color('#f5b43c'),
    emissiveMap: sebumEms,
    emissiveIntensity: 1.05,
    roughness: 0.34,
    metalness: 0.14,
    envMapIntensity: 0.88,
    flatShading: false,
  });

  // 17. Sector 02 Bioluminescent Cyan-Violet Dark-Energy Condensate Mineral Crust (Requires Unlock!)
  const darkCondensate = new THREE.MeshStandardMaterial({
    color: new THREE.Color().setRGB(1.52, 1.62, 1.85),
    map: condAlb,
    normalMap: condNrm,
    normalScale: new THREE.Vector2(1.60, 1.60),
    emissive: new THREE.Color('#64f0ff'),
    emissiveMap: condEms,
    emissiveIntensity: 1.45,
    roughness: 0.32,
    metalness: 0.28,
    envMapIntensity: 1.0,
    flatShading: false,
  });

  // 18. Bespoke Ship PBR Sets (Gothic Player Cruiser + Texture-Driven Enemy Fleet!)
  const gothicHullSet = loadSobelPbrSet('./assets/textures_shared/tex_ship_gothic_hull.webp', {
    normalStrength: 2.8, makeEmissive: true, anisotropy: 4,
  });
  const gothicDishSet = loadSobelPbrSet('./assets/textures_shared/tex_ship_collector_dish.webp', {
    normalStrength: 2.7, clampEdge: true, anisotropy: 4,
  });
  const gothicTanksSet = loadSobelPbrSet('./assets/textures_shared/tex_ship_modules_atlas.webp', {
    normalStrength: 2.5, anisotropy: 4,
  });
  const enemyPirateSet = loadSobelPbrSet('./assets/textures_shared/tex_enemy_pirate_hull.webp', {
    normalStrength: 2.7, anisotropy: 4,
  });
  const enemyChitinSet = loadSobelPbrSet('./assets/textures_shared/tex_enemy_chitin_bio.webp', {
    normalStrength: 2.9, anisotropy: 4,
  });

  const gothicShipHull = new THREE.MeshStandardMaterial({
    color: new THREE.Color().setRGB(1.36, 1.32, 1.24),
    map: gothicHullSet.map,
    normalMap: gothicHullSet.normalMap,
    normalScale: new THREE.Vector2(1.40, 1.40),
    emissiveMap: gothicHullSet.emissiveMap,
    emissive: new THREE.Color('#ebb86a'),
    emissiveIntensity: 1.05,
    roughness: 0.62,
    metalness: 0.48,
    envMapIntensity: 0.95,
  });

  const gothicShipDish = new THREE.MeshStandardMaterial({
    color: new THREE.Color().setRGB(1.38, 1.30, 1.16),
    map: gothicDishSet.map,
    normalMap: gothicDishSet.normalMap,
    normalScale: new THREE.Vector2(1.45, 1.45),
    roughness: 0.56,
    metalness: 0.54,
    envMapIntensity: 0.95,
    side: THREE.DoubleSide,
  });

  const gothicShipTanks = new THREE.MeshStandardMaterial({
    color: new THREE.Color().setRGB(1.42, 1.32, 1.08),
    map: gothicTanksSet.map,
    normalMap: gothicTanksSet.normalMap,
    normalScale: new THREE.Vector2(1.30, 1.30),
    roughness: 0.58,
    metalness: 0.42,
    envMapIntensity: 0.90,
  });

  const enemyPirateHull = new THREE.MeshStandardMaterial({
    color: new THREE.Color().setRGB(1.44, 1.16, 1.14),
    map: enemyPirateSet.map,
    normalMap: enemyPirateSet.normalMap,
    normalScale: new THREE.Vector2(1.35, 1.35),
    emissive: new THREE.Color('#e8583c'),
    emissiveMap: pirateWindows,
    emissiveIntensity: 1.18,
    roughness: 0.60,
    metalness: 0.44,
    envMapIntensity: 0.92,
  });

  const enemyChitinBio = new THREE.MeshStandardMaterial({
    color: new THREE.Color().setRGB(1.48, 1.24, 1.42),
    map: enemyChitinSet.map,
    normalMap: enemyChitinSet.normalMap,
    normalScale: new THREE.Vector2(1.45, 1.45),
    emissive: new THREE.Color('#6b1f48'),
    emissiveIntensity: 0.36,
    roughness: 0.46,
    metalness: 0.36,
    envMapIntensity: 0.98,
  });

  // =========================================================================
  // Ultra-Light Distant Matte Material Set (LOD1 / LOD2 Far Landmarks & Props)
  // - Pure MeshLambertMaterial: ZERO normalMap, ZERO specular/GGX, ZERO PMREM IBL!
  // - Uses anisotropy=1 mipmap-softened albedo + scene FogExp2 for atmospheric soft-focus depth!
  // =========================================================================
  const distHullAlb    = loadSoftDistantTex('./assets/textures_shared/tex_industrial_hull.webp', { repeatX: 2, repeatY: 2 });
  const distPlanetAlb  = loadSoftDistantTex('./assets/textures_shared/tex_planet_crust.webp', { repeatX: 2, repeatY: 2 });
  const distBoneAlb    = loadSoftDistantTex('./assets/textures_shared/tex_fossil_bone.webp', { repeatX: 2, repeatY: 2 });
  const distChitinAlb  = loadSoftDistantTex('./assets/textures_shared/tex_obsidian_chitin.webp', { repeatX: 2, repeatY: 2 });
  const distKeratinAlb = loadSoftDistantTex('./assets/sector01_toe_crevice/tex_keratin_ore.webp', { repeatX: 1, repeatY: 1 });
  const distSebumAlb   = loadSoftDistantTex('./assets/sector02_dark_forest/tex_sebum_oil.webp', { repeatX: 1, repeatY: 1 });
  const distCondAlb    = loadSoftDistantTex('./assets/sector02_dark_forest/tex_dark_condensate.webp', { repeatX: 1, repeatY: 1 });

  const distant = {
    planetCrust: new THREE.MeshLambertMaterial({
      color: new THREE.Color().setRGB(1.42, 1.36, 1.34),
      map: distPlanetAlb,
    }),
    fossilBone: new THREE.MeshLambertMaterial({
      color: new THREE.Color().setRGB(1.06, 1.02, 0.98),
      map: distBoneAlb,
    }),
    chitinShell: new THREE.MeshLambertMaterial({
      color: new THREE.Color().setRGB(1.48, 1.50, 1.64),
      map: distChitinAlb,
    }),
    megastructureHull: new THREE.MeshLambertMaterial({
      color: new THREE.Color().setRGB(1.42, 1.45, 1.54),
      map: distHullAlb,
    }),
    cargoHull: new THREE.MeshLambertMaterial({
      color: new THREE.Color().setRGB(1.36, 1.05, 0.72),
      map: distHullAlb,
    }),
    darkIron: new THREE.MeshLambertMaterial({
      color: new THREE.Color().setRGB(1.02, 1.06, 1.14),
      map: distHullAlb,
    }),
    pirateHull: new THREE.MeshLambertMaterial({
      color: new THREE.Color().setRGB(1.32, 0.88, 0.92),
      map: distHullAlb,
    }),
    keratinOre: new THREE.MeshLambertMaterial({
      color: new THREE.Color().setRGB(1.42, 1.24, 0.96),
      map: distKeratinAlb,
      emissive: new THREE.Color('#5a3512'),
      emissiveIntensity: 0.45,
    }),
    keratinCrystal: new THREE.MeshLambertMaterial({
      color: new THREE.Color().setRGB(1.30, 0.95, 0.48),
      emissive: new THREE.Color('#8e4e10'),
      emissiveIntensity: 0.65,
    }),
    saltCrust: new THREE.MeshLambertMaterial({
      color: new THREE.Color().setRGB(1.02, 0.98, 0.94),
      map: distBoneAlb,
    }),
    sweatWater: new THREE.MeshLambertMaterial({
      color: new THREE.Color('#4a9d98'),
      emissive: new THREE.Color('#193c3e'),
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    }),
    darkMonolith: new THREE.MeshLambertMaterial({
      color: new THREE.Color().setRGB(1.22, 1.16, 1.48),
      map: distChitinAlb,
      emissive: new THREE.Color('#4c2078'),
      emissiveIntensity: 0.55,
    }),
    sebumOre: new THREE.MeshLambertMaterial({
      color: new THREE.Color().setRGB(1.40, 1.24, 0.88),
      map: distSebumAlb,
      emissive: new THREE.Color('#6a4510'),
      emissiveIntensity: 0.55,
    }),
    darkCondensate: new THREE.MeshLambertMaterial({
      color: new THREE.Color().setRGB(1.20, 1.38, 1.56),
      map: distCondAlb,
      emissive: new THREE.Color('#1d6878'),
      emissiveIntensity: 0.65,
    }),
  };

  _cachedIndustrial = {
    colonyHull,
    megastructureHull,
    cargoHull,
    darkIron,
    copperPipe,
    pirateHull,
    pirateArmor,
    planetCrust,
    fossilBone,
    chitinShell,
    keratinOre,
    keratinCrystal,
    saltCrust,
    magmaVein,
    darkShard,
    sebumOre,
    darkCondensate,
    gothicShipHull,
    gothicShipDish,
    gothicShipTanks,
    enemyPirateHull,
    enemyChitinBio,
    distant,
    // Raw textures exposed for per-node dynamic emissive materials (e.g. T3 Dark Monoliths & Condensate)
    textures: {
      chitinAlb,
      chitinNrm,
      keratinEms,
      planetAlb,
      planetNrm,
      sweatWaterAlb,
      sweatWaterNrm,
      sebumAlb,
      sebumNrm,
      sebumEms,
      condAlb,
      condNrm,
      condEms,
    },
  };
  return _cachedIndustrial;
}
