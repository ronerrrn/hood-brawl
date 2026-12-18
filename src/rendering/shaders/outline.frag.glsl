#include <common>
#include <fog_pars_fragment>

uniform vec3 uOutlineColor;
uniform float uOpacity;
uniform float uFarColorBlend;

varying float vOutlineFade;

void main() {
  vec3 ink = uOutlineColor;

  // Distant ink dissolves toward the atmosphere colour (aerial perspective for line art).
  #ifdef USE_FOG
    vec3 airCol = fogColor;
  #else
    vec3 airCol = uOutlineColor * 2.2 + vec3(0.03);
  #endif
  float farBlend = vOutlineFade * clamp(uFarColorBlend, 0.0, 1.0);
  ink = mix(ink, airCol, farBlend);

  // Opaque hulls keep alpha = uOpacity (no alpha leaks into the HDR target); transparent hulls
  // additionally thin out with distance.
  #ifdef OUTLINE_TRANSPARENT
    float alpha = uOpacity * (1.0 - vOutlineFade * 0.35);
  #else
    float alpha = uOpacity;
  #endif

  gl_FragColor = vec4(ink, alpha);

  #include <fog_fragment>
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
