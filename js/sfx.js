/**
 * Heavy-Industrial Real Audio & Dual-BGM Engine:
 * - BGM Crossfader:
 *     'hangar' / 'scenic' -> assets/audio/bgm_hangar.mp3 (Gravity's Long Release)
 *     'sortie'            -> assets/audio/bgm_sortie.mp3 (The Colossal Threshold)
 * - Real Sampled WAV SFX (`assets/audio/sfx_*.wav`) via Web Audio API:
 *     - Continuous speed/boost-modulated Engine Thruster Loop (01_engine_thruster_loop.wav)
 *     - Continuous Thermal Mining Beam Arc Loop (02_mining_beam_arc.wav)
 *     - Gravity Ceiling / Emergency / Acid Alarm (03_gravity_ceiling_alarm.wav)
 *     - Severance Extraction Beam / Warp / Salvo (04_severance_beam_extract.wav)
 *     - Pulse Autocannon Fire (05_pulse_cannon_fire.wav)
 *     - Heavy Metallic Hull Impact / Hit / Deep Explosion (06_hull_impact_hit.wav)
 *     - Tactile Mechanical UI Click (07_ui_mechanical_click.wav)
 */

const SFX_URLS = {
  engineLoop:  './assets/audio/sfx_engine_loop.wav',
  miningArc:   './assets/audio/sfx_mining_arc.wav',
  alarm:       './assets/audio/sfx_alarm.wav',
  extractBeam: './assets/audio/sfx_extract_beam.wav',
  cannon:      './assets/audio/sfx_cannon.wav',
  hullHit:     './assets/audio/sfx_hull_hit.wav',
  uiClick:     './assets/audio/sfx_ui_click.wav',
};

const BGM_URLS = {
  hangar:     './assets/audio/bgm_hangar.mp3',
  sortie:     './assets/audio/bgm_sortie.mp3?v=2',
  darkForest: './assets/audio/bgm_dark_forest.mp3',
};

export class ExtractionAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.muted = false;
    this.sfxVolume = 1.0;
    this.unlocked = false;

    this.buffers = new Map();
    this._loadingStarted = false;

    this.lastAcidAt = 0;
    this.lastAlarmAt = 0;
    this.lastMineAt = 0;
    this.lastCannonAt = 0;

    // Continuous Engine Loop nodes
    this._engineSrc = null;
    this._engineGain = null;
    this._engineFilter = null;
    this._engineCurGain = 0;
    this._engineCurRate = 0.9;

    // Continuous Mining Beam Arc Loop nodes
    this._miningSrc = null;
    this._miningGain = null;
    this._miningWanted = false;
    this._miningTier = 1;

    // Dual-Track BGM HTMLAudio crossfader (fetched into local blob: URLs so
    // looping & seeking are 100% seamless even on 200-only loopback servers)
    this.bgmTargetVolume = 0.34;
    this.activeBgmKey = 'hangar';
    this.bgmTracks = {};
    for (const [key, url] of Object.entries(BGM_URLS)) {
      const a = new Audio();
      a.loop = true;
      a.volume = 0;
      const entry = { audio: a, currentVol: 0, ready: false, playPending: false };
      this.bgmTracks[key] = entry;
      fetch(url)
        .then((r) => (r.ok ? r.blob() : null))
        .then((blob) => {
          if (!blob) return;
          a.src = URL.createObjectURL(blob);
          entry.ready = true;
          // Attempt immediate autoplay as soon as the active BGM loads (succeeds instantly in standalone EXE
          // with --autoplay-policy=no-user-gesture-required; falls back gracefully to first click in browsers!)
          if (!this.muted && this.activeBgmKey === key) {
            this._tryPlayBgm(entry);
          }
        })
        .catch(() => {});
    }

    // Unlock audio cleanly on first user pointer or keyboard gesture
    const onFirstGesture = () => {
      this.unlock();
      window.removeEventListener('pointerdown', onFirstGesture, true);
      window.removeEventListener('keydown', onFirstGesture, true);
    };
    window.addEventListener('pointerdown', onFirstGesture, true);
    window.addEventListener('keydown', onFirstGesture, true);
  }

  unlock() {
    this.unlocked = true;
    this._ensure();
    this._startBgmPlayback();
  }

  _ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0.0 : this.sfxVolume;
      this.masterGain.connect(this.ctx.destination);
      this._preloadAllBuffers();
    }
    if (this.ctx.state === 'suspended' && !this.muted) {
      this.ctx.resume().catch(() => {});
    }
    return this.muted ? null : this.ctx;
  }

  _preloadAllBuffers() {
    if (this._loadingStarted || !this.ctx) return;
    this._loadingStarted = true;
    for (const [key, url] of Object.entries(SFX_URLS)) {
      fetch(url)
        .then((r) => (r.ok ? r.arrayBuffer() : null))
        .then((arr) => (arr && this.ctx ? this.ctx.decodeAudioData(arr) : null))
        .then((buf) => {
          if (buf) this.buffers.set(key, buf);
        })
        .catch(() => {});
    }
  }

  _tryPlayBgm(entry) {
    if (!entry || !entry.ready || !entry.audio.paused || entry.playPending) return;
    entry.playPending = true;
    try {
      const p = entry.audio.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          this.unlocked = true;
          this._ensure();
        }).catch(() => {}).finally(() => {
          entry.playPending = false;
        });
      } else {
        this.unlocked = true;
        this._ensure();
        entry.playPending = false;
      }
    } catch {
      entry.playPending = false;
    }
  }

  _startBgmPlayback() {
    if (this.muted || this.bgmSuspended || !this.unlocked) return;
    this._tryPlayBgm(this.bgmTracks[this.activeBgmKey]);
  }

  setBgmSuspended(suspended) {
    this.bgmSuspended = Boolean(suspended);
    if (this.bgmSuspended) {
      for (const entry of Object.values(this.bgmTracks)) {
        entry.audio.pause();
        entry.currentVol = 0;
        entry.audio.volume = 0;
      }
    } else if (!this.muted && this.unlocked) {
      this._startBgmPlayback();
    }
  }

  setBgmTrack(trackKey) {
    const target = this.bgmTracks[trackKey] ? trackKey : 'hangar';
    if (this.activeBgmKey === target) {
      this._startBgmPlayback();
      return;
    }
    this.activeBgmKey = target;
    if (!this.muted && this.unlocked) {
      this._tryPlayBgm(this.bgmTracks[target]);
    }
  }

  setBgmVolume(v) {
    this.bgmTargetVolume = Math.max(0, Math.min(1, Number(v) || 0));
  }

  setSfxVolume(v) {
    this.sfxVolume = Math.max(0, Math.min(1, Number(v) || 0));
    if (this.masterGain && this.ctx && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.sfxVolume, this.ctx.currentTime, 0.03);
    }
  }

  setMuted(m) {
    this.muted = Boolean(m);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0.0 : this.sfxVolume, this.ctx.currentTime, 0.04);
    }
    for (const entry of Object.values(this.bgmTracks)) {
      if (this.muted) {
        entry.audio.pause();
        entry.currentVol = 0;
        entry.audio.volume = 0;
      }
    }
    if (!this.muted && this.unlocked) {
      this._startBgmPlayback();
    }
  }

  /**
   * Called each animation frame to smoothly crossfade BGM tracks.
   */
  update(dt) {
    const cdt = Math.min(dt || 0.016, 0.05);
    if (this.muted || this.bgmSuspended || !this.unlocked) return;

    for (const [key, entry] of Object.entries(this.bgmTracks)) {
      if (!entry.ready) continue;
      const wantVol = key === this.activeBgmKey ? this.bgmTargetVolume : 0.0;
      if (wantVol > 0.001 && entry.audio.paused) {
        this._tryPlayBgm(entry);
      }
      const rate = wantVol > entry.currentVol ? 1.8 : 2.6;
      entry.currentVol += (wantVol - entry.currentVol) * (1.0 - Math.exp(-rate * cdt));
      if (entry.currentVol < 0.002 && wantVol === 0) {
        entry.currentVol = 0;
        entry.audio.volume = 0;
        if (!entry.audio.paused) entry.audio.pause();
      } else {
        entry.audio.volume = Math.max(0, Math.min(1, entry.currentVol));
      }
    }
  }

  /**
   * Continuously modulates the real industrial thruster loop (`01_engine_thruster_loop.wav`)
   * with flight speed and RMB Reactor Boost!
   */
  updateEngineHum(active, speedNorm = 0, isBoosting = false, dt = 0.016) {
    const ctx = this._ensure();
    if (!ctx || !active) {
      if (this._engineGain && this.ctx) {
        this._engineGain.gain.setTargetAtTime(0.0, this.ctx.currentTime, 0.09);
      }
      this._engineCurGain = 0;
      return;
    }

    const buf = this.buffers.get('engineLoop');
    if (!buf) return;

    if (!this._engineSrc) {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 620;

      const gain = ctx.createGain();
      gain.gain.value = 0.0;

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      src.start();

      this._engineSrc = src;
      this._engineFilter = filter;
      this._engineGain = gain;
    }

    const clampedSpeed = Math.max(0, Math.min(1.2, speedNorm));
    const targetGain = isBoosting ? 0.22 : (0.065 + clampedSpeed * 0.095);
    const targetRate = isBoosting ? 1.24 : (0.86 + clampedSpeed * 0.22);
    const targetFreq = isBoosting ? 1450 : (460 + clampedSpeed * 420);

    const k = 1.0 - Math.exp(-6.0 * Math.min(dt, 0.05));
    this._engineCurGain += (targetGain - this._engineCurGain) * k;
    this._engineCurRate += (targetRate - this._engineCurRate) * k;

    const now = ctx.currentTime;
    this._engineGain.gain.setTargetAtTime(this._engineCurGain, now, 0.05);
    this._engineSrc.playbackRate.setTargetAtTime(this._engineCurRate, now, 0.06);
    this._engineFilter.frequency.setTargetAtTime(targetFreq, now, 0.08);
  }

  /**
   * Continuous Thermal Mining Beam Arc loop (`02_mining_beam_arc.wav`) while harvesting nodes!
   */
  setMiningActive(active, tier = 1) {
    this._miningWanted = Boolean(active);
    this._miningTier = tier;
    const ctx = this._ensure();
    if (!ctx || !this._miningWanted) {
      if (this._miningGain && this.ctx) {
        this._miningGain.gain.setTargetAtTime(0.0, this.ctx.currentTime, 0.06);
      }
      return;
    }

    const buf = this.buffers.get('miningArc');
    if (!buf) return;

    if (!this._miningSrc) {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const gain = ctx.createGain();
      gain.gain.value = 0.0;
      src.connect(gain);
      gain.connect(this.masterGain);
      src.start();
      this._miningSrc = src;
      this._miningGain = gain;
    }

    const rate = tier === 3 ? 0.84 : (tier === 2 ? 1.12 : 1.0);
    const now = ctx.currentTime;
    this._miningSrc.playbackRate.setTargetAtTime(rate, now, 0.06);
    this._miningGain.gain.setTargetAtTime(0.24, now, 0.05);
  }

  _playSample(key, { gain = 0.25, rate = 1.0, rateJitter = 0.0, maxDur = null, lowpassHz = null } = {}) {
    const ctx = this._ensure();
    if (!ctx) return false;
    const buf = this.buffers.get(key);
    if (!buf) return false;

    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const finalRate = Math.max(0.25, rate + (Math.random() - 0.5) * 2.0 * rateJitter);
    src.playbackRate.setValueAtTime(finalRate, now);

    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, now);
    if (maxDur && maxDur > 0.05) {
      g.gain.setValueAtTime(gain, now + maxDur * 0.65);
      g.gain.exponentialRampToValueAtTime(0.001, now + maxDur);
    }

    if (lowpassHz) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(lowpassHz, now);
      src.connect(f);
      f.connect(g);
    } else {
      src.connect(g);
    }
    g.connect(this.masterGain);
    src.start(now);
    if (maxDur) src.stop(now + maxDur + 0.03);
    return true;
  }

  playUiClick(pitch = 1.0) {
    this._playSample('uiClick', { gain: 0.24, rate: pitch, rateJitter: 0.03 });
  }

  playLaser(isEnemy = false) {
    const ctx = this._ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (!isEnemy && now - this.lastCannonAt < 0.06) return;
    if (!isEnemy) this.lastCannonAt = now;

    if (
      this._playSample('cannon', {
        gain: isEnemy ? 0.12 : 0.24,
        rate: isEnemy ? 0.78 : 1.0,
        rateJitter: 0.05,
        lowpassHz: isEnemy ? 1600 : null,
      })
    ) {
      return;
    }
  }

  playHit(shielded = false) {
    this._playSample('hullHit', {
      gain: shielded ? 0.20 : 0.30,
      rate: shielded ? 1.26 : 0.96,
      rateJitter: 0.06,
    });
  }

  playCritHit() {
    this._playSample('hullHit', {
      gain: 0.32,
      rate: 1.36,
      rateJitter: 0.04,
    });
  }

  playExplosion(big = false) {
    // Deep heavy industrial hull-rupture blast using pitched hullHit + warm low-end punch
    this._playSample('hullHit', {
      gain: big ? 0.44 : 0.30,
      rate: big ? 0.44 : 0.64,
      rateJitter: 0.04,
      lowpassHz: big ? 680 : 1150,
    });
    if (big) {
      this._playSample('extractBeam', {
        gain: 0.22,
        rate: 0.55,
        maxDur: 0.75,
        lowpassHz: 520,
      });
    }
  }

  playMiningTick(tier = 1) {
    // Handled smoothly by continuous `setMiningActive(true, tier)`; keeps API compatibility
    this.setMiningActive(true, tier);
  }

  playPickup(tier = 1) {
    const baseRate = tier >= 3 ? 1.32 : (tier === 2 ? 1.18 : 1.06);
    this._playSample('uiClick', { gain: 0.22, rate: baseRate, rateJitter: 0.02 });
    const ctx = this._ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = tier >= 3 ? [587, 880, 1175] : (tier === 2 ? [523, 784] : [440, 660]);
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t0 = now + idx * 0.05;
      osc.frequency.setValueAtTime(f, t0);
      gain.gain.setValueAtTime(0.055, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.13);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t0);
      osc.stop(t0 + 0.14);
    });
  }

  playAcidWarn() {
    const ctx = this._ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastAcidAt < 1.35) return;
    this.lastAcidAt = now;
    this._playSample('alarm', { gain: 0.16, rate: 1.18, maxDur: 0.65 });
  }

  playAlert(urgent = false) {
    const ctx = this._ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastAlarmAt < 1.2) return;
    this.lastAlarmAt = now;
    this._playSample('alarm', {
      gain: urgent ? 0.34 : 0.22,
      rate: urgent ? 1.06 : 0.92,
      maxDur: urgent ? 1.6 : 1.0,
    });
  }

  playWarpSuccess() {
    this._playSample('extractBeam', { gain: 0.38, rate: 1.0 });
  }

  playUpgrade() {
    this._playSample('uiClick', { gain: 0.28, rate: 1.10 });
    const ctx = this._ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    [440, 659, 880].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t0 = now + 0.04 + idx * 0.05;
      osc.frequency.setValueAtTime(f, t0);
      gain.gain.setValueAtTime(0.055, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.20);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t0);
      osc.stop(t0 + 0.22);
    });
  }

  playMissileSalvo() {
    this._playSample('extractBeam', { gain: 0.24, rate: 1.42, maxDur: 0.42 });
    this._playSample('cannon', { gain: 0.22, rate: 0.74 });
  }

  playCommsChime() {
    this._playSample('uiClick', { gain: 0.10, rate: 1.38 });
  }

  playSonarScan() {
    this._playSample('extractBeam', { gain: 0.18, rate: 0.72, maxDur: 0.58, lowpassHz: 1100 });
    const ctx = this._ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    [
      { freq: 520, end: 860, delay: 0.0, dur: 0.52, vol: 0.085 },
      { freq: 1040, end: 960, delay: 0.08, dur: 0.38, vol: 0.04 },
    ].forEach((n) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t0 = now + n.delay;
      osc.frequency.setValueAtTime(n.freq, t0);
      osc.frequency.exponentialRampToValueAtTime(n.end, t0 + n.dur);
      gain.gain.setValueAtTime(n.vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.0008, t0 + n.dur);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t0);
      osc.stop(t0 + n.dur + 0.02);
    });
  }
}
