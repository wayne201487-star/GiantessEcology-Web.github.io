/**
 * GIANTESS ECOLOGY — Multi-Page Desktop GUI Controller
 * Manages 4 independent full-screen GUI pages cleanly decoupled from 3D WebGL (`main.js`):
 *   1. `title`  — Title Screen (separated BG -> Alicia -> Planet FG PNG layers)
 *   2. `hub`    — Starport Command Hub (Alicia Star-Chart & independent page router)
 *   3. `prep`   — Independent Pre-Sortie Preparation & Loadout Page (modules, techs, inhibitor wager -> launch)
 *   4. `colony` — Independent Safe-Zone Colony City Page (evolving skin-surface cityscape + permanent facilities)
 */

import {
  SECTORS,
  RESOURCE_META,
  CODEX_EXTRA_ITEMS,
  CODEX_ALICIA_DOSSIER,
  CODEX_ROCHE_DOSSIER,
  CODEX_FORBIDDEN_ZONES,
  CREW_OFFICERS,
  SHIP_UPGRADES,
  ECOLOGY_TECHS,
  COLONY_FACILITIES,
  NEGOTIATION_CARDS,
  hasSavedGame,
  saveGameState,
  resetGameState,
  canAfford,
  spendResources,
  getModuleRebuildCost,
  getInhibitorSynthOptions,
  getColonyPassiveYield,
  getCivilizationDev,
  getComputedShipStats,
} from './gameState.js';
import { ColonyCityCanvas, COLONY_STAGES, getColonyStageInfo } from './colonyView.js';
import {
  getLang,
  setLang,
  t,
  applyStaticI18n,
  getSectorText,
  getResourceText,
  getOfficerText,
  getUpgradeText,
  getTechText,
  getFacilityText,
  getColonyStageText,
  getAliciaDossierText,
  getRocheDossierText,
  getForbiddenZonesText,
} from './i18n.js';

// Experimental feature flag: set to `false` (and delete js/scaleCompare.js) to remove completely!
const ENABLE_SCALE_COMPARE_TEST = true;

export class HubUIController {
  constructor(callbacks) {
    // callbacks: { getSave, setSave, getSelectedSectorId, setSelectedSectorId, sfx,
    //              onEnterTitle, onEnterHub, onEnterPrep, onEnterColony, onLaunchSortie, onEnterScenic, pushToast }
    this.cb = callbacks;
    this.currentMode = 'title';
    this.activeTab = 'starchart'; // Hub center view: 'starchart' | 'comms'
    this.refitSub = 'modules';    // Prep workbench sub-tab: 'modules' | 'techs' | 'inhibitors'
    this.colonyPreviewStage = 0;  // 0 = live stage from DEV, 1..4 = visual stage preview
    this.codexSection = 'materials'; // 'materials' | 'alicia' | 'forbidden'
    this.codexFilter = 'all';     // 'all' | '0' | '1' | '2' | '3' | '4'
    this.codexSelectedId = 'keratin';

    this.dom = {
      // Page 1: Title
      titleScreen: document.getElementById('title-screen'),
      btnTitleContinue: document.getElementById('btn-title-continue'),
      titleSaveMeta: document.getElementById('title-save-meta'),
      btnTitleNew: document.getElementById('btn-title-new'),
      btnTitleSettings: document.getElementById('btn-title-settings'),
      btnTitleLang: document.getElementById('btn-title-lang'),
      btnTitleMute: document.getElementById('btn-title-mute'),

      // Page 2: Starport Hub (Star-Chart)
      hubScreen: document.getElementById('hub-screen'),
      hubResStrip: document.getElementById('hub-res-strip'),
      hubReviewPill: document.getElementById('hub-review-pill'),
      hubReviewTitle: document.getElementById('hub-review-title'),
      officerImg: document.getElementById('hub-officer-img'),
      officerName: document.getElementById('hub-officer-name'),
      officerRole: document.getElementById('hub-officer-role'),
      navTabBtns: Array.from(document.querySelectorAll('[data-hub-tab]')),
      navPageBtns: Array.from(document.querySelectorAll('[data-open-page]')),
      navBadgeStarchart: document.getElementById('nav-badge-starchart'),
      navBadgeColony: document.getElementById('nav-badge-colony'),
      navBadgeComms: document.getElementById('nav-badge-comms'),
      btnHubScenic: document.getElementById('btn-hub-scenic'),
      btnHubSettings: document.getElementById('btn-hub-settings'),
      btnHubTitle: document.getElementById('btn-hub-title'),
      hubViews: {
        starchart: document.getElementById('view-starchart'),
        comms: document.getElementById('view-comms'),
      },
      starchartRecordPill: document.getElementById('starchart-record-pill'),
      starchartPins: document.getElementById('starchart-pins'),
      starchartBottomBar: document.getElementById('starchart-bottom-bar'),
      commsBody: document.getElementById('comms-body'),
      deploySectorPills: document.getElementById('deploy-sector-pills'),
      deployMapImg: document.getElementById('deploy-map-img'),
      deployMapLocked: document.getElementById('deploy-map-locked'),
      deployMapLockedSub: document.getElementById('deploy-map-locked-sub'),
      deployMapTag: document.getElementById('deploy-map-tag'),
      hubSectorIntel: document.getElementById('hub-sector-intel'),
      deployStatsCompact: document.getElementById('deploy-stats-compact'),
      deployWarnPill: document.getElementById('deploy-warn-pill'),
      btnGoPrep: document.getElementById('btn-go-prep'),
      btnGoPrepText: document.getElementById('btn-go-prep-text'),

      // Page 3: Independent Sortie Prep & Loadout
      prepScreen: document.getElementById('prep-screen'),
      btnPrepBackHub: document.getElementById('btn-prep-back-hub'),
      btnPrepTitle: document.getElementById('btn-prep-title'),
      prepResStrip: document.getElementById('prep-res-strip'),
      prepTargetBadge: document.getElementById('prep-target-badge'),
      prepShipVitals: document.getElementById('prep-ship-vitals'),
      refitSubBtns: Array.from(document.querySelectorAll('[data-refit-sub]')),
      refitBody: document.getElementById('refit-body'),
      prepMapImg: document.getElementById('prep-map-img'),
      prepMapTag: document.getElementById('prep-map-tag'),
      wagerStockLabel: document.getElementById('wager-stock-label'),
      vialRack: document.getElementById('vial-rack'),
      wagerTimeReadout: document.getElementById('wager-time-readout'),
      btnQuickSynth: document.getElementById('btn-quick-synth'),
      prepReadinessList: document.getElementById('prep-readiness-list'),
      prepWarnPill: document.getElementById('prep-warn-pill'),
      btnConfirmDeploy: document.getElementById('btn-confirm-deploy'),
      btnConfirmDeployText: document.getElementById('btn-confirm-deploy-text'),

      // Page 4: Independent Colony City Page
      colonyScreen: document.getElementById('colony-screen'),
      btnColonyBackHub: document.getElementById('btn-colony-back-hub'),
      btnColonyTitle: document.getElementById('btn-colony-title'),
      colonyResStrip: document.getElementById('colony-res-strip'),
      colonyStagePill: document.getElementById('colony-stage-pill'),
      colonyPanoCode: document.getElementById('colony-pano-code'),
      colonyPanoName: document.getElementById('colony-pano-name'),
      colonyPanoDev: document.getElementById('colony-pano-dev'),
      colonyPreviewBtns: Array.from(document.querySelectorAll('[data-colony-preview]')),
      colonyPanoChips: document.getElementById('colony-pano-chips'),
      colonyBody: document.getElementById('colony-body'),

      // Page 5: Independent Encyclopedia (Codex: Materials + Alicia + Forbidden Zone)
      codexScreen: document.getElementById('codex-screen'),
      btnCodexBackHub: document.getElementById('btn-codex-back-hub'),
      btnCodexTitle: document.getElementById('btn-codex-title'),
      codexCountPill: document.getElementById('codex-count-pill'),
      codexSectionBtns: Array.from(document.querySelectorAll('[data-codex-section]')),
      codexViewMaterials: document.getElementById('codex-view-materials'),
      codexViewAlicia: document.getElementById('codex-view-alicia'),
      codexViewRoche: document.getElementById('codex-view-roche'),
      codexViewForbidden: document.getElementById('codex-view-forbidden'),
      codexViewScale: document.getElementById('codex-view-scale'),
      codexFilterBtns: Array.from(document.querySelectorAll('[data-codex-filter]')),
      codexGrid: document.getElementById('codex-grid'),
      codexDetail: document.getElementById('codex-detail'),

      // Modals
      negOverlay: document.getElementById('negotiation-overlay'),
      btnNegClose: document.getElementById('btn-neg-close'),
      settingsOverlay: document.getElementById('settings-overlay'),
      btnSettingsClose: document.getElementById('btn-settings-close'),
      langChoiceBtns: Array.from(document.querySelectorAll('[data-lang-choice]')),
      setBgmSlider: document.getElementById('set-bgm-slider'),
      setBgmVal: document.getElementById('set-bgm-val'),
      setSfxSlider: document.getElementById('set-sfx-slider'),
      setSfxVal: document.getElementById('set-sfx-val'),
      btnSetMute: document.getElementById('btn-set-mute'),
      btnSetReset: document.getElementById('btn-set-reset'),
    };

    this.colonyCanvas = new ColonyCityCanvas(document.getElementById('colony-city-canvas'));
    this._scaleCompare = null; // Lazy-loaded experimental module (zero RAM/VRAM until opened!)
    if (!ENABLE_SCALE_COMPARE_TEST) {
      document.querySelector('[data-codex-section="scale"]')?.classList.add('hidden');
    }
    this._bindEvents();
    this.applySavedLanguage(false);
    this.applySavedAudioSettings();
  }

  _save() {
    return this.cb.getSave();
  }

  _sfx() {
    return this.cb.sfx;
  }

  _getSelectedSector() {
    const id = this.cb.getSelectedSectorId();
    return SECTORS.find((x) => x.id === id) || SECTORS[0];
  }

  applySavedLanguage(notify = true) {
    const s = this._save();
    const lang = s?.settings?.lang || 'zh-Hant';
    setLang(lang);
    applyStaticI18n();
    this._syncLangLabels();
    this._syncAudioLabels();
    if (notify && this.cb.onLanguageChanged) {
      this.cb.onLanguageChanged(lang);
    }
  }

  setLanguage(lang) {
    const s = this._save();
    if (!s.settings) s.settings = { lang: 'zh-Hant', bgmVolume: 0.34, sfxVolume: 1.0, muted: false };
    const next = setLang(lang);
    s.settings.lang = next;
    saveGameState(s);
    applyStaticI18n();
    this._syncLangLabels();
    this._syncAudioLabels();
    this.renderCurrentPage();
    if (this._scaleCompare?.mounted) {
      this._scaleCompare.setLanguage(next);
    }
    if (this.cb.onLanguageChanged) {
      this.cb.onLanguageChanged(next);
    }
    return next;
  }

  _syncLangLabels() {
    const lang = getLang();
    if (this.dom.btnTitleLang) {
      this.dom.btnTitleLang.textContent = lang === 'en' ? 'EN / 繁體中文' : '繁體中文 / EN';
    }
    if (this.dom.langChoiceBtns) {
      this.dom.langChoiceBtns.forEach((btn) => {
        btn.classList.toggle('active', btn.getAttribute('data-lang-choice') === lang);
      });
    }
  }

  applySavedAudioSettings() {
    const s = this._save();
    const st = s.settings || { bgmVolume: 0.34, sfxVolume: 1.0, muted: false };
    this._sfx().setBgmVolume(st.bgmVolume);
    this._sfx().setSfxVolume(st.sfxVolume);
    this._sfx().setMuted(Boolean(st.muted));
    this._syncAudioLabels();
  }

  _syncAudioLabels() {
    const st = this._save().settings || { bgmVolume: 0.34, sfxVolume: 1.0, muted: false };
    const bgmPct = Math.round((st.bgmVolume ?? 0.34) * 100);
    const sfxPct = Math.round((st.sfxVolume ?? 1.0) * 100);
    if (this.dom.setBgmSlider) this.dom.setBgmSlider.value = String(bgmPct);
    if (this.dom.setBgmVal) this.dom.setBgmVal.textContent = `${bgmPct}%`;
    if (this.dom.setSfxSlider) this.dom.setSfxSlider.value = String(sfxPct);
    if (this.dom.setSfxVal) this.dom.setSfxVal.textContent = `${sfxPct}%`;
    const muteTxt = st.muted ? t('title.audioOff') : t('title.audioOn');
    if (this.dom.btnSetMute) this.dom.btnSetMute.textContent = muteTxt;
    if (this.dom.btnTitleMute) this.dom.btnTitleMute.textContent = muteTxt;
  }

  _bindEvents() {
    // --- Page 1: Title ---
    this.dom.btnTitleContinue.addEventListener('click', () => {
      this._sfx().unlock();
      this._sfx().playUiClick(1.08);
      this.cb.onEnterHub();
    });

    this.dom.btnTitleNew.addEventListener('click', () => {
      this._sfx().unlock();
      this._sfx().playUiClick(1.04);
      const fresh = resetGameState(getLang());
      this.cb.setSave(fresh);
      this.cb.setSelectedSectorId('sector_01');
      this.colonyPreviewStage = 0;
      this.cb.onEnterHub();
    });

    this.dom.btnTitleSettings.addEventListener('click', () => {
      this._sfx().unlock();
      this._sfx().playUiClick(0.98);
      this.openSettings();
    });

    this.dom.btnTitleLang?.addEventListener('click', () => {
      this._sfx().unlock();
      this._sfx().playUiClick(1.06);
      this.setLanguage(getLang() === 'en' ? 'zh-Hant' : 'en');
    });

    this.dom.btnTitleMute.addEventListener('click', () => this._toggleMute());

    // --- Page 2: Starport Hub ---
    this.dom.hubReviewPill.addEventListener('click', () => {
      this._sfx().unlock();
      this._sfx().playUiClick(0.95);
      this.setHubTab('comms');
    });

    this.dom.navTabBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        this._sfx().unlock();
        this._sfx().playUiClick(1.02);
        this.setHubTab(btn.getAttribute('data-hub-tab'));
      });
    });

    this.dom.navPageBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        this._sfx().unlock();
        this._sfx().playUiClick(1.06);
        const page = btn.getAttribute('data-open-page');
        if (page === 'colony') this.cb.onEnterColony();
        else if (page === 'prep') this.cb.onEnterPrep();
        else if (page === 'codex') this.cb.onEnterCodex();
      });
    });

    this.dom.btnGoPrep.addEventListener('click', () => {
      this._sfx().unlock();
      const sec = this._getSelectedSector();
      if (!sec.unlocked) {
        this._sfx().playUiClick(0.75);
        return;
      }
      this._sfx().playUiClick(1.08);
      this.cb.onEnterPrep();
    });

    this.dom.btnHubScenic.addEventListener('click', () => {
      this._sfx().unlock();
      const sec = this._getSelectedSector();
      if (!sec.unlocked) {
        this._sfx().playUiClick(0.75);
        return;
      }
      this._sfx().playUiClick(0.98);
      this.cb.onEnterScenic();
    });

    this.dom.btnHubSettings.addEventListener('click', () => {
      this._sfx().unlock();
      this._sfx().playUiClick(0.98);
      this.openSettings();
    });

    this.dom.btnHubTitle.addEventListener('click', () => {
      this._sfx().unlock();
      this._sfx().playUiClick(0.92);
      this.cb.onEnterTitle();
    });

    // --- Page 3: Independent Sortie Prep ---
    this.dom.btnPrepBackHub.addEventListener('click', () => {
      this._sfx().unlock();
      this._sfx().playUiClick(0.95);
      this.cb.onEnterHub();
    });

    this.dom.btnPrepTitle.addEventListener('click', () => {
      this._sfx().unlock();
      this._sfx().playUiClick(0.92);
      this.cb.onEnterTitle();
    });

    this.dom.refitSubBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        this._sfx().unlock();
        this._sfx().playUiClick(1.04);
        this.refitSub = btn.getAttribute('data-refit-sub');
        this.renderPrep();
      });
    });

    this.dom.btnQuickSynth.addEventListener('click', () => {
      this._sfx().unlock();
      this._sfx().playUiClick(1.06);
      this.refitSub = 'inhibitors';
      this.renderPrep();
    });

    this.dom.btnConfirmDeploy.addEventListener('click', () => {
      this._sfx().unlock();
      const sec = this._getSelectedSector();
      if (!sec.unlocked) {
        this._sfx().playUiClick(0.75);
        return;
      }
      this._sfx().playUiClick(1.14);
      this.cb.onLaunchSortie();
    });

    // --- Page 4: Independent Colony City ---
    this.dom.btnColonyBackHub.addEventListener('click', () => {
      this._sfx().unlock();
      this._sfx().playUiClick(0.95);
      this.cb.onEnterHub();
    });

    this.dom.btnColonyTitle.addEventListener('click', () => {
      this._sfx().unlock();
      this._sfx().playUiClick(0.92);
      this.cb.onEnterTitle();
    });

    this.dom.colonyPreviewBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        this._sfx().unlock();
        this._sfx().playUiClick(1.02);
        this.colonyPreviewStage = parseInt(btn.getAttribute('data-colony-preview'), 10) || 0;
        this.renderColony();
      });
    });

    // --- Page 5: Independent Codex ---
    this.dom.btnCodexBackHub.addEventListener('click', () => {
      this._sfx().unlock();
      this._sfx().playUiClick(0.95);
      this.cb.onEnterHub();
    });

    this.dom.btnCodexTitle.addEventListener('click', () => {
      this._sfx().unlock();
      this._sfx().playUiClick(0.92);
      this.cb.onEnterTitle();
    });

    this.dom.codexSectionBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        this._sfx().unlock();
        this._sfx().playUiClick(1.04);
        this.codexSection = btn.getAttribute('data-codex-section') || 'materials';
        this.renderCodex();
      });
    });

    this.dom.codexFilterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        this._sfx().unlock();
        this._sfx().playUiClick(1.02);
        this.codexFilter = btn.getAttribute('data-codex-filter') || 'all';
        this.renderCodex();
      });
    });

    // --- Settings Modal ---
    this.dom.btnNegClose?.addEventListener('click', () => {
      this.dom.negOverlay?.classList.add('hidden');
    });

    this.dom.btnSettingsClose.addEventListener('click', () => {
      this._sfx().playUiClick(0.95);
      this.dom.settingsOverlay.classList.add('hidden');
    });

    this.dom.langChoiceBtns?.forEach((btn) => {
      btn.addEventListener('click', () => {
        this._sfx().unlock();
        this._sfx().playUiClick(1.06);
        this.setLanguage(btn.getAttribute('data-lang-choice') || 'zh-Hant');
      });
    });

    this.dom.setBgmSlider.addEventListener('input', (e) => {
      const v = parseInt(e.target.value, 10) / 100;
      const s = this._save();
      s.settings.bgmVolume = v;
      this._sfx().setBgmVolume(v);
      saveGameState(s);
      this._syncAudioLabels();
    });

    this.dom.setSfxSlider.addEventListener('input', (e) => {
      const v = parseInt(e.target.value, 10) / 100;
      const s = this._save();
      s.settings.sfxVolume = v;
      this._sfx().setSfxVolume(v);
      saveGameState(s);
      this._syncAudioLabels();
    });

    this.dom.btnSetMute.addEventListener('click', () => this._toggleMute());

    this.dom.btnSetReset.addEventListener('click', () => {
      this._sfx().playUiClick(0.84);
      if (!this._resetArmed) {
        this._resetArmed = true;
        this.dom.btnSetReset.textContent = t('settings.resetConfirm');
        setTimeout(() => {
          this._resetArmed = false;
          if (this.dom.btnSetReset) this.dom.btnSetReset.textContent = t('settings.resetBtn');
        }, 3500);
        return;
      }
      this._resetArmed = false;
      this.dom.btnSetReset.textContent = t('settings.resetBtn');
      const fresh = resetGameState(getLang());
      this.cb.setSave(fresh);
      this.cb.setSelectedSectorId('sector_01');
      this.colonyPreviewStage = 0;
      this.dom.settingsOverlay.classList.add('hidden');
      this.renderCurrentPage();
      this.cb.pushToast(t('settings.toastReset'), 'warn');
    });
  }

  _toggleMute() {
    const nextMute = !this._sfx().muted;
    const s = this._save();
    s.settings.muted = nextMute;
    this._sfx().setMuted(nextMute);
    if (!nextMute) {
      this._sfx().unlock();
      this._sfx().playUiClick(1.0);
    }
    saveGameState(s);
    this._syncAudioLabels();
  }

  openSettings() {
    this._syncLangLabels();
    this._syncAudioLabels();
    this.dom.settingsOverlay.classList.remove('hidden');
  }

  setHubTab(tabId) {
    if (!this.dom.hubViews[tabId]) return;
    this.activeTab = tabId;
    this.renderHub();
  }

  showScreen(mode) {
    // mode: 'title' | 'hub' | 'prep' | 'colony' | 'codex' | 'sortie' | 'scenic'
    this.currentMode = mode;
    this.dom.titleScreen.classList.toggle('hidden', mode !== 'title');
    this.dom.hubScreen.classList.toggle('hidden', mode !== 'hub');
    this.dom.prepScreen.classList.toggle('hidden', mode !== 'prep');
    this.dom.colonyScreen.classList.toggle('hidden', mode !== 'colony');
    this.dom.codexScreen.classList.toggle('hidden', mode !== 'codex');
    this.dom.negOverlay?.classList.add('hidden');

    if (mode === 'colony') {
      this.renderColony();
      this.colonyCanvas.start();
    } else {
      this.colonyCanvas.stop();
    }

    if (mode !== 'codex') {
      this._unmountScaleCompare();
    }

    if (mode === 'title') this.renderTitle();
    else if (mode === 'hub') this.renderHub();
    else if (mode === 'prep') this.renderPrep();
    else if (mode === 'codex') this.renderCodex();
  }

  renderCurrentPage() {
    if (this.currentMode === 'title') this.renderTitle();
    else if (this.currentMode === 'hub') this.renderHub();
    else if (this.currentMode === 'prep') this.renderPrep();
    else if (this.currentMode === 'colony') this.renderColony();
    else if (this.currentMode === 'codex') this.renderCodex();
  }

  _resChipHtml(id, val) {
    const m = getResourceText(RESOURCE_META[id]);
    return `<span class="res-item"><img class="res-icon" src="${m.image}" alt="" /><span class="ri-lbl">${m.short}</span><strong style="color:${m.color}">${val}</strong></span>`;
  }

  _buildResourceStripHtml(r) {
    return `
      <div class="res-group t0">
        <span class="res-group-tag">${t('res.group.t0')}</span>
        ${this._resChipHtml('credits', r.credits || 0)}
        ${this._resChipHtml('inhibitors', r.inhibitors || 0)}
      </div>
      <div class="res-group t1">
        <span class="res-group-tag">T1</span>
        ${this._resChipHtml('keratin', r.keratin || 0)}
        ${this._resChipHtml('sebum', r.sebum || 0)}
        ${this._resChipHtml('scrap', r.scrap || 0)}
      </div>
      <div class="res-group t2">
        <span class="res-group-tag">T2</span>
        ${this._resChipHtml('sweat', r.sweat || 0)}
        ${this._resChipHtml('condensate', r.condensate || 0)}
      </div>
      <div class="res-group t3">
        <span class="res-group-tag">T3</span>
        ${this._resChipHtml('darkCore', r.darkCore || 0)}
        ${this._resChipHtml('pheromone', r.pheromone || 0)}
      </div>
    `;
  }

  _renderCostPills(resources, cost) {
    return Object.entries(cost)
      .map(([k, v]) => {
        const m = getResourceText(RESOURCE_META[k]);
        const lack = (resources[k] || 0) < v;
        return `<span class="sci-cost ${lack ? 'lack' : ''}"><img class="res-icon-sm" src="${m.image}" alt="" />${m.short} ${v}</span>`;
      })
      .join('');
  }

  // =========================================================================
  // PAGE 1: TITLE SCREEN
  // =========================================================================
  renderTitle() {
    const hasSave = hasSavedGame();
    const s = this._save();
    this.dom.btnTitleContinue.disabled = !hasSave;
    this.dom.btnTitleContinue.classList.toggle('primary', hasSave);
    this.dom.btnTitleNew.classList.toggle('primary', !hasSave);
    if (hasSave) {
      const dev = getCivilizationDev(s);
      this.dom.titleSaveMeta.textContent = t('title.saveMeta', {
        sorties: s.stats.sortiesCompleted,
        dev,
      });
    } else {
      this.dom.titleSaveMeta.textContent = t('title.noSave');
    }
    this._syncLangLabels();
    this._syncAudioLabels();
  }

  // =========================================================================
  // PAGE 2: STARPORT COMMAND HUB (STAR-CHART & PAGE ROUTER)
  // =========================================================================
  renderHub() {
    const s = this._save();
    const stats = getComputedShipStats(s);
    const sec = getSectorText(this._getSelectedSector());
    const dev = getCivilizationDev(s);
    const stageInfo = getColonyStageText(getColonyStageInfo(dev));
    const damagedCount = Object.values(s.moduleDamaged || {}).filter(Boolean).length;

    // 1. Top Strip
    this.dom.hubResStrip.innerHTML = this._buildResourceStripHtml(s.resources);
    this.dom.hubReviewPill.classList.remove('urgent');
    this.dom.hubReviewTitle.textContent = t('hub.reviewLocked');

    // 2. Left Officer & Nav Badges
    const officer = getOfficerText(
      this.activeTab === 'comms' ? CREW_OFFICERS.diplomat : CREW_OFFICERS.commander
    );
    if (!this.dom.officerImg.getAttribute('src')?.endsWith(officer.portrait)) {
      this.dom.officerImg.setAttribute('src', officer.portrait);
    }
    this.dom.officerName.textContent = officer.name;
    this.dom.officerRole.textContent = officer.role;

    this.dom.navTabBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-hub-tab') === this.activeTab);
    });
    this.dom.navPageBtns.forEach((btn) => {
      btn.classList.remove('active');
    });

    this.dom.navBadgeStarchart.textContent = sec.code;
    this.dom.navBadgeColony.textContent = stageInfo.code;
    this.dom.navBadgeComms.textContent = t('nav.locked');

    // 3. Center View
    for (const [k, el] of Object.entries(this.dom.hubViews)) {
      el.classList.toggle('active', k === this.activeTab);
    }
    if (this.activeTab === 'starchart') this._renderStarChartView(s, sec);
    else this._renderLockedCommsView(s, stats);

    // 4. Right Column: Sector Lock Summary -> Enter Independent Prep Page
    this._renderHubSectorDock(s, stats, sec, damagedCount);
  }

  _renderStarChartView(s, sec) {
    this.dom.starchartRecordPill.textContent = t('hub.recordPill', {
      sorties: s.stats.sortiesCompleted,
      kills: s.stats.enemiesDestroyed,
    });

    this.dom.starchartPins.innerHTML = SECTORS.map((rawItem) => {
      const item = getSectorText(rawItem);
      const active = item.id === sec.id ? 'active' : '';
      const locked = item.unlocked ? '' : 'locked';
      const dirCls = item.pinLeft ? 'pin-left' : '';
      const icon = item.unlocked ? '' : '🔒 ';
      return `
        <button type="button" class="sector-pin ${active} ${locked} ${dirCls}" data-select-sector="${item.id}" style="left:${item.pinX}%;top:${item.pinY}%">
          <span class="sp-ring"></span>
          <span class="sp-tag">${icon}${item.pinTag}</span>
        </button>`;
    }).join('');

    this.dom.starchartPins.querySelectorAll('[data-select-sector]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this._sfx().unlock();
        const id = btn.getAttribute('data-select-sector');
        const target = SECTORS.find((x) => x.id === id);
        this._sfx().playUiClick(target && target.unlocked ? 1.06 : 0.78);
        this.cb.setSelectedSectorId(id);
        this.renderHub();
      });
    });

    this.dom.starchartBottomBar.innerHTML = `
      <div class="scb-info">
        <h3>${sec.code} · ${sec.name}</h3>
      </div>
      <div class="scb-chips">
        <span class="threat">${t('hub.threatPrefix')}${sec.threats}</span>
        <span class="res">${t('hub.resourcePrefix')}${sec.resources}</span>
      </div>
    `;
  }

  _renderLockedCommsView(s, stats) {
    const deckHtml = NEGOTIATION_CARDS.map((card, idx) => {
      const slotNum = String(idx + 1).padStart(2, '0');
      const cardName = card.kind === 'trump'
        ? t('comms.trumpSlotName', { num: slotNum })
        : t('comms.slotName', { num: slotNum });
      return `
      <div class="neg-card-tile locked">
        <div class="ic-head">
          <strong style="font-size:12px;">🔒 ${cardName}</strong>
          <span class="ic-tag">${t('comms.cardTagLocked')}</span>
        </div>
        <div style="font-family:var(--sci-mono);font-size:10px;color:var(--sci-muted);">${t('comms.cardReserved')}</div>
      </div>`;
    }).join('');

    this.dom.commsBody.innerHTML = `
      <div class="comms-hero-card">
        <img src="assets/characters/alicia_talk_sigh.png" alt="Alicia" style="filter:grayscale(0.35) brightness(0.85);" />
        <div class="comms-hero-info">
          <h4>${t('comms.heroTitle')}</h4>
          <div class="comms-meta-row">
            <span>${t('comms.statusLocked')}</span>
            <span>${t('comms.trustCap', { n: stats.trustMaxHp })}</span>
            <span>${t('comms.affection', { n: s.alicia.level })}</span>
          </div>
        </div>
        <button type="button" id="btn-launch-neg" class="btn-comms-link" disabled>${t('comms.btnLocked')}</button>
      </div>
      <div class="market-row">
        <span class="market-row-label">${t('comms.frameHeader')}</span>
      </div>
      <div class="deck-preview-grid">${deckHtml}</div>
    `;
  }

  _renderHubSectorDock(s, stats, sec, damagedCount) {
    this.dom.deploySectorPills.innerHTML = SECTORS.map((item) => {
      const act = item.id === sec.id ? 'active' : '';
      const lck = item.unlocked ? '' : 'locked';
      return `<button type="button" class="sq-pill ${act} ${lck}" data-quick-sec="${item.id}">${item.unlocked ? '' : '🔒 '}${item.code.replace('SECTOR ', 'S')}</button>`;
    }).join('');

    this.dom.deploySectorPills.querySelectorAll('[data-quick-sec]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this._sfx().unlock();
        this._sfx().playUiClick(1.04);
        this.cb.setSelectedSectorId(btn.getAttribute('data-quick-sec'));
        this.renderHub();
      });
    });

    this.dom.deployMapTag.textContent = `${sec.code} · ${sec.name}`;
    if (sec.mapImage) {
      this.dom.deployMapImg.src = sec.mapImage;
      this.dom.deployMapImg.classList.remove('hidden');
      this.dom.deployMapLocked.classList.add('hidden');
    } else {
      this.dom.deployMapImg.classList.add('hidden');
      this.dom.deployMapLocked.classList.remove('hidden');
      this.dom.deployMapLockedSub.textContent = t('hub.lockedSub');
    }

    this.dom.hubSectorIntel.innerHTML = `
      <div class="hsi-row"><span>${t('hub.intelStatus')}</span><strong style="color:${sec.unlocked ? 'var(--sci-cyan)' : 'var(--sci-muted)'}">${sec.statusLabel}</strong></div>
      <div class="hsi-row"><span>${t('hub.intelThreat')}</span><strong style="color:#f09c98">${sec.threats}</strong></div>
      <div class="hsi-row"><span>${t('hub.intelResource')}</span><strong style="color:var(--sci-cyan)">${sec.resources}</strong></div>
      <div class="hsi-row"><span>${t('hub.intelInhibitor')}</span><strong style="color:var(--sci-amber-hi)">${t('hub.vialUnit', { n: s.resources.inhibitors || 0 })}</strong></div>
    `;

    this.dom.deployStatsCompact.innerHTML = `
      <div class="dsc-cell"><span>${t('hub.statHullShield')}</span><strong>${stats.maxHull} / ${stats.maxShield}</strong></div>
      <div class="dsc-cell"><span>${t('hub.statCargoSafe')}</span><strong>${stats.cargoCap} / ${stats.safeBoxCap}</strong></div>
      <div class="dsc-cell"><span>${t('hub.statWeaponMine')}</span><strong>${stats.weaponDps} DPS · ${stats.miningMult.toFixed(1)}x</strong></div>
      <div class="dsc-cell"><span>${t('hub.statEstTime')}</span><strong>${t('hub.secUnit', { n: stats.maxTimeSec })}</strong></div>
    `;

    if (damagedCount > 0) {
      this.dom.deployWarnPill.classList.remove('hidden');
      this.dom.deployWarnPill.textContent = t('hub.warnDamaged', { n: damagedCount });
    } else {
      this.dom.deployWarnPill.classList.add('hidden');
    }

    this.dom.btnGoPrep.disabled = !sec.unlocked;
    this.dom.btnGoPrepText.textContent = sec.unlocked
      ? t('hub.ctaSelectPrep', { name: sec.name })
      : t('hub.ctaLocked');
  }

  // =========================================================================
  // PAGE 3: INDEPENDENT SORTIE PREPARATION & LOADOUT SCREEN
  // =========================================================================
  renderPrep() {
    const s = this._save();
    let rawSec = this._getSelectedSector();
    if (!rawSec.unlocked) {
      rawSec = SECTORS[0];
      this.cb.setSelectedSectorId(rawSec.id);
    }
    const sec = getSectorText(rawSec);
    const stats = getComputedShipStats(s);
    const r = s.resources;
    const damagedCount = Object.values(s.moduleDamaged || {}).filter(Boolean).length;

    // 1. Top Bar
    this.dom.prepResStrip.innerHTML = this._buildResourceStripHtml(r);
    this.dom.prepTargetBadge.textContent = t('prep.targetBadge', { code: sec.code, name: sec.name });

    // 2. Drydock Ship Telemetry Strip
    this.dom.prepShipVitals.innerHTML = `
      <div class="psv-box"><span>${t('hub.statHullShield')}</span><strong>${stats.maxHull} / ${stats.maxShield}</strong></div>
      <div class="psv-box"><span>${t('hub.statCargoSafe')}</span><strong>${stats.cargoCap} / ${stats.safeBoxCap}</strong></div>
      <div class="psv-box"><span>${t('hub.statWeaponMine')}</span><strong>${stats.weaponDps} DPS · ${stats.miningMult.toFixed(1)}x</strong></div>
      <div class="psv-box"><span>${t('prep.statExtract')}</span><strong>${t('hub.secUnit', { n: stats.extractHoldSec.toFixed(1) })}</strong></div>
    `;

    // 3. Workbench Sub-Tabs (Modules / Ecology Techs / Inhibitor Synth)
    this._renderRefitWorkbench(s, stats);

    // 4. Right Column: Locked Target Preview, 0-5 Vial Wager Rack & Launch CTA (No map switching here!)
    if (sec.mapImage) this.dom.prepMapImg.src = sec.mapImage;
    this.dom.prepMapTag.textContent = `${sec.code} · ${sec.name}`;

    // 0–5 Inhibitor Vial Wager Rack
    const owned = r.inhibitors || 0;
    const wager = stats.wageredInhibitors;
    s.wagerInhibitors = wager;
    this.dom.wagerStockLabel.textContent = t('prep.wagerStock', { n: owned });

    this.dom.vialRack.innerHTML = [1, 2, 3, 4, 5]
      .map((n) => {
        const isUnowned = n > owned;
        const isActive = n <= wager;
        return `
          <button type="button" class="vial-slot ${isActive ? 'active' : ''} ${isUnowned ? 'unowned' : ''}"
                  data-vial-n="${n}" ${isUnowned ? 'disabled' : ''}>
            <span class="vial-tube"></span>
            <span class="vial-num">${n}</span>
          </button>`;
      })
      .join('');

    this.dom.vialRack.querySelectorAll('[data-vial-n]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this._sfx().unlock();
        const n = parseInt(btn.getAttribute('data-vial-n'), 10);
        s.wagerInhibitors = s.wagerInhibitors === n ? n - 1 : n;
        saveGameState(s);
        this._sfx().playUiClick(0.95 + s.wagerInhibitors * 0.04);
        this.renderPrep();
      });
    });

    this.dom.wagerTimeReadout.innerHTML = t('prep.wagerReadout', {
      base: stats.baseTimeSec,
      bonus: wager * stats.secPerInhibitor,
      total: stats.maxTimeSec,
    });

    // Pre-Flight Sector Readiness Check
    const techItems =
      sec.id === 'sector_02'
        ? [
            { name: getTechText(ECOLOGY_TECHS.pheromoneFilter).name, lv: stats.pheromoneFilterLv },
            { name: getTechText(ECOLOGY_TECHS.condensateExtractor).name, lv: stats.condensateExtractorLv },
          ]
        : [
            { name: getTechText(ECOLOGY_TECHS.sweatShield).name, lv: stats.sweatShieldLv },
            { name: getTechText(ECOLOGY_TECHS.darkBreaker).name, lv: stats.darkBreakerLv },
          ];

    this.dom.prepReadinessList.innerHTML = [
      `<div class="pr-item ${damagedCount > 0 ? 'bad' : 'ok'}"><span>${t('prep.readinessModules')}</span><strong>${damagedCount > 0 ? t('prep.readinessDamaged', { n: damagedCount }) : t('prep.readinessIntact')}</strong></div>`,
      ...techItems.map(
        (ti) =>
          `<div class="pr-item ${ti.lv > 0 ? 'ok' : 'warn'}"><span>${ti.name}</span><strong>Lv.${ti.lv} / 2</strong></div>`
      ),
    ].join('');

    if (damagedCount > 0) {
      this.dom.prepWarnPill.classList.remove('hidden');
      this.dom.prepWarnPill.textContent = t('prep.warnDamaged', { n: damagedCount });
    } else {
      this.dom.prepWarnPill.classList.add('hidden');
    }

    this.dom.btnConfirmDeploy.disabled = !sec.unlocked;
    this.dom.btnConfirmDeployText.textContent = t('prep.ctaLaunch', { name: sec.name });
  }

  _renderRefitWorkbench(s, stats) {
    this.dom.refitSubBtns.forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-refit-sub') === this.refitSub);
    });
    const r = s.resources;

    if (this.refitSub === 'modules') {
      const cards = Object.values(SHIP_UPGRADES)
        .map((rawU) => {
          const u = getUpgradeText(rawU);
          const bpLv = s.shipUpgrades[u.id] || 1;
          const isDamaged = Boolean(s.moduleDamaged?.[u.id]) && bpLv > 1;
          const isMax = bpLv >= u.maxLevel;
          const activeVal = u.values[(isDamaged ? 1 : bpLv) - 1];
          const bpVal = u.values[bpLv - 1];
          const nextVal = isMax ? bpVal : u.values[bpLv];

          if (isDamaged) {
            const rCost = getModuleRebuildCost(u.id, bpLv);
            const canRebuild = canAfford(r, rCost);
            return `
              <div class="item-card damaged">
                <div class="ic-head">
                  <span class="ic-title"><span class="ic-code">${u.icon}</span>${u.name}</span>
                  <span class="ic-lv">${t('prep.bpLevel', { lv: bpLv })}</span>
                </div>
                <span class="ic-tag">${t('prep.modDamagedTag', { val: activeVal, unit: u.unit })}</span>
                <div class="ic-foot">
                  <div class="ic-costs">${this._renderCostPills(r, rCost)}</div>
                  <button type="button" class="sci-btn amber" data-rebuild-mod="${u.id}" ${!canRebuild ? 'disabled' : ''}>${t('prep.btnRebuild')}</button>
                </div>
              </div>`;
          }

          const cost = isMax ? null : u.costs[bpLv];
          const ok = !isMax && canAfford(r, cost);
          return `
            <div class="item-card">
              <div class="ic-head">
                <span class="ic-title"><span class="ic-code">${u.icon}</span>${u.name}</span>
                <span class="ic-lv">Lv.${bpLv} / ${u.maxLevel} (${bpVal}${isMax ? '' : ` → ${nextVal}`} ${u.unit})</span>
              </div>
              <div class="ic-foot">
                <div class="ic-costs">${isMax ? `<span class="sci-cost">${t('prep.maxed')}</span>` : this._renderCostPills(r, cost)}</div>
                <button type="button" class="sci-btn ${ok ? 'amber' : ''}" data-buy-mod="${u.id}" ${isMax || !ok ? 'disabled' : ''}>
                  ${isMax ? t('prep.maxed') : t('prep.btnUpgrade', { lv: bpLv + 1 })}
                </button>
              </div>
            </div>`;
        })
        .join('');

      this.dom.refitBody.innerHTML = `<div class="card-grid-2">${cards}</div>`;

      this.dom.refitBody.querySelectorAll('[data-rebuild-mod]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-rebuild-mod');
          const bpLv = s.shipUpgrades[id] || 1;
          const cost = getModuleRebuildCost(id, bpLv);
          if (spendResources(s.resources, cost)) {
            s.moduleDamaged[id] = false;
            saveGameState(s);
            this._sfx().playUpgrade();
            this.cb.pushToast(t('prep.toastRebuild', { name: getUpgradeText(SHIP_UPGRADES[id]).name, lv: bpLv }), 'good');
            this.renderPrep();
          }
        });
      });

      this.dom.refitBody.querySelectorAll('[data-buy-mod]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-buy-mod');
          const u = SHIP_UPGRADES[id];
          const curLv = s.shipUpgrades[id] || 1;
          if (curLv >= u.maxLevel) return;
          if (spendResources(s.resources, u.costs[curLv])) {
            s.shipUpgrades[id] = curLv + 1;
            s.moduleDamaged[id] = false;
            saveGameState(s);
            this._sfx().playUpgrade();
            this.renderPrep();
          }
        });
      });
    } else if (this.refitSub === 'techs') {
      const cards = Object.values(ECOLOGY_TECHS)
        .map((rawT) => {
          const tech = getTechText(rawT);
          const curLv = s.techs[tech.id] || 0;
          const isMax = curLv >= tech.maxLevel;
          const cost = isMax ? null : tech.costs[curLv + 1];
          const ok = !isMax && canAfford(r, cost);
          return `
            <div class="item-card">
              <div class="ic-head">
                <span class="ic-title"><span class="ic-code">${tech.icon}</span>${tech.name}</span>
                <span class="ic-lv">Lv.${curLv} / ${tech.maxLevel}</span>
              </div>
              <p class="ic-desc">${tech.tierLabels[curLv]}${isMax ? '' : `<br/>${t('prep.nextTier')}${tech.tierLabels[curLv + 1]}`}</p>
              <div class="ic-foot">
                <div class="ic-costs">${isMax ? `<span class="sci-cost">${t('prep.maxed')}</span>` : this._renderCostPills(r, cost)}</div>
                <button type="button" class="sci-btn ${ok ? 'amber' : ''}" data-buy-tech="${tech.id}" ${isMax || !ok ? 'disabled' : ''}>
                  ${isMax ? t('prep.mastered') : t('prep.btnResearch', { lv: curLv + 1 })}
                </button>
              </div>
            </div>`;
        })
        .join('');

      this.dom.refitBody.innerHTML = `<div class="card-grid-2">${cards}</div>`;

      this.dom.refitBody.querySelectorAll('[data-buy-tech]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-buy-tech');
          const tech = ECOLOGY_TECHS[id];
          const curLv = s.techs[id] || 0;
          if (curLv >= tech.maxLevel) return;
          if (spendResources(s.resources, tech.costs[curLv + 1])) {
            s.techs[id] = curLv + 1;
            saveGameState(s);
            this._sfx().playUpgrade();
            this.renderPrep();
          }
        });
      });
    } else {
      const opts = getInhibitorSynthOptions(s);
      const cards = opts
        .map((opt) => {
          const ok = canAfford(r, opt.cost);
          const optLabel = opt.id === 'from_sweat' ? t('prep.synthFromSweat') : t('prep.synthFromCond');
          return `
            <div class="item-card">
              <div class="ic-head">
                <span class="ic-title"><span class="ic-code">SYN</span>${optLabel}</span>
                <span class="ic-lv">${t('prep.synthPerVial', { sec: stats.secPerInhibitor })}</span>
              </div>
              <div class="ic-foot">
                <div class="ic-costs">${this._renderCostPills(r, opt.cost)}</div>
                <button type="button" class="sci-btn ${ok ? 'amber' : ''}" data-synth-id="${opt.id}" ${!ok ? 'disabled' : ''}>${t('prep.btnSynth')}</button>
              </div>
            </div>`;
        })
        .join('');

      this.dom.refitBody.innerHTML = `
        <div class="market-row">
          <span class="market-row-label">${t('prep.synthHeader', { n: r.inhibitors || 0, sec: stats.secPerInhibitor })}</span>
        </div>
        <div class="card-grid-2">${cards}</div>
      `;

      this.dom.refitBody.querySelectorAll('[data-synth-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-synth-id');
          const opt = opts.find((o) => o.id === id);
          if (!opt) return;
          if (spendResources(s.resources, opt.cost)) {
            s.resources.inhibitors = (s.resources.inhibitors || 0) + 1;
            saveGameState(s);
            this._sfx().playUpgrade();
            this.cb.pushToast(t('prep.toastSynth'), 'good');
            this.renderPrep();
          }
        });
      });
    }
  }

  // =========================================================================
  // PAGE 4: INDEPENDENT SAFE-ZONE COLONY CITY PAGE
  // =========================================================================
  renderColony() {
    const s = this._save();
    const r = s.resources;
    const dev = getCivilizationDev(s);
    const yieldInfo = getColonyPassiveYield(s);
    const actualStage = getColonyStageText(getColonyStageInfo(dev));
    const displayStageObj = getColonyStageText(
      this.colonyPreviewStage > 0
        ? COLONY_STAGES[this.colonyPreviewStage - 1]
        : actualStage
    );

    // 1. Top Bar & Panorama HUD
    this.dom.colonyResStrip.innerHTML = this._buildResourceStripHtml(r);
    this.dom.colonyStagePill.textContent = `${actualStage.code} · ${actualStage.name}`;
    this.dom.colonyPanoCode.textContent =
      this.colonyPreviewStage > 0 ? t('colony.previewSuffix', { code: displayStageObj.code }) : displayStageObj.code;
    this.dom.colonyPanoName.textContent = displayStageObj.name;
    this.dom.colonyPanoDev.textContent = `DEV ${dev}`;

    this.dom.colonyPreviewBtns.forEach((btn) => {
      const pv = parseInt(btn.getAttribute('data-colony-preview'), 10) || 0;
      btn.classList.toggle('active', pv === this.colonyPreviewStage);
    });

    // Update live animated skin-surface cityscape!
    const previewFacilities =
      this.colonyPreviewStage > 0
        ? {
            refinery: this.colonyPreviewStage,
            insurance: Math.max(0, this.colonyPreviewStage - 1),
            extractorTower: Math.max(0, this.colonyPreviewStage - 1),
            inhibitorLab: Math.max(0, this.colonyPreviewStage - 1),
            diplomacyArchive: Math.max(0, this.colonyPreviewStage - 1),
          }
        : s.facilities;

    this.colonyCanvas.setColonyData({
      stage: displayStageObj.stage,
      dev,
      facilities: previewFacilities,
    });

    this.dom.colonyPanoChips.innerHTML = Object.values(COLONY_FACILITIES)
      .map((rawFac) => {
        const fac = getFacilityText(rawFac);
        const lv = s.facilities[fac.id] || 0;
        return `<span class="cp-chip ${lv > 0 ? 'built' : ''}">${fac.name} Lv.${lv}</span>`;
      })
      .join('');

    // 2. Bottom Management Deck (KPI + T2 Market + 5 Permanent Facilities)
    const facCards = Object.values(COLONY_FACILITIES)
      .map((rawFac) => {
        const fac = getFacilityText(rawFac);
        const curLv = s.facilities[fac.id] || 0;
        const isMax = curLv >= fac.maxLevel;
        const cost = isMax ? null : fac.costs[curLv + 1];
        const ok = !isMax && canAfford(r, cost);
        const costHtml = isMax
          ? `<span class="sci-cost">${t('prep.maxed')}</span>`
          : this._renderCostPills(r, cost);

        return `
          <div class="item-card">
            <div class="ic-head">
              <span class="ic-title"><span class="ic-code">${fac.code}</span>${fac.name}</span>
              <span class="ic-lv">Lv.${curLv} / ${fac.maxLevel}</span>
            </div>
            <span class="ic-tag">${fac.tag} · +${fac.devPerLv} DEV</span>
            <p class="ic-desc">${fac.tierLabels[curLv]}${isMax ? '' : ` → ${fac.tierLabels[curLv + 1]}`}</p>
            <div class="ic-foot">
              <div class="ic-costs">${costHtml}</div>
              <button type="button" class="sci-btn ${ok ? 'amber' : ''}" data-buy-fac="${fac.id}" ${isMax || !ok ? 'disabled' : ''}>
                ${isMax ? t('prep.maxed') : (curLv === 0 ? t('colony.btnBuild') : t('prep.btnUpgrade', { lv: curLv + 1 }))}
              </button>
            </div>
          </div>`;
      })
      .join('');

    this.dom.colonyBody.innerHTML = `
      <div class="colony-summary-grid">
        <div class="cs-box">
          <span>${t('colony.kpiScale')}</span>
          <strong>${actualStage.code} · DEV ${dev}</strong>
        </div>
        <div class="cs-box">
          <span>${t('colony.kpiYield')}</span>
          <strong style="color:var(--sci-cyan)">${t('colony.kpiYieldVal', { cr: yieldInfo.credits, ker: yieldInfo.keratin, scr: yieldInfo.scrap })}</strong>
        </div>
        <div class="cs-box">
          <span>${t('colony.kpiMarket')}</span>
          <div class="market-btns" style="margin-top:2px;">
            <button type="button" class="sci-btn amber" data-sell-t2="sweat" ${(r.sweat || 0) < 1 ? 'disabled' : ''}>${t('colony.sellSweat')}</button>
            <button type="button" class="sci-btn amber" data-sell-t2="condensate" ${(r.condensate || 0) < 1 ? 'disabled' : ''}>${t('colony.sellCond')}</button>
          </div>
        </div>
      </div>

      <div class="colony-fac-grid">${facCards}</div>
    `;

    this.dom.colonyBody.querySelectorAll('[data-buy-fac]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-buy-fac');
        const fac = getFacilityText(COLONY_FACILITIES[id]);
        const curLv = s.facilities[id] || 0;
        if (curLv >= fac.maxLevel) return;
        if (spendResources(s.resources, fac.costs[curLv + 1])) {
          s.facilities[id] = curLv + 1;
          saveGameState(s);
          this.colonyPreviewStage = 0; // Snap back to live city view to watch your city grow!
          this._sfx().playUpgrade();
          this.cb.pushToast(`${fac.name} Lv.${curLv + 1}`, 'good');
          this.renderColony();
        }
      });
    });

    this.dom.colonyBody.querySelectorAll('[data-sell-t2]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-sell-t2');
        const price = key === 'condensate' ? 65 : 32;
        if ((s.resources[key] || 0) < 1) return;
        s.resources[key] -= 1;
        s.resources.credits = (s.resources.credits || 0) + price;
        saveGameState(s);
        this._sfx().playUiClick(1.1);
        this.cb.pushToast(t('colony.toastCredits', { n: price }), 'good');
        this.renderColony();
      });
    });
  }

  _unmountScaleCompare() {
    if (this._scaleCompare) {
      this._scaleCompare.unmount();
    }
  }

  async _mountScaleCompare() {
    if (!ENABLE_SCALE_COMPARE_TEST || !this.dom.codexViewScale) return;
    try {
      if (!this._scaleCompare) {
        const mod = await import('./scaleCompare.js');
        this._scaleCompare = new mod.ScaleCompareModule();
      }
      // Guard against rapid tab switches while async import resolved
      if (this.currentMode === 'codex' && this.codexSection === 'scale') {
        this._scaleCompare.mount(this.dom.codexViewScale, getLang());
      }
    } catch (err) {
      console.warn('[ScaleCompare] Optional test module unavailable:', err);
    }
  }

  // =========================================================================
  // PAGE 5: INDEPENDENT ENCYCLOPEDIA (MATERIALS + ALICIA + FORBIDDEN ZONE)
  // =========================================================================
  renderCodex() {
    const s = this._save();
    const r = s.resources;
    const allItems = [...Object.values(RESOURCE_META), ...CODEX_EXTRA_ITEMS].map((item) => getResourceText(item));
    const forbiddenZones = getForbiddenZonesText(CODEX_FORBIDDEN_ZONES);

    this.dom.codexCountPill.textContent = t('codex.countPill', {
      n: allItems.length + 2 + forbiddenZones.length,
    });

    this.dom.codexSectionBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-codex-section') === this.codexSection);
    });
    this.dom.codexViewMaterials.classList.toggle('hidden', this.codexSection !== 'materials');
    this.dom.codexViewAlicia.classList.toggle('hidden', this.codexSection !== 'alicia');
    this.dom.codexViewRoche?.classList.toggle('hidden', this.codexSection !== 'roche');
    this.dom.codexViewForbidden.classList.toggle('hidden', this.codexSection !== 'forbidden');
    this.dom.codexViewScale?.classList.toggle('hidden', this.codexSection !== 'scale');

    if (this.codexSection === 'scale') {
      this._mountScaleCompare();
      return;
    }
    this._unmountScaleCompare();

    if (this.codexSection === 'materials') {
      this.dom.codexFilterBtns.forEach((btn) => {
        btn.classList.toggle('active', btn.getAttribute('data-codex-filter') === this.codexFilter);
      });

      const filtered = allItems.filter((item) => {
        if (this.codexFilter === 'all') return true;
        return String(item.tier) === this.codexFilter;
      });

      if (!filtered.some((i) => i.id === this.codexSelectedId) && filtered.length > 0) {
        this.codexSelectedId = filtered[0].id;
      }

      this.dom.codexGrid.innerHTML = filtered
        .map((m) => {
          const active = m.id === this.codexSelectedId ? 'active' : '';
          const stockText = m.tier === 4 ? t('codex.rareBadge') : t('codex.stockOwned', { n: r[m.id] || 0 });
          return `
            <button type="button" class="codex-tile ${active}" data-codex-item="${m.id}">
              <div class="codex-tile-img-box">
                <img src="${m.image}" alt="${m.name}" />
              </div>
              <div class="codex-tile-meta">
                <strong style="color:${m.color}">${m.name}</strong>
                <span class="codex-tile-tier">${m.tierLabel}</span>
              </div>
              <span class="codex-tile-stock">${stockText}</span>
            </button>`;
        })
        .join('');

      this.dom.codexGrid.querySelectorAll('[data-codex-item]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this._sfx().unlock();
          this._sfx().playUiClick(1.04);
          this.codexSelectedId = btn.getAttribute('data-codex-item');
          this.renderCodex();
        });
      });

      const cur = allItems.find((i) => i.id === this.codexSelectedId) || allItems[0];
      const stockRow =
        cur.tier === 4
          ? `<div class="codex-spec-row"><span>${t('codex.specNature')}</span><strong style="color:#e0f2fe">${t('codex.specRareDrop')}</strong></div>`
          : `<div class="codex-spec-row"><span>${t('codex.specStock')}</span><strong style="color:${cur.color}">${r[cur.id] || 0}</strong></div>`;

      this.dom.codexDetail.innerHTML = `
        <div class="codex-hero-box">
          <span class="codex-hero-tier">${cur.tierLabel} · SPECIMEN</span>
          <img src="${cur.image}" alt="${cur.name}" />
        </div>
        <h3 class="codex-detail-title" style="color:${cur.color}">${cur.name}</h3>
        <div class="codex-spec-rows">
          <div class="codex-spec-row"><span>${t('codex.specTier')}</span><strong>${cur.tierLabel}</strong></div>
          ${stockRow}
          <div class="codex-spec-row"><span>${t('codex.specSource')}</span><strong>${cur.source || '—'}</strong></div>
          <div class="codex-spec-row"><span>${t('codex.specUsage')}</span><strong>${cur.usage || '—'}</strong></div>
        </div>
        <div class="codex-bio-box">
          <strong>${t('codex.bioHeader')}</strong>
          <p>${cur.bioFeature}</p>
        </div>
      `;
    } else if (this.codexSection === 'alicia') {
      const a = getAliciaDossierText(CODEX_ALICIA_DOSSIER);
      this.dom.codexViewAlicia.innerHTML = `
        <aside class="sci-card alicia-portrait-panel">
          <div class="alicia-portrait-stage">
            <img src="${a.portrait}" alt="${a.name}" />
          </div>
          <div class="codex-spec-rows">
            ${a.meta
              .map(
                (m) => `
              <div class="codex-spec-row" style="flex-direction:column;gap:3px;">
                <span style="font-size:10.5px;color:var(--sci-cyan);">${m.label}</span>
                <strong style="font-size:12px;line-height:1.5;font-weight:600;">${m.value}</strong>
              </div>`
              )
              .join('')}
          </div>
        </aside>
        <section class="sci-card alicia-dossier-scroll">
          <div class="ad-header">
            <h2>${t('codex.bracketTitle', { code: a.code, name: a.name })}</h2>
            <span>${a.englishName}</span>
          </div>
          ${a.sections
            .map(
              (sec) => `
            <article class="ad-section-card">
              <h4>■ ${sec.title}</h4>
              <p>${sec.body}</p>
            </article>`
            )
            .join('')}
        </section>
      `;
    } else if (this.codexSection === 'roche') {
      const ro = getRocheDossierText(CODEX_ROCHE_DOSSIER);
      this.dom.codexViewRoche.innerHTML = `
        <aside class="sci-card alicia-portrait-panel">
          <div class="alicia-portrait-stage" style="height:auto;aspect-ratio:1/1;background:#050711;overflow:hidden;">
            <img src="${ro.portrait}" alt="${ro.name}" style="width:100%;height:100%;object-fit:cover;object-position:center;" />
          </div>
          <div class="codex-spec-rows">
            ${ro.meta
              .map(
                (m) => `
              <div class="codex-spec-row" style="flex-direction:column;gap:3px;">
                <span style="font-size:10.5px;color:#ff7e98;">${m.label}</span>
                <strong style="font-size:12px;line-height:1.5;font-weight:600;">${m.value}</strong>
              </div>`
              )
              .join('')}
          </div>
        </aside>
        <section class="sci-card alicia-dossier-scroll">
          <div class="ad-header">
            <h2>${t('codex.bracketTitle', { code: ro.code, name: ro.name })}</h2>
            <span style="color:#ff8ea4;">${ro.englishName}</span>
          </div>
          ${ro.sections
            .map(
              (sec) => `
            <article class="ad-section-card">
              <h4 style="color:#ff8ea4;">■ ${sec.title}</h4>
              <p>${sec.body.replace(/\n/g, '<br/>')}</p>
            </article>`
            )
            .join('')}
        </section>
      `;
    } else {
      this.dom.codexViewForbidden.innerHTML = forbiddenZones
        .map(
          (fz) => `
        <article class="sci-card forbidden-card">
          <div class="forbidden-banner">
            <span>▲ ${fz.code} // RESTRICTED ARCHIVE</span>
            <span>${t('codex.dangerPrefix')}${fz.dangerLevel}</span>
          </div>
          <h2>${t('codex.bracketTitle', { code: fz.code, name: fz.name })}</h2>
          ${fz.paragraphs.map((p) => `<p>${p}</p>`).join('')}
        </article>`
        )
        .join('');
    }
  }
}
