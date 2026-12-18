// Scene-referred (linear HDR) colour grade, executed BEFORE OutputPass (ACES + sRGB).
// Every operation is HDR-safe (no clamping), so emissive / bloom energy above 1.0 survives
// intact into the tone-mapper instead of clipping into flat, washed-out highlights.
uniform sampler2D tDiffuse;
uniform float uExposure;
uniform float uSaturation;
uniform float uContrast;
uniform vec3 uShadowTone;
uniform vec3 uHighlightTone;
uniform float uSplitStrength;
uniform float uVignetteIntensity;
uniform float uVignetteSoftness;
uniform vec3 uVignetteColor;
uniform float uAspect;

varying vec2 vUv;

const vec3 GRADE_LUMA = vec3(0.2126, 0.7152, 0.0722);
const float MID_GREY = 0.18;

// Equal-energy channel normalization: avoids blowing up blue channels (unlike 1/luma).
vec3 balancedTint(vec3 tone) {
  float mean = max((tone.r + tone.g + tone.b) * 0.3333333, 1e-3);
  return clamp(tone / mean, vec3(0.55), vec3(1.55));
}

void main() {
  vec3 color = max(texture2D(tDiffuse, vUv).rgb, vec3(0.0)) * uExposure;

  // Log-space contrast pivoting on mid grey: punchy midtones, highlights roll instead of clip.
  if (abs(uContrast - 1.0) > 0.001) {
    vec3 logC = log2(color + 1e-4) - log2(MID_GREY);
    color = max(exp2(logC * uContrast + log2(MID_GREY)) - 1e-4, vec3(0.0));
  }

  // Subtle split-toning: cool shadows / warm highlights, balanced & HDR-safe.
  float luma = dot(color, GRADE_LUMA);
  if (uSplitStrength > 0.001) {
    float t = luma / (luma + MID_GREY); // 0.5 at mid grey, smooth asymptote in HDR
    float shadowW = (1.0 - t) * (1.0 - t);
    float highW = t * t;
    vec3 tone = mix(vec3(1.0), balancedTint(uShadowTone), shadowW * uSplitStrength);
    tone *= mix(vec3(1.0), balancedTint(uHighlightTone), highW * uSplitStrength);
    color *= tone;
    luma = dot(color, GRADE_LUMA);
  }

  // Vibrance-style saturation: muted colours gain the most; already-saturated outfits & team
  // colours are protected from neon over-saturation.
  if (abs(uSaturation - 1.0) > 0.001) {
    float maxC = max(max(color.r, color.g), color.b);
    float minC = min(min(color.r, color.g), color.b);
    float chroma = (maxC - minC) / max(maxC, 1e-4);
    float sat = 1.0 + (uSaturation - 1.0) * (1.0 - chroma * 0.58);
    color = max(mix(vec3(luma), color, sat), vec3(0.0));
  }

  // Atmospheric tinted vignette: corners softly sink into the scene's air colour, never dirty black.
  if (uVignetteIntensity > 0.001) {
    vec2 centered = (vUv - vec2(0.5)) * vec2(mix(1.0, uAspect, 0.3), 1.0) / mix(1.0, uAspect, 0.15);
    float dist = length(centered);
    float vig = smoothstep(0.38, 0.38 + max(0.1, uVignetteSoftness), dist);
    float vigAmt = vig * uVignetteIntensity;
    color = color * mix(vec3(1.0), uVignetteColor, vigAmt) + uVignetteColor * (vigAmt * 0.008);
  }

  // Opaque output: prevents transparent geometry / bloom alpha from leaking into the swap chain.
  gl_FragColor = vec4(color, 1.0);
}
