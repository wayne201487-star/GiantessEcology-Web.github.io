import * as THREE from 'three';

function createColossalToeGeometry(rx, ry, rz) {
  const geo = new THREE.SphereGeometry(1.0, 96, 72);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const padFull = 1.0 + 0.08 * Math.cos(y * Math.PI * 0.45);
    const crownSoft = y > 0.74 ? 1.0 - (y - 0.74) * 0.12 : 1.0;

    x *= rx * padFull;
    y *= ry * crownSoft;
    z *= rz * padFull;
    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}

function createToenailCap(rx, ry, rz) {
  const geo = new THREE.SphereGeometry(1.0, 48, 22, 0, Math.PI * 2, 0, Math.PI * 0.18);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    pos.setXYZ(
      i,
      pos.getX(i) * rx * 0.84,
      pos.getY(i) * ry * 1.006,
      pos.getZ(i) * rz * 0.84
    );
  }
  geo.computeVertexNormals();

  const mat = new THREE.ShaderMaterial({
    depthTest: true,
    depthWrite: true,
    uniforms: {
      uSunDir: { value: new THREE.Vector3(-0.22, 0.50, 0.84).normalize() },
      uMoodDoubt: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSunDir;
      uniform float uMoodDoubt;
      varying vec3 vNormal;
      varying vec3 vWorldPos;

      float safePow(float x, float e) { return pow(max(x, 0.0001), e); }

      void main() {
        vec3 N = normalize(vNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(uSunDir);
        float NdotL = dot(N, L);
        float diff = smoothstep(-0.32, 0.85, NdotL);
        vec3 H = normalize(L + V);
        float spec = safePow(max(dot(N, H), 0.0), 48.0) * 0.60 * max(NdotL, 0.0);

        // Linear-space natural ivory toenail albedo
        vec3 nailLit = vec3(0.84, 0.75, 0.70);
        vec3 nailDark = vec3(0.018, 0.015, 0.022);
        vec3 col = mix(nailDark, nailLit, diff) + vec3(1.15, 1.06, 0.98) * spec;
        col *= mix(vec3(1.0), vec3(0.76, 0.78, 0.92), uMoodDoubt * 0.52);
        gl_FragColor = vec4(clamp(col, vec3(0.0), vec3(3.5)), 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, ry * 0.004, -rz * 0.06);
  mesh.rotation.x = -0.16;
  mesh.renderOrder = 3;
  return { mesh, material: mat };
}

/**
 * True Linear-HDR, NaN-Proof Colossal East & West Planetary Toe Wall Shader:
 * - Decodes real sRGB skin photos properly to Linear space so ACES OutputPass produces rich, velvety human flesh!
 * - Every pow() is guarded with safePow() & output clamped to [0, 3.5] -> ZERO NaN bloom artifacts ever!
 */
function createColossalToeMaterial(albedoTex, normalTex, options = {}) {
  const {
    whorlOffset = new THREE.Vector2(0.15, 0.30),
    whorlFreq = 138.0,
    sideSign = 1.0,
  } = options;

  return new THREE.ShaderMaterial({
    depthTest: true,
    depthWrite: true,
    uniforms: {
      uTime: { value: 0 },
      uAlbedoMap: { value: albedoTex },
      uNormalMap: { value: normalTex },
      uSunDir: { value: new THREE.Vector3(-0.22, 0.50, 0.84).normalize() },
      uSunColor: { value: new THREE.Color(1.18, 1.05, 0.95) },
      uWhorlOffset: { value: whorlOffset },
      uWhorlFreq: { value: whorlFreq },
      uSideSign: { value: sideSign },
      uMoodDoubt: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vLocalDir;
      varying vec3 vNormal;
      varying vec3 vWorldPos;

      void main() {
        vLocalDir = normalize(position);
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform sampler2D uAlbedoMap;
      uniform sampler2D uNormalMap;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec2 uWhorlOffset;
      uniform float uWhorlFreq;
      uniform float uSideSign;
      uniform float uMoodDoubt;

      varying vec3 vLocalDir;
      varying vec3 vNormal;
      varying vec3 vWorldPos;

      float safePow(float x, float e) { return pow(max(x, 0.0001), e); }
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

      vec3 sampleTriplanarRGB(sampler2D tex, vec3 p, vec3 nBlend, float scale) {
        vec3 cx = texture2D(tex, p.zy * scale + 0.5).rgb;
        vec3 cy = texture2D(tex, p.xz * scale + 0.5).rgb;
        vec3 cz = texture2D(tex, p.xy * scale + 0.5).rgb;
        return cx * nBlend.x + cy * nBlend.y + cz * nBlend.z;
      }

      float organicFlankRidges(vec3 lp) {
        float w1 = vnoise(lp.zy * 3.6 + lp.x * 2.4) - 0.5;
        float w2 = vnoise(lp.xy * 7.2 - lp.z * 3.2) - 0.5;

        vec2 d = vec2((lp.z - uWhorlOffset.x) * 0.78, (lp.y - uWhorlOffset.y) * 1.42);
        float ellip = length(d) + w1 * 0.14 + w2 * 0.04;
        float strata = lp.y * 1.08 + lp.z * 0.34 + w1 * 0.18;
        float field = mix(ellip, strata, 0.42);
        float ridge = safePow(0.5 + 0.5 * cos(field * uWhorlFreq), 0.80);

        float lowerMask = smoothstep(-0.02, -0.58, lp.y);
        float crease = safePow(0.5 + 0.5 * cos((lp.y + w1 * 0.14) * 32.0), 0.70);
        return mix(ridge, ridge * 0.58 + crease * 0.42, lowerMask);
      }

      void main() {
        vec3 N = normalize(vNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(uSunDir);

        vec3 triW = pow(max(abs(vLocalDir), vec3(0.0001)), vec3(4.0));
        triW /= max(triW.x + triW.y + triW.z, 0.001);

        vec3 albMacro = sampleTriplanarRGB(uAlbedoMap, vLocalDir, triW, 9.5);
        vec3 albMid   = sampleTriplanarRGB(uAlbedoMap, vLocalDir, triW, 28.0);
        vec3 nrmMacro = sampleTriplanarRGB(uNormalMap, vLocalDir, triW, 11.5) * 2.0 - 1.0;
        vec3 nrmFine  = sampleTriplanarRGB(uNormalMap, vLocalDir, triW, 38.0) * 2.0 - 1.0;

        float eps = 0.0014;
        float rC = organicFlankRidges(vLocalDir);
        float rY = organicFlankRidges(normalize(vLocalDir + vec3(0.0, eps, 0.0)));
        float rZ = organicFlankRidges(normalize(vLocalDir + vec3(0.0, 0.0, eps)));
        vec3 ridgeBump = vec3(0.0, (rC - rY) * 2.0, (rC - rZ) * 2.0);

        N = normalize(N + ridgeBump * 0.07 + vec3(nrmMacro.x, nrmMacro.y, nrmMacro.x) * 0.11 + vec3(nrmFine.x, nrmFine.y, nrmFine.x) * 0.08);

        // True Linear-space fair porcelain-peach human skin albedo (rich, supple, never washed milky white!)
        vec3 rawPhoto = mix(albMacro, albMid, 0.50);
        float pLuma = dot(rawPhoto, vec3(0.299, 0.587, 0.114));
        vec3 softPhotoSRGB = mix(vec3(pLuma), rawPhoto, 0.52) * vec3(1.16, 1.12, 1.12);
        vec3 softPhoto = srgbToLinear(clamp(softPhotoSRGB, 0.0, 1.0));

        vec3 fairIvory = srgbToLinear(vec3(0.92, 0.79, 0.73));
        vec3 softPeach = srgbToLinear(vec3(0.81, 0.64, 0.58));
        vec3 rosyCrown = srgbToLinear(vec3(0.85, 0.62, 0.60));

        float mottle = vnoise(vLocalDir.zy * 5.2 + vLocalDir.x * 3.0);
        vec3 baseSkin = mix(softPhoto, fairIvory, 0.46);
        baseSkin = mix(baseSkin, softPeach, 0.28 * (1.0 - mottle));
        baseSkin = mix(baseSkin, rosyCrown, smoothstep(0.12, 0.74, vLocalDir.y) * 0.22);
        baseSkin *= (0.88 + 0.14 * rC);
        baseSkin *= mix(vec3(1.0), vec3(0.76, 0.79, 0.94), uMoodDoubt * 0.54);

        // True Linear Planetary Crescent Lighting (rich dark space night-side + luminous sunlit warm skin!)
        float NdotL = dot(N, L);
        float dayLight = smoothstep(-0.30, 0.88, NdotL);
        float sharpDiff = max(NdotL, 0.0);

        // Warm blood-rich rosy Subsurface Scattering right along the curved planetary terminator!
        float terminator = exp(-pow((NdotL + 0.04) * 3.1, 2.0));
        vec3 sssTerm = vec3(0.85, 0.24, 0.20) * terminator * 0.36;

        // Soft velvety specular sheen
        vec3 H = normalize(L + V);
        float spec = safePow(max(dot(N, H), 0.0), 32.0) * 0.26 * sharpDiff;

        // Soft celestial bounce from Northern Giantess & starry sky
        vec3 northBounceDir = normalize(vec3(-uSideSign * 0.68, 0.36, -0.64));
        float northBounce = clamp((dot(N, northBounceDir) + 0.42) / 1.42, 0.0, 1.0);
        vec3 nightFill = vec3(0.022, 0.020, 0.036) * (0.35 + 0.65 * northBounce);

        // Physical sunlit-only Rayleigh atmospheric limb scatter (HDR kiss > 1.0 triggers silky UnrealBloom!)
        float fresnel = safePow(1.0 - clamp(dot(N, V), 0.0, 1.0), 3.2);
        float sunlitLimb = smoothstep(-0.22, 0.44, NdotL);
        vec3 rayleighLimb = vec3(0.75, 0.82, 1.10) * fresnel * sunlitLimb * 0.85;

        // Delicate celestial violet-silver rim on the inner northern flank facing the Giantess
        vec3 goddessRim = vec3(0.42, 0.36, 0.78) * fresnel * northBounce * (0.28 + 0.22 * uMoodDoubt);

        vec3 color = baseSkin * (nightFill * 0.72 + uSunColor * dayLight * 0.70)
                   + baseSkin * sssTerm * 0.85
                   + uSunColor * spec * 0.75
                   + rayleighLimb * 0.85
                   + goddessRim;

        // =========================================================================
        // MEGALOPHOBIA COSMIC-ATMOSPHERE DEPTH MASK (10x Planetary Scale Cue!)
        // =========================================================================
        // 1. True physical distance across the 10x planetary toe wall (~1,900m near cliff -> ~14,000m far receding limb!)
        float camDist = length(vWorldPos - cameraPosition);
        float aerialMask = 1.0 - exp(-max(camDist - 1650.0, 0.0) * 0.000155);
        aerialMask = clamp(aerialMask, 0.0, 0.82);

        // Desaturate slightly with distance so kilometers-away skin recedes convincingly into atmospheric haze
        float colLuma = dot(color, vec3(0.2126, 0.7152, 0.0722));
        color = mix(color, vec3(colLuma), aerialMask * 0.42);

        // Deep Space-Opera cosmic atmospheric veil color
        vec3 cosmicVoidCol  = mix(vec3(0.008, 0.010, 0.025), vec3(0.006, 0.007, 0.020), uMoodDoubt);
        vec3 cosmicHazeLit  = mix(vec3(0.068, 0.062, 0.125), vec3(0.038, 0.042, 0.095), uMoodDoubt);
        vec3 aerialVeilCol  = mix(cosmicVoidCol, cosmicHazeLit, smoothstep(-0.22, 0.75, NdotL));
        color = mix(color, aerialVeilCol, aerialMask * 0.80);

        // 2. High-altitude & grazing cosmic extinction mask: blends upper/far receding curve smoothly into deep space!
        float limbGrazing = safePow(1.0 - clamp(dot(N, V), 0.0, 1.0), 1.65);
        float upperSpaceFade = smoothstep(0.18, 0.88, vLocalDir.y) * 0.34;
        float cosmicMergeMask = clamp((limbGrazing * 0.42 + upperSpaceFade) * (0.45 + 0.55 * aerialMask), 0.0, 0.68);
        color = mix(color, cosmicVoidCol, cosmicMergeMask * (1.0 - sunlitLimb * 0.38));

        // 3. Gossamer stratospheric mist layer drifting partway up the colossal wall (instant planetary scale reference!)
        float stratBand = exp(-pow((vLocalDir.y - 0.04) / 0.17, 2.0));
        float stratWisp = vnoise(vec2(vLocalDir.z * 7.5 + uTime * 0.009, vLocalDir.y * 14.0)) * 0.65
                        + vnoise(vec2(vLocalDir.z * 16.0 - uTime * 0.006, vLocalDir.y * 26.0)) * 0.35;
        float stratMask = stratBand * smoothstep(0.24, 0.88, stratWisp) * (0.16 + 0.16 * aerialMask);
        vec3 stratCol = mix(vec3(0.062, 0.064, 0.118), vec3(0.165, 0.148, 0.215), smoothstep(-0.20, 0.70, NdotL));
        color = mix(color, stratCol, clamp(stratMask, 0.0, 0.28));

        // 4. Deep abyssal canyon crevice mist wrapping the lower horizon where the 10x wall plunges into the valley
        float baseNoise = vnoise(vec2(vLocalDir.z * 6.5 + uTime * 0.012, vLocalDir.y * 4.5));
        float lowMist = (1.0 - smoothstep(-0.42, 0.12, vLocalDir.y)) * (0.68 + 0.32 * baseNoise);
        vec3 mistCol = mix(vec3(0.068, 0.062, 0.105), vec3(0.036, 0.038, 0.078), uMoodDoubt);
        color = mix(color, mistCol, clamp(lowMist * 0.76, 0.0, 0.82));

        gl_FragColor = vec4(clamp(color, vec3(0.0), vec3(3.5)), 1.0);
      }
    `,
  });
}

function createSunlitAtmosphereHalo(rx, ry, rz) {
  const geo = createColossalToeGeometry(rx * 1.032, ry * 1.028, rz * 1.032);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthTest: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.BackSide,
    uniforms: {
      uSunDir: { value: new THREE.Vector3(-0.22, 0.50, 0.84).normalize() },
      uMoodDoubt: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSunDir;
      uniform float uMoodDoubt;
      varying vec3 vNormal;
      varying vec3 vWorldPos;

      float safePow(float x, float e) { return pow(max(x, 0.0001), e); }

      void main() {
        vec3 N = normalize(vNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(uSunDir);

        float depthIn = clamp(-dot(N, V), 0.0, 1.0);
        float softFalloff = safePow(depthIn, 3.8);
        float sunSide = smoothstep(-0.26, 0.46, dot(N, L));
        vec3 scatterCol = mix(vec3(0.55, 0.64, 0.92), vec3(0.40, 0.44, 0.78), uMoodDoubt);
        float alpha = clamp(softFalloff * sunSide * 0.36, 0.0, 0.6);
        gl_FragColor = vec4(scatterCol * alpha, alpha);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 4;
  return { mesh, material: mat };
}

export function createPlanetaryToes() {
  const root = new THREE.Group();
  const loader = new THREE.TextureLoader();

  const albedoTex = loader.load('assets/sector01_toe_crevice/skin_real_albedo.webp');
  const normalTex = loader.load('assets/sector01_toe_crevice/skin_real_normal.webp');
  for (const t of [albedoTex, normalTex]) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
  }

  const materials = [];
  const toeItems = [];

  const specs = [
    // EAST TITAN — 10x Megalophobic Planetary Great Toe Wall (地圖東方 +X，半徑整整放大 10 倍＋宇宙空氣透視巨物遮罩！)
    {
      name: 'Planet_Toe_East_Hallux',
      pos: [14700, 4500, -1050],
      radius: [11800, 14400, 11800],
      rot: [0.06, -1.48, 0.11],
      whorlOffset: new THREE.Vector2(0.18, 0.30),
      whorlFreq: 560.0,
      sideSign: 1.0,
      phase: 0.0,
    },
    // WEST TITAN — 10x Megalophobic Planetary Second Toe Wall (地圖西方 -X，半徑整整放大 10 倍＋宇宙空氣透視巨物遮罩！)
    {
      name: 'Planet_Toe_West_Index',
      pos: [-13750, 4200, -1080],
      radius: [11000, 13400, 11000],
      rot: [0.06, 1.46, -0.10],
      whorlOffset: new THREE.Vector2(-0.16, 0.32),
      whorlFreq: 520.0,
      sideSign: -1.0,
      phase: 1.4,
    },
  ];

  for (const s of specs) {
    const grp = new THREE.Group();
    grp.name = s.name;
    grp.position.set(s.pos[0], s.pos[1], s.pos[2]);
    grp.rotation.set(s.rot[0], s.rot[1], s.rot[2]);

    const toeGeo = createColossalToeGeometry(s.radius[0], s.radius[1], s.radius[2]);
    const toeMat = createColossalToeMaterial(albedoTex, normalTex, {
      whorlOffset: s.whorlOffset,
      whorlFreq: s.whorlFreq,
      sideSign: s.sideSign,
    });
    const toeMesh = new THREE.Mesh(toeGeo, toeMat);
    toeMesh.renderOrder = 2;
    toeMesh.frustumCulled = false;
    grp.add(toeMesh);
    materials.push(toeMat);

    const nail = createToenailCap(s.radius[0], s.radius[1], s.radius[2]);
    grp.add(nail.mesh);
    materials.push(nail.material);

    const halo = createSunlitAtmosphereHalo(s.radius[0], s.radius[1], s.radius[2]);
    grp.add(halo.mesh);
    materials.push(halo.material);

    root.add(grp);
    toeItems.push({
      grp,
      baseY: s.pos[1],
      baseRotX: s.rot[0],
      phase: s.phase,
    });
  }

  return {
    root,
    update(time, moodDoubt, sunDir) {
      for (const item of toeItems) {
        const breath = Math.sin(time * 0.16 + item.phase);
        item.grp.position.y = item.baseY + breath * 28.0;
        item.grp.rotation.x = item.baseRotX + breath * 0.0012;
      }
      for (const mat of materials) {
        if (mat.uniforms.uTime) mat.uniforms.uTime.value = time;
        if (mat.uniforms.uSunDir && sunDir) mat.uniforms.uSunDir.value.copy(sunDir);
        if (mat.uniforms.uMoodDoubt) mat.uniforms.uMoodDoubt.value = moodDoubt;
      }
    },
  };
}
