// The hero's night sky without the buildings or the moon: deep navy, slowly
// twinkling stars, and now and then a shooting star. GLSL ES 1.00. SKY_FRAG
// paints one texel per halftone dot; the hero's draw pass turns each texel into
// a round dot. Everything is in CSS px from the top left.

export const SKY_FRAG = /* glsl */ `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform float uCell;     // dot spacing, CSS px
uniform vec2 uSize;      // canvas size, CSS px
uniform float uTime;     // seconds
uniform vec4 uShoot;     // shooting star: start x, start y, angle, age (s); age < 0 = none
uniform vec2 uStreak;    // shooting star speed (px/s) and tail length (px)

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec3 sky(vec2 px, vec3 starAdd) {
  // Darkest at the top, a little lighter toward the bottom, as in the hero.
  vec3 col = mix(vec3(0.02, 0.03, 0.07), vec3(0.06, 0.078, 0.15), smoothstep(0.0, 1.0, px.y / uSize.y));
  col += starAdd;
  // A shooting star: quick, with a fading tail. The one thing that glides.
  if (uShoot.w >= 0.0) {
    vec2 dir = vec2(cos(uShoot.z), sin(uShoot.z));            // y points down
    vec2 rel = px - (uShoot.xy + dir * uStreak.x * uShoot.w);
    float behind = -dot(rel, dir);
    float perp = abs(dot(rel, vec2(-dir.y, dir.x)));
    float life = smoothstep(0.0, 0.08, uShoot.w) * (1.0 - smoothstep(0.5, 0.85, uShoot.w));
    float tail = step(0.0, behind) * (1.0 - smoothstep(0.0, uStreak.y, behind));
    col += vec3(0.9, 0.92, 0.98) * 1.3 * life * tail * tail * (1.0 - smoothstep(0.8, 2.6, perp));
  }
  return col;
}

void main() {
  vec2 cellId = floor(gl_FragCoord.xy);                       // column, row (row 0 = top)
  vec3 starAdd = vec3(0.0);
  if (hash12(cellId) > 0.9945) {
    float s2 = hash12(cellId + 7.7), s3 = hash12(cellId + 3.1);
    float twinkle = 0.75 + 0.25 * sin(uTime * (0.15 + 0.35 * s2) + s3 * 6.2831853);   // very slow
    starAdd = vec3(0.8, 0.84, 0.95) * (0.3 + 0.6 * s2) * twinkle;
  }
  vec3 sum = vec3(0.0);
  for (int j = 0; j < 2; j++) {
    for (int i = 0; i < 2; i++) {
      sum += sky((cellId + vec2(0.25 + 0.5 * float(i), 0.25 + 0.5 * float(j))) * uCell, starAdd);
    }
  }
  gl_FragColor = vec4(clamp(sum * 0.25, 0.0, 1.0), 1.0);
}
`;
