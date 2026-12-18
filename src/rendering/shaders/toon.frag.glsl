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

void main() {
  vec3 N = normalize(vWorldNormal);
  vec3 V = normalize(vViewDir);
  vec3 L = normalize(uKeyDir);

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

  float rawNdotL = dot(N, L) * 0.5 + 0.5;
  float shadedNdotL = mix(rawNdotL * 0.35, rawNdotL, shadowFactor);

  // 3-step cel-shade ramp with soft transitions
  float soft = max(0.005, uRampSoftness);
  float stepMid = smoothstep(uRampLow - soft, uRampLow + soft, shadedNdotL);
  float stepLit = smoothstep(uRampHigh - soft, uRampHigh + soft, shadedNdotL);

  vec3 deepShadowCol = albedo * uShadowTint * 0.62;
  vec3 midToneCol = albedo * mix(uShadowTint, vec3(1.0), 0.56);
  vec3 litToneCol = albedo * uKeyColor;

  vec3 toonDiffuse = mix(deepShadowCol, midToneCol, stepMid);
  toonDiffuse = mix(toonDiffuse, litToneCol, stepLit);

  // Hard stylized specular highlight masked to lit region
  vec3 H = normalize(L + V);
  float specBase = pow(max(dot(N, H), 0.0), max(1.0, uSpecularPower));
  float specStep = smoothstep(uSpecularThreshold - 0.04, uSpecularThreshold + 0.04, specBase);
  vec3 specular = uSpecularColor * (specStep * uSpecularStrength * stepLit * shadowFactor);

  // Fresnel rim light for character silhouette readability
  float fresnel = pow(1.0 - max(dot(N, V), 0.0), max(0.5, uRimPower));
  float rimMask = smoothstep(0.28, 0.72, fresnel);
  vec3 rim = uRimColor * (rimMask * uRimStrength);

  // Clamp base toon lighting below 1.0 so Selective Bloom only fires on HDR emissive & hitFlash
  vec3 color = min(toonDiffuse + specular + rim, vec3(0.96));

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
