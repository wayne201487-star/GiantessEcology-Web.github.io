import * as THREE from 'three';

function hash2(ix, iz) {
  const n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function noise2D(x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3.0 - 2.0 * fx);
  const uz = fz * fz * (3.0 - 2.0 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function fbm2D(x, z, octaves = 4) {
  let val = 0.0;
  let amp = 0.5;
  let freq = 1.0;
  for (let i = 0; i < octaves; i++) {
    val += amp * noise2D(x * freq, z * freq);
    freq *= 2.02;
    amp *= 0.5;
  }
  return val;
}

export const terrainConfig = {
  // 3x Grand-Scale Megalophobia Chunked LOD Terrain (8x8 THREE.LOD chunks + 4-quadrant far horizon ring!)
  chunkGrid: 8,         // 8x8 = 64 independent frustum-culled LOD terrain chunks
  coreHalfExtent: 2160, // [-2160, +2160] core (540m x 540m per chunk)
  lod0Segs: 36,         // Near: 15m vertex spacing (full crisp dermal ridges)
  lod1Segs: 18,         // Mid:  30m vertex spacing (-75% tris, soft mipmap + fading detail)
  lod2Segs: 9,          // Far:  60m vertex spacing (-94% tris, ultra-light soft matte shader)
  lod1Dist: 640,        // Chunk-center switch distance -> LOD1
  lod2Dist: 1240,       // Chunk-center switch distance -> LOD2 (nearest vert >= 858m where fineLightFade=0!)
  skirtDrop: 28.0,      // Seamless downward vertical edge skirts prevent any LOD T-junction cracks
  horizonExtent: 9000,
  ridgeHeightScale: 1.0,
};

/**
 * Smooth-Ridged Sine (`1 - sqrt(sin^2 + eps)`):
 * Gives dramatic steep canyon walls & deep parallel valleys WITHOUT C0 triangular sawtooth cusps!
 */
function smoothRidged(phase, roundness = 0.085) {
  const s = Math.sin(phase);
  const r = 1.0 - Math.sqrt(s * s + roundness) / Math.sqrt(1.0 + roundness);
  return THREE.MathUtils.clamp(r / (1.0 - Math.sqrt(roundness / (1.0 + roundness))), 0.0, 1.0);
}

/**
 * 3x Monumental Megalophobia Parallel Dermal Mountain Ranges:
 * - Domain-warped smooth-ridged sine/noise carves sweeping, silky-smooth parallel epidermal mountain
 *   chains (75m–125m tall single ridges — 15~25x starship height!) separated by deep shadowed canyons!
 * - Sweeping East/West lower foothills climb naturally toward the colossal upright planetary toe walls,
 *   while the central North-South canyon gorge frames receding parallel mountain tiers & Alicia cleanly.
 */
export function sampleTerrainHeight(x, z, ridgeScale = terrainConfig.ridgeHeightScale) {
  const distFromOrigin = Math.hypot(x, z);

  // 1. 3x Sweeping North-South Interdigital Grand Canyon Basin between East (+X) and West (-X) colossal toes
  const canyonCenter = Math.sin(z * 0.0014 + 0.35) * 98.0 + Math.cos(z * 0.00075) * 52.0;
  const dx = x - canyonCenter;
  const absDx = Math.abs(dx);

  // Towering flanking toe-foothill mountain walls rising hundreds of meters on East & West!
  const valleyHalfW = 240.0;
  const flankT = THREE.MathUtils.smoothstep(absDx, valleyHalfW, 2100.0);
  const flankMax = dx > 0 ? 490.0 : 450.0;
  const flankRise = Math.pow(flankT, 1.48) * flankMax;

  // Deep central grand-canyon gorge (-86m) so dark-purple warm-grey Height Fog pools thick below & sightlines stay grand!
  const centralBasin = -86.0 * Math.exp(-Math.pow((z + 60.0) / 560.0, 2.0)) * (1.0 - flankT * 0.72);
  const farRangeTier = 62.0 * Math.exp(-Math.pow((z + 1320.0) / 560.0, 2.0));

  const horizonFade = 1.0 - THREE.MathUtils.smoothstep(distFromOrigin, 2850.0, 7800.0);

  // 2. High-Amplitude Domain-Warped Parallel Dermatoglyphic Mountain Ridges (Silky-Smooth Ridged Sine!)
  // Broad low-frequency domain warp bends parallel chains organically with zero grid aliasing!
  const warpX = (fbm2D(x * 0.00075 + 2.3, z * 0.00075 - 1.6, 3) - 0.5) * 320.0;
  const warpZ = (fbm2D(x * 0.00075 - 4.9, z * 0.00075 + 3.4, 3) - 0.5) * 320.0;

  // Broad mountain-chain height modulation (ridges soar higher along canyon flanks, slightly lower along center floor)
  const canyonAxisScale = 0.68 + 0.48 * THREE.MathUtils.smoothstep(absDx, 85.0, 380.0);
  const ridgeEnvelope = (0.64 + 0.58 * fbm2D(x * 0.00095 - 3.2, z * 0.00095 + 8.1, 3)) * canyonAxisScale;

  // Concentric sweeping toe-pad fingerprint flow across the 3x canyon (wavelength ~290m -> 24+ grid verts per ridge!)
  const fx = (x + warpX) - 1180.0;
  const fz = (z + warpZ) * 0.78 + 260.0;
  const rFlow = Math.hypot(fx, fz);

  const ridgedWaveA = smoothRidged(rFlow * 0.0108 + (z + warpZ) * 0.0042, 0.095);
  const primaryRidge = Math.pow(ridgedWaveA, 1.32) * 96.0 * ridgeEnvelope;

  // Secondary oblique organic dermal fold (broad ~235m wavelength -> rich geological sub-ridges, zero spiky noise!)
  const subPhase = (x + warpZ * 0.45) * 0.0125 - (z + warpX * 0.40) * 0.0145;
  const ridgedWaveB = smoothRidged(subPhase, 0.14);
  const secondaryRidge = Math.pow(ridgedWaveB, 1.40) * 24.0 * (0.65 + 0.45 * ridgeEnvelope);

  // Sweeping deep anatomical flexion gorges cutting dramatic shadowed chasms between parallel skin chains
  const cWarp = (fbm2D(x * 0.0010 + 7.1, z * 0.0010 - 2.8, 3) - 0.5) * 150.0;
  const cWave = Math.sqrt(Math.pow(Math.sin((z + cWarp + x * 0.20) * 0.0046), 2.0) + 0.015);
  const deepFlexGorge = -Math.pow(1.0 - THREE.MathUtils.smoothstep(cWave, 0.12, 0.44), 1.85) * 52.0;

  const macroFlesh = (fbm2D(x * 0.0008 + 11.4, z * 0.0008 - 6.7, 3) - 0.5) * 48.0;

  // Carve a natural deep fly-in canyon floor right at the southern launch corridor (x=0, z=460)
  const spawnDist = Math.hypot((x - 0.0) * 1.45, (z - 460.0) * 0.72);
  const spawnCorridor = 0.18 + 0.82 * THREE.MathUtils.smoothstep(spawnDist, 42.0, 210.0);
  const spawnFloorCarve = -32.0 * Math.exp(-Math.pow(spawnDist / 105.0, 2.0));

  const ridgeDistFade = 1.0 - THREE.MathUtils.smoothstep(distFromOrigin, 2450.0, 6800.0) * 0.85;
  const ridges = (primaryRidge + secondaryRidge + deepFlexGorge) * ridgeScale * spawnCorridor * ridgeDistFade;

  const beyondCore = Math.max(0.0, distFromOrigin - 2000.0);
  const planetaryDrop = -beyondCore * beyondCore * 0.0000048;

  return (flankRise + centralBasin + farRangeTier + macroFlesh) * horizonFade + ridges + spawnFloorCarve + planetaryDrop;
}

/**
 * 4-Point Cardinal Terrain Height Sampling -> Exact Surface Normal & Slope Angle (degrees).
 */
export function sampleTerrainNormalAndSlope(x, z, sampleDist = 4.0) {
  const hC = sampleTerrainHeight(x, z);
  const hL = sampleTerrainHeight(x - sampleDist, z);
  const hR = sampleTerrainHeight(x + sampleDist, z);
  const hB = sampleTerrainHeight(x, z - sampleDist);
  const hF = sampleTerrainHeight(x, z + sampleDist);

  const normal = new THREE.Vector3(hL - hR, 2.0 * sampleDist, hB - hF).normalize();
  const slopeDeg = THREE.MathUtils.radToDeg(Math.acos(THREE.MathUtils.clamp(normal.y, -1.0, 1.0)));
  return { x, z, y: hC, normal, slopeDeg };
}

/**
 * Slope-Filtered Ground Placement Finder:
 * Prefers gentle valleys/terraces (`slopeDeg <= maxSlopeDeg`, default 22°).
 * Retries up to `maxRetries` spiral-jittered candidates around `(targetX, targetZ)` and falls back
 * to the gentlest slope discovered so props & ruins never jam awkwardly into steep cliff walls.
 */
export function findGentleTerrainSpot(targetX, targetZ, options = {}) {
  const {
    maxSlopeDeg = 22.0,
    searchRadius = 85.0,
    maxRetries = 28,
    sampleDist = 4.0,
    rand = Math.random,
    boundsX = 720.0,
    boundsZMin = -820.0,
    boundsZMax = 575.0,
  } = options;

  const clampX = (v) => THREE.MathUtils.clamp(v, -boundsX, boundsX);
  const clampZ = (v) => THREE.MathUtils.clamp(v, boundsZMin, boundsZMax);

  let best = sampleTerrainNormalAndSlope(clampX(targetX), clampZ(targetZ), sampleDist);
  if (best.slopeDeg <= maxSlopeDeg) return best;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    const frac = attempt / maxRetries;
    const rad = searchRadius * (0.18 + 0.82 * Math.sqrt(frac));
    const ang = attempt * 2.3999632 + rand() * 0.85; // Golden-angle spiral + deterministic jitter
    const cx = clampX(targetX + Math.cos(ang) * rad);
    const cz = clampZ(targetZ + Math.sin(ang) * rad);
    const cand = sampleTerrainNormalAndSlope(cx, cz, sampleDist);
    if (cand.slopeDeg < best.slopeDeg) best = cand;
    if (cand.slopeDeg <= maxSlopeDeg) return cand;
  }

  return best;
}

const _upAxis = new THREE.Vector3(0, 1, 0);
const _tiltAxis = new THREE.Vector3();
const _qTilt = new THREE.Quaternion();
const _qYaw = new THREE.Quaternion();

/**
 * Gently aligns an object's up-vector toward the terrain normal, strictly clamping tilt <= `maxTiltDeg`
 * (default 15°) while preserving its yaw heading — grounds rocks & structures cleanly without tipping!
 */
export function alignObjectToSlope(obj, normal, yawRad = 0, maxTiltDeg = 15.0) {
  _qYaw.setFromAxisAngle(_upAxis, yawRad);
  const ny = THREE.MathUtils.clamp(normal.y, -1.0, 1.0);
  const fullAngle = Math.acos(ny);
  const maxRad = THREE.MathUtils.degToRad(maxTiltDeg);
  const clampedAngle = Math.min(fullAngle, maxRad);

  if (clampedAngle > 0.001) {
    _tiltAxis.crossVectors(_upAxis, normal);
    if (_tiltAxis.lengthSq() > 0.00001) {
      _tiltAxis.normalize();
      _qTilt.setFromAxisAngle(_tiltAxis, clampedAngle);
      obj.quaternion.copy(_qTilt).multiply(_qYaw);
      return;
    }
  }
  obj.quaternion.copy(_qYaw);
}

/**
 * Precomputes sweeping space-opera raymarched cast mountain shadows against the low grazing cosmic sun!
 */
function computeTerrainSelfShadow(x, y, z, ridgeScale, sunDir) {
  let minLight = 1.0;
  const steps = [26, 62, 115, 190, 290, 420, 580];
  for (let s = 0; s < steps.length; s++) {
    const dist = steps[s];
    const sx = x + sunDir.x * dist;
    const sz = z + sunDir.z * dist;
    const rayY = y + sunDir.y * dist;
    const terrainY = sampleTerrainHeight(sx, sz, ridgeScale);
    const diff = terrainY - rayY;
    if (diff > 0.0) {
      const occl = THREE.MathUtils.clamp(1.0 - diff / (dist * 0.22 + 5.5), 0.06, 1.0);
      if (occl < minLight) minLight = occl;
    }
  }
  return minLight;
}

/**
 * Near/Mid 3x Megalophobia HDR Human Skin Canyon Shader (LOD0 & LOD1 chunks):
 * - Hardware Mipmap LOD Bias (`texture2D(..., mipBias)`) smoothly drops distant reads to lower-res
 *   mipmap levels (faster GPU texture cache + natural soft-focus aerial depth).
 * - Distance-gated branching skips micro/near/normal/Voronoi/specular/Fresnel/SSS/floodlight math
 *   once pixels recede past mid-range (`fineLightFade -> 0` by 860m), matching `farSoftMat` seamlessly!
 * - Analytical Volumetric Valley Height Fog + matched THREE.FogExp2 recession.
 */
function createPlanetarySkinMaterial(albedoTex, normalTex) {
  const sharedUniforms = {
    uTime: { value: 0 },
    uAlbedoMap: { value: albedoTex },
    uNormalMap: { value: normalTex },
    uSunDir: { value: new THREE.Vector3(-0.42, 0.24, 0.87).normalize() },
    uSunColor: { value: new THREE.Color(0.96, 0.77, 0.68) },
    uSkyFillTop: { value: new THREE.Color(0.055, 0.048, 0.088) },
    uSkyFillBot: { value: new THREE.Color(0.014, 0.011, 0.020) },
    uHorizonGlow: { value: new THREE.Color(0.082, 0.068, 0.094) }, // Dark purple warm-grey FogExp2 base!
    uFogDensity: { value: 0.00105 },
    uFlashPos: { value: new THREE.Vector3(0, 12, 460) },
    uFlashDir: { value: new THREE.Vector3(0, 0, -1) },
    uFlashEnabled: { value: 1.0 },
    uMoodDoubt: { value: 0.0 },
  };

  const nearMidMat = new THREE.ShaderMaterial({
    uniforms: sharedUniforms,
    vertexShader: /* glsl */ `
      attribute float aCrease;
      attribute float aRidgeMask;
      attribute float aSunShadow;

      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying float vCrease;
      varying float vRidgeMask;
      varying float vSunShadow;

      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vNormal = normalize(mat3(modelMatrix) * normal);
        vCrease = aCrease;
        vRidgeMask = aRidgeMask;
        vSunShadow = aSunShadow;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform sampler2D uAlbedoMap;
      uniform sampler2D uNormalMap;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uSkyFillTop;
      uniform vec3 uSkyFillBot;
      uniform vec3 uHorizonGlow;
      uniform float uFogDensity;
      uniform vec3 uFlashPos;
      uniform vec3 uFlashDir;
      uniform float uFlashEnabled;
      uniform float uMoodDoubt;

      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying float vCrease;
      varying float vRidgeMask;
      varying float vSunShadow;

      float safePow(float x, float e) { return pow(max(x, 0.0001), e); }
      vec3 srgbToLinear(vec3 c) { return pow(max(c, vec3(0.0001)), vec3(2.2)); }

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      vec2 hash22(vec2 p) {
        vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
        p3 += dot(p3, p3.yzx + 33.33);
        return fract((p3.xx + p3.yz) * p3.zy);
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

      float voronoiEdge(vec2 p) {
        vec2 n = floor(p);
        vec2 f = fract(p);
        float md1 = 8.0;
        float md2 = 8.0;
        for (int j = -1; j <= 1; j++) {
          for (int i = -1; i <= 1; i++) {
            vec2 g = vec2(float(i), float(j));
            vec2 o = hash22(n + g);
            vec2 r = g + o - f;
            float d = dot(r, r);
            if (d < md1) { md2 = md1; md1 = d; }
            else if (d < md2) { md2 = d; }
          }
        }
        return smoothstep(0.0, 0.22, sqrt(max(md2, 0.0)) - sqrt(max(md1, 0.0)));
      }

      void main() {
        vec3 viewVec = cameraPosition - vWorldPos;
        float dist = length(viewVec);
        vec3 V = viewVec / max(dist, 0.0001);

        vec3 Ngeom = normalize(vNormal);
        float slope = 1.0 - clamp(Ngeom.y, 0.0, 1.0);

        // Distance weights + Hardware Mipmap Downsampling Bias (softer, faster lower-res mips at range!)
        float mipBias       = smoothstep(140.0, 960.0, dist) * 3.8;
        float cellW         = 1.0 - smoothstep(2.0, 42.0, dist);
        float microW        = 1.0 - smoothstep(4.0, 72.0, dist);
        float nearW         = 1.0 - smoothstep(40.0, 360.0, dist);
        float fineLightFade = 1.0 - smoothstep(260.0, 860.0, dist);

        // Mid/far base skin albedo always uses positive mipBias so far mountains read low-res blurred mips!
        vec2 uvMid = vWorldPos.xz * 0.0072;
        vec3 albMid = texture2D(uAlbedoMap, uvMid, mipBias).rgb;

        vec3 rawPhoto = albMid;
        vec3 N = Ngeom;
        float microRelief = 0.5;
        float skinCell = 1.0;

        // Distance-gated Fine Normal Maps & Near Triplanar Detail (completely skipped beyond 860m!)
        if (fineLightFade > 0.005) {
          float flowA = vnoise(vWorldPos.xz * 0.0075) * 0.34;
          float flowB = vnoise(vWorldPos.xz * 0.0075 + vec2(5.2, -3.7)) * 0.34;

          vec4 nrmMid = texture2D(uNormalMap, uvMid + vec2(-flowB * 0.5, flowA * 0.5), mipBias * 0.85);
          vec3 nMid = nrmMid.rgb * 2.0 - 1.0;
          vec3 nAccum = vec3(nMid.x, 0.0, nMid.y) * (0.32 * fineLightFade);
          float reliefAccum = mix(0.5, nrmMid.a, fineLightFade) * 0.26 + 0.5 * 0.74;

          if (nearW > 0.005) {
            vec2 uvTopNear  = vWorldPos.xz * 0.036 + vec2(flowA, flowB);
            vec2 uvSideNear = vec2((vWorldPos.x + vWorldPos.z) * 0.024, vWorldPos.y * 0.034) + vec2(flowB, flowA);
            float sideBlend = smoothstep(0.14, 0.58, slope);
            vec3 albTop  = texture2D(uAlbedoMap, uvTopNear, mipBias * 0.5).rgb;
            vec3 albSide = texture2D(uAlbedoMap, uvSideNear, mipBias * 0.5).rgb;
            vec4 nrmTop  = texture2D(uNormalMap, uvTopNear, mipBias * 0.5);
            vec4 nrmSide = texture2D(uNormalMap, uvSideNear, mipBias * 0.5);

            vec3 realAlbNear = mix(albTop, albSide, sideBlend);
            vec4 realNrmNear = mix(nrmTop, nrmSide, sideBlend);
            rawPhoto = mix(albMid, realAlbNear, nearW * 0.68);

            vec3 nNear = realNrmNear.rgb * 2.0 - 1.0;
            nAccum += vec3(nNear.x, 0.0, nNear.y) * (0.64 * nearW);
            reliefAccum += (realNrmNear.a - 0.5) * nearW * 0.54;
          }

          if (microW > 0.005) {
            vec2 uvMicro = vWorldPos.xz * 0.145 + vec2(flowB * 0.4, -flowA * 0.4);
            vec4 nrmMic  = texture2D(uNormalMap, uvMicro);
            vec3 nMic    = nrmMic.rgb * 2.0 - 1.0;
            nAccum += vec3(nMic.x, 0.0, nMic.y) * (0.30 * microW);
            reliefAccum += (nrmMic.a - 0.5) * microW * 0.20;
          }

          if (cellW > 0.01) {
            vec2 cp = vWorldPos.xz * 0.62;
            skinCell = voronoiEdge(cp);
            float cx = voronoiEdge(cp + vec2(0.06, 0.0));
            float cz = voronoiEdge(cp + vec2(0.0, 0.06));
            nAccum += vec3((skinCell - cx) * 3.0, 0.0, (skinCell - cz) * 3.0) * (0.20 * cellW);
          }

          N = normalize(Ngeom + nAccum);
          microRelief = reliefAccum;
        }

        // Moody Fair Porcelain-Peach Human Skin Albedo (identical base formula in farSoftMat!)
        float pLuma = dot(rawPhoto, vec3(0.299, 0.587, 0.114));
        vec3 softPhotoSRGB = mix(vec3(pLuma), rawPhoto, 0.50) * vec3(1.06, 1.02, 1.03);
        vec3 softPhoto = srgbToLinear(clamp(softPhotoSRGB, 0.0, 1.0));

        vec3 ivoryPeach = srgbToLinear(vec3(0.86, 0.72, 0.66));
        vec3 softFlesh  = srgbToLinear(vec3(0.70, 0.54, 0.50));
        vec3 roseBlush  = srgbToLinear(vec3(0.72, 0.50, 0.50));
        vec3 foldShadow = srgbToLinear(vec3(0.14, 0.10, 0.14));

        float macroMottle = vnoise(vWorldPos.xz * 0.0024);
        vec3 baseColor = mix(softPhoto, softFlesh, 0.36);
        baseColor = mix(baseColor, ivoryPeach, clamp(vRidgeMask * 0.54 + macroMottle * 0.12, 0.0, 0.70));
        baseColor = mix(baseColor, roseBlush, smoothstep(0.46, 0.85, macroMottle) * 0.22);
        baseColor *= mix(1.0, 0.86 + 0.14 * skinCell, cellW);

        float creviceAO = clamp(vCrease * 0.78 + microRelief * 0.36, 0.10, 1.0);
        baseColor = mix(foldShadow, baseColor, creviceAO);
        baseColor *= mix(vec3(1.0), vec3(0.72, 0.76, 0.94), uMoodDoubt * 0.56);

        // 1. Grazing Sunlight + Distance-Softened Cast Mountain Shadows
        vec3 L = normalize(uSunDir);
        float NdotL = dot(N, L);
        // Far mountains gently soften harsh cast shadow contrast into atmospheric silhouette haze!
        float castShadow = mix(0.72, clamp(vSunShadow, 0.05, 1.0), mix(0.30, 1.0, fineLightFade));
        float wrapDiff = clamp((NdotL + 0.18) / 1.18, 0.0, 1.0) * mix(0.06, 1.0, castShadow);

        vec3 ambient = mix(uSkyFillBot, uSkyFillTop, N.y * 0.5 + 0.5) * creviceAO;
        vec3 color = baseColor * (ambient * 0.28 + uSunColor * wrapDiff * 0.64);

        // 2. Distance-Gated Fine Lighting: Specular, Wet Sheen, SSS & Rim (COMPLETELY OFF > 860m!)
        float wetPool = 0.0;
        float humidMask = 0.0;
        if (fineLightFade > 0.005) {
          float puddleNoise = vnoise(vWorldPos.xz * 0.014 + vec2(1.4, -2.8));
          wetPool = smoothstep(-24.0, -72.0, vWorldPos.y)
                  * smoothstep(0.28, 0.70, puddleNoise)
                  * (1.0 - smoothstep(0.14, 0.48, slope))
                  * fineLightFade;
          if (wetPool > 0.005) {
            N = normalize(mix(N, vec3(0.0, 1.0, 0.0), wetPool * 0.58));
            color *= mix(1.0, 0.66, wetPool);
            NdotL = dot(N, L);
          }

          float sharpDiff = max(NdotL, 0.0) * castShadow;
          float sssTerm = safePow(clamp(1.0 - abs(NdotL), 0.0, 1.0), 2.5) * smoothstep(-0.22, 0.42, NdotL) * castShadow;
          float crestGlow = safePow(clamp(vRidgeMask, 0.0, 1.0), 2.8) * castShadow * 0.12;
          vec3 sssGlow = vec3(0.76, 0.20, 0.18) * (sssTerm * 0.20 + crestGlow);

          humidMask = clamp((1.0 - vCrease) * 0.82 + (1.0 - microRelief) * 0.24, 0.0, 1.0);
          vec3 H = normalize(L + V);
          float NdotH = max(dot(N, H), 0.0);
          float velvetSpec = safePow(NdotH, 22.0) * 0.10 * sharpDiff;
          float wetMicroSpec = safePow(NdotH, 84.0) * mix(0.12, 0.54, max(humidMask, wetPool)) * sharpDiff;
          float keratinSparkle = smoothstep(0.68, 0.96, skinCell) * vRidgeMask * cellW * safePow(NdotH, 32.0) * 0.18 * sharpDiff;

          float fresnel = safePow(1.0 - clamp(dot(N, V), 0.0, 1.0), 3.0);
          vec3 reflDir = reflect(-V, N);
          float northVioletRefl = safePow(max(dot(reflDir, normalize(vec3(0.0, 0.26, -1.0))), 0.0), 2.8);
          vec3 skyReflCol = mix(vec3(0.04, 0.04, 0.09), vec3(0.24, 0.14, 0.52), northVioletRefl * (0.65 + 0.35 * uMoodDoubt));
          vec3 wetReflection = skyReflCol * fresnel * wetPool * 1.05;

          vec3 celestialRim = mix(vec3(0.16, 0.14, 0.28), vec3(0.62, 0.46, 0.44), sharpDiff) * fresnel * 0.38 * vRidgeMask;

          color += (sssGlow * baseColor
                  + uSunColor * (velvetSpec + wetMicroSpec + keratinSparkle)
                  + wetReflection
                  + celestialRim) * fineLightFade;
        }

        // 3. Industrial Freighter Forward Floodlight Cone (strictly skipped beyond 420m!)
        if (uFlashEnabled > 0.5 && dist < 420.0) {
          vec3 toFrag = vWorldPos - uFlashPos;
          float fDist = length(toFrag);
          vec3 fDir = toFrag / max(fDist, 0.001);
          float spotCos = dot(fDir, normalize(uFlashDir));
          float cone = smoothstep(0.90, 0.975, spotCos);
          float outer = smoothstep(0.78, 0.92, spotCos) * 0.12;
          float atten = 1.0 / (1.0 + 0.0042 * fDist + 0.00018 * fDist * fDist);
          float fNdotL = clamp((dot(N, -fDir) + 0.18) / 1.18, 0.0, 1.0);
          vec3 fH = normalize(-fDir + V);
          float fSpec = safePow(max(dot(N, fH), 0.0), mix(44.0, 110.0, wetPool)) * mix(0.10, 0.48, max(humidMask, wetPool));
          vec3 flashCol = vec3(1.15, 0.94, 0.72);
          color += (baseColor * fNdotL * 0.92 + fSpec) * flashCol * (cone + outer) * atten;
        }

        // 4. Analytical Volumetric Valley Height Fog (暗紫暖灰谷底高度霧!) + Matched THREE.FogExp2 Depth Layering!
        float mistDriftA = vnoise(vWorldPos.xz * 0.0055 + vec2(uTime * 0.014, -uTime * 0.010));
        float mistMod = 0.76 + 0.24 * mistDriftA;
        if (fineLightFade > 0.005) {
          float mistDriftB = vnoise(vWorldPos.xz * 0.0135 - vec2(uTime * 0.009, uTime * 0.013));
          mistMod = mix(mistMod, 0.72 + 0.28 * (mistDriftA * 0.62 + mistDriftB * 0.38), fineLightFade);
        }

        float fogBaseY = -12.0;
        float fogFalloff = 0.019;
        float yCam = clamp(cameraPosition.y - fogBaseY, -65.0, 260.0);
        float yFrag = clamp(vWorldPos.y - fogBaseY, -65.0, 260.0);
        float dy = yFrag - yCam;
        float hIntegral = abs(dy) > 0.08
          ? (exp(-fogFalloff * yCam) - exp(-fogFalloff * yFrag)) / (fogFalloff * dy)
          : exp(-fogFalloff * yFrag);
        float heightFog = (1.0 - exp(-dist * 0.0022 * clamp(hIntegral, 0.0, 2.4) * mistMod))
                        * smoothstep(18.0, 120.0, dist);

        vec3 valleyFogCol = mix(vec3(0.135, 0.112, 0.148), vec3(0.082, 0.086, 0.145), uMoodDoubt);
        color = mix(color, valleyFogCol, clamp(heightFog * 0.84, 0.0, 0.86));

        // Exponential distance aerial perspective matching worldScene THREE.FogExp2 (暗紫暖灰色!)
        float depthDesat = smoothstep(160.0, 1150.0, dist);
        float cLuma = dot(color, vec3(0.2126, 0.7152, 0.0722));
        color = mix(color, vec3(cLuma), depthDesat * 0.34);

        float exp2Fog = 1.0 - exp(-safePow(dist * uFogDensity, 2.0));
        float farMountainHaze = clamp(exp2Fog * 0.88, 0.0, 0.88);
        vec3 distFogCol = mix(uHorizonGlow, vec3(0.055, 0.058, 0.105), uMoodDoubt);
        color = mix(color, distFogCol, farMountainHaze);

        float farHorizon = smoothstep(2300.0, 6800.0, dist);
        vec3 deepCosmosRim = vec3(0.022, 0.018, 0.032);
        color = mix(color, deepCosmosRim, farHorizon);

        gl_FragColor = vec4(clamp(color, vec3(0.0), vec3(3.5)), 1.0);
      }
    `,
  });

  // Ultra-Light Far-Distance Soft-Focus Material (LOD2 Chunks + Outer Horizon Quadrants):
  // - ZERO normal maps, ZERO specular/Fresnel/SSS, ZERO real-time floodlight, ZERO Voronoi!
  // - Single strongly mip-biased low-res skin albedo tap + soft diffuse + Valley Height & Exp2 Fog!
  // - Exact mathematical match to nearMidMat when fineLightFade == 0 -> invisible LOD transitions!
  const farSoftMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: sharedUniforms.uTime,
      uAlbedoMap: sharedUniforms.uAlbedoMap,
      uSunDir: sharedUniforms.uSunDir,
      uSunColor: sharedUniforms.uSunColor,
      uSkyFillTop: sharedUniforms.uSkyFillTop,
      uSkyFillBot: sharedUniforms.uSkyFillBot,
      uHorizonGlow: sharedUniforms.uHorizonGlow,
      uFogDensity: sharedUniforms.uFogDensity,
      uMoodDoubt: sharedUniforms.uMoodDoubt,
    },
    vertexShader: /* glsl */ `
      attribute float aCrease;
      attribute float aRidgeMask;
      attribute float aSunShadow;

      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying float vCrease;
      varying float vRidgeMask;
      varying float vSunShadow;

      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vNormal = normalize(mat3(modelMatrix) * normal);
        vCrease = aCrease;
        vRidgeMask = aRidgeMask;
        vSunShadow = aSunShadow;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform sampler2D uAlbedoMap;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uSkyFillTop;
      uniform vec3 uSkyFillBot;
      uniform vec3 uHorizonGlow;
      uniform float uFogDensity;
      uniform float uMoodDoubt;

      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying float vCrease;
      varying float vRidgeMask;
      varying float vSunShadow;

      float safePow(float x, float e) { return pow(max(x, 0.0001), e); }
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
        float dist = length(cameraPosition - vWorldPos);
        vec3 N = normalize(vNormal);

        // Single low-resolution blurred mipmap tap (+3.8..+5.0 LOD bias) — ultra-fast & atmospheric soft-focus!
        float mipBias = 3.8 + smoothstep(1000.0, 3200.0, dist) * 1.4;
        vec3 rawPhoto = texture2D(uAlbedoMap, vWorldPos.xz * 0.0072, mipBias).rgb;

        float pLuma = dot(rawPhoto, vec3(0.299, 0.587, 0.114));
        vec3 softPhoto = srgbToLinear(clamp(mix(vec3(pLuma), rawPhoto, 0.50) * vec3(1.06, 1.02, 1.03), 0.0, 1.0));

        vec3 ivoryPeach = srgbToLinear(vec3(0.86, 0.72, 0.66));
        vec3 softFlesh  = srgbToLinear(vec3(0.70, 0.54, 0.50));
        vec3 roseBlush  = srgbToLinear(vec3(0.72, 0.50, 0.50));
        vec3 foldShadow = srgbToLinear(vec3(0.14, 0.10, 0.14));

        float macroMottle = vnoise(vWorldPos.xz * 0.0024);
        vec3 baseColor = mix(softPhoto, softFlesh, 0.36);
        baseColor = mix(baseColor, ivoryPeach, clamp(vRidgeMask * 0.54 + macroMottle * 0.12, 0.0, 0.70));
        baseColor = mix(baseColor, roseBlush, smoothstep(0.46, 0.85, macroMottle) * 0.22);

        float creviceAO = clamp(vCrease * 0.78 + 0.18, 0.10, 1.0);
        baseColor = mix(foldShadow, baseColor, creviceAO);
        baseColor *= mix(vec3(1.0), vec3(0.72, 0.76, 0.94), uMoodDoubt * 0.56);

        // Pure soft diffuse + gentle distant shadow fill (ZERO normal maps, ZERO specular!)
        vec3 L = normalize(uSunDir);
        float castShadow = mix(0.72, clamp(vSunShadow, 0.05, 1.0), 0.30);
        float wrapDiff = clamp((dot(N, L) + 0.18) / 1.18, 0.0, 1.0) * mix(0.06, 1.0, castShadow);
        vec3 ambient = mix(uSkyFillBot, uSkyFillTop, N.y * 0.5 + 0.5) * creviceAO;
        vec3 color = baseColor * (ambient * 0.28 + uSunColor * wrapDiff * 0.64);

        // Analytical Volumetric Valley Height Fog + Exp2 Aerial Perspective
        float mistMod = 0.76 + 0.24 * vnoise(vWorldPos.xz * 0.0055 + vec2(uTime * 0.014, -uTime * 0.010));
        float fogBaseY = -12.0;
        float fogFalloff = 0.019;
        float yCam = clamp(cameraPosition.y - fogBaseY, -65.0, 260.0);
        float yFrag = clamp(vWorldPos.y - fogBaseY, -65.0, 260.0);
        float dy = yFrag - yCam;
        float hIntegral = abs(dy) > 0.08
          ? (exp(-fogFalloff * yCam) - exp(-fogFalloff * yFrag)) / (fogFalloff * dy)
          : exp(-fogFalloff * yFrag);
        float heightFog = (1.0 - exp(-dist * 0.0022 * clamp(hIntegral, 0.0, 2.4) * mistMod))
                        * smoothstep(18.0, 120.0, dist);

        vec3 valleyFogCol = mix(vec3(0.135, 0.112, 0.148), vec3(0.082, 0.086, 0.145), uMoodDoubt);
        color = mix(color, valleyFogCol, clamp(heightFog * 0.84, 0.0, 0.86));

        float depthDesat = smoothstep(160.0, 1150.0, dist);
        float cLuma = dot(color, vec3(0.2126, 0.7152, 0.0722));
        color = mix(color, vec3(cLuma), depthDesat * 0.34);

        float exp2Fog = 1.0 - exp(-safePow(dist * uFogDensity, 2.0));
        float farMountainHaze = clamp(exp2Fog * 0.88, 0.0, 0.88);
        vec3 distFogCol = mix(uHorizonGlow, vec3(0.055, 0.058, 0.105), uMoodDoubt);
        color = mix(color, distFogCol, farMountainHaze);

        float farHorizon = smoothstep(2300.0, 6800.0, dist);
        vec3 deepCosmosRim = vec3(0.022, 0.018, 0.032);
        color = mix(color, deepCosmosRim, farHorizon);

        gl_FragColor = vec4(clamp(color, vec3(0.0), vec3(3.5)), 1.0);
      }
    `,
  });

  return { nearMidMat, farSoftMat };
}

/**
 * Vast 3x Canyon Floor Translucent Body-Heat Vapor Sea + Mid/Far Mountain Range Atmospheric Veils:
 * Rests deep inside the carved parallel canyon troughs so towering 100m skin ridges slice cleanly
 * above a drifting dark-purple warm-grey mist ocean!
 */
export function createRollingCanyonMist() {
  const group = new THREE.Group();
  const mats = [];

  // Vertical Distant-Mountain Separator Mist Veils (valley height fog is handled analytically
  // inside the terrain shader with zero hard plane-intersection seams across canyon slopes!)
  const layers = [
    { z: 140,  y: -14.0, w: 1500, h: 110, speed: 0.007, opacity: 0.16 },
    { z: -260, y: 12.0,  w: 1950, h: 155, speed: -0.006, opacity: 0.18 },
    { z: -760, y: 48.0,  w: 2600, h: 210, speed: 0.004, opacity: 0.20 },
  ];

  for (const cfg of layers) {
    const geo = new THREE.PlaneGeometry(cfg.w, cfg.h);
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uSpeed: { value: cfg.speed },
        uOpacity: { value: cfg.opacity },
        uMoodDoubt: { value: 0 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        varying vec3 vWorldPos;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uSpeed;
        uniform float uOpacity;
        uniform float uMoodDoubt;
        varying vec2 vUv;
        varying vec3 vWorldPos;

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
          float v = 0.0; float a = 0.5;
          for (int i = 0; i < 3; i++) { v += a * vnoise(p); p *= 2.03; a *= 0.5; }
          return v;
        }

        void main() {
          vec3 toCam = normalize(cameraPosition - vWorldPos);
          float viewAngleFade = smoothstep(0.14, 0.56, abs(toCam.z));
          float camDistFade = smoothstep(32.0, 110.0, length(cameraPosition - vWorldPos));

          vec2 p = vUv * vec2(4.2, 1.4) + vec2(uTime * uSpeed, 0.0);
          float n = fbm(p);
          float maskX = smoothstep(0.0, 0.30, vUv.x) * smoothstep(1.0, 0.70, vUv.x);
          float maskY = smoothstep(0.0, 0.42, vUv.y) * smoothstep(1.0, 0.25, vUv.y);
          float alpha = clamp(smoothstep(0.32, 0.84, n) * maskX * maskY * uOpacity * viewAngleFade * camDistFade, 0.0, 0.48);
          if (alpha < 0.005) discard;
          vec3 col = mix(vec3(0.34, 0.29, 0.38), vec3(0.18, 0.20, 0.32), uMoodDoubt);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, cfg.y, cfg.z);
    mesh.frustumCulled = false;
    group.add(mesh);
    mats.push(mat);
  }

  return {
    group,
    update(time, moodDoubt) {
      for (const m of mats) {
        m.uniforms.uTime.value = time;
        m.uniforms.uMoodDoubt.value = moodDoubt;
      }
    },
  };
}

/**
 * Builds a single chunk BufferGeometry (with downward perimeter skirts for crack-free LOD borders!)
 * by slicing a shared pre-baked `baseSegs × baseSegs` lattice at integer `stride` (1, 2, or 4).
 */
function buildChunkLodGeometry(baked, baseSegs, stride, midY, skirtDrop) {
  const N = baseSegs / stride;
  const S = N + 1;
  const gridCount = S * S;
  const skirtCount = 4 * S; // North, South, West, East skirt strips
  const totalVerts = gridCount + skirtCount;

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const creases = new Float32Array(totalVerts);
  const ridges = new Float32Array(totalVerts);
  const shadows = new Float32Array(totalVerts);

  const srcS = baseSegs + 1;

  // 1. Copy interior grid vertices at integer stride (guarantees exact mathematical height & normal match!)
  for (let r = 0; r <= N; r++) {
    const sr = r * stride;
    for (let c = 0; c <= N; c++) {
      const sc = c * stride;
      const dst = r * S + c;
      const src = sr * srcS + sc;
      positions[dst * 3]     = baked.lx[src];
      positions[dst * 3 + 1] = baked.y[src] - midY;
      positions[dst * 3 + 2] = baked.lz[src];
      normals[dst * 3]       = baked.nx[src];
      normals[dst * 3 + 1]   = baked.ny[src];
      normals[dst * 3 + 2]   = baked.nz[src];
      creases[dst] = baked.crease[src];
      ridges[dst]  = baked.ridge[src];
      shadows[dst] = baked.shadow[src];
    }
  }

  // Helper to copy a grid edge vertex downward by `skirtDrop`
  const copySkirtVert = (gridIdx, skirtIdx) => {
    positions[skirtIdx * 3]     = positions[gridIdx * 3];
    positions[skirtIdx * 3 + 1] = positions[gridIdx * 3 + 1] - skirtDrop;
    positions[skirtIdx * 3 + 2] = positions[gridIdx * 3 + 2];
    normals[skirtIdx * 3]       = normals[gridIdx * 3];
    normals[skirtIdx * 3 + 1]   = normals[gridIdx * 3 + 1];
    normals[skirtIdx * 3 + 2]   = normals[gridIdx * 3 + 2];
    creases[skirtIdx] = creases[gridIdx];
    ridges[skirtIdx]  = ridges[gridIdx];
    shadows[skirtIdx] = shadows[gridIdx];
  };

  const northBase = gridCount;
  const southBase = gridCount + S;
  const westBase  = gridCount + 2 * S;
  const eastBase  = gridCount + 3 * S;

  for (let i = 0; i <= N; i++) {
    copySkirtVert(i, northBase + i);              // North (r = 0, c = i)
    copySkirtVert(N * S + i, southBase + i);      // South (r = N, c = i)
    copySkirtVert(i * S, westBase + i);           // West  (r = i, c = 0)
    copySkirtVert(i * S + N, eastBase + i);       // East  (r = i, c = N)
  }

  // 2. Build upward-facing (+Y) grid indices + outward-facing skirt indices
  const numIndices = (N * N * 6) + (4 * N * 6);
  const indices = new Uint32Array(numIndices);
  let ptr = 0;

  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const i00 = r * S + c;
      const i10 = i00 + 1;
      const i01 = (r + 1) * S + c;
      const i11 = i01 + 1;
      indices[ptr++] = i00; indices[ptr++] = i01; indices[ptr++] = i10;
      indices[ptr++] = i10; indices[ptr++] = i01; indices[ptr++] = i11;
    }
  }

  // North skirt (-Z outward)
  for (let c = 0; c < N; c++) {
    const t0 = c, t1 = c + 1, b0 = northBase + c, b1 = northBase + c + 1;
    indices[ptr++] = t0; indices[ptr++] = t1; indices[ptr++] = b0;
    indices[ptr++] = t1; indices[ptr++] = b1; indices[ptr++] = b0;
  }
  // South skirt (+Z outward)
  for (let c = 0; c < N; c++) {
    const t0 = N * S + c, t1 = N * S + c + 1, b0 = southBase + c, b1 = southBase + c + 1;
    indices[ptr++] = t0; indices[ptr++] = b0; indices[ptr++] = t1;
    indices[ptr++] = t1; indices[ptr++] = b0; indices[ptr++] = b1;
  }
  // West skirt (-X outward)
  for (let r = 0; r < N; r++) {
    const t0 = r * S, t1 = (r + 1) * S, b0 = westBase + r, b1 = westBase + r + 1;
    indices[ptr++] = t0; indices[ptr++] = b0; indices[ptr++] = t1;
    indices[ptr++] = t1; indices[ptr++] = b0; indices[ptr++] = b1;
  }
  // East skirt (+X outward)
  for (let r = 0; r < N; r++) {
    const t0 = r * S + N, t1 = (r + 1) * S + N, b0 = eastBase + r, b1 = eastBase + r + 1;
    indices[ptr++] = t0; indices[ptr++] = t1; indices[ptr++] = b0;
    indices[ptr++] = t1; indices[ptr++] = b1; indices[ptr++] = b0;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.setAttribute('aCrease', new THREE.BufferAttribute(creases, 1));
  geo.setAttribute('aRidgeMask', new THREE.BufferAttribute(ridges, 1));
  geo.setAttribute('aSunShadow', new THREE.BufferAttribute(shadows, 1));
  geo.setIndex(new THREE.BufferAttribute(indices, 1));
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Builds one ultra-low-poly outer planetary horizon trapezoid quadrant (`2160m -> 9000m`,
 * only 384 triangles per quadrant!) shaded strictly with `farSoftMat` and frustum-culled!
 */
function buildHorizonQuadrantGeometry(side, coreHalf, horizonMax, ridgeScale) {
  const segAlong = 24;
  const segRadial = 8;
  const cols = segAlong + 1;
  const rows = segRadial + 1;
  const count = cols * rows;

  const positions = new Float32Array(count * 3);
  const normals = new Float32Array(count * 3);
  const creases = new Float32Array(count);
  const ridges = new Float32Array(count);
  const shadows = new Float32Array(count);

  const eps = 24.0;
  for (let ri = 0; ri <= segRadial; ri++) {
    const t = ri / segRadial;
    const R = coreHalf + (horizonMax - coreHalf) * Math.pow(t, 2.2);
    for (let ui = 0; ui <= segAlong; ui++) {
      const u = (ui / segAlong) * 2.0 - 1.0;
      let x = 0, z = 0;
      if (side === 'N')      { x = u * R; z = -R; }
      else if (side === 'S') { x = u * R; z =  R; }
      else if (side === 'E') { x =  R;    z = u * R; }
      else                   { x = -R;    z = u * R; }

      const y = sampleTerrainHeight(x, z, ridgeScale);
      const hL = sampleTerrainHeight(x - eps, z, ridgeScale);
      const hR = sampleTerrainHeight(x + eps, z, ridgeScale);
      const hB = sampleTerrainHeight(x, z - eps, ridgeScale);
      const hF = sampleTerrainHeight(x, z + eps, ridgeScale);
      const nx = hL - hR, ny = 2.0 * eps, nz = hB - hF;
      const nLen = Math.hypot(nx, ny, nz) || 1.0;

      const idx = ri * cols + ui;
      positions[idx * 3]     = x;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = z;
      normals[idx * 3]       = nx / nLen;
      normals[idx * 3 + 1]   = ny / nLen;
      normals[idx * 3 + 2]   = nz / nLen;

      const curv = y - (hL + hR + hB + hF) * 0.25;
      ridges[idx]  = THREE.MathUtils.clamp(0.50 + curv * 0.042, 0.0, 1.0);
      creases[idx] = THREE.MathUtils.clamp(0.62 + curv * 0.042, 0.10, 1.0);
      shadows[idx] = 1.0;
    }
  }

  const indices = new Uint32Array(segAlong * segRadial * 6);
  let ptr = 0;
  const flipWinding = (side === 'S' || side === 'W');
  for (let ri = 0; ri < segRadial; ri++) {
    for (let ui = 0; ui < segAlong; ui++) {
      const a = ri * cols + ui;
      const b = a + 1;
      const c = (ri + 1) * cols + ui;
      const d = c + 1;
      if (!flipWinding) {
        indices[ptr++] = a; indices[ptr++] = b; indices[ptr++] = c;
        indices[ptr++] = b; indices[ptr++] = d; indices[ptr++] = c;
      } else {
        indices[ptr++] = a; indices[ptr++] = c; indices[ptr++] = b;
        indices[ptr++] = b; indices[ptr++] = c; indices[ptr++] = d;
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.setAttribute('aCrease', new THREE.BufferAttribute(creases, 1));
  geo.setAttribute('aRidgeMask', new THREE.BufferAttribute(ridges, 1));
  geo.setAttribute('aSunShadow', new THREE.BufferAttribute(shadows, 1));
  geo.setIndex(new THREE.BufferAttribute(indices, 1));
  geo.computeBoundingSphere();
  return geo;
}

export function createSkinTerrain() {
  const loader = new THREE.TextureLoader();
  const albedoTex = loader.load('assets/sector01_toe_crevice/skin_real_albedo.webp');
  const normalTex = loader.load('assets/sector01_toe_crevice/skin_real_normal.webp');

  // Enable full trilinear mipmaps with moderate anisotropy (2) so distance mipBias smoothly
  // downsamples far skin into soft low-resolution mip levels without memory-bandwidth waste!
  for (const t of [albedoTex, normalTex]) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.anisotropy = 2;
  }

  const { nearMidMat, farSoftMat } = createPlanetarySkinMaterial(albedoTex, normalTex);
  const rootGroup = new THREE.Group();
  rootGroup.name = 'Chunked_LOD_Skin_Terrain';

  const chunkLods = [];
  const horizonMeshes = [];
  const bakeSunDir = new THREE.Vector3(-0.42, 0.24, 0.87).normalize();

  function buildAllChunks(ridgeScale) {
    // Dispose any previous geometries on rebuild
    for (const lod of chunkLods) {
      for (const lvl of lod.levels) {
        if (lvl.object && lvl.object.geometry) lvl.object.geometry.dispose();
      }
      rootGroup.remove(lod);
    }
    chunkLods.length = 0;

    for (const hm of horizonMeshes) {
      if (hm.geometry) hm.geometry.dispose();
      rootGroup.remove(hm);
    }
    horizonMeshes.length = 0;

    const G = terrainConfig.chunkGrid;
    const coreHalf = terrainConfig.coreHalfExtent;
    const chunkSize = (coreHalf * 2) / G;
    const halfChunk = chunkSize * 0.5;
    const baseSegs = terrainConfig.lod0Segs;
    const srcS = baseSegs + 1;
    const srcCount = srcS * srcS;
    const normEps = 14.0;

    // Reusable scratch arrays for single-pass lattice baking per chunk
    const baked = {
      lx: new Float32Array(srcCount),
      lz: new Float32Array(srcCount),
      y: new Float32Array(srcCount),
      nx: new Float32Array(srcCount),
      ny: new Float32Array(srcCount),
      nz: new Float32Array(srcCount),
      crease: new Float32Array(srcCount),
      ridge: new Float32Array(srcCount),
      shadow: new Float32Array(srcCount),
    };

    for (let iz = 0; iz < G; iz++) {
      for (let ix = 0; ix < G; ix++) {
        const cx = -coreHalf + (ix + 0.5) * chunkSize;
        const cz = -coreHalf + (iz + 0.5) * chunkSize;
        let ySum = 0;

        for (let r = 0; r <= baseSegs; r++) {
          const lz = -halfChunk + (r / baseSegs) * chunkSize;
          const wz = cz + lz;
          for (let c = 0; c <= baseSegs; c++) {
            const lx = -halfChunk + (c / baseSegs) * chunkSize;
            const wx = cx + lx;
            const idx = r * srcS + c;

            const wy = sampleTerrainHeight(wx, wz, ridgeScale);
            ySum += wy;

            // Exact analytical central-difference normal -> 100% seamless lighting across chunk boundaries!
            const hL = sampleTerrainHeight(wx - normEps, wz, ridgeScale);
            const hR = sampleTerrainHeight(wx + normEps, wz, ridgeScale);
            const hB = sampleTerrainHeight(wx, wz - normEps, ridgeScale);
            const hF = sampleTerrainHeight(wx, wz + normEps, ridgeScale);
            const nx = hL - hR, ny = 2.0 * normEps, nz = hB - hF;
            const nLen = Math.hypot(nx, ny, nz) || 1.0;

            const hAvg = (
              sampleTerrainHeight(wx + 28.0, wz, ridgeScale) +
              sampleTerrainHeight(wx - 28.0, wz, ridgeScale) +
              sampleTerrainHeight(wx, wz + 28.0, ridgeScale) +
              sampleTerrainHeight(wx, wz - 28.0, ridgeScale)
            ) * 0.25;
            const curvature = wy - hAvg;

            baked.lx[idx] = lx;
            baked.lz[idx] = lz;
            baked.y[idx]  = wy;
            baked.nx[idx] = nx / nLen;
            baked.ny[idx] = ny / nLen;
            baked.nz[idx] = nz / nLen;
            baked.ridge[idx]  = THREE.MathUtils.clamp(0.50 + curvature * 0.042, 0.0, 1.0);
            baked.crease[idx] = THREE.MathUtils.clamp(0.62 + curvature * 0.042, 0.10, 1.0);

            // Bake raymarched mountain self-shadows strictly across core playable valley (<= 1750m)
            if (Math.abs(wx) < 1750 && Math.abs(wz) < 1750) {
              baked.shadow[idx] = computeTerrainSelfShadow(wx, wy, wz, ridgeScale, bakeSunDir);
            } else {
              baked.shadow[idx] = 1.0;
            }
          }
        }

        const midY = ySum / srcCount;
        const geo0 = buildChunkLodGeometry(baked, baseSegs, 1, midY, terrainConfig.skirtDrop); // 36x36
        const geo1 = buildChunkLodGeometry(baked, baseSegs, 2, midY, terrainConfig.skirtDrop); // 18x18 (-75% tris)
        const geo2 = buildChunkLodGeometry(baked, baseSegs, 4, midY, terrainConfig.skirtDrop); // 9x9   (-94% tris)

        const mesh0 = new THREE.Mesh(geo0, nearMidMat);
        const mesh1 = new THREE.Mesh(geo1, nearMidMat);
        const mesh2 = new THREE.Mesh(geo2, farSoftMat); // Ultra-light zero-normal, zero-specular far shader!
        mesh0.frustumCulled = true;
        mesh1.frustumCulled = true;
        mesh2.frustumCulled = true;

        const lod = new THREE.LOD();
        lod.position.set(cx, midY, cz);
        lod.addLevel(mesh0, 0);
        lod.addLevel(mesh1, terrainConfig.lod1Dist);
        lod.addLevel(mesh2, terrainConfig.lod2Dist);
        rootGroup.add(lod);
        chunkLods.push(lod);
      }
    }

    // 4 Ultra-Low-Poly Frustum-Culled Outer Horizon Quadrants (2160m -> 9000m, farSoftMat only!)
    for (const side of ['N', 'S', 'E', 'W']) {
      const hGeo = buildHorizonQuadrantGeometry(side, coreHalf, terrainConfig.horizonExtent, ridgeScale);
      const hMesh = new THREE.Mesh(hGeo, farSoftMat);
      hMesh.frustumCulled = true;
      rootGroup.add(hMesh);
      horizonMeshes.push(hMesh);
    }
  }

  buildAllChunks(terrainConfig.ridgeHeightScale);

  return {
    mesh: rootGroup,
    material: nearMidMat,
    farMaterial: farSoftMat,
    getLodStats() {
      let lod0 = 0, lod1 = 0, lod2 = 0;
      for (const lod of chunkLods) {
        const lvl = lod.getCurrentLevel();
        if (lvl === 0) lod0++;
        else if (lvl === 1) lod1++;
        else lod2++;
      }
      return { totalChunks: chunkLods.length, lod0, lod1, lod2 };
    },
    rebuild(newRidgeScale) {
      terrainConfig.ridgeHeightScale = newRidgeScale;
      buildAllChunks(newRidgeScale);
    },
  };
}
