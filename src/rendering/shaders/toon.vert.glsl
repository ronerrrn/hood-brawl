#include <common>
#include <fog_pars_vertex>
#include <shadowmap_pars_vertex>

uniform vec2 uUvRepeat;
uniform vec2 uUvOffset;

varying vec3 vWorldNormal;
varying vec3 vWorldPosition;
varying vec3 vViewDir;
varying vec2 vUv;
#ifdef USE_INSTANCING_COLOR
varying vec3 vInstanceColor;
#endif

void main() {
  vUv = uv * uUvRepeat + uUvOffset;

  vec3 objectNormal = normalize(normal);
  vec3 transformed = position;

  #ifdef USE_INSTANCING
    mat3 instNormalMat = mat3(instanceMatrix);
    vec3 instNormal = normalize(instNormalMat * objectNormal);
    vec4 instPos = instanceMatrix * vec4(transformed, 1.0);
    vec4 mvPosition = modelViewMatrix * instPos;
    vec4 worldPosition = modelMatrix * instPos;
    vec3 transformedNormal = normalMatrix * instNormal;
    vWorldNormal = normalize(mat3(modelMatrix) * instNormal);
  #else
    vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);
    vec4 worldPosition = modelMatrix * vec4(transformed, 1.0);
    vec3 transformedNormal = normalMatrix * objectNormal;
    vWorldNormal = normalize(mat3(modelMatrix) * objectNormal);
  #endif

  #ifdef USE_INSTANCING_COLOR
    vInstanceColor = instanceColor;
  #endif

  vWorldPosition = worldPosition.xyz;
  vViewDir = normalize(cameraPosition - worldPosition.xyz);

  gl_Position = projectionMatrix * mvPosition;

  #include <fog_vertex>
  #include <shadowmap_vertex>
}
