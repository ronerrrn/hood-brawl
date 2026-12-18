#include <common>
#include <fog_pars_vertex>

#ifdef USE_SMOOTH_NORMAL
attribute vec3 aSmoothNormal;
#endif

uniform float uOutlineThickness;
uniform float uDistanceCompensation;
uniform float uReferenceDistance;
uniform float uMinScale;
uniform float uMaxScale;
// Far-distance adaptive fade: beyond uFadeStart the hull thins toward uFarThicknessScale and
// the ink colour dissolves into the air (frag), so distant props never turn into dark mush.
uniform float uFadeStart;
uniform float uFadeEnd;
uniform float uFarThicknessScale;

varying float vOutlineFade;

void main() {
  #ifdef USE_SMOOTH_NORMAL
  vec3 extrudeDir = normalize(aSmoothNormal);
  #else
  vec3 extrudeDir = normalize(normal);
  #endif

  #ifdef USE_INSTANCING
    vec4 worldOrigin = modelMatrix * (instanceMatrix * vec4(position, 1.0));
  #else
    vec4 worldOrigin = modelMatrix * vec4(position, 1.0);
  #endif

  float camDist = distance(cameraPosition, worldOrigin.xyz);
  float distScale = clamp(camDist / max(0.1, uReferenceDistance), uMinScale, uMaxScale);
  float thickness = uOutlineThickness * mix(1.0, distScale, clamp(uDistanceCompensation, 0.0, 1.0));

  float fade = smoothstep(uFadeStart, max(uFadeStart + 0.01, uFadeEnd), camDist);
  vOutlineFade = fade;
  thickness *= mix(1.0, clamp(uFarThicknessScale, 0.0, 1.0), fade);

  vec3 extruded = position + extrudeDir * thickness;
  #ifdef USE_INSTANCING
    vec4 mvPosition = modelViewMatrix * (instanceMatrix * vec4(extruded, 1.0));
  #else
    vec4 mvPosition = modelViewMatrix * vec4(extruded, 1.0);
  #endif
  gl_Position = projectionMatrix * mvPosition;

  #include <fog_vertex>
}
