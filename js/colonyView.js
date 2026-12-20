/**
 * GIANTESS ECOLOGY — Evolving Safe-Zone Colony Cityscape Renderer
 * - Seamless tiled dermal skin terrain + proportional deep-space sky (zero stretching or seams)
 * - Colossal upper-half face of Alicia peeking over the distant horizon behind the city,
 *   using her 5 aligned expression assets (`colony_expr_1..5.png`) with smooth random crossfading!
 * - Skyline structures, domes, orbital beams, and shuttle traffic dynamically evolve with Colony Stage (1..4).
 */

export const COLONY_STAGES = [
  { stage: 1, minDev: 0,   code: 'STAGE 01', name: '表皮前哨營地' },
  { stage: 2, minDev: 65,  code: 'STAGE 02', name: '軌道工業基地' },
  { stage: 3, minDev: 140, code: 'STAGE 03', name: '安定區星港城' },
  { stage: 4, minDev: 230, code: 'STAGE 04', name: '共生星港巨構' },
];

export function getColonyStageInfo(dev) {
  let active = COLONY_STAGES[0];
  for (const st of COLONY_STAGES) {
    if (dev >= st.minDev) active = st;
  }
  return active;
}

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export class ColonyCityCanvas {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext('2d') : null;
    this.rafId = null;
    this.running = false;
    this.time = 0;
    this.lastTs = 0;

    this.state = {
      stage: 1,
      dev: 28,
      facilities: { refinery: 1, insurance: 0, extractorTower: 0, inhibitorLab: 0, diplomacyArchive: 0 },
    };

    // Seamless skin & cosmos textures
    this.skinImg = new Image();
    this.skinImg.src = 'assets/sector01_toe_crevice/skin_real_albedo.webp';
    this.skinPattern = null;
    this.skinImg.onload = () => {
      if (this.ctx) {
        this.skinPattern = this.ctx.createPattern(this.skinImg, 'repeat');
      }
    };

    this.skyImg = new Image();
    this.skyImg.src = 'assets/ui/starchart_bg.webp';

    // 5 Aligned Alicia Expression PNGs for Distant Horizon Upper-Face Cameo!
    this.exprImgs = [1, 2, 3, 4, 5].map((idx) => {
      const img = new Image();
      img.src = `assets/characters/colony_expr_${idx}.webp`;
      return img;
    });
    this.exprCurrent = 4; // Start on calm/serene expression
    this.exprNext = 4;
    this.exprFade = 1.0;
    this.exprHoldTimer = 5.5;

    // Dedicated offscreen buffer so upper-half face fades softly into mist with zero hard crop edge
    this._faceCanvas = document.createElement('canvas');
    this._faceCtx = this._faceCanvas.getContext('2d');

    this._initProceduralCity();
  }

  _initProceduralCity() {
    const r = seededRand(88421);
    this.stars = Array.from({ length: 85 }, () => ({
      x: r(),
      y: r() * 0.62,
      sz: 0.6 + r() * 1.25,
      a: 0.25 + r() * 0.7,
      tw: 1.2 + r() * 3.0,
      ph: r() * Math.PI * 2,
    }));

    this.buildings = [];
    for (let i = 0; i < 68; i++) {
      const t = i / 67;
      const x = 0.04 + t * 0.92 + (r() - 0.5) * 0.015;
      const centerWeight = 1 - Math.abs(x - 0.52) * 1.45;
      const tier = centerWeight > 0.62 ? (r() < 0.45 ? 1 : 2)
                 : centerWeight > 0.28 ? (r() < 0.5 ? 2 : 3)
                 : (r() < 0.45 ? 3 : 4);
      this.buildings.push({
        x,
        w: 0.010 + r() * 0.022,
        h: 0.030 + r() * 0.105 * Math.max(0.35, centerWeight + 0.3),
        tier,
        hasSpire: r() < 0.28,
        hasDome: r() < 0.18,
        winSeed: Math.floor(r() * 9999),
        warmLight: r() < 0.68,
      });
    }

    this.shuttles = Array.from({ length: 14 }, (_, i) => ({
      x: r(),
      y: 0.22 + r() * 0.34,
      vx: (r() < 0.5 ? 1 : -1) * (0.014 + r() * 0.024),
      minStage: i < 3 ? 1 : i < 7 ? 2 : i < 11 ? 3 : 4,
      cyan: r() < 0.45,
    }));
  }

  setColonyData({ stage, dev, facilities }) {
    this.state = {
      stage: Math.max(1, Math.min(4, stage || 1)),
      dev: dev || 0,
      facilities: { ...(facilities || {}) },
    };
    if (!this.running && this.ctx) this.renderFrame(0.016);
  }

  start() {
    if (!this.ctx || this.running) return;
    this.running = true;
    this.lastTs = performance.now();
    const tick = (now) => {
      if (!this.running) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTs) / 1000));
      this.lastTs = now;
      this.renderFrame(dt);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stop() {
    this.running = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  _ridgeY(nx, h) {
    const base = h * 0.69;
    return (
      base +
      Math.sin(nx * 5.2 + 0.5) * h * 0.028 +
      Math.sin(nx * 14.5 - 1.1) * h * 0.010 +
      Math.cos(nx * 2.4) * h * 0.020
    );
  }

  _updateExpressionTimer(dt) {
    if (this.exprFade < 1.0) {
      this.exprFade = Math.min(1.0, this.exprFade + dt / 1.35);
      if (this.exprFade >= 1.0) {
        this.exprCurrent = this.exprNext;
      }
      return;
    }
    this.exprHoldTimer -= dt;
    if (this.exprHoldTimer <= 0) {
      let nextIdx = this.exprCurrent;
      while (nextIdx === this.exprCurrent) {
        nextIdx = Math.floor(Math.random() * this.exprImgs.length);
      }
      this.exprNext = nextIdx;
      this.exprFade = 0.0;
      this.exprHoldTimer = 5.0 + Math.random() * 4.0;
    }
  }

  _drawAliciaUpperFaceOnHorizon(ctx, w, h, t) {
    const imgCur = this.exprImgs[this.exprCurrent];
    const imgNxt = this.exprImgs[this.exprNext];
    if (!imgCur || !imgCur.complete || imgCur.naturalWidth === 0) return;

    // Strictly crop ONLY the upper head / upper face (0% .. 30.5% height: horns, bangs, brows, eyes & upper cheeks!)
    // Zero mouth/neck/shoulders/chest ever exposed!
    const srcW = imgCur.naturalWidth;
    const srcH = Math.round(imgCur.naturalHeight * 0.305);

    const drawH = Math.round(h * 0.72);
    const drawW = Math.round(drawH * (srcW / srcH));

    if (this._faceCanvas.width !== drawW || this._faceCanvas.height !== drawH) {
      this._faceCanvas.width = drawW;
      this._faceCanvas.height = drawH;
    }
    const fctx = this._faceCtx;
    fctx.clearRect(0, 0, drawW, drawH);

    // Draw current expression
    fctx.globalCompositeOperation = 'source-over';
    fctx.globalAlpha = 1.0;
    fctx.drawImage(imgCur, 0, 0, srcW, srcH, 0, 0, drawW, drawH);

    // Smooth crossfade to next random expression
    if (this.exprFade < 1.0 && imgNxt && imgNxt.complete && imgNxt.naturalWidth > 0) {
      fctx.globalAlpha = this.exprFade;
      fctx.drawImage(imgNxt, 0, 0, imgNxt.naturalWidth, Math.round(imgNxt.naturalHeight * 0.305), 0, 0, drawW, drawH);
    }

    // Subtle deep-space twilight atmospheric tint so she sits naturally far behind the skyline
    fctx.globalCompositeOperation = 'source-atop';
    fctx.globalAlpha = 0.34;
    fctx.fillStyle = '#1b1d34';
    fctx.fillRect(0, 0, drawW, drawH);

    // Smooth bottom mist mask dissolving her lower cheeks/nose bridge right into the horizon haze!
    fctx.globalCompositeOperation = 'destination-in';
    fctx.globalAlpha = 1.0;
    const maskGrad = fctx.createLinearGradient(0, 0, 0, drawH);
    maskGrad.addColorStop(0.0, 'rgba(0,0,0,1)');
    maskGrad.addColorStop(0.72, 'rgba(0,0,0,0.95)');
    maskGrad.addColorStop(0.90, 'rgba(0,0,0,0.45)');
    maskGrad.addColorStop(1.0, 'rgba(0,0,0,0)');
    fctx.fillStyle = maskGrad;
    fctx.fillRect(0, 0, drawW, drawH);
    fctx.globalCompositeOperation = 'source-over';

    // Gentle colossal breathing sway centered behind the city horizon (eyes clearly above ridge & towers!)
    const swayY = Math.sin(t * 0.45) * h * 0.008;
    const destX = Math.round((w - drawW) * 0.5);
    const destY = Math.round(h * -0.09 + swayY);

    ctx.save();
    ctx.globalAlpha = 0.86;
    ctx.drawImage(this._faceCanvas, destX, destY);
    ctx.restore();
  }

  renderFrame(dt) {
    const canvas = this.canvas;
    const ctx = this.ctx;
    if (!canvas || !ctx) return;

    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const targetW = Math.max(320, Math.round(rect.width * dpr));
    const targetH = Math.max(180, Math.round(rect.height * dpr));
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const w = canvas.width;
    const h = canvas.height;
    this.time += dt;
    const t = this.time;
    const { stage, facilities } = this.state;

    this._updateExpressionTimer(dt);

    // 1. Deep Cosmos Backdrop (Aspect-Preserving Cover Fit — ZERO stretched stars or seams!)
    ctx.fillStyle = '#05070f';
    ctx.fillRect(0, 0, w, h);
    if (this.skyImg.complete && this.skyImg.naturalWidth > 0) {
      const imgRatio = this.skyImg.naturalWidth / this.skyImg.naturalHeight;
      const cvRatio = w / h;
      let dw, dh, dx, dy;
      if (cvRatio > imgRatio) {
        dw = w;
        dh = w / imgRatio;
        dx = 0;
        dy = (h - dh) * 0.35;
      } else {
        dh = h;
        dw = h * imgRatio;
        dx = (w - dw) * 0.5;
        dy = 0;
      }
      ctx.save();
      ctx.globalAlpha = 0.78;
      ctx.drawImage(this.skyImg, dx, dy, dw, dh);
      ctx.restore();
    }

    // Crisp twinkling stars
    for (const st of this.stars) {
      const a = st.a * (0.65 + 0.35 * Math.sin(t * st.tw + st.ph));
      ctx.fillStyle = `rgba(218, 232, 255, ${a.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(st.x * w, st.y * h, st.sz * dpr, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Colossal Upper-Half Face of Alicia Peeking Over Horizon (5 Expressions Randomly Cycling!)
    this._drawAliciaUpperFaceOnHorizon(ctx, w, h, t);

    // Smooth full-canvas atmospheric horizon haze (ZERO hard rectangle cut!)
    const horizGlow = ctx.createLinearGradient(0, 0, 0, h);
    horizGlow.addColorStop(0.0, 'rgba(6, 9, 18, 0.08)');
    horizGlow.addColorStop(0.46, `rgba(48, 42, 68, ${(0.18 + stage * 0.04).toFixed(2)})`);
    horizGlow.addColorStop(0.68, `rgba(110, 78, 76, ${(0.34 + stage * 0.05).toFixed(2)})`);
    horizGlow.addColorStop(1.0, 'rgba(28, 19, 24, 0.92)');
    ctx.fillStyle = horizGlow;
    ctx.fillRect(0, 0, w, h);

    // Full-canvas soft city light bloom (NO clipped sub-rect!)
    const cityHalo = ctx.createRadialGradient(w * 0.52, h * 0.69, w * 0.02, w * 0.52, h * 0.69, w * (0.26 + stage * 0.10));
    cityHalo.addColorStop(0, `rgba(234, 179, 84, ${(0.11 + stage * 0.05).toFixed(2)})`);
    cityHalo.addColorStop(0.55, `rgba(94, 234, 212, ${(0.04 + stage * 0.025).toFixed(2)})`);
    cityHalo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = cityHalo;
    ctx.fillRect(0, 0, w, h);

    // 3. Distant Monumental Skin Mountain Ridge (Sits smoothly in front of Alicia's lower face!)
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let i = 0; i <= 64; i++) {
      const nx = i / 64;
      const fy = h * 0.61 + Math.sin(nx * 4.1 + 1.8) * h * 0.036 + Math.sin(nx * 11.2) * h * 0.012;
      ctx.lineTo(nx * w, fy);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    const farSkinGrad = ctx.createLinearGradient(0, h * 0.56, 0, h * 0.82);
    farSkinGrad.addColorStop(0, '#362933');
    farSkinGrad.addColorStop(1, '#20171f');
    ctx.fillStyle = farSkinGrad;
    ctx.fill();

    // 4. Orbital Extraction Beam Tower Light Pillar
    const towerLv = facilities.extractorTower || 0;
    if (towerLv >= 1 || stage >= 3) {
      const bx = w * 0.67;
      const by = this._ridgeY(0.67, h);
      const beamW = (6 + towerLv * 4 + (stage >= 4 ? 5 : 0)) * dpr;
      const pulse = 0.78 + 0.22 * Math.sin(t * 2.6);
      const beamGrad = ctx.createLinearGradient(bx - beamW * 2.5, 0, bx + beamW * 2.5, 0);
      beamGrad.addColorStop(0, 'rgba(94, 234, 212, 0)');
      beamGrad.addColorStop(0.35, `rgba(94, 234, 212, ${(0.18 * pulse).toFixed(2)})`);
      beamGrad.addColorStop(0.5, `rgba(186, 255, 245, ${(0.55 * pulse).toFixed(2)})`);
      beamGrad.addColorStop(0.65, `rgba(94, 234, 212, ${(0.18 * pulse).toFixed(2)})`);
      beamGrad.addColorStop(1, 'rgba(94, 234, 212, 0)');
      ctx.fillStyle = beamGrad;
      ctx.fillRect(bx - beamW * 2.5, 0, beamW * 5, by);
    }
    if (stage >= 4) {
      const bx2 = w * 0.34;
      const by2 = this._ridgeY(0.34, h);
      const beamW2 = 10 * dpr;
      const beamGrad2 = ctx.createLinearGradient(bx2 - beamW2 * 2, 0, bx2 + beamW2 * 2, 0);
      beamGrad2.addColorStop(0, 'rgba(234, 179, 84, 0)');
      beamGrad2.addColorStop(0.5, 'rgba(246, 214, 140, 0.34)');
      beamGrad2.addColorStop(1, 'rgba(234, 179, 84, 0)');
      ctx.fillStyle = beamGrad2;
      ctx.fillRect(bx2 - beamW2 * 2, 0, beamW2 * 4, by2);
    }

    // 5. Evolving City Skyline Buildings
    const refLv = facilities.refinery || 1;
    const labLv = facilities.inhibitorLab || 0;
    const arcLv = facilities.diplomacyArchive || 0;

    for (const b of this.buildings) {
      if (b.tier > stage) continue;
      const bx = b.x * w;
      const bw = b.w * w;
      const scaleH = 0.65 + stage * 0.15 + (refLv - 1) * 0.05;
      const bh = b.h * h * scaleH;
      const baseY = this._ridgeY(b.x, h) + 6 * dpr;
      const topY = baseY - bh;

      ctx.fillStyle = b.tier === 1 ? '#172030' : (b.tier === 2 ? '#121a28' : '#0f1622');
      ctx.fillRect(bx - bw * 0.5, topY, bw, bh + 18 * dpr);
      ctx.strokeStyle = 'rgba(130, 174, 216, 0.24)';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx - bw * 0.5, topY, bw, bh);

      if (b.hasSpire && stage >= 2) {
        ctx.strokeStyle = 'rgba(164, 212, 240, 0.42)';
        ctx.beginPath();
        ctx.moveTo(bx, topY);
        ctx.lineTo(bx, topY - bh * 0.35);
        ctx.stroke();
        const blink = Math.sin(t * 3.2 + b.winSeed) > 0.2 ? 0.9 : 0.2;
        ctx.fillStyle = b.warmLight ? `rgba(240, 120, 96, ${blink})` : `rgba(94, 234, 212, ${blink})`;
        ctx.fillRect(bx - 1.2 * dpr, topY - bh * 0.35 - 1.2 * dpr, 2.4 * dpr, 2.4 * dpr);
      }

      if ((b.hasDome && stage >= 2) || (labLv >= 1 && b.tier === 1 && (b.winSeed % 3 === 0))) {
        ctx.beginPath();
        ctx.arc(bx, topY, bw * 0.48, Math.PI, 0);
        ctx.fillStyle = 'rgba(94, 234, 212, 0.16)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(94, 234, 212, 0.58)';
        ctx.stroke();
      }

      const cols = Math.max(2, Math.floor(bw / (4.5 * dpr)));
      const rows = Math.max(2, Math.floor(bh / (6.5 * dpr)));
      for (let rIdx = 0; rIdx < rows; rIdx++) {
        for (let cIdx = 0; cIdx < cols; cIdx++) {
          const hash = ((b.winSeed + rIdx * 31 + cIdx * 17) * 2654435761) >>> 24;
          if (hash > 105) continue;
          const wx = bx - bw * 0.36 + (cIdx / Math.max(1, cols - 1)) * bw * 0.72;
          const wy = topY + 4 * dpr + rIdx * 6 * dpr;
          ctx.fillStyle = b.warmLight ? 'rgba(246, 210, 132, 0.78)' : 'rgba(116, 238, 224, 0.76)';
          ctx.fillRect(wx, wy, 2.1 * dpr, 2.2 * dpr);
        }
      }
    }

    if (stage >= 3 || arcLv >= 1) {
      const dx = w * 0.35;
      const dy = this._ridgeY(0.35, h) + 2 * dpr;
      const rad = (24 + stage * 8 + arcLv * 5) * dpr;
      const domeGrad = ctx.createRadialGradient(dx, dy - rad * 0.3, rad * 0.1, dx, dy, rad);
      domeGrad.addColorStop(0, 'rgba(94, 234, 212, 0.24)');
      domeGrad.addColorStop(0.75, 'rgba(94, 234, 212, 0.08)');
      domeGrad.addColorStop(1, 'rgba(94, 234, 212, 0.42)');
      ctx.beginPath();
      ctx.arc(dx, dy, rad, Math.PI, 0);
      ctx.fillStyle = domeGrad;
      ctx.fill();
      ctx.strokeStyle = 'rgba(130, 244, 228, 0.65)';
      ctx.lineWidth = 1.4 * dpr;
      ctx.stroke();
    }

    // 6. Foreground Seamless Tiled Real Skin Terrain (ZERO horizontal stretching or gaps!)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let i = 0; i <= 80; i++) {
      const nx = i / 80;
      ctx.lineTo(nx * w, this._ridgeY(nx, h));
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.clip();

    if (!this.skinPattern && this.skinImg.complete && this.skinImg.naturalWidth > 0) {
      this.skinPattern = ctx.createPattern(this.skinImg, 'repeat');
    }
    if (this.skinPattern) {
      ctx.save();
      const patScale = 0.42 * dpr;
      ctx.scale(patScale, patScale * 0.78);
      ctx.fillStyle = this.skinPattern;
      ctx.fillRect(0, 0, w / patScale, h / (patScale * 0.78));
      ctx.restore();

      const skinTint = ctx.createLinearGradient(0, h * 0.60, 0, h);
      skinTint.addColorStop(0, 'rgba(54, 38, 46, 0.54)');
      skinTint.addColorStop(0.55, 'rgba(38, 26, 33, 0.66)');
      skinTint.addColorStop(1, 'rgba(12, 10, 16, 0.90)');
      ctx.fillStyle = skinTint;
      ctx.fillRect(0, 0, w, h);
    } else {
      const fallbackSkin = ctx.createLinearGradient(0, h * 0.62, 0, h);
      fallbackSkin.addColorStop(0, '#5a434a');
      fallbackSkin.addColorStop(1, '#1a131a');
      ctx.fillStyle = fallbackSkin;
      ctx.fillRect(0, 0, w, h);
    }

    // Ground city light network across the dermal ridges
    const lightNodes = 14 + stage * 22 + refLv * 6;
    const lr = seededRand(4419);
    for (let i = 0; i < lightNodes; i++) {
      const lx = (0.08 + lr() * 0.84) * w;
      const lyBase = this._ridgeY(lx / w, h);
      const ly = lyBase + (6 + lr() * 0.22 * h);
      const isCyan = lr() < 0.32;
      ctx.fillStyle = isCyan ? 'rgba(94, 234, 212, 0.65)' : 'rgba(246, 200, 112, 0.72)';
      ctx.fillRect(lx, ly, (1.8 + lr() * 2.4) * dpr, 1.8 * dpr);
    }
    ctx.restore();

    // Soft crest rim highlight
    ctx.beginPath();
    for (let i = 0; i <= 80; i++) {
      const nx = i / 80;
      const py = this._ridgeY(nx, h);
      if (i === 0) ctx.moveTo(nx * w, py);
      else ctx.lineTo(nx * w, py);
    }
    ctx.strokeStyle = 'rgba(226, 178, 166, 0.24)';
    ctx.lineWidth = 1.2 * dpr;
    ctx.stroke();

    // 7. Animated Shuttles in Sky
    const insLv = facilities.insurance || 0;
    for (const sh of this.shuttles) {
      if (sh.minStage > stage && !(insLv >= 1 && sh.minStage === 2)) continue;
      sh.x += sh.vx * dt;
      if (sh.x > 1.06) sh.x = -0.06;
      if (sh.x < -0.06) sh.x = 1.06;
      const sx = sh.x * w;
      const sy = sh.y * h + Math.sin(t * 1.4 + sh.x * 10) * 3 * dpr;
      const trailLen = (sh.vx > 0 ? -16 : 16) * dpr;
      const trGrad = ctx.createLinearGradient(sx, sy, sx + trailLen, sy);
      trGrad.addColorStop(0, sh.cyan ? 'rgba(94, 234, 212, 0.85)' : 'rgba(246, 206, 122, 0.85)');
      trGrad.addColorStop(1, 'rgba(94, 234, 212, 0)');
      ctx.strokeStyle = trGrad;
      ctx.lineWidth = 1.5 * dpr;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + trailLen, sy);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(sx - 1 * dpr, sy - 1 * dpr, 2 * dpr, 2 * dpr);
    }
  }
}
