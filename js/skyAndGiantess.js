import * as THREE from 'three';

/**
 * True Linear-HDR Deep-Space Cosmic Sky Dome (NaN-proof + deep velvety space under ACES OutputPass!)
 */
function createCosmicSkyDome() {
  const geo = new THREE.SphereGeometry(4200, 48, 32);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: new THREE.Vector3(-0.22, 0.50, 0.84).normalize() },
      uMoodDoubt: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform float uMoodDoubt;
      varying vec3 vDir;

      float safePow(float x, float e) { return pow(max(x, 0.0001), e); }

      float hash31(vec3 p) {
        p = fract(p * vec3(443.8975, 397.2973, 491.1871));
        p += dot(p, p.yxz + 19.19);
        return fract((p.x + p.y) * p.z);
      }

      float noise3(vec3 p) {
        vec3 i = floor(p);
        vec3 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float n000 = hash31(i + vec3(0,0,0));
        float n100 = hash31(i + vec3(1,0,0));
        float n010 = hash31(i + vec3(0,1,0));
        float n110 = hash31(i + vec3(1,1,0));
        float n001 = hash31(i + vec3(0,0,1));
        float n101 = hash31(i + vec3(1,0,1));
        float n011 = hash31(i + vec3(0,1,1));
        float n111 = hash31(i + vec3(1,1,1));
        return mix(
          mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y),
          mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y),
          f.z
        );
      }

      float fbm3(vec3 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 3; i++) {
          v += a * noise3(p);
          p *= 2.04;
          a *= 0.5;
        }
        return v;
      }

      vec3 starLayer(vec3 dir, float scale, float threshold) {
        vec3 p = dir * scale;
        vec3 id = floor(p);
        vec3 f = fract(p) - 0.5;
        float rnd = hash31(id);
        if (rnd < threshold) return vec3(0.0);
        vec3 jitter = vec3(hash31(id + 11.3), hash31(id + 27.9), hash31(id + 53.1)) - 0.5;
        float d = length(f - jitter * 0.55);
        float twinkle = 0.72 + 0.28 * sin(uTime * (1.1 + rnd * 2.6) + rnd * 50.0);
        float core = exp(-d * d * 56.0) * twinkle;
        vec3 starCol = mix(vec3(0.75, 0.88, 1.25), vec3(1.25, 1.05, 0.82), fract(rnd * 17.3));
        return starCol * core * smoothstep(threshold, 1.0, rnd) * 1.95;
      }

      void main() {
        vec3 d = normalize(vDir);
        vec3 L = normalize(uSunDir);

        float el = d.y;
        float horizonBand = exp(-safePow(max(el + 0.02, 0.0) * 5.2, 1.45));
        float sunForward = safePow(max(dot(d, L), 0.0), 4.0);

        // True linear velvety deep space zenith -> delicate cosmic aurora aura behind the Northern Giantess!
        vec3 goddessDir = normalize(vec3(0.0, 0.22, -1.0));
        float goddessAura = safePow(max(dot(d, goddessDir), 0.0), 5.5);
        float auraWisps = fbm3(d * 4.8 + vec3(uTime * 0.004, -uTime * 0.002, 0.0));

        // Ultra-dark velvety deep-space backdrop so Alicia's silhouette merges cleanly with ZERO visible edge rim,
        // while keeping all crisp twinkling pinpoint stars bright & sharp!
        vec3 zenithCol = vec3(0.00025, 0.00035, 0.0010);
        vec3 horizonBase = mix(vec3(0.0042, 0.0040, 0.0082), vec3(0.0028, 0.0026, 0.0062), uMoodDoubt);
        vec3 horizonWarm = vec3(0.012, 0.008, 0.014);
        vec3 horizonCol = mix(horizonBase, horizonWarm, sunForward * 0.40);

        vec3 col = mix(zenithCol, horizonCol, horizonBand * 0.85);
        vec3 auraCol = mix(vec3(0.0055, 0.0048, 0.014), vec3(0.009, 0.0038, 0.017), uMoodDoubt);
        col += auraCol * goddessAura * (0.45 + 0.55 * auraWisps) * 0.55;

        // Subtle dark galactic dust band in linear space
        float bandPlane = abs(d.y * 0.74 - d.x * 0.44 + d.z * 0.22);
        float bandMask = exp(-bandPlane * bandPlane * 5.5) * smoothstep(-0.05, 0.18, el);
        float neb1 = fbm3(d * 3.5 + vec3(0.0, uTime * 0.002, 0.0));
        float neb2 = fbm3(d * 7.2 - vec3(1.4, 2.2, 0.7));
        vec3 nebA = vec3(0.0032, 0.0052, 0.014);
        vec3 nebB = vec3(0.0085, 0.0048, 0.017);
        col += mix(nebA, nebB, neb2) * smoothstep(0.42, 0.90, neb1) * bandMask * 0.36;

        // Crisp HDR twinkling stars shining clearly against the dark void!
        float starVis = smoothstep(-0.02, 0.14, el);
        col += starLayer(d, 95.0, 0.962) * 1.55 * starVis;
        col += starLayer(d, 195.0, 0.970) * 0.92 * starVis;
        col += starLayer(d, 340.0, 0.978) * 0.50 * starVis;

        gl_FragColor = vec4(clamp(col, vec3(0.0), vec3(3.5)), 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 0;
  mesh.frustumCulled = false;
  return { mesh, material: mat };
}

/**
 * True Linear-HDR Northern Cosmic Giantess Dual-Texture BlendShape Sky Rig:
 * - Decodes sRGB portraits cleanly to Linear space so ACES OutputPass preserves rich dark horns,
 *   silver hair shading, and deep cosmic nebula chest while HDR violet eyes bloom magically!
 */
function createGiantessCosmicRig() {
  const loader = new THREE.TextureLoader();
  const texCalm = loader.load('assets/characters/giantess_cosmic_lowangle_v2.webp');
  const texDoubt = loader.load('assets/characters/giantess_cosmic_doubt.webp');
  for (const t of [texCalm, texDoubt]) {
    t.anisotropy = 8;
  }

  // 16:9 wide low-angle new character design (eoy5il)
  const planeH = 2050;
  const planeW = planeH * (16 / 9);

  const geo = new THREE.PlaneGeometry(planeW, planeH, 24, 24);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    pos.setZ(i, (x * x) * 0.00012);
  }
  geo.computeVertexNormals();

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthTest: true,
    depthWrite: false,
    uniforms: {
      uTexCalm: { value: texCalm },
      uTexDoubt: { value: texDoubt },
      uBsDoubt: { value: 0.0 },
      uBsEyeGlow: { value: 0.55 },
      uBsBreath: { value: 0.0 },
      uForestDim: { value: 0.0 },
      uTime: { value: 0.0 },
      uIsLive2D: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      uniform float uBsBreath;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float chestBand = smoothstep(0.12, 0.44, uv.y) * (1.0 - smoothstep(0.56, 0.72, uv.y));
        p.x *= 1.0 + uBsBreath * 0.007 * chestBand;
        p.y += uBsBreath * 8.0 * smoothstep(0.08, 0.75, uv.y);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uTexCalm;
      uniform sampler2D uTexDoubt;
      uniform float uBsDoubt;
      uniform float uBsEyeGlow;
      uniform float uForestDim;
      uniform float uTime;
      uniform float uIsLive2D;

      varying vec2 vUv;

      vec3 srgbToLinear(vec3 c) { return pow(max(c, vec3(0.0001)), vec3(2.2)); }

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        vec4 texSRGB = texture2D(uTexCalm, vUv);
        if (texSRGB.a < 0.22) discard;

        float topSoft = smoothstep(1.0, 0.985, vUv.y);
        float sideSoft = smoothstep(1.0, 0.88, vUv.x) * smoothstep(0.0, 0.05, vUv.x);
        // Tightened anti-fringe alpha ramp removes dark cutout anti-aliasing rim along hair & horns!
        float edgeClean = smoothstep(0.28, 0.86, texSRGB.a);
        float alpha = edgeClean * topSoft * sideSoft;
        if (alpha < 0.02) discard;

        // Decode portrait properly to Linear HDR space, darkened & veiled in cosmic atmosphere so she feels
        // HUNDREDS OF KILOMETERS AWAY rather than a bright close-up cutout!
        vec3 srgbRgb = uIsLive2D > 0.5 ? (texSRGB.rgb / max(texSRGB.a, 0.001)) : texSRGB.rgb;
        vec3 col = srgbToLinear(srgbRgb) * 0.62;

        // Directional cosmic chiaroscuro light matching our low sun (subtle dark contrast across hair & shoulders)
        float dirLight = mix(0.62, 1.02, smoothstep(0.88, 0.12, vUv.x) * 0.55 + smoothstep(0.10, 0.86, vUv.y) * 0.45);
        col *= dirLight;

        // Heavy planetary-scale cosmic aerial perspective + lower stratospheric mist engulfing her lower chest!
        vec3 cosmicVeil = mix(vec3(0.012, 0.013, 0.034), vec3(0.018, 0.010, 0.042), uBsDoubt);
        float lowerCloudMask = 1.0 - smoothstep(0.10, 0.58, vUv.y);
        float cloudWisp = vnoise(vec2(vUv.x * 5.2 + uTime * 0.008, vUv.y * 4.5));
        float distVeil = mix(0.56, 0.18, smoothstep(0.14, 0.80, vUv.y)) + lowerCloudMask * (0.18 + 0.18 * cloudWisp);
        col = mix(col, cosmicVeil, clamp(distVeil, 0.0, 0.78));
        col *= mix(vec3(0.95, 0.94, 1.02), vec3(0.72, 0.74, 0.94), uBsDoubt * 0.62);

        // Gentle luminance-preserving eye contrast (zero artificial purple/blue blotch!)
        float purpleEye = smoothstep(0.14, 0.34, (texSRGB.b + texSRGB.r * 0.72) * 0.5 - texSRGB.g)
                        * smoothstep(0.71, 0.735, vUv.y)
                        * (1.0 - smoothstep(0.765, 0.79, vUv.y))
                        * smoothstep(0.34, 0.40, vUv.x)
                        * (1.0 - smoothstep(0.60, 0.66, vUv.x));
        float eyePulse = 0.92 + 0.08 * sin(uTime * 1.4);
        col += srgbToLinear(texSRGB.rgb) * purpleEye * (0.28 + uBsEyeGlow * 0.22) * eyePulse;

        // Subtle pinpoint twinkle strictly on her OWN painted white star dots inside the nebula bust (ZERO blocky noise blobs!)
        float inBust = (1.0 - smoothstep(0.52, 0.58, vUv.y)) * smoothstep(0.05, 0.15, vUv.y);
        float paintedStar = smoothstep(0.66, 0.90, min(texSRGB.r, min(texSRGB.g, texSRGB.b))) * inBust;
        float twinkle = 0.75 + 0.25 * sin(uTime * 2.2 + vUv.x * 45.0 + vUv.y * 37.0);
        col += vec3(0.45, 0.55, 0.95) * paintedStar * twinkle * 0.55;

        // Sector 02 (Dark Forest): Dim & veil Alicia deeply behind the canopy pillars so she looms faintly in the upper dark sky!
        if (uForestDim > 0.01) {
          vec3 forestSkyMist = vec3(0.018, 0.024, 0.038);
          col = mix(col, col * vec3(0.42, 0.48, 0.62), uForestDim * 0.85);
          col = mix(col, forestSkyMist, uForestDim * 0.42);
        }

        gl_FragColor = vec4(clamp(col, vec3(0.0), vec3(3.5)), alpha * mix(0.98, 0.82, uForestDim));
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 1;
  mesh.frustumCulled = false;

  // Positioned slightly right (+X, toward the East Big Toe) with a subtle rightward anatomical lean (-7.7°)
  // so the player immediately feels they are down on Alicia's RIGHT FOOT gazing up toward her body!
  const posX = 430;
  const posZ = -2920;
  mesh.position.set(posX, 265, posZ);
  mesh.rotation.order = 'YXZ';
  mesh.rotation.y = -Math.atan2(posX, -posZ); // Face camera origin cleanly with zero foreshortening
  mesh.rotation.x = 0.06;
  mesh.rotation.z = -0.135; // Gentle natural rightward lean (~-7.7°) matching right-foot perspective!

  const blendShapes = {
    doubt: 0.0,
    eyeGlow: 0.55,
    breath: 0.0,
  };

  return {
    mesh,
    material: mat,
    texCalm,
    texDoubt,
    baseY: mesh.position.y,
    blendShapes,
    setBlendShape(name, value) {
      if (name in blendShapes) {
        blendShapes[name] = THREE.MathUtils.clamp(value, 0.0, 1.0);
      }
    },
  };
}

/**
 * Independent Sector 02 (黑暗森林) Horizon-Peeking Upper-Head Giantess Rig:
 * Completely decoupled from Sector 01's full-bust sky portrait (`giantess`) so each map
 * controls its own distance, scale, atmospheric veil & horizon crop independently!
 * Matches `黑暗森陵.jpg`: ONLY her massive upper head (horns, silver bangs, forehead & eyes)
 * looms above the misty horizon behind the dark vertical hair columns.
 */
function createDarkForestHorizonHead(texCalm, texDoubt) {
  const fullH = 6200;
  const fullW = fullH * 0.75;
  const uvMinY = 0.62; // Crop sub-plane cleanly to upper head/face only (eyes ≈ 0.75, crown ≈ 0.85, horns ≈ 0.96)
  const subH = fullH * (1.0 - uvMinY);

  const geo = new THREE.PlaneGeometry(fullW, subH, 24, 16);
  const pos = geo.attributes.position;
  const uvAttr = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    pos.setZ(i, (x * x) * 0.00006);
    const rawV = uvAttr.getY(i);
    uvAttr.setY(i, uvMinY + rawV * (1.0 - uvMinY));
  }
  geo.computeVertexNormals();

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthTest: true,
    depthWrite: false,
    uniforms: {
      uTexCalm: { value: texCalm },
      uTexDoubt: { value: texDoubt },
      uBsDoubt: { value: 1.0 },
      uBsEyeGlow: { value: 0.55 },
      uBsBreath: { value: 0.0 },
      uTime: { value: 0.0 },
      uIsLive2D: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      uniform float uBsBreath;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        p.y += uBsBreath * 10.0 * smoothstep(0.66, 0.90, uv.y);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uTexCalm;
      uniform sampler2D uTexDoubt;
      uniform float uBsDoubt;
      uniform float uBsEyeGlow;
      uniform float uTime;
      uniform float uIsLive2D;
      varying vec2 vUv;

      vec3 srgbToLinear(vec3 c) { return pow(max(c, vec3(0.0001)), vec3(2.2)); }

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        vec4 cCalm = texture2D(uTexCalm, vUv);
        vec4 cDoubt = texture2D(uTexDoubt, vUv);
        vec4 texSRGB = mix(cCalm, cDoubt, clamp(uBsDoubt, 0.0, 1.0));
        if (texSRGB.a < 0.22) discard;

        // Soft billowing horizon mist engulfing everything below her eyes / upper cheeks!
        // Threshold sits below her lower eyelids (~0.725) so her drawn eyes stay 100% crisp & unclipped!
        float wisp = vnoise(vec2(vUv.x * 6.5 + uTime * 0.012, vUv.y * 9.0)) * 0.65
                   + vnoise(vec2(vUv.x * 13.0 - uTime * 0.009, vUv.y * 16.0)) * 0.35;
        float horizonReveal = smoothstep(0.655, 0.720, vUv.y + (wisp - 0.5) * 0.024);
        float topSoft = smoothstep(1.0, 0.985, vUv.y);
        float edgeClean = smoothstep(0.28, 0.86, texSRGB.a);
        float alpha = edgeClean * topSoft * horizonReveal;
        if (alpha < 0.012) discard;

        // Cool chiaroscuro Dark Forest grading: pure hand-drawn artwork (ZERO artificial eye glow blotches!)
        vec3 srgbRgb = uIsLive2D > 0.5 ? (texSRGB.rgb / max(texSRGB.a, 0.001)) : texSRGB.rgb;
        vec3 col = srgbToLinear(srgbRgb) * 0.48;
        float topRim = smoothstep(0.68, 0.92, vUv.y);
        col *= mix(vec3(0.56, 0.62, 0.74), vec3(0.78, 0.82, 0.94), topRim);

        // Cold horizon fog rises smoothly right below her lower eyelashes
        vec3 horizonMist = vec3(0.044, 0.056, 0.078);
        float mistBand = 1.0 - smoothstep(0.665, 0.750, vUv.y + (wisp - 0.5) * 0.022);
        col = mix(col, horizonMist, clamp(0.18 + mistBand * 0.68, 0.0, 0.88));

        gl_FragColor = vec4(clamp(col, vec3(0.0), vec3(1.8)), alpha * 0.92);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'Sector02_HorizonHead_Giantess';
  mesh.renderOrder = 1;
  mesh.frustumCulled = false;
  mesh.visible = false;

  const posX = -590;
  const posZ = -3200;
  mesh.position.set(posX, 150, posZ);
  mesh.rotation.order = 'YXZ';
  mesh.rotation.y = -Math.atan2(posX, -posZ);
  mesh.rotation.x = 0.04;
  mesh.rotation.z = -0.025;

  return {
    mesh,
    material: mat,
    baseY: mesh.position.y,
  };
}

function createInterstellarMistCurtain() {
  const geo = new THREE.PlaneGeometry(4600, 1850);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthTest: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    uniforms: {
      uTime: { value: 0 },
      uMoodDoubt: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uMoodDoubt;
      varying vec2 vUv;

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 3; i++) {
          v += a * vnoise(p);
          p *= 2.05;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 p = vUv * vec2(3.8, 2.0) + vec2(uTime * 0.008, -uTime * 0.002);
        float n = fbm(p);
        float edgeX = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.78, vUv.x);
        float edgeY = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.48, vUv.y);
        float veil = smoothstep(0.32, 0.86, n) * edgeX * edgeY;
        vec3 col = mix(vec3(0.012, 0.014, 0.028), vec3(0.016, 0.010, 0.036), uMoodDoubt);
        float a = clamp(veil * 0.40, 0.0, 0.42);
        if (a < 0.004) discard;
        gl_FragColor = vec4(col, a);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(320, 260, -2150);
  mesh.renderOrder = 2.5;
  mesh.frustumCulled = false;
  return { mesh, material: mat };
}

/**
 * Camera/Ship-Following Toroidal Wrapping 3D Floating Stardust & Dermal Dust Box (THREE.Points):
 * - 960 crisp floating dust motes continuously wrap seamlessly inside a 150×82×150 volume centered
 *   around the camera/starship directly on the GPU — zero CPU loop, constant 3D speed sensation
 *   everywhere across the 3x colossal canyon!
 * - Dust particles inside the starship's forward floodlight beam catch warm golden light!
 */
export function createAtmosphericMotes() {
  const count = 960;
  const boxX = 150.0;
  const boxY = 82.0;
  const boxZ = 150.0;

  const positions = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  const sizes = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    positions[i * 3 + 0] = (Math.random() - 0.5) * boxX;
    positions[i * 3 + 1] = (Math.random() - 0.5) * boxY;
    positions[i * 3 + 2] = (Math.random() - 0.5) * boxZ;
    phases[i] = Math.random() * Math.PI * 2;
    sizes[i] = 0.65 + Math.random() * 1.15;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uAnchor: { value: new THREE.Vector3(0, 12, 460) },
      uBoxSize: { value: new THREE.Vector3(boxX, boxY, boxZ) },
      uFlashPos: { value: new THREE.Vector3(0, 12, 460) },
      uFlashDir: { value: new THREE.Vector3(0, 0, -1) },
      uFlashEnabled: { value: 1.0 },
      uBaseColor: { value: new THREE.Color(0.76, 0.72, 0.88) },
      uFlashColor: { value: new THREE.Color(1.45, 1.12, 0.74) },
    },
    vertexShader: /* glsl */ `
      attribute float aPhase;
      attribute float aSize;
      uniform float uTime;
      uniform vec3 uAnchor;
      uniform vec3 uBoxSize;
      uniform vec3 uFlashPos;
      uniform vec3 uFlashDir;
      uniform float uFlashEnabled;

      varying float vAlpha;
      varying float vBeamLit;

      void main() {
        vec3 halfBox = uBoxSize * 0.5;
        // Subtle organic canyon air-current drift before toroidal wrapping around camera/ship!
        vec3 drifted = position + vec3(
          sin(uTime * 0.28 + aPhase) * 2.8 + uTime * 0.55,
          cos(uTime * 0.22 + aPhase * 1.37) * 1.6 + uTime * 0.22,
          sin(uTime * 0.19 + aPhase * 0.73) * 2.4
        );

        vec3 rel = mod(drifted - uAnchor + halfBox, uBoxSize) - halfBox;
        vec3 worldP = uAnchor + rel;

        // Smooth edge fade near outer box boundaries so wrapped motes NEVER pop in/out!
        vec3 boxNorm = abs(rel) / max(halfBox, vec3(1.0));
        float edgeFade = (1.0 - smoothstep(0.68, 0.98, boxNorm.x))
                       * (1.0 - smoothstep(0.65, 0.98, boxNorm.y))
                       * (1.0 - smoothstep(0.68, 0.98, boxNorm.z));

        // Illuminate dust motes caught inside the starship's forward searchlight cone!
        float beamLit = 0.0;
        if (uFlashEnabled > 0.5) {
          vec3 toP = worldP - uFlashPos;
          float fDist = length(toP);
          vec3 fDir = toP / max(fDist, 0.001);
          float spot = smoothstep(0.84, 0.975, dot(fDir, normalize(uFlashDir)));
          float atten = 1.0 / (1.0 + 0.015 * fDist + 0.0005 * fDist * fDist);
          beamLit = clamp(spot * atten * 2.4, 0.0, 1.0);
        }
        vBeamLit = beamLit;

        vec4 mvPosition = viewMatrix * vec4(worldP, 1.0);
        float dist = -mvPosition.z;
        float nearFade = smoothstep(2.2, 8.5, dist);
        float twinkle = 0.65 + 0.35 * sin(uTime * 1.35 + aPhase * 3.1);

        gl_PointSize = clamp((135.0 * aSize * (1.0 + beamLit * 0.45)) / max(dist, 1.5), 1.3, 5.2);
        vAlpha = edgeFade * nearFade * (0.20 + beamLit * 0.58) * twinkle;
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uBaseColor;
      uniform vec3 uFlashColor;
      varying float vAlpha;
      varying float vBeamLit;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float soft = smoothstep(0.5, 0.06, d);
        vec3 col = mix(uBaseColor, uFlashColor, vBeamLit);
        float a = clamp(soft * vAlpha, 0.0, 0.85);
        if (a < 0.004) discard;
        gl_FragColor = vec4(clamp(col * a, vec3(0.0), vec3(2.2)), a);
      }
    `,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return {
    points,
    update(time, anchorPos, flashPos, flashDir, flashEnabled) {
      mat.uniforms.uTime.value = time;
      if (anchorPos) mat.uniforms.uAnchor.value.copy(anchorPos);
      if (flashPos) mat.uniforms.uFlashPos.value.copy(flashPos);
      if (flashDir) mat.uniforms.uFlashDir.value.copy(flashDir);
      mat.uniforms.uFlashEnabled.value = flashEnabled ? 1.0 : 0.0;
    },
  };
}

export function createCelestialSkyAndGiantess() {
  const celestialGroup = new THREE.Group();

  const skyDome = createCosmicSkyDome();
  const giantess = createGiantessCosmicRig();
  // Head-only Dark Forest horizon rig always uses 3:4 portrait giantess_cosmic_doubt.png (cropped uvMinY = 0.62 strictly above neck!)
  const forestHead = createDarkForestHorizonHead(giantess.texDoubt, giantess.texDoubt);
  const mistCurtain = createInterstellarMistCurtain();

  celestialGroup.add(skyDome.mesh);
  celestialGroup.add(giantess.mesh);
  celestialGroup.add(forestHead.mesh);
  celestialGroup.add(mistCurtain.mesh);

  let isForestMode = false;

  const skyRaycaster = new THREE.Raycaster();
  const ndcVec = new THREE.Vector2();

  return {
    celestialGroup,
    giantess,
    forestHead,
    raycastGiantess(ndcX, ndcY, cam) {
      const targetMesh = isForestMode ? forestHead.mesh : giantess.mesh;
      if (!targetMesh || !targetMesh.visible || !cam) return null;
      celestialGroup.updateMatrixWorld(true);
      ndcVec.set(ndcX, ndcY);
      skyRaycaster.setFromCamera(ndcVec, cam);
      const hits = skyRaycaster.intersectObject(targetMesh, false);
      if (!hits || hits.length === 0 || !hits[0].uv) return null;
      const uv = hits[0].uv;
      // Exclude outer transparent sky margins
      if (isForestMode) {
        if (uv.x < 0.14 || uv.x > 0.86 || uv.y < 0.65 || uv.y > 0.98) return null;
        return { slotKey: 'frontal', nx: (uv.x - 0.5) * 2, ny: ((uv.y - 0.82) / 0.18) };
      }
      if (uv.x < 0.12 || uv.x > 0.88 || uv.y < 0.06 || uv.y > 0.96) return null;
      return { slotKey: 'lowangle', nx: (uv.x - 0.5) * 2, ny: (0.5 - uv.y) * 2 };
    },
    setBlendShape(name, value) {
      giantess.setBlendShape(name, value);
    },
    setGiantessScale(scaleMult) {
      giantess.mesh.scale.setScalar(scaleMult);
      giantess.mesh.position.y = giantess.baseY * scaleMult;
      forestHead.mesh.scale.setScalar(scaleMult);
      forestHead.mesh.position.y = forestHead.baseY * scaleMult;
    },
    setDarkForestAtmosphere(isDarkForest) {
      isForestMode = Boolean(isDarkForest);
      // Sector 01 & Sector 02 use completely independent Giantess sky rigs!
      giantess.mesh.visible = !isForestMode;
      giantess.material.uniforms.uForestDim.value = 0.0;
      forestHead.mesh.visible = isForestMode;
      mistCurtain.mesh.visible = !isForestMode;
    },
    update(time, moodMix, cameraPosition, sunDir) {
      celestialGroup.position.set(cameraPosition.x, cameraPosition.y, cameraPosition.z);

      skyDome.material.uniforms.uTime.value = time;
      skyDome.material.uniforms.uMoodDoubt.value = moodMix;
      if (sunDir) skyDome.material.uniforms.uSunDir.value.copy(sunDir);

      mistCurtain.material.uniforms.uTime.value = time;
      mistCurtain.material.uniforms.uMoodDoubt.value = moodMix;

      const breathWave = 0.5 + 0.5 * Math.sin(time * 0.42);
      giantess.blendShapes.doubt = moodMix;
      giantess.blendShapes.breath = breathWave;

      if (isForestMode) {
        const fm = forestHead.material.uniforms;
        fm.uTime.value = time;
        fm.uBsDoubt.value = moodMix;
        fm.uBsEyeGlow.value = giantess.blendShapes.eyeGlow;
        fm.uBsBreath.value = breathWave;
      } else {
        const gm = giantess.material.uniforms;
        gm.uTime.value = time;
        gm.uBsDoubt.value = moodMix;
        gm.uBsEyeGlow.value = giantess.blendShapes.eyeGlow;
        gm.uBsBreath.value = breathWave;
      }
    },
    setLive2DTexture(slotKey, tex) {
      if (slotKey === 'frontal') {
        const fm = forestHead.material.uniforms;
        if (tex) {
          fm.uTexCalm.value = tex;
          fm.uTexDoubt.value = tex;
          fm.uIsLive2D.value = 1.0;
        } else {
          fm.uTexCalm.value = giantess.texDoubt;
          fm.uTexDoubt.value = giantess.texDoubt;
          fm.uIsLive2D.value = 0.0;
        }
      } else if (slotKey === 'lowangle') {
        const gm = giantess.material.uniforms;
        if (tex) {
          gm.uTexCalm.value = tex;
          gm.uTexDoubt.value = tex;
          gm.uIsLive2D.value = 1.0;
        } else {
          gm.uTexCalm.value = giantess.texCalm;
          gm.uTexDoubt.value = giantess.texDoubt;
          gm.uIsLive2D.value = 0.0;
        }
      }
    },
  };
}
