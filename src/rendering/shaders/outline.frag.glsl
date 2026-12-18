#include <common>
#include <fog_pars_fragment>

uniform vec3 uOutlineColor;
uniform float uOpacity;

void main() {
  gl_FragColor = vec4(uOutlineColor, uOpacity);

  #include <fog_fragment>
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
