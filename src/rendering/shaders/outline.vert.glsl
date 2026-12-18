#include <common>
#include <fog_pars_vertex>

uniform float uOutlineThickness;
uniform float uDistanceCompensation;
uniform float uReferenceDistance;
uniform float uMinScale;
uniform float uMaxScale;

void main() {
  vec4 worldOrigin = modelMatrix * vec4(position, 1.0);
  float camDist = distance(cameraPosition, worldOrigin.xyz);
  float distScale = clamp(camDist / max(0.1, uReferenceDistance), uMinScale, uMaxScale);
  float thickness = uOutlineThickness * mix(1.0, distScale, clamp(uDistanceCompensation, 0.0, 1.0));

  vec3 extruded = position + normalize(normal) * thickness;
  vec4 mvPosition = modelViewMatrix * vec4(extruded, 1.0);
  gl_Position = projectionMatrix * mvPosition;

  #include <fog_vertex>
}
