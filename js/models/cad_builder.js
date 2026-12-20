import * as THREE from '../../vendor/three/build/three.module.js';

/**
 * High-Precision Megalophobia Heavy-Industrial CAD & Photorealistic PBR Kit (face/CITY Aesthetic Edition)
 * - Unified weathered warm-graphite / oxidized cast-iron monochrome steel palette (zero glossy blue/toy blocks!)
 * - Real 1024×1024 riveted hull normal & albedo maps desaturated into dusty gunmetal-graphite
 * - Real-time WebGL2 `fwidth(vNormal)` curvature dry-brushed metallic edge-wear highlights on every bevel & seam!
 * - Ultra-fine low-saturation microscopic pinpoint window dust (`microDeckHull` / `microDeckViolet`)
 * - Reusable `addMegaSmokestack` + `addMicroTowerCrane` (tiny spider-thin construction cranes for scale!)
 */

const _texLoader = new THREE.TextureLoader();

function loadRealPbrTex(relPath, { isSRGB = false, repeat = 1.0, anisotropy = 8 } = {}) {
  const url = new URL(relPath, import.meta.url).href;
  const tex = _texLoader.load(url);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = anisotropy;
  if (isSRGB) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Loads a bespoke AI-generated seamless albedo texture and derives a 100% pixel-aligned
// Sobel Normal Map (and optional pinpoint window Emissive Map) directly on load!
function loadBespokePbrSet(relPath, { repeat = 1.0, normalStrength = 2.6, makeEmissive = false } = {}) {
  const url = new URL(relPath, import.meta.url).href;
  const setupTex = (t, isSRGB) => {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat, repeat);
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.anisotropy = 8;
    if (isSRGB) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };

  // Flat-normal 2x2 placeholder until image loads (~15ms)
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

    // 1. Toroidal Sobel Normal Map aligned pixel-for-pixel with panel seams & louvers
    nCanvas.width = nCanvas.height = S;
    const ng = nCanvas.getContext('2d');
    const nImg = ng.createImageData(S, S);
    const nd = nImg.data;
    for (let y = 0; y < S; y++) {
      const ym = (y - 1 + S) % S, yp = (y + 1) % S;
      for (let x = 0; x < S; x++) {
        const xm = (x - 1 + S) % S, xp = (x + 1) % S;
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

    // 2. Optional microscopic pinpoint lit window extraction for city facades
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
        const m = Math.max(0, Math.min(1, (mx - 0.54) * 4.2)) * Math.max(0, Math.min(1, (sat - 0.07) * 5.2 + (mx - 0.78) * 3.5));
        ed[o]     = Math.min(255, Math.round(r * m * 390));
        ed[o + 1] = Math.min(255, Math.round(g * m * 390));
        ed[o + 2] = Math.min(255, Math.round(b * m * 390));
        ed[o + 3] = 255;
      }
      eg.putImageData(eImg, 0, 0);
      emissiveMap.needsUpdate = true;
    }
  }), true);

  return { map, normalMap, emissiveMap };
}

// ==================== 1. ULTRA-FINE MICROSCOPIC MULTI-DECK WINDOW DUST (face/CITY Style) ====================
// Dense razor-thin horizontal gallery bands filled with tiny 2px dusty pale-cyan & warm-ivory window specks!
function makeMicroPortholeEmissiveTex({ seed = 2077, primaryHex = '#cdeef8', secondaryHex = '#f2d9ae', density = 1.0 } = {}) {
  const S = 1024;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  g.fillStyle = '#000000';
  g.fillRect(0, 0, S, S);

  let s = seed >>> 0;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

  const tiers = 44; // Ultra-dense 44 microscopic floor bands per tile!
  const th = S / tiers;
  const bays = 32;
  const bw = S / bays;

  for (let t = 0; t < tiers; t++) {
    // Structural dark mechanical deck dividers every 4-6 floors
    if (t % 5 === 0 || rnd() < 0.24) continue;
    const y = Math.floor(t * th + th * 0.45);
    for (let b = 0; b < bays; b++) {
      if (rnd() > 0.46 * density) continue;
      const bx = Math.floor(b * bw);
      const col = rnd() < 0.58 ? primaryHex : secondaryHex;
      const litCount = 2 + Math.floor(rnd() * 4);
      g.fillStyle = col;
      for (let k = 0; k < litCount; k++) {
        if (rnd() < 0.28) continue;
        const px = bx + 2 + k * 5;
        if (px + 3 < bx + bw - 2) {
          g.globalAlpha = 0.48 + rnd() * 0.48;
          g.fillRect(px, y, 2.8, 1.8);
        }
      }
    }
  }
  // Very subtle sparse red warning pinpoints
  g.globalAlpha = 0.85;
  g.fillStyle = '#d9483b';
  for (let i = 0; i < 18; i++) {
    g.fillRect(Math.floor(rnd() * (S - 8)), Math.floor(rnd() * (S - 8)), 2.5, 2.0);
  }
  g.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

// Recessed incandescent industrial furnace / exhaust grate texture (subdued & heavy!)
function makeFurnaceGrateTex({ glowHex = '#d9581c', coreHex = '#f0a64b' } = {}) {
  const S = 256;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  const rad = g.createRadialGradient(S * 0.5, S * 0.5, 6, S * 0.5, S * 0.5, S * 0.5);
  rad.addColorStop(0.0, coreHex);
  rad.addColorStop(0.50, glowHex);
  rad.addColorStop(1.0, '#1a1210');
  g.fillStyle = rad;
  g.fillRect(0, 0, S, S);

  // Heavy dark cast-iron grate bars
  g.strokeStyle = '#181819';
  g.lineWidth = 12;
  for (let i = 0; i <= S; i += 32) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i, S); g.stroke();
    g.beginPath(); g.moveTo(0, i); g.lineTo(S, i); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// Weathered, muted industrial caution stripes (dusty ochre-tan on charcoal, never bright toy yellow!)
function makeHazardStripeTex() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#232324';
  g.fillRect(0, 0, 256, 64);
  g.fillStyle = '#8d7a52';
  for (let x = -64; x < 320; x += 32) {
    g.beginPath();
    g.moveTo(x, 0); g.lineTo(x + 14, 0);
    g.lineTo(x - 18, 64); g.lineTo(x - 32, 64);
    g.closePath();
    g.fill();
  }
  // Heavy industrial grime scuffing
  g.fillStyle = 'rgba(20,20,20,0.42)';
  g.fillRect(0, 0, 256, 12);
  g.fillRect(0, 52, 256, 12);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 1);
  return t;
}

function makeGratingTex() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#1d1d1e';
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = '#52514e';
  g.lineWidth = 3;
  for (let i = 0; i <= 256; i += 16) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke();
    g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 3);
  t.anisotropy = 8;
  return t;
}

/**
 * face/CITY Signature Weathered Brutalist Cast-Iron Shader Hook:
 * 1. Neutralizes any cold blue cast from tex_industrial_hull.jpg into warm weathered graphite-steel
 * 2. Computes REAL-TIME geometric bevel curvature via `fwidth(vNormal)` for dusty dry-brushed edge wear!
 * 3. Adds subtle top-down dust catch & dark lower crevice grounding!
 */
function applyWeatheredMonolithShader(mat, {
  desat = 0.82,
  warmTint = new THREE.Color(1.03, 1.01, 0.96),
  wearStrength = 0.55,
  wearColor = new THREE.Color('#b4b2ab'),
} = {}) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uDesat = { value: desat };
    shader.uniforms.uWarmTint = { value: warmTint };
    shader.uniforms.uWearStr = { value: wearStrength };
    shader.uniforms.uWearCol = { value: wearColor };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vMonoWorldN;`)
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>\nvMonoWorldN = normalize(mat3(modelMatrix) * objectNormal);`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform float uDesat;\nuniform vec3 uWarmTint;\nuniform float uWearStr;\nuniform vec3 uWearCol;\nvarying vec3 vMonoWorldN;`)
      .replace('#include <map_fragment>', `
        #include <map_fragment>
        // Preserve rich bespoke weathered warm-graphite texture while harmonizing tone & subtle dust/soot gradient
        float lumaM = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
        vec3 lifted = mix(diffuseColor.rgb, vec3(lumaM), uDesat * 0.45);
        lifted = pow(max(lifted, vec3(0.0001)), vec3(0.88)) * 1.12;
        diffuseColor.rgb = lifted * uWarmTint;
        // Subtle dusty grime gradient (dusty light catch on upper bevels, deeper oil soot underneath)
        float upDust = smoothstep(0.30, 0.92, vMonoWorldN.y);
        float underSoot = smoothstep(-0.15, -0.85, vMonoWorldN.y);
        diffuseColor.rgb *= (1.0 + upDust * 0.18 - underSoot * 0.22);
      `)
      .replace('#include <dithering_fragment>', `
        // Real-time geometric bevel dry-brush edge wear (fwidth normal curvature!)
        vec3 nF = normalize(vNormal);
        float edgeCurv = clamp(length(fwidth(nF)) * 2.5, 0.0, 1.0);
        float dryBrush = smoothstep(0.12, 0.64, edgeCurv);
        float grazing = pow(clamp(1.0 - abs(nF.z), 0.0, 1.0), 3.6) * 0.36;
        gl_FragColor.rgb += uWearCol * (dryBrush * 0.36 + grazing * 0.16) * uWearStr;
        #include <dithering_fragment>
      `);
  };
  return mat;
}

export function createIndustrialPalette() {
  // BESPOKE AI-GENERATED 1024×1024 Seamless Brutalist Cast-Iron, Facade & Deck PBR Sets!
  const steelSet  = loadBespokePbrSet('../../assets/textures_shared/tex_brutalist_steel_albedo.webp',  { repeat: 1.0, normalStrength: 2.8, makeEmissive: false });
  const facadeSet = loadBespokePbrSet('../../assets/textures_shared/tex_tinycity_facade_albedo.webp',  { repeat: 1.0, normalStrength: 3.0, makeEmissive: true });
  const deckSet   = loadBespokePbrSet('../../assets/textures_shared/tex_tinycity_deck_albedo.webp',    { repeat: 1.0, normalStrength: 2.5, makeEmissive: false });

  const hullAlb  = steelSet.map;
  const hullNrm  = steelSet.normalMap;
  const chitAlb  = loadRealPbrTex('../../assets/textures_shared/tex_obsidian_chitin.webp',        { isSRGB: true,  repeat: 1.0 });
  const chitNrm  = loadRealPbrTex('../../assets/textures_shared/tex_obsidian_chitin_normal.webp', { isSRGB: false, repeat: 1.0 });
  const crustNrm = loadRealPbrTex('../../assets/textures_shared/tex_planet_crust_normal.webp',    { isSRGB: false, repeat: 1.0 });

  const microCyanEmi   = makeMicroPortholeEmissiveTex({ seed: 2077, primaryHex: '#bdeaf7', secondaryHex: '#ecd2a2', density: 1.10 });
  const microVioletEmi = makeMicroPortholeEmissiveTex({ seed: 4099, primaryHex: '#e6c99a', secondaryHex: '#c8a2e6', density: 1.05 });
  const furnaceGrateTex = makeFurnaceGrateTex({ glowHex: '#cf541c', coreHex: '#eda24a' });
  const hazardTex = makeHazardStripeTex();
  const gratingTex = makeGratingTex();

  // 1. Primary Weathered Warm-Graphite Cast-Iron Armor (face/CITY Signature Steel!)
  const gunmetal = applyWeatheredMonolithShader(new THREE.MeshStandardMaterial({
    map: hullAlb,
    normalMap: hullNrm,
    normalScale: new THREE.Vector2(1.50, 1.50),
    color: 0xc2c0ba,
    roughness: 0.68,
    metalness: 0.50,
    envMapIntensity: 0.85,
  }), { desat: 0.86, wearStrength: 0.62 });

  // 2. Deep Oxidized Carbon-Iron Structural Chassis & Buttresses
  const darkChassis = applyWeatheredMonolithShader(new THREE.MeshStandardMaterial({
    map: hullAlb,
    normalMap: hullNrm,
    normalScale: new THREE.Vector2(1.55, 1.55),
    color: 0x868582,
    roughness: 0.72,
    metalness: 0.54,
    envMapIntensity: 0.78,
  }), { desat: 0.90, wearStrength: 0.58 });

  // 3. Dry-Brushed Light Weathered Titanium-Concrete Trim & Structural Flanges
  const titaniumTrim = applyWeatheredMonolithShader(new THREE.MeshStandardMaterial({
    map: hullAlb,
    normalMap: hullNrm,
    normalScale: new THREE.Vector2(1.30, 1.30),
    color: 0xdedcd6,
    roughness: 0.60,
    metalness: 0.58,
    envMapIntensity: 0.95,
  }), { desat: 0.82, wearStrength: 0.68, wearColor: new THREE.Color('#d2d0c8') });

  // 4. Oxidized Weathered Gunmetal-Bronze Industrial Piping (subtle aged rust-brass, never bright toy copper!)
  const bronzePipe = applyWeatheredMonolithShader(new THREE.MeshStandardMaterial({
    map: hullAlb,
    normalMap: hullNrm,
    normalScale: new THREE.Vector2(1.15, 1.15),
    color: 0xb8a38c,
    roughness: 0.58,
    metalness: 0.62,
    envMapIntensity: 0.95,
  }), { desat: 0.45, warmTint: new THREE.Color(1.06, 0.98, 0.88), wearStrength: 0.52, wearColor: new THREE.Color('#c9bda8') });

  // 5. Dusty Weathered Industrial Concrete-Ceramic Shielding (muted grey-stone, zero stark plastic white!)
  const ceramicIvory = applyWeatheredMonolithShader(new THREE.MeshStandardMaterial({
    map: hullAlb,
    normalMap: hullNrm,
    normalScale: new THREE.Vector2(1.10, 1.10),
    color: 0xd0cdc5,
    roughness: 0.70,
    metalness: 0.34,
    envMapIntensity: 0.80,
  }), { desat: 0.80, warmTint: new THREE.Color(1.04, 1.02, 0.97), wearStrength: 0.48, wearColor: new THREE.Color('#dfddd6') });

  // 6. KILOMETER-SCALE MICRO-WINDOW WEATHERED SUPERSTRUCTURE HULLS (bespoke AI facade + pinpoint window dust!)
  const microDeckHull = applyWeatheredMonolithShader(new THREE.MeshStandardMaterial({
    map: facadeSet.map,
    normalMap: facadeSet.normalMap,
    normalScale: new THREE.Vector2(1.40, 1.40),
    emissiveMap: microCyanEmi,
    emissive: new THREE.Color('#ffffff'),
    emissiveIntensity: 1.35,
    color: 0xd0cec8,
    roughness: 0.70,
    metalness: 0.44,
    envMapIntensity: 0.80,
  }), { desat: 0.35, wearStrength: 0.50 });

  const microDeckViolet = applyWeatheredMonolithShader(new THREE.MeshStandardMaterial({
    map: facadeSet.map,
    normalMap: facadeSet.normalMap,
    normalScale: new THREE.Vector2(1.40, 1.40),
    emissiveMap: microVioletEmi,
    emissive: new THREE.Color('#ffffff'),
    emissiveIntensity: 1.35,
    color: 0xc2c0ba,
    roughness: 0.70,
    metalness: 0.46,
    envMapIntensity: 0.80,
  }), { desat: 0.35, wearStrength: 0.50 });

  // 6B. COMPACT TINY-CITY URBAN DECK & MICRO-FACADE MATERIALS (exact face/CITY/tinycity aesthetic!)
  const urbanDeck = applyWeatheredMonolithShader(new THREE.MeshStandardMaterial({
    map: deckSet.map,
    normalMap: deckSet.normalMap,
    normalScale: new THREE.Vector2(1.35, 1.35),
    color: 0xd8d6d0,
    roughness: 0.78,
    metalness: 0.30,
    envMapIntensity: 0.75,
  }), { desat: 0.25, wearStrength: 0.44 });

  const tinyCityFacade = applyWeatheredMonolithShader(new THREE.MeshStandardMaterial({
    map: facadeSet.map,
    normalMap: facadeSet.normalMap,
    normalScale: new THREE.Vector2(1.45, 1.45),
    emissiveMap: facadeSet.emissiveMap,
    emissive: new THREE.Color('#ffffff'),
    emissiveIntensity: 1.55,
    color: 0xdad7d0,
    roughness: 0.72,
    metalness: 0.40,
    envMapIntensity: 0.78,
  }), { desat: 0.20, wearStrength: 0.56 });

  const canalGlow = new THREE.MeshStandardMaterial({
    color: 0x62e5f5,
    emissive: new THREE.Color('#2ec9e6'),
    emissiveIntensity: 1.55,
    roughness: 0.18,
    metalness: 0.10,
  });

  const bioSerum = new THREE.MeshStandardMaterial({
    color: 0x52dfa8,
    emissive: new THREE.Color('#24b886'),
    emissiveIntensity: 1.15,
    roughness: 0.22,
    metalness: 0.10,
    transparent: true,
    opacity: 0.90,
  });

  // 7. Soot-Weathered Cast-Iron Smokestack Shell
  const smokestackSteel = applyWeatheredMonolithShader(new THREE.MeshStandardMaterial({
    map: hullAlb,
    normalMap: hullNrm,
    normalScale: new THREE.Vector2(1.65, 1.65),
    color: 0x9c9b97,
    roughness: 0.72,
    metalness: 0.54,
    envMapIntensity: 0.82,
  }), { desat: 0.90, wearStrength: 0.64 });

  // 8. Muted Industrial Ochre-Steel & Olive-Graphite Accents (subdued, realistic weathered paint!)
  const industrialYellow = applyWeatheredMonolithShader(new THREE.MeshStandardMaterial({
    map: hullAlb,
    normalMap: hullNrm,
    normalScale: new THREE.Vector2(1.30, 1.30),
    color: 0xbfa978,
    roughness: 0.66,
    metalness: 0.44,
    envMapIntensity: 0.85,
  }), { desat: 0.38, warmTint: new THREE.Color(1.06, 1.00, 0.86), wearStrength: 0.52, wearColor: new THREE.Color('#cfc6ae') });

  const acidArmor = applyWeatheredMonolithShader(new THREE.MeshStandardMaterial({
    map: hullAlb,
    normalMap: hullNrm,
    normalScale: new THREE.Vector2(1.50, 1.50),
    color: 0xabaead,
    roughness: 0.70,
    metalness: 0.50,
    envMapIntensity: 0.84,
  }), { desat: 0.78, warmTint: new THREE.Color(1.00, 1.02, 0.96), wearStrength: 0.60 });

  const crudeOil = applyWeatheredMonolithShader(new THREE.MeshStandardMaterial({
    map: chitAlb,
    normalMap: chitNrm,
    normalScale: new THREE.Vector2(1.10, 1.10),
    color: 0x626266,
    roughness: 0.46,
    metalness: 0.52,
    envMapIntensity: 1.05,
  }), { desat: 0.85, wearStrength: 0.48 });

  const furnaceGrate = new THREE.MeshStandardMaterial({
    map: furnaceGrateTex,
    emissiveMap: furnaceGrateTex,
    emissive: new THREE.Color('#d95a1e'),
    emissiveIntensity: 1.25,
    roughness: 0.58,
    metalness: 0.38,
  });

  const hazardTrim = new THREE.MeshStandardMaterial({
    map: hazardTex,
    normalMap: crustNrm,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.72,
    metalness: 0.30,
  });

  const grating = new THREE.MeshStandardMaterial({
    map: gratingTex,
    normalMap: hullNrm,
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughness: 0.68,
    metalness: 0.58,
  });

  const glassVessel = new THREE.MeshPhysicalMaterial({
    color: 0xcbd5dc,
    roughness: 0.14,
    metalness: 0.08,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
    envMapIntensity: 1.35,
    side: THREE.DoubleSide,
  });

  // Restrained, Classy Recessed Energy / Fluid Cores (distinct per sector without neon toy glare!)
  const frankincenseLiquid = new THREE.MeshStandardMaterial({
    color: 0xe8d5b8,
    emissive: new THREE.Color('#c89250'),
    emissiveIntensity: 0.74,
    roughness: 0.32,
    metalness: 0.08,
    transparent: true,
    opacity: 0.88,
  });

  const frankincenseMist = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#ebd5b0'),
    transparent: true,
    opacity: 0.18,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const acidLiquid = new THREE.MeshStandardMaterial({
    color: 0xbac758,
    emissive: new THREE.Color('#8c9e2a'),
    emissiveIntensity: 0.78,
    roughness: 0.28,
    metalness: 0.08,
    transparent: true,
    opacity: 0.88,
  });

  const acidGlow = new THREE.MeshStandardMaterial({
    color: 0xcfd972,
    emissive: new THREE.Color('#9fb332'),
    emissiveIntensity: 1.05,
    roughness: 0.28,
  });

  const acidMist = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#c2d656'),
    transparent: true,
    opacity: 0.14,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  // face/CITY signature cool recessed ice-cyan energy/brine glow!
  const brineLiquid = new THREE.MeshStandardMaterial({
    color: 0x4db5c2,
    emissive: new THREE.Color('#2c8fa3'),
    emissiveIntensity: 0.76,
    roughness: 0.22,
    metalness: 0.12,
    transparent: true,
    opacity: 0.90,
  });

  const flareGlow = new THREE.MeshStandardMaterial({
    color: 0xe6914c,
    emissive: new THREE.Color('#cf541e'),
    emissiveIntensity: 1.35,
    roughness: 0.28,
  });

  const flareCore = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#f0c078'),
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const pheromoneViolet = new THREE.MeshStandardMaterial({
    color: 0xbfa0d4,
    emissive: new THREE.Color('#8e52b5'),
    emissiveIntensity: 0.95,
    roughness: 0.30,
  });

  const amberGlow = new THREE.MeshStandardMaterial({
    color: 0xebd09a,
    emissive: new THREE.Color('#cc8a36'),
    emissiveIntensity: 1.15,
    roughness: 0.26,
  });

  const pearlGlow = new THREE.MeshStandardMaterial({
    color: 0xe8d5b8,
    emissive: new THREE.Color('#bd8542'),
    emissiveIntensity: 0.72,
    roughness: 0.32,
  });

  const tealBeacon = new THREE.MeshStandardMaterial({
    color: 0x8de2f2,
    emissive: new THREE.Color('#4ab6cf'),
    emissiveIntensity: 1.25,
    roughness: 0.22,
  });

  const redValve = new THREE.MeshStandardMaterial({
    color: 0xb84840,
    emissive: new THREE.Color('#d9382e'),
    emissiveIntensity: 0.85,
    roughness: 0.42,
    metalness: 0.38,
  });

  const workLamp = new THREE.MeshStandardMaterial({
    color: 0xf5e8d0,
    emissive: new THREE.Color('#e0b472'),
    emissiveIntensity: 1.40,
    roughness: 0.20,
  });

  const clayMat = new THREE.MeshStandardMaterial({
    color: 0xe2e4e8,
    roughness: 0.78,
    metalness: 0.04,
    envMapIntensity: 0.40,
  });

  const clayGlassMat = new THREE.MeshStandardMaterial({
    color: 0xc8ced8,
    roughness: 0.35,
    metalness: 0.08,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
  });

  return {
    gunmetal,
    darkChassis,
    titaniumTrim,
    bronzePipe,
    ceramicIvory,
    microDeckHull,
    microDeckViolet,
    urbanDeck,
    tinyCityFacade,
    canalGlow,
    bioSerum,
    smokestackSteel,
    furnaceGrate,
    industrialYellow,
    acidArmor,
    hazardTrim,
    grating,
    glassVessel,
    frankincenseLiquid,
    frankincenseMist,
    acidLiquid,
    acidGlow,
    acidMist,
    brineLiquid,
    crudeOil,
    flareGlow,
    flareCore,
    pheromoneViolet,
    amberGlow,
    pearlGlow,
    tealBeacon,
    redValve,
    workLamp,
    clayMat,
    clayGlassMat,
  };
}

// ==================== 2. WORLD-SCALED UV PROJECTION & PRECISION GEOMETRY HELPERS ====================
export function applyWorldBoxUVs(geo, tileMeters = 1.65) {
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

export function makeBeveledOctagon(radius, height, bevel = 0.08) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    const x = Math.cos(a) * radius;
    const y = Math.sin(a) * radius;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.02, height - bevel * 2),
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, bevel, 0);
  geo.computeVertexNormals();
  return applyWorldBoxUVs(geo, 1.55);
}

export function makeChamferedBox(w, h, d, bevel = 0.04, tileMeters = 1.55) {
  const hw = Math.max(0.01, w * 0.5 - bevel);
  const hd = Math.max(0.01, d * 0.5 - bevel);
  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hd);
  shape.lineTo(hw, -hd);
  shape.lineTo(hw, hd);
  shape.lineTo(-hw, hd);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.01, h - bevel * 2),
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, bevel - h * 0.5, 0);
  geo.computeVertexNormals();
  return applyWorldBoxUVs(geo, tileMeters);
}

export function makePipeFromPoints(points, radius = 0.075, tubularSegs = 28, radialSegs = 12) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(p[0], p[1], p[2])));
  return new THREE.TubeGeometry(curve, tubularSegs, radius, radialSegs, false);
}

/**
 * Reusable Brutalist Megalophobia Heavy-Metal Industrial Smokestack (巨型重金屬工業煙囪總成)
 */
export function addMegaSmokestack(b, {
  x = 0, y = 0, z = 0,
  baseR = 0.46, topR = 0.28, height = 5.4,
  ribs = 8,
  hasGlowThroat = true,
  collarMatKey = 'bronzePipe',
  label = '巨型重金屬工業煙囪',
} = {}, palette) {
  const grp = new THREE.Group();
  grp.position.set(x, y, z);

  const stackMat = palette.smokestackSteel || palette.darkChassis;
  const collarMat = palette[collarMatKey] || palette.titaniumTrim;

  const breechH = Math.max(0.55, height * 0.16);
  const breech = new THREE.Mesh(makeBeveledOctagon(baseR * 1.24, breechH, 0.045), palette.darkChassis);
  grp.add(breech);

  const pts = [
    new THREE.Vector2(baseR * 1.06, breechH - 0.04),
    new THREE.Vector2(baseR * 0.96, height * 0.34),
    new THREE.Vector2(baseR * 1.02, height * 0.36),
    new THREE.Vector2(baseR * 1.02, height * 0.40),
    new THREE.Vector2(baseR * 0.86, height * 0.42),
    new THREE.Vector2(topR * 1.18, height * 0.72),
    new THREE.Vector2(topR * 1.24, height * 0.74),
    new THREE.Vector2(topR * 1.24, height * 0.78),
    new THREE.Vector2(topR * 1.02, height * 0.80),
    new THREE.Vector2(topR * 0.98, height * 0.92),
    new THREE.Vector2(topR * 1.22, height * 0.96),
    new THREE.Vector2(topR * 1.22, height),
    new THREE.Vector2(topR * 0.86, height),
    new THREE.Vector2(topR * 0.82, height * 0.88),
  ];
  const shaftGeo = scaleRadialUVs(new THREE.LatheGeometry(pts, 28), (baseR + topR) * 0.5, height, 1.35);
  grp.add(new THREE.Mesh(shaftGeo, stackMat));

  const ribLen = height * 0.78;
  const tilt = Math.atan2(baseR - topR, ribLen);
  const ribGeo = makeChamferedBox(0.065, ribLen, 0.095, 0.01, 1.4);
  for (let i = 0; i < ribs; i++) {
    const a = (i * Math.PI * 2) / ribs;
    const midR = (baseR * 0.96 + topR * 1.04) * 0.5;
    const rib = new THREE.Mesh(ribGeo, i % 2 === 0 ? palette.darkChassis : palette.gunmetal);
    rib.position.set(Math.cos(a) * midR, breechH + ribLen * 0.48, Math.sin(a) * midR);
    rib.rotation.y = -a + Math.PI / 2;
    rib.rotation.x = tilt;
    grp.add(rib);
  }

  for (const frac of [0.24, 0.46, 0.68, 0.88]) {
    const rAt = baseR + (topR - baseR) * frac + 0.045;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(rAt, 0.036, 8, 28), collarMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = height * frac;
    grp.add(ring);
  }

  const crownGeo = new THREE.CylinderGeometry(topR * 1.28, topR * 1.18, height * 0.08, 24, 1, true);
  const crown = new THREE.Mesh(crownGeo, palette.darkChassis);
  crown.position.y = height * 0.96;
  grp.add(crown);

  if (hasGlowThroat) {
    const grate = new THREE.Mesh(
      new THREE.CylinderGeometry(topR * 0.84, topR * 0.84, 0.06, 20),
      palette.furnaceGrate || palette.flareGlow
    );
    grate.position.y = height - 0.14;
    grate.userData.pbrMat = grate.material;
    grp.add(grate);
  }

  const beaconMat = palette.redValve || palette.flareGlow;
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2 + Math.PI / 4;
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.030, 8, 6), beaconMat);
    dot.position.set(Math.cos(a) * (topR * 1.24), height + 0.04, Math.sin(a) * (topR * 1.24));
    dot.userData.pbrMat = beaconMat;
    grp.add(dot);
  }

  b.addGroup(grp, { label });
  return grp;
}

/**
 * face/CITY Signature Megalophobia Scale Prop: Wafer-Thin Miniature Construction Tower Crane (極微小工地塔吊!)
 * Perching tiny delicate tower cranes on the ledges/feet of a megastructure immediately sells kilometer-scale mass!
 */
export function addMicroTowerCrane(b, {
  x = 0, y = 0, z = 0,
  mastH = 0.42, jibLen = 0.44, rotY = 0,
  label = '微型工地塔吊（巨物尺度對照）',
} = {}, palette) {
  const grp = new THREE.Group();
  grp.position.set(x, y, z);
  grp.rotation.y = rotY;
  const mat = palette.titaniumTrim;
  const dark = palette.darkChassis;

  const mast = new THREE.Mesh(new THREE.BoxGeometry(0.026, mastH, 0.026), mat);
  mast.position.y = mastH * 0.5; grp.add(mast);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.045, 0.055), dark);
  cab.position.set(0, mastH - 0.03, 0); grp.add(cab);
  const jib = new THREE.Mesh(new THREE.BoxGeometry(jibLen, 0.022, 0.024), mat);
  jib.position.set(jibLen * 0.30, mastH, 0); grp.add(jib);
  const cw = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.04), dark);
  cw.position.set(-jibLen * 0.22, mastH, 0); grp.add(cw);
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, mastH * 0.55, 5), dark);
  cable.position.set(jibLen * 0.68, mastH - mastH * 0.28, 0); grp.add(cable);

  b.addGroup(grp, { label });
  return grp;
}

// ==================== 3. OPERATION-RECORDING STUDIO BUILDER ====================
export class StudioBuilder {
  constructor(palette) {
    this.palette = palette;
    this.root = new THREE.Group();
    this.ops = [];
    this.currentStage = 1;
    this.stageNames = {};
    this.animatedParts = [];
  }

  setStage(stageNum, stageTitle) {
    this.currentStage = stageNum;
    this.stageNames[stageNum] = stageTitle;
  }

  add(geo, matKey, {
    pos = [0, 0, 0],
    rot = [0, 0, 0],
    scale = [1, 1, 1],
    label = 'part',
    castShadow = true,
    receiveShadow = true,
    isGlass = false,
    anim = null,
  } = {}) {
    const mat = typeof matKey === 'string' ? this.palette[matKey] : matKey;
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.rotation.set(rot[0], rot[1], rot[2]);
    mesh.scale.set(scale[0], scale[1], scale[2]);
    mesh.castShadow = castShadow && !isGlass;
    mesh.receiveShadow = receiveShadow && !isGlass;
    mesh.userData = {
      stage: this.currentStage,
      opIndex: this.ops.length,
      label,
      pbrMat: mat,
      isGlass,
    };
    this.root.add(mesh);
    this.ops.push({ mesh, stage: this.currentStage, label, pbrMat: mat, isGlass });
    if (anim) {
      this.animatedParts.push({ mesh, anim, basePos: mesh.position.clone(), baseRot: mesh.rotation.clone() });
    }
    return mesh;
  }

  addGroup(group, { label = 'assembly', anim = null } = {}) {
    group.userData = { stage: this.currentStage, opIndex: this.ops.length, label, isGroup: true };
    group.traverse(ch => {
      if (ch.isMesh) {
        ch.castShadow = !ch.userData.isGlass;
        ch.receiveShadow = !ch.userData.isGlass;
        if (!ch.userData.pbrMat) ch.userData.pbrMat = ch.material;
      }
    });
    this.root.add(group);
    this.ops.push({ mesh: group, stage: this.currentStage, label, isGroup: true });
    if (anim) {
      this.animatedParts.push({ mesh: group, anim, basePos: group.position.clone(), baseRot: group.rotation.clone() });
    }
    return group;
  }

  addRadial(count, buildFn, { startAngle = 0 } = {}) {
    for (let i = 0; i < count; i++) {
      const angle = startAngle + (i * Math.PI * 2) / count;
      buildFn(i, angle, Math.cos(angle), Math.sin(angle));
    }
  }

  applyRenderMode(mode) {
    const isClay = (mode === 'clay');
    const isWire = (mode === 'wire');
    const setMeshMat = (m, pbrMat, isGlass) => {
      if (isClay) {
        m.material = isGlass ? this.palette.clayGlassMat : this.palette.clayMat;
        m.material.wireframe = false;
      } else {
        m.material = pbrMat;
        m.material.wireframe = isWire;
      }
    };
    for (const op of this.ops) {
      if (op.isGroup) {
        op.mesh.traverse(ch => {
          if (ch.isMesh) setMeshMat(ch, ch.userData.pbrMat || ch.material, !!ch.userData.isGlass);
        });
      } else {
        setMeshMat(op.mesh, op.pbrMat, op.isGlass);
      }
    }
  }

  setVisibleOpCount(count) {
    for (let i = 0; i < this.ops.length; i++) {
      this.ops[i].mesh.visible = i < count;
    }
  }

  getStats() {
    let tris = 0;
    const addGeoTris = (g) => {
      if (!g) return;
      if (g.index) tris += g.index.count / 3;
      else if (g.attributes.position) tris += g.attributes.position.count / 3;
    };
    for (const op of this.ops) {
      if (op.isGroup) op.mesh.traverse(ch => { if (ch.isMesh) addGeoTris(ch.geometry); });
      else addGeoTris(op.mesh.geometry);
    }
    return { opCount: this.ops.length, tris: Math.round(tris) };
  }
}
