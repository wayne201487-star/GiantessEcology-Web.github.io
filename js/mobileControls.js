import * as THREE from 'three';
import { t } from './i18n.js';

/**
 * Mobile Landscape-First Multi-Touch Controller & Portrait Guard:
 * - Left-half floating dynamic virtual joystick (pointerId-isolated)
 * - Right-half multi-touch camera/reticle look (pointerId-isolated)
 * - 4 ergonomic right-bottom action buttons: Fire (Cooldown Salvo), Mine (Toggle), Dash/Boost, Scan
 * - Portrait orientation lock prompt on touch devices
 */
export class MobileTouchController {
  constructor({ starship, explorer, getAppMode, isModalOpen, onPortraitPauseChange }) {
    this.starship = starship;
    this.explorer = explorer;
    this.getAppMode = getAppMode;
    this.isModalOpen = isModalOpen;
    this.onPortraitPauseChange = onPortraitPauseChange;

    this.isTouchDevice =
      window.matchMedia('(pointer: coarse)').matches ||
      ('ontouchstart' in window && navigator.maxTouchPoints > 0);
    this.portraitLocked = false;

    this.joyPointerId = null;
    this.joyOriginX = 0;
    this.joyOriginY = 0;
    this.joyMaxRadius = 46;

    this.lookPointerId = null;
    this.lookLastX = 0;
    this.lookLastY = 0;

    this.dom = {
      root: document.getElementById('mobile-controls'),
      portraitLock: document.getElementById('mobile-portrait-lock'),
      joyZone: document.getElementById('touch-joy-zone'),
      joyBase: document.getElementById('touch-joy-base'),
      joyKnob: document.getElementById('touch-joy-knob'),
      lookZone: document.getElementById('touch-look-zone'),
      btnFire: document.getElementById('btn-mob-fire'),
      fireCd: document.getElementById('mob-fire-cd'),
      btnMine: document.getElementById('btn-mob-mine'),
      btnBoost: document.getElementById('btn-mob-boost'),
      boostCd: document.getElementById('mob-boost-cd'),
      btnScan: document.getElementById('btn-mob-scan'),
      scanCd: document.getElementById('mob-scan-cd'),
      aliciaCard: document.getElementById('alicia-comms-card'),
      aliciaQuoteCol: document.querySelector('#alicia-comms-card .alicia-quote-col'),
      btnTitleFs: document.getElementById('btn-title-fullscreen'),
      btnHudFs: document.getElementById('btn-hud-fullscreen'),
      btnTitleContinue: document.getElementById('btn-title-continue'),
      btnTitleNew: document.getElementById('btn-title-new'),
    };

    this._syncDeviceClass();
    this._bindZoomGuards();
    this._bindEvents();
    this.syncFullscreenButtons();
    this.checkOrientation();
  }

  _bindZoomGuards() {
    // 1. Block iOS Safari native pinch-to-zoom gestures (Safari ignores user-scalable=no)
    const blockGesture = (e) => {
      e.preventDefault();
    };
    document.addEventListener('gesturestart', blockGesture, { passive: false });
    document.addEventListener('gesturechange', blockGesture, { passive: false });
    document.addEventListener('gestureend', blockGesture, { passive: false });

    // Prevent accidental text selection / iOS long-press copy menu on HUD & touch buttons
    document.addEventListener('selectstart', (e) => {
      if (!this.isTouchDevice) return;
      const tag = e.target && e.target.tagName;
      if (tag !== 'INPUT' && tag !== 'TEXTAREA') {
        e.preventDefault();
      }
    });
    document.addEventListener('contextmenu', (e) => {
      if (!this.isTouchDevice) return;
      const tag = e.target && e.target.tagName;
      if (tag !== 'INPUT' && tag !== 'TEXTAREA') {
        e.preventDefault();
      }
    });

    // 2. Block multi-touch browser pinch-zoom without affecting PointerEvent dual-stick or 1-finger Hub scroll
    document.addEventListener(
      'touchstart',
      (e) => {
        if (e.touches && e.touches.length >= 2) {
          e.preventDefault();
        }
      },
      { passive: false }
    );
    document.addEventListener(
      'touchmove',
      (e) => {
        if ((e.touches && e.touches.length >= 2) || (typeof e.scale === 'number' && e.scale !== 1)) {
          e.preventDefault();
        }
      },
      { passive: false }
    );

    // 3. Keep viewport anchored at (0, 0) if the OS viewport ever shifts
    if (window.visualViewport) {
      const keepAnchored = () => {
        if (window.scrollX !== 0 || window.scrollY !== 0) {
          window.scrollTo(0, 0);
        }
      };
      window.visualViewport.addEventListener('resize', keepAnchored);
      window.visualViewport.addEventListener('scroll', keepAnchored);
    }
  }

  isFullscreenSupported() {
    const el = document.documentElement;
    return Boolean(
      document.fullscreenEnabled ||
      document.webkitFullscreenEnabled ||
      el.requestFullscreen ||
      el.webkitRequestFullscreen
    );
  }

  isStandalonePwa() {
    return Boolean(
      window.navigator.standalone ||
      window.matchMedia('(display-mode: fullscreen)').matches ||
      window.matchMedia('(display-mode: standalone)').matches
    );
  }

  isFullscreen() {
    return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  }

  async enterFullscreenAndLockLandscape() {
    if (!this.isFullscreenSupported() || this.isStandalonePwa()) return false;
    try {
      if (!this.isFullscreen()) {
        const el = document.documentElement;
        if (el.requestFullscreen) {
          await el.requestFullscreen({ navigationUI: 'hide' }).catch(() => el.requestFullscreen());
        } else if (el.webkitRequestFullscreen) {
          el.webkitRequestFullscreen();
        }
      }
      if (this.isTouchDevice && screen.orientation && typeof screen.orientation.lock === 'function') {
        await screen.orientation.lock('landscape').catch(() => {});
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  async toggleFullscreen() {
    if (!this.isFullscreenSupported()) return;
    try {
      if (this.isFullscreen()) {
        if (document.exitFullscreen) await document.exitFullscreen();
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      } else {
        await this.enterFullscreenAndLockLandscape();
      }
    } catch (_) {}
    this.syncFullscreenButtons();
  }

  syncFullscreenButtons() {
    const hideBtn = !this.isFullscreenSupported() || this.isStandalonePwa();
    const label = this.isFullscreen() ? t('hud.fullscreenOff') : t('hud.fullscreenOn');
    for (const btn of [this.dom.btnTitleFs, this.dom.btnHudFs]) {
      if (!btn) continue;
      btn.classList.toggle('hidden', hideBtn);
      btn.textContent = label;
    }
  }

  _syncDeviceClass() {
    document.body.classList.toggle('is-touch-device', this.isTouchDevice);
  }

  checkOrientation() {
    const isPortrait = this.isTouchDevice && window.innerHeight > window.innerWidth;
    const changed = isPortrait !== this.portraitLocked;
    this.portraitLocked = isPortrait;
    document.body.classList.toggle('portrait-locked', isPortrait);
    if (this.dom.portraitLock) {
      this.dom.portraitLock.classList.toggle('hidden', !isPortrait);
    }
    if (changed && typeof this.onPortraitPauseChange === 'function') {
      this.onPortraitPauseChange(isPortrait);
    }
  }

  syncMode(appMode) {
    const showControls = this.isTouchDevice && (appMode === 'sortie' || appMode === 'scenic');
    if (this.dom.root) {
      this.dom.root.classList.toggle('hidden', !showControls);
      this.dom.root.classList.toggle('scenic-mode', appMode === 'scenic');
    }
    if (!showControls) {
      this._resetJoystick();
      this.lookPointerId = null;
      this.starship.touchBoost = false;
    }
    this.checkOrientation();
  }

  _resetJoystick() {
    this.joyPointerId = null;
    this.starship.touchMoveX = 0;
    this.starship.touchMoveY = 0;
    this.explorer.touchMoveX = 0;
    this.explorer.touchMoveY = 0;
    if (this.dom.joyBase) {
      this.dom.joyBase.classList.remove('active');
      this.dom.joyBase.style.left = '';
      this.dom.joyBase.style.top = '';
    }
    if (this.dom.joyKnob) {
      this.dom.joyKnob.style.transform = 'translate(-50%, -50%)';
    }
  }

  _updateJoystick(clientX, clientY) {
    const dx = clientX - this.joyOriginX;
    const dy = clientY - this.joyOriginY;
    const dist = Math.hypot(dx, dy);
    const maxR = this.joyMaxRadius;
    const clampedDist = Math.min(maxR, dist);
    const angle = Math.atan2(dy, dx);
    const kx = Math.cos(angle) * clampedDist;
    const ky = Math.sin(angle) * clampedDist;

    if (this.dom.joyKnob) {
      this.dom.joyKnob.style.transform = `translate(calc(-50% + ${kx.toFixed(1)}px), calc(-50% + ${ky.toFixed(1)}px))`;
    }

    const norm = clampedDist / maxR;
    if (norm < 0.10) {
      this.starship.touchMoveX = 0;
      this.starship.touchMoveY = 0;
      this.explorer.touchMoveX = 0;
      this.explorer.touchMoveY = 0;
    } else {
      const scaled = (norm - 0.10) / 0.90;
      const nx = (kx / (clampedDist || 1)) * scaled;
      const ny = -(ky / (clampedDist || 1)) * scaled;
      this.starship.touchMoveX = THREE.MathUtils.clamp(nx, -1, 1);
      this.starship.touchMoveY = THREE.MathUtils.clamp(ny, -1, 1);
      this.explorer.touchMoveX = this.starship.touchMoveX;
      this.explorer.touchMoveY = this.starship.touchMoveY;
    }
  }

  _bindEvents() {
    // Enable touch UI dynamically on first actual touch interaction
    window.addEventListener(
      'touchstart',
      () => {
        if (!this.isTouchDevice) {
          this.isTouchDevice = true;
          this._syncDeviceClass();
          this.syncMode(this.getAppMode());
        }
      },
      { passive: true }
    );

    window.addEventListener('resize', () => this.checkOrientation());
    window.addEventListener('orientationchange', () => setTimeout(() => this.checkOrientation(), 100));
    document.addEventListener('fullscreenchange', () => {
      this.syncFullscreenButtons();
      this.checkOrientation();
    });
    document.addEventListener('webkitfullscreenchange', () => {
      this.syncFullscreenButtons();
      this.checkOrientation();
    });

    if (this.dom.btnTitleFs) {
      this.dom.btnTitleFs.addEventListener('click', () => this.toggleFullscreen());
    }
    if (this.dom.btnHudFs) {
      this.dom.btnHudFs.addEventListener('click', () => this.toggleFullscreen());
    }
    const autoFsOnMobileStart = () => {
      if (this.isTouchDevice) this.enterFullscreenAndLockLandscape();
    };
    if (this.dom.btnTitleContinue) {
      this.dom.btnTitleContinue.addEventListener('click', autoFsOnMobileStart);
    }
    if (this.dom.btnTitleNew) {
      this.dom.btnTitleNew.addEventListener('click', autoFsOnMobileStart);
    }

    // Tap Alicia quote text on mobile to toggle compact collapse
    if (this.dom.aliciaQuoteCol && this.dom.aliciaCard) {
      this.dom.aliciaQuoteCol.addEventListener('click', () => {
        if (this.isTouchDevice) {
          this.dom.aliciaCard.classList.toggle('mob-collapsed');
        }
      });
    }

    // Left Floating Virtual Joystick
    if (this.dom.joyZone) {
      this.dom.joyZone.addEventListener('pointerdown', (e) => {
        if (!this.isTouchDevice || this.isModalOpen()) return;
        const mode = this.getAppMode();
        if (mode !== 'sortie' && mode !== 'scenic') return;
        e.preventDefault();
        if (this.joyPointerId !== null) return;

        this.joyPointerId = e.pointerId;
        try { this.dom.joyZone.setPointerCapture(e.pointerId); } catch (_) {}

        const rect = this.dom.joyZone.getBoundingClientRect();
        const pad = 54;
        this.joyOriginX = THREE.MathUtils.clamp(e.clientX, rect.left + pad, rect.right - pad);
        this.joyOriginY = THREE.MathUtils.clamp(e.clientY, rect.top + pad, rect.bottom - pad);

        if (this.dom.joyBase) {
          this.dom.joyBase.classList.add('active');
          this.dom.joyBase.style.left = `${this.joyOriginX - rect.left}px`;
          this.dom.joyBase.style.top = `${this.joyOriginY - rect.top}px`;
        }
        this._updateJoystick(e.clientX, e.clientY);
      });

      this.dom.joyZone.addEventListener('pointermove', (e) => {
        if (e.pointerId !== this.joyPointerId) return;
        e.preventDefault();
        this._updateJoystick(e.clientX, e.clientY);
      });

      const endJoy = (e) => {
        if (e.pointerId !== this.joyPointerId) return;
        this._resetJoystick();
      };
      this.dom.joyZone.addEventListener('pointerup', endJoy);
      this.dom.joyZone.addEventListener('pointercancel', endJoy);
    }

    // Right Multi-Touch Camera/Reticle Look
    if (this.dom.lookZone) {
      this.dom.lookZone.addEventListener('pointerdown', (e) => {
        if (!this.isTouchDevice || this.isModalOpen()) return;
        const mode = this.getAppMode();
        if (mode !== 'sortie' && mode !== 'scenic') return;
        e.preventDefault();
        if (this.lookPointerId !== null) return;

        this.lookPointerId = e.pointerId;
        this.lookLastX = e.clientX;
        this.lookLastY = e.clientY;
        try { this.dom.lookZone.setPointerCapture(e.pointerId); } catch (_) {}
      });

      this.dom.lookZone.addEventListener('pointermove', (e) => {
        if (e.pointerId !== this.lookPointerId) return;
        e.preventDefault();
        const dx = e.clientX - this.lookLastX;
        const dy = e.clientY - this.lookLastY;
        this.lookLastX = e.clientX;
        this.lookLastY = e.clientY;

        const sens = 0.0046;
        if (this.getAppMode() === 'sortie') {
          this.starship.yaw -= dx * sens;
          this.starship.pitch = THREE.MathUtils.clamp(this.starship.pitch - dy * sens, -0.98, 1.08);
        } else {
          this.explorer.yaw -= dx * sens;
          this.explorer.pitch = THREE.MathUtils.clamp(this.explorer.pitch - dy * sens, -1.32, 1.38);
        }
      });

      const endLook = (e) => {
        if (e.pointerId !== this.lookPointerId) return;
        this.lookPointerId = null;
      };
      this.dom.lookZone.addEventListener('pointerup', endLook);
      this.dom.lookZone.addEventListener('pointercancel', endLook);
    }

    // Action 1: Cooldown Salvo Fire
    if (this.dom.btnFire) {
      this.dom.btnFire.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (this.starship.active && !this.starship.paused) {
          this.starship.salvoRequested = true;
        }
      });
    }

    // Action 2: One-Tap Mining Toggle
    if (this.dom.btnMine) {
      this.dom.btnMine.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (this.starship.active && !this.starship.paused) {
          this.starship.toggleMining();
        }
      });
    }

    // Action 3: Tap Dash + Hold Boost
    if (this.dom.btnBoost) {
      this.dom.btnBoost.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!this.starship.active || this.starship.paused) return;
        try { this.dom.btnBoost.setPointerCapture(e.pointerId); } catch (_) {}
        this.starship.triggerDash();
        this.starship.touchBoost = true;
      });
      const endBoost = (e) => {
        e.stopPropagation();
        this.starship.touchBoost = false;
      };
      this.dom.btnBoost.addEventListener('pointerup', endBoost);
      this.dom.btnBoost.addEventListener('pointercancel', endBoost);
    }

    // Action 4: Sonar Scan
    if (this.dom.btnScan) {
      this.dom.btnScan.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (this.starship.active && !this.starship.paused) {
          this.starship.scanRequested = true;
        }
      });
    }
  }

  syncHud(miningAvailable = false, readyLabel = '就緒', fireLabel = '開砲') {
    if (!this.isTouchDevice || !this.dom.root || this.dom.root.classList.contains('hidden')) return;
    const s = this.starship;

    if (this.dom.btnFire && this.dom.fireCd) {
      const cd = Math.max(0, s.salvoCooldown);
      const ready = cd <= 0.05;
      const pct = ready ? 100 : Math.max(0, Math.min(100, (1 - cd / s.salvoMaxCooldown) * 100));
      this.dom.btnFire.classList.toggle('ready', ready);
      this.dom.btnFire.classList.toggle('cooldown', !ready);
      this.dom.btnFire.style.setProperty('--cd-pct', `${pct.toFixed(0)}%`);
      this.dom.fireCd.textContent = ready ? fireLabel : `${cd.toFixed(1)}s`;
    }

    if (this.dom.btnMine) {
      this.dom.btnMine.classList.toggle('active', s.miningHeld);
      this.dom.btnMine.classList.toggle('in-range', miningAvailable && !s.miningHeld);
    }

    if (this.dom.btnBoost && this.dom.boostCd) {
      const dashReady = s.dashCooldown <= 0.05;
      this.dom.btnBoost.classList.toggle('active', s.isBoosting);
      this.dom.btnBoost.classList.toggle('ready', dashReady);
      this.dom.boostCd.textContent = s.isBoosting ? 'BOOST' : (dashReady ? readyLabel : `${s.dashCooldown.toFixed(1)}s`);
    }

    if (this.dom.btnScan && this.dom.scanCd) {
      const scanReady = s.scanCooldown <= 0.05;
      this.dom.btnScan.classList.toggle('ready', scanReady);
      this.dom.btnScan.classList.toggle('active', s.scanActiveTimer > 0.05);
      this.dom.scanCd.textContent =
        s.scanActiveTimer > 0.05
          ? `${s.scanActiveTimer.toFixed(1)}s`
          : (scanReady ? readyLabel : `${Math.ceil(s.scanCooldown)}s`);
    }
  }
}
