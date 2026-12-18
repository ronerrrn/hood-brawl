uniform sampler2D tDiffuse;
uniform float uSaturation;
uniform float uContrast;
uniform float uVignetteIntensity;
uniform float uVignetteSoftness;

varying vec2 vUv;

void main() {
  vec4 texel = texture2D(tDiffuse, vUv);
  vec3 color = texel.rgb;

  // Vibrance / saturation boost for punchy Brawl/Fortnite palette
  float luma = dot(color, vec3(0.2126, 0.7152, 0.0722));
  color = mix(vec3(luma), color, uSaturation);

  // Subtle S-curve contrast around mid-grey
  color = clamp((color - 0.5) * uContrast + 0.5, 0.0, 1.0);

  // Soft radial edge vignette
  if (uVignetteIntensity > 0.001) {
    vec2 centered = vUv - vec2(0.5);
    float dist = length(centered);
    float vig = smoothstep(0.36, 0.36 + max(0.1, uVignetteSoftness), dist);
    color *= 1.0 - vig * uVignetteIntensity;
  }

  gl_FragColor = vec4(color, texel.a);
}
