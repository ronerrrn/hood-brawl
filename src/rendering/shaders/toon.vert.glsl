#include <common>
#include <fog_pars_vertex>
#include <shadowmap_pars_vertex>

varying vec3 vWorldNormal;
varying vec3 vWorldPosition;
varying vec3 vViewDir;
varying vec2 vUv;

void main() {
  vUv = uv;

  vec3 objectNormal = normalize(normal);
  vec3 transformedNormal = normalMatrix * objectNormal;
  vec3 transformed = position;

  vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);
  vec4 worldPosition = modelMatrix * vec4(transformed, 1.0);

  vWorldPosition = worldPosition.xyz;
  vWorldNormal = normalize(mat3(modelMatrix) * objectNormal);
  vViewDir = normalize(cameraPosition - worldPosition.xyz);

  gl_Position = projectionMatrix * mvPosition;

  #include <fog_vertex>
  #include <shadowmap_vertex>
}
