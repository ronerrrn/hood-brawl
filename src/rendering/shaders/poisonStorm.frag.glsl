uniform float uTime;
uniform float uOpacity;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform vec3 uEdgeColor;

varying vec2 vUv;
varying vec3 vWorldPos;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 3; i++) {
    v += a * noise(p);
    p *= 2.05;
    a *= 0.5;
  }
  return v;
}

void main() {
  // Seamless horizontal wrap using angular coordinates around the cylinder
  vec2 uv1 = vec2(vUv.x * 14.0 + uTime * 0.16, vUv.y * 2.8 - uTime * 0.34);
  vec2 uv2 = vec2(vUv.x * 9.0 - uTime * 0.11, vUv.y * 4.2 - uTime * 0.22);

  float n1 = fbm(uv1);
  float n2 = fbm(uv2 + vec2(n1 * 1.4, -uTime * 0.15));
  float swirl = smoothstep(0.22, 0.82, n1 * 0.55 + n2 * 0.45);

  // Stepped cartoon gas clouds
  float bands = floor(swirl * 4.0) / 4.0;
  float mixFactor = mix(swirl, bands, 0.48);

  vec3 col = mix(uColorA, uColorB, mixFactor);

  // Glowing bottom ground seam + top rim highlights (HDR > 1.0 triggers Selective Bloom!)
  float bottomGlow = smoothstep(0.22, 0.0, vUv.y);
  float topEdge = smoothstep(0.74, 0.96, vUv.y) * smoothstep(1.0, 0.92, vUv.y);
  col += uEdgeColor * (bottomGlow * 1.15 + topEdge * 0.85);

  // Soft vertical alpha taper at very top
  float vertFade = smoothstep(1.0, 0.72, vUv.y) * smoothstep(0.0, 0.06, vUv.y);
  float alpha = clamp((0.46 + mixFactor * 0.44 + bottomGlow * 0.35) * vertFade * uOpacity, 0.0, 0.92);

  gl_FragColor = vec4(col, alpha);
}
