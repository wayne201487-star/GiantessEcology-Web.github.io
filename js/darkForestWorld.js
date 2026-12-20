import * as THREE from 'three';
import {
  getIndustrialMaterials,
  getGeologicalRockGeometry,
  createCappedTorusGeometry,
} from './industrialMaterials.js';
import {
  makeSphereCollider,
  makeCapsuleCollider,
  makeObbColliderFromMesh,
  makeAutoObbColliderFromMesh,
  makeTorusArcColliderFromMesh,
} from './colliders.js';

/**
 * SECTOR 02 — 黑暗森林（高濃費洛蒙毛冠帶 / Dark Forest — Colossal Human Hair Canopy）
 *
 * Level Architecture (matching `黑暗森陵.jpg` + layout diagram):
 * - ONE colossal vertical kilometer-scale human hair shaft along the Y-axis (`R ≈ 250m`, circumference `~1,570m`)
 *   sculpted with overlapping 3D keratin cuticle scale balcony ledges + real 1024x1024 photorealistic hair-scale
 *   PBR albedo & normal maps + distance Mipmap bias & 24-chunk THREE.LOD!
 * - Playable 3D Flight Envelope wraps 360° around the central hair pillar (`y ∈ [-350, +350]`, radial shell
 *   `0..92m` off the cuticle surface):
 *     - Drifting too far radially (>80% of 92m) -> progressive inward gravity pull + 「引力井過載」
 *     - Climbing too high (>+350) or diving too low (<-350) -> progressive vertical pushback + 「脫離安全區域（費洛蒙死區）」
 * - Distant surrounding forest of 20 flat tangent RGBA sky-card hair pillars (`assets/sector02_dark_forest/hair_pillar_card.webp`)
 *   framing dim distant Northern Alicia peeking eerily through dark vertical columns, plus a misty skin floor
 *   silhouette far below (`y = -840`).
 * - Clinging planetary wrecks, illuminated industrial outposts, fossil ribs, sticky golden Sebum Oil veins
 *   (`毛上油脂`), and unlockable glowing Dark-Energy Condensate pods (`暗能凝結液`) embedded directly onto
 *   the overhanging hair scales!
 */

export const DARK_FOREST_CONFIG = {
  baseRadius: 250.0,
  playableYMin: -350.0,
  playableYMax: 350.0,
  deadZoneBand: 68.0,        // Starts warning at |y| > 282m -> soft pushback into [-350, +350]
  maxRadialDist: 92.0,       // Max distance outward from cuticle surface before Gravity Well Overload
  warnRadialRatio: 0.78,     // Warning & inward gravity tug starts at 78% radial distance (~72m)
  spawnTheta: Math.PI * 0.88,// West-South-West: right ~45% = colossal scaled hair cliff, left = dark forest & dim Alicia!
  spawnY: 20.0,
  spawnDistFromSurface: 30.0,
  spawnYaw: 0.0,             // Looking dead North (000° N) grazing along the dramatic curved hair cliff wall!
  beaconTheta: Math.PI * 0.82,
  beaconY: -18.0,
};

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function smoothstep(edge0, edge1, x) {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0.0, 1.0);
  return t * t * (3.0 - 2.0 * t);
}

/**
 * Analytical 3D Overlapping Human Hair Cuticle Scale Radius `R(theta, y)`:
 * Sculpted with staggered horizontal shingle tiers jutting 12–24m outward like cliff balconies
 * (just like the dark scaled keratin ledges in `黑暗森陵.jpg`) so bases & minerals perch naturally!
 */
export function sampleHairRadius(theta, y) {
  const R0 = DARK_FOREST_CONFIG.baseRadius;
  // Subtle organic hair shaft bend/swell over 1km height
  const macroSwell = Math.sin(y * 0.0024 + 0.5) * 10.5 + Math.cos(y * 0.0013 - 0.8) * 7.0;

  // Overlapping staggered keratin cuticle shingle tiers (height ~64m per giant scale plate!)
  const tierH = 64.0;
  const warpY = y + Math.sin(theta * 3.0 + y * 0.0022) * 14.0 + Math.cos(theta * 5.0 - 0.7) * 7.5;
  const tierF = warpY / tierH;
  const rowIdx = Math.floor(tierF);
  const rowFrac = tierF - rowIdx; // 0 (bottom tucked edge) -> 1 (upper protruding cuticle lip)

  // Staggered circumferential plate scallops around the 360° shaft (~9 giant scale plates per ring)
  const plateAngle = theta * 9.0 + rowIdx * 2.15 + Math.sin(y * 0.004) * 0.8;
  const plateScallop = 0.52 + 0.48 * Math.pow(0.5 + 0.5 * Math.cos(plateAngle), 0.75);

  // Shingle profile: rises gradually upward then drops cleanly over the overhanging cuticle rim!
  const shingleRamp = smoothstep(0.0, 0.84, rowFrac) * (1.0 - smoothstep(0.84, 1.0, rowFrac));
  const cuticleStep = shingleRamp * (13.5 + 9.5 * plateScallop);

  // Secondary overlapping scale ridge + fine longitudinal keratin fiber fluting
  const subTier = ((warpY * 1.9 + Math.sin(theta * 6.0) * 8.0) / tierH);
  const subFrac = subTier - Math.floor(subTier);
  const subStep = smoothstep(0.0, 0.82, subFrac) * (1.0 - smoothstep(0.82, 1.0, subFrac)) * 4.2;
  const fiberFlute = Math.sin(theta * 24.0 + Math.sin(y * 0.006)) * 1.65;

  // Taper off dramatic scale ledges far above/below the playable zone for smooth distant silhouettes
  const detailFade = 1.0 - smoothstep(460.0, 950.0, Math.abs(y));
  return R0 + macroSwell + (cuticleStep + subStep + fiberFlute) * (0.25 + 0.75 * detailFade);
}

/**
 * Samples world position, outward radial normal & cuticle crevice factor on the central hair shaft.
 */
export function sampleHairSurface(theta, y) {
  const r = sampleHairRadius(theta, y);
  const cosT = Math.cos(theta);
  const sinT = Math.sin(theta);
  const pos = new THREE.Vector3(cosT * r, y, sinT * r);

  // Central-difference tangent-space surface normal on the sculpted cylinder!
  const dT = 0.015;
  const dY = 3.2;
  const rTm = sampleHairRadius(theta - dT, y);
  const rTp = sampleHairRadius(theta + dT, y);
  const rYm = sampleHairRadius(theta, y - dY);
  const rYp = sampleHairRadius(theta, y + dY);

  const pTm = new THREE.Vector3(Math.cos(theta - dT) * rTm, y, Math.sin(theta - dT) * rTm);
  const pTp = new THREE.Vector3(Math.cos(theta + dT) * rTp, y, Math.sin(theta + dT) * rTp);
  const tanTheta = pTp.sub(pTm).normalize();
  const tanY = new THREE.Vector3(cosT * (rYp - rYm), 2.0 * dY, sinT * (rYp - rYm)).normalize();

  // Outward normal: tanY × tanTheta (verify: at theta=0, tanY=(0,1,0), tanTheta=(0,0,1) -> (1,0,0) OUTWARD!)
  const normal = new THREE.Vector3().crossVectors(tanY, tanTheta).normalize();
  if (normal.x * cosT + normal.z * sinT < 0) normal.negate();

  const radialOut = new THREE.Vector3(cosT, 0, sinT);
  return { pos, normal, radialOut, tanTheta, tanY, radius: r, theta, y };
}

/**
 * Given any 3D world point (x, y, z), computes its radial distance from the colossal hair shaft surface
 * and outward surface normal — used by Starship physics for smooth cylindrical collision & gravity well!
 */
export function queryHairProximity(x, y, z) {
  const rActual = Math.hypot(x, z);
  const theta = Math.atan2(z, x);
  const surfR = sampleHairRadius(theta, y);
  const invR = rActual > 0.001 ? 1.0 / rActual : 1.0;
  const outX = rActual > 0.001 ? x * invR : 1.0;
  const outZ = rActual > 0.001 ? z * invR : 0.0;
  return {
    theta,
    r: rActual,
    rActual,
    surfR,
    distFromSurface: rActual - surfR,
    outX,
    outZ,
  };
}

/**
 * 9-point overhang-aware maximum hair shaft radius around (x, y, z),
 * including a small tessellation chord safety margin so neither ship hull
 * nor chase camera can clip into steep overhanging keratin cuticle ledges.
 */
export function queryMaxHairRadiusNear(x, y, z, padY = 6.0, padTan = 4.2) {
  const base = queryHairProximity(x, y, z);
  const rSafe = Math.max(base.rActual, DARK_FOREST_CONFIG.baseRadius * 0.5);
  const dTheta = padTan / rSafe;
  const th = base.theta;

  let maxR = base.surfR;
  const samples = [
    [th, y + padY * 0.5],
    [th, y - padY * 0.5],
    [th, y + padY],
    [th, y - padY],
    [th + dTheta, y],
    [th - dTheta, y],
    [th + dTheta * 0.75, y + padY * 0.65],
    [th - dTheta * 0.75, y - padY * 0.65],
  ];
  for (const [st, sy] of samples) {
    const sr = sampleHairRadius(st, sy);
    if (sr > maxR) maxR = sr;
  }
  return {
    ...base,
    maxSurfR: maxR + 1.25, // Encloses mesh triangle chord over sharp cuticle drops
  };
}

/**
 * Orients an Object3D so its local +Y axis points along `outDir` (clinging outward from the vertical hair wall!)
 * with a clean roll spin around that outward axis.
 */
const _upRef = new THREE.Vector3(0, 1, 0);
const _qAlign = new THREE.Quaternion();
const _qSpin = new THREE.Quaternion();

function orientClingingObject(obj, outDir, spinRad = 0, upwardBias = 0.22) {
  const blended = outDir.clone().addScaledVector(_upRef, upwardBias).normalize();
  _qAlign.setFromUnitVectors(_upRef, blended);
  _qSpin.setFromAxisAngle(_upRef, spinRad);
  obj.quaternion.copy(_qAlign).multiply(_qSpin);
}

/**
 * Photorealistic Colossal Human Hair Cuticle Shader (Near/Mid + Ultra-Light Far Soft-Focus):
 * - Cylindrical & triplanar-stable UVs sampling real `tex_hair_cuticle.jpg` + `tex_hair_cuticle_normal.png`
 * - Hardware Mipmap bias (`texture2D(..., mipBias)`) + distance-gated normal/specular cutoff for 60 FPS!
 * - Bright crisp Starship Forward Searchlight beam carving dramatic relief across dark charcoal scales!
 * - Deep blue-slate dark-forest distance fog + billowing pale-blue abyssal pheromone mist below!
 */
function createHairShaftMaterials(albedoTex, normalTex) {
  const sharedUniforms = {
    uTime: { value: 0 },
    uAlbedoMap: { value: albedoTex },
    uNormalMap: { value: normalTex },
    uSunDir: { value: new THREE.Vector3(-0.62, 0.36, 0.69).normalize() },
    uSunColor: { value: new THREE.Color(0.56, 0.68, 0.90) }, // Cool moonlit cosmic silver-blue grazing light!
    uSkyFillTop: { value: new THREE.Color(0.045, 0.058, 0.095) },
    uSkyFillBot: { value: new THREE.Color(0.022, 0.028, 0.042) },
    uFogColor: { value: new THREE.Color(0.050, 0.062, 0.088) },
    uFogDensity: { value: 0.00128 },
    uFlashPos: { value: new THREE.Vector3(-125, 22, 272) },
    uFlashDir: { value: new THREE.Vector3(0.4, 0, -0.9) },
    uFlashEnabled: { value: 1.0 },
    uMoodDoubt: { value: 1.0 },
  };

  const nearMidMat = new THREE.ShaderMaterial({
    uniforms: sharedUniforms,
    vertexShader: /* glsl */ `
      attribute float aScaleAO;
      attribute vec2 aCylUv;

      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying float vScaleAO;
      varying vec2 vCylUv;

      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vNormal = normalize(mat3(modelMatrix) * normal);
        vScaleAO = aScaleAO;
        vCylUv = aCylUv;
        gl_Position = projectionMatrix * viewMatrix * wp;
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
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform vec3 uFlashPos;
      uniform vec3 uFlashDir;
      uniform float uFlashEnabled;
      uniform float uMoodDoubt;

      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying float vScaleAO;
      varying vec2 vCylUv;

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
        vec3 viewVec = cameraPosition - vWorldPos;
        float dist = length(viewVec);
        vec3 V = viewVec / max(dist, 0.0001);
        vec3 Ngeom = normalize(vNormal);

        // Hardware Mipmap downsampling + distance-gated fine normal/specular cutoff
        float mipBias = smoothstep(130.0, 880.0, dist) * 3.6;
        float nearW = 1.0 - smoothstep(35.0, 340.0, dist);
        float fineFade = 1.0 - smoothstep(240.0, 820.0, dist);

        // Cylindrical macro & near cuticle scale UVs (tiled naturally around the 1,570m hair circumference!)
        vec2 uvMacro = vCylUv * vec2(14.0, 14.0);
        vec2 uvNear  = vCylUv * vec2(42.0, 42.0);

        vec3 albMacro = texture2D(uAlbedoMap, uvMacro, mipBias).rgb;
        vec3 rawAlb = albMacro;
        vec3 N = Ngeom;
        float scaleRelief = 0.5;

        if (fineFade > 0.005) {
          // Build local cylindrical tangent frame (T = horizontal around shaft, B = vertical along hair)
          vec3 radOut = normalize(vec3(vWorldPos.x, 0.0, vWorldPos.z) + vec3(0.0001, 0.0, 0.0));
          vec3 T = normalize(vec3(-radOut.z, 0.0, radOut.x));
          vec3 B = normalize(cross(Ngeom, T));

          vec4 nrmMacro = texture2D(uNormalMap, uvMacro, mipBias * 0.75);
          vec3 nmM = nrmMacro.rgb * 2.0 - 1.0;
          vec3 perturb = (T * nmM.x + B * nmM.y) * (0.85 * fineFade);
          scaleRelief = mix(0.5, nrmMacro.a, fineFade);

          if (nearW > 0.005) {
            vec3 albNear = texture2D(uAlbedoMap, uvNear, mipBias * 0.4).rgb;
            vec4 nrmNear = texture2D(uNormalMap, uvNear, mipBias * 0.4);
            rawAlb = mix(albMacro, albNear, nearW * 0.45);
            vec3 nmN = nrmNear.rgb * 2.0 - 1.0;
            perturb += (T * nmN.x + B * nmN.y) * (0.55 * nearW);
            scaleRelief = mix(scaleRelief, nrmNear.a, nearW * 0.42);
          }

          N = normalize(Ngeom + perturb);
        }

        // Deep charcoal-obsidian human hair keratin base color (darker & colder than Sector 01!)
        vec3 baseCol = srgbToLinear(clamp(rawAlb * 1.18, 0.0, 1.0));
        // Subtle cool slate-indigo keratin undertone + deep shadow tucked under overhanging cuticle ledges
        baseCol *= vec3(0.86, 0.92, 1.04);
        float ao = clamp(vScaleAO * 0.78 + scaleRelief * 0.34, 0.14, 1.0);
        baseCol *= ao;

        // 1. Cold Moonlit Starlight Grazing Illumination
        vec3 L = normalize(uSunDir);
        float NdotL = dot(N, L);
        float wrapDiff = clamp((NdotL + 0.24) / 1.24, 0.0, 1.0);
        vec3 ambient = mix(uSkyFillBot, uSkyFillTop, N.y * 0.5 + 0.5) * ao;

        vec3 color = baseCol * (ambient * 0.55 + uSunColor * wrapDiff * 0.82);

        // 2. Silky Human Hair Keratin Specular Sheen + Cold Cosmic Limb Rim (fades past 820m!)
        if (fineFade > 0.005) {
          vec3 H = normalize(L + V);
          float NdotH = max(dot(N, H), 0.0);
          float sharpDiff = max(NdotL, 0.0);
          float hairSheen = safePow(NdotH, 28.0) * 0.24 * sharpDiff;
          float wetEdgeSpec = safePow(NdotH, 76.0) * 0.32 * sharpDiff * smoothstep(0.45, 0.92, scaleRelief);
          float fresnel = safePow(1.0 - clamp(dot(N, V), 0.0, 1.0), 2.8);
          vec3 coldRim = vec3(0.24, 0.34, 0.54) * fresnel * (0.48 + 0.32 * uMoodDoubt);

          color += (uSunColor * (hairSheen + wetEdgeSpec) + coldRim) * fineFade;
        }

        // 3. Dramatic Starship Forward Searchlight Beam (Signature hero lighting from 黑暗森陵.jpg!)
        if (uFlashEnabled > 0.5 && dist < 440.0) {
          vec3 toFrag = vWorldPos - uFlashPos;
          float fDist = length(toFrag);
          vec3 fDir = toFrag / max(fDist, 0.001);
          float spotCos = dot(fDir, normalize(uFlashDir));
          float coreCone = smoothstep(0.91, 0.98, spotCos);
          float haloCone = smoothstep(0.76, 0.93, spotCos) * 0.22;
          float atten = 1.0 / (1.0 + 0.0036 * fDist + 0.00014 * fDist * fDist);
          float fNdotL = clamp((dot(N, -fDir) + 0.22) / 1.22, 0.0, 1.0);
          vec3 fH = normalize(-fDir + V);
          float fSpec = safePow(max(dot(N, fH), 0.0), 42.0) * 0.42;
          vec3 flashCol = vec3(1.45, 1.28, 1.04); // Crisp bright warm-white searchlight cutting through darkness!
          color += (baseCol * fNdotL * 1.65 + vec3(0.42, 0.44, 0.48) * fSpec) * flashCol * (coreCone + haloCone) * atten;
        }

        // 4. Lower Abyssal Pheromone Mist Sea (dense ghostly pale-slate vapor rising from y < -180!)
        float mistDrift = 0.78 + 0.22 * vnoise(vec2((vWorldPos.x + vWorldPos.z) * 0.005 + uTime * 0.018, vWorldPos.y * 0.005));
        float lowerMist = smoothstep(-140.0, -540.0, vWorldPos.y) * mistDrift;
        vec3 pheromoneMistCol = vec3(0.115, 0.145, 0.185);
        color = mix(color, pheromoneMistCol, clamp(lowerMist * 0.88, 0.0, 0.90));

        // 5. Dark Forest Exp2 Distance Fog + Upper Deep-Space Fade
        float exp2Fog = 1.0 - exp(-safePow(dist * uFogDensity, 2.0));
        color = mix(color, uFogColor, clamp(exp2Fog * 0.90, 0.0, 0.92));

        float upperVoid = smoothstep(750.0, 2200.0, vWorldPos.y);
        color = mix(color, vec3(0.016, 0.020, 0.032), upperVoid * 0.82);

        gl_FragColor = vec4(clamp(color, vec3(0.0), vec3(3.5)), 1.0);
      }
    `,
  });

  // Ultra-light Far Hair Material (LOD2 chunks + upper/lower far extensions: 1 mipmap tap, zero normals/spec!)
  const farSoftMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: sharedUniforms.uTime,
      uAlbedoMap: sharedUniforms.uAlbedoMap,
      uSunDir: sharedUniforms.uSunDir,
      uSunColor: sharedUniforms.uSunColor,
      uSkyFillTop: sharedUniforms.uSkyFillTop,
      uSkyFillBot: sharedUniforms.uSkyFillBot,
      uFogColor: sharedUniforms.uFogColor,
      uFogDensity: sharedUniforms.uFogDensity,
    },
    vertexShader: /* glsl */ `
      attribute float aScaleAO;
      attribute vec2 aCylUv;
      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying float vScaleAO;
      varying vec2 vCylUv;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vNormal = normalize(mat3(modelMatrix) * normal);
        vScaleAO = aScaleAO;
        vCylUv = aCylUv;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uAlbedoMap;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uSkyFillTop;
      uniform vec3 uSkyFillBot;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying float vScaleAO;
      varying vec2 vCylUv;

      float safePow(float x, float e) { return pow(max(x, 0.0001), e); }
      vec3 srgbToLinear(vec3 c) { return pow(max(c, vec3(0.0001)), vec3(2.2)); }

      void main() {
        float dist = length(cameraPosition - vWorldPos);
        vec3 N = normalize(vNormal);
        vec3 rawAlb = texture2D(uAlbedoMap, vCylUv * vec2(14.0, 14.0), 3.8).rgb;
        vec3 baseCol = srgbToLinear(clamp(rawAlb * 1.18, 0.0, 1.0)) * vec3(0.86, 0.92, 1.04);
        float ao = clamp(vScaleAO * 0.78 + 0.17, 0.14, 1.0);
        baseCol *= ao;

        float wrapDiff = clamp((dot(N, normalize(uSunDir)) + 0.24) / 1.24, 0.0, 1.0);
        vec3 ambient = mix(uSkyFillBot, uSkyFillTop, N.y * 0.5 + 0.5) * ao;
        vec3 color = baseCol * (ambient * 0.55 + uSunColor * wrapDiff * 0.82);

        float lowerMist = smoothstep(-140.0, -540.0, vWorldPos.y);
        color = mix(color, vec3(0.115, 0.145, 0.185), clamp(lowerMist * 0.88, 0.0, 0.90));

        float exp2Fog = 1.0 - exp(-safePow(dist * uFogDensity, 2.0));
        color = mix(color, uFogColor, clamp(exp2Fog * 0.90, 0.0, 0.92));

        float upperVoid = smoothstep(750.0, 2200.0, vWorldPos.y);
        color = mix(color, vec3(0.016, 0.020, 0.032), upperVoid * 0.82);

        gl_FragColor = vec4(clamp(color, vec3(0.0), vec3(2.5)), 1.0);
      }
    `,
  });

  return { nearMidMat, farSoftMat, sharedUniforms };
}

/**
 * Builds one sculpted cylindrical chunk BufferGeometry on the central hair shaft with seamless
 * analytical cross-boundary normals!
 */
function buildHairChunkGeo(theta0, theta1, y0, y1, segT, segY) {
  const cols = segT + 1;
  const rows = segY + 1;
  const count = cols * rows;

  const positions = new Float32Array(count * 3);
  const normals = new Float32Array(count * 3);
  const uvs = new Float32Array(count * 2);
  const scaleAO = new Float32Array(count);

  const avgR = DARK_FOREST_CONFIG.baseRadius;
  const totalHeightSpan = 1240.0;

  for (let iy = 0; iy <= segY; iy++) {
    const ty = iy / segY;
    const y = y0 + (y1 - y0) * ty;
    for (let it = 0; it <= segT; it++) {
      const tt = it / segT;
      const theta = theta0 + (theta1 - theta0) * tt;
      const s = sampleHairSurface(theta, y);
      const idx = iy * cols + it;

      positions[idx * 3]     = s.pos.x;
      positions[idx * 3 + 1] = s.pos.y;
      positions[idx * 3 + 2] = s.pos.z;
      normals[idx * 3]       = s.normal.x;
      normals[idx * 3 + 1]   = s.normal.y;
      normals[idx * 3 + 2]   = s.normal.z;

      uvs[idx * 2]     = theta / (Math.PI * 2);
      uvs[idx * 2 + 1] = (y + 620.0) / totalHeightSpan;

      // Darken recesses tucked directly under overhanging cuticle lips for dramatic shingle depth!
      const relief = THREE.MathUtils.clamp((s.radius - (avgR - 8.0)) / 36.0, 0.16, 1.0);
      scaleAO[idx] = relief;
    }
  }

  // Outward-facing CCW triangles (verified: dP/dTheta × dP/dY points INWARD, so dP/dY × dP/dTheta points OUTWARD!)
  // At theta=0: i00=(R,y,0), i10=(R,y,+dZ), i01=(R,y+dY,0) -> (i01-i00)×(i10-i00) = (0,dY,0)×(0,0,dZ) = (+dY*dZ,0,0) OUTWARD!
  const indices = new Uint32Array(segT * segY * 6);
  let ptr = 0;
  for (let iy = 0; iy < segY; iy++) {
    for (let it = 0; it < segT; it++) {
      const i00 = iy * cols + it;
      const i10 = i00 + 1;
      const i01 = (iy + 1) * cols + it;
      const i11 = i01 + 1;
      indices[ptr++] = i00; indices[ptr++] = i01; indices[ptr++] = i10;
      indices[ptr++] = i10; indices[ptr++] = i01; indices[ptr++] = i11;
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.setAttribute('aCylUv', new THREE.BufferAttribute(uvs, 2));
  geo.setAttribute('aScaleAO', new THREE.BufferAttribute(scaleAO, 1));
  geo.setIndex(new THREE.BufferAttribute(indices, 1));
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Surrounding Forest of Distant Flat Tangent RGBA Sky-Card Hair Pillars (The "Blue" Pillars in User's Sketch!):
 * Added to `skyScene` (ONLY visible when Sector 02 is active!) so dozens of towering dark scaled hair columns
 * surround the player at multiple atmospheric depths and frame dim Northern Alicia just like `黑暗森陵.jpg`!
 */
function createDistantHairForestSkyGroup() {
  const group = new THREE.Group();
  group.name = 'DarkForest_SkyCard_HairPillars';
  const loader = new THREE.TextureLoader();
  const cardTex = loader.load('assets/sector02_dark_forest/hair_pillar_card.webp');
  cardTex.anisotropy = 4;
  cardTex.wrapS = THREE.ClampToEdgeWrapping;
  cardTex.wrapT = THREE.ClampToEdgeWrapping;

  const mats = [];
  const items = [];

  function makePillarMat({ flipU = false, brightness = 0.42, veil = 0.48, depthTint = 0.0 }) {
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthTest: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uMap: { value: cardTex },
        uTime: { value: 0 },
        uFlipU: { value: flipU ? 1.0 : 0.0 },
        uBrightness: { value: brightness },
        uVeil: { value: veil },
        uDepthTint: { value: depthTint },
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
        uniform sampler2D uMap;
        uniform float uTime;
        uniform float uFlipU;
        uniform float uBrightness;
        uniform float uVeil;
        uniform float uDepthTint;
        varying vec2 vUv;
        varying vec3 vWorldPos;

        vec3 srgbToLinear(vec3 c) { return pow(max(c, vec3(0.0001)), vec3(2.2)); }

        void main() {
          vec2 uv = vec2(uFlipU > 0.5 ? (1.0 - vUv.x) : vUv.x, vUv.y);
          vec4 tex = texture2D(uMap, uv);
          if (tex.a < 0.08) discard;

          float alpha = smoothstep(0.14, 0.88, tex.a);
          // Soft fade at very top/bottom of card so shafts vanish smoothly into cosmos & abyssal mist
          alpha *= smoothstep(0.0, 0.08, vUv.y) * smoothstep(1.0, 0.90, vUv.y);
          if (alpha < 0.015) discard;

          vec3 col = srgbToLinear(tex.rgb) * uBrightness;
          vec3 forestMist = mix(vec3(0.042, 0.055, 0.082), vec3(0.022, 0.028, 0.046), uDepthTint);
          col = mix(col, forestMist, uVeil);

          // Dense ghostly pale-blue mist shrouding the lower base of distant hair columns
          float baseFog = 1.0 - smoothstep(-1600.0, 260.0, vWorldPos.y);
          col = mix(col, vec3(0.085, 0.112, 0.148), clamp(baseFog * 0.86, 0.0, 0.90));

          // Deep cosmic darkness swallowing upper reaches
          float topFade = smoothstep(1600.0, 4200.0, vWorldPos.y);
          col = mix(col, vec3(0.012, 0.016, 0.028), topFade * 0.80);

          gl_FragColor = vec4(clamp(col, vec3(0.0), vec3(2.0)), alpha);
        }
      `,
    });
    mats.push(m);
    return m;
  }

  // Hand-tuned dramatic foreground/midground framing pillars + 360° surrounding forest canopy!
  // Carefully leaves a haunting starry corridor around Northern Alicia (+8° E) so her giant face
  // peeks dimly between towering dark scaled hair columns — straight out of `黑暗森陵.jpg`!
  const pillarSpecs = [
    // Near-Mid Framing Pillars flanking Alicia's Northern vista (iconic `黑暗森陵.jpg` left-side vertical bars,
    // keeping azimuth -24°..+5° cleanly open so BOTH of dim Alicia's eyes & face silhouette peer down through!)
    { az: -44,  dist: 1580, w: 1520, h: 6800, y: 780,  tilt:  0.03, bright: 0.45, veil: 0.34, flip: false, renderOrder: 3 },
    { az: -31,  dist: 2080, w: 1080, h: 7200, y: 920,  tilt: -0.02, bright: 0.35, veil: 0.48, flip: true,  renderOrder: 2 },
    { az:  22,  dist: 1750, w: 1680, h: 6800, y: 850,  tilt: -0.03, bright: 0.42, veil: 0.38, flip: true,  renderOrder: 3 },
    // Mid-Ring 360° Dark Forest Columns (11 monumental shafts surrounding the playable hair!)
    { az: -55,  dist: 1500, w: 1900, h: 6800, y: 600,  tilt:  0.04, bright: 0.46, veil: 0.32, flip: false, renderOrder: 3 },
    { az: -88,  dist: 1720, w: 2050, h: 7000, y: 700,  tilt: -0.04, bright: 0.40, veil: 0.40, flip: true,  renderOrder: 3 },
    { az: -122, dist: 1580, w: 1850, h: 6600, y: 550,  tilt:  0.03, bright: 0.42, veil: 0.38, flip: false, renderOrder: 3 },
    { az: -158, dist: 1820, w: 2100, h: 7200, y: 680,  tilt: -0.03, bright: 0.38, veil: 0.44, flip: true,  renderOrder: 3 },
    { az:  166, dist: 1620, w: 1920, h: 6800, y: 600,  tilt:  0.04, bright: 0.42, veil: 0.38, flip: false, renderOrder: 3 },
    { az:  130, dist: 1780, w: 2080, h: 7100, y: 720,  tilt: -0.02, bright: 0.38, veil: 0.44, flip: true,  renderOrder: 3 },
    { az:   94, dist: 1540, w: 1880, h: 6700, y: 580,  tilt:  0.03, bright: 0.44, veil: 0.35, flip: false, renderOrder: 3 },
    { az:   58, dist: 1680, w: 1960, h: 6900, y: 640,  tilt: -0.04, bright: 0.40, veil: 0.40, flip: true,  renderOrder: 3 },
    // Deep Far-Ring Silhouettes (9 ghostly misty distant columns adding labyrinth depth!)
    { az: -40,  dist: 3300, w: 2600, h: 9200, y: 1100, tilt: -0.02, bright: 0.26, veil: 0.68, flip: true,  renderOrder: 1 },
    { az: -72,  dist: 3500, w: 2800, h: 9400, y: 1200, tilt:  0.03, bright: 0.24, veil: 0.70, flip: false, renderOrder: 1 },
    { az: -108, dist: 3200, w: 2500, h: 9000, y: 1050, tilt: -0.03, bright: 0.26, veil: 0.68, flip: true,  renderOrder: 1 },
    { az: -144, dist: 3600, w: 2900, h: 9600, y: 1150, tilt:  0.02, bright: 0.24, veil: 0.72, flip: false, renderOrder: 1 },
    { az:  178, dist: 3400, w: 2700, h: 9200, y: 1100, tilt: -0.02, bright: 0.25, veil: 0.70, flip: true,  renderOrder: 1 },
    { az:  146, dist: 3550, w: 2800, h: 9400, y: 1200, tilt:  0.03, bright: 0.24, veil: 0.72, flip: false, renderOrder: 1 },
    { az:  112, dist: 3250, w: 2600, h: 9000, y: 1080, tilt: -0.02, bright: 0.26, veil: 0.68, flip: true,  renderOrder: 1 },
    { az:   74, dist: 3450, w: 2750, h: 9300, y: 1150, tilt:  0.03, bright: 0.25, veil: 0.70, flip: false, renderOrder: 1 },
    { az:   40, dist: 3650, w: 2650, h: 9500, y: 1120, tilt: -0.03, bright: 0.24, veil: 0.72, flip: true,  renderOrder: 1 },
  ];

  for (let i = 0; i < pillarSpecs.length; i++) {
    const s = pillarSpecs[i];
    const geo = new THREE.PlaneGeometry(s.w, s.h, 1, 1);
    const mat = makePillarMat({
      flipU: s.flip,
      brightness: s.bright,
      veil: s.veil,
      depthTint: s.dist > 2500 ? 1.0 : 0.0,
    });
    const mesh = new THREE.Mesh(geo, mat);
    const az = THREE.MathUtils.degToRad(s.az);
    mesh.position.set(Math.sin(az) * s.dist, s.y, -Math.cos(az) * s.dist);
    mesh.lookAt(0, s.y, 0);
    if (s.tilt) mesh.rotateZ(s.tilt);
    mesh.renderOrder = s.renderOrder;
    mesh.frustumCulled = false;
    group.add(mesh);
    items.push({ mesh, baseY: s.y, phase: i * 0.7 });
  }

  return {
    group,
    update(time) {
      for (const m of mats) m.uniforms.uTime.value = time;
      for (const it of items) {
        it.mesh.position.y = it.baseY + Math.sin(time * 0.14 + it.phase) * 14.0;
      }
    },
  };
}

/**
 * Distant Abyssal Skin Floor Silhouette & Drifting Pheromone Mist Sea far below (`y = -820`):
 * Pure visual scale backdrop echoing the hazy distant sunlit flesh hills at bottom-left of `黑暗森陵.jpg`!
 */
function createAbyssalMistBackdrop() {
  const group = new THREE.Group();
  group.name = 'DarkForest_Abyssal_Backdrop';

  // 1. Smooth hazy distant skin-hills floor far below the Pheromone Dead Zone (softly dissolves into mist!)
  const floorGeo = new THREE.RingGeometry(240, 4200, 80, 14);
  floorGeo.rotateX(-Math.PI / 2);
  const pos = floorGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const h =
      Math.sin(x * 0.0018 + z * 0.0012) * 68.0 +
      Math.cos(x * 0.0034 - z * 0.0026) * 34.0;
    pos.setY(i, h);
  }
  floorGeo.computeVertexNormals();

  const floorMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying vec3 vNormal;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying vec3 vNormal;
      void main() {
        vec3 N = normalize(vNormal);
        float diff = clamp(dot(N, normalize(vec3(-0.5, 0.45, 0.7))) * 0.6 + 0.4, 0.0, 1.0);
        vec3 skinHill = vec3(0.22, 0.16, 0.14) * diff;
        float dist = length(vWorldPos.xz);
        float mist = smoothstep(320.0, 2600.0, dist);
        vec3 col = mix(skinHill, vec3(0.048, 0.062, 0.088), clamp(0.48 + mist * 0.50, 0.0, 0.96));
        float alpha = (1.0 - smoothstep(1400.0, 3800.0, dist)) * 0.88;
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.position.y = -880;
  group.add(floorMesh);

  // 2. Soft Translucent Pheromone Vapor Canopy Disc hovering in the lower dead zone (`y = -460`)
  const mistGeo = new THREE.RingGeometry(245, 2200, 40, 2);
  mistGeo.rotateX(-Math.PI / 2);
  const mistMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vWorldPos;
      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p); vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      void main() {
        float r = length(vWorldPos.xz);
        float n = vnoise(vWorldPos.xz * 0.0026 + vec2(uTime * 0.02, -uTime * 0.015));
        float n2 = vnoise(vWorldPos.xz * 0.0062 - vec2(uTime * 0.014, uTime * 0.019));
        float density = (n * 0.65 + n2 * 0.35);
        float radialFade = smoothstep(245.0, 420.0, r) * (1.0 - smoothstep(1400.0, 2200.0, r));
        float alpha = clamp(smoothstep(0.24, 0.85, density) * radialFade * 0.44, 0.0, 0.46);
        if (alpha < 0.005) discard;
        gl_FragColor = vec4(vec3(0.18, 0.23, 0.30), alpha);
      }
    `,
  });
  const mistMesh = new THREE.Mesh(mistGeo, mistMat);
  mistMesh.position.y = -460;
  group.add(mistMesh);

  return {
    group,
    update(time) {
      floorMat.uniforms.uTime.value = time;
      mistMat.uniforms.uTime.value = time;
    },
  };
}

export class DarkForestWorld {
  constructor(worldScene, skyScene) {
    this.worldScene = worldScene;
    this.skyScene = skyScene;

    this.root = new THREE.Group();
    this.root.name = 'Sector02_DarkForest_World';
    this.root.visible = false;
    this.worldScene.add(this.root);

    this.lootRoot = new THREE.Group();
    this.lootRoot.name = 'DarkForest_Loot_Root';
    this.root.add(this.lootRoot);

    this.nodesRoot = new THREE.Group();
    this.nodesRoot.name = 'DarkForest_Mineral_Nodes';
    this.root.add(this.nodesRoot);

    // Distant sky-card hair forest lives in skyScene (toggled cleanly when Sector 02 is active!)
    this.skyForest = createDistantHairForestSkyGroup();
    this.skyForest.group.visible = false;
    this.skyScene.add(this.skyForest.group);

    this.chunkLods = [];
    this.objectLods = [];
    this.landmarks = [];
    this.caches = [];
    this.nodes = [];
    this.lootPods = [];
    this.beaconStrobes = [];
    this.condensateMats = [];
    this.orbitShards = [];
    this.staticColliders = [];
    this.beaconColliders = [];
    this.nodeColliders = [];
    this.ruinCenters = [];

    // 1. Build Colossal 3D Cuticle-Scaled Central Hair Shaft (24 Frustum-Culled LOD Chunks!)
    this._buildCentralHairShaft();

    // 2. Build Abyssal Skin Horizon & Pheromone Mist Sea far below
    this.abyssBackdrop = createAbyssalMistBackdrop();
    this.root.add(this.abyssBackdrop.group);

    // 3. Build Extraction Beacon Platform perched on a prominent sunlit cuticle ledge
    this.beaconPos = new THREE.Vector3();
    this.spawnPose = {
      theta: DARK_FOREST_CONFIG.spawnTheta,
      y: DARK_FOREST_CONFIG.spawnY,
      yaw: DARK_FOREST_CONFIG.spawnYaw,
    };
    this.beaconRadius = 15.0;
    this.beaconMesh = this._createClingingExtractionBeacon();
    this.root.add(this.beaconMesh.group);
    this._positionBeacon(DARK_FOREST_CONFIG.beaconTheta, DARK_FOREST_CONFIG.beaconY);

    // 4. Build 5 Hero Clinging Landmarks + ~34 Multi-Scale Clinging Ruins & Wrecks around 360°!
    this._buildHeroClingingLandmarks();
    this._buildDistributedClingingRuins();
  }

  _buildCentralHairShaft() {
    const loader = new THREE.TextureLoader();
    const alb = loader.load('assets/sector02_dark_forest/tex_hair_cuticle.webp');
    const nrm = loader.load('assets/sector02_dark_forest/tex_hair_cuticle_normal.webp');
    for (const t of [alb, nrm]) {
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.generateMipmaps = true;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.magFilter = THREE.LinearFilter;
      t.anisotropy = 2;
    }

    const { nearMidMat, farSoftMat, sharedUniforms } = createHairShaftMaterials(alb, nrm);
    this.hairMaterial = nearMidMat;
    this.hairFarMaterial = farSoftMat;
    this.hairUniforms = sharedUniforms;

    const shaftGroup = new THREE.Group();
    shaftGroup.name = 'Colossal_Central_Hair_Shaft';

    // Core sculpted playable & mid section: y ∈ [-620, +620] split into 6 vertical × 4 angular = 24 LOD chunks!
    const ySlices = 6;
    const tSlices = 4;
    const yMin = -620, yMax = 620;
    const dy = (yMax - yMin) / ySlices;
    const dt = (Math.PI * 2) / tSlices;

    for (let iy = 0; iy < ySlices; iy++) {
      const y0 = yMin + iy * dy;
      const y1 = y0 + dy;
      const yMid = (y0 + y1) * 0.5;
      for (let it = 0; it < tSlices; it++) {
        const t0 = it * dt;
        const t1 = t0 + dt;
        const tMid = (t0 + t1) * 0.5;

        const geo0 = buildHairChunkGeo(t0, t1, y0, y1, 36, 36);
        const geo1 = buildHairChunkGeo(t0, t1, y0, y1, 16, 16);
        const geo2 = buildHairChunkGeo(t0, t1, y0, y1, 8, 8);

        // Shift chunk geometries into local chunk-center coordinates so THREE.LOD distance is exact!
        const cx = Math.cos(tMid) * DARK_FOREST_CONFIG.baseRadius;
        const cz = Math.sin(tMid) * DARK_FOREST_CONFIG.baseRadius;
        for (const g of [geo0, geo1, geo2]) {
          g.translate(-cx, -yMid, -cz);
          g.computeBoundingSphere();
        }

        const m0 = new THREE.Mesh(geo0, nearMidMat);
        const m1 = new THREE.Mesh(geo1, nearMidMat);
        const m2 = new THREE.Mesh(geo2, farSoftMat);
        m0.frustumCulled = true;
        m1.frustumCulled = true;
        m2.frustumCulled = true;

        const lod = new THREE.LOD();
        lod.position.set(cx, yMid, cz);
        lod.addLevel(m0, 0);
        lod.addLevel(m1, 540);
        lod.addLevel(m2, 920);
        shaftGroup.add(lod);
        this.chunkLods.push(lod);
      }
    }

    // Ultra-light Far Upper Extension (+620 -> +2600) & Far Lower Extension (-1600 -> -620)
    const upperGeo = buildHairChunkGeo(0, Math.PI * 2, 620, 2600, 24, 8);
    const lowerGeo = buildHairChunkGeo(0, Math.PI * 2, -1600, -620, 24, 6);
    shaftGroup.add(new THREE.Mesh(upperGeo, farSoftMat));
    shaftGroup.add(new THREE.Mesh(lowerGeo, farSoftMat));

    this.root.add(shaftGroup);
  }

  _createClingingExtractionBeacon() {
    const mats = getIndustrialMaterials();
    const group = new THREE.Group();
    group.scale.setScalar(0.50);

    // Heavy structural support truss anchored deep back into the dark hair scale wall
    const brace = new THREE.Mesh(new THREE.BoxGeometry(6.5, 5.5, 42.0), mats.darkIron);
    group.add(brace);

    const pad = new THREE.Mesh(new THREE.CylinderGeometry(11.0, 13.0, 2.4, 14), mats.colonyHull);
    pad.position.y = 0.0;
    group.add(pad);

    const greenMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 1.45, 0.78) });
    const amberMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.75, 1.05, 0.30) });
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(1.0, 15.0, 1.0), mats.darkIron);
      pylon.position.set(Math.cos(a) * 9.5, 7.5, Math.sin(a) * 9.5);
      group.add(pylon);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.6, 1.2), i % 2 === 0 ? greenMat : amberMat);
      cap.position.set(Math.cos(a) * 9.5, 15.2, Math.sin(a) * 9.5);
      group.add(cap);
      this.beaconStrobes.push(cap);
    }

    const ringMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(0.28, 1.25, 0.74),
      transparent: true,
      opacity: 0.56,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const baseRing = new THREE.Mesh(new THREE.RingGeometry(8.8, 10.0, 36), ringMat);
    baseRing.rotation.x = -Math.PI / 2;
    baseRing.position.y = 1.4;
    group.add(baseRing);

    const beamMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(0.24, 0.92, 0.62),
      transparent: true,
      opacity: 0.075,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 9.2, 260, 20, 1, true), beamMat);
    beam.position.y = 130;
    group.add(beam);

    const holoRings = [];
    for (let i = 0; i < 2; i++) {
      const hr = new THREE.Mesh(new THREE.TorusGeometry(8.2, 0.14, 6, 32), ringMat);
      hr.rotation.x = Math.PI / 2;
      hr.position.y = 8 + i * 28;
      group.add(hr);
      holoRings.push(hr);
    }

    return { group, brace, beam, beamMat, ringMat, holoRings };
  }

  _positionBeacon(theta, y) {
    const surf = sampleHairSurface(theta, y);
    const padWorldPos = surf.pos.clone().addScaledVector(surf.radialOut, 12.0);
    this.beaconPos.copy(padWorldPos);

    const { group, brace } = this.beaconMesh;
    group.position.copy(padWorldPos);

    const lookTarget = surf.pos.clone().sub(padWorldPos);
    const braceYaw = Math.atan2(lookTarget.x, lookTarget.z);
    brace.rotation.y = braceYaw;
    brace.position.set(Math.sin(braceYaw) * 18.0, -3.5, Math.cos(braceYaw) * 18.0);
    group.updateMatrixWorld(true);

    this.beaconColliders = [
      makeObbColliderFromMesh(brace, 3.25, 2.75, 21.0, '撤離平台支撐架'),
      makeSphereCollider(padWorldPos.clone().add(new THREE.Vector3(0, -0.4, 0)), 6.0, '毛冠撤離平台'),
    ];
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      const pBot = new THREE.Vector3(Math.cos(a) * 9.5, 0.5, Math.sin(a) * 9.5).applyMatrix4(group.matrixWorld);
      const pTop = new THREE.Vector3(Math.cos(a) * 9.5, 15.2, Math.sin(a) * 9.5).applyMatrix4(group.matrixWorld);
      this.beaconColliders.push(makeCapsuleCollider(pBot, pTop, 0.75, '撤離信標塔柱'));
    }
  }

  _buildHeroClingingLandmarks() {
    const mats = getIndustrialMaterials();
    const dMats = mats.distant;
    const warmWindowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.95, 1.18, 0.36) });

    // 5 Monumental Clinging Landmarks around the 360° Hair Shaft (including hero illuminated Ring Outpost
    // right in the spawn sightline, echoing `黑暗森陵.jpg`!)
    const specs = [
      {
        id: 'df_ring_perch',
        name: '毛鱗星環哨站',
        subtitle: '卡在巨毛鱗片懸崖上的古代星環與非法採油前哨',
        commsEvent: 'enter_ring',
        theta: Math.PI * 1.03,
        y: 54,
        kind: 'ring_outpost',
      },
      {
        id: 'df_suspended_ark',
        name: '懸吊星際方舟',
        subtitle: '斜插在巨毛鱗縫中的失事重型殖民運輸方舟',
        commsEvent: 'enter_ark',
        theta: Math.PI * 0.12,
        y: -75,
        kind: 'ark_wedge',
      },
      {
        id: 'df_tangled_leviathan',
        name: '纏繞巨獸骨巢',
        subtitle: '勾掛於陰影毛鱗之間的遠古星海巨獸肋骨殘骸',
        commsEvent: 'enter_leviathan',
        theta: -Math.PI * 0.38,
        y: 120,
        kind: 'bone_nest',
      },
      {
        id: 'df_moonlet_snag',
        name: '碎裂星核岩礁',
        subtitle: '被黏稠毛脂封固在巨毛背面的碎裂行星地殼',
        commsEvent: 'enter_moonlet',
        theta: -Math.PI * 0.84,
        y: -145,
        kind: 'crust_snag',
      },
      {
        id: 'df_chitin_hive',
        name: '高空異星甲殼巢',
        subtitle: '盤踞於上層毛冠帶的石化巨蟲背甲與盜採艦據點',
        commsEvent: 'enter_carapace',
        theta: Math.PI * 0.92,
        y: 195,
        kind: 'chitin_hive',
      },
    ];

    for (const sp of specs) {
      const surf = sampleHairSurface(sp.theta, sp.y);
      const lod = new THREE.LOD();
      lod.position.copy(surf.pos).addScaledVector(surf.radialOut, -4.0);
      orientClingingObject(lod, surf.radialOut, sp.theta * 0.5, 0.25);

      const g0 = new THREE.Group();
      const g1 = new THREE.Group();
      const g2 = new THREE.Group();

      if (sp.kind === 'ring_outpost') {
        // Signature `黑暗森陵.jpg` landmark: Watertight capped broken orbital ring + glowing amber industrial outpost ledge!
        const ring0 = new THREE.Mesh(createCappedTorusGeometry(28, 3.2, 12, 32, Math.PI * 1.15), mats.megastructureHull);
        ring0.position.set(0, 14, 0);
        ring0.rotation.set(0.35, 0.2, -0.35);
        g0.add(ring0);

        const deck0 = new THREE.Mesh(new THREE.BoxGeometry(22, 4.5, 16), mats.colonyHull);
        deck0.position.set(-4, 5, 4);
        g0.add(deck0);

        const buildings = [];
        for (let k = 0; k < 3; k++) {
          const bH = 7 + k * 2.5;
          const bld = new THREE.Mesh(new THREE.BoxGeometry(4.5, bH, 4.8), mats.darkIron);
          bld.position.set(-10 + k * 6.5, 9.5 + k * 1.2, 4);
          g0.add(bld);
          buildings.push({ mesh: bld, h: bH });
          const lamp = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.9, 1.4), warmWindowMat);
          lamp.position.set(-10 + k * 6.5, 13.5 + k * 2.2, 6.2);
          g0.add(lamp);
          this.beaconStrobes.push(lamp);
        }

        const ring1 = new THREE.Mesh(createCappedTorusGeometry(28, 3.2, 6, 14, Math.PI * 1.15), dMats.megastructureHull);
        ring1.position.copy(ring0.position); ring1.rotation.copy(ring0.rotation);
        g1.add(ring1);
        const deck1 = new THREE.Mesh(new THREE.BoxGeometry(22, 4.5, 16), dMats.darkIron);
        deck1.position.copy(deck0.position);
        g1.add(deck1);

        const ring2 = new THREE.Mesh(createCappedTorusGeometry(28, 3.5, 5, 9, Math.PI * 1.15), dMats.megastructureHull);
        ring2.position.copy(ring0.position); ring2.rotation.copy(ring0.rotation);
        g2.add(ring2);

        lod.addLevel(g0, 0); lod.addLevel(g1, 360); lod.addLevel(g2, 760);
        lod.updateMatrixWorld(true);
        this.staticColliders.push(makeTorusArcColliderFromMesh(ring0, 28, 3.5, Math.PI * 1.15, sp.name));
        this.staticColliders.push(makeObbColliderFromMesh(deck0, 11, 2.25, 8, '前哨平台'));
        for (const b of buildings) {
          this.staticColliders.push(makeObbColliderFromMesh(b.mesh, 2.35, b.h * 0.5, 2.5, '前哨指揮塔'));
        }
      } else if (sp.kind === 'ark_wedge') {
        const hull0 = new THREE.Mesh(new THREE.BoxGeometry(16, 12, 34), mats.megastructureHull);
        hull0.position.set(0, 12, 0);
        hull0.rotation.set(0.32, 0.4, -0.24);
        g0.add(hull0);
        const stern0 = new THREE.Mesh(new THREE.BoxGeometry(14, 11, 22), mats.pirateHull);
        stern0.position.set(14, 9, 10);
        stern0.rotation.set(-0.22, -0.5, 0.35);
        g0.add(stern0);
        const beacon = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.2, 1.8), warmWindowMat);
        beacon.position.set(-2, 20, 8);
        g0.add(beacon);
        this.beaconStrobes.push(beacon);

        const hull1 = new THREE.Mesh(new THREE.BoxGeometry(16, 12, 34), dMats.megastructureHull);
        hull1.position.copy(hull0.position); hull1.rotation.copy(hull0.rotation);
        g1.add(hull1);
        g2.add(hull1.clone());

        lod.addLevel(g0, 0); lod.addLevel(g1, 360); lod.addLevel(g2, 760);
        lod.updateMatrixWorld(true);
        this.staticColliders.push(makeObbColliderFromMesh(hull0, 8, 6, 17, sp.name));
        this.staticColliders.push(makeObbColliderFromMesh(stern0, 7, 5.5, 11, '方舟船尾'));
      } else if (sp.kind === 'bone_nest') {
        const ribs = [];
        for (let i = 0; i < 6; i++) {
          const zOff = (i - 2.5) * 9.5;
          const sc = 0.72 + 0.35 * Math.sin((i / 5) * Math.PI);
          for (const side of [-1, 1]) {
            const rb = new THREE.Mesh(createCappedTorusGeometry(20 * sc, 1.45 * sc, 10, 22, Math.PI * 0.46), mats.fossilBone);
            rb.position.set(side * 1.5, 4, zOff);
            rb.rotation.set(0.14, side === -1 ? 0 : Math.PI, Math.PI * 0.56);
            g0.add(rb);
            ribs.push({ mesh: rb, r: 20 * sc, tube: 1.5 * sc });

            const rb1 = new THREE.Mesh(createCappedTorusGeometry(20 * sc, 1.45 * sc, 5, 9, Math.PI * 0.46), dMats.fossilBone);
            rb1.position.copy(rb.position); rb1.rotation.copy(rb.rotation);
            g1.add(rb1);
            if (i % 2 === 0) g2.add(rb1.clone());
          }
        }
        lod.addLevel(g0, 0); lod.addLevel(g1, 360); lod.addLevel(g2, 760);
        lod.updateMatrixWorld(true);
        for (const rb of ribs) {
          this.staticColliders.push(makeTorusArcColliderFromMesh(rb.mesh, rb.r, rb.tube, Math.PI * 0.46, sp.name));
        }
      } else if (sp.kind === 'crust_snag') {
        const rockMeshes = [];
        for (let k = 0; k < 4; k++) {
          const rock = new THREE.Mesh(getGeologicalRockGeometry(k % 4, 0.28, true, 2), mats.planetCrust);
          const sc = k === 0 ? 15.5 : 8.5 + k * 1.8;
          rock.scale.set(sc * 1.2, sc * 0.9, sc);
          rock.position.set((k - 1.5) * 11, 8 + (k % 2) * 5, (k % 2 === 0 ? -7 : 7));
          g0.add(rock);
          rockMeshes.push(rock);
          if (k < 2) {
            const r1 = new THREE.Mesh(getGeologicalRockGeometry(k, 0.26, false, 0), dMats.planetCrust);
            r1.scale.copy(rock.scale); r1.position.copy(rock.position);
            g1.add(r1);
          }
        }
        const ember = new THREE.Mesh(getGeologicalRockGeometry(1, 0.22, true, 1), mats.magmaVein);
        ember.scale.set(6.5, 4.0, 9.0);
        ember.position.set(0, 7, 0);
        g0.add(ember);
        const r2 = new THREE.Mesh(getGeologicalRockGeometry(0, 0.26, false, 0), dMats.planetCrust);
        r2.scale.set(18, 13, 15);
        r2.position.set(0, 9, 0);
        g2.add(r2);

        lod.addLevel(g0, 0); lod.addLevel(g1, 360); lod.addLevel(g2, 760);
        lod.updateMatrixWorld(true);
        for (const rk of rockMeshes) {
          this.staticColliders.push(makeAutoObbColliderFromMesh(rk, sp.name, 0.92));
        }
        this.staticColliders.push(makeAutoObbColliderFromMesh(ember, sp.name, 0.92));
      } else {
        const plates = [];
        for (let i = 0; i < 4; i++) {
          const majR = 21 - i * 2.0;
          const tubR = 3.5 - i * 0.3;
          const pl = new THREE.Mesh(createCappedTorusGeometry(majR, tubR, 10, 22, Math.PI * 0.82), mats.chitinShell);
          pl.position.set(0, 3, -12 + i * 8.5);
          pl.rotation.set(0.16, 0, Math.PI * 0.08);
          g0.add(pl);
          plates.push({ mesh: pl, r: majR, tube: tubR });

          const pl1 = new THREE.Mesh(createCappedTorusGeometry(majR, tubR, 5, 9, Math.PI * 0.82), dMats.chitinShell);
          pl1.position.copy(pl.position); pl1.rotation.copy(pl.rotation);
          g1.add(pl1);
          if (i % 2 === 0) g2.add(pl1.clone());
        }
        lod.addLevel(g0, 0); lod.addLevel(g1, 360); lod.addLevel(g2, 760);
        lod.updateMatrixWorld(true);
        for (const p of plates) {
          this.staticColliders.push(makeTorusArcColliderFromMesh(p.mesh, p.r, p.tube, Math.PI * 0.82, sp.name));
        }
      }

      this.root.add(lod);
      this.objectLods.push(lod);

      const centerW = surf.pos.clone().addScaledVector(surf.radialOut, 24.0);
      const markerW = surf.pos.clone().addScaledVector(surf.radialOut, 36.0);
      const worldSlots = [
        surf.pos.clone().addScaledVector(surf.radialOut, 18.0).addScaledVector(surf.tanTheta, 10.0),
        surf.pos.clone().addScaledVector(surf.radialOut, 24.0).addScaledVector(surf.tanY, 10.0),
        surf.pos.clone().addScaledVector(surf.radialOut, 20.0).addScaledVector(surf.tanTheta, -10.0),
      ];

      this.landmarks.push({
        id: sp.id,
        name: sp.name,
        subtitle: sp.subtitle,
        commsEvent: sp.commsEvent,
        center: centerW,
        entryRadius: 42.0,
        markerPos: markerW,
        group: lod,
        slots: worldSlots,
        hotMod: null,
      });
    }
  }

  _buildDistributedClingingRuins() {
    const mats = getIndustrialMaterials();
    const dMats = mats.distant;
    const rand = mulberry32(77319);

    const shared = {
      ring0: createCappedTorusGeometry(17, 2.1, 8, 18, Math.PI * 0.72),
      ring1: createCappedTorusGeometry(17, 2.1, 5, 9, Math.PI * 0.72),
      hullBox: new THREE.BoxGeometry(10.5, 7.5, 16.0),
      padBox: new THREE.BoxGeometry(14.0, 2.8, 11.0),
      tower0: new THREE.CylinderGeometry(2.2, 2.8, 12.0, 8),
      tower1: new THREE.CylinderGeometry(2.2, 2.8, 12.0, 5),
      rib0: createCappedTorusGeometry(13.5, 1.05, 8, 16, Math.PI * 0.48),
      rib1: createCappedTorusGeometry(13.5, 1.05, 4, 8, Math.PI * 0.48),
      lampGeo: new THREE.BoxGeometry(1.4, 0.6, 0.9),
      warmLampMat: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.95, 1.15, 0.34) }),
      tealLampMat: new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 1.55, 1.55) }),
    };

    // Stratified 10-angle × 4-height grid = ~36 clinging industrial outposts, wedged wrecks & fossils around 360°!
    const tCols = 10;
    const yRows = 4;
    const yMin = -305, yMax = 305;
    const dy = (yMax - yMin) / yRows;
    const dt = (Math.PI * 2) / tCols;

    let idx = 0;
    for (let ry = 0; ry < yRows; ry++) {
      for (let ct = 0; ct < tCols; ct++) {
        const theta = (ct + 0.16 + rand() * 0.68) * dt;
        const y = yMin + (ry + 0.16 + rand() * 0.68) * dy;
        const surf = sampleHairSurface(theta, y);

        // Keep Hero Landmarks, Spawn, and Extraction Beacon clear
        let skip = surf.pos.distanceTo(this.beaconPos) < 58;
        const spawnSurf = sampleHairSurface(DARK_FOREST_CONFIG.spawnTheta, DARK_FOREST_CONFIG.spawnY);
        if (surf.pos.distanceTo(spawnSurf.pos) < 52) skip = true;
        for (const lm of this.landmarks) {
          if (surf.pos.distanceTo(lm.center) < 76) { skip = true; break; }
        }
        if (skip) continue;
        this.ruinCenters.push(surf.pos.clone());

        const s = 0.55 + rand() * 0.62;
        const lod = new THREE.LOD();
        lod.position.copy(surf.pos).addScaledVector(surf.radialOut, -2.5 * s);
        orientClingingObject(lod, surf.radialOut, rand() * Math.PI * 2, 0.24);
        lod.scale.setScalar(s);

        const g0 = new THREE.Group();
        const g1 = new THREE.Group();
        const g2Empty = new THREE.Group();

        const kind = idx % 5;
        idx++;

        if (kind === 0) {
          // Clinging miniature illuminated cliffside mining outpost (iconic `黑暗森陵.jpg` detail!)
          const pad = new THREE.Mesh(shared.padBox, mats.colonyHull);
          pad.position.set(0, 2.5, 0);
          g0.add(pad);
          const tw = new THREE.Mesh(shared.tower0, mats.megastructureHull);
          tw.position.set(-2.5, 8.2, -1.5);
          tw.rotation.z = -0.18;
          g0.add(tw);
          const lamp = new THREE.Mesh(shared.lampGeo, rand() < 0.7 ? shared.warmLampMat : shared.tealLampMat);
          lamp.position.set(3.2, 5.2, 3.6);
          g0.add(lamp);
          this.beaconStrobes.push(lamp);

          const pad1 = new THREE.Mesh(shared.padBox, dMats.darkIron);
          pad1.position.copy(pad.position);
          g1.add(pad1);
          const tw1 = new THREE.Mesh(shared.tower1, dMats.megastructureHull);
          tw1.position.copy(tw.position); tw1.rotation.copy(tw.rotation);
          g1.add(tw1);

          lod.addLevel(g0, 0); lod.addLevel(g1, 300); lod.addLevel(g2Empty, 740);
          lod.updateMatrixWorld(true);
          this.staticColliders.push(makeObbColliderFromMesh(pad, 7.0, 1.4, 5.5, '毛鱗前哨平台'));
          const twA = new THREE.Vector3(0, -6.0, 0).applyMatrix4(tw.matrixWorld);
          const twB = new THREE.Vector3(0, 6.0, 0).applyMatrix4(tw.matrixWorld);
          this.staticColliders.push(makeCapsuleCollider(twA, twB, 2.75 * s, '毛鱗前哨採油塔'));
        } else if (kind === 1) {
          // Wedged broken orbital ring segment
          const arc = new THREE.Mesh(shared.ring0, mats.megastructureHull);
          arc.position.set(0, 6.0, 0);
          arc.rotation.set(0.32, 0.25, -0.22);
          g0.add(arc);
          const arc1 = new THREE.Mesh(shared.ring1, dMats.megastructureHull);
          arc1.position.copy(arc.position); arc1.rotation.copy(arc.rotation);
          g1.add(arc1);

          lod.addLevel(g0, 0); lod.addLevel(g1, 300); lod.addLevel(g2Empty, 740);
          lod.updateMatrixWorld(true);
          this.staticColliders.push(makeTorusArcColliderFromMesh(arc, 17, 2.2 * s, Math.PI * 0.72, '卡住的星環殘骸'));
        } else if (kind === 2) {
          // Snagged derelict freighter hull section
          const hull = new THREE.Mesh(shared.hullBox, rand() < 0.55 ? mats.megastructureHull : mats.pirateHull);
          hull.position.set(0, 6.2, 0);
          hull.rotation.set(0.24, 0.35, -0.32);
          g0.add(hull);
          const hull1 = new THREE.Mesh(shared.hullBox, dMats.megastructureHull);
          hull1.position.copy(hull.position); hull1.rotation.copy(hull.rotation);
          g1.add(hull1);

          lod.addLevel(g0, 0); lod.addLevel(g1, 300); lod.addLevel(g2Empty, 740);
          lod.updateMatrixWorld(true);
          this.staticColliders.push(makeObbColliderFromMesh(hull, 5.25, 3.75, 8.0, '卡住的戰艦殘骸'));
        } else if (kind === 3) {
          // Snagged fossil bone rib pair
          const ribA = new THREE.Mesh(shared.rib0, mats.fossilBone);
          ribA.position.set(0, 3.5, -3.5);
          ribA.rotation.set(0.22, 0.4, 0.45);
          g0.add(ribA);
          const ribB = new THREE.Mesh(shared.rib0, mats.fossilBone);
          ribB.position.set(1.5, 4.2, 4.5);
          ribB.rotation.set(-0.18, -0.3, 0.52);
          g0.add(ribB);
          const rib1 = new THREE.Mesh(shared.rib1, dMats.fossilBone);
          rib1.position.copy(ribA.position); rib1.rotation.copy(ribA.rotation);
          g1.add(rib1);

          lod.addLevel(g0, 0); lod.addLevel(g1, 300); lod.addLevel(g2Empty, 740);
          lod.updateMatrixWorld(true);
          this.staticColliders.push(makeTorusArcColliderFromMesh(ribA, 13.5, 1.15 * s, Math.PI * 0.48, '卡住的巨獸骨骸'));
          this.staticColliders.push(makeTorusArcColliderFromMesh(ribB, 13.5, 1.15 * s, Math.PI * 0.48, '卡住的巨獸骨骸'));
        } else {
          // Wedged planetary basalt boulder stuck in cuticle scales
          const rk = new THREE.Mesh(getGeologicalRockGeometry(idx % 4, 0.28, true, 2), mats.planetCrust);
          rk.scale.set(9.5, 6.8, 8.2);
          rk.position.set(0, 4.2, 0);
          g0.add(rk);
          const rk1 = new THREE.Mesh(getGeologicalRockGeometry(idx % 4, 0.26, false, 0), dMats.planetCrust);
          rk1.scale.copy(rk.scale); rk1.position.copy(rk.position);
          g1.add(rk1);

          lod.addLevel(g0, 0); lod.addLevel(g1, 300); lod.addLevel(g2Empty, 740);
          lod.updateMatrixWorld(true);
          this.staticColliders.push(makeAutoObbColliderFromMesh(rk, '卡住的行星碎塊', 0.94));
        }

        this.root.add(lod);
        this.objectLods.push(lod);
      }
    }
  }

  _createSebumOreNode(theta, y, id, rand, scaleMul) {
    const mats = getIndustrialMaterials();
    const dMats = mats.distant;
    const surf = sampleHairSurface(theta, y);
    const nodeScale = 0.36 * scaleMul;

    const lod = new THREE.LOD();
    lod.position.copy(surf.pos).addScaledVector(surf.radialOut, -1.2 * scaleMul);
    orientClingingObject(lod, surf.radialOut, rand() * Math.PI * 2, 0.16);
    lod.scale.setScalar(nodeScale);

    // LOD0: Sticky clustered amber-gold sebum resin nodules + rusted siphon stake
    const g0 = new THREE.Group();
    const blobs = [
      [0, 3.0, 0, 9.5, 5.2, 8.4],
      [-6.5, 2.2, 4.0, 6.2, 3.8, 5.8],
      [6.8, 2.4, -3.5, 6.8, 4.0, 5.5],
      [1.2, 5.8, -1.2, 5.2, 4.2, 4.8],
    ];
    blobs.forEach(([ox, oy, oz, sx, sy, sz], i) => {
      const m = new THREE.Mesh(getGeologicalRockGeometry(i % 4, 0.24, false, 2), mats.sebumOre);
      m.scale.set(sx, sy, sz);
      m.position.set(ox, oy, oz);
      g0.add(m);
    });
    // Pure organic sebum cluster (placeholder probe stake removed)

    // LOD1: Low-poly matte amber resin cluster
    const g1 = new THREE.Group();
    const m1 = new THREE.Mesh(getGeologicalRockGeometry(0, 0.22, false, 0), dMats.sebumOre);
    m1.scale.set(11.5, 6.2, 9.8);
    m1.position.set(0, 3.2, 0);
    g1.add(m1);

    const g2Empty = new THREE.Group();
    lod.addLevel(g0, 0); lod.addLevel(g1, 280); lod.addLevel(g2Empty, 680);
    lod.updateMatrixWorld(true);

    const tag = (c) => { c.nodeId = id; return c; };
    const cW = new THREE.Vector3(0, 3.4, 0).applyMatrix4(lod.matrixWorld);
    this.nodeColliders.push(tag(makeSphereCollider(cW, 3.8 * scaleMul, '毛上油脂礦團')));
    const lW = new THREE.Vector3(-6.2, 2.4, 3.6).applyMatrix4(lod.matrixWorld);
    this.nodeColliders.push(tag(makeSphereCollider(lW, 2.4 * scaleMul, '毛上油脂礦團')));
    const rW = new THREE.Vector3(6.4, 2.6, -3.2).applyMatrix4(lod.matrixWorld);
    this.nodeColliders.push(tag(makeSphereCollider(rW, 2.5 * scaleMul, '毛上油脂礦團')));
    this.nodesRoot.add(lod);

    return {
      id,
      type: 'sebum',
      tier: 2,
      label: '毛上油脂礦團',
      colorHex: '#ecc86a',
      position: surf.pos.clone().addScaledVector(surf.radialOut, 3.8 * scaleMul),
      group: lod,
      mineTime: 3.4,
      progress: 0,
      depleted: false,
      yieldMin: 2,
      yieldMax: 3,
      hazardRadius: 0,
    };
  }

  _createCondensateNode(theta, y, id, rand, scaleMul) {
    const mats = getIndustrialMaterials();
    const dMats = mats.distant;
    const surf = sampleHairSurface(theta, y);
    const nodeScale = 0.42 * scaleMul;

    const lod = new THREE.LOD();
    lod.position.copy(surf.pos).addScaledVector(surf.radialOut, -1.6 * scaleMul);
    orientClingingObject(lod, surf.radialOut, rand() * Math.PI * 2, 0.14);
    lod.scale.setScalar(nodeScale);

    // Per-node pulsing bioluminescent cyan-violet Dark-Energy Condensate material (requires Unlock!)
    const condMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color().setRGB(1.52, 1.62, 1.88),
      map: mats.textures.condAlb,
      normalMap: mats.textures.condNrm,
      normalScale: new THREE.Vector2(1.60, 1.60),
      emissive: new THREE.Color('#5ef0ff'),
      emissiveMap: mats.textures.condEms,
      emissiveIntensity: 1.45,
      roughness: 0.30,
      metalness: 0.28,
      envMapIntensity: 1.0,
    });
    this.condensateMats.push(condMat);

    const g0 = new THREE.Group();
    const spires = [
      [0, 10.0, 0, 6.2, 22.0, 0.08, -0.06],
      [-6.5, 6.8, 3.8, 4.4, 15.0, -0.26, 0.20],
      [6.4, 6.5, -3.5, 4.2, 14.2, 0.22, -0.25],
    ];
    spires.forEach(([ox, oy, oz, r, h, rx, rz], idx) => {
      const m = new THREE.Mesh(getGeologicalRockGeometry(idx % 4, 0.28, true, 2), condMat);
      m.scale.set(r, h * 0.48, r * 0.92);
      m.position.set(ox, oy, oz);
      m.rotation.set(rx, idx * 1.2, rz);
      g0.add(m);
    });

    // Orbiting condensed dark-energy droplets hovering above the node!
    for (let k = 0; k < 4; k++) {
      const drop = new THREE.Mesh(getGeologicalRockGeometry((k + 1) % 4, 0.24, false, 1), mats.darkCondensate);
      drop.scale.set(1.2, 1.9, 1.2);
      g0.add(drop);
      this.orbitShards.push({
        mesh: drop,
        radius: 8.5 + (k % 2) * 3.0,
        baseY: 14.0 + k * 2.5,
        speed: 0.45 + k * 0.11,
        phase: k * 1.5,
      });
    }

    const g1 = new THREE.Group();
    const p1 = new THREE.Mesh(new THREE.ConeGeometry(7.5, 22.0, 5), dMats.darkCondensate);
    p1.position.set(0, 10.0, 0);
    g1.add(p1);

    const g2Empty = new THREE.Group();
    lod.addLevel(g0, 0); lod.addLevel(g1, 340); lod.addLevel(g2Empty, 820);
    lod.updateMatrixWorld(true);

    const tag = (c) => { c.nodeId = id; return c; };
    for (const [ox, oy, oz, r, h] of spires) {
      const bot = new THREE.Vector3(ox, Math.max(0, oy - h * 0.44), oz).applyMatrix4(lod.matrixWorld);
      const top = new THREE.Vector3(ox, oy + h * 0.44, oz).applyMatrix4(lod.matrixWorld);
      this.nodeColliders.push(tag(makeCapsuleCollider(bot, top, r * 0.92 * nodeScale, '暗能凝結液囊')));
    }
    this.nodesRoot.add(lod);

    return {
      id,
      type: 'condensate',
      tier: 3,
      label: '暗能凝結液囊',
      colorHex: '#6ee7e7',
      position: surf.pos.clone().addScaledVector(surf.radialOut, 6.2 * scaleMul),
      group: lod,
      darkMat: condMat,
      mineTime: 7.5,
      progress: 0,
      depleted: false,
      yieldMin: 2,
      yieldMax: 3,
      hazardRadius: 0,
    };
  }

  resetForSortie(runSeed = 2048) {
    for (const n of this.nodes) this.nodesRoot.remove(n.group);
    for (const p of this.lootPods) this.lootRoot.remove(p.mesh);
    for (const c of this.caches) this.lootRoot.remove(c.group);
    this.nodes = [];
    this.lootPods = [];
    this.caches = [];
    this.condensateMats = [];
    this.orbitShards = [];
    this.nodeColliders = [];

    const rand = mulberry32(runSeed * 48271 + 913);

    // 0. Randomize extraction beacon around 360° mid-shaft & pair player spawn nearby
    let beaconTheta = DARK_FOREST_CONFIG.beaconTheta;
    let beaconY = DARK_FOREST_CONFIG.beaconY;
    for (let attempt = 0; attempt < 40; attempt++) {
      const t = rand() * Math.PI * 2;
      const y = -80 + rand() * 160;
      const p = sampleHairSurface(t, y).pos;
      const clearLm = this.landmarks.every((lm) => p.distanceTo(lm.center) >= 85);
      const clearRuin = this.ruinCenters.every((rc) => p.distanceTo(rc) >= 48);
      if (clearLm && clearRuin) {
        beaconTheta = t;
        beaconY = y;
        break;
      }
    }
    this._positionBeacon(beaconTheta, beaconY);

    const spawnTheta = beaconTheta + Math.PI * 0.06;
    const spawnY = THREE.MathUtils.clamp(beaconY + 38, -220, 220);
    // Tangent direction (+theta) keeps the colossal hair cliff framing the right side of view
    const spawnYaw = Math.atan2(Math.sin(spawnTheta), -Math.cos(spawnTheta));
    this.spawnPose = { theta: spawnTheta, y: spawnY, yaw: spawnYaw };

    // 1. Pick 2 Hot Anomaly Clinging Landmarks & populate interior caches
    const hotMods = [
      { id: 'rich', label: '富脂異常 · 油脂產量 +1', color: '#ecc86a' },
      { id: 'cond', label: '暗能潮汐 · 高機率出現暗能凝液', color: '#6ee7e7' },
    ];
    for (const lm of this.landmarks) lm.hotMod = null;
    const shuf = [...this.landmarks].sort(() => rand() - 0.5);
    shuf[0].hotMod = hotMods[0];
    shuf[1].hotMod = hotMods[1];

    const mats = getIndustrialMaterials();
    for (const lm of this.landmarks) {
      for (let k = 0; k < 2; k++) {
        const slot = lm.slots[k % lm.slots.length];
        const isCond = rand() < 0.35;
        const rewardType = isCond ? 'condensate' : (rand() < 0.55 ? 'sebum' : 'scrap');
        const label = rewardType === 'condensate' ? '凝縮暗質膠囊' : (rewardType === 'sebum' ? '精煉毛脂桶' : '殘骸合金黑盒');
        const colorHex = rewardType === 'condensate' ? '#6ee7e7' : (rewardType === 'sebum' ? '#ecc86a' : '#e86f58');

        const grp = new THREE.Group();
        const shell = new THREE.Mesh(new THREE.OctahedronGeometry(1.35, 0), mats.cargoHull);
        grp.add(shell);
        const band = new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.11, 6, 14), mats.darkIron);
        band.rotation.x = Math.PI / 2;
        grp.add(band);
        const led = new THREE.Mesh(
          new THREE.SphereGeometry(0.45, 7, 5),
          new THREE.MeshBasicMaterial({ color: new THREE.Color(colorHex).multiplyScalar(1.8) })
        );
        led.position.y = 1.9;
        grp.add(led);
        grp.position.copy(slot);
        this.lootRoot.add(grp);

        this.caches.push({
          id: `df_cache_${lm.id}_${k}`,
          landmarkId: lm.id,
          landmarkName: lm.name,
          isAugmentCore: false,
          rewardType,
          amount: rewardType === 'condensate' ? 1 : 2 + Math.floor(rand() * 3),
          creditBonus: rewardType === 'condensate' ? 58 : 34,
          label,
          colorHex,
          position: slot.clone(),
          basePos: slot.clone(),
          phase: rand() * Math.PI * 2,
          collected: false,
          group: grp,
          inner: shell,
          spinA: band,
        });
      }
    }

    // 2. Guaranteed Sightline Sebum Vein along this run's spawn wall (T3 condensate kept away from beacon)
    const spawnSurf = sampleHairSurface(this.spawnPose.theta, this.spawnPose.y);
    this.nodes.push(this._createSebumOreNode(this.spawnPose.theta + Math.PI * 0.055, this.spawnPose.y - 6, 'sebum_hero_0', rand, 1.25));

    // Stratified 360° Clinging Sebum Oil Veins (28 nodes) & Dark-Energy Condensate Pods (16 nodes)!
    const sCols = 7, sRows = 4;
    let sIdx = 0;
    for (let ry = 0; ry < sRows; ry++) {
      for (let ct = 0; ct < sCols; ct++) {
        const theta = ((ct + 0.15 + rand() * 0.70) / sCols) * Math.PI * 2;
        const y = -305 + ((ry + 0.15 + rand() * 0.70) / sRows) * 610;
        const p = sampleHairSurface(theta, y).pos;
        if (p.distanceTo(spawnSurf.pos) < 38 || p.distanceTo(this.beaconPos) < 42) continue;
        this.nodes.push(this._createSebumOreNode(theta, y, `sebum_${sIdx++}`, rand, 0.85 + rand() * 0.45));
      }
    }

    const cCols = 8, cRows = 2;
    let cIdx = 0;
    for (let ry = 0; ry < cRows; ry++) {
      for (let ct = 0; ct < cCols; ct++) {
        const theta = ((ct + 0.2 + rand() * 0.6) / cCols) * Math.PI * 2 + 0.22;
        // Denser in higher & lower dramatic bands of the hair shaft!
        const y = ry === 0 ? (-295 + rand() * 195) : (100 + rand() * 195);
        const p = sampleHairSurface(theta, y).pos;
        if (p.distanceTo(spawnSurf.pos) < 42 || p.distanceTo(this.beaconPos) < 220) continue;
        this.nodes.push(this._createCondensateNode(theta, y, `cond_${cIdx++}`, rand, 0.85 + rand() * 0.45));
      }
    }

    return {
      runSeed,
      hotLandmarks: this.landmarks.filter((l) => l.hotMod).map((l) => ({ name: l.name, mod: l.hotMod.label })),
    };
  }

  getColliders() {
    return this.staticColliders.concat(this.beaconColliders, this.nodeColliders);
  }

  setActive(isActive, showGameplayEntities = true) {
    this.root.visible = Boolean(isActive);
    this.skyForest.group.visible = Boolean(isActive);
    this.beaconMesh.group.visible = Boolean(isActive && showGameplayEntities);
    this.lootRoot.visible = Boolean(isActive && showGameplayEntities);
  }

  removeNode(node) {
    if (!node) return;
    if (node.group) this.nodesRoot.remove(node.group);
    if (node.id) {
      this.nodeColliders = this.nodeColliders.filter((c) => c.nodeId !== node.id);
    }
  }

  spawnLootPod(worldPos, type, amount) {
    const mats = getIndustrialMaterials();
    const colorMap = {
      sebum: '#ecc86a',
      condensate: '#6ee7e7',
      scrap: '#e86258',
    };
    const col = colorMap[type] || '#ecc86a';

    const grp = new THREE.Group();
    const drum = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.45, 1.15, 8),
      type === 'scrap' ? mats.darkIron : mats.cargoHull
    );
    drum.rotation.z = Math.PI / 2;
    grp.add(drum);
    const led = new THREE.Mesh(
      new THREE.SphereGeometry(0.20, 6, 6),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(1.7) })
    );
    led.position.y = 0.52;
    grp.add(led);

    grp.position.copy(worldPos);
    grp.scale.setScalar(0.62);
    this.lootRoot.add(grp);

    const prox = queryHairProximity(worldPos.x, worldPos.y, worldPos.z);
    const vel = new THREE.Vector3(
      prox.outX * 12 + (Math.random() - 0.5) * 8,
      (Math.random() - 0.5) * 8,
      prox.outZ * 12 + (Math.random() - 0.5) * 8
    );
    this.lootPods.push({ mesh: grp, vel, type, amount, age: 0 });
  }

  findBestMineableNode(shipPos, aimDir, maxRange = 56) {
    let best = null;
    let bestScore = Infinity;
    for (const n of this.nodes) {
      if (n.depleted) continue;
      const toNode = n.position.clone().sub(shipPos);
      const dist = toNode.length();
      if (dist > maxRange) continue;
      const align = toNode.normalize().dot(aimDir);
      if (align < 0.34) continue;
      const score = dist * (1.35 - align);
      if (score < bestScore) {
        bestScore = score;
        best = n;
      }
    }
    return best;
  }

  getLandmarkAt(pos) {
    for (const lm of this.landmarks) {
      if (pos.distanceTo(lm.center) <= lm.entryRadius) return lm;
    }
    return null;
  }

  update(dt, time, shipPos, onLootCollect, onCollectCache, tractorRadius = 42, camPos, camDir, sunDir, moodDoubt, flashOn) {
    this.hairUniforms.uTime.value = time;
    if (sunDir) this.hairUniforms.uSunDir.value.copy(sunDir);
    this.hairUniforms.uMoodDoubt.value = moodDoubt;
    if (camPos) this.hairUniforms.uFlashPos.value.copy(camPos);
    if (camDir) this.hairUniforms.uFlashDir.value.copy(camDir);
    this.hairUniforms.uFlashEnabled.value = flashOn ? 1.0 : 0.0;

    this.skyForest.update(time);
    this.abyssBackdrop.update(time);

    const blink = Math.sin(time * 3.8) > 0.30;
    for (const st of this.beaconStrobes) st.visible = blink;

    for (let i = 0; i < this.beaconMesh.holoRings.length; i++) {
      const hr = this.beaconMesh.holoRings[i];
      hr.position.y = ((time * 8.5 + i * 28) % 56) + 3.0;
    }

    for (const n of this.nodes) {
      if (n.depleted || !n.darkMat) continue;
      const pulse = 0.80 + 0.28 * Math.sin(time * 2.6 + n.position.y * 0.08);
      n.darkMat.emissiveIntensity = (1.15 + n.progress * 2.2) * pulse;
    }

    for (const sh of this.orbitShards) {
      const a = time * sh.speed + sh.phase;
      sh.mesh.position.set(
        Math.cos(a) * sh.radius,
        sh.baseY + Math.sin(time * 1.3 + sh.phase) * 1.4,
        Math.sin(a) * sh.radius
      );
      sh.mesh.rotation.y += dt * 0.7;
    }

    if (!shipPos || !this.lootRoot.visible) return;

    // Collect magnetized caches around clinging landmarks
    const pullRange = Math.max(18, tractorRadius * 0.60);
    for (const c of this.caches) {
      if (c.collected) continue;
      c.inner.rotation.y += dt * 1.2;
      c.spinA.rotation.z += dt * 1.4;
      const dist = shipPos.distanceTo(c.position);
      if (dist < pullRange) {
        const pullDir = shipPos.clone().sub(c.position).normalize();
        c.position.addScaledVector(pullDir, Math.min(dist, 36 * dt));
      } else {
        c.position.y = c.basePos.y + Math.sin(time * 2.0 + c.phase) * 0.8;
      }
      c.group.position.copy(c.position);
      if (dist < 7.6 && onCollectCache) {
        if (onCollectCache(c)) {
          c.collected = true;
          this.lootRoot.remove(c.group);
        }
      }
    }

    // Collect magnetized salvage canisters
    for (let i = this.lootPods.length - 1; i >= 0; i--) {
      const p = this.lootPods[i];
      p.age += dt;
      p.mesh.rotation.y += dt * 1.8;
      p.mesh.rotation.x += dt * 1.1;

      const toShip = shipPos.clone().sub(p.mesh.position);
      const dist = toShip.length();
      if (dist < tractorRadius && p.age > 0.22) {
        p.vel.lerp(toShip.normalize().multiplyScalar(54), 1.0 - Math.exp(-8.5 * dt));
      } else {
        p.vel.multiplyScalar(Math.exp(-3.0 * dt));
      }
      p.mesh.position.addScaledVector(p.vel, dt);

      // Keep loot pod safely outside the hair shaft
      const prox = queryHairProximity(p.mesh.position.x, p.mesh.position.y, p.mesh.position.z);
      if (prox.distFromSurface < 2.2) {
        const targetR = prox.surfR + 2.2;
        p.mesh.position.x = prox.outX * targetR;
        p.mesh.position.z = prox.outZ * targetR;
      }

      if (dist < 5.5 && p.age > 0.2 && onLootCollect) {
        if (onLootCollect(p.type, p.amount)) {
          this.lootRoot.remove(p.mesh);
          this.lootPods.splice(i, 1);
        }
      }
    }
  }
}
