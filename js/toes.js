import * as THREE from 'three';
import { createPlanetaryToes as createSpherePlanetaryToes } from './toes_sphere_backup.js';

/**
 * Colossal Undistorted Flat Tangent Sky-Card Toes (`toe_single_1.png` & `toe_single_2.png`):
 * - Uses 1:1 native-aspect FLAT `PlaneGeometry` tangent sky-cards facing the canyon center (identical
 *   to Northern Alicia!) so wide-angle cylindrical barrel/saddle distortion is 100% ELIMINATED from
 *   every compass heading (000° N, 090° E, 270° W)!
 * - East (+X) Big Toe (Hallux) is scaled 2.0x larger (`7600 × 7600`) than West (-X) 2nd Toe (`3800 × 3800`)
 *   at matching distance, with world-altitude-locked valley mist & stratospheric cloud bands.
 * - Preserves 100% instant lossless rollback to `./toes_sphere_backup.js`.
 */

function createSkyCardToeMaterial(tex, options = {}) {
  const {
    flipU = false,
    brightness = 0.34,
    sideSign = 1.0,
    veilStrength = 0.44,
  } = options;

  return new THREE.ShaderMaterial({
    transparent: true,
    depthTest: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uMap: { value: tex },
      uTime: { value: 0 },
      uMoodDoubt: { value: 0 },
      uFlipU: { value: flipU ? 1.0 : 0.0 },
      uBrightness: { value: brightness },
      uSideSign: { value: sideSign },
      uVeilStrength: { value: veilStrength },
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
      uniform float uMoodDoubt;
      uniform float uFlipU;
      uniform float uBrightness;
      uniform float uSideSign;
      uniform float uVeilStrength;

      varying vec2 vUv;
      varying vec3 vWorldPos;

      vec3 srgbToLinear(vec3 c) { return pow(max(c, vec3(0.0001)), vec3(2.2)); }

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

      void main() {
        vec2 uv = vec2(uFlipU > 0.5 ? (1.0 - vUv.x) : vUv.x, vUv.y);
        vec4 tex = texture2D(uMap, uv);
        if (tex.a < 0.08) discard;

        // Cleanly erode 2px dark PNG cutout fringe using neighbor alpha check
        float px = 0.0032;
        float aL = texture2D(uMap, clamp(uv + vec2(-px, 0.0), 0.0, 1.0)).a;
        float aR = texture2D(uMap, clamp(uv + vec2( px, 0.0), 0.0, 1.0)).a;
        float aU = texture2D(uMap, clamp(uv + vec2(0.0,  px), 0.0, 1.0)).a;
        float aD = texture2D(uMap, clamp(uv + vec2(0.0, -px), 0.0, 1.0)).a;
        float minNeighbor = min(min(aL, aR), min(aU, aD));
        float cleanAlpha = smoothstep(0.32, 0.94, min(tex.a, minNeighbor));

        float edgeSafe = smoothstep(0.002, 0.018, uv.x) * smoothstep(0.998, 0.982, uv.x) * smoothstep(0.998, 0.982, uv.y);
        float alpha = cleanAlpha * edgeSafe;
        if (alpha < 0.015) discard;

        // Linear-space moody low-key Megalophobia lighting (dark twilight titan flesh + deep atmospheric veil!)
        vec3 col = srgbToLinear(tex.rgb) * uBrightness;
        float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
        col = mix(col, vec3(luma), 0.32);
        col *= mix(vec3(0.95, 0.90, 0.94), vec3(0.66, 0.70, 0.94), uMoodDoubt * 0.58);

        // World-altitude normalized height so East (2x) & West toes share exact matching atmospheric horizons!
        float worldAltT = clamp((vWorldPos.y + 600.0) / 10500.0, 0.0, 1.0);

        // Strong dark-purple warm-grey aerial-perspective veil (pushes colossal toes kilometers behind midground ridges!)
        vec3 cosmicVeil = mix(vec3(0.052, 0.044, 0.064), vec3(0.028, 0.032, 0.058), uMoodDoubt);
        float veilAmt = clamp(uVeilStrength * (0.62 + 0.40 * worldAltT), 0.0, 0.80);
        col = mix(col, cosmicVeil, veilAmt);

        // Delicate cold starlight atmospheric limb rim along the towering outer silhouette!
        float rimBand = (1.0 - smoothstep(0.52, 0.98, minNeighbor)) * smoothstep(0.08, 0.72, worldAltT);
        vec3 rimCol = uSideSign > 0.0
          ? vec3(0.46, 0.48, 0.76)
          : vec3(0.32, 0.28, 0.58);
        col += rimCol * rimBand * 0.46;

        // World-space horizontal stratospheric cloud-mist ribbons drifting across both colossal toe walls!
        float band1 = exp(-pow((vWorldPos.y - 2300.0) / 620.0, 2.0));
        float band2 = exp(-pow((vWorldPos.y - 5400.0) / 860.0, 2.0));
        float wisp1 = vnoise(vec2((vWorldPos.x + vWorldPos.z) * 0.00075 + uTime * 0.008 * uSideSign, vWorldPos.y * 0.0014));
        float wisp2 = vnoise(vec2((vWorldPos.x - vWorldPos.z) * 0.00125 - uTime * 0.005 * uSideSign, vWorldPos.y * 0.0024));
        float cloudMask = clamp(band1 * smoothstep(0.26, 0.85, wisp1) * 0.42 + band2 * smoothstep(0.32, 0.88, wisp2) * 0.28, 0.0, 0.46);
        vec3 stratCol = mix(vec3(0.105, 0.090, 0.122), vec3(0.058, 0.064, 0.108), uMoodDoubt);
        col = mix(col, stratCol, cloudMask);

        // Deep dark-purple warm-grey valley haze engulfing the lower toe base at uniform world altitude!
        float lowMist = 1.0 - smoothstep(-200.0, 1850.0, vWorldPos.y);
        vec3 mistCol = mix(vec3(0.088, 0.072, 0.102), vec3(0.048, 0.052, 0.092), uMoodDoubt);
        col = mix(col, mistCol, clamp(lowMist * 0.90, 0.0, 0.95));

        gl_FragColor = vec4(clamp(col, vec3(0.0), vec3(2.8)), alpha);
      }
    `,
  });
}

function createSkyCardToesGroup() {
  const group = new THREE.Group();
  group.name = 'SkyCard_Planetary_Toes';
  const loader = new THREE.TextureLoader();

  const texEast = loader.load('assets/sector01_toe_crevice/toe_single_1.webp');
  const texWest = loader.load('assets/sector01_toe_crevice/toe_single_2.webp');
  for (const t of [texEast, texWest]) {
    t.anisotropy = 4;
    t.wrapS = THREE.ClampToEdgeWrapping;
    t.wrapT = THREE.ClampToEdgeWrapping;
  }

  const materials = [];
  const items = [];

  // Overwhelming Megalophobia 1:1 native-aspect FLAT tangent sky-card planes (ZERO cylindrical warp!):
  // Brought moderately closer (`dist: 2850–2900`) and larger (`9200` West / `18400` 2x East Hallux)
  // so both toes loom intimately like sheer planetary canyon walls right beside the crevice while
  // preserving a clean starry central corridor around Alicia's face, hair, and horns!
  const specs = [
    {
      name: 'SkyCard_Toe_East_Hallux',
      tex: texEast,
      dist: 3000,       // Closer & much more imposing right-side Big Toe wall (+40% larger angularly than v1!)
      azimuthDeg: 82.2, // Clean starry clearance right outside Alicia's right horn & silver hair (zero face/horn overlap!)
      size: 17600,      // Exact 2.0x larger Big Toe (1:1 native square — zero distortion!)
      yPos: 6050,       // Rooted deep below horizon, towering overwhelmingly overhead!
      tiltZ: 0.10,      // Plumb-vertical upright alignment with zero UV corner clipping
      flipU: false,     // Bright inner sunlit flesh faces North/Canyon naturally
      brightness: 0.38,
      sideSign: 1.0,
      veilStrength: 0.35,
      phase: 0.0,
    },
    {
      name: 'SkyCard_Toe_West_Index',
      tex: texWest,
      dist: 2950,       // Closer towering left canyon wall matching true interdigital perspective!
      azimuthDeg: -59.0,// Clean starry clearance outside Alicia's left horn while filling left horizon dramatically!
      size: 8800,       // Scaled proportionally (exact 0.5x of 2x East Hallux)
      yPos: 3000,       // Rooted deep below horizon, soaring dramatically above West ridges!
      tiltZ: 0.28,      // Straightens 2nd toe plumb upright
      flipU: false,
      brightness: 0.44, // Brighter dermal readability so the left colossal toe wall never looks like empty dark sky!
      sideSign: -1.0,
      veilStrength: 0.32,
      phase: 1.5,
    },
  ];

  for (const s of specs) {
    const geo = new THREE.PlaneGeometry(s.size, s.size, 1, 1);
    const mat = createSkyCardToeMaterial(s.tex, {
      flipU: s.flipU,
      brightness: s.brightness,
      sideSign: s.sideSign,
      veilStrength: s.veilStrength,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = s.name;

    const az = THREE.MathUtils.degToRad(s.azimuthDeg);
    const px = Math.sin(az) * s.dist;
    const pz = -Math.cos(az) * s.dist;
    mesh.position.set(px, s.yPos, pz);
    // Face directly inward toward the central vertical canyon axis (zero perspective warp!)
    mesh.lookAt(0, s.yPos, 0);
    // Straighten upright around the plane's local view axis without clipping texture edges!
    if (s.tiltZ) mesh.rotateZ(s.tiltZ);

    mesh.renderOrder = 2;
    mesh.frustumCulled = false;

    group.add(mesh);
    materials.push(mat);
    items.push({ mesh, baseY: s.yPos, phase: s.phase });
  }

  return {
    group,
    update(time, moodDoubt) {
      for (const it of items) {
        it.mesh.position.y = it.baseY + Math.sin(time * 0.16 + it.phase) * 20.0;
      }
      for (const m of materials) {
        m.uniforms.uTime.value = time;
        m.uniforms.uMoodDoubt.value = moodDoubt;
      }
    },
  };
}

export function createPlanetaryToes(initialMode = 'skycard') {
  const root = new THREE.Group();
  root.name = 'Planetary_Toes_Switcher';

  let mode = initialMode;
  let skyCardRig = null;
  let sphereRig = null;

  function ensureActiveMode() {
    if (mode === 'skycard') {
      if (!skyCardRig) {
        skyCardRig = createSkyCardToesGroup();
        root.add(skyCardRig.group);
      }
      skyCardRig.group.visible = true;
      if (sphereRig) sphereRig.root.visible = false;
    } else {
      if (!sphereRig) {
        sphereRig = createSpherePlanetaryToes();
        root.add(sphereRig.root);
      }
      sphereRig.root.visible = true;
      if (skyCardRig) skyCardRig.group.visible = false;
    }
  }

  ensureActiveMode();

  return {
    root,
    getMode: () => mode,
    setMode(nextMode) {
      const target = nextMode === 'sphere' ? 'sphere' : 'skycard';
      if (target === mode) return mode;
      mode = target;
      ensureActiveMode();
      return mode;
    },
    update(time, moodDoubt, sunDir) {
      if (mode === 'skycard' && skyCardRig) {
        skyCardRig.update(time, moodDoubt);
      } else if (mode === 'sphere' && sphereRig) {
        sphereRig.update(time, moodDoubt, sunDir);
      }
    },
  };
}
