import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import { createSkinTerrain, createRollingCanyonMist, sampleTerrainHeight } from './terrain.js';
import { createPlanetaryToes } from './toes.js';
import { createCelestialSkyAndGiantess, createAtmosphericMotes } from './skyAndGiantess.js';
import { FirstPersonExplorer } from './controls.js';
import {
  SECTORS,
  RESOURCE_META,
  SHIP_MODULES,
  SHIP_MODULE_ORDER,
  loadGameState,
  syncSaveFromDisk,
  saveGameState,
  getColonyPassiveYield,
  getComputedShipStats,
  resolveInsurancePolicy,
  rollSectorAnomalies,
  getSectorAnomalyStats,
} from './gameState.js';
import { ExtractionAudio } from './sfx.js';
import { PlayerStarship } from './starship.js';
import { ExtractionWorld } from './extractionWorld.js';
import { AlienFleetManager } from './enemies.js';
import { CreviceLandmarks } from './landmarks.js';
import { DarkForestWorld, DARK_FOREST_CONFIG, queryHairProximity } from './darkForestWorld.js';
import { AliciaComms } from './aliciaComms.js';
import { aliciaLive2D } from './aliciaLive2D.js';
import { HubUIController } from './hubUi.js';
import { MobileTouchController } from './mobileControls.js';
import {
  getLang,
  t,
  getSectorText,
  getResourceText,
  getUpgradeText,
  translateWorldLabel,
} from './i18n.js';

// =========================================================================
// 1. Two-Pass HDR Scene Pipeline (10x Planetary Toes + Spotless Alicia + Terrain)
// =========================================================================
const canvas = document.getElementById('viewport');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
});
// Dynamic Render Pixel Budget: caps internal HDR EffectComposer resolution cleanly at ~1080p (~2.07M px)
// so maximizing on 1440p/4K or high-DPI laptops NEVER explodes fill-rate or VRAM bandwidth!
const MAX_RENDER_PIXELS = 1920 * 1080;
function computeRenderPixelRatio(w, h) {
  const baseDpr = Math.min(window.devicePixelRatio || 1, 1.25);
  const safeW = Math.max(1, w);
  const safeH = Math.max(1, h);
  const maxScale = Math.sqrt(MAX_RENDER_PIXELS / (safeW * safeH));
  return Math.max(0.5, Math.min(baseDpr, maxScale));
}

const initialPixelRatio = computeRenderPixelRatio(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(initialPixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.64; // Low-key dark Megalophobia chiaroscuro exposure!

const skyScene = new THREE.Scene();
const worldScene = new THREE.Scene();
// Dark purple warm-grey FogExp2 separating foreground canyon, midground mountain ridges & far colossal toe walls!
worldScene.fog = new THREE.FogExp2('#463b4b', 0.00105);

// Lightweight procedural Twilight Cosmos + Warm Skin-Bounce PMREM Environment IBL
// Prevents metallic/dark photorealistic PBR hulls, craters & obsidian facets from crushing to pure black!
{
  const w = 64, h = 32;
  const data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const v = y / (h - 1); // 0 = zenith, 0.5 = horizon, 1 = nadir (skin bounce)
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const phi = u * Math.PI * 2;
      let r, g, b;
      if (v < 0.5) {
        const t = v / 0.5;
        // Zenith deep cosmic indigo -> soft starlit twilight horizon
        r = 38 + t * 52;
        g = 46 + t * 58;
        b = 84 + t * 62;
      } else {
        const t = (v - 0.5) / 0.5;
        // Horizon -> warm dusty dermal skin-bounce floor illumination
        r = 90 + t * 18;
        g = 104 - t * 30;
        b = 146 - t * 76;
      }
      // Subtle grazing warm starlight rim lobe so normal-mapped rivets & rock ridges gleam softly
      const sunLobe = Math.pow(Math.max(0, Math.cos(phi - 2.35)), 6) * Math.exp(-Math.pow((v - 0.36) * 4.2, 2));
      r = Math.min(255, Math.round(r + sunLobe * 145));
      g = Math.min(255, Math.round(g + sunLobe * 112));
      b = Math.min(255, Math.round(b + sunLobe * 82));
      const idx = (y * w + x) * 4;
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = 255;
    }
  }
  const envSrc = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  envSrc.mapping = THREE.EquirectangularReflectionMapping;
  envSrc.colorSpace = THREE.SRGBColorSpace;
  envSrc.needsUpdate = true;
  const pmrem = new THREE.PMREMGenerator(renderer);
  worldScene.environment = pmrem.fromEquirectangular(envSrc).texture;
  envSrc.dispose();
  pmrem.dispose();
}

const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.35, 60000);

const hemiLight = new THREE.HemisphereLight('#9ca2bc', '#443232', 0.88);
worldScene.add(hemiLight);
const propKeyLight = new THREE.DirectionalLight('#f8d8b2', 1.95);
propKeyLight.position.set(-180, 130, 220);
worldScene.add(propKeyLight);
// Cool cosmic starlight rim fill from the Northern Giantess so heavy gunmetal hulls & craters read crisply!
const cosmicRimLight = new THREE.DirectionalLight('#7ea6f2', 1.25);
cosmicRimLight.position.set(160, 145, -240);
worldScene.add(cosmicRimLight);

// Pass 1 (skyScene): Deep Cosmos -> Northern Alicia -> 10x Megalophobic East & West Planetary Toes
const skySystem = createCelestialSkyAndGiantess();
const toes = createPlanetaryToes();
skySystem.celestialGroup.add(toes.root);
skyScene.add(skySystem.celestialGroup);

// Pass 2 (worldScene): Real-Skin Dermal Valley + Mist + Motes + Starship Extraction Entities
const terrain = createSkinTerrain();
worldScene.add(terrain.mesh);

const canyonMist = createRollingCanyonMist();
worldScene.add(canyonMist.group);

const motes = createAtmosphericMotes();
worldScene.add(motes.points);

// HDR EffectComposer (samples: 0 eliminates costly WebGL2 ANGLE D3D11 HalfFloat 4x-MSAA resolve stalls on maximize!)
const renderTarget = new THREE.WebGLRenderTarget(
  Math.max(1, Math.round(window.innerWidth * initialPixelRatio)),
  Math.max(1, Math.round(window.innerHeight * initialPixelRatio)),
  {
    type: THREE.HalfFloatType,
    samples: 0,
  }
);
const composer = new EffectComposer(renderer, renderTarget);
composer.setPixelRatio(initialPixelRatio);
composer.setSize(window.innerWidth, window.innerHeight);
const skyPass = new RenderPass(skyScene, camera);
skyPass.clear = true;
composer.addPass(skyPass);

const worldPass = new RenderPass(worldScene, camera);
worldPass.clear = false;
worldPass.clearDepth = true;
const perfStats = { worldTriangles: 0, worldCalls: 0 };
const _origWorldPassRender = worldPass.render.bind(worldPass);
worldPass.render = (rend, writeBuf, readBuf, deltaTime, maskActive) => {
  _origWorldPassRender(rend, writeBuf, readBuf, deltaTime, maskActive);
  perfStats.worldTriangles = rend.info.render.triangles;
  perfStats.worldCalls = rend.info.render.calls;
};
composer.addPass(worldPass);

const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.34,
  0.56,
  0.92
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

// =========================================================================
// 2. Gameplay Subsystems (Persistent State, Audio, Starship, Extraction World, Alien Fleet, Scenic Explorer)
// =========================================================================
let saveState = loadGameState();
const sfx = new ExtractionAudio();
const starship = new PlayerStarship(worldScene, camera, canvas, sampleTerrainHeight);
const landmarks = new CreviceLandmarks(worldScene, sampleTerrainHeight);
const extractionWorld = new ExtractionWorld(worldScene, sampleTerrainHeight);
const darkForest = new DarkForestWorld(worldScene, skyScene);
const alienFleet = new AlienFleetManager(worldScene, sampleTerrainHeight);
const explorer = new FirstPersonExplorer(camera, canvas, sampleTerrainHeight);
let mobileControls = null;

const CAMERA_PRESETS = {
  overlook: { mode: 'drone',  x: 0, z: 440, altitude: 22, yaw: 0.0, pitch: 0.13 },
  gaze:     { mode: 'drone',  x: 0, z: 220, altitude: 26, yaw: 0.0, pitch: 0.16 },
  eastToe:  { mode: 'drone',  x: -24, z: 220, altitude: 26, yaw: -1.49, pitch: 0.34 },
  westToe:  { mode: 'drone',  x: 24,  z: 220, altitude: 26, yaw: 1.48, pitch: 0.34 },
  canyon:   { mode: 'drone',  x: -18, z: -120, altitude: 22, yaw: 0.02, pitch: 0.14 },
  aerial:   { mode: 'drone',  x: 28,  z: 460, altitude: 165, yaw: 0.0, pitch: -0.04 },
};

// Runtime app mode: 'title' | 'hub' | 'sortie' | 'scenic'
const runtime = {
  appMode: 'title',
  selectedSectorId: saveState.sector || 'sector_01',
  activeSectorId: 'sector_01',
  flashlightOn: true,
  hudHidden: false,
  debugMode: false,         // All tuning panels & debug switches hidden by default (toggle: Alt+Shift+D)
  manualDoubtOverride: null,
  moodDoubt: 1.0,           // Canonical default expression = Doubt face (質疑臉) in Sortie start!
  calmEventTimer: 0.0,      // Temporarily softens sky expression when specific tickle/interaction/affection events occur
  sortie: null,
  lastTechWarnAt: 0,
  lastFullWarnAt: 0,
  lastBoundaryAlarmAt: 0,
  lastAwarenessStage: 0,
};

// =========================================================================
// 3. DOM References
// =========================================================================
const ui = {
  hudRoot: document.getElementById('hud-root'),
  hazardVignette: document.getElementById('hazard-vignette'),
  worldMarkers: document.getElementById('world-markers'),
  dmgPopups: document.getElementById('dmg-popups'),
  fpsReadout: document.getElementById('fps-readout'),
  hudSectorTitle: document.querySelector('.sector-title'),
  hudRunSeed: document.getElementById('hud-run-seed'),
  compassDeg: document.getElementById('compass-deg'),
  compassCardinal: document.getElementById('compass-cardinal'),
  moodBadge: document.getElementById('mood-badge'),
  shipVitalsPanel: document.getElementById('ship-vitals-panel'),
  scenicTelemetry: document.getElementById('scenic-telemetry'),
  modeReadout: document.getElementById('mode-readout'),
  coordsReadout: document.getElementById('coords-readout'),

  hudShieldVal: document.getElementById('hud-shield-val'),
  hudShieldFill: document.getElementById('hud-shield-fill'),
  hudHullVal: document.getElementById('hud-hull-val'),
  hudHullFill: document.getElementById('hud-hull-fill'),
  hudBoostVal: document.getElementById('hud-boost-val'),
  hudBoostFill: document.getElementById('hud-boost-fill'),
  skillScan: document.getElementById('skill-scan'),
  skillScanCd: document.getElementById('skill-scan-cd'),
  skillSalvo: document.getElementById('skill-salvo'),
  skillSalvoCd: document.getElementById('skill-salvo-cd'),
  skillDash: document.getElementById('skill-dash'),
  skillDashCd: document.getElementById('skill-dash-cd'),
  hudCargoCount: document.getElementById('hud-cargo-count'),
  hudSafeboxCap: document.getElementById('hud-safebox-cap'),
  hudLootStrip: document.getElementById('hud-loot-strip'),

  landmarkBanner: document.getElementById('landmark-banner'),
  landmarkKicker: document.getElementById('landmark-kicker'),
  landmarkTitle: document.getElementById('landmark-title'),
  landmarkSub: document.getElementById('landmark-sub'),

  aliciaCommsCard: document.getElementById('alicia-comms-card'),
  aliciaCommsL2d: document.getElementById('alicia-comms-l2d'),
  aliciaCommsPortrait: document.getElementById('alicia-comms-portrait'),
  aliciaCommsMood: document.getElementById('alicia-comms-mood'),
  aliciaCommsText: document.getElementById('alicia-comms-text'),
  btnAliciaPoke: document.getElementById('btn-alicia-poke'),

  timerPill: document.getElementById('timer-pill'),
  hudTimerVal: document.getElementById('hud-timer-val'),
  awarenessWrap: document.getElementById('awareness-bar-wrap'),
  hudAwarenessVal: document.getElementById('hud-awareness-val'),
  hudAwarenessFill: document.getElementById('hud-awareness-fill'),

  reticleZone: document.getElementById('reticle-zone'),
  reticleRing: document.getElementById('reticle-ring'),
  lockTargetPill: document.getElementById('lock-target-pill'),
  lockTargetName: document.getElementById('lock-target-name'),
  lockTargetDist: document.getElementById('lock-target-dist'),
  lockHpFill: document.getElementById('lock-hp-fill'),
  miningProgressPill: document.getElementById('mining-progress-pill'),
  miningLabel: document.getElementById('mining-label'),
  miningFill: document.getElementById('mining-fill'),

  extractBanner: document.getElementById('extract-banner'),
  extractCountdown: document.getElementById('extract-countdown'),
  extractFill: document.getElementById('extract-fill'),
  flightAlertBanner: document.getElementById('flight-alert-banner'),
  flightAlertTitle: document.getElementById('flight-alert-title'),
  flightAlertSub: document.getElementById('flight-alert-sub'),
  flightAlertMeterLabel: document.getElementById('flight-alert-meter-label'),
  flightAlertFill: document.getElementById('flight-alert-fill'),
  flightAlertPct: document.getElementById('flight-alert-pct'),
  toastFeed: document.getElementById('toast-feed'),
  bottomHint: document.getElementById('bottom-hint'),
  flightTutCard: document.getElementById('flight-tut-card'),
  btnFlightTutClose: document.getElementById('btn-flight-tut-close'),
  ftcStepMove: document.getElementById('ftc-step-move'),
  ftcStepFire: document.getElementById('ftc-step-fire'),
  ftcStepMine: document.getElementById('ftc-step-mine'),
  ftcStepDash: document.getElementById('ftc-step-dash'),
  ftcTxtMove: document.getElementById('ftc-txt-move'),
  ftcTxtFire: document.getElementById('ftc-txt-fire'),
  ftcTxtMine: document.getElementById('ftc-txt-mine'),
  ftcTxtDash: document.getElementById('ftc-txt-dash'),

  btnOpenHangar: document.getElementById('btn-open-hangar'),
  btnCamView: document.getElementById('btn-cam-view'),
  btnMuteSfx: document.getElementById('btn-mute-sfx'),
  drawer: document.getElementById('control-drawer'),
  btnToggleDrawer: document.getElementById('btn-toggle-drawer'),
  btnCloseDrawer: document.getElementById('btn-close-drawer'),
  btnToeSkycard: document.getElementById('btn-toe-skycard'),
  btnToeSphere: document.getElementById('btn-toe-sphere'),
  btnCalm: document.getElementById('btn-mood-calm'),
  btnDoubt: document.getElementById('btn-mood-doubt'),
  sliderDoubt: document.getElementById('slider-doubt'),
  valDoubt: document.getElementById('val-doubt'),
  sliderRidge: document.getElementById('slider-ridge'),
  valRidge: document.getElementById('val-ridge'),
  sliderFog: document.getElementById('slider-fog'),
  valFog: document.getElementById('val-fog'),
  sliderGiantess: document.getElementById('slider-giantess'),
  valGiantess: document.getElementById('val-giantess'),
  btnFlash: document.getElementById('btn-flashlight'),
  btnBackSortie: document.getElementById('btn-back-sortie'),

  debriefOverlay: document.getElementById('debrief-overlay'),
  debriefBadge: document.getElementById('debrief-badge'),
  debriefTitle: document.getElementById('debrief-title'),
  debriefDesc: document.getElementById('debrief-desc'),
  debriefLootGrid: document.getElementById('debrief-loot-grid'),
  btnDebriefHangar: document.getElementById('btn-debrief-hangar'),
  btnDebriefRetry: document.getElementById('btn-debrief-retry'),

  launchTransition: document.getElementById('launch-transition'),
  ltAlertTag: document.getElementById('lt-alert-tag'),
  ltMarqueeTopA: document.getElementById('lt-marquee-top-a'),
  ltMarqueeTopB: document.getElementById('lt-marquee-top-b'),
  ltMarqueeBotA: document.getElementById('lt-marquee-bot-a'),
  ltMarqueeBotB: document.getElementById('lt-marquee-bot-b'),
  ltSectorLabel: document.getElementById('lt-sector-label'),
  ltCountNum: document.getElementById('lt-count-num'),
  ltStatusLine: document.getElementById('lt-status-line'),
  ltShockwave: document.getElementById('lt-shockwave'),
  ltFlash: document.getElementById('lt-flash'),
  ltChk1: document.getElementById('lt-chk-1'),
  ltChk2: document.getElementById('lt-chk-2'),
  ltChk3: document.getElementById('lt-chk-3'),
  ltChk1Txt: document.getElementById('lt-chk-1-txt'),
  ltChk2Txt: document.getElementById('lt-chk-2-txt'),
  ltChk3Txt: document.getElementById('lt-chk-3-txt'),
};

const aliciaComms = new AliciaComms(
  {
    card: ui.aliciaCommsCard,
    portrait: ui.aliciaCommsPortrait,
    moodTag: ui.aliciaCommsMood,
    textEl: ui.aliciaCommsText,
    pokeBtn: ui.btnAliciaPoke,
  },
  sfx,
  (mood, silent) => {
    if (silent || mood === 'doubt' || mood === 'sigh') return;
    // Specific interaction, tickle (blush) or affection/playful event (happy/tease) softens sky expression!
    if (mood === 'blush' || mood === 'happy' || mood === 'tease') {
      runtime.calmEventTimer = 15.0;
    }
  }
);
if (ui.aliciaCommsL2d && ui.aliciaCommsPortrait) {
  aliciaLive2D.bindPortrait(ui.aliciaCommsL2d, ui.aliciaCommsPortrait);
}

let landmarkBannerTimer = null;
function showLandmarkBanner(lm) {
  if (!lm) return;
  ui.landmarkKicker.textContent = lm.hotMod
    ? t('hud.landmarkKickerHot', { label: translateWorldLabel(lm.hotMod.label) })
    : t('hud.landmarkKicker');
  ui.landmarkTitle.textContent = translateWorldLabel(lm.name);
  ui.landmarkSub.textContent = translateWorldLabel(lm.subtitle);
  ui.landmarkBanner.classList.remove('hidden');
  if (landmarkBannerTimer) clearTimeout(landmarkBannerTimer);
  landmarkBannerTimer = setTimeout(() => {
    ui.landmarkBanner.classList.add('hidden');
  }, 4000);
}

const _dmgProj = new THREE.Vector3();
function spawnDamagePopup(worldPos, dmg, isCrit = false, shielded = false) {
  if (!worldPos || !ui.dmgPopups) return;
  _dmgProj.copy(worldPos).project(camera);
  if (_dmgProj.z > 1.0) return;
  const sx = (_dmgProj.x * 0.5 + 0.5) * window.innerWidth + (Math.random() - 0.5) * 18;
  const sy = (-_dmgProj.y * 0.5 + 0.5) * window.innerHeight + (Math.random() - 0.5) * 14;
  const el = document.createElement('div');
  el.className = `dmg-pop${isCrit ? ' crit' : ''}${shielded && !isCrit ? ' shield' : ''}`;
  el.style.left = `${sx.toFixed(1)}px`;
  el.style.top = `${sy.toFixed(1)}px`;
  el.textContent = isCrit ? `CRIT -${dmg}!` : `-${dmg}`;
  ui.dmgPopups.appendChild(el);
  while (ui.dmgPopups.children.length > 18) {
    ui.dmgPopups.removeChild(ui.dmgPopups.firstChild);
  }
  setTimeout(() => {
    if (el.parentNode) el.parentNode.removeChild(el);
  }, 720);
}

function pushToast(text, kind = 'normal') {
  const el = document.createElement('div');
  el.className = `toast-item ${kind}`;
  el.textContent = text;
  ui.toastFeed.appendChild(el);
  while (ui.toastFeed.children.length > 3) {
    ui.toastFeed.removeChild(ui.toastFeed.firstChild);
  }
  setTimeout(() => {
    if (el.parentNode) el.parentNode.removeChild(el);
  }, 2800);
}

function formatClock(sec) {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function formatCardinal(deg) {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round(deg / 45) % 8];
}

function getSelectedSector() {
  return SECTORS.find((s) => s.id === runtime.selectedSectorId) || SECTORS[0];
}

function activateSectorScene(sectorId) {
  const isDF = sectorId === 'sector_02';
  runtime.activeSectorId = isDF ? 'sector_02' : 'sector_01';
  const isSortie = runtime.appMode === 'sortie';
  const isScenic = runtime.appMode === 'scenic';

  // Sector 01 (荒蕪之谷) objects
  terrain.mesh.visible = !isDF;
  canyonMist.group.visible = !isDF;
  toes.root.visible = !isDF;
  landmarks.root.visible = !isDF;
  if (!isDF && (isSortie || isScenic) && extractionWorld.nodes.length === 0) {
    extractionWorld.resetForSortie(1337);
  }
  extractionWorld.setVisible(!isDF && (isSortie || isScenic));
  extractionWorld.setBeaconVisible(!isDF && isSortie);
  landmarks.setLootVisible(!isDF && isSortie);

  // Sector 02 (黑暗森林) objects
  if (isDF && darkForest.nodes.length === 0) {
    darkForest.resetForSortie(2042);
  }
  darkForest.setActive(isDF, isSortie);

  // Atmosphere, Exposure, Lighting & Sky Giantess Framing
  skySystem.setDarkForestAtmosphere(isDF);
  if (isDF) {
    worldScene.fog = new THREE.FogExp2('#121620', 0.00126);
    renderer.toneMappingExposure = 0.56;
    hemiLight.color.set('#647696');
    hemiLight.groundColor.set('#1b2230');
    hemiLight.intensity = 0.62;
    propKeyLight.intensity = 1.44;
    cosmicRimLight.intensity = 1.52;
    if (ui.hudSectorTitle) ui.hudSectorTitle.textContent = t('hud.sector02Title');
  } else {
    worldScene.fog = new THREE.FogExp2('#463b4b', 0.00105);
    renderer.toneMappingExposure = 0.64;
    hemiLight.color.set('#9ca2bc');
    hemiLight.groundColor.set('#443232');
    hemiLight.intensity = 0.88;
    propKeyLight.intensity = 1.95;
    cosmicRimLight.intensity = 1.25;
    if (ui.hudSectorTitle) ui.hudSectorTitle.textContent = t('hud.sector01Title');
  }
}

function refreshHudLanguage() {
  if (ui.hudSectorTitle) {
    ui.hudSectorTitle.textContent =
      runtime.activeSectorId === 'sector_02' ? t('hud.sector02Title') : t('hud.sector01Title');
  }
  if (ui.btnMuteSfx) ui.btnMuteSfx.textContent = sfx.muted ? t('hud.audioOff') : t('hud.audioOn');
  if (ui.btnCamView) ui.btnCamView.textContent = starship.camMode === 'chase' ? t('hud.camChase') : t('hud.camCockpit');
  if (ui.btnFlash) ui.btnFlash.textContent = runtime.flashlightOn ? t('hud.flashOn') : t('hud.flashOff');
  if (runtime.appMode === 'scenic' && ui.bottomHint) {
    ui.bottomHint.innerHTML = t('hud.hintScenic');
  } else if (runtime.appMode === 'sortie' && ui.bottomHint) {
    ui.bottomHint.innerHTML = t('hud.hintSortie');
  }
  if (runtime.sortie) updateCargoHUD();
  aliciaComms.refreshLanguage();
  mobileControls?.syncFullscreenButtons();
}

// =========================================================================
// 4. Modular Title Screen (GUI 1) & Starport Command Hub (GUI 2) Controller
// =========================================================================
const hubUi = new HubUIController({
  getSave: () => saveState,
  setSave: (ns) => {
    saveState = ns;
  },
  getSelectedSectorId: () => runtime.selectedSectorId,
  setSelectedSectorId: (id) => {
    runtime.selectedSectorId = id;
    saveState.sector = id;
    saveGameState(saveState);
  },
  sfx,
  onLanguageChanged: () => refreshHudLanguage(),
  onEnterTitle: () => setAppMode('title'),
  onEnterHub: () => setAppMode('hub'),
  onEnterPrep: () => {
    saveState = loadGameState();
    setAppMode('prep');
  },
  onEnterColony: () => {
    saveGameState(saveState);
    setAppMode('colony');
  },
  onReturnFromColony: () => {
    saveState = loadGameState();
    setAppMode('hub');
    hubUi.renderCurrentPage();
  },
  onEnterCodex: () => setAppMode('codex'),
  onLaunchSortie: () => launchSortieWithCountdown(),
  onEnterScenic: () => {
    const sec = getSelectedSector();
    if (!sec.unlocked) return;
    activateSectorScene(sec.id);
    if (sec.id === 'sector_02') {
      explorer.applyDarkForestOverlook();
    } else {
      explorer.applyPreset(CAMERA_PRESETS.overlook);
    }
    setAppMode('scenic');
  },
  pushToast: (text, kind) => pushToast(text, kind),
});

mobileControls = new MobileTouchController({
  starship,
  explorer,
  getAppMode: () => runtime.appMode,
  isModalOpen: () =>
    Boolean(
      (ui.debriefOverlay && !ui.debriefOverlay.classList.contains('hidden')) ||
      (ui.launchTransition && !ui.launchTransition.classList.contains('hidden'))
    ),
  onPortraitPauseChange: (isPortrait) => {
    if (runtime.appMode === 'sortie' && runtime.sortie && !runtime.sortie.ended && !runtime.sortie.launchingFreeze) {
      starship.setPaused(isPortrait);
    }
  },
});

function isMenuAppMode(mode) {
  return mode === 'title' || mode === 'hub' || mode === 'prep' || mode === 'colony' || mode === 'codex';
}

// =========================================================================
// 5. Mode Transitions & Sortie Lifecycle
// =========================================================================
function setAppMode(mode) {
  runtime.appMode = mode;
  const isMenu = isMenuAppMode(mode);
  const isSortie = mode === 'sortie';
  const isScenic = mode === 'scenic';

  // Hide main 3D WebGL viewport in menu screens so the last sortie frame never bleeds through
  canvas.style.visibility = isMenu ? 'hidden' : 'visible';

  ui.hudRoot.classList.toggle('hidden', isMenu);
  ui.debriefOverlay.classList.add('hidden');
  ui.landmarkBanner.classList.add('hidden');
  ui.shipVitalsPanel.classList.toggle('hidden', !isSortie);
  ui.scenicTelemetry.classList.toggle('hidden', !isScenic);
  ui.timerPill.classList.toggle('hidden', !isSortie);
  ui.reticleZone.classList.toggle('hidden', !isSortie);
  ui.aliciaCommsCard.classList.toggle('hidden', isMenu);
  ui.extractBanner.classList.add('hidden');
  ui.flightAlertBanner.classList.add('hidden');
  ui.flightAlertBanner.classList.remove('critical');
  document.body.classList.remove('flight-alert-on');
  ui.worldMarkers.style.display = isSortie ? 'block' : 'none';
  ui.hazardVignette.className = 'hazard-vignette';
  ui.btnMuteSfx.textContent = sfx.muted ? t('hud.audioOff') : t('hud.audioOn');
  ui.btnCamView.textContent = starship.camMode === 'chase' ? t('hud.camChase') : t('hud.camCockpit');

  starship.setActive(isSortie);
  alienFleet.setVisible(isSortie);

  if (!isMenu) {
    const selSec = getSelectedSector();
    const targetSectorId =
      isSortie && runtime.sortie
        ? runtime.sortie.sectorId
        : (selSec.unlocked ? selSec.id : 'sector_01');
    activateSectorScene(targetSectorId);
  }

  // Switch between Hangar/Menu BGM and Sortie BGM (resume if returning from Colony)
  if (mode !== 'colony') sfx.setBgmSuspended(false);
  const sortieBgmKey = runtime.sortie?.sectorId === 'sector_02' ? 'darkForest' : 'sortie';
  sfx.setBgmTrack(isSortie ? sortieBgmKey : 'hangar');
  if (!isSortie) {
    ui.flightTutCard?.classList.add('hidden');
    sfx.updateEngineHum(false, 0, false, 0.016);
    sfx.setMiningActive(false);
  }

  hubUi.showScreen(mode);

  if (isMenu) {
    runtime.calmEventTimer = 0;
    runtime.moodDoubt = 1.0;
  } else if (isScenic) {
    ui.bottomHint.innerHTML = t('hud.hintScenic');
  } else if (isSortie) {
    ui.bottomHint.innerHTML = t('hud.hintSortie');
  }
  mobileControls?.syncMode(mode);
}

let launchTimers = [];
function clearLaunchTransition() {
  for (const id of launchTimers) clearTimeout(id);
  launchTimers = [];
  runtime.isLaunching = false;
  if (ui.launchTransition) {
    ui.launchTransition.classList.remove('visible', 'critical', 'mode-extract', 'step-2', 'step-1');
    ui.launchTransition.classList.add('hidden');
  }
  ui.ltFlash?.classList.remove('boom');
}

function _configureTransitionBanner(prefix, secLoc) {
  if (ui.ltAlertTag) ui.ltAlertTag.textContent = t(`${prefix}.alertTag`);
  if (ui.ltSectorLabel) ui.ltSectorLabel.textContent = t(`${prefix}.targetLock`, { code: secLoc.code, name: secLoc.name });
  const mTop = t(`${prefix}.marqueeTop`);
  const mBot = t(`${prefix}.marqueeBot`);
  if (ui.ltMarqueeTopA) ui.ltMarqueeTopA.textContent = mTop;
  if (ui.ltMarqueeTopB) ui.ltMarqueeTopB.textContent = mTop;
  if (ui.ltMarqueeBotA) ui.ltMarqueeBotA.textContent = mBot;
  if (ui.ltMarqueeBotB) ui.ltMarqueeBotB.textContent = mBot;
  if (ui.ltChk1Txt) ui.ltChk1Txt.textContent = t(`${prefix}.chk1`);
  if (ui.ltChk2Txt) ui.ltChk2Txt.textContent = t(`${prefix}.chk2`);
  if (ui.ltChk3Txt) ui.ltChk3Txt.textContent = t(`${prefix}.chk3`);
}

function _applyTransitionStep(num, statusTxt, pitch, chkStates) {
  if (ui.ltCountNum) {
    ui.ltCountNum.textContent = String(num);
    ui.ltCountNum.style.animation = 'none';
    void ui.ltCountNum.offsetWidth;
    ui.ltCountNum.style.animation = '';
  }
  if (ui.ltStatusLine) ui.ltStatusLine.textContent = statusTxt;
  if (ui.ltChk1) ui.ltChk1.className = `lt-chk ${chkStates[0]}`;
  if (ui.ltChk2) ui.ltChk2.className = `lt-chk ${chkStates[1]}`;
  if (ui.ltChk3) ui.ltChk3.className = `lt-chk ${chkStates[2]}`;
  if (ui.ltShockwave) {
    ui.ltShockwave.classList.remove('pulse');
    void ui.ltShockwave.offsetWidth;
    ui.ltShockwave.classList.add('pulse');
  }
  sfx.playUiClick(pitch);
}

function launchSortieWithCountdown() {
  if (runtime.isLaunching) return;
  const sec = getSelectedSector();
  if (!sec.unlocked) return;

  clearLaunchTransition();
  runtime.isLaunching = true;

  // Begin crossfading to Sortie BGM & trigger departure bay alert immediately!
  sfx.setBgmTrack(sec.id === 'sector_02' ? 'darkForest' : 'sortie');
  sfx.playAlert(false);

  const secLoc = getSectorText(sec);
  _configureTransitionBanner('launch', secLoc);
  if (ui.launchTransition) {
    ui.launchTransition.classList.remove('hidden', 'critical', 'mode-extract', 'step-2', 'step-1');
    requestAnimationFrame(() => ui.launchTransition.classList.add('visible'));
  }

  // Step 3: Reactor ignition
  _applyTransitionStep(3, t('launch.step3'), 0.84, ['active', '', '']);

  // Step 2: Catapult rail lock
  launchTimers.push(
    setTimeout(() => {
      ui.launchTransition?.classList.add('step-2');
      _applyTransitionStep(2, t('launch.step2'), 0.98, ['done', 'active', '']);
    }, 850)
  );

  // Step 1: Critical red hazard & pre-load 3D sector behind launch screen
  launchTimers.push(
    setTimeout(() => {
      ui.launchTransition?.classList.add('step-1', 'critical');
      sfx.playAlert(true);
      _applyTransitionStep(1, t('launch.step1'), 1.16, ['done', 'done', 'engage']);
      startSortie(true);
    }, 1700)
  );

  // Ignition Flash -> Launch into live 3D Sortie!
  launchTimers.push(
    setTimeout(() => {
      sfx.playWarpSuccess();
      ui.ltFlash?.classList.add('boom');
    }, 2480)
  );
  launchTimers.push(
    setTimeout(() => {
      if (runtime.sortie) runtime.sortie.launchingFreeze = false;
      starship.setPaused(false);
      ui.ltFlash?.classList.remove('boom');
      ui.launchTransition?.classList.remove('visible');
    }, 2660)
  );
  launchTimers.push(
    setTimeout(() => {
      ui.launchTransition?.classList.add('hidden');
      ui.launchTransition?.classList.remove('critical', 'mode-extract', 'step-2', 'step-1');
      runtime.isLaunching = false;
    }, 3060)
  );
}

/**
 * Independent 3-2-1 Return / Extraction Transition Countdown:
 * Completely decoupled from the extraction beacon hold timer or sortie clock —
 * smoothly bridges gameplay end (warp extract OR timeout/escape) into the Starport Debrief!
 */
function playReturnTransition(success, sectorId, onComplete) {
  clearLaunchTransition();
  runtime.isLaunching = true;

  const rawSec = SECTORS.find((x) => x.id === sectorId) || SECTORS[0];
  const secLoc = getSectorText(rawSec);
  const prefix = success ? 'extract' : 'eject';

  _configureTransitionBanner(prefix, secLoc);
  if (ui.launchTransition) {
    ui.launchTransition.classList.remove('hidden', 'critical', 'mode-extract', 'step-2', 'step-1');
    if (success) ui.launchTransition.classList.add('mode-extract');
    else ui.launchTransition.classList.add('critical');
    requestAnimationFrame(() => ui.launchTransition.classList.add('visible'));
  }

  // Step 3
  _applyTransitionStep(3, t(`${prefix}.step3`), success ? 0.94 : 0.80, ['active', '', '']);

  // Step 2
  launchTimers.push(
    setTimeout(() => {
      ui.launchTransition?.classList.add('step-2');
      _applyTransitionStep(2, t(`${prefix}.step2`), success ? 1.06 : 0.90, ['done', 'active', '']);
    }, 760)
  );

  // Step 1
  launchTimers.push(
    setTimeout(() => {
      ui.launchTransition?.classList.add('step-1');
      _applyTransitionStep(
        1,
        t(`${prefix}.step1`),
        success ? 1.22 : 1.05,
        ['done', 'done', success ? 'done' : 'engage']
      );
    }, 1520)
  );

  // Smooth Warp Flash -> Reveal Debrief Card cleanly!
  launchTimers.push(
    setTimeout(() => {
      if (success) sfx.playWarpSuccess();
      else sfx.playAlert(false);
      ui.ltFlash?.classList.add('boom');
      if (typeof onComplete === 'function') onComplete();
    }, 2220)
  );
  launchTimers.push(
    setTimeout(() => {
      ui.ltFlash?.classList.remove('boom');
      ui.launchTransition?.classList.remove('visible');
    }, 2400)
  );
  launchTimers.push(
    setTimeout(() => {
      ui.launchTransition?.classList.add('hidden');
      ui.launchTransition?.classList.remove('critical', 'mode-extract', 'step-2', 'step-1');
      runtime.isLaunching = false;
    }, 2780)
  );
}

function startSortie(freezeDuringFade = false) {
  const sec = getSelectedSector();
  const sectorId = sec.unlocked ? sec.id : 'sector_01';
  const isDF = sectorId === 'sector_02';
  const stats = { ...getComputedShipStats(saveState) };
  const anomaly = getSectorAnomalyStats(saveState, sectorId);
  stats.miningMult *= anomaly.miningMult;
  stats.salvoCdMult = anomaly.salvoCdMult;
  stats.scanCdMult = anomaly.scanCdMult;
  stats.boostDrainMult = anomaly.boostDrainMult;

  const runSeed = Math.floor(1000 + Math.random() * 8999);
  runtime.manualDoubtOverride = null;
  runtime.calmEventTimer = 0.0;
  runtime.moodDoubt = 1.0; // Always begin sortie with Alicia's canonical Doubt expression!
  runtime.lastAwarenessStage = 0;

  // Consume loaded Neuro-Inhibitors immediately upon sortie launch (regardless of win or fail)
  const consumedInhibitors = Math.min(stats.wageredInhibitors || 0, saveState.resources.inhibitors || 0);
  if (consumedInhibitors > 0) {
    saveState.resources.inhibitors = Math.max(0, (saveState.resources.inhibitors || 0) - consumedInhibitors);
    saveState.wagerInhibitors = Math.min(saveState.wagerInhibitors || 0, saveState.resources.inhibitors || 0);
    saveGameState(saveState);
  }

  runtime.sortie = {
    sectorId,
    runSeed,
    stats,
    anomaly,
    wageredInhibitors: consumedInhibitors,
    consumedInhibitors,
    equippedSnapshot: { ...(stats.moduleLevels || {}) },
    launchingFreeze: Boolean(freezeDuringFade),
    pheromoneDecay: 0,
    pheromoneWarned: false,
    reinforcementTriggered: false,
    quakeCheckTimer: 5.5,
    quakeTelegraphTimer: 0,
    quakeBlushTimer: 0,
    quakeCooldown: 0,
    flightTut: !saveState.tutorial?.flightSeen
      ? { active: true, elapsed: 0, move: false, fire: false, mine: false, dash: false }
      : null,
    currentLandmarkId: null,
    creditBonusFromRelics: 0,
    timeLeft: stats.maxTimeSec,
    awareness: 0,
    emergencyMode: false,
    extractProgress: 0,
    cargoTotal: 0,
    loot: { keratin: 0, sebum: 0, scrap: 0, sweat: 0, condensate: 0, darkCore: 0, pheromone: 0 },
    kills: 0,
    monolithsBroken: 0,
    relicsCollected: 0,
    ended: false,
  };

  let runInfo;
  if (isDF) {
    runInfo = darkForest.resetForSortie(runSeed);
    runtime.worldColliders = darkForest.getColliders();
    alienFleet.resetForSortie(darkForest.landmarks, 'sector_02', anomaly.enemyMult);
    starship.resetForSortie(stats, 'sector_02', darkForest.spawnPose);
  } else {
    runInfo = landmarks.resetForSortie(runSeed);
    extractionWorld.resetForSortie(runSeed, landmarks.landmarks);
    runtime.worldColliders = landmarks.getColliders().concat(extractionWorld.getColliders());
    alienFleet.resetForSortie(landmarks.landmarks, 'sector_01', anomaly.enemyMult);
    starship.resetForSortie(stats, 'sector_01', extractionWorld.spawnPose);
  }
  aliciaComms.resetForSortie(sectorId);
  setAppMode('sortie');
  if (freezeDuringFade) starship.setPaused(true);
  ui.hudRunSeed.textContent = `#${runSeed}`;
  ui.hudAwarenessVal.textContent = t('hud.awareness', { n: 0 });
  ui.moodBadge.textContent = t('hud.moodDoubt');
  ui.skillScanCd.textContent = t('hud.ready');
  ui.skillDashCd.textContent = t('hud.ready');
  updateCargoHUD();
  syncFlightTutorialCard(true);

  const sep = getLang() === 'en' ? ', ' : '、';
  const hotNames = runInfo.hotLandmarks.map((h) => translateWorldLabel(h.name)).join(sep);
  const wagerNote = stats.wageredInhibitors > 0
    ? t('toast.wagerNote', { n: stats.wageredInhibitors, sec: stats.maxTimeSec })
    : '';
  if (isDF) {
    pushToast(t('toast.sortieStartS2', { wager: wagerNote, hot: hotNames }), 'normal');
  } else {
    pushToast(t('toast.sortieStartS1', { hot: hotNames, wager: wagerNote }), 'normal');
  }
}

function addLootToSortie(type, amount, silentToast = false) {
  const s = runtime.sortie;
  if (!s || s.ended) return false;
  const free = s.stats.cargoCap - s.cargoTotal;
  if (free <= 0) {
    const now = performance.now();
    if (now - runtime.lastFullWarnAt > 2500) {
      runtime.lastFullWarnAt = now;
      pushToast(t('toast.cargoFull'), 'warn');
    }
    return false;
  }
  const take = Math.min(amount, free);
  s.loot[type] = (s.loot[type] || 0) + take;
  s.cargoTotal += take;
  const meta = getResourceText(RESOURCE_META[type]);
  sfx.playPickup(meta ? meta.tier : 1);
  if (!silentToast) pushToast(`+${take} ${meta.icon} ${meta.name}`, 'good');
  updateCargoHUD();
  return true;
}

function updateCargoHUD() {
  const s = runtime.sortie;
  if (!s) return;
  ui.hudCargoCount.textContent = `${s.cargoTotal} / ${s.stats.cargoCap}`;
  ui.hudSafeboxCap.textContent = `${s.stats.safeBoxCap}`;

  const chips = Object.entries(s.loot)
    .filter(([, v]) => v > 0)
    .map(([k, v]) => {
      const m = getResourceText(RESOURCE_META[k]);
      return `<span class="loot-chip" style="color:${m.color}"><img class="res-icon-sm" src="${m.image}" alt="" />${m.short} ×${v}</span>`;
    });

  ui.hudLootStrip.innerHTML =
    chips.length > 0
      ? chips.join('')
      : `<span class="loot-chip empty">${t('hud.cargoEmpty')}</span>`;
}

function finishSortie(success, reasonText) {
  const s = runtime.sortie;
  if (!s || s.ended) return;
  s.ended = true;
  starship.setPaused(false);
  starship.setActive(false);
  sfx.updateEngineHum(false, 0, false, 0.016);
  sfx.setMiningActive(false);
  sfx.setBgmTrack('hangar');
  ui.landmarkBanner.classList.add('hidden');
  ui.extractBanner.classList.add('hidden');
  ui.flightAlertBanner.classList.add('hidden');
  ui.flightAlertBanner.classList.remove('critical');
  document.body.classList.remove('flight-alert-on');
  ui.hazardVignette.className = 'hazard-vignette';
  ui.worldMarkers.innerHTML = '';

  // 1. Calculate retained loot (100% on warp success, highest-value items up to safeBoxCap on failure)
  const kept = { keratin: 0, sebum: 0, scrap: 0, sweat: 0, condensate: 0, darkCore: 0, pheromone: 0 };
  let creditBonus = 0;
  const consumedInhibitors = s.consumedInhibitors ?? s.wageredInhibitors ?? 0;
  let rescueFee = 0;
  const lostModuleNames = [];

  if (success) {
    sfx.playWarpSuccess();
    for (const k of Object.keys(kept)) {
      kept[k] = s.loot[k] || 0;
      creditBonus += kept[k] * (RESOURCE_META[k]?.value || 0);
    }
    creditBonus += 45 + s.kills * 14 + (s.creditBonusFromRelics || 0);
    saveState.stats.sortiesCompleted += 1;
  } else {
    sfx.playExplosion(true);
    // Prioritize highest-tier loot for the Safe-Box!
    const priority = ['pheromone', 'darkCore', 'condensate', 'sweat', 'sebum', 'scrap', 'keratin'];
    let boxLeft = s.stats.safeBoxCap;
    for (const k of priority) {
      const have = s.loot[k] || 0;
      const take = Math.min(have, boxLeft);
      kept[k] = take;
      boxLeft -= take;
    }
    creditBonus = 20 + s.kills * 6 + Math.round((s.creditBonusFromRelics || 0) * 0.4);
    saveState.stats.sortiesFailed += 1;

    // Consumable ship module destruction on failed sortie (unified with Colony security/insurance tier)
    const policy = resolveInsurancePolicy(saveState);
    rescueFee = policy.rescueFee;
    saveState.resources.credits = Math.max(0, (saveState.resources.credits || 0) - rescueFee);

    const equippedList = SHIP_MODULE_ORDER
      .map((id) => ({ id, lv: s.equippedSnapshot?.[id] || 0 }))
      .filter((item) => item.lv > 0);
    // Shuffle equipped modules when insurance partially protects them
    for (let i = equippedList.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [equippedList[i], equippedList[j]] = [equippedList[j], equippedList[i]];
    }
    let maxDestroyed = 0;
    if (equippedList.length > 0 && policy.lossMax > 0 && policy.protectionRate < 1) {
      if (policy.protectionRate > 0) {
        maxDestroyed = Math.random() < policy.protectionRate ? 0 : policy.lossMax;
      } else {
        const span = Math.max(0, policy.lossMax - policy.lossMin + 1);
        maxDestroyed = policy.lossMin + Math.floor(Math.random() * span);
      }
    }
    const lang = getLang();
    for (let i = 0; i < Math.min(maxDestroyed, equippedList.length); i++) {
      const { id, lv } = equippedList[i];
      if (Array.isArray(saveState.moduleInventory?.[id])) {
        saveState.moduleInventory[id][lv] = Math.max(0, (saveState.moduleInventory[id][lv] | 0) - 1);
        if (saveState.moduleInventory[id][lv] <= 0 && saveState.equippedModules?.[id] === lv) {
          let fallbackTier = 0;
          for (let t = lv - 1; t >= 1; t--) {
            if ((saveState.moduleInventory[id][t] | 0) > 0) {
              fallbackTier = t;
              break;
            }
          }
          saveState.equippedModules[id] = fallbackTier;
        }
      }
      const modDef = SHIP_MODULES[id];
      const modName = modDef ? (lang === 'en' ? modDef.nameEn : (lang === 'ja' ? modDef.nameJa : modDef.name)) : id;
      lostModuleNames.push(`${modName} Lv.${lv}`);
    }
  }

  // 2. Anti-Softlock Colony Passive Yield (Awarded on EVERY sortie — win OR fail!)
  const passive = getColonyPassiveYield(saveState);
  saveState.resources.credits += creditBonus + passive.credits;
  saveState.resources.keratin = (saveState.resources.keratin || 0) + passive.keratin;
  saveState.resources.scrap = (saveState.resources.scrap || 0) + passive.scrap;
  for (const [k, v] of Object.entries(kept)) {
    saveState.resources[k] = (saveState.resources[k] || 0) + v;
  }

  saveState.stats.totalSorties = (saveState.stats.totalSorties || 0) + 1;
  saveState.stats.enemiesDestroyed += s.kills;
  saveState.stats.monolithsBroken += s.monolithsBroken;

  // Apply Sector Anomaly credit multiplier & reroll 1-2 fresh anomalies for next sortie!
  if (s.anomaly?.creditMult && s.anomaly.creditMult !== 1.0) {
    const extraCr = Math.round(creditBonus * (s.anomaly.creditMult - 1.0));
    creditBonus += extraCr;
    saveState.resources.credits += extraCr;
  }
  if (!saveState.sectorAnomalies) saveState.sectorAnomalies = {};
  saveState.sectorAnomalies[s.sectorId] = rollSectorAnomalies(s.anomaly?.ids || []);

  const labLv = saveState.facilities?.inhibitorLab || 0;
  let freeInhibitor = 0;
  if (labLv >= 3 || (labLv === 2 && saveState.stats.totalSorties % 2 === 0)) {
    freeInhibitor = 1;
    saveState.resources.inhibitors = (saveState.resources.inhibitors || 0) + 1;
  }

  // Clamp wager slider to remaining stock
  saveState.wagerInhibitors = Math.min(saveState.wagerInhibitors || 0, saveState.resources.inhibitors || 0);

  // 3. Tick down Alicia's Review Countdown (1 per sortie)
  if (!saveState.negotiation) {
    saveState.negotiation = { reviewCountdown: 3, reviewInterval: 3, roundIndex: 0, wins: 0 };
  }
  saveState.negotiation.reviewCountdown = Math.max(0, (saveState.negotiation.reviewCountdown ?? 3) - 1);
  saveGameState(saveState);

  // 4. Populate Debrief Overlay
  ui.debriefBadge.className = `debrief-badge ${success ? 'win' : 'fail'}`;
  ui.debriefBadge.textContent = success ? t('debrief.badgeWin') : t('debrief.badgeFail');
  ui.debriefTitle.textContent = success ? t('debrief.titleWin') : t('debrief.titleFail');

  const sep = getLang() === 'en' ? ', ' : '、';
  const notes = [reasonText];
  if (lostModuleNames.length > 0) {
    notes.push(t('debrief.lostModules', { list: lostModuleNames.join(sep) }));
  }
  if (rescueFee > 0) {
    notes.push(t('debrief.rescueFee', { fee: rescueFee }));
  }
  ui.debriefDesc.textContent = notes.join(' ');

  const inhibSummary = consumedInhibitors > 0
    ? t('debrief.inhibConsumed', { n: consumedInhibitors })
    : t('debrief.inhibNone');

  const cards = [
    `<div class="inv-cell"><span class="ic-name">${t('debrief.cellOp')}</span><strong style="color:#f0c975">${t('debrief.cellOpVal', { n: creditBonus })}</strong></div>`,
    `<div class="inv-cell"><span class="ic-name">${t('debrief.cellColony')}</span><strong style="color:#5ae2ff">${t('debrief.cellColonyVal', { cr: passive.credits, ker: passive.keratin, scr: passive.scrap })}</strong></div>`,
    `<div class="inv-cell"><span class="ic-name">${t('debrief.cellInhib')}</span><strong style="color:${consumedInhibitors > 0 ? '#f6b26b' : '#94a3b8'}">${inhibSummary}${freeInhibitor ? t('debrief.inhibFree') : ''}</strong></div>`,
    `<div class="inv-cell"><span class="ic-name">${t('debrief.cellKills')}</span><strong style="color:#cf7468">${t('debrief.cellKillsVal', { n: s.kills })}</strong></div>`,
    ...Object.entries(kept)
      .filter(([, v]) => v > 0)
      .map(([k, v]) => {
        const m = getResourceText(RESOURCE_META[k]);
        return `<div class="inv-cell"><span class="ic-name">${m.short}</span><strong style="color:${m.color}">+${v}</strong></div>`;
      }),
  ];
  ui.debriefLootGrid.innerHTML = cards.join('');
  ui.btnDebriefRetry.textContent = t('debrief.btnRetry');

  // Play independent 3-2-1 Extraction / Emergency Return transition before revealing Debrief!
  playReturnTransition(success, s.sectorId, () => {
    ui.debriefOverlay.classList.remove('hidden');
  });
}

// =========================================================================
// 6. 3D-to-2D Projected Contact Markers (NO WALLHACK — Close-Range or Active Sonar Scan Only!)
// =========================================================================
const WORLD_UNIT_KM = 20.0; // 1 scene unit = 20 km (Alicia 1 AU = 150M km -> Hair shaft 500u = 10,000 km)
function formatKm(distUnits) {
  const km = distUnits * WORLD_UNIT_KM;
  if (km >= 1000) return `${Math.round(km).toLocaleString()} km`;
  return km < 10 ? `${km.toFixed(1)} km` : `${Math.round(km)} km`;
}

const _projVec = new THREE.Vector3();
function updateWorldMarkers(shipStats, lockedEnemy = null) {
  const s = runtime.sortie;
  if (!s || runtime.appMode !== 'sortie') return;
  const w = window.innerWidth;
  const h = window.innerHeight;
  const shipPos = starship.position;

  const isScanning = starship.scanActiveTimer > 0;
  const scanOpacity = isScanning ? Math.min(1.0, starship.scanActiveTimer / 1.8) : 1.0;

  const htmlParts = [];

  function projectItem(worldPos, cssClass, label, hpPct = null, stickToEdge = false, maxDist = 260, opacity = 1.0, showTagForce = false) {
    const dist = shipPos.distanceTo(worldPos);
    if (!stickToEdge && dist > maxDist) return;

    _projVec.copy(worldPos).project(camera);
    const behind = _projVec.z > 1.0;
    let sx = (_projVec.x * 0.5 + 0.5) * w;
    let sy = (-_projVec.y * 0.5 + 0.5) * h;

    if (behind) {
      sx = w - sx;
      sy = h - 42;
    }

    const pad = 42;
    const onScreen = !behind && sx > pad && sx < w - pad && sy > pad && sy < h - pad;
    if (!onScreen && !stickToEdge) return;

    sx = THREE.MathUtils.clamp(sx, pad, w - pad);
    sy = THREE.MathUtils.clamp(sy, 76, h - 84);

    const showLabel = stickToEdge || showTagForce || dist <= 78;
    const hpBar =
      hpPct !== null && showLabel
        ? `<div class="m-hp"><i style="width:${Math.max(0, Math.min(100, hpPct * 100)).toFixed(0)}%"></i></div>`
        : '';
    const tagHtml = showLabel ? `<span class="m-tag">${label} ${formatKm(dist)}</span>` : '';

    htmlParts.push(`
      <div class="w-marker ${cssClass}" style="left:${sx.toFixed(1)}px;top:${sy.toFixed(1)}px;opacity:${opacity.toFixed(2)}">
        <div class="m-diamond"></div>
        ${hpBar}
        ${tagHtml}
      </div>
    `);
  }

  // Extraction point: understated marker only when carrying cargo, during scan, or when nearby (<140m)
  const isDF = s.sectorId === 'sector_02';
  const activeBeaconPos = isDF ? darkForest.beaconPos : extractionWorld.beaconPos;
  const beaconTop = activeBeaconPos.clone().add(new THREE.Vector3(0, 12, 0));
  const beaconDist = shipPos.distanceTo(beaconTop);
  if (s.cargoTotal > 0 || isScanning || beaconDist < 140) {
    projectItem(beaconTop, 'beacon', t('hud.beaconTag'), null, s.cargoTotal > 0, 1800, 0.85);
  }

  // Enemy Warships: HIDDEN by default beyond 62m (no free wallhack!) — revealed up to 580m ONLY by Active Scan [X]!
  for (const e of alienFleet.enemies) {
    if (e.dead) continue;
    const dist = shipPos.distanceTo(e.position);
    const isClose = dist <= 62;
    const isLocked = lockedEnemy && lockedEnemy.enemy === e;
    if (!isClose && !isLocked && !isScanning) continue;

    const hpRatio = (e.hp + e.shield) / (e.maxHp + e.maxShield);
    const shortName =
      e.kind === 'cruiser'
        ? t('enemy.cruiser')
        : e.kind === 'frigate'
        ? (e.isElite ? t('enemy.frigateElite') : t('enemy.frigate'))
        : e.kind === 'swarmer'
        ? (e.isElite ? t('enemy.swarmerElite') : t('enemy.swarmer'))
        : t('enemy.drone');
    const op = isClose || isLocked ? 0.95 : scanOpacity * 0.92;
    projectItem(e.position, `enemy ${e.kind}`, shortName, hpRatio, false, 580, op, isScanning && dist < 380);
  }

  // Landmarks, Randomized Interior Caches & Mineral Veins:
  const activeCaches = isDF ? darkForest.caches : landmarks.caches;
  const activeLandmarks = isDF ? darkForest.landmarks : landmarks.landmarks;
  const activeNodes = isDF ? darkForest.nodes : extractionWorld.nodes;

  for (const c of activeCaches) {
    if (c.collected) continue;
    const dist = shipPos.distanceTo(c.position);
    if (!isScanning && dist > 54) continue;
    const op = dist <= 54 ? 0.92 : scanOpacity * 0.88;
    projectItem(
      c.position,
      c.isAugmentCore ? 'core' : 'relic',
      c.isAugmentCore ? t('node.coreCache') : translateWorldLabel(c.label),
      null,
      false,
      360,
      op,
      true
    );
  }

  if (isScanning) {
    for (const lm of activeLandmarks) {
      const lmName = translateWorldLabel(lm.name);
      const tag = lm.hotMod ? t('hud.landmarkTagHot', { name: lmName }) : lmName;
      projectItem(lm.markerPos, 'landmark', tag, null, false, 920, scanOpacity * 0.86, true);
    }

    for (const n of activeNodes) {
      if (n.depleted) continue;
      let range = 360;
      let tag = translateWorldLabel(n.label) || 'Vein';
      if (n.type === 'keratin') { range = 340; tag = t('node.keratin'); }
      else if (n.type === 'sweat') {
        range = 440; tag = t('node.sweat');
        if (shipStats.sweatShieldLv < 1) tag += t('node.sweatReq');
      } else if (n.type === 'darkCore') {
        range = 620; tag = t('node.darkCore');
        if (shipStats.darkBreakerLv < 1) tag += t('node.darkCoreReq');
      } else if (n.type === 'sebum') {
        range = 380; tag = t('node.sebum');
      } else if (n.type === 'condensate') {
        range = 580; tag = t('node.condensate');
        if (shipStats.condensateExtractorLv < 1) tag += t('node.condensateReq');
      }
      projectItem(n.position, n.type, tag, null, false, range, scanOpacity * 0.85, distCheck(shipPos, n.position, 210));
    }
  }

  ui.worldMarkers.innerHTML = htmlParts.join('');
}

function distCheck(a, b, maxD) {
  return a.distanceTo(b) <= maxD;
}

// =========================================================================
// 7. In-Game HUD & Debug Event Bindings (Menu/Hub events live in js/hubUi.js)
// =========================================================================
ui.btnOpenHangar.addEventListener('click', () => {
  sfx.playUiClick(0.94);
  if (runtime.appMode === 'sortie' && runtime.sortie && !runtime.sortie.ended && runtime.sortie.cargoTotal > 0) {
    finishSortie(false, t('reason.abort'));
  } else {
    setAppMode('hub');
  }
});
ui.btnBackSortie.addEventListener('click', () => {
  sfx.playUiClick(1.04);
  if (runtime.sortie && !runtime.sortie.ended) {
    setAppMode('sortie');
  } else {
    startSortie();
  }
});
ui.btnDebriefHangar.addEventListener('click', () => {
  sfx.playUiClick(0.96);
  setAppMode('hub');
});
ui.btnDebriefRetry.addEventListener('click', () => {
  sfx.playUiClick(1.08);
  setAppMode('prep');
});

ui.btnCamView.addEventListener('click', () => {
  if (runtime.appMode !== 'sortie') return;
  sfx.playUiClick(1.02);
  starship.camMode = starship.camMode === 'chase' ? 'cockpit' : 'chase';
  ui.btnCamView.textContent = starship.camMode === 'chase' ? t('hud.camChase') : t('hud.camCockpit');
});

ui.btnMuteSfx.addEventListener('click', () => {
  const nextMute = !sfx.muted;
  saveState.settings.muted = nextMute;
  sfx.setMuted(nextMute);
  if (!nextMute) {
    sfx.unlock();
    sfx.playUiClick(1.0);
  }
  saveGameState(saveState);
  hubUi.applySavedAudioSettings();
  ui.btnMuteSfx.textContent = sfx.muted ? t('hud.audioOff') : t('hud.audioOn');
});

ui.btnToggleDrawer.addEventListener('click', () => {
  const hiddenNow = ui.drawer.classList.toggle('hidden');
  ui.drawer.classList.toggle('collapsed', hiddenNow);
});
if (ui.btnCloseDrawer) {
  ui.btnCloseDrawer.addEventListener('click', () => {
    ui.drawer.classList.add('hidden', 'collapsed');
  });
}

document.querySelectorAll('[data-preset]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const key = btn.getAttribute('data-preset');
    if (CAMERA_PRESETS[key]) {
      setAppMode('scenic');
      explorer.applyPreset(CAMERA_PRESETS[key]);
      ui.modeReadout.textContent = explorer.mode === 'ground' ? t('hud.scenicFps') : t('hud.scenicDrone');
    }
  });
});

ui.btnCalm.addEventListener('click', () => {
  runtime.manualDoubtOverride = 0.0;
  ui.sliderDoubt.value = '0.00';
  ui.valDoubt.textContent = '0.00';
  ui.btnCalm.classList.add('active');
  ui.btnDoubt.classList.remove('active');
});

function applyToeMode(mode) {
  const actual = toes.setMode(mode);
  if (ui.btnToeSkycard) ui.btnToeSkycard.classList.toggle('active', actual === 'skycard');
  if (ui.btnToeSphere) ui.btnToeSphere.classList.toggle('active', actual === 'sphere');
}
if (ui.btnToeSkycard) ui.btnToeSkycard.addEventListener('click', () => applyToeMode('skycard'));
if (ui.btnToeSphere) ui.btnToeSphere.addEventListener('click', () => applyToeMode('sphere'));
ui.btnDoubt.addEventListener('click', () => {
  runtime.manualDoubtOverride = 1.0;
  ui.sliderDoubt.value = '1.00';
  ui.valDoubt.textContent = '1.00';
  ui.btnDoubt.classList.add('active');
  ui.btnCalm.classList.remove('active');
});
ui.sliderDoubt.addEventListener('input', (e) => {
  const v = parseFloat(e.target.value);
  runtime.manualDoubtOverride = v;
  ui.valDoubt.textContent = v.toFixed(2);
});

ui.sliderRidge.addEventListener('input', (e) => {
  const val = parseFloat(e.target.value);
  ui.valRidge.textContent = `${val.toFixed(2)}x`;
  terrain.rebuild(val);
});
ui.sliderFog.value = '0.0014';
ui.valFog.textContent = '0.0011';
ui.sliderFog.addEventListener('input', (e) => {
  const val = parseFloat(e.target.value);
  ui.valFog.textContent = val.toFixed(4);
  terrain.material.uniforms.uFogDensity.value = val;
  if (worldScene.fog) worldScene.fog.density = val;
});
ui.sliderGiantess.addEventListener('input', (e) => {
  const val = parseFloat(e.target.value);
  ui.valGiantess.textContent = `${val.toFixed(2)}x`;
  skySystem.setGiantessScale(val);
});

ui.btnFlash.addEventListener('click', () => {
  runtime.flashlightOn = !runtime.flashlightOn;
  ui.btnFlash.classList.toggle('active', runtime.flashlightOn);
  ui.btnFlash.textContent = runtime.flashlightOn ? t('hud.flashOn') : t('hud.flashOff');
});

function toggleDebugMode(forceVal = null) {
  runtime.debugMode = forceVal !== null ? Boolean(forceVal) : !runtime.debugMode;
  document.querySelectorAll('.debug-only').forEach((el) => {
    el.classList.toggle('hidden', !runtime.debugMode);
  });
  if (runtime.debugMode) {
    ui.drawer.classList.remove('hidden', 'collapsed');
    pushToast(t('hud.debugOn'), 'normal');
  } else {
    ui.drawer.classList.add('hidden', 'collapsed');
    pushToast(t('hud.debugOff'), 'normal');
  }
}

window.addEventListener('keydown', (e) => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;

  // Ignore 3D in-game hotkeys while in Title / Hub / Prep / Colony pages
  if (isMenuAppMode(runtime.appMode)) return;

  // Browser-safe Debug / Tuning Mode toggle: Alt + Shift + D
  if (e.altKey && e.shiftKey && e.code === 'KeyD') {
    e.preventDefault();
    toggleDebugMode();
    return;
  }

  if (runtime.debugMode && e.code === 'Digit1') {
    runtime.manualDoubtOverride = 0.0;
    ui.sliderDoubt.value = '0.00';
    ui.valDoubt.textContent = '0.00';
  } else if (runtime.debugMode && e.code === 'Digit2') {
    runtime.manualDoubtOverride = 1.0;
    ui.sliderDoubt.value = '1.00';
    ui.valDoubt.textContent = '1.00';
  } else if (e.code === 'KeyT') {
    runtime.flashlightOn = !runtime.flashlightOn;
    ui.btnFlash.classList.toggle('active', runtime.flashlightOn);
    ui.btnFlash.textContent = runtime.flashlightOn ? t('hud.flashOn') : t('hud.flashOff');
  } else if (e.code === 'KeyH') {
    runtime.hudHidden = !runtime.hudHidden;
    ui.hudRoot.classList.toggle('hidden-hud', runtime.hudHidden);
  } else if (e.code === 'KeyV' && runtime.appMode === 'sortie') {
    ui.btnCamView.textContent = starship.camMode === 'chase' ? t('hud.camChase') : t('hud.camCockpit');
  } else if (e.code === 'KeyF' && runtime.appMode === 'scenic') {
    explorer.setMode(explorer.mode === 'ground' ? 'drone' : 'ground');
    ui.modeReadout.textContent = explorer.mode === 'ground' ? t('hud.scenicFps') : t('hud.scenicDrone');
  }
});

let resizeTimer = null;
function applyViewportResize() {
  const w = Math.max(1, window.innerWidth);
  const h = Math.max(1, window.innerHeight);
  const dpr = computeRenderPixelRatio(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(dpr);
  renderer.setSize(w, h);
  composer.setPixelRatio(dpr);
  composer.setSize(w, h);
}

window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(applyViewportResize, 80);
});

// Expose unified debug & cross-module inspection hooks
window.GiantessScene = {
  startSortie,
  setLanguage: (lang) => hubUi.setLanguage(lang),
  getLanguage: () => getLang(),
  selectSector: (id) => {
    const sec = SECTORS.find((s) => s.id === id);
    if (!sec) return false;
    runtime.selectedSectorId = id;
    saveState.sector = id;
    saveGameState(saveState);
    if (isMenuAppMode(runtime.appMode)) hubUi.renderCurrentPage();
    return true;
  },
  getActiveSector: () => runtime.activeSectorId,
  getAppMode: () => runtime.appMode,
  getHairProximity: () => queryHairProximity(starship.position.x, starship.position.y, starship.position.z),
  getShipTelemetry: () => ({
    pos: { x: starship.position.x, y: starship.position.y, z: starship.position.z },
    domain: starship.flightDomain,
    currentAgl: starship.currentAgl,
    aglRatio: starship.aglRatio,
    gravityOverload: starship.gravityOverload,
    boundaryOverload: starship.boundaryOverload,
  }),
  openTitle: () => setAppMode('title'),
  openHub: (tab = null) => {
    setAppMode('hub');
    if (tab) hubUi.setHubTab(tab);
  },
  openPrep: () => setAppMode('prep'),
  openColony: () => setAppMode('colony'),
  openCodex: () => setAppMode('codex'),
  openHangar: () => setAppMode('hub'),
  setScenicMode: () => {
    const sec = getSelectedSector();
    activateSectorScene(sec.unlocked ? sec.id : 'sector_01');
    if (sec.id === 'sector_02') explorer.applyDarkForestOverlook();
    else explorer.applyPreset(CAMERA_PRESETS.overlook);
    setAppMode('scenic');
  },
  setBlendShape: (name, val) => skySystem.setBlendShape(name, val),
  setDoubt: (val) => {
    runtime.manualDoubtOverride = THREE.MathUtils.clamp(val, 0, 1);
  },
  setToeMode: (mode) => applyToeMode(mode),
  getToeMode: () => toes.getMode(),
  getState: () => saveState,
  triggerScan: () => { starship.scanRequested = true; },
  pokeAlicia: (cat) => aliciaComms.trigger(cat || 'ambient', { force: true }),
  teleportToLandmark: (id) => {
    const list = runtime.activeSectorId === 'sector_02' ? darkForest.landmarks : landmarks.landmarks;
    const lm = list.find((l) => l.id === id) || list[0];
    if (lm && runtime.appMode === 'sortie') {
      if (runtime.activeSectorId === 'sector_02') {
        const prox = queryHairProximity(lm.center.x, lm.center.y, lm.center.z);
        starship.position.copy(lm.center).addScaledVector(new THREE.Vector3(prox.outX, 0, prox.outZ), 24);
      } else {
        starship.position.set(lm.center.x, lm.center.y + 4, lm.center.z + 26);
        starship.yaw = 0;
        starship.pitch = 0.02;
      }
    }
  },
  setShipPos: (x, y, z) => {
    starship.position.set(x, y, z);
    starship.velocity.set(0, 0, 0);
  },
  getLandmarks: () =>
    (runtime.activeSectorId === 'sector_02' ? darkForest.landmarks : landmarks.landmarks)
      .map((l) => ({ id: l.id, name: l.name, hot: l.hotMod?.label || null })),
  getColliderCount: () => (runtime.worldColliders ? runtime.worldColliders.length : landmarks.getColliders().length),
  getPerfStats: () => ({
    worldTriangles: perfStats.worldTriangles,
    worldCalls: perfStats.worldCalls,
    terrainLod: terrain.getLodStats(),
    landmarksLod: landmarks.getLodStats(),
    extractionLod: extractionWorld.getLodStats(),
  }),
  getShipPosition: () => ({ x: starship.position.x, y: starship.position.y, z: starship.position.z }),
  testShipCollisionAt: (x, y, z) => {
    const before = new THREE.Vector3(x, y, z);
    const vel = new THREE.Vector3(0, 0, -25);
    starship.position.copy(before);
    starship.velocity.copy(vel);
    starship.update(0.016, 1.0, 0, 0, runtime.worldColliders);
    return {
      before: { x: before.x, y: before.y, z: before.z },
      after: { x: starship.position.x, y: starship.position.y, z: starship.position.z },
      pushed: starship.position.distanceTo(before) > 0.5,
    };
  },
  grantTestResources: () => {
    saveState.resources.credits += 300;
    saveState.resources.inhibitors += 3;
    saveState.resources.keratin += 30;
    saveState.resources.sweat += 25;
    saveState.resources.darkCore += 10;
    saveState.resources.sebum += 25;
    saveState.resources.condensate += 10;
    saveState.resources.pheromone += 5;
    saveState.resources.scrap += 30;
    saveGameState(saveState);
    if (isMenuAppMode(runtime.appMode)) hubUi.renderCurrentPage();
  },
  sampleTerrainHeight,
};

// Initialize cleanly behind Black Boot Splash -> hydrate disk save, pre-decode Title PNGs & pre-compile WebGL shaders!
refreshHudLanguage();
setAppMode('title');

(async function runBootPreloadSequence() {
  const splash = document.getElementById('boot-splash');
  const bar = document.getElementById('boot-bar-fill');
  const status = document.getElementById('boot-status');
  const tStart = performance.now();

  const setProgress = (pct, msg) => {
    if (bar) bar.style.width = `${pct}%`;
    if (status) status.textContent = msg;
  };

  try {
    setProgress(25, 'SYNCING PERSISTENT SAVE...');
    const synced = await syncSaveFromDisk();
    if (synced) {
      saveState = synced;
      runtime.selectedSectorId = saveState.sector || 'sector_01';
      hubUi.applySavedLanguage(true);
      hubUi.applySavedAudioSettings();
      hubUi._syncSkinLabels();
      aliciaLive2D.preloadForBoot(runtime.selectedSectorId);
      hubUi.renderCurrentPage();
    }
    const reqPage = new URLSearchParams(window.location.search).get('page');
    if (reqPage === 'hub') {
      setAppMode('hub');
      try { window.history.replaceState(null, '', window.location.pathname); } catch (_) {}
    }

    setProgress(52, 'DECODING VISUAL ASSETS...');
    const titleImgs = Array.from(document.querySelectorAll('#title-screen img, #boot-splash img'));
    await Promise.race([
      Promise.all(
        titleImgs.map((img) => {
          if (img.complete && img.naturalWidth > 0) {
            return img.decode ? img.decode().catch(() => {}) : Promise.resolve();
          }
          return new Promise((res) => {
            img.addEventListener('load', () => {
              if (img.decode) img.decode().catch(() => {}).finally(res);
              else res();
            }, { once: true });
            img.addEventListener('error', res, { once: true });
          });
        })
      ),
      new Promise((res) => setTimeout(res, 2400)),
    ]);

    setProgress(82, 'COMPILING RENDER PIPELINE...');
    // Yield one frame so the progress bar paints smoothly before synchronous GPU shader compile
    await new Promise((res) => requestAnimationFrame(res));
    try {
      renderer.compile(skyScene, camera);
      renderer.compile(worldScene, camera);
      composer.render();
    } catch (_) {}

    setProgress(100, 'SYSTEM READY');
    // Hold briefly so the studio logo splash reads cleanly (~1.1s total minimum) with zero abrupt flicker
    const elapsedMs = performance.now() - tStart;
    if (elapsedMs < 1100) {
      await new Promise((res) => setTimeout(res, 1100 - elapsedMs));
    }
  } finally {
    if (splash) {
      splash.classList.add('fade-out');
      setTimeout(() => splash.remove(), 700);
    }
  }
})();

// =========================================================================
// 8. Main 60FPS Simulation & Render Loop
// =========================================================================
const clock = new THREE.Clock();
const camDir = new THREE.Vector3();
const sunDirCalm = new THREE.Vector3(-0.42, 0.25, 0.87).normalize();
const sunDirDoubt = new THREE.Vector3(-0.48, 0.18, 0.86).normalize();
const currentSunDir = new THREE.Vector3().copy(sunDirCalm);

let fpsFrames = 0;
let fpsAccum = 0;
let markerAccum = 0;

function updateActiveSortie(dt, elapsed) {
  const s = runtime.sortie;
  if (!s || s.ended) return;
  if (s.launchingFreeze) {
    ui.hudTimerVal.textContent = formatClock(s.timeLeft);
    return;
  }
  const stats = s.stats;
  const isDF = s.sectorId === 'sector_02';

  // 1. Alicia Awareness -> Tremor, Mood Doubt & Emergency Countdown
  const suspicious = s.awareness >= 65;
  if (suspicious && runtime.lastAwarenessStage < 1) {
    runtime.lastAwarenessStage = 1;
    sfx.playAlert(false);
    pushToast(isDF ? t('toast.awareHighS2') : t('toast.awareHighS1'), 'warn');
    aliciaComms.trigger('awareness_high', { priority: true });
  }
  if (s.awareness >= 100 && !s.emergencyMode) {
    s.emergencyMode = true;
    s.timeLeft = Math.min(s.timeLeft, 15.0);
    runtime.lastAwarenessStage = 2;
    sfx.playAlert(true);
    pushToast(t('toast.emergency'), 'danger');
    aliciaComms.trigger('emergency', { force: true, priority: true });
  }

  // Action Timer countdown
  const timeRate = s.emergencyMode ? 1.0 : (suspicious ? 1.35 : 1.0);
  s.timeLeft = Math.max(0, s.timeLeft - dt * timeRate);
  if (s.timeLeft <= 0) {
    finishSortie(
      false,
      isDF ? t('reason.timeoutS2') : t('reason.timeoutS1')
    );
    return;
  }

  // 1b. Sector 02 Threats & Anomaly Multipliers
  const anom = s.anomaly || {};
  let humiditySpeedMult = anom.speedMult || 1.0;
  let shieldRegenMult = anom.shieldRegenMult || 1.0;
  if (isDF) {
    humiditySpeedMult *= stats.pheromoneFilterLv >= 2 ? 1.0 : (stats.pheromoneFilterLv === 1 ? 0.94 : 0.85);
    const maxDecay = stats.pheromoneFilterLv >= 2 ? 0.0 : (stats.pheromoneFilterLv === 1 ? 0.16 : 0.38);
    if (maxDecay > 0) {
      s.pheromoneDecay = Math.min(maxDecay, (s.pheromoneDecay || 0) + dt * (maxDecay / 55.0));
      if (s.pheromoneDecay >= 0.14 && !s.pheromoneWarned) {
        s.pheromoneWarned = true;
        pushToast(t('toast.pheromoneWarn'), 'warn');
      }
    }
    shieldRegenMult *= Math.max(0.55, 1.0 - (s.pheromoneDecay || 0) * 0.95);
  }

  // 1c. Environmental Instability Random Quake System (1.25s Blush + "癢癢的" Telegraph -> Impact + Forced Drop + Enemy Damage)
  if (s.quakeBlushTimer > 0) s.quakeBlushTimer = Math.max(0, s.quakeBlushTimer - dt);
  if (s.quakeCooldown > 0) s.quakeCooldown = Math.max(0, s.quakeCooldown - dt);
  if (s.quakeTelegraphTimer > 0) {
    s.quakeTelegraphTimer -= dt;
    if (s.quakeTelegraphTimer <= 0) {
      s.quakeTelegraphTimer = 0;
      s.quakeCooldown = 14.0;
      starship.triggerQuakeDrop(1.05, 0.92);
      const qDmg = Math.max(4, Math.round(24 * stats.tremorMult));
      const killedByQuake = starship.applyDamage(qDmg, false);
      alienFleet.applyGlobalQuakeDamage(26);
      s.awareness = Math.max(0, s.awareness - 15);
      sfx.playExplosion(true);
      pushToast(t('toast.quakeHit'), 'danger');
      if (killedByQuake) {
        finishSortie(false, t('reason.destroyed'));
        return;
      }
    }
  } else if (s.awareness >= 15 && s.quakeCooldown <= 0) {
    s.quakeCheckTimer -= dt;
    if (s.quakeCheckTimer <= 0) {
      s.quakeCheckTimer = 4.5;
      const baseProb = 0.02 + Math.pow((s.awareness - 15) / 85, 1.35) * 0.36;
      const prob = Math.min(0.72, baseProb * (anom.quakeRateMult || 1.0));
      if (Math.random() < prob) {
        s.quakeTelegraphTimer = 1.25;
        s.quakeBlushTimer = 3.6;
        aliciaComms.triggerCustom('blush', '癢癢的……', 'Itchy...', 'くすぐったい……');
        pushToast(t('toast.quakeWarn'), 'warn');
        sfx.playAlert(false);
      }
    }
  }

  // 2. Update Player Starship flight (+ solid 3D world, landmarks & live enemy hull collisions!)
  const quakeTremor = s.quakeTelegraphTimer > 0 ? 0.65 : (starship.quakeForceDropTimer > 0 ? 1.45 : 0.0);
  const tremorStrength = Math.max(
    quakeTremor,
    s.emergencyMode ? 1.15 * stats.tremorMult : (suspicious ? 0.52 * stats.tremorMult : 0.0)
  );
  const frameColliders = runtime.worldColliders ? runtime.worldColliders.slice() : [];
  for (const e of alienFleet.enemies) {
    if (e.dead) continue;
    frameColliders.push({
      type: 'sphere',
      center: e.position,
      radius: Math.max(1.4, e.hitRadius * 0.52),
      label: e.name,
    });
  }
  starship.update(
    dt,
    elapsed,
    s.cargoTotal / stats.cargoCap,
    tremorStrength,
    frameColliders,
    (col) => {
      sfx.playHit(false);
      if (col.impactSpeed > 22) {
        pushToast(t('toast.collision', { label: translateWorldLabel(col.label) }), 'warn');
      }
    },
    humiditySpeedMult,
    shieldRegenMult
  );
  sfx.updateEngineHum(true, starship.velocity.length() / 95.0, starship.isBoosting, dt);

  const aim = starship.getAimRay();
  const locked = alienFleet.getLockedTarget(starship.position, aim.dir);

  // 2b. Active Tactical Sonar Pulse Scan [X / Tab]
  if (starship.scanRequested) {
    starship.scanRequested = false;
    if (starship.scanCooldown <= 0) {
      const dur = 7.5;
      starship.triggerSonarWave(starship.position, dur, starship.scanMaxCooldown);
      sfx.playSonarScan();
      s.awareness = Math.min(100, s.awareness + 2.5 * stats.awarenessMult);
      pushToast(t('toast.scanPulse', { sec: dur.toFixed(0) }), 'normal');
    }
  }

  // 3. Cooldown Homing Salvo Fire [LMB / R / Mobile Fire]
  if (starship.salvoRequested) {
    starship.salvoRequested = false;
    if (starship.salvoCooldown <= 0) {
      if (s.flightTut?.active) s.flightTut.fire = true;
      starship.salvoCooldown = starship.salvoMaxCooldown;
      const baseCd = SHIP_MODULES.salvo.cdValues[stats.moduleLevels?.salvo || 0] || starship.salvoMaxCooldown;
      const mDmg = (stats.weaponDps * baseCd) / 4;
      alienFleet.fireHomingMissiles(
        starship.position,
        aim.dir,
        4,
        mDmg,
        locked ? locked.enemy : null
      );
      sfx.playMissileSalvo();
      s.awareness = Math.min(100, s.awareness + 2.8 * stats.awarenessMult);
      if (!locked) {
        const skyHit = skySystem.raycastGiantess(0, 0, camera);
        if (skyHit) {
          aliciaLive2D.pokeSkySlot(skyHit.slotKey, skyHit.nx, skyHit.ny);
        }
      }
    }
  }

  // Interactive First-Sortie Flight Tutorial Checklist
  if (s.flightTut?.active) {
    s.flightTut.elapsed += dt;
    if (starship.velocity.lengthSq() > 16) s.flightTut.move = true;
    if (starship.miningHeld) s.flightTut.mine = true;
    if (starship.isBoosting || starship.dashCooldown > 0.1) s.flightTut.dash = true;
    syncFlightTutorialCard(false);
    if ((s.flightTut.move && s.flightTut.fire && s.flightTut.mine && s.flightTut.dash) || s.flightTut.elapsed >= 22.0) {
      completeFlightTutorial();
    }
  }

  // 4. Landmark Zone Discovery & Per-Run Randomized Interior Substance Collection
  const insideLm = isDF
    ? darkForest.getLandmarkAt(starship.position)
    : landmarks.getLandmarkAt(starship.position);
  if (insideLm && insideLm.id !== s.currentLandmarkId) {
    s.currentLandmarkId = insideLm.id;
    showLandmarkBanner(insideLm);
  } else if (!insideLm) {
    s.currentLandmarkId = null;
  }

  const onCacheCollected = (cache) => {
    const ok = addLootToSortie(cache.rewardType, cache.amount, true);
    if (ok) {
      s.relicsCollected += 1;
      s.creditBonusFromRelics += cache.creditBonus;
      alienFleet.spawnExplosion(cache.position, false, cache.colorHex);
      pushToast(
        t('toast.relicFound', {
          label: translateWorldLabel(cache.label),
          amt: cache.amount,
          cr: cache.creditBonus,
        }),
        'good'
      );
    }
    return ok;
  };

  if (!isDF) {
    landmarks.update(dt, elapsed, starship.position, 42, onCacheCollected);
    if (s.ended) return;
  }

  // 5. Corrosive Foot-Sweat Pool Proximity Check (Sector 01 only)
  let inAcidPool = false;
  if (!isDF) {
    for (const n of extractionWorld.nodes) {
      if (n.depleted || n.type !== 'sweat') continue;
      const d = starship.position.distanceTo(n.position);
      if (d < n.hazardRadius) {
        inAcidPool = true;
        const acidDps = stats.sweatShieldLv >= 2 ? 0 : (stats.sweatShieldLv === 1 ? 3.0 : 14.0);
        if (acidDps > 0) {
          const dead = starship.applyDamage(acidDps * dt, true);
          sfx.playAcidWarn();
          const now = performance.now();
          if (stats.sweatShieldLv === 0 && now - runtime.lastTechWarnAt > 2600) {
            runtime.lastTechWarnAt = now;
            pushToast(t('toast.acidWarn'), 'danger');
          }
          if (dead) {
            finishSortie(false, t('reason.acid'));
            return;
          }
        }
        break;
      }
    }
  }

  // 6. Tethered Extraction Mining Beam [E / Mobile Mine Toggle]
  const activeMiningWorld = isDF ? darkForest : extractionWorld;
  const nearbyMineNode = activeMiningWorld.findBestMineableNode(starship.position, aim.dir, isDF ? 60 : 56);
  const miningNode = starship.miningHeld ? nearbyMineNode : null;
  if (miningNode) {
    let blockedReason = null;
    if (miningNode.type === 'sweat' && stats.sweatShieldLv < 1) {
      blockedReason = t('toast.needSweatShield');
    } else if (miningNode.type === 'darkCore' && stats.darkBreakerLv < 1) {
      blockedReason = t('toast.needDarkBreaker');
    } else if (miningNode.type === 'condensate' && stats.condensateExtractorLv < 1) {
      blockedReason = t('toast.needCondExtractor');
    }

    if (blockedReason) {
      sfx.setMiningActive(false);
      starship.updateMiningBeamVisual(miningNode.position, '#c9544e', elapsed);
      ui.miningProgressPill.classList.remove('hidden');
      ui.miningLabel.textContent = blockedReason;
      ui.miningFill.style.width = '0%';
      const now = performance.now();
      if (now - runtime.lastTechWarnAt > 2400) {
        runtime.lastTechWarnAt = now;
        sfx.playAlert(false);
        pushToast(blockedReason, 'warn');
      }
    } else {
      starship.updateMiningBeamVisual(miningNode.position, miningNode.colorHex, elapsed);
      ui.reticleRing.classList.add('mining');
      sfx.playMiningTick(miningNode.tier);

      if (miningNode.type === 'sweat' || miningNode.type === 'sebum' || miningNode.type === 'condensate') {
        aliciaComms.trigger('sweat_tickle');
      }

      let speedMult = stats.miningMult;
      if (miningNode.type === 'sweat' && stats.sweatShieldLv >= 2) speedMult *= 1.5;
      if (miningNode.type === 'darkCore' && stats.darkBreakerLv >= 2) speedMult *= 1.75;
      if (miningNode.type === 'condensate' && stats.condensateExtractorLv >= 2) speedMult *= 1.65;

      miningNode.progress = Math.min(1, miningNode.progress + (dt * speedMult) / miningNode.mineTime);
      ui.miningProgressPill.classList.remove('hidden');
      ui.miningLabel.textContent = t('hud.miningLabel', {
        label: translateWorldLabel(miningNode.label),
        pct: Math.round(miningNode.progress * 100),
      });
      ui.miningFill.style.width = `${(miningNode.progress * 100).toFixed(1)}%`;

      const instMult = (s.anomaly?.instabilityMult || 1.0) * stats.awarenessMult;
      const beamRate = (miningNode.type === 'darkCore' || miningNode.type === 'condensate') ? 2.4 : 1.5;
      s.awareness = Math.min(100, s.awareness + beamRate * dt * instMult);

      if (miningNode.progress >= 1) {
        miningNode.depleted = true;
        activeMiningWorld.removeNode(miningNode);
        // Immediately rebuild active world colliders so depleted mineral nodes leave ZERO invisible walls!
        runtime.worldColliders = isDF
          ? darkForest.getColliders()
          : landmarks.getColliders().concat(extractionWorld.getColliders());
        alienFleet.spawnExplosion(miningNode.position, miningNode.tier === 3, miningNode.colorHex);
        sfx.playExplosion(miningNode.tier === 3);

        let yieldAmt =
          miningNode.yieldMin +
          Math.floor(Math.random() * (miningNode.yieldMax - miningNode.yieldMin + 1));
        if (miningNode.type === 'darkCore' && stats.darkBreakerLv >= 2) yieldAmt += 1;
        if (miningNode.type === 'condensate' && stats.condensateExtractorLv >= 2) yieldAmt += 1;
        if ((s.anomaly?.bonusLootChance || 0) > 0 && Math.random() < s.anomaly.bonusLootChance) yieldAmt += 1;

        activeMiningWorld.spawnLootPod(miningNode.position, miningNode.type, yieldAmt);
        if (miningNode.type === 'darkCore') {
          s.monolithsBroken += 1;
          s.awareness = Math.min(100, s.awareness + 14 * instMult);
          pushToast(t('toast.monolithBroken', { amt: yieldAmt }), 'good');
        } else if (miningNode.type === 'condensate') {
          s.monolithsBroken += 1;
          s.awareness = Math.min(100, s.awareness + 12 * instMult);
          // Also crystallize +1 T3 High-Concentration Pheromone pod in Sector 02!
          const pherPos = miningNode.position.clone().add(new THREE.Vector3(3.2, 1.4, 0));
          activeMiningWorld.spawnLootPod(pherPos, 'pheromone', 1);
          pushToast(t('toast.condBroken', { amt: yieldAmt }), 'good');
        } else {
          s.awareness = Math.min(100, s.awareness + 6 * instMult);
        }
        starship.updateMiningBeamVisual(null);
        starship.setMining(false);
        sfx.setMiningActive(false);
        ui.miningProgressPill.classList.add('hidden');
      }
    }
  } else {
    starship.updateMiningBeamVisual(null);
    sfx.setMiningActive(false);
    ui.reticleRing.classList.remove('mining');
    ui.miningProgressPill.classList.add('hidden');
  }

  function handleEnemyKilled(e) {
    s.kills += 1;
    s.awareness = Math.min(100, s.awareness + e.awarenessOnKill * stats.awarenessMult);
    sfx.playExplosion(e.isElite);

    const metalGain = e.metalOnKill || 2;
    const metalAdded = addLootToSortie('scrap', metalGain, true);
    for (const drop of e.drops) {
      activeMiningWorld.spawnLootPod(e.position, drop.type, drop.amount);
    }
    if (isDF && e.isElite) {
      const pherPos = e.position.clone().add(new THREE.Vector3(2.8, 1.0, 0));
      activeMiningWorld.spawnLootPod(pherPos, 'pheromone', 1);
    }
    const enemyName = translateWorldLabel(e.name);
    pushToast(
      metalAdded
        ? t('toast.enemyKillLoot', { name: enemyName, amt: metalGain })
        : t('toast.enemyKillFull', { name: enemyName }),
      'good'
    );
    if (e.isElite) aliciaComms.trigger('big_spark');
  }

  // 7. Update Active World & Alien Pirate Fleet AI
  if (isDF) {
    camera.getWorldDirection(camDir);
    darkForest.update(
      dt,
      elapsed,
      starship.position,
      (type, amount) => addLootToSortie(type, amount),
      onCacheCollected,
      42,
      camera.position,
      camDir,
      currentSunDir,
      runtime.moodDoubt,
      runtime.flashlightOn
    );
  } else {
    extractionWorld.update(dt, elapsed, starship.position, (type, amount) => addLootToSortie(type, amount), 42);
  }

  alienFleet.update(dt, elapsed, starship, {
    onEnemyFire: () => sfx.playLaser(true),
    onEnemyHit: (_e, shielded, dmg, isCrit, hitPos) => {
      if (isCrit) sfx.playCritHit();
      else sfx.playHit(shielded);
      spawnDamagePopup(hitPos, dmg, isCrit, shielded);
    },
    onEnemyDestroyed: (e) => handleEnemyKilled(e),
    onPlayerHit: (dmg) => {
      const finalDmg = isDF ? dmg * (1.0 + (s.pheromoneDecay || 0)) : dmg;
      sfx.playHit(starship.shield > 0);
      const dead = starship.applyDamage(finalDmg, false);
      if (dead) {
        finishSortie(false, t('reason.destroyed'));
      }
    },
  });
  if (s.ended) return;

  // Dynamic Mid-Run Pirate Reinforcement Squad!
  const sortieElapsed = stats.maxTimeSec - s.timeLeft;
  if (!s.reinforcementTriggered && (s.kills >= 4 || sortieElapsed >= 45)) {
    s.reinforcementTriggered = true;
    alienFleet.spawnReinforcementSquad(starship.position);
    sfx.playAlert(false);
    pushToast(
      isDF ? t('toast.reinforceS2') : t('toast.reinforceS1'),
      'warn'
    );
  }

  // 8. Extraction Beacon Warp Hold Check
  const activeBeacon = isDF ? darkForest.beaconPos : extractionWorld.beaconPos;
  const beaconRad = isDF ? darkForest.beaconRadius : extractionWorld.beaconRadius;
  const beaconHorizDist = Math.hypot(
    starship.position.x - activeBeacon.x,
    starship.position.z - activeBeacon.z
  );
  const beaconDy = starship.position.y - activeBeacon.y;
  const inBeaconZone = isDF
    ? (beaconHorizDist <= beaconRad && beaconDy >= -10 && beaconDy <= 130)
    : (beaconHorizDist <= beaconRad);
  if (inBeaconZone) {
    if (s.cargoTotal > 0 || sortieElapsed > 10.0) {
      s.extractProgress += dt;
      const pct = Math.min(1, s.extractProgress / stats.extractHoldSec);
      ui.extractBanner.classList.remove('hidden');
      ui.extractCountdown.textContent = t('hud.extractHold', {
        sec: (stats.extractHoldSec - s.extractProgress).toFixed(1),
      });
      ui.extractFill.style.width = `${(pct * 100).toFixed(1)}%`;
      if (s.extractProgress >= stats.extractHoldSec) {
        finishSortie(true, t('reason.warpWin'));
        return;
      }
    } else {
      ui.extractBanner.classList.remove('hidden');
      ui.extractCountdown.textContent = t('hud.extractIdle');
      ui.extractFill.style.width = '0%';
    }
  } else {
    s.extractProgress = Math.max(0, s.extractProgress - dt * 1.5);
    ui.extractBanner.classList.add('hidden');
  }

  // 9. Sync Minimal Hairline HUD Readouts (Vitals, Scan/Salvo/Dash, Timer & Awareness)
  ui.hudShieldVal.textContent = `${Math.ceil(starship.shield)}/${starship.maxShield}`;
  ui.hudShieldFill.style.width = `${(starship.shield / starship.maxShield) * 100}%`;
  ui.hudHullVal.textContent = `${Math.ceil(starship.hull)}/${starship.maxHull}`;
  ui.hudHullFill.style.width = `${(starship.hull / starship.maxHull) * 100}%`;
  ui.hudHullFill.classList.toggle('low', starship.hull / starship.maxHull < 0.35);
  ui.hudBoostVal.textContent = `${Math.round(starship.boostEnergy)}%`;
  ui.hudBoostFill.style.width = `${starship.boostEnergy}%`;

  if (starship.scanActiveTimer > 0.05) {
    ui.skillScan.className = 'sk-item active';
    ui.skillScanCd.textContent = `${starship.scanActiveTimer.toFixed(1)}s`;
  } else if (starship.scanCooldown <= 0.05) {
    ui.skillScan.className = 'sk-item ready';
    ui.skillScanCd.textContent = t('hud.ready');
  } else {
    ui.skillScan.className = 'sk-item cooldown';
    ui.skillScanCd.textContent = `${Math.ceil(starship.scanCooldown)}s`;
  }

  const salvoReady = starship.salvoCooldown <= 0.05;
  ui.skillSalvo.className = `sk-item ${salvoReady ? 'ready' : 'cooldown'}`;
  ui.skillSalvoCd.textContent = salvoReady ? '×4' : `${starship.salvoCooldown.toFixed(1)}s`;

  const dashReady = starship.dashCooldown <= 0.05;
  ui.skillDash.className = `sk-item ${dashReady ? 'ready' : 'cooldown'}`;
  ui.skillDashCd.textContent = dashReady ? t('hud.ready') : `${starship.dashCooldown.toFixed(1)}s`;

  mobileControls?.syncHud(Boolean(nearbyMineNode), t('hud.ready'), t('hud.mobFire'));

  ui.hudTimerVal.textContent = formatClock(s.timeLeft);
  ui.timerPill.classList.toggle('warn', s.timeLeft <= 30 && s.timeLeft > 15);
  ui.timerPill.classList.toggle('danger', s.timeLeft <= 15 || s.emergencyMode);

  ui.hudAwarenessVal.textContent = t('hud.awareness', { n: Math.round(s.awareness) });
  ui.hudAwarenessFill.style.width = `${s.awareness}%`;
  ui.awarenessWrap.classList.toggle('alert', suspicious || s.emergencyMode);
  ui.moodBadge.textContent = s.emergencyMode
    ? t('hud.moodEmergency')
    : (suspicious ? t('hud.moodSuspicious') : (runtime.moodDoubt >= 0.5 ? t('hud.moodDoubt') : t('hud.moodCalm')));

  // Vignette hazard indicator
  const gravOrEdgeOverload = Math.max(starship.gravityOverload || 0, starship.boundaryOverload || 0);
  if (s.emergencyMode) ui.hazardVignette.className = 'hazard-vignette emergency';
  else if (inAcidPool && stats.sweatShieldLv < 2) ui.hazardVignette.className = 'hazard-vignette acid';
  else if (gravOrEdgeOverload > 0.05) ui.hazardVignette.className = 'hazard-vignette gravity';
  else if (suspicious) ui.hazardVignette.className = 'hazard-vignette tremor';
  else ui.hazardVignette.className = 'hazard-vignette';

  // Target lock HUD (only shows when an enemy is genuinely lined up in front of your nose!)
  if (locked) {
    ui.reticleRing.classList.add('locked');
    ui.lockTargetPill.classList.remove('hidden');
    ui.lockTargetName.textContent = translateWorldLabel(locked.enemy.name);
    ui.lockTargetDist.textContent = formatKm(locked.dist);
    const r = (locked.enemy.hp + locked.enemy.shield) / (locked.enemy.maxHp + locked.enemy.maxShield);
    ui.lockHpFill.style.width = `${Math.max(0, r * 100).toFixed(0)}%`;
  } else {
    ui.reticleRing.classList.remove('locked');
    ui.lockTargetPill.classList.add('hidden');
  }

  // Update 3D projected contact markers (~30Hz — hidden unless close or scanned!)
  markerAccum += dt;
  if (markerAccum >= 0.032) {
    markerAccum = 0;
    updateWorldMarkers(stats, locked);
  }
}

function animate() {
  requestAnimationFrame(animate);

  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  // PC Desktop Optimization: pause 3D WebGL scene updates & HDR post-processing on ALL 4 GUI menu pages!
  if (isMenuAppMode(runtime.appMode)) {
    sfx.update(dt);
    return;
  }

  // Determine Alicia sky mood BlendShape target:
  // Defaults strictly to DOUBT (1.0 / 質疑臉) in BOTH Hangar & Sortie start until a specific
  // interaction, tickle, or affection event triggers calmEventTimer (while awareness stays < 65%)!
  if (runtime.calmEventTimer > 0) {
    runtime.calmEventTimer = Math.max(0, runtime.calmEventTimer - dt);
  }
  let targetDoubt = 1.0;
  if (runtime.manualDoubtOverride !== null) {
    targetDoubt = runtime.manualDoubtOverride;
  } else if (runtime.appMode === 'sortie' && runtime.sortie) {
    if (runtime.sortie.awareness >= 65 || runtime.sortie.emergencyMode) {
      targetDoubt = 1.0;
    } else if (runtime.calmEventTimer > 0) {
      targetDoubt = 0.0;
    } else {
      targetDoubt = 1.0;
    }
  }
  runtime.moodDoubt = THREE.MathUtils.lerp(runtime.moodDoubt, targetDoubt, 1.0 - Math.exp(-4.0 * dt));

  const isDFActive = runtime.activeSectorId === 'sector_02';
  if (runtime.appMode === 'sortie') {
    updateActiveSortie(dt, elapsed);
    aliciaComms.update(dt, Boolean(runtime.sortie && !runtime.sortie.ended));
  } else if (runtime.appMode === 'scenic') {
    explorer.update(dt);
    if (!isDFActive) {
      landmarks.update(dt, elapsed, null, 0, null);
      extractionWorld.updateAmbient(dt, elapsed);
    }
    aliciaComms.update(dt, false);
    ui.moodBadge.textContent = runtime.moodDoubt < 0.5 ? t('hud.moodCalm') : t('hud.moodDoubt');
    ui.awarenessWrap.classList.toggle('alert', runtime.moodDoubt >= 0.5);
    ui.hudAwarenessVal.textContent = t('hud.scenicAwareness');
    ui.hudAwarenessFill.style.width = `${Math.round(runtime.moodDoubt * 100)}%`;
  } else {
    // Hangar scenic gentle breathing hover overlooking active Sector!
    if (!isDFActive) landmarks.update(dt, elapsed, null, 0, null);
    const baseYaw = isDFActive ? DARK_FOREST_CONFIG.spawnYaw : 0.0;
    const basePitch = isDFActive ? 0.08 : 0.12;
    explorer.yaw = baseYaw + Math.sin(elapsed * 0.11) * 0.05;
    explorer.pitch = basePitch + Math.cos(elapsed * 0.15) * 0.015;
    explorer.syncCamera();
  }

  // Large Below-Ship Orange-Red Warning Sign:
  if ((runtime.appMode === 'sortie' && runtime.sortie && !runtime.sortie.ended) || runtime.appMode === 'scenic') {
    const isSortie = runtime.appMode === 'sortie';
    const gravT = isSortie ? (starship.gravityOverload || 0) : (explorer.gravityOverload || 0);
    const edgeT = isSortie ? (starship.boundaryOverload || 0) : (explorer.boundaryOverload || 0);
    const active = gravT > 0.01 || edgeT > 0.01;

    ui.flightAlertBanner.classList.toggle('hidden', !active);
    document.body.classList.toggle('flight-alert-on', active);

    if (active) {
      const showGravity = gravT >= edgeT && gravT > 0.01;
      const intensity = showGravity ? gravT : edgeT;
      ui.flightAlertBanner.classList.toggle('critical', intensity >= 0.62);

      if (isDFActive) {
        if (showGravity) {
          const radPct = isSortie
            ? Math.min(100, Math.round(starship.aglRatio * 100))
            : Math.min(100, Math.round((0.78 + gravT * 0.22) * 100));
          ui.flightAlertTitle.textContent = t('alert.gravTitle');
          ui.flightAlertSub.textContent = t('alert.gravSubS2');
          ui.flightAlertMeterLabel.textContent = t('alert.gravMeter');
          ui.flightAlertFill.style.width = `${Math.round(Math.min(1, 0.2 + intensity * 0.8) * 100)}%`;
          ui.flightAlertPct.textContent = `${radPct}%`;
        } else {
          const dzPct = Math.min(100, Math.round(edgeT * 100));
          ui.flightAlertTitle.textContent = t('alert.edgeTitleS2');
          ui.flightAlertSub.textContent = t('alert.edgeSubS2');
          ui.flightAlertMeterLabel.textContent = t('alert.edgeMeterS2');
          ui.flightAlertFill.style.width = `${Math.max(12, dzPct)}%`;
          ui.flightAlertPct.textContent = `${dzPct}%`;
        }
      } else if (showGravity) {
        const aglPct = Math.min(100, Math.round(starship.aglRatio * 100));
        ui.flightAlertTitle.textContent = t('alert.gravTitle');
        ui.flightAlertSub.textContent = t('alert.gravSubS1');
        ui.flightAlertMeterLabel.textContent = t('alert.gravMeter');
        ui.flightAlertFill.style.width = `${Math.round(Math.min(1, 0.2 + intensity * 0.8) * 100)}%`;
        ui.flightAlertPct.textContent = `${aglPct}%`;
      } else {
        const edgePct = Math.min(100, Math.round(edgeT * 100));
        ui.flightAlertTitle.textContent = t('alert.edgeTitleS1');
        ui.flightAlertSub.textContent = t('alert.edgeSubS1');
        ui.flightAlertMeterLabel.textContent = t('alert.edgeMeterS1');
        ui.flightAlertFill.style.width = `${Math.max(12, edgePct)}%`;
        ui.flightAlertPct.textContent = `${edgePct}%`;
      }

      if (isSortie && runtime.sortie && !runtime.sortie.ended && intensity >= 0.25) {
        const interval = intensity >= 0.72 ? 1.85 : 2.8;
        if (elapsed - runtime.lastBoundaryAlarmAt > interval) {
          runtime.lastBoundaryAlarmAt = elapsed;
          sfx.playAlert(intensity >= 0.78);
        }
      }
    }
  } else {
    ui.flightAlertBanner.classList.add('hidden');
    ui.flightAlertBanner.classList.remove('critical');
    document.body.classList.remove('flight-alert-on');
  }

  camera.getWorldDirection(camDir);
  currentSunDir.lerpVectors(sunDirCalm, sunDirDoubt, runtime.moodDoubt).normalize();

  // Pass 1 Updates (Sky + Spotless Alicia + Sector 01 Toes OR Sector 02 Sky-Card Hair Forest)
  const showHudPortrait = runtime.appMode === 'sortie' || runtime.appMode === 'scenic';
  aliciaLive2D.updatePortrait(dt, showHudPortrait);
  if (showHudPortrait) {
    const skySlot = isDFActive ? 'frontal' : 'lowangle';
    const forceQuakeBlush = Boolean(runtime.sortie && runtime.sortie.quakeBlushTimer > 0);
    const skyTex = aliciaLive2D.updateSkySlot(skySlot, dt, elapsed, runtime.moodDoubt, runtime.activeSectorId, forceQuakeBlush);
    skySystem.setLive2DTexture(skySlot, skyTex);
  } else {
    skySystem.setLive2DTexture('frontal', null);
    skySystem.setLive2DTexture('lowangle', null);
  }
  skySystem.update(elapsed, runtime.moodDoubt, camera.position, currentSunDir);
  if (isDFActive) {
    // Keep Dark Forest shaders, distant hair columns & ambient animations synced in Hangar/Scenic too!
    if (runtime.appMode !== 'sortie') {
      darkForest.update(
        dt,
        elapsed,
        null,
        null,
        null,
        42,
        camera.position,
        camDir,
        currentSunDir,
        runtime.moodDoubt,
        runtime.flashlightOn
      );
    }
  } else {
    toes.update(elapsed, runtime.moodDoubt, currentSunDir);
    const tUni = terrain.material.uniforms;
    tUni.uTime.value = elapsed;
    tUni.uSunDir.value.copy(currentSunDir);
    tUni.uMoodDoubt.value = runtime.moodDoubt;
    tUni.uFlashPos.value.copy(camera.position);
    tUni.uFlashDir.value.copy(camDir);
    tUni.uFlashEnabled.value = runtime.flashlightOn ? 1.0 : 0.0;
    canyonMist.update(elapsed, runtime.moodDoubt);
  }

  motes.update(elapsed, camera.position, camera.position, camDir, runtime.flashlightOn);
  sfx.update(dt);

  // Render full Two-Pass HDR pipeline
  composer.render();

  // Compass readout
  const activeYaw = runtime.appMode === 'sortie' ? starship.yaw : explorer.yaw;
  const heading = (((-activeYaw * 180) / Math.PI) % 360 + 360) % 360;
  ui.compassDeg.textContent = `${String(Math.round(heading)).padStart(3, '0')}°`;
  ui.compassCardinal.textContent = formatCardinal(heading);

  if (runtime.appMode === 'scenic') {
    if (isDFActive) {
      const prox = queryHairProximity(explorer.position.x, explorer.position.y, explorer.position.z);
      ui.coordsReadout.textContent = t('hud.coordsDf', {
        dist: Math.max(0, prox.distFromSurface).toFixed(1),
        y: explorer.position.y.toFixed(1),
      });
    } else {
      const groundElev = sampleTerrainHeight(explorer.position.x, explorer.position.z);
      const agl = Math.max(0, explorer.position.y - groundElev);
      ui.coordsReadout.textContent = `X ${Math.round(explorer.position.x * WORLD_UNIT_KM).toLocaleString()} km · Z ${Math.round(explorer.position.z * WORLD_UNIT_KM).toLocaleString()} km · ALT ${Math.round(agl * WORLD_UNIT_KM).toLocaleString()} km`;
    }
  }

  fpsFrames++;
  fpsAccum += dt;
  if (fpsAccum >= 0.4) {
    const triK = (perfStats.worldTriangles / 1000).toFixed(1);
    ui.fpsReadout.textContent = `${Math.round(fpsFrames / fpsAccum)} FPS · ${triK}k △`;
    fpsFrames = 0;
    fpsAccum = 0;
  }
}

// Click sky Alicia in Scenic or unlocked Sortie view -> triggers head shake & reaction!
{
  let skyClickX = 0, skyClickY = 0;
  canvas.addEventListener('pointerdown', (e) => {
    skyClickX = e.clientX;
    skyClickY = e.clientY;
  });
  canvas.addEventListener('pointerup', (e) => {
    if (e.button !== 0) return;
    if (runtime.appMode !== 'scenic' && runtime.appMode !== 'sortie') return;
    if (Math.hypot(e.clientX - skyClickX, e.clientY - skyClickY) > 8) return;
    const ndcX = document.pointerLockElement === canvas ? 0 : (e.clientX / window.innerWidth) * 2 - 1;
    const ndcY = document.pointerLockElement === canvas ? 0 : -(e.clientY / window.innerHeight) * 2 + 1;
    const hit = skySystem.raycastGiantess(ndcX, ndcY, camera);
    if (hit && aliciaLive2D.pokeSkySlot(hit.slotKey, hit.nx, hit.ny)) {
      aliciaComms.trigger('ambient', { force: true });
    }
  });
}

function completeFlightTutorial() {
  if (runtime.sortie?.flightTut) runtime.sortie.flightTut.active = false;
  ui.flightTutCard?.classList.add('hidden');
  if (!saveState.tutorial) saveState.tutorial = { hubSeen: true, flightSeen: true };
  if (!saveState.tutorial.flightSeen) {
    saveState.tutorial.flightSeen = true;
    saveGameState(saveState);
  }
}

function syncFlightTutorialCard(refreshText = false) {
  const ft = runtime.sortie?.flightTut;
  if (!ui.flightTutCard || !ft || !ft.active) {
    ui.flightTutCard?.classList.add('hidden');
    return;
  }
  ui.flightTutCard.classList.remove('hidden');
  if (refreshText) {
    const isTouch = document.body.classList.contains('is-touch-device');
    if (ui.ftcTxtMove) ui.ftcTxtMove.textContent = t(isTouch ? 'tut.stepMoveMob' : 'tut.stepMovePc');
    if (ui.ftcTxtFire) ui.ftcTxtFire.textContent = t(isTouch ? 'tut.stepFireMob' : 'tut.stepFirePc');
    if (ui.ftcTxtMine) ui.ftcTxtMine.textContent = t(isTouch ? 'tut.stepMineMob' : 'tut.stepMinePc');
    if (ui.ftcTxtDash) ui.ftcTxtDash.textContent = t(isTouch ? 'tut.stepDashMob' : 'tut.stepDashPc');
  }
  const mark = (el, done) => {
    if (!el) return;
    el.classList.toggle('done', Boolean(done));
    const chk = el.querySelector('.ftc-chk');
    if (chk) chk.textContent = done ? '✓' : '○';
  };
  mark(ui.ftcStepMove, ft.move);
  mark(ui.ftcStepFire, ft.fire);
  mark(ui.ftcStepMine, ft.mine);
  mark(ui.ftcStepDash, ft.dash);
}

ui.btnFlightTutClose?.addEventListener('click', () => {
  sfx.playUiClick(0.95);
  completeFlightTutorial();
});

animate();
