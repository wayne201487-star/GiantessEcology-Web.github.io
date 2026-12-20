/**
 * Alicia Live2D WebGL2 Engine v2 — Hybrid Continuous Skinned Mesh + Multi-Layer ArtMesh
 * -------------------------------------------------------------------------------------
 * Mode 1 ("skinned_mesh"): Keeps intact character artwork 100% whole with ZERO cracks
 *   or fragmented body parts! Deforms a dense 56x72 / 76x46 continuous triangle mesh
 *   driven by smooth C2-blurred anatomical weight maps (Head, Front/Side/Back Hair,
 *   Horns Z-depth, Chest Breathing/Bounce, Limbs, Foreground Parallax, Cosmic Nebula).
 *   All expressions, blinks, lip-sync, blush, and cosmic eye glow render on the EXACT
 *   same deformed mesh for 100% pixel-locked alignment.
 * Mode 2 ("layered"): Renders genuine hand-painted multi-layer Live2D packs (e.g., the
 *   official 18-layer fullbody pack) with joint-safe pivots and per-part meshes.
 */

const VERT_SRC = `#version 300 es
precision highp float;
layout(location = 0) in vec2 aPos;
layout(location = 1) in vec2 aUv;

uniform vec2 uCanvasSize;
uniform vec2 uViewportSize;
uniform vec2 uViewOffset;
uniform float uViewScale;

out vec2 vUv;

void main() {
  vUv = aUv;
  vec2 centered = (aPos - uCanvasSize * 0.5) * uViewScale + uViewOffset;
  vec2 ndc = vec2(
    centered.x / (uViewportSize.x * 0.5),
    -centered.y / (uViewportSize.y * 0.5)
  );
  gl_Position = vec4(ndc, 0.0, 1.0);
}
`;

const FRAG_SRC = `#version 300 es
precision highp float;
in vec2 vUv;

uniform sampler2D uTex;
uniform sampler2D uCosmicTex;
uniform float uOpacity;
uniform int uMode;        // 0 = normal, 1 = additive glow, 2 = cosmic shimmer standalone, 3 = wireframe, 4 = base + inline cosmic starlight, 5 = weight map debug
uniform float uTime;
uniform float uCosmicFlow;
uniform vec4 uWireColor;

out vec4 outColor;

float hash21(vec2 p) {
  p = fract(p * vec2(234.34, 435.345));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}

float noise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

vec3 computeCosmicShimmer(vec2 uv, float mask) {
  vec2 grid1 = uv * 30.0 + vec2(uTime * 0.014, -uTime * 0.011);
  vec2 id1 = floor(grid1);
  vec2 gv1 = fract(grid1) - 0.5;
  float rnd1 = hash21(id1);
  float star1 = 0.0;
  if (rnd1 > 0.78) {
    vec2 jit = vec2(hash21(id1 + 11.7), hash21(id1 + 29.3)) - 0.5;
    float d = length(gv1 - jit * 0.55);
    float tw = 0.42 + 0.58 * sin(uTime * (2.1 + rnd1 * 4.4) + rnd1 * 62.0);
    star1 = exp(-d * d * 88.0) * tw * smoothstep(0.78, 0.98, rnd1);
  }

  vec2 grid2 = uv * 60.0 + vec2(-uTime * 0.01, uTime * 0.016);
  vec2 id2 = floor(grid2);
  vec2 gv2 = fract(grid2) - 0.5;
  float rnd2 = hash21(id2 + 71.1);
  float star2 = 0.0;
  if (rnd2 > 0.84) {
    vec2 jit = vec2(hash21(id2 + 3.1), hash21(id2 + 19.7)) - 0.5;
    float d = length(gv2 - jit * 0.55);
    float tw = 0.35 + 0.65 * sin(uTime * (3.0 + rnd2 * 5.0) + rnd2 * 40.0);
    star2 = exp(-d * d * 112.0) * tw * 0.85;
  }

  float n1 = noise2(uv * 5.5 + vec2(uTime * 0.075, -uTime * 0.045));
  float n2 = noise2(uv * 10.0 - vec2(uTime * 0.055, uTime * 0.065));
  float wisp = smoothstep(0.34, 0.88, n1 * 0.6 + n2 * 0.4);
  vec3 nebulaCol = mix(vec3(0.42, 0.22, 0.92), vec3(0.24, 0.62, 1.0), n2) * wisp * 0.22;
  vec3 starCol = mix(vec3(0.84, 0.92, 1.0), vec3(0.96, 0.78, 1.0), rnd1) * (star1 * 1.15 + star2 * 0.88);
  return (nebulaCol + starCol) * mask;
}

void main() {
  if (uMode == 3) {
    outColor = uWireColor;
    return;
  }

  vec4 c = texture(uTex, vUv);

  if (uMode == 5) {
    // Weight map heatmap visualization
    float a = c.a;
    if (a < 0.05) discard;
    vec3 wcol = texture(uCosmicTex, vUv).rgb;
    outColor = vec4(wcol * 0.65 * a, 0.55 * a);
    return;
  }

  if (uMode == 2) {
    float mask = c.r * c.a * uOpacity * uCosmicFlow;
    if (mask < 0.01) discard;
    outColor = vec4(computeCosmicShimmer(vUv, mask), 0.0);
    return;
  }

  float a = c.a * uOpacity;
  if (a < 0.002) discard;

  if (uMode == 1) {
    outColor = vec4(c.rgb * uOpacity, 0.0);
  } else if (uMode == 4) {
    // Intact base texture + pixel-locked inline cosmic starlight shimmer!
    float cosmicMask = texture(uCosmicTex, vUv).g * uCosmicFlow * a;
    vec3 col = c.rgb * uOpacity + computeCosmicShimmer(vUv, cosmicMask) * a;
    outColor = vec4(col, a);
  } else {
    outColor = vec4(c.rgb * uOpacity, a);
  }
}
`;

export const DEFAULT_PARAMS = {
  ParamAngleX: 0,
  ParamAngleY: 0,
  ParamAngleZ: 0,
  ParamBodyAngleX: 0,
  ParamBodyAngleY: 0,
  ParamBodyAngleZ: 0,
  ParamBreath: 0.5,
  ParamEyeLOpen: 1,
  ParamEyeROpen: 1,
  ParamEyeBallX: 0,
  ParamEyeBallY: 0,
  ParamBrowLY: 0,
  ParamBrowRY: 0,
  ParamMouthOpenY: 0,
  ParamMouthSmile: 0,
  ParamBlush: 0,
  ParamEyeGlow: 0,
  ParamCosmicFlow: 0.85,
  ParamHairFront: 0,
  ParamHairSide: 0,
  ParamHairBack: 0,
  ParamBustY: 0,
  ParamBustX: 0,
};

function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
function lerp(a, b, t) { return a + (b - a) * t; }
function smoothstep(e0, e1, x) {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

class SpringDamper {
  constructor(stiffness = 28, damping = 5.2, limit = 1.4) {
    this.x = 0; this.v = 0;
    this.stiffness = stiffness; this.damping = damping; this.limit = limit;
  }
  step(target, impulse, dt) {
    const sub = Math.min(dt, 0.05);
    const acc = (target - this.x) * this.stiffness - this.v * this.damping + impulse;
    this.v += acc * sub;
    this.x += this.v * sub;
    this.x = clamp(this.x, -this.limit, this.limit);
    return this.x;
  }
}

export class AliciaLive2DPlayer {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.options = options;
    this.gl = canvas.getContext('webgl2', {
      alpha: true, premultipliedAlpha: true, antialias: true, preserveDrawingBuffer: true,
    });
    if (!this.gl) throw new Error('WebGL2 is required');

    this._initGL();
    this.model = null;
    this.modelMode = 'skinned_mesh';
    this.skinned = null;
    this.layers = [];
    this.exprTextures = new Map();
    this.activeExpressionId = null;
    this.prevExpressionId = null;
    this.exprBlend = 1.0;

    this.params = { ...DEFAULT_PARAMS };
    this.manualOverrides = {};
    this.targetPointer = { x: 0, y: 0 };
    this.smoothPointer = { x: 0, y: 0 };

    this.zoom = 1.0;
    this.panX = 0;
    this.panY = 0;

    this.autoBreathe = true;
    this.autoBlink = true;
    this.autoTrack = true;
    this.autoIdle = true;
    this.physicsEnabled = true;
    this.windStrength = 0.38;
    this.debugWireframe = false;
    this.debugWeightMap = null; // null | 'a' | 'b' | 'c'
    this.isolatedLayerId = null;

    this.springs = {
      hairFront: new SpringDamper(32, 5.4, 1.5),
      hairSide:  new SpringDamper(22, 4.0, 1.6),
      hairBack:  new SpringDamper(14, 2.9, 1.8),
      bustY:     new SpringDamper(36, 4.6, 1.2),
      bustX:     new SpringDamper(28, 4.4, 1.2),
    };
    this.prevAngleX = 0; this.prevAngleY = 0; this.prevAngleZ = 0; this.prevBreath = 0.5;
    this.blinkTimer = 2.6; this.blinkPhase = 0; this.blinkValue = 1.0;
    this.activeMotion = null; this.motionTime = 0;
    this.speechState = null;
    this.pokeImpulse = { x: 0, y: 0, decay: 0 };

    this.time = 0; this.lastTs = 0; this.running = false; this._rafId = null;
    this.fps = 60; this._fpsFrames = 0; this._fpsAccum = 0;
  }

  _initGL() {
    const gl = this.gl;
    const compile = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
      return sh;
    };
    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT_SRC));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG_SRC));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    this.program = prog;
    this.loc = {
      uCanvasSize:   gl.getUniformLocation(prog, 'uCanvasSize'),
      uViewportSize: gl.getUniformLocation(prog, 'uViewportSize'),
      uViewOffset:   gl.getUniformLocation(prog, 'uViewOffset'),
      uViewScale:    gl.getUniformLocation(prog, 'uViewScale'),
      uTex:          gl.getUniformLocation(prog, 'uTex'),
      uCosmicTex:    gl.getUniformLocation(prog, 'uCosmicTex'),
      uOpacity:      gl.getUniformLocation(prog, 'uOpacity'),
      uMode:         gl.getUniformLocation(prog, 'uMode'),
      uTime:         gl.getUniformLocation(prog, 'uTime'),
      uCosmicFlow:   gl.getUniformLocation(prog, 'uCosmicFlow'),
      uWireColor:    gl.getUniformLocation(prog, 'uWireColor'),
    };
    gl.enable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
  }

  async _loadImage(url) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`Failed to load image: ${url}`));
      img.src = url;
    });
  }

  _uploadTexture(source) {
    const gl = this.gl;
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.generateMipmap(gl.TEXTURE_2D);
    return tex;
  }

  _uploadCroppedTexture(img, bbox) {
    const pad = 4;
    const sx = Math.max(0, bbox.x - pad);
    const sy = Math.max(0, bbox.y - pad);
    const sw = Math.min(img.width - sx, bbox.w + pad * 2);
    const sh = Math.min(img.height - sy, bbox.h + pad * 2);
    const off = document.createElement('canvas');
    off.width = Math.max(2, sw); off.height = Math.max(2, sh);
    const ctx = off.getContext('2d');
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
    return { tex: this._uploadTexture(off), crop: { x: sx, y: sy, w: sw, h: sh } };
  }

  _sampleImagePixels(img) {
    const c = document.createElement('canvas');
    c.width = img.width; c.height = img.height;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0);
    return { w: img.width, h: img.height, data: ctx.getImageData(0, 0, img.width, img.height).data };
  }

  _buildMesh(crop, cols, rows) {
    const gl = this.gl;
    const vCount = (cols + 1) * (rows + 1);
    const basePos = new Float32Array(vCount * 2);
    const defPos  = new Float32Array(vCount * 2);
    const uvs     = new Float32Array(vCount * 2);

    let ptr = 0;
    for (let r = 0; r <= rows; r++) {
      const v = r / rows;
      const y = crop.y + v * crop.h;
      for (let c = 0; c <= cols; c++) {
        const u = c / cols;
        const x = crop.x + u * crop.w;
        basePos[ptr] = x; basePos[ptr + 1] = y;
        defPos[ptr]  = x; defPos[ptr + 1]  = y;
        uvs[ptr]     = u; uvs[ptr + 1]     = v;
        ptr += 2;
      }
    }

    const triIndices = [];
    const wireIndices = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i0 = r * (cols + 1) + c;
        const i1 = i0 + 1;
        const i2 = i0 + (cols + 1);
        const i3 = i2 + 1;
        triIndices.push(i0, i2, i1, i1, i2, i3);
        wireIndices.push(i0, i1, i0, i2);
        if (c === cols - 1) wireIndices.push(i1, i3);
        if (r === rows - 1) wireIndices.push(i2, i3);
      }
    }

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const posBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, defPos, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const uvBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
    gl.bufferData(gl.ARRAY_BUFFER, uvs, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0);

    const idxBuf = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(triIndices), gl.STATIC_DRAW);

    const wireBuf = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, wireBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(wireIndices), gl.STATIC_DRAW);
    gl.bindVertexArray(null);

    return { vao, posBuf, uvBuf, idxBuf, wireBuf, basePos, defPos, uvs, vCount, triCount: triIndices.length, wireCount: wireIndices.length, cols, rows };
  }

  _disposeMesh(m) {
    if (!m) return;
    const gl = this.gl;
    gl.deleteVertexArray(m.vao);
    gl.deleteBuffer(m.posBuf);
    gl.deleteBuffer(m.uvBuf);
    gl.deleteBuffer(m.idxBuf);
    gl.deleteBuffer(m.wireBuf);
  }

  _disposeModel() {
    const gl = this.gl;
    if (this.skinned) {
      if (this.skinned.baseTex) gl.deleteTexture(this.skinned.baseTex);
      if (this.skinned.wTexA) gl.deleteTexture(this.skinned.wTexA);
      if (this.skinned.wTexB) gl.deleteTexture(this.skinned.wTexB);
      if (this.skinned.wTexC) gl.deleteTexture(this.skinned.wTexC);
      for (const ov of this.skinned.overlays) if (ov.tex) gl.deleteTexture(ov.tex);
      this._disposeMesh(this.skinned.mesh);
      this.skinned = null;
    }
    for (const l of this.layers) {
      if (l.tex) gl.deleteTexture(l.tex);
      this._disposeMesh(l.mesh);
    }
    for (const entry of this.exprTextures.values()) {
      if (entry.tex) gl.deleteTexture(entry.tex);
    }
    this.layers = [];
    this.exprTextures.clear();
  }

  async loadModel(rigUrl) {
    const res = await fetch(rigUrl);
    if (!res.ok) throw new Error(`Cannot load Live2D rig: ${rigUrl}`);
    const rig = await res.json();
    const baseUrl = rigUrl.substring(0, rigUrl.lastIndexOf('/') + 1);

    this._disposeModel();
    this.model = rig;
    this.modelMode = rig.mode || 'layered';
    this.manualOverrides = {};
    this.isolatedLayerId = null;
    this.debugWeightMap = null;
    this.zoom = rig.defaultView?.zoom ?? 1.0;
    this.panX = rig.defaultView?.panX ?? 0;
    this.panY = rig.defaultView?.panY ?? 0;

    if (this.modelMode === 'skinned_mesh') {
      await this._loadSkinnedModel(rig, baseUrl);
    } else {
      await this._loadLayeredModel(rig, baseUrl);
    }

    Object.values(this.springs).forEach((s) => { s.x = 0; s.v = 0; });
    if (this.options.onModelLoaded) this.options.onModelLoaded(rig);
    return rig;
  }

  async _loadSkinnedModel(rig, baseUrl) {
    const [baseImg, imgA, imgB, imgC] = await Promise.all([
      this._loadImage(baseUrl + rig.baseFile),
      this._loadImage(baseUrl + rig.weights.a),
      this._loadImage(baseUrl + rig.weights.b),
      this._loadImage(baseUrl + rig.weights.c),
    ]);

    const cols = rig.meshGrid ? rig.meshGrid[0] : 56;
    const rows = rig.meshGrid ? rig.meshGrid[1] : 72;
    const mesh = this._buildMesh({ x: 0, y: 0, w: rig.canvasWidth, h: rig.canvasHeight }, cols, rows);

    // Sample smooth C2 weight maps directly onto every vertex!
    const pxA = this._sampleImagePixels(imgA);
    const pxB = this._sampleImagePixels(imgB);
    const pxC = this._sampleImagePixels(imgC);

    const vCount = mesh.vCount;
    const wHead = new Float32Array(vCount);
    const wHairFront = new Float32Array(vCount);
    const wHairSide  = new Float32Array(vCount);
    const wHairBack  = new Float32Array(vCount);
    const wHorns     = new Float32Array(vCount);
    const wChest     = new Float32Array(vCount);
    const wLimb      = new Float32Array(vCount);
    const wFg        = new Float32Array(vCount);
    const wEyeL      = new Float32Array(vCount);
    const wEyeR      = new Float32Array(vCount);

    const sampleCh = (px, u, v, ch) => {
      const ix = clamp(Math.round(u * (px.w - 1)), 0, px.w - 1);
      const iy = clamp(Math.round(v * (px.h - 1)), 0, px.h - 1);
      return px.data[(iy * px.w + ix) * 4 + ch] / 255;
    };

    const eL = rig.eyes?.left;
    const eR = rig.eyes?.right;

    for (let i = 0; i < vCount; i++) {
      const u = mesh.uvs[i * 2];
      const v = mesh.uvs[i * 2 + 1];
      const x = mesh.basePos[i * 2];
      const y = mesh.basePos[i * 2 + 1];

      wHead[i]      = sampleCh(pxA, u, v, 0);
      wHairFront[i] = sampleCh(pxA, u, v, 1);
      wHairSide[i]  = sampleCh(pxA, u, v, 2);
      wHairBack[i]  = sampleCh(pxB, u, v, 0);
      wHorns[i]     = sampleCh(pxB, u, v, 1);
      wChest[i]     = sampleCh(pxB, u, v, 2);
      wLimb[i]      = sampleCh(pxC, u, v, 0);
      wFg[i]        = sampleCh(pxC, u, v, 2);

      if (eL) {
        const dx = (x - eL[0]) / eL[2], dy = (y - eL[1]) / eL[3];
        wEyeL[i] = Math.exp(-(dx * dx + dy * dy) * 2.1);
      }
      if (eR) {
        const dx = (x - eR[0]) / eR[2], dy = (y - eR[1]) / eR[3];
        wEyeR[i] = Math.exp(-(dx * dx + dy * dy) * 2.1);
      }
    }

    const overlays = await Promise.all((rig.overlays || []).map(async (ov) => {
      const img = await this._loadImage(baseUrl + ov.file);
      return { ...ov, tex: this._uploadTexture(img), visible: true };
    }));

    this.skinned = {
      mesh,
      baseTex: this._uploadTexture(baseImg),
      wTexA: this._uploadTexture(imgA),
      wTexB: this._uploadTexture(imgB),
      wTexC: this._uploadTexture(imgC),
      wHead, wHairFront, wHairSide, wHairBack, wHorns, wChest, wLimb, wFg, wEyeL, wEyeR,
      overlays,
    };

    // Preload full expression patch textures (e.g., all 16 official expressions for Portrait 3/4!)
    this.activeExpressionId = null;
    this.prevExpressionId = null;
    this.exprBlend = 1.0;
    if (rig.expressions && rig.expressions.length > 0) {
      const uniqueFiles = new Map();
      await Promise.all(rig.expressions.map(async (ex) => {
        if (!ex.file) return;
        if (!uniqueFiles.has(ex.file)) {
          uniqueFiles.set(ex.file, this._loadImage(baseUrl + ex.file).then((img) => this._uploadTexture(img)));
        }
        const tex = await uniqueFiles.get(ex.file);
        this.exprTextures.set(ex.id, { tex, spec: ex });
      }));
      this.setExpression(rig.expressions[0].id, true);
    }
  }

  async _loadLayeredModel(rig, baseUrl) {
    this.layers = await Promise.all(rig.layers.map(async (spec) => {
      const img = await this._loadImage(baseUrl + spec.file);
      const bbox = spec.bbox || { x: 0, y: 0, w: img.width, h: img.height };
      const { tex, crop } = this._uploadCroppedTexture(img, bbox);
      const mesh = this._buildMesh(crop, spec.grid ? spec.grid[0] : 8, spec.grid ? spec.grid[1] : 8);
      return { ...spec, tex, crop, mesh, visible: spec.visible !== false };
    }));
    this.activeExpressionId = null;
    this.prevExpressionId = null;
    this.exprBlend = 1.0;
    if (rig.expressions && rig.expressions.length > 0) {
      const slotLayer = this.layers.find((l) => l.role === 'expression_slot');
      const sharedBBox = rig.expressionPatchBBox || slotLayer?.bbox;
      await Promise.all(rig.expressions.map(async (ex) => {
        if (!ex.patchFile) return;
        const img = await this._loadImage(baseUrl + ex.patchFile);
        const bbox = sharedBBox || ex.bbox || { x: 0, y: 0, w: img.width, h: img.height };
        const { tex, crop } = this._uploadCroppedTexture(img, bbox);
        this.exprTextures.set(ex.id, { tex, crop, spec: ex });
      }));
      this.setExpression(rig.expressions[0].id, true);
    }
  }

  setExpression(exprId, instant = true) {
    if (!this.model?.expressions) return;
    const ex = this.model.expressions.find((e) => e.id === exprId);
    if (!ex) return;
    this.prevExpressionId = null;
    this.activeExpressionId = exprId;
    this.exprBlend = 1.0;
    this.exprParamTargets = ex.params ? { ...ex.params } : {};
  }

  playMotion(motionId) {
    const m = this.model?.motions?.[motionId];
    if (!m) return;
    this.activeMotion = m;
    this.motionTime = 0;
  }

  speak(text, durationSec = 3.2) {
    const clean = (text || '').trim();
    const syllables = [];
    const n = Math.max(6, Math.min(36, clean.length));
    for (let i = 0; i < n; i++) {
      const ch = clean.charCodeAt(i % clean.length);
      const isPause = /[，。、…,.!！?？\s]/.test(clean[i % clean.length]);
      syllables.push(isPause ? 0.04 : (0.45 + ((ch * 37) % 55) / 100));
    }
    this.speechState = { text: clean, duration: durationSec, elapsed: 0, syllables };
  }

  triggerBlink() { if (this.blinkPhase === 0) this.blinkPhase = 0.001; }

  poke(nx, ny) {
    this.pokeImpulse = { x: clamp(nx * 1.2, -1, 1), y: clamp(ny * 0.9, -0.9, 0.9), decay: 1.0 };
    this.springs.hairFront.v += nx * 7.5;
    this.springs.hairSide.v  += nx * 9.5;
    this.springs.hairBack.v  += nx * 11.5;
    this.springs.bustY.v     -= 6.5;
    this.triggerBlink();
  }

  setPointer(nx, ny) { this.targetPointer.x = clamp(nx, -1, 1); this.targetPointer.y = clamp(ny, -1, 1); }
  setParam(name, val) { this.manualOverrides[name] = val; }
  clearAllOverrides() { this.manualOverrides = {}; }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTs = performance.now();
    const tick = (ts) => {
      if (!this.running) return;
      const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
      this.lastTs = ts;
      this.update(dt);
      this.render();
      this._rafId = requestAnimationFrame(tick);
    };
    this._rafId = requestAnimationFrame(tick);
  }

  stop() {
    this.running = false;
    if (this._rafId) cancelAnimationFrame(this._rafId);
  }

  update(dt) {
    this.time += dt;
    this._fpsFrames++; this._fpsAccum += dt;
    if (this._fpsAccum >= 0.5) {
      this.fps = Math.round(this._fpsFrames / this._fpsAccum);
      this._fpsFrames = 0; this._fpsAccum = 0;
    }
    if (!this.model) return;

    const p = this.params;
    const t = this.time;
    const ptrFollow = 1 - Math.exp(-dt * 7.5);
    this.smoothPointer.x = lerp(this.smoothPointer.x, this.autoTrack ? this.targetPointer.x : 0, ptrFollow);
    this.smoothPointer.y = lerp(this.smoothPointer.y, this.autoTrack ? this.targetPointer.y : 0, ptrFollow);

    if (this.pokeImpulse.decay > 0) this.pokeImpulse.decay = Math.max(0, this.pokeImpulse.decay - dt * 2.4);
    const pokeWave = Math.sin(this.pokeImpulse.decay * Math.PI) * this.pokeImpulse.decay;

    const breathVal = this.autoBreathe ? 0.5 + 0.5 * Math.sin(t * 1.65 - 0.4) * (0.88 + 0.12 * Math.sin(t * 0.47)) : 0.5;
    const idleX = this.autoIdle ? Math.sin(t * 0.58) * 5.0 + Math.sin(t * 1.13) * 1.6 : 0;
    const idleY = this.autoIdle ? Math.sin(t * 0.43 + 1.2) * 3.2 : 0;
    const idleZ = this.autoIdle ? Math.sin(t * 0.51 + 0.6) * 2.5 : 0;

    let mot = { angleX: 0, angleY: 0, angleZ: 0, bodyX: 0, bodyZ: 0 };
    if (this.activeMotion) {
      this.motionTime += dt;
      const m = this.activeMotion;
      const u = clamp(this.motionTime / m.duration, 0, 1);
      const env = Math.sin(u * Math.PI);
      const wave = Math.sin(u * Math.PI * 2 * (m.cycles || 1));
      mot.angleX = (m.angleX || 0) * wave * env;
      mot.angleY = (m.angleY || 0) * Math.sin(u * Math.PI * (m.cyclesY || 2)) * env;
      mot.angleZ = (m.angleZ || 0) * wave * env;
      mot.bodyX  = (m.bodyX  || 0) * wave * env;
      mot.bodyZ  = (m.bodyZ  || 0) * wave * env;
      if (this.motionTime >= m.duration) this.activeMotion = null;
    }

    if (this.autoBlink) {
      if (this.blinkPhase === 0) {
        this.blinkTimer -= dt;
        if (this.blinkTimer <= 0) { this.blinkPhase = 0.001; this.blinkTimer = 2.5 + Math.random() * 3.5; }
        this.blinkValue = 1.0;
      } else {
        this.blinkPhase += dt / 0.19;
        if (this.blinkPhase >= 1.0) { this.blinkPhase = 0; this.blinkValue = 1.0; }
        else this.blinkValue = this.blinkPhase < 0.42 ? 1 - smoothstep(0, 0.42, this.blinkPhase) : smoothstep(0.42, 1.0, this.blinkPhase);
      }
    } else {
      this.blinkValue = 1.0;
    }

    let speechMouth = 0;
    if (this.speechState) {
      this.speechState.elapsed += dt;
      const u = this.speechState.elapsed / this.speechState.duration;
      if (u >= 1.0) this.speechState = null;
      else {
        const sArr = this.speechState.syllables;
        const fIdx = u * (sArr.length - 1);
        const i0 = Math.floor(fIdx), i1 = Math.min(sArr.length - 1, i0 + 1);
        const env = Math.sin(clamp(u * 12, 0, 1) * Math.PI * 0.5) * Math.sin(clamp((1 - u) * 10, 0, 1) * Math.PI * 0.5);
        speechMouth = lerp(sArr[i0], sArr[i1], fIdx - i0) * env;
      }
    }

    if (this.exprBlend < 1.0) this.exprBlend = Math.min(1.0, this.exprBlend + dt * 6.5);
    const exT = this.exprParamTargets || {};

    const rawAngleX = clamp(this.smoothPointer.x * 22 + idleX + mot.angleX + pokeWave * this.pokeImpulse.x * 12, -30, 30);
    const rawAngleY = clamp(-this.smoothPointer.y * 18 + idleY + mot.angleY + pokeWave * this.pokeImpulse.y * 9, -30, 30);
    const rawAngleZ = clamp(this.smoothPointer.x * -6.5 + idleZ + mot.angleZ + pokeWave * this.pokeImpulse.x * -8, -30, 30);
    const rawBodyX  = clamp(this.smoothPointer.x * 4.5 + idleX * 0.22 + mot.bodyX, -10, 10);
    const rawBodyY  = clamp(-this.smoothPointer.y * 2.5 + (breathVal - 0.5) * 3.0, -10, 10);
    const rawBodyZ  = clamp(this.smoothPointer.x * -2.2 + Math.sin(t * 0.48) * 1.2 + mot.bodyZ, -10, 10);

    const exprEyeOpen = exT.ParamEyeLOpen !== undefined ? exT.ParamEyeLOpen : 1.0;
    const computed = {
      ParamAngleX: rawAngleX, ParamAngleY: rawAngleY, ParamAngleZ: rawAngleZ,
      ParamBodyAngleX: rawBodyX, ParamBodyAngleY: rawBodyY, ParamBodyAngleZ: rawBodyZ,
      ParamBreath: breathVal,
      ParamEyeLOpen: Math.min(exprEyeOpen, this.blinkValue),
      ParamEyeROpen: Math.min(exT.ParamEyeROpen !== undefined ? exT.ParamEyeROpen : exprEyeOpen, this.blinkValue),
      ParamEyeBallX: clamp(this.smoothPointer.x * 0.95, -1, 1),
      ParamEyeBallY: clamp(-this.smoothPointer.y * 0.85, -1, 1),
      ParamBrowLY: exT.ParamBrowLY ?? (rawAngleY * 0.014),
      ParamBrowRY: exT.ParamBrowRY ?? (rawAngleY * 0.014),
      ParamMouthOpenY: Math.max(exT.ParamMouthOpenY ?? 0, speechMouth),
      ParamMouthSmile: exT.ParamMouthSmile ?? 0,
      ParamBlush: exT.ParamBlush ?? 0,
      ParamEyeGlow: exT.ParamEyeGlow ?? 0,
      ParamCosmicFlow: 0.85,
    };

    const smoothK = 1 - Math.exp(-dt * 11);
    for (const key of Object.keys(computed)) {
      if (this.manualOverrides[key] !== undefined) p[key] = this.manualOverrides[key];
      else if (key === 'ParamEyeLOpen' || key === 'ParamEyeROpen' || key === 'ParamMouthOpenY') p[key] = computed[key];
      else p[key] = lerp(p[key], computed[key], smoothK);
    }

    if (this.physicsEnabled) {
      const dAX = (p.ParamAngleX - this.prevAngleX) / dt;
      const dAZ = (p.ParamAngleZ - this.prevAngleZ) / dt;
      const dBr = (p.ParamBreath - this.prevBreath) / dt;
      const b1 = (Math.sin(t * 1.45) * 0.55 + Math.sin(t * 2.7 + 1.1) * 0.25) * this.windStrength;
      const b2 = (Math.sin(t * 1.05 - 0.7) * 0.65 + Math.cos(t * 2.1) * 0.30) * this.windStrength;
      const gRoll = -p.ParamAngleZ * 0.022 - p.ParamBodyAngleZ * 0.026;

      p.ParamHairFront = this.springs.hairFront.step(gRoll * 0.7 + b1 * 0.45, -dAX * 0.038 + dAZ * 0.028, dt);
      p.ParamHairSide  = this.springs.hairSide.step(gRoll * 1.05 + b1 * 0.75, -dAX * 0.062 + dAZ * 0.048, dt);
      p.ParamHairBack  = this.springs.hairBack.step(gRoll * 1.35 + b2 * 1.10, -dAX * 0.082 + dAZ * 0.064, dt);
      p.ParamBustY     = this.springs.bustY.step((p.ParamBreath - 0.5) * 0.52, -dBr * 0.48 - (p.ParamAngleY - this.prevAngleY) * 0.018, dt);
      p.ParamBustX     = this.springs.bustX.step(p.ParamBodyAngleX * 0.035, -dAX * 0.022, dt);
    } else {
      p.ParamHairFront = 0; p.ParamHairSide = 0; p.ParamHairBack = 0; p.ParamBustY = 0; p.ParamBustX = 0;
    }

    this.prevAngleX = p.ParamAngleX; this.prevAngleY = p.ParamAngleY; this.prevAngleZ = p.ParamAngleZ; this.prevBreath = p.ParamBreath;

    if (this.modelMode === 'skinned_mesh') this._deformSkinnedMesh();
    else this._deformLayeredMeshes();

    if (this.options.onFrame) this.options.onFrame(this.params, this.fps);
  }

  _deformSkinnedMesh() {
    const sk = this.skinned;
    if (!sk) return;
    const rig = this.model;
    const p = this.params;
    const t = this.time;
    const m = sk.mesh;
    const base = m.basePos, dst = m.defPos, uvs = m.uvs;
    const cw = rig.canvasWidth, ch = rig.canvasHeight;
    const scaleRef = Math.max(cw, ch);

    const ax = p.ParamAngleX / 30;
    const ay = p.ParamAngleY / 30;
    const az = (p.ParamAngleZ * Math.PI) / 180;
    const bx = p.ParamBodyAngleX / 10;
    const by = p.ParamBodyAngleY / 10;
    const bz = (p.ParamBodyAngleZ * Math.PI) / 180;
    const breath = p.ParamBreath - 0.5;

    const df = rig.deform;
    const bodyPiv = rig.pivots.body;
    const headPiv = rig.pivots.head;
    const faceC   = rig.pivots.faceCenter;
    const chestC  = rig.pivots.chestCenter;

    const { wHead, wHairFront, wHairSide, wHairBack, wHorns, wChest, wLimb, wFg, wEyeL, wEyeR } = sk;
    const eyeBlinkL = 1 - p.ParamEyeLOpen;
    const eyeBlinkR = 1 - p.ParamEyeROpen;
    const eL = rig.eyes?.left;
    const eR = rig.eyes?.right;

    for (let i = 0; i < m.vCount; i++) {
      const idx = i * 2;
      let x = base[idx];
      let y = base[idx + 1];
      const u = uvs[idx];
      const v = uvs[idx + 1];

      // 1. Continuous Body Sway (smoothly anchored at bottom)
      const bodyTop = Math.pow(clamp(1.0 - v, 0, 1), 1.15);
      const bRot = bz * 0.45 * bodyTop;
      const cosB = Math.cos(bRot), sinB = Math.sin(bRot);
      const brx = x - bodyPiv[0], bry = y - bodyPiv[1];
      x = bodyPiv[0] + brx * cosB - bry * sinB + bx * scaleRef * 0.014 * bodyTop;
      y = bodyPiv[1] + brx * sinB + bry * cosB - by * scaleRef * 0.008 * bodyTop - breath * scaleRef * 0.006 * bodyTop;

      // 2. Smooth C2 Head Rotation + 2.5D Curved Facial Perspective
      const wh = wHead[i];
      if (wh > 0.002) {
        const hRot = az * (df.headRoll ?? 0.38) * wh;
        const cosH = Math.cos(hRot), sinH = Math.sin(hRot);
        const hrx = x - headPiv[0], hry = y - headPiv[1];
        x = headPiv[0] + hrx * cosH - hry * sinH;
        y = headPiv[1] + hrx * sinH + hry * cosH;

        // 2.5D facial depth curvature: center of face shifts more than ears/jawline!
        const fdx = (base[idx] - faceC[0]) / (scaleRef * 0.22);
        const fdy = (base[idx + 1] - faceC[1]) / (scaleRef * 0.22);
        const fDome = Math.exp(-(fdx * fdx + fdy * fdy) * 0.85);
        x += ax * scaleRef * ((df.headYaw ?? 0.020) * wh + (df.faceBulge ?? 0.012) * fDome * wh);
        y += -ay * scaleRef * ((df.headPitch ?? 0.015) * wh + (df.faceBulge ?? 0.010) * 0.7 * fDome * wh);
      }

      // 3. Horns Negative-Z 2.5D Depth Parallax (horns subtly lag behind face!)
      const who = wHorns[i];
      if (who > 0.002) {
        const hd = (df.hornDepth ?? -0.020) * scaleRef;
        x += ax * hd * who;
        y += -ay * hd * 0.75 * who;
      }

      // 4. Continuous Spring-Pendulum Hair Sway (Front / Side / Back — pinned smoothly at roots!)
      const whf = wHairFront[i];
      if (whf > 0.002) {
        const amp = (df.hairFrontAmp ?? 0.014) * scaleRef;
        const wave = Math.sin(t * 2.5 - v * 5.0) * amp * 0.18;
        x += (p.ParamHairFront * amp + wave) * whf;
        y -= Math.abs(p.ParamHairFront) * amp * 0.12 * whf;
      }
      const whs = wHairSide[i];
      if (whs > 0.002) {
        const amp = (df.hairSideAmp ?? 0.024) * scaleRef;
        const wave = Math.sin(t * 2.1 - v * 4.5 + (u > 0.5 ? 1.1 : 0)) * amp * 0.22;
        x += (p.ParamHairSide * amp + wave) * whs;
        y -= Math.abs(p.ParamHairSide) * amp * 0.14 * whs;
      }
      const whb = wHairBack[i];
      if (whb > 0.002) {
        const amp = (df.hairBackAmp ?? 0.032) * scaleRef;
        const wave = Math.sin(t * 1.65 - v * 4.2 - u * 2.0) * amp * 0.28;
        x += (p.ParamHairBack * amp + wave) * whb;
        y += (p.ParamHairBack * amp * 0.18 + wave * 0.35) * whb;
      }

      // 5. Organic Chest Breathing & Soft Spring Bounce
      const wc = wChest[i];
      if (wc > 0.002) {
        const cdx = (base[idx] - chestC[0]) / (scaleRef * 0.25);
        const cdy = (base[idx + 1] - chestC[1]) / (scaleRef * 0.25);
        const bAmp = breath * (df.chestBreath ?? 0.018) * scaleRef;
        const jY = p.ParamBustY * (df.chestJiggle ?? 0.012) * scaleRef;
        const jX = p.ParamBustX * (df.chestJiggle ?? 0.010) * scaleRef;
        x += (cdx * bAmp * 0.35 + jX) * wc;
        y += (-bAmp * 0.85 + cdy * bAmp * 0.22 + jY) * wc;
      }

      // 6. Foreground Near-Plane Giantess Parallax (Low-Angle Giantess perspective!)
      const wfg = wFg[i];
      if (wfg > 0.002 && (df.fgParallax ?? 0) > 0) {
        const fgAmp = df.fgParallax * scaleRef;
        x += (ax * 0.65 + bx * 0.35) * fgAmp * wfg;
        y += (-ay * 0.55 - by * 0.25) * fgAmp * wfg;
      }

      // 7. Graceful Limb / Seated Foot Float
      const wl = wLimb[i];
      if (wl > 0.002 && (df.limbAmp ?? 0) > 0) {
        const lAmp = df.limbAmp * scaleRef;
        const phase = u > 0.5 ? 0.5 : 2.1;
        y += Math.sin(t * 1.15 + phase) * lAmp * wl;
        x += (Math.cos(t * 0.95 + phase) * lAmp * 0.45 + bx * lAmp * 0.5) * wl;
      }

      // 8. Smooth Local Eye Gaze Tracking + Subtle Eyelid Closure Squash (ZERO cracks!)
      const wel = wEyeL[i];
      if (wel > 0.01 && eL) {
        const gAmp = Math.min(eL[2], eL[3]) * 0.18;
        x += p.ParamEyeBallX * gAmp * wel;
        y += -p.ParamEyeBallY * gAmp * 0.65 * wel;
        if (eyeBlinkL > 0.02) {
          const dy = base[idx + 1] - (eL[1] + eL[3] * 0.18);
          y -= dy * eyeBlinkL * 0.38 * wel;
        }
      }
      const wer = wEyeR[i];
      if (wer > 0.01 && eR) {
        const gAmp = Math.min(eR[2], eR[3]) * 0.18;
        x += p.ParamEyeBallX * gAmp * wer;
        y += -p.ParamEyeBallY * gAmp * 0.65 * wer;
        if (eyeBlinkR > 0.02) {
          const dy = base[idx + 1] - (eR[1] + eR[3] * 0.18);
          y -= dy * eyeBlinkR * 0.38 * wer;
        }
      }

      dst[idx] = x;
      dst[idx + 1] = y;
    }

    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, m.posBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, dst);
  }

  _deformLayeredMeshes() {
    // Official 18-layer artist-cut pack (Model 4: 04_fullbody_standing) with joint-safe bounds
    const rig = this.model;
    const p = this.params;
    const t = this.time;
    const scaleRef = Math.max(rig.canvasWidth, rig.canvasHeight);

    const ax = p.ParamAngleX / 30, ay = p.ParamAngleY / 30, az = (p.ParamAngleZ * Math.PI) / 180;
    const bx = p.ParamBodyAngleX / 10, by = p.ParamBodyAngleY / 10, bz = (p.ParamBodyAngleZ * Math.PI) / 180;
    const breath = p.ParamBreath - 0.5;

    const bodyPivot = rig.pivots.body;
    const headPivot = rig.pivots.head;
    const bodyShiftX = bx * scaleRef * 0.012;
    const bodyShiftY = -by * scaleRef * 0.008 - breath * scaleRef * 0.006;
    const bodyRot = bz * 0.45;
    const cosB = Math.cos(bodyRot), sinB = Math.sin(bodyRot);

    const hRelX = headPivot[0] - bodyPivot[0], hRelY = headPivot[1] - bodyPivot[1];
    const headWorldX = bodyPivot[0] + (hRelX * cosB - hRelY * sinB) + bodyShiftX;
    const headWorldY = bodyPivot[1] + (hRelX * sinB + hRelY * cosB) + bodyShiftY;
    const headRot = bodyRot + az * 0.38;
    const cosH = Math.cos(headRot), sinH = Math.sin(headRot);

    const parallaxX = (rig.parallaxStrength?.x ?? 0.016) * scaleRef;
    const parallaxY = (rig.parallaxStrength?.y ?? 0.013) * scaleRef;

    for (const layer of this.layers) {
      const m = layer.mesh;
      const base = m.basePos, dst = m.defPos, uvs = m.uvs;
      const zDepth = layer.zDepth ?? 0;
      const parent = layer.parent || 'body';
      const pivot = layer.pivot || headPivot;
      const defs = layer.deformers || [];

      const pShiftX = (parent === 'head' ? ax : (zDepth > 0.5 ? (ax * 0.5 + bx * 0.5) : bx * 0.5)) * zDepth * parallaxX;
      const pShiftY = (parent === 'head' ? -ay : (zDepth > 0.5 ? (-ay * 0.45 - by * 0.45) : -by * 0.5)) * zDepth * parallaxY;

      let featDx = 0, featDy = 0, featScaleX = 1, featScaleY = 1;
      if (layer.role === 'eye_left' || layer.role === 'eye_right' || layer.role === 'eye_glow') {
        const gAmp = (layer.gazeAmp ?? 0.006) * scaleRef;
        featDx = p.ParamEyeBallX * gAmp; featDy = -p.ParamEyeBallY * gAmp * 0.65;
        if (layer.role === 'eye_left' || layer.role === 'eye_right') {
          featScaleY = clamp(0.14 + 0.86 * (layer.role === 'eye_left' ? p.ParamEyeLOpen : p.ParamEyeROpen), 0.14, 1.04);
        }
      } else if (layer.role === 'brows' || layer.role === 'brow_left' || layer.role === 'brow_right') {
        featDy = -(layer.role === 'brow_right' ? p.ParamBrowRY : p.ParamBrowLY) * scaleRef * 0.005;
      } else if (layer.role === 'mouth_open') {
        featScaleY = 0.3 + 0.9 * p.ParamMouthOpenY; featScaleX = 0.88 + 0.18 * p.ParamMouthOpenY;
      }
      let hornScaleX = 1.0;
      if (layer.role === 'horn_left')  hornScaleX = 1.0 + ax * 0.055;
      if (layer.role === 'horn_right') hornScaleX = 1.0 - ax * 0.055;

      let localRot = 0;
      if (layer.role === 'arm_left')  localRot = -bz * 0.28 + breath * 0.025 + Math.sin(t * 0.9) * 0.012;
      if (layer.role === 'arm_right') localRot = -bz * 0.28 - breath * 0.025 - Math.sin(t * 0.9 + 0.5) * 0.012;
      if (layer.role === 'leg_left')  localRot = bx * 0.010;
      if (layer.role === 'leg_right') localRot = bx * 0.010;
      const cosL = Math.cos(localRot), sinL = Math.sin(localRot);

      const cx = layer.crop.x + layer.crop.w * 0.5, cy = layer.crop.y + layer.crop.h * 0.5;
      for (let i = 0; i < m.vCount; i++) {
        const idx = i * 2;
        let x = base[idx], y = base[idx + 1];
        const v = uvs[idx + 1];

        if (featScaleX !== 1 || featScaleY !== 1) {
          const anchorY = (layer.role === 'eye_left' || layer.role === 'eye_right') ? (layer.crop.y + layer.crop.h * 0.68) : cy;
          x = cx + (x - cx) * featScaleX;
          y = anchorY + (y - anchorY) * featScaleY;
        }
        x += featDx; y += featDy;
        if (hornScaleX !== 1.0) {
          x = headPivot[0] + (x - headPivot[0]) * hornScaleX;
        }

        if (localRot !== 0) {
          const lx = x - pivot[0], ly = y - pivot[1];
          x = pivot[0] + lx * cosL - ly * sinL;
          y = pivot[1] + lx * sinL + ly * cosL;
        }

        for (let d = 0; d < defs.length; d++) {
          const def = defs[d];
          if (def.type === 'hairBend') {
            const pVal = p[def.param || 'ParamHairSide'] || 0;
            const bend = Math.pow(clamp(v, 0, 1), def.power ?? 1.7);
            const amp = (def.amp ?? 0.025) * scaleRef;
            const wave = Math.sin(t * (def.waveFreq ?? 2.2) - v * 3.2 + (def.phase ?? 0)) * (def.waveAmp ?? 0.004) * scaleRef * bend;
            x += pVal * amp * bend + wave;
          } else if (def.type === 'breathChest') {
            const dx = x - def.cx, dy = y - def.cy;
            const r = (def.radius ?? 0.18) * scaleRef;
            const wgt = Math.exp(-((dx * dx + dy * dy) / (r * r)) * 1.6);
            const bAmt = breath * (def.amp ?? 0.014) * scaleRef;
            x += (dx / (r + 1)) * bAmt * 0.4 * wgt;
            y += (-bAmt * 0.85 + p.ParamBustY * (def.jiggle ?? 0.008) * scaleRef) * wgt;
          }
        }

        if (parent === 'head') {
          const rx = x - headPivot[0], ry = y - headPivot[1];
          x = headWorldX + (rx * cosH - ry * sinH) + pShiftX;
          y = headWorldY + (rx * sinH + ry * cosH) + pShiftY;
        } else {
          const rx = x - bodyPivot[0], ry = y - bodyPivot[1];
          x = bodyPivot[0] + (rx * cosB - ry * sinB) + bodyShiftX + pShiftX;
          y = bodyPivot[1] + (rx * sinB + ry * cosB) + bodyShiftY + pShiftY;
        }
        dst[idx] = x; dst[idx + 1] = y;
      }
      const gl = this.gl;
      gl.bindBuffer(gl.ARRAY_BUFFER, m.posBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, dst);
    }
  }

  _roleOpacity(role, visible = true) {
    if (!visible) return 0;
    const p = this.params;
    if (role === 'eyes_closed')  return 1.0 - smoothstep(0.10, 0.45, Math.min(p.ParamEyeLOpen, p.ParamEyeROpen));
    if (role === 'eye_left')     return smoothstep(0.08, 0.34, p.ParamEyeLOpen);
    if (role === 'eye_right')    return smoothstep(0.08, 0.34, p.ParamEyeROpen);
    if (role === 'eye_glow')     return p.ParamEyeGlow * smoothstep(0.15, 0.55, Math.min(p.ParamEyeLOpen, p.ParamEyeROpen));
    if (role === 'mouth_closed') return (1 - smoothstep(0.10, 0.38, p.ParamMouthOpenY)) * (1 - smoothstep(0.15, 0.65, p.ParamMouthSmile));
    if (role === 'mouth_smile')  return p.ParamMouthSmile * (1 - smoothstep(0.12, 0.38, p.ParamMouthOpenY));
    if (role === 'mouth_open')   return smoothstep(0.04, 0.18, p.ParamMouthOpenY);
    if (role === 'blush')        return p.ParamBlush;
    if (role === 'cosmic_mask')  return p.ParamCosmicFlow;
    return 1.0;
  }

  render() {
    const gl = this.gl;
    const isOffscreen = Boolean(this.options.offscreen) || (this.canvas.clientWidth === 0 && this.canvas.width > 1);
    const dpr = isOffscreen ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    const dispW = isOffscreen
      ? Math.max(1, this.options.offscreenWidth || this.canvas.width)
      : Math.max(1, Math.floor(this.canvas.clientWidth * dpr));
    const dispH = isOffscreen
      ? Math.max(1, this.options.offscreenHeight || this.canvas.height)
      : Math.max(1, Math.floor(this.canvas.clientHeight * dpr));
    if (this.canvas.width !== dispW || this.canvas.height !== dispH) {
      this.canvas.width = dispW; this.canvas.height = dispH;
    }

    gl.viewport(0, 0, dispW, dispH);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (!this.model) return;

    const cw = this.model.canvasWidth, ch = this.model.canvasHeight;
    const fillRatio = this.options.fillRatio ?? (isOffscreen ? 1.0 : 0.94);
    const fitScale = Math.min((dispW * fillRatio) / cw, (dispH * fillRatio) / ch) * this.zoom;

    gl.useProgram(this.program);
    gl.uniform2f(this.loc.uCanvasSize, cw, ch);
    gl.uniform2f(this.loc.uViewportSize, dispW, dispH);
    gl.uniform2f(this.loc.uViewOffset, this.panX * dpr, this.panY * dpr);
    gl.uniform1f(this.loc.uViewScale, fitScale);
    gl.uniform1f(this.loc.uTime, this.time);
    gl.uniform1f(this.loc.uCosmicFlow, this.params.ParamCosmicFlow);
    gl.uniform1i(this.loc.uTex, 0);
    gl.uniform1i(this.loc.uCosmicTex, 1);

    if (this.modelMode === 'skinned_mesh' && this.skinned) {
      this._renderSkinned(gl);
    } else {
      this._renderLayered(gl);
    }
    gl.bindVertexArray(null);
  }

  _renderSkinned(gl) {
    const sk = this.skinned;
    const m = sk.mesh;
    gl.bindVertexArray(m.vao);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.idxBuf);

    // 1. Intact base body + inline cosmic nebula starlight shimmer (Mode 4!)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sk.baseTex);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, sk.wTexC);
    gl.uniform1i(this.loc.uMode, 4);
    gl.uniform1f(this.loc.uOpacity, 1.0);
    gl.drawElements(gl.TRIANGLES, m.triCount, gl.UNSIGNED_SHORT, 0);

    // 2. Expression face patches (e.g., ALL 16 official untouched expressions on Portrait 3/4!)
    gl.uniform1i(this.loc.uMode, 0);
    if (this.prevExpressionId && this.exprBlend < 0.999 && this.exprTextures.has(this.prevExpressionId)) {
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.exprTextures.get(this.prevExpressionId).tex);
      gl.uniform1f(this.loc.uOpacity, 1.0 - this.exprBlend);
      gl.drawElements(gl.TRIANGLES, m.triCount, gl.UNSIGNED_SHORT, 0);
    }
    if (this.activeExpressionId && this.exprTextures.has(this.activeExpressionId)) {
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.exprTextures.get(this.activeExpressionId).tex);
      gl.uniform1f(this.loc.uOpacity, this.exprBlend);
      gl.drawElements(gl.TRIANGLES, m.triCount, gl.UNSIGNED_SHORT, 0);
    }

    // 3. Seamless Overlays (Blush, Cosmic Eye Glow, Blink, Smile, Mouth Open — all on EXACT SAME deformed mesh!)
    for (const ov of sk.overlays) {
      const op = this._roleOpacity(ov.role, ov.visible);
      if (op <= 0.003) continue;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, ov.tex);
      if (ov.role === 'eye_glow') {
        gl.blendFunc(gl.ONE, gl.ONE);
        gl.uniform1i(this.loc.uMode, 1);
      } else {
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.uniform1i(this.loc.uMode, 0);
      }
      gl.uniform1f(this.loc.uOpacity, op);
      gl.drawElements(gl.TRIANGLES, m.triCount, gl.UNSIGNED_SHORT, 0);
    }

    // 4. Optional Weight Map Heatmap Debug
    if (this.debugWeightMap) {
      const wTex = this.debugWeightMap === 'a' ? sk.wTexA : (this.debugWeightMap === 'b' ? sk.wTexB : sk.wTexC);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sk.baseTex);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, wTex);
      gl.uniform1i(this.loc.uMode, 5);
      gl.drawElements(gl.TRIANGLES, m.triCount, gl.UNSIGNED_SHORT, 0);
    }

    // 5. Optional Live Wireframe Mesh Overlay
    if (this.debugWireframe) {
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.uniform1i(this.loc.uMode, 3);
      gl.uniform4f(this.loc.uWireColor, 0.25, 0.96, 0.92, 0.34);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.wireBuf);
      gl.drawElements(gl.LINES, m.wireCount, gl.UNSIGNED_SHORT, 0);
    }
  }

  _renderLayered(gl) {
    gl.activeTexture(gl.TEXTURE0);
    for (const layer of this.layers) {
      let op = this._roleOpacity(layer.role || 'normal', layer.visible);
      if (this.isolatedLayerId && layer.id !== this.isolatedLayerId) op *= 0.1;
      if (op <= 0.003) continue;

      const m = layer.mesh;
      gl.bindVertexArray(m.vao);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.idxBuf);

      if (layer.role === 'expression_slot') {
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.uniform1i(this.loc.uMode, 0);
        if (this.prevExpressionId && this.exprBlend < 0.999 && this.exprTextures.has(this.prevExpressionId)) {
          gl.bindTexture(gl.TEXTURE_2D, this.exprTextures.get(this.prevExpressionId).tex);
          gl.uniform1f(this.loc.uOpacity, op * (1 - this.exprBlend));
          gl.drawElements(gl.TRIANGLES, m.triCount, gl.UNSIGNED_SHORT, 0);
        }
        if (this.activeExpressionId && this.exprTextures.has(this.activeExpressionId)) {
          gl.bindTexture(gl.TEXTURE_2D, this.exprTextures.get(this.activeExpressionId).tex);
          gl.uniform1f(this.loc.uOpacity, op * this.exprBlend);
          gl.drawElements(gl.TRIANGLES, m.triCount, gl.UNSIGNED_SHORT, 0);
        }
      } else {
        if (layer.role === 'eye_glow') { gl.blendFunc(gl.ONE, gl.ONE); gl.uniform1i(this.loc.uMode, 1); }
        else if (layer.role === 'cosmic_mask') { gl.blendFunc(gl.ONE, gl.ONE); gl.uniform1i(this.loc.uMode, 2); }
        else { gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.uniform1i(this.loc.uMode, 0); }

        gl.bindTexture(gl.TEXTURE_2D, layer.tex);
        gl.uniform1f(this.loc.uOpacity, op);
        gl.drawElements(gl.TRIANGLES, m.triCount, gl.UNSIGNED_SHORT, 0);
      }

      if (this.debugWireframe && layer.role !== 'cosmic_mask') {
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.uniform1i(this.loc.uMode, 3);
        gl.uniform4f(this.loc.uWireColor, 0.25, 0.96, 0.92, 0.34);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.wireBuf);
        gl.drawElements(gl.LINES, m.wireCount, gl.UNSIGNED_SHORT, 0);
      }
    }
  }
}
