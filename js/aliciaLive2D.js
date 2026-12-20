import * as THREE from 'three';
import { AliciaLive2DPlayer } from './live2d-engine.js';

export const ALICIA_SKIN_CONFIGS = {
  live2d_default: {
    portrait: './assets/live2d/alicia/01_portrait_3q/model.live2d.json',
    frontal:  './assets/live2d/alicia/02_cosmic_frontal/model.live2d.json',
    lowangle: './assets/live2d/alicia/03_lowangle_giantess/model.live2d.json',
    starchart:'./assets/live2d/alicia/05_starchart_seated/model.live2d.json',
  },
  live2d_uniform: {
    portrait: './assets/live2d/alicia_uniform/01_portrait_3q/model.live2d.json',
    frontal:  './assets/live2d/alicia_uniform/02_cosmic_frontal/model.live2d.json',
    lowangle: './assets/live2d/alicia_uniform/03_lowangle_giantess/model.live2d.json',
    starchart:'./assets/live2d/alicia_uniform/05_starchart_seated/model.live2d.json',
  },
};

const PORTRAIT_EXPR_MAP = {
  doubt: 'expr_06',
  tease: 'expr_07',
  happy: 'expr_13',
  blush: 'expr_11',
  sigh:  'expr_04',
};

const SKY_EXPR_MAP = {
  doubt: 'default',
  tease: 'smile',
  happy: 'smile',
  blush: 'blush',
  sigh:  'default',
};

const MOOD_MOTION_MAP = {
  doubt: 'lookAround',
  tease: 'tilt',
  happy: 'nod',
  blush: 'tilt',
  sigh:  'sigh',
};

const IDLE_MOTIONS = ['lookAround', 'tilt', 'nod', 'sigh'];

/**
 * Unified Live2D Manager for all 4 Alicia perspectives in the Main Game:
 *  - starchart (`05_starchart_seated`) in Star-Chart Hub
 *  - portrait  (`01_portrait_3q`)      in HUD Comms strip (with lip-sync & mood expressions)
 *  - lowangle  (`03_lowangle_giantess`)in Sector 01 3D World Sky
 *  - frontal   (`02_cosmic_frontal`)   in Sector 02 3D World Sky
 * Supports live switching between `live2d_default`, `live2d_uniform`, and `static_tex`.
 */
class AliciaLive2DManager {
  constructor() {
    this.skin = 'live2d_default';
    this._listeners = new Set();
    this.slots = {
      starchart:  { modelKey: 'starchart', canvas: null, fallbackEl: null, player: null, skinKey: null, ready: false, loading: false, failed: false, rafId: 0, active: false, lastTs: 0, time: 0, px: 0, py: 0, motionTimer: 4.5 },
      hubPortrait:{ modelKey: 'portrait',  canvas: null, fallbackEl: null, player: null, skinKey: null, ready: false, loading: false, failed: false, rafId: 0, active: false, lastTs: 0, mood: 'doubt', px: 0, py: 0, motionTimer: 6.0 },
      portrait:   { modelKey: 'portrait',  canvas: null, fallbackEl: null, player: null, skinKey: null, ready: false, loading: false, failed: false, mood: 'doubt', motionTimer: 8.5 },
      lowangle:   { modelKey: 'lowangle',  canvas: null, tex: null, player: null, skinKey: null, ready: false, loading: false, failed: false, mood: 'doubt', motionTimer: 4.0 },
      frontal:    { modelKey: 'frontal',   canvas: null, tex: null, player: null, skinKey: null, ready: false, loading: false, failed: false, mood: 'doubt', motionTimer: 4.0 },
    };
  }

  getSkin() {
    return this.skin;
  }

  isLive2DActive() {
    return this.skin !== 'static_tex' && Boolean(ALICIA_SKIN_CONFIGS[this.skin]);
  }

  onSkinChange(fn) {
    this._listeners.add(fn);
    return () => this._listeners.delete(fn);
  }

  setSkin(skin) {
    const next = (skin === 'static_tex' || ALICIA_SKIN_CONFIGS[skin]) ? skin : 'live2d_default';
    if (this.skin === next) return;
    this.skin = next;
    for (const s of Object.values(this.slots)) {
      if (s.skinKey !== next) s.failed = false;
    }
    this._syncVisibilityAll();
    if (this.isLive2DActive()) {
      if (this.slots.starchart.active) {
        this._ensureLoaded('starchart');
        this._startStarchartLoop();
      }
      if (this.slots.hubPortrait.active) {
        this._ensureLoaded('hubPortrait');
        this._startHubPortraitLoop();
      }
      if (this.slots.portrait.canvas && !this.slots.portrait.canvas.closest('.hidden')) {
        this._ensureLoaded('portrait');
      }
    } else {
      this._stopStarchartLoop();
      this._stopHubPortraitLoop();
    }
    for (const fn of this._listeners) {
      try { fn(next); } catch (_) {}
    }
  }

  preloadForBoot(sectorId = 'sector_01') {
    if (!this.isLive2DActive()) return;
    this._ensureLoaded('starchart');
    this._ensureLoaded('hubPortrait');
    this._ensureLoaded('portrait');
    this._ensureLoaded(sectorId === 'sector_02' ? 'frontal' : 'lowangle');
  }

  // ---------------- 1B. HUB LEFT 3/4 BUST (01_portrait_3q) ----------------
  bindHubPortrait(canvas, fallbackImg, stageEl) {
    const s = this.slots.hubPortrait;
    s.canvas = canvas;
    s.fallbackEl = fallbackImg;
    if (stageEl && !stageEl._aliciaHubBound) {
      stageEl._aliciaHubBound = true;
      stageEl.addEventListener('pointermove', (e) => {
        const rect = stageEl.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        s.px = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        s.py = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      });
      stageEl.addEventListener('pointerleave', () => {
        s.px = 0;
        s.py = 0;
      });
      stageEl.addEventListener('pointerdown', (e) => {
        if (!s.ready || !s.player || !this.isLive2DActive()) return;
        const rect = stageEl.getBoundingClientRect();
        const nx = rect.width ? ((e.clientX - rect.left) / rect.width) * 2 - 1 : 0;
        const ny = rect.height ? ((e.clientY - rect.top) / rect.height) * 2 - 1 : 0;
        s.player.poke?.(nx, ny);
        s.player.playMotion?.('tilt');
        s.motionTimer = 7.0;
      });
    }
    this._syncSlotDom('hubPortrait');
  }

  setHubPortraitActive(active) {
    const s = this.slots.hubPortrait;
    s.active = Boolean(active);
    if (s.active && this.isLive2DActive()) {
      this._ensureLoaded('hubPortrait');
      this._startHubPortraitLoop();
    } else {
      this._stopHubPortraitLoop();
    }
    this._syncSlotDom('hubPortrait');
  }

  setStarchartMood(mood, playMotion = true) {
    const s = this.slots.starchart;
    const nextMood = mood || 'doubt';
    if (s.mood === nextMood) return;
    s.mood = nextMood;
    if (s.ready && s.player && s.skinKey === this.skin) {
      const expr = SKY_EXPR_MAP[nextMood] || 'default';
      s.player.setExpression(expr, false);
      if (playMotion) {
        s.player.playMotion?.(MOOD_MOTION_MAP[nextMood] || 'nod');
        s.motionTimer = 8.0 + Math.random() * 4.0;
      }
    }
  }

  setSelectedSectorMood(sectorId) {
    const isBlushSector = sectorId === 'sector_02';
    const nextMood = isBlushSector ? 'blush' : 'doubt';
    if (this.slots.hubPortrait.mood !== nextMood) {
      this.setHubPortraitMood(nextMood);
    }
    if (this.slots.starchart.mood !== nextMood) {
      this.setStarchartMood(nextMood, true);
    }
  }

  setHubPortraitMood(mood, text = '', durationSec = 2.8) {
    const s = this.slots.hubPortrait;
    s.mood = mood || 'doubt';
    if (s.ready && s.player && s.skinKey === this.skin) {
      s.player.setExpression(PORTRAIT_EXPR_MAP[s.mood] || 'expr_06', false);
      s.player.playMotion?.(MOOD_MOTION_MAP[s.mood] || 'nod');
      if (text) s.player.speak?.(text, durationSec);
    }
  }

  _startHubPortraitLoop() {
    const s = this.slots.hubPortrait;
    if (s.rafId) return;
    s.lastTs = performance.now();
    const tick = (now) => {
      if (!s.active || !this.isLive2DActive()) {
        s.rafId = 0;
        return;
      }
      s.rafId = requestAnimationFrame(tick);
      if (!s.ready || !s.player || s.skinKey !== this.skin) return;
      const elapsedMs = now - s.lastTs;
      if (elapsedMs < 30) return; // Cap ~33fps in Hub sidebar so both Hub Live2Ds stay super light!
      const dt = Math.min(0.05, Math.max(0.001, elapsedMs / 1000));
      s.lastTs = now;
      s.motionTimer -= dt;
      if (s.motionTimer <= 0) {
        s.player.playMotion?.(IDLE_MOTIONS[Math.floor(Math.random() * IDLE_MOTIONS.length)]);
        s.motionTimer = 8.5 + Math.random() * 5.5;
      }
      const idleX = Math.sin(now * 0.00055) * 0.16;
      const idleY = Math.cos(now * 0.00041) * 0.10;
      s.player.setPointer(s.px * 0.65 + idleX, s.py * 0.55 + idleY);
      s.player.update(dt);
      s.player.render();
    };
    s.rafId = requestAnimationFrame(tick);
  }

  _stopHubPortraitLoop() {
    const s = this.slots.hubPortrait;
    if (s.rafId) {
      cancelAnimationFrame(s.rafId);
      s.rafId = 0;
    }
  }

  // ---------------- 1. STAR CHART SEATED (05_starchart_seated) ----------------
  bindStarchart(canvas, fallbackImg, stageEl) {
    const s = this.slots.starchart;
    s.canvas = canvas;
    s.fallbackEl = fallbackImg;
    if (stageEl && !stageEl._aliciaL2dBound) {
      stageEl._aliciaL2dBound = true;
      stageEl.addEventListener('pointermove', (e) => {
        const rect = stageEl.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        s.px = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        s.py = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      });
      stageEl.addEventListener('pointerleave', () => {
        s.px = 0;
        s.py = 0;
      });
    }
    this._syncSlotDom('starchart');
  }

  setStarchartActive(active) {
    const s = this.slots.starchart;
    s.active = Boolean(active);
    if (s.active && this.isLive2DActive()) {
      this._ensureLoaded('starchart');
      this._startStarchartLoop();
    } else {
      this._stopStarchartLoop();
    }
    this._syncSlotDom('starchart');
  }

  _startStarchartLoop() {
    const s = this.slots.starchart;
    if (s.rafId) return;
    s.lastTs = performance.now();
    const tick = (now) => {
      if (!s.active || !this.isLive2DActive()) {
        s.rafId = 0;
        return;
      }
      s.rafId = requestAnimationFrame(tick);
      if (!s.ready || !s.player || s.skinKey !== this.skin) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - s.lastTs) / 1000));
      s.lastTs = now;
      s.time += dt;
      s.motionTimer -= dt;
      if (s.motionTimer <= 0) {
        s.player.playMotion?.(IDLE_MOTIONS[Math.floor(Math.random() * IDLE_MOTIONS.length)]);
        s.motionTimer = 9.0 + Math.random() * 6.0;
      }
      const idleX = Math.sin(s.time * 0.45) * 0.18;
      const idleY = Math.cos(s.time * 0.34) * 0.11;
      s.player.setPointer(s.px * 0.65 + idleX, s.py * 0.55 + idleY);
      s.player.update(dt);
      s.player.render();
    };
    s.rafId = requestAnimationFrame(tick);
  }

  _stopStarchartLoop() {
    const s = this.slots.starchart;
    if (s.rafId) {
      cancelAnimationFrame(s.rafId);
      s.rafId = 0;
    }
  }

  // ---------------- 2. HUD PORTRAIT 3/4 (01_portrait_3q) ----------------
  bindPortrait(canvas, fallbackImg) {
    const s = this.slots.portrait;
    s.canvas = canvas;
    s.fallbackEl = fallbackImg;
    this._syncSlotDom('portrait');
  }

  setPortraitMood(mood, playMotion = true) {
    const s = this.slots.portrait;
    s.mood = mood || 'doubt';
    if (s.ready && s.player && s.skinKey === this.skin) {
      s.player.setExpression(PORTRAIT_EXPR_MAP[s.mood] || 'expr_06', false);
      if (playMotion) {
        s.player.playMotion?.(MOOD_MOTION_MAP[s.mood] || 'nod');
        s.motionTimer = 8.0 + Math.random() * 4.0;
      }
    }
    // Also mirror mood reaction onto the giant sky Alicia in the 3D world!
    for (const skyKey of ['lowangle', 'frontal']) {
      const sk = this.slots[skyKey];
      if (sk.ready && sk.player && sk.skinKey === this.skin) {
        sk.player.playMotion?.(MOOD_MOTION_MAP[s.mood] || 'nod');
        sk.motionTimer = 8.0 + Math.random() * 5.0;
      }
    }
  }

  speakPortrait(text = '', durationSec = 2.8) {
    const s = this.slots.portrait;
    if (s.ready && s.player && s.skinKey === this.skin && text) {
      s.player.speak?.(text, durationSec);
    }
  }

  pokePortrait(nx = 0, ny = 0) {
    const s = this.slots.portrait;
    if (s.ready && s.player && s.skinKey === this.skin) {
      s.player.poke?.(nx, ny);
    }
  }

  updatePortrait(dt, active) {
    const s = this.slots.portrait;
    if (!active || !this.isLive2DActive()) {
      this._syncSlotDom('portrait');
      return;
    }
    if (s.skinKey !== this.skin && !s.loading) {
      this._ensureLoaded('portrait');
    }
    if (s.ready && s.player && s.skinKey === this.skin) {
      s.motionTimer -= dt;
      if (s.motionTimer <= 0) {
        s.player.playMotion?.(IDLE_MOTIONS[Math.floor(Math.random() * IDLE_MOTIONS.length)]);
        s.motionTimer = 8.0 + Math.random() * 5.0;
      }
      const t = performance.now() * 0.001;
      s.player.setPointer(Math.sin(t * 0.55) * 0.28, Math.cos(t * 0.41) * 0.16);
      s.player.update(dt);
      s.player.render();
    }
    this._syncSlotDom('portrait');
  }

  // ---------------- 3. 3D SKY RIGS (lowangle S1 / frontal S2) ----------------
  getSkyTexture(slotKey) {
    const s = this.slots[slotKey];
    if (!s || !this.isLive2DActive()) return null;
    if (s.skinKey !== this.skin && !s.loading) {
      this._ensureLoaded(slotKey);
    }
    if (s.ready && s.skinKey === this.skin && !s.failed) {
      return s.tex;
    }
    return null;
  }

  pokeSkySlot(slotKey, nx = 0, ny = 0) {
    const s = this.slots[slotKey];
    if (!s || !this.isLive2DActive()) return false;
    if (s.ready && s.player && s.skinKey === this.skin && !s.failed) {
      s.player.poke?.(nx, ny);
      s.player.playMotion?.('lookAround');
      s.motionTimer = 7.0 + Math.random() * 4.0;
      return true;
    }
    return false;
  }

  updateSkySlot(slotKey, dt, elapsed, moodDoubt = 0.5, sectorId = 'sector_01', forceBlush = false) {
    const s = this.slots[slotKey];
    if (!s || !this.isLive2DActive()) return null;
    if (s.skinKey !== this.skin && !s.loading) {
      this._ensureLoaded(slotKey);
      return null;
    }
    if (!s.ready || !s.player || s.skinKey !== this.skin || s.failed) return null;

    const targetMood = forceBlush
      ? 'blush'
      : (sectorId === 'sector_02' ? 'blush' : 'default');
    if (s.mood !== targetMood) {
      s.mood = targetMood;
      const expr = targetMood === 'blush' ? 'blush' : 'default';
      s.player.setExpression(expr, false);
      s.player.playMotion?.(targetMood === 'blush' ? 'tilt' : 'lookAround');
      s.motionTimer = 7.5 + Math.random() * 4.5;
    }
    s.motionTimer -= dt;
    if (s.motionTimer <= 0) {
      const pool = moodDoubt > 0.65 ? ['lookAround', 'tilt', 'sigh'] : ['tilt', 'nod', 'lookAround', 'sigh'];
      s.player.playMotion?.(pool[Math.floor(Math.random() * pool.length)]);
      s.motionTimer = 7.0 + Math.random() * 5.5;
    }
    // Gentle continuous head sway & cosmic gaze drift in the sky
    const gx = Math.sin(elapsed * 0.44) * 0.46 + Math.sin(elapsed * 0.19) * 0.24;
    const gy = Math.cos(elapsed * 0.32) * 0.24 - 0.10;
    s.player.setPointer(gx, gy);
    s.player.update(dt);
    s.player.render();
    s.tex.needsUpdate = true;
    return s.tex;
  }

  // ---------------- SHARED LOADER ----------------
  async _ensureLoaded(slotKey) {
    const s = this.slots[slotKey];
    const cfg = ALICIA_SKIN_CONFIGS[this.skin];
    if (!s || !cfg) return;
    const targetSkin = this.skin;
    if (s.skinKey === targetSkin && (s.ready || s.loading)) return;

    const isOffscreen = slotKey === 'lowangle' || slotKey === 'frontal';
    if (isOffscreen && !s.canvas) {
      const cvs = document.createElement('canvas');
      cvs.width = slotKey === 'lowangle' ? 1050 : 784;
      cvs.height = slotKey === 'lowangle' ? 586 : 1050;
      s.canvas = cvs;
      s.tex = new THREE.CanvasTexture(cvs);
      s.tex.minFilter = THREE.LinearFilter;
      s.tex.magFilter = THREE.LinearFilter;
      s.tex.generateMipmaps = false;
    }
    if (!s.canvas) return;

    s.skinKey = targetSkin;
    s.ready = false;
    s.failed = false;
    s.loading = true;
    try {
      if (!s.player) {
        s.player = new AliciaLive2DPlayer(s.canvas, {
          autoLoop: false,
          fillRatio: 1.0,
          offscreen: isOffscreen,
          offscreenWidth: isOffscreen ? s.canvas.width : undefined,
          offscreenHeight: isOffscreen ? s.canvas.height : undefined,
        });
      }
      await s.player.loadModel(cfg[s.modelKey]);
      if (s.skinKey !== targetSkin) return;
      if (slotKey === 'portrait') {
        s.player.zoom = 1.12;
        s.player.panX = 0;
        s.player.panY = 12;
      } else if (slotKey === 'hubPortrait') {
        s.player.zoom = 1.18;
        s.player.panX = 0;
        s.player.panY = 26;
      } else {
        s.player.zoom = 1.0;
        s.player.panX = 0;
        s.player.panY = 0;
      }
      s.ready = true;
      s.loading = false;
      if (slotKey === 'starchart' && s.active && this.isLive2DActive()) {
        this._startStarchartLoop();
      } else if (slotKey === 'hubPortrait' && s.active && this.isLive2DActive()) {
        this._startHubPortraitLoop();
      }
      if (slotKey === 'portrait' || slotKey === 'hubPortrait') {
        s.player.setExpression(PORTRAIT_EXPR_MAP[s.mood] || 'expr_06', true);
      } else {
        s.player.setExpression('default', true);
      }
      s.player.playMotion?.('nod');
      s.player.update(0.016);
      s.player.render();
      if (s.tex) s.tex.needsUpdate = true;
      this._syncSlotDom(slotKey);
    } catch (err) {
      console.warn(`[AliciaLive2D] Failed to load ${slotKey} (${targetSkin}):`, err);
      s.failed = true;
      s.loading = false;
      this._syncSlotDom(slotKey);
    }
  }

  _syncSlotDom(slotKey) {
    const s = this.slots[slotKey];
    if (!s || !s.canvas || !s.fallbackEl) return;
    const showL2D = this.isLive2DActive() && s.ready && s.skinKey === this.skin && !s.failed;
    const showStatic = !this.isLive2DActive() || s.failed;
    s.canvas.classList.toggle('hidden', !showL2D);
    s.fallbackEl.classList.toggle('hidden', !showStatic);
  }

  _syncVisibilityAll() {
    this._syncSlotDom('starchart');
    this._syncSlotDom('hubPortrait');
    this._syncSlotDom('portrait');
  }
}

export const aliciaLive2D = new AliciaLive2DManager();
