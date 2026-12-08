/**
 * GIANTESS ECOLOGY — Standalone Experimental 3D Scale Comparator (`[TEST]`)
 * -------------------------------------------------------------------------
 * 100% DECOUPLED & TRIVIALLY REMOVABLE:
 * - Lazy-loaded only when the user opens the Codex "Scale Compare" tab.
 * - Uses its own isolated, single-pass lightweight WebGLRenderer (no post-FX)
 *   and owns 100% of its geometries, materials, and textures.
 * - Calling `unmount()` cancels RAF and disposes EVERY GPU resource + loses the
 *   WebGL context so residual memory drops back to zero immediately.
 * - Includes ONLY entities with real in-game 3D models (exact same geometry &
 *   scale ratios as `starship.js`, `enemies.js`, `extractionWorld.js`,
 *   `darkForestWorld.js`), plus Alicia's Hair Strand represented by its real
 *   cutout texture (`hair_pillar_card.png`) at true 500 km diameter.
 * - Scene Scale Calibration: 1.0 world unit = 1.0 km (Player Starship ≈ 2.02 km).
 */

import * as THREE from 'three';

const AU_KM = 149597870; // ~1 Astronomical Unit in km (Alicia estimated scale)

// Bilingual localized labels self-contained inside this module for zero external coupling!
const COPY = {
  'zh-Hant': {
    testBadge: 'TEST · 獨立測試模組（離開即釋放顯存）',
    modeVs: '對比星艦 (1:1)',
    modeAll: '全模型並列',
    earthToggleOn: '地球高山參照：開',
    earthToggleOff: '地球高山參照：關',
    resetCam: '重置視角',
    hint: '左鍵拖曳旋轉 · 滾輪縮放 · 比例基準：1 場景單位 = 1.0 km',
    tagModel: '實機 3D 建模',
    tagTex: '貼圖示意（原模過大）',
    tagEarth: '地球高山參照（貼圖）',
    tagBase: '尺寸基準艦',
    shipMarker: '玩家星艦',
    fujiMarker: '富士山 (高 3.78 km)',
    himalayaMarker: '喜馬拉雅·聖母峰 (高 8.85 km)',
    statWidth: '寬度 (X)',
    statLength: '長度 (Z)',
    statHeight: '高度 (Y)',
    statMaxSpan: '最大跨距',
    statVsShip: '相對玩家星艦',
    statVsEverest: '高度比對聖母峰 (8.85 km)',
    statVsAlicia: '對比愛莉西亞 (~1 AU)',
    statMem: '測試顯存佔用',
    shipRatioFmt: '{r}× 星艦長度',
    everestRatioFmt: '{r}× 聖母峰高度',
    hairNote: '實際 3D 毛柱直徑 500 km（半徑 250 km）體積過大，此處改以實機毛柱貼圖依 1:1 比例呈現。',
    shipBaseNote: '全遊戲尺寸參照基準：公里級重工業星際採礦艦（實機縮放 0.145×）。',
    fujiNote: '地球日本最高峰富士山（海拔 3.776 km），用於直觀對照星艦與愛莉西亞表皮物質的真實尺度。',
    himalayaNote: '地球喜馬拉雅山脈主峰聖母峰（海拔 8.849 km），用於凸顯巨物生態礦構與毛髮的驚人體積。',
    auRatioNote: '約 1 / {inv}（1 AU ≈ 1.5 億 km）',
    gridStep: '網格間距：{step} km',
    items: {
      player_ship:    { name: '重工業星際採礦艦',   short: '玩家星艦',   cat: '星艦基準' },
      enemy_drone:    { name: '拾荒無人艇',         short: '無人艇',     cat: '敵方艦艇' },
      enemy_frigate:  { name: '非法採汗護衛艦',     short: '護衛艦',     cat: '敵方艦艇' },
      enemy_cruiser:  { name: '暗核掠奪巡洋艦',     short: '重巡洋艦',   cat: '敵方艦艇' },
      ref_fuji:       { name: '地球 · 富士山',      short: '富士山',     cat: '地球參照' },
      node_keratin:   { name: '表皮皮屑巨脈',       short: '表皮皮屑',   cat: 'S1 礦體' },
      node_sebum:     { name: '毛上油脂礦團',       short: '毛上油脂',   cat: 'S2 礦體' },
      ref_himalaya:   { name: '地球 · 喜馬拉雅山脈', short: '喜馬拉雅',   cat: '地球參照' },
      node_condensate:{ name: '暗能凝結液囊',       short: '暗能凝液',   cat: 'S2 礦體' },
      node_darkCore:  { name: '黑色形體礦構',       short: '黑色形體',   cat: 'S1 巨構' },
      node_sweat:     { name: '高純度腳汗滷水湖',   short: '腳汗滷水',   cat: 'S1 液池' },
      alicia_hair:    { name: '愛莉西亞單根毛髮',   short: '單根毛髮',   cat: '貼圖示意' },
    },
  },
  en: {
    testBadge: 'TEST · ISOLATED MODULE (AUTO-DISPOSES VRAM ON EXIT)',
    modeVs: 'VS STARSHIP (1:1)',
    modeAll: 'FULL LINEUP',
    earthToggleOn: 'EARTH PEAKS: ON',
    earthToggleOff: 'EARTH PEAKS: OFF',
    resetCam: 'RESET CAM',
    hint: 'Drag to orbit · Scroll to zoom · Scale: 1 scene unit = 1.0 km',
    tagModel: 'IN-GAME 3D MESH',
    tagTex: 'TEXTURE CARD (OVERSIZED)',
    tagEarth: 'EARTH REFERENCE (TEX)',
    tagBase: 'SCALE BASELINE',
    shipMarker: 'PLAYER SHIP',
    fujiMarker: 'Mt. Fuji (H 3.78 km)',
    himalayaMarker: 'Himalayas / Everest (H 8.85 km)',
    statWidth: 'WIDTH (X)',
    statLength: 'LENGTH (Z)',
    statHeight: 'HEIGHT (Y)',
    statMaxSpan: 'MAX SPAN',
    statVsShip: 'VS STARSHIP',
    statVsEverest: 'HEIGHT VS EVEREST (8.85 km)',
    statVsAlicia: 'VS ALICIA (~1 AU)',
    statMem: 'TEST GPU MEM',
    shipRatioFmt: '{r}× ship length',
    everestRatioFmt: '{r}× Everest height',
    hairNote: 'True in-game hair shaft diameter is 500 km (radius 250 km); represented at exact 1:1 width using its cutout texture card.',
    shipBaseNote: 'Campaign kilometer-scale reference baseline: Heavy Industrial Mining Cruiser (in-game scale 0.145×).',
    fujiNote: 'Earth\'s Mt. Fuji (3.776 km tall), placed at exact 1:1 scale for immediate human-world size perspective.',
    himalayaNote: 'Earth\'s Himalayas / Mt. Everest (8.849 km peak), highlighting the staggering scale of colossal dermal structures.',
    auRatioNote: '~1 / {inv} of 1 AU (~150M km)',
    gridStep: 'GRID STEP: {step} km',
    items: {
      player_ship:    { name: 'Industrial Mining Cruiser', short: 'Ship',       cat: 'Baseline' },
      enemy_drone:    { name: 'Scavenger Gunboat',         short: 'Gunboat',    cat: 'Hostile' },
      enemy_frigate:  { name: 'Brine-Siphon Frigate',      short: 'Frigate',    cat: 'Hostile' },
      enemy_cruiser:  { name: 'Void-Core Cruiser',         short: 'Cruiser',    cat: 'Hostile' },
      ref_fuji:       { name: 'Earth · Mt. Fuji',          short: 'Mt. Fuji',   cat: 'Earth Ref' },
      node_keratin:   { name: 'Dermal Keratin Vein',       short: 'Keratin',    cat: 'S1 Ore' },
      node_sebum:     { name: 'Sebum Resin Cluster',       short: 'Sebum',      cat: 'S2 Ore' },
      ref_himalaya:   { name: 'Earth · Himalayas (Everest)', short: 'Himalayas', cat: 'Earth Ref' },
      node_condensate:{ name: 'Dark-Energy Condensate',    short: 'Condensate', cat: 'S2 Ore' },
      node_darkCore:  { name: 'Void-Matter Monolith',      short: 'Monolith',   cat: 'S1 Spire' },
      node_sweat:     { name: 'Saline Brine Pool',         short: 'Brine Pool', cat: 'S1 Basin' },
      alicia_hair:    { name: 'Alicia Hair Strand',        short: 'Hair',       cat: 'Tex Card' },
    },
  },
};

const SPECIMEN_ORDER = [
  { id: 'player_ship',     color: '#5eead4', isTexture: false, isEarth: false },
  { id: 'enemy_drone',     color: '#f89696', isTexture: false, isEarth: false },
  { id: 'enemy_frigate',   color: '#f89696', isTexture: false, isEarth: false },
  { id: 'enemy_cruiser',   color: '#f05a5a', isTexture: false, isEarth: false },
  { id: 'ref_fuji',        color: '#93c5fd', isTexture: true,  isEarth: true  },
  { id: 'node_keratin',    color: '#d89b58', isTexture: false, isEarth: false },
  { id: 'node_sebum',      color: '#ecc86a', isTexture: false, isEarth: false },
  { id: 'ref_himalaya',    color: '#bae6fd', isTexture: true,  isEarth: true  },
  { id: 'node_condensate', color: '#7dd3fc', isTexture: false, isEarth: false },
  { id: 'node_darkCore',   color: '#c084fc', isTexture: false, isEarth: false },
  { id: 'node_sweat',      color: '#67d4c8', isTexture: false, isEarth: false },
  { id: 'alicia_hair',     color: '#cbd5e1', isTexture: true,  isEarth: false },
];

// Deterministic organic boulder geometry matching `industrialMaterials.js` without sharing context resources
function createRockGeo(seedIdx, rough = 0.25, flatTop = false, detail = 1) {
  const geo = new THREE.IcosahedronGeometry(1.0, detail);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  const s = seedIdx * 3.17 + 1.1;
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n1 = Math.sin(v.x * 3.1 + s) * Math.cos(v.y * 2.7 - s * 0.6) * Math.sin(v.z * 3.4 + s * 0.3);
    const n2 = Math.sin(v.x * 6.3 - v.z * 5.2 + s) * 0.35;
    let r = 1.0 + (n1 + n2) * rough;
    if (flatTop && v.y > 0.35) r *= 0.86;
    v.multiplyScalar(r);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

function formatKmVal(km) {
  if (km >= 100) return `${Math.round(km).toLocaleString()} km`;
  if (km >= 10) return `${km.toFixed(1)} km`;
  return `${km.toFixed(2)} km`;
}

export class ScaleCompareModule {
  constructor() {
    this.mounted = false;
    this.container = null;
    this.lang = 'zh-Hant';
    this.mode = 'vs';            // 'vs' | 'all'
    this.showEarthRefs = true;   // Show Mt. Fuji (3.78 km) & Himalayas (8.85 km) behind specimen for jaw-dropping scale contrast!
    this.selectedId = 'node_sebum'; // Open immediately on Sebum Resin vs 2.0 km Starship + Mt. Fuji & Himalayas!

    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.rafId = null;
    this.clock = null;

    this._ownedGeos = [];
    this._ownedMats = [];
    this._ownedTexs = [];
    this._materials = null;

    this._specimenCache = new Map(); // id -> { group, dims: {w,h,l,maxSpan}, isTexture }
    this._refShipGroup = null;
    this._refFujiOverlay = null;
    this._refHimalayaOverlay = null;
    this._shipBaselineKm = 2.02;
    this._activeStageGroup = null;
    this._gridGroup = null;
    this._currentGrid = null;
    this._gridStepKm = 5;

    // Orbit camera state
    this.orbit = {
      yaw: 0.48,
      pitch: 0.30,
      dist: 16,
      targetDist: 16,
      target: new THREE.Vector3(0, 2, 0),
      goalTarget: new THREE.Vector3(0, 2, 0),
      dragging: false,
      lastX: 0,
      lastY: 0,
    };

    this._markers = []; // { worldPos, label, color, isShip }
    this._projVec = new THREE.Vector3();
    this._listeners = [];
  }

  _txt() {
    return COPY[this.lang] || COPY['zh-Hant'];
  }

  _trackGeo(g) {
    this._ownedGeos.push(g);
    return g;
  }

  _trackMat(m) {
    this._ownedMats.push(m);
    return m;
  }

  _trackTex(t) {
    this._ownedTexs.push(t);
    return t;
  }

  mount(containerEl, lang = 'zh-Hant') {
    if (!containerEl) return;
    if (this.mounted) {
      this.setLanguage(lang);
      this._handleResize();
      return;
    }
    this.container = containerEl;
    this.lang = COPY[lang] ? lang : 'zh-Hant';
    this.mounted = true;

    this._buildDom();
    this._initThree();
    this._buildAllModels();
    this._rebuildStage();
    this._renderUiText();
    this._bindEvents();
    this._handleResize();

    this.clock = new THREE.Clock();
    const loop = () => {
      if (!this.mounted) return;
      this.rafId = requestAnimationFrame(loop);
      this._tick();
    };
    this.rafId = requestAnimationFrame(loop);
  }

  setLanguage(lang) {
    this.lang = COPY[lang] ? lang : 'zh-Hant';
    if (!this.mounted) return;
    this._renderUiText();
    this._updateMarkersMeta();
  }

  unmount() {
    if (!this.mounted) return;
    this.mounted = false;

    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }

    for (const { el, evt, fn, opts } of this._listeners) {
      el.removeEventListener(evt, fn, opts);
    }
    this._listeners = [];

    // Dispose 100% of owned GPU resources so VRAM drops straight back to 0!
    this._disposeCurrentGrid();
    for (const g of this._ownedGeos) {
      try { g.dispose(); } catch (_) {}
    }
    for (const m of this._ownedMats) {
      try { m.dispose(); } catch (_) {}
    }
    for (const t of this._ownedTexs) {
      try { t.dispose(); } catch (_) {}
    }
    this._ownedGeos = [];
    this._ownedMats = [];
    this._ownedTexs = [];
    this._materials = null;
    this._specimenCache.clear();
    this._refShipGroup = null;
    this._refFujiOverlay = null;
    this._refHimalayaOverlay = null;
    this._activeStageGroup = null;
    this._gridGroup = null;

    if (this.renderer) {
      try {
        this.renderer.renderLists?.dispose?.();
        this.renderer.dispose();
        this.renderer.forceContextLoss();
      } catch (_) {}
      this.renderer = null;
    }
    this.scene = null;
    this.camera = null;

    if (this.container) {
      this.container.innerHTML = '';
      this.container = null;
    }
  }

  _addListener(el, evt, fn, opts) {
    el.addEventListener(evt, fn, opts);
    this._listeners.push({ el, evt, fn, opts });
  }

  _buildDom() {
    this.container.innerHTML = `
      <div class="sc-layout">
        <section class="sci-card sc-stage-card">
          <div class="sc-toolbar">
            <span class="sc-test-pill" data-sc="testBadge"></span>
            <div class="sc-mode-btns">
              <button type="button" class="subtab-btn active" data-sc-mode="vs" data-sc="modeVs"></button>
              <button type="button" class="subtab-btn" data-sc-mode="all" data-sc="modeAll"></button>
              <button type="button" class="subtab-btn active" data-sc-earth></button>
              <button type="button" class="sci-btn" data-sc-reset data-sc="resetCam"></button>
            </div>
          </div>

          <div class="sc-canvas-wrap">
            <canvas class="sc-canvas"></canvas>
            <div class="sc-marker-layer" aria-hidden="true"></div>
            <div class="sc-grid-pill" data-sc="gridStep"></div>
            <div class="sc-hint-bar" data-sc="hint"></div>
          </div>

          <div class="sc-selector-strip" data-sc-selector></div>
        </section>

        <aside class="sci-card sc-info-card">
          <div class="sc-info-body" data-sc-info></div>
        </aside>
      </div>
    `;

    this.dom = {
      canvasWrap: this.container.querySelector('.sc-canvas-wrap'),
      canvas: this.container.querySelector('.sc-canvas'),
      markerLayer: this.container.querySelector('.sc-marker-layer'),
      gridPill: this.container.querySelector('[data-sc="gridStep"]'),
      selectorStrip: this.container.querySelector('[data-sc-selector]'),
      infoBody: this.container.querySelector('[data-sc-info]'),
      modeBtns: Array.from(this.container.querySelectorAll('[data-sc-mode]')),
      earthBtn: this.container.querySelector('[data-sc-earth]'),
      resetBtn: this.container.querySelector('[data-sc-reset]'),
    };
  }

  _initThree() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.dom.canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'default',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#070b14');

    this.camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.08, 18000);

    // Crisp engineering studio three-point lighting
    const hemi = new THREE.HemisphereLight('#b8d4f4', '#262030', 1.15);
    this.scene.add(hemi);
    const key = new THREE.DirectionalLight('#fff0d8', 2.05);
    key.position.set(120, 180, 140);
    this.scene.add(key);
    const rim = new THREE.DirectionalLight('#62d8e8', 1.25);
    rim.position.set(-140, 90, -120);
    this.scene.add(rim);

    // Local texture loader (100% owned by this isolated WebGL context -> clean dispose!)
    const loader = new THREE.TextureLoader();
    const loadTex = (url, repeat = 1, srgb = true) => {
      const tex = this._trackTex(loader.load(url));
      if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
      if (repeat !== 1) {
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(repeat, repeat);
      }
      tex.anisotropy = 2;
      return tex;
    };

    const hullTex = loadTex('assets/textures_shared/tex_industrial_hull.jpg', 2);
    const hullNrm = loadTex('assets/textures_shared/tex_industrial_hull_normal.png', 2, false);
    const keratinTex = loadTex('assets/sector01_toe_crevice/tex_keratin_ore.jpg', 2);
    const keratinNrm = loadTex('assets/sector01_toe_crevice/tex_keratin_ore_normal.png', 2, false);
    const keratinEms = loadTex('assets/sector01_toe_crevice/tex_keratin_ore_emissive.jpg', 2);
    const sebumTex = loadTex('assets/sector02_dark_forest/tex_sebum_oil.jpg', 2);
    const sebumNrm = loadTex('assets/sector02_dark_forest/tex_sebum_oil_normal.png', 2, false);
    const sebumEms = loadTex('assets/sector02_dark_forest/tex_sebum_oil_emissive.jpg', 2);
    const condTex = loadTex('assets/sector02_dark_forest/tex_dark_condensate.jpg', 2);
    const condNrm = loadTex('assets/sector02_dark_forest/tex_dark_condensate_normal.png', 2, false);
    const condEms = loadTex('assets/sector02_dark_forest/tex_dark_condensate_emissive.jpg', 2);
    const chitinTex = loadTex('assets/textures_shared/tex_obsidian_chitin.jpg', 3);
    const chitinNrm = loadTex('assets/textures_shared/tex_obsidian_chitin_normal.png', 3, false);
    const sweatTex = loadTex('assets/sector01_toe_crevice/tex_sweat_water.jpg', 4);
    const sweatNrm = loadTex('assets/sector01_toe_crevice/tex_sweat_water_normal.png', 4, false);
    const hairCardTex = loadTex('assets/sector02_dark_forest/hair_pillar_card.png', 1);
    hairCardTex.wrapS = hairCardTex.wrapT = THREE.ClampToEdgeWrapping;
    // Tightly crop transparent horizontal margins so plane width == true visible 500 km hair shaft!
    hairCardTex.repeat.set(0.42, 1.0);
    hairCardTex.offset.set(0.29, 0.0);

    const fujiTex = loadTex('assets/scale_ref/ref_fuji.png', 1);
    fujiTex.wrapS = fujiTex.wrapT = THREE.ClampToEdgeWrapping;
    const himalayaTex = loadTex('assets/scale_ref/ref_himalaya.png', 1);
    himalayaTex.wrapS = himalayaTex.wrapT = THREE.ClampToEdgeWrapping;

    this._materials = {
      colonyHull: this._trackMat(new THREE.MeshStandardMaterial({ map: hullTex, normalMap: hullNrm, color: '#bcc7d6', roughness: 0.58, metalness: 0.45 })),
      cargoHull:  this._trackMat(new THREE.MeshStandardMaterial({ map: hullTex, normalMap: hullNrm, color: '#d8a056', roughness: 0.62, metalness: 0.35 })),
      darkIron:   this._trackMat(new THREE.MeshStandardMaterial({ color: '#394558', roughness: 0.52, metalness: 0.68 })),
      copperPipe: this._trackMat(new THREE.MeshStandardMaterial({ color: '#b5744a', roughness: 0.46, metalness: 0.72 })),
      pirateHull: this._trackMat(new THREE.MeshStandardMaterial({ map: hullTex, normalMap: hullNrm, color: '#9c544e', roughness: 0.56, metalness: 0.42 })),
      pirateArmor:this._trackMat(new THREE.MeshStandardMaterial({ color: '#5c4146', roughness: 0.54, metalness: 0.56 })),
      bridgeGlow: this._trackMat(new THREE.MeshBasicMaterial({ color: '#ffcf6e' })),
      engineGlow: this._trackMat(new THREE.MeshBasicMaterial({ color: '#ff7a3c' })),
      enemyGlow:  this._trackMat(new THREE.MeshBasicMaterial({ color: '#ff5244' })),
      keratinRock:this._trackMat(new THREE.MeshStandardMaterial({ map: keratinTex, normalMap: keratinNrm, normalScale: new THREE.Vector2(1.4, 1.4), emissive: '#ff9d36', emissiveMap: keratinEms, emissiveIntensity: 0.75, color: '#e6d8c8', roughness: 0.76, metalness: 0.14 })),
      keratinCrys:this._trackMat(new THREE.MeshStandardMaterial({ map: keratinTex, normalMap: keratinNrm, color: '#f4ba58', emissive: '#dc7f1e', emissiveMap: keratinEms, emissiveIntensity: 1.05, roughness: 0.34, metalness: 0.26 })),
      sebumOre:   this._trackMat(new THREE.MeshStandardMaterial({ map: sebumTex, normalMap: sebumNrm, normalScale: new THREE.Vector2(1.4, 1.4), color: '#f2d99c', emissive: '#f5b43c', emissiveMap: sebumEms, emissiveIntensity: 0.85, roughness: 0.34, metalness: 0.14 })),
      condOre:    this._trackMat(new THREE.MeshStandardMaterial({ map: condTex, normalMap: condNrm, normalScale: new THREE.Vector2(1.5, 1.5), color: '#d8e8f8', emissive: '#58d4f4', emissiveMap: condEms, emissiveIntensity: 1.05, roughness: 0.34, metalness: 0.24 })),
      monolith:   this._trackMat(new THREE.MeshStandardMaterial({ map: chitinTex, normalMap: chitinNrm, normalScale: new THREE.Vector2(1.45, 1.45), color: '#c8c2de', emissive: '#9642ee', emissiveMap: keratinEms, emissiveIntensity: 0.92, roughness: 0.46, metalness: 0.32 })),
      saltRim:    this._trackMat(new THREE.MeshStandardMaterial({ color: '#d6d4c8', roughness: 0.85, metalness: 0.05 })),
      sweatPool:  this._trackMat(new THREE.MeshStandardMaterial({ map: sweatTex, normalMap: sweatNrm, color: '#8ae4d6', emissive: '#1e6e68', emissiveIntensity: 0.22, roughness: 0.22, metalness: 0.18, transparent: true, opacity: 0.92 })),
      hairCard:   this._trackMat(new THREE.MeshBasicMaterial({ map: hairCardTex, transparent: true, alphaTest: 0.08, side: THREE.DoubleSide })),
      fujiCard:   this._trackMat(new THREE.MeshBasicMaterial({ map: fujiTex, transparent: true, alphaTest: 0.08, side: THREE.DoubleSide })),
      fujiGhost:  this._trackMat(new THREE.MeshBasicMaterial({ map: fujiTex, transparent: true, opacity: 0.86, alphaTest: 0.08, side: THREE.DoubleSide })),
      himalayaCard:  this._trackMat(new THREE.MeshBasicMaterial({ map: himalayaTex, transparent: true, alphaTest: 0.08, side: THREE.DoubleSide })),
      himalayaGhost: this._trackMat(new THREE.MeshBasicMaterial({ map: himalayaTex, transparent: true, opacity: 0.82, alphaTest: 0.08, side: THREE.DoubleSide })),
    };

    this._activeStageGroup = new THREE.Group();
    this.scene.add(this._activeStageGroup);
    this._gridGroup = new THREE.Group();
    this.scene.add(this._gridGroup);
  }

  // Exact geometry replica of `starship.js` (_buildHeavyIndustrialCruiser, scale = 0.145)
  _createPlayerShipMesh() {
    const m = this._materials;
    const ship = new THREE.Group();

    const addBox = (w, h, d, mat, x, y, z) => {
      const mesh = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
      mesh.position.set(x, y, z);
      ship.add(mesh);
    };
    const addCyl = (rt, rb, h, seg, mat, x, y, z, rx = 0) => {
      const mesh = new THREE.Mesh(this._trackGeo(new THREE.CylinderGeometry(rt, rb, h, seg)), mat);
      mesh.position.set(x, y, z);
      mesh.rotation.x = rx;
      ship.add(mesh);
    };

    // Main keel, upper deck, lower keel, bow block
    addBox(2.35, 1.48, 8.8, m.colonyHull, 0, 0, 0.2);
    addBox(1.78, 0.62, 7.2, m.colonyHull, 0, 0.96, 0.55);
    addBox(1.62, 0.52, 7.8, m.darkIron, 0, -0.92, 0.35);
    addBox(2.65, 1.32, 2.2, m.colonyHull, 0, -0.05, -4.65);

    for (const s of [-1, 1]) {
      addBox(0.62, 0.78, 2.45, m.colonyHull, s * 1.18, -0.14, -6.1);
      addBox(0.72, 0.92, 0.38, m.cargoHull, s * 1.18, -0.14, -7.35);
      addCyl(0.14, 0.14, 8.6, 8, m.copperPipe, s * 1.32, 0.88, 0.15, Math.PI / 2);
      addBox(0.38, 0.28, 6.8, m.darkIron, s * 2.65, 0.32, -0.35);
      for (const pz of [-2.5, -0.35, 1.8]) {
        addBox(1.42, 1.38, 1.72, m.cargoHull, s * 2.68, -0.28, pz);
      }
      addBox(1.45, 0.16, 2.65, m.darkIron, s * 2.42, 0.48, 4.55);
    }

    // Bridge, mast & engine block
    addBox(1.55, 1.22, 2.35, m.colonyHull, 0.32, 1.72, 2.55);
    addBox(2.15, 0.58, 1.18, m.colonyHull, 0.32, 2.48, 2.38);
    addBox(1.82, 0.14, 0.08, m.bridgeGlow, 0.32, 2.52, 1.78);
    addCyl(0.05, 0.10, 2.15, 6, m.darkIron, 0.68, 3.65, 2.52);
    addBox(3.45, 2.15, 1.95, m.colonyHull, 0, 0.05, 4.75);

    for (const nx of [-1.08, 0, 1.08]) {
      for (const ny of [-0.46, 0.52]) {
        addCyl(0.36, 0.46, 0.92, 8, m.darkIron, nx, ny, 5.95, Math.PI / 2);
        const core = new THREE.Mesh(this._trackGeo(new THREE.CircleGeometry(0.35, 8)), m.engineGlow);
        core.position.set(nx, ny, 6.42);
        ship.add(core);
      }
    }

    ship.scale.setScalar(0.145); // Exact in-game scale from starship.js line 95!
    return this._groundGroup(ship);
  }

  _createEnemyMesh(kind) {
    const m = this._materials;
    const grp = new THREE.Group();
    const addBox = (w, h, d, mat, x, y, z) => {
      const mesh = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
      mesh.position.set(x, y, z);
      grp.add(mesh);
    };

    if (kind === 'enemy_drone') {
      addBox(2.1, 1.05, 3.4, m.pirateHull, 0, 0, 0);
      addBox(4.4, 0.22, 1.15, m.darkIron, 0, 0.05, 0.2);
      for (const s of [-1, 1]) {
        const tank = new THREE.Mesh(this._trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 2.2, 8)), m.copperPipe);
        tank.rotation.x = Math.PI / 2;
        tank.position.set(s * 1.45, -0.15, 0.1);
        grp.add(tank);
      }
      addBox(0.95, 0.22, 0.18, m.enemyGlow, 0, 0.12, -1.72);
      grp.scale.setScalar(0.20);
    } else if (kind === 'enemy_frigate') {
      addBox(3.4, 1.65, 7.2, m.pirateHull, 0, 0, 0);
      addBox(1.8, 1.25, 2.1, m.pirateHull, -0.55, 1.35, 1.8);
      for (const s of [-1, 1]) {
        addBox(0.95, 1.15, 4.4, m.pirateArmor, s * 2.15, -0.1, -2.2);
        const pipe = new THREE.Mesh(this._trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 6.4, 8)), m.copperPipe);
        pipe.rotation.x = Math.PI / 2;
        pipe.position.set(s * 1.85, 0.72, 0.2);
        grp.add(pipe);
      }
      grp.scale.setScalar(0.22);
    } else {
      // enemy_cruiser
      addBox(6.4, 3.2, 14.2, m.pirateHull, 0, 0, 0);
      addBox(4.8, 2.4, 5.2, m.pirateHull, 0, -0.2, -9.2);
      addBox(3.2, 3.4, 4.4, m.pirateHull, 0.8, 3.1, 3.4);
      for (const s of [-1, 1]) {
        addBox(4.2, 1.4, 8.6, m.pirateArmor, s * 5.2, -0.2, 0.4);
        const pipe = new THREE.Mesh(this._trackGeo(new THREE.CylinderGeometry(0.45, 0.45, 13.5, 8)), m.copperPipe);
        pipe.rotation.x = Math.PI / 2;
        pipe.position.set(s * 3.5, 1.4, -0.4);
        grp.add(pipe);
      }
      const orb = new THREE.Mesh(this._trackGeo(new THREE.OctahedronGeometry(1.85, 1)), m.monolith);
      orb.position.set(-0.6, 2.55, -2.5);
      grp.add(orb);
      grp.scale.setScalar(0.32);
    }
    return this._groundGroup(grp);
  }

  _createMineralMesh(kind) {
    const m = this._materials;
    const grp = new THREE.Group();

    if (kind === 'node_keratin') {
      const slabs = [
        [0.0, 2.2, 0.0, 10.5, 4.8, 7.6],
        [-6.8, 1.6, 3.6, 7.2, 3.6, 5.4],
        [7.2, 1.8, -3.2, 7.8, 3.8, 5.2],
        [1.2, 4.4, -1.0, 6.4, 3.6, 4.6],
      ];
      slabs.forEach(([ox, oy, oz, sx, sy, sz], i) => {
        const mesh = new THREE.Mesh(this._trackGeo(createRockGeo(i, 0.25, true, 1)), m.keratinRock);
        mesh.scale.set(sx, sy, sz);
        mesh.position.set(ox, oy, oz);
        grp.add(mesh);
      });
      const crys = [
        [-1.5, 5.4, 0.8, 1.9, 5.6, 0.22, -0.28],
        [2.6, 5.0, -1.4, 1.6, 4.8, -0.24, 0.24],
        [-4.6, 3.8, 2.2, 1.4, 3.8, 0.30, 0.22],
        [0.4, 6.2, -2.6, 1.3, 4.2, 0.16, 0.18],
      ];
      for (const [cx, cy, cz, sx, sy, rx, rz] of crys) {
        const sp = new THREE.Mesh(this._trackGeo(new THREE.CylinderGeometry(sx * 0.26, sx, sy, 7)), m.keratinCrys);
        sp.position.set(cx, cy, cz);
        sp.rotation.set(rx, 0.5, rz);
        grp.add(sp);
      }
      // Mini mining derrick (matches extractionWorld.js!)
      const rig = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(2.6, 9.6, 2.6)), m.darkIron);
      rig.position.set(4.8, 7.6, 2.8);
      grp.add(rig);
      grp.scale.setScalar(0.28);
    } else if (kind === 'node_sebum') {
      const blobs = [
        [0, 3.0, 0, 9.5, 5.2, 8.4],
        [-6.5, 2.2, 4.0, 6.2, 3.8, 5.8],
        [6.8, 2.4, -3.5, 6.8, 4.0, 5.5],
        [1.2, 5.8, -1.2, 5.2, 4.2, 4.8],
      ];
      blobs.forEach(([ox, oy, oz, sx, sy, sz], i) => {
        const mesh = new THREE.Mesh(this._trackGeo(createRockGeo(i + 5, 0.24, false, 1)), m.sebumOre);
        mesh.scale.set(sx, sy, sz);
        mesh.position.set(ox, oy, oz);
        grp.add(mesh);
      });
      const stake = new THREE.Mesh(this._trackGeo(new THREE.CylinderGeometry(0.45, 0.65, 11.5, 6)), m.copperPipe);
      stake.position.set(5.2, 6.2, 2.4);
      stake.rotation.z = -0.22;
      grp.add(stake);
      grp.scale.setScalar(0.36);
    } else if (kind === 'node_condensate') {
      const spires = [
        [0, 10.0, 0, 6.2, 22.0, 0.08, -0.06],
        [-6.5, 6.8, 3.8, 4.4, 15.0, -0.26, 0.20],
        [6.4, 6.5, -3.5, 4.2, 14.2, 0.22, -0.25],
      ];
      spires.forEach(([ox, oy, oz, r, h, rx, rz], i) => {
        const mesh = new THREE.Mesh(this._trackGeo(createRockGeo(i + 9, 0.28, true, 1)), m.condOre);
        mesh.scale.set(r, h * 0.48, r * 0.92);
        mesh.position.set(ox, oy, oz);
        mesh.rotation.set(rx, i * 1.2, rz);
        grp.add(mesh);
      });
      grp.scale.setScalar(0.42);
    } else if (kind === 'node_darkCore') {
      const pillars = [
        [0.0, 17.0, 0.0, 6.8, 38.0, 0.08, -0.06],
        [-7.8, 11.5, 4.2, 4.8, 25.5, -0.24, 0.18],
        [7.4, 10.6, -4.4, 4.4, 23.0, 0.20, -0.25],
        [2.2, 8.2, 6.8, 3.8, 17.5, 0.14, 0.22],
        [-4.2, 7.6, -6.5, 3.6, 16.5, -0.18, -0.16],
      ];
      pillars.forEach(([ox, oy, oz, r, h, rx, rz], i) => {
        const mesh = new THREE.Mesh(this._trackGeo(createRockGeo(i + 13, 0.28, true, 1)), m.monolith);
        mesh.scale.set(r * 0.92, h * 0.5, r * 0.90);
        mesh.position.set(ox, oy, oz);
        mesh.rotation.set(rx, i * 1.15, rz);
        grp.add(mesh);
      });
      grp.scale.setScalar(0.38);
    } else if (kind === 'node_sweat') {
      // Exact 30.0-radius basin scaled by 0.96 -> 57.6 km wide geothermal brine pool!
      const disc = new THREE.Mesh(this._trackGeo(new THREE.CircleGeometry(30.0, 40)), m.sweatPool);
      disc.rotation.x = -Math.PI / 2;
      disc.position.y = 0.25;
      grp.add(disc);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const rim = new THREE.Mesh(this._trackGeo(createRockGeo(i % 4, 0.20, true, 1)), m.saltRim);
        rim.scale.set(4.8, 1.15, 3.2);
        rim.position.set(Math.cos(a) * 26.5, 0.35, Math.sin(a) * 26.5);
        rim.rotation.y = -a;
        grp.add(rim);
      }
      grp.scale.setScalar(0.96);
    } else if (kind === 'alicia_hair') {
      // True in-game Hair Shaft diameter = 500 km (DARK_FOREST_CONFIG.baseRadius * 2), represented by cutout texture card!
      const plane = new THREE.Mesh(this._trackGeo(new THREE.PlaneGeometry(540, 1400)), m.hairCard);
      plane.position.set(0, 700, 0);
      grp.add(plane);
    } else if (kind === 'ref_fuji') {
      // Earth Mt. Fuji: 3.776 km tall × 7.02 km wide (cropped aspect 1200/645 = 1.860)
      const plane = new THREE.Mesh(this._trackGeo(new THREE.PlaneGeometry(7.02, 3.776)), m.fujiCard);
      plane.position.set(0, 3.776 * 0.5, 0);
      grp.add(plane);
    } else if (kind === 'ref_himalaya') {
      // Earth Himalayas (Mt. Everest peak): 8.849 km tall × 35.19 km wide (cropped aspect 1376/346 = 3.977)
      const plane = new THREE.Mesh(this._trackGeo(new THREE.PlaneGeometry(35.19, 8.849)), m.himalayaCard);
      plane.position.set(0, 8.849 * 0.5, 0);
      grp.add(plane);
    }

    return this._groundGroup(grp);
  }

  // Centers object in X/Z and rests its exact bottom on y = 0, returning real measured Box3 dims!
  _groundGroup(inner) {
    const wrapper = new THREE.Group();
    wrapper.add(inner);
    wrapper.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(wrapper);
    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    box.getCenter(center);
    box.getSize(size);
    inner.position.x -= center.x;
    inner.position.z -= center.z;
    inner.position.y -= box.min.y;
    wrapper.updateMatrixWorld(true);
    return {
      group: wrapper,
      dims: {
        w: size.x,
        h: size.y,
        l: size.z,
        maxSpan: Math.max(size.x, size.y, size.z),
      },
    };
  }

  _buildAllModels() {
    this._refShipGroup = this._createPlayerShipMesh().group;

    // Dedicated backdrop overlay instances of Mt. Fuji (3.78 km) & Himalayas (8.85 km) for 1:1 contrast!
    const fujiBg = new THREE.Mesh(this._trackGeo(new THREE.PlaneGeometry(7.02, 3.776)), this._materials.fujiGhost);
    fujiBg.position.set(0, 3.776 * 0.5, 0);
    this._refFujiOverlay = new THREE.Group();
    this._refFujiOverlay.add(fujiBg);

    const himaBg = new THREE.Mesh(this._trackGeo(new THREE.PlaneGeometry(35.19, 8.849)), this._materials.himalayaGhost);
    himaBg.position.set(0, 8.849 * 0.5, 0);
    this._refHimalayaOverlay = new THREE.Group();
    this._refHimalayaOverlay.add(himaBg);

    for (const item of SPECIMEN_ORDER) {
      let built;
      if (item.id === 'player_ship') {
        built = this._createPlayerShipMesh();
        this._shipBaselineKm = built.dims.l; // Exact measured ~2.02 km!
      } else if (item.id.startsWith('enemy_')) {
        built = this._createEnemyMesh(item.id);
      } else {
        built = this._createMineralMesh(item.id);
      }
      if (item.id === 'alicia_hair') {
        // True diameter of Alicia's hair pillar in Dark Forest = 500 km (2 × 250 km radius)
        built.dims = { w: 500.0, h: 1400.0, l: 500.0, maxSpan: 500.0 };
      } else if (item.id === 'ref_fuji') {
        built.dims = { w: 7.02, h: 3.776, l: 7.02, maxSpan: 3.776 }; // Official peak height as headline metric!
      } else if (item.id === 'ref_himalaya') {
        built.dims = { w: 35.19, h: 8.849, l: 12.0, maxSpan: 8.849 }; // Official Mt. Everest peak height!
      }
      this._specimenCache.set(item.id, { ...item, ...built });
    }
  }

  _disposeCurrentGrid() {
    if (!this._currentGrid) return;
    if (this._gridGroup) this._gridGroup.remove(this._currentGrid);
    try { this._currentGrid.geometry?.dispose?.(); } catch (_) {}
    const mat = this._currentGrid.material;
    if (Array.isArray(mat)) mat.forEach((mm) => { try { mm.dispose(); } catch (_) {} });
    else try { mat?.dispose?.(); } catch (_) {}
    this._currentGrid = null;
  }

  _rebuildGrid(extentKm) {
    this._disposeCurrentGrid();

    // Choose clean engineering grid step (1, 5, 10, 25, 50, 100 km)
    const step =
      extentKm <= 12 ? 1 :
      extentKm <= 45 ? 5 :
      extentKm <= 120 ? 10 :
      extentKm <= 320 ? 25 : 100;
    this._gridStepKm = step;
    const gridSize = Math.ceil((extentKm * 3.2) / step) * step;
    const divisions = Math.max(4, Math.min(80, Math.round(gridSize / step)));

    const grid = new THREE.GridHelper(gridSize, divisions, '#2c5868', '#152236');
    grid.position.y = -0.02;
    this._currentGrid = grid;
    this._gridGroup.add(grid);

    if (this.dom?.gridPill) {
      this.dom.gridPill.textContent = this._txt().gridStep.replace('{step}', String(step));
    }
  }

  _rebuildStage() {
    while (this._activeStageGroup.children.length > 0) {
      this._activeStageGroup.remove(this._activeStageGroup.children[0]);
    }
    this._markers = [];

    const tx = this._txt();
    const sel = this._specimenCache.get(this.selectedId) || this._specimenCache.get('node_sebum');

    if (this.mode === 'vs') {
      const d = sel.dims;
      if (sel.id === 'player_ship') {
        sel.group.position.set(0, 0, 0);
        this._activeStageGroup.add(sel.group);
        this._markers.push({
          worldPos: new THREE.Vector3(0, d.h + 0.35, 0),
          label: `${tx.items.player_ship.short} (${formatKmVal(this._shipBaselineKm)})`,
          color: '#5eead4',
          isShip: true,
        });
        // Show Mt. Fuji (3.78 km) right behind the 2.02 km Starship when Earth Peaks ref is ON!
        if (this.showEarthRefs) {
          this._refFujiOverlay.position.set(1.8, 0, -4.8);
          this._activeStageGroup.add(this._refFujiOverlay);
          this._markers.push({
            worldPos: new THREE.Vector3(1.8, 3.776 + 0.35, -4.8),
            label: tx.fujiMarker,
            color: '#93c5fd',
            isShip: false,
          });
        }
        this._rebuildGrid(this.showEarthRefs ? 12 : 6);
        this._focusCamera(
          new THREE.Vector3(this.showEarthRefs ? 0.6 : 0, this.showEarthRefs ? 1.8 : d.h * 0.5, this.showEarthRefs ? -1.5 : 0),
          this.showEarthRefs ? 11.5 : Math.max(4.6, d.maxSpan * 2.15),
          0.38,
          0.22
        );
      } else {
        // Place 2.02 km Player Starship cleanly on the left beside selected specimen at 1:1 true scale!
        const gap = Math.max(1.4, Math.min(36, d.w * 0.16));
        const shipX = -(d.w * 0.5 + gap + 1.0);
        const shipY = sel.id === 'node_sweat' ? 1.2 : (sel.id === 'alicia_hair' ? 14.0 : Math.min(d.h * 0.32, 3.0));
        this._refShipGroup.position.set(shipX, shipY, 0);
        this._activeStageGroup.add(this._refShipGroup);

        sel.group.position.set(0, 0, 0);
        this._activeStageGroup.add(sel.group);

        const labelY = sel.id === 'alicia_hair' ? 390 : (d.h + Math.max(0.6, d.maxSpan * 0.08));
        this._markers.push({
          worldPos: new THREE.Vector3(shipX, shipY + 0.9, 0),
          label: `${tx.shipMarker} (${formatKmVal(this._shipBaselineKm)})`,
          color: '#5eead4',
          isShip: true,
        });
        this._markers.push({
          worldPos: new THREE.Vector3(0, labelY, 0),
          label: `${tx.items[sel.id].short} (${formatKmVal(d.maxSpan)})`,
          color: sel.color,
          isShip: false,
        });

        // Earth Mountain Reference Backdrop at 1:1 EXACT HEIGHT right behind/beside specimen!
        if (this.showEarthRefs && !sel.isEarth) {
          const backZ = -(Math.max(4.5, d.l * 0.55) + 3.5);
          if (d.maxSpan < 11.0) {
            // For starships, keratin (8.4 km), sebum (9.7 km): place Mt. Fuji (3.78 km) right beside/behind!
            const fx = d.w * 0.5 + 4.2;
            this._refFujiOverlay.position.set(fx, 0, backZ * 0.55);
            this._activeStageGroup.add(this._refFujiOverlay);
            this._markers.push({
              worldPos: new THREE.Vector3(fx, 3.776 + 0.5, backZ * 0.55),
              label: tx.fujiMarker,
              color: '#93c5fd',
              isShip: false,
            });
          }
          if (d.maxSpan >= 5.0) {
            // For cruisers, keratin, sebum, condensate, monolith, brine pool, hair: place Himalayas / Everest (8.85 km)!
            const hx = sel.id === 'alicia_hair' ? -(250 + 26) : (d.maxSpan < 11 ? -4.5 : d.w * 0.38 + 18);
            const hz = sel.id === 'alicia_hair' ? 18 : backZ - (d.maxSpan < 11 ? 5.5 : 4.0);
            this._refHimalayaOverlay.position.set(hx, 0, hz);
            this._activeStageGroup.add(this._refHimalayaOverlay);
            this._markers.push({
              worldPos: new THREE.Vector3(hx, 8.849 + Math.max(0.8, d.maxSpan * 0.025), hz),
              label: tx.himalayaMarker,
              color: '#bae6fd',
              isShip: false,
            });
          }
        }

        const totalSpan = Math.max(d.w + Math.abs(shipX), sel.id === 'alicia_hair' ? 560 : d.h * 1.35);
        this._rebuildGrid(Math.max(10, totalSpan * 0.65));

        const aimX = shipX * 0.18;
        const aimY = sel.id === 'alicia_hair' ? 210 : (sel.id === 'node_sweat' ? 4 : Math.max(d.h * 0.48, this.showEarthRefs && !sel.isEarth && d.maxSpan >= 5 ? 3.8 : 1.5));
        const dist = sel.id === 'alicia_hair'
          ? 780
          : Math.max(7.5, totalSpan * (this.showEarthRefs && !sel.isEarth && d.maxSpan < 15 ? 1.52 : 1.32));
        const pitch = sel.id === 'node_sweat' ? 0.56 : (sel.id === 'alicia_hair' ? 0.14 : 0.24);
        this._focusCamera(new THREE.Vector3(aimX, aimY, 0), dist, 0.34, pitch);
      }
    } else {
      // Full Ascending Lineup: place all modeled specimens side-by-side along X axis!
      let cursorX = 0;
      const placed = [];
      for (const item of SPECIMEN_ORDER) {
        const entry = this._specimenCache.get(item.id);
        const halfW = Math.max(1.2, entry.dims.w * 0.5);
        if (placed.length > 0) cursorX += halfW + Math.max(2.2, Math.min(28, halfW * 0.25));
        entry.group.position.set(cursorX, 0, 0);
        this._activeStageGroup.add(entry.group);
        placed.push({ entry, x: cursorX });
        cursorX += halfW;
      }
      // Re-center lineup around selected item so focusing feels effortless!
      const chosen = placed.find((p) => p.entry.id === sel.id) || placed[0];
      const offsetX = chosen.x;
      for (const p of placed) {
        p.entry.group.position.x -= offsetX;
        const topY = p.entry.id === 'alicia_hair' ? 380 : (p.entry.dims.h + Math.max(0.8, p.entry.dims.maxSpan * 0.1));
        this._markers.push({
          worldPos: new THREE.Vector3(p.entry.group.position.x, topY, 0),
          label: `${tx.items[p.entry.id].short} · ${formatKmVal(p.entry.dims.maxSpan)}`,
          color: p.entry.color,
          isShip: p.entry.id === 'player_ship',
        });
      }
      this._rebuildGrid(Math.max(40, chosen.entry.dims.maxSpan * 1.2));
      const aimY = chosen.entry.id === 'alicia_hair' ? 210 : Math.max(2, chosen.entry.dims.h * 0.45);
      const dist = chosen.entry.id === 'alicia_hair' ? 880 : Math.max(16, chosen.entry.dims.maxSpan * 1.75);
      this._focusCamera(new THREE.Vector3(0, aimY, 0), dist, 0.26, 0.26);
    }

    this._renderInfoPanel();
  }

  _focusCamera(targetVec, dist, yaw = null, pitch = null) {
    this.orbit.goalTarget.copy(targetVec);
    this.orbit.targetDist = dist;
    if (yaw !== null) this.orbit.yaw = yaw;
    if (pitch !== null) this.orbit.pitch = pitch;
  }

  _updateMarkersMeta() {
    if (!this.mounted) return;
    this._rebuildStage();
  }

  _renderUiText() {
    const tx = this._txt();
    this.container.querySelectorAll('[data-sc]').forEach((el) => {
      const k = el.getAttribute('data-sc');
      if (k === 'gridStep') {
        el.textContent = tx.gridStep.replace('{step}', String(this._gridStepKm));
      } else if (tx[k]) {
        el.textContent = tx[k];
      }
    });
    this.dom.modeBtns.forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-sc-mode') === this.mode);
    });
    if (this.dom.earthBtn) {
      this.dom.earthBtn.textContent = this.showEarthRefs ? tx.earthToggleOn : tx.earthToggleOff;
      this.dom.earthBtn.classList.toggle('active', this.showEarthRefs);
      this.dom.earthBtn.style.display = this.mode === 'vs' ? '' : 'none';
    }

    // Bottom Specimen Strip
    this.dom.selectorStrip.innerHTML = SPECIMEN_ORDER.map((item) => {
      const entry = this._specimenCache.get(item.id);
      const meta = tx.items[item.id];
      const active = item.id === this.selectedId ? 'active' : '';
      return `
        <button type="button" class="sc-pick-btn ${active}" data-sc-pick="${item.id}">
          <span class="scp-name" style="color:${item.color}">${meta.short}</span>
          <span class="scp-km">${formatKmVal(entry.dims.maxSpan)}</span>
        </button>`;
    }).join('');

    this.dom.selectorStrip.querySelectorAll('[data-sc-pick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selectedId = btn.getAttribute('data-sc-pick');
        this._rebuildStage();
        this._renderUiText();
      });
    });

    this._renderInfoPanel();
  }

  _renderInfoPanel() {
    if (!this.dom?.infoBody) return;
    const tx = this._txt();
    const sel = this._specimenCache.get(this.selectedId);
    if (!sel) return;
    const meta = tx.items[sel.id];
    const d = sel.dims;
    const ratio = d.maxSpan / this._shipBaselineKm;
    const ratioStr = ratio >= 10 ? ratio.toFixed(0) : ratio.toFixed(2);
    const evRatio = (sel.id === 'alicia_hair' ? 500.0 : d.h) / 8.849;
    const evRatioStr = evRatio >= 10 ? evRatio.toFixed(1) : evRatio.toFixed(2);
    const invAu = Math.round(AU_KM / Math.max(0.1, d.maxSpan)).toLocaleString();
    const mem = this.renderer?.info?.memory || { geometries: 0, textures: 0 };

    const badgeText = sel.id === 'player_ship'
      ? tx.tagBase
      : (sel.isEarth ? tx.tagEarth : (sel.isTexture ? tx.tagTex : tx.tagModel));

    const extraNote = sel.id === 'alicia_hair'
      ? `<p class="sc-note">${tx.hairNote}</p>`
      : (sel.id === 'player_ship'
          ? `<p class="sc-note">${tx.shipBaseNote}</p>`
          : (sel.id === 'ref_fuji'
              ? `<p class="sc-note">${tx.fujiNote}</p>`
              : (sel.id === 'ref_himalaya' ? `<p class="sc-note">${tx.himalayaNote}</p>` : '')));

    this.dom.infoBody.innerHTML = `
      <div class="sc-info-head">
        <span class="sc-cat-pill">${meta.cat} · ${badgeText}</span>
        <h3 style="color:${sel.color}">${meta.name}</h3>
      </div>

      <div class="codex-spec-rows">
        <div class="codex-spec-row"><span>${tx.statWidth}</span><strong>${formatKmVal(d.w)}</strong></div>
        <div class="codex-spec-row"><span>${tx.statLength}</span><strong>${sel.isEarth ? '—' : formatKmVal(d.l)}</strong></div>
        <div class="codex-spec-row"><span>${tx.statHeight}</span><strong>${sel.id === 'alicia_hair' ? '> 1,400 km' : formatKmVal(d.h)}</strong></div>
        <div class="codex-spec-row"><span>${tx.statMaxSpan}</span><strong style="color:${sel.color}">${formatKmVal(d.maxSpan)}</strong></div>
        <div class="codex-spec-row"><span>${tx.statVsShip}</span><strong style="color:var(--sci-amber-hi)">${tx.shipRatioFmt.replace('{r}', ratioStr)}</strong></div>
        <div class="codex-spec-row"><span>${tx.statVsEverest}</span><strong style="color:#93c5fd">${tx.everestRatioFmt.replace('{r}', evRatioStr)}</strong></div>
        <div class="codex-spec-row"><span>${tx.statVsAlicia}</span><strong style="font-size:11px;">${tx.auRatioNote.replace('{inv}', invAu)}</strong></div>
      </div>

      ${extraNote}

      <div class="sc-mem-box">
        <span>${tx.statMem}</span>
        <strong data-sc-memval>Geo ${mem.geometries} · Tex ${mem.textures}</strong>
      </div>
    `;
  }

  _bindEvents() {
    this.dom.modeBtns.forEach((btn) => {
      this._addListener(btn, 'click', () => {
        this.mode = btn.getAttribute('data-sc-mode') || 'vs';
        this._rebuildStage();
        this._renderUiText();
      });
    });

    if (this.dom.earthBtn) {
      this._addListener(this.dom.earthBtn, 'click', () => {
        this.showEarthRefs = !this.showEarthRefs;
        this._rebuildStage();
        this._renderUiText();
      });
    }

    this._addListener(this.dom.resetBtn, 'click', () => {
      this._rebuildStage();
    });

    this._addListener(this.dom.canvas, 'pointerdown', (e) => {
      this.orbit.dragging = true;
      this.orbit.lastX = e.clientX;
      this.orbit.lastY = e.clientY;
      this.dom.canvas.setPointerCapture?.(e.pointerId);
    });

    this._addListener(window, 'pointermove', (e) => {
      if (!this.orbit.dragging) return;
      const dx = e.clientX - this.orbit.lastX;
      const dy = e.clientY - this.orbit.lastY;
      this.orbit.lastX = e.clientX;
      this.orbit.lastY = e.clientY;
      this.orbit.yaw -= dx * 0.0065;
      this.orbit.pitch = THREE.MathUtils.clamp(this.orbit.pitch + dy * 0.0055, 0.06, 1.38);
    });

    this._addListener(window, 'pointerup', () => {
      this.orbit.dragging = false;
    });

    this._addListener(this.dom.canvas, 'wheel', (e) => {
      e.preventDefault();
      const factor = e.deltaY > 0 ? 1.14 : 0.88;
      this.orbit.targetDist = THREE.MathUtils.clamp(this.orbit.targetDist * factor, 2.5, 2400);
    }, { passive: false });

    this._addListener(window, 'resize', () => this._handleResize());
  }

  _handleResize() {
    if (!this.mounted || !this.renderer || !this.dom?.canvasWrap) return;
    const rect = this.dom.canvasWrap.getBoundingClientRect();
    const w = Math.max(300, Math.floor(rect.width));
    const h = Math.max(220, Math.floor(rect.height));
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  _tick() {
    if (!this.mounted || !this.renderer) return;
    const dt = Math.min(0.05, this.clock.getDelta());

    // Smooth camera orbit interpolation
    const damp = 1 - Math.exp(-7.5 * dt);
    this.orbit.dist = THREE.MathUtils.lerp(this.orbit.dist, this.orbit.targetDist, damp);
    this.orbit.target.lerp(this.orbit.goalTarget, damp);

    const cp = Math.cos(this.orbit.pitch);
    const sp = Math.sin(this.orbit.pitch);
    const sy = Math.sin(this.orbit.yaw);
    const cy = Math.cos(this.orbit.yaw);

    this.camera.position.set(
      this.orbit.target.x + this.orbit.dist * cp * sy,
      this.orbit.target.y + this.orbit.dist * sp,
      this.orbit.target.z + this.orbit.dist * cp * cy
    );
    this.camera.lookAt(this.orbit.target);

    this.renderer.render(this.scene, this.camera);
    this._updateProjectedLabels();
    const memEl = this.container?.querySelector('[data-sc-memval]');
    if (memEl && this.renderer?.info?.memory) {
      const m = this.renderer.info.memory;
      const nextTxt = `Geo ${m.geometries} · Tex ${m.textures}`;
      if (memEl.textContent !== nextTxt) memEl.textContent = nextTxt;
    }
  }

  _updateProjectedLabels() {
    if (!this.dom?.markerLayer || !this.dom?.canvasWrap) return;
    const w = this.dom.canvasWrap.clientWidth;
    const h = this.dom.canvasWrap.clientHeight;
    if (w < 10 || h < 10) return;

    const html = [];
    for (const mk of this._markers) {
      this._projVec.copy(mk.worldPos).project(this.camera);
      if (this._projVec.z > 1.0) continue;
      const sx = (this._projVec.x * 0.5 + 0.5) * w;
      const sy = (-this._projVec.y * 0.5 + 0.5) * h;
      if (sx < 12 || sx > w - 12 || sy < 24 || sy > h - 24) continue;
      const cls = mk.isShip ? 'sc-marker ship' : 'sc-marker';
      html.push(
        `<div class="${cls}" style="left:${sx.toFixed(1)}px;top:${sy.toFixed(1)}px;border-color:${mk.color};color:${mk.color}">${mk.label}</div>`
      );
    }
    this.dom.markerLayer.innerHTML = html.join('');
  }
}
