varying vec2 vUv;
varying vec3 vWorldPos;

uniform float uTime;

void main() {
  vUv = uv;
  vec3 pos = position;
  // Subtle organic billowing along the storm wall
  float wave = sin(uv.x * 37.699 + uTime * 2.1) * cos(uv.y * 6.283 - uTime * 1.4);
  pos.x += normal.x * wave * 0.65;
  pos.z += normal.z * wave * 0.65;

  vec4 worldPosition = modelMatrix * vec4(pos, 1.0);
  vWorldPos = worldPosition.xyz;
  gl_Position = projectionMatrix * viewMatrix * worldPosition;
}
