#include <common>
#include <packing>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>

uniform vec3 uBaseColor;
uniform sampler2D uMap;
uniform float uUseMap;

uniform vec3 uKeyDir;
uniform vec3 uKeyColor;
uniform vec3 uShadowTint;

uniform float uRampLow;
uniform float uRampHigh;
uniform float uRampSoftness;

uniform vec3 uRimColor;
uniform float uRimPower;
uniform float uRimStrength;

uniform vec3 uSpecularColor;
uniform float uSpecularPower;
uniform float uSpecularThreshold;
uniform float uSpecularStrength;

// 0 = soft skin / cloth / wood, 1 = crisp metal / glass / blades / eyes
uniform float uSurfaceHardness;
// Subtle screen-space illustrative halftone accent inside the shadow zone (0 disables)
uniform float uHalftoneStrength;
// Sky / ground hemisphere bounce fill strength (0 disables)
uniform float uBounceStrength;

uniform float uHitFlash;
uniform vec3 uEmissiveColor;
uniform float uEmissiveIntensity;
uniform float uOpacity;

varying vec3 vWorldNormal;
varying vec3 vWorldPosition;
varying vec3 vViewDir;
varying vec2 vUv;
#ifdef USE_INSTANCING_COLOR
varying vec3 vInstanceColor;
#endif

const vec3 TOON_LUMA = vec3(0.2126, 0.7152, 0.0722);
const float HALFTONE_CELL_PX = 6.0;

/**
 * Hue-preserving soft shoulder. Linear below the knee, then asymptotically approaches the
 * ceiling, so bright cloth / golden key light keeps its saturation and gradation instead of
 * flattening into a hard 0.96 plateau. Ceiling stays < 1.0 => base lighting never triggers
 * Selective Bloom (threshold 1.0 / 1.05): bloom remains reserved for HDR emissive + hitFlash.
 */
vec3 toonSoftShoulder(vec3 c) {
  const float knee = 0.78;
  const float ceiling = 0.985;
  c = max(c, vec3(0.0));
  float peak = max(max(c.r, c.g), c.b);
  if (peak <= knee) return c;
  float range = ceiling - knee;
  float compressed = knee + range * (1.0 - exp(-(peak - knee) / range));
  vec3 scaled = c * (compressed / peak);
  // Overdriven values drift slightly toward white so they read as bright light, not neon.
  float over = clamp((peak - knee) / (range * 3.0), 0.0, 1.0);
  return mix(scaled, vec3(dot(scaled, TOON_LUMA)), over * 0.2);
}

/** Seam-free 45-degree rotated screen-space dot screen with analytical AA. */
float toonScreenHalftone(vec2 fragCoord, float shadowDepth) {
  vec2 uv = fragCoord / HALFTONE_CELL_PX;
  uv = mat2(0.70710678, -0.70710678, 0.70710678, 0.70710678) * uv;
  float d = length(fract(uv) - 0.5);
  // Delicate print dots (never chunky polka dots), growing subtly deeper in shadow.
  float radius = mix(0.14, 0.34, clamp(shadowDepth, 0.0, 1.0));
  const float aa = 0.12;
  return 1.0 - smoothstep(radius - aa, radius + aa, d);
}

void main() {
  vec3 N = normalize(vWorldNormal);
  vec3 V = normalize(vViewDir);
  vec3 L = normalize(uKeyDir);
  float hardness = clamp(uSurfaceHardness, 0.0, 1.0);
  float camDist = length(cameraPosition - vWorldPosition);

  vec4 texel = texture2D(uMap, vUv);
  vec3 albedo = mix(uBaseColor, uBaseColor * texel.rgb, uUseMap);
  #ifdef USE_INSTANCING_COLOR
    albedo *= vInstanceColor;
  #endif

  float shadowFactor = 1.0;
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    if (receiveShadow) {
      DirectionalLightShadow dirShadow = directionalLightShadows[0];
      shadowFactor = getShadow(
        directionalShadowMap[0],
        dirShadow.shadowMapSize,
        dirShadow.shadowIntensity,
        dirShadow.shadowBias,
        dirShadow.shadowRadius,
        vDirectionalShadowCoord[0]
      );
    }
  #endif

  // ---------------------------------------------------------------- Sky / ground hemisphere
  vec3 skyCol;
  vec3 groundCol;
  #if NUM_HEMI_LIGHTS > 0
    skyCol = vec3(0.0);
    groundCol = vec3(0.0);
    for (int i = 0; i < NUM_HEMI_LIGHTS; i++) {
      skyCol += hemisphereLights[i].skyColor;
      groundCol += hemisphereLights[i].groundColor;
    }
  #else
    skyCol = uKeyColor * 0.55;
    groundCol = uShadowTint * 0.85;
  #endif

  // ---------------------------------------------------------------- 3-step cel ramp
  float rawNdotL = dot(N, L) * 0.5 + 0.5;
  float shadedNdotL = mix(rawNdotL * 0.35, rawNdotL, shadowFactor);

  // Skin / cloth get a wider, painterly terminator; metal / glass / blades stay crisp.
  float soft = max(0.005, uRampSoftness * mix(1.65, 0.65, hardness));
  float stepMid = smoothstep(uRampLow - soft, uRampLow + soft, shadedNdotL);
  float stepLit = smoothstep(uRampHigh - soft, uRampHigh + soft, shadedNdotL);
  float shadowAmt = 1.0 - stepLit;

  vec3 deepShadowCol = albedo * uShadowTint * 0.62;
  vec3 midToneCol = albedo * mix(uShadowTint, vec3(1.0), 0.56);
  vec3 litToneCol = albedo * uKeyColor;

  vec3 toonDiffuse = mix(deepShadowCol, midToneCol, stepMid);
  toonDiffuse = mix(toonDiffuse, litToneCol, stepLit);

  // Stylized subsurface chroma lift right along the light/shadow terminator (strongest on skin/cloth).
  float terminator = max(stepMid * (1.0 - stepMid), stepLit * (1.0 - stepLit) * 0.8) * 4.0;
  vec3 chroma = min(albedo / max(dot(albedo, TOON_LUMA), 0.04), vec3(2.4));
  toonDiffuse *= mix(vec3(1.0), chroma, terminator * 0.16 * (1.0 - hardness * 0.7));

  // Vertical sky-ground bounce:
  // - Warm sky fill on upward planes (occluded inside cast shadows so floor shadows stay crisp & lilac).
  // - Coloured floor bounce on undersides & lower walls (boosted near y = 0 for strong 3D volume in shadow).
  float skyWeight = smoothstep(-0.15, 0.9, N.y) * mix(0.42, 1.0, shadowFactor);
  float floorProx = mix(0.78, 1.32, 1.0 - smoothstep(0.0, 5.5, max(vWorldPosition.y, 0.0)));
  float groundWeight = smoothstep(0.35, -0.85, N.y) * floorProx;
  vec3 bounceCol = skyCol * (skyWeight * 0.17) + groundCol * (groundWeight * 0.56);
  float bounceMask = 0.14 + 0.86 * shadowAmt;
  toonDiffuse += albedo * bounceCol * (uBounceStrength * bounceMask);

  // ---------------------------------------------------------------- Shadow-zone halftone accent
  if (uHalftoneStrength > 0.001 && shadowAmt > 0.01) {
    float htDistFade = 1.0 - smoothstep(46.0, 96.0, camDist);
    // Keep large flat ground planes extra clean so the playfield never looks noisy.
    float flatGroundDamp = 1.0 - smoothstep(0.84, 0.98, N.y) * 0.45;
    float shadowDepth = clamp((1.0 - stepMid) * 0.72 + shadowAmt * 0.28, 0.0, 1.0);
    float dots = toonScreenHalftone(gl_FragCoord.xy, shadowDepth);
    float tintPeak = max(max(uShadowTint.r, uShadowTint.g), max(uShadowTint.b, 1e-3));
    vec3 ink = mix(vec3(0.75), (uShadowTint / tintPeak) * 0.76, 0.5);
    float inkAmt = dots * shadowAmt * uHalftoneStrength * htDistFade * flatGroundDamp * (1.0 - 0.6 * hardness);
    toonDiffuse = mix(toonDiffuse, toonDiffuse * ink, inkAmt);
  }

  // ---------------------------------------------------------------- Cartoon specular
  vec3 H = normalize(L + V);
  float NdotH = max(dot(N, H), 0.0);
  float specBase = pow(NdotH, max(1.0, uSpecularPower));
  float specBand = mix(0.16, 0.02, hardness);
  float specStep = smoothstep(uSpecularThreshold - specBand, uSpecularThreshold + specBand, specBase);
  // Crisp hot "sticker" glint on metal / lenses / blades / eyes.
  float specCore = smoothstep(0.86, 0.9, specBase) * hardness;
  float specGain = mix(0.55, 1.28, hardness);
  float specMask = mix(stepLit, max(stepLit, stepMid * 0.6), hardness) * shadowFactor;
  vec3 specular = uSpecularColor * ((specStep * specGain + specCore * 0.55) * uSpecularStrength * specMask);

  // Stylized cartoon environment horizon streak on hard reflective surfaces.
  vec3 R = reflect(-V, N);
  float horizon = smoothstep(-0.08, 0.3, R.y);
  float streak = smoothstep(0.0, 0.07, R.y) * (1.0 - smoothstep(0.07, 0.3, R.y));
  vec3 envCol = mix(groundCol, skyCol, horizon) + skyCol * streak * 0.85;
  vec3 envRefl = albedo * envCol * (hardness * hardness * 0.24);

  // ---------------------------------------------------------------- Key-aligned tinted rim
  float NdotV = max(dot(N, V), 0.0);
  float fresnel = pow(1.0 - NdotV, max(0.5, uRimPower));
  float rimMask = smoothstep(mix(0.24, 0.36, hardness), mix(0.76, 0.6, hardness), fresnel);

  // Project N and L onto the view plane to detect the silhouette side opposite the key light.
  vec3 Np = N - V * dot(N, V);
  vec3 Lp = L - V * dot(L, V);
  float npLen = length(Np);
  float lpLen = length(Lp);
  float side = (npLen > 1e-3 && lpLen > 1e-3) ? dot(Np, Lp) / (npLen * lpLen) : 0.0;
  float awayFromKey = 0.5 - 0.5 * side; // 0 = key side, 1 = opposite key (sunset contre-jour)
  float backlit = clamp(dot(-V, L), 0.0, 1.0);
  float rimWeight = mix(0.35, 1.38, awayFromKey) + backlit * 0.28;
  vec3 rimTint = mix(uKeyColor, uRimColor, smoothstep(0.2, 0.8, awayFromKey));
  // Suppress fresnel on flat ground planes at grazing view.
  float groundMask = 1.0 - smoothstep(0.72, 0.97, N.y) * 0.85;
  vec3 rim = rimTint * (rimMask * uRimStrength * rimWeight * groundMask);

  // ---------------------------------------------------------------- Compose
  // Soft shoulder keeps base lighting < 1.0 so Selective Bloom only fires on HDR emissive & hitFlash.
  vec3 color = toonSoftShoulder(toonDiffuse + specular + envRefl + rim);

  // Hit flash (0..1)
  vec3 flashTarget = vec3(1.18, 1.12, 1.04);
  color = mix(color, flashTarget, clamp(uHitFlash, 0.0, 1.0));

  // HDR emissive channel (> 1.0 triggers Selective Bloom)
  color += uEmissiveColor * uEmissiveIntensity;

  gl_FragColor = vec4(color, uOpacity);

  #include <fog_fragment>
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
