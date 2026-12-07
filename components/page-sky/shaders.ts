// The hero's sky without the buildings, behind forms and content. Night: deep
// navy, slowly twinkling stars, now and then a shooting star. Golden hour: deep
// blue to warm amber, the sun low near the bottom right, now and then a gull.
// Optionally the hero's swaying palms framing the edges (uPalmCount > 0).
// uDay blends the two. GLSL ES 1.00. SKY_FRAG paints one texel per halftone
// dot; the hero's draw pass turns each texel into a round dot. Positions are in
// CSS px from the top left; palms in scene units (uScale CSS px each, y up,
// x = 0 at the centre, y = 0 at the bottom edge).

import { PALM_GLSL, SHARED_GLSL } from "@/components/skyline/shaders";

export const MAX_SKY_GULLS = 2;
export const MAX_SKY_PALMS = 4;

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
uniform float uDay;      // 0 = night .. 1 = golden hour
uniform vec3 uSun;       // golden hour: x, y, radius (CSS px)
uniform vec4 uGulls[${MAX_SKY_GULLS}];   // x, y (CSS px), wingspan in dots (0 = none), wing position
uniform float uScale;    // CSS px per scene unit, for the palms
uniform vec4 uPalms[${MAX_SKY_PALMS}];   // base x, base y, size, sway phase (scene units)
uniform float uPalmCount;
uniform vec3 uGust;      // a gust crossing left to right: age (s; < 0 = none), start x, speed (units/s)
uniform vec4 uLights;    // where the palms' night rim light and golden-hour sun are, scene units

${SHARED_GLSL}

float gMos;              // unused here; the shared palm code clears it under fronds
vec3 pick(vec3 n, vec3 g, float depth) {
  if (uDay <= 0.0) return n;
  return uDay >= 1.0 ? g : mix(n, g, uDay);
}

${PALM_GLSL}

vec3 sky(vec2 px, vec3 starAdd, float t) {
  vec3 col = vec3(0.0);
  if (uDay < 1.0) {
    // Darkest at the top, a little lighter toward the bottom, as in the hero.
    col = mix(vec3(0.02, 0.03, 0.07), vec3(0.06, 0.078, 0.15), smoothstep(0.0, 1.0, px.y / uSize.y));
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
  }
  if (uDay > 0.0) {
    // Golden hour: deep blue at the top, dusky blue, warm amber low down; warmer
    // toward the sun, low near the bottom right.
    // The amber stays a band near the bottom, so the page stays calm.
    float t = 1.0 - px.y / uSize.y;
    vec3 day = mix(G_LOW * 0.85, G_MID, smoothstep(0.0, 0.28, t));
    day = mix(day, G_TOP, smoothstep(0.3, 1.0, t));
    float toward = exp(-abs(px.x - uSun.x) / uSize.x * 2.4) * (1.0 - smoothstep(0.0, 0.35, t));
    day = mix(day, day * vec3(1.2, 1.02, 0.78) + vec3(0.12, 0.05, 0.0), toward);
    float d = length(px - uSun.xy), R = uSun.z, beyond = max(d - R, 0.0);
    day += vec3(1.0, 0.66, 0.32) * (0.6 * exp(-beyond / (R * 1.3)) + 0.2 * exp(-beyond / (R * 6.0)));
    day = mix(day, G_SUN, fill(d - R, uCell * 0.5));
    col = uDay >= 1.0 ? day : mix(col, day, uDay);
  }
  // Palms framing the edges, swaying as on the homepage.
  if (uPalmCount > 0.0) {
    vec2 p = vec2(px.x - 0.5 * uSize.x, uSize.y - px.y) / uScale;
    float aa = 0.5 * uCell / uScale;
    for (int i = 0; i < ${MAX_SKY_PALMS}; i++) {
      if (float(i) >= uPalmCount) break;
      palm(p, uPalms[i], t, aa, 0.0, uLights.xy, uLights.zw, col);
    }
  }
  // By day, now and then a gull, in front of everything.
  if (uDay > 0.0) {
    for (int i = 0; i < ${MAX_SKY_GULLS}; i++) {
      vec4 gull = uGulls[i];
      if (gull.z == 0.0) continue;
      col = mix(col, GULL, fill(sdGull(vec2(px.x - gull.x, gull.y - px.y) / uCell, abs(gull.z), gull.w), 0.6) * uDay);
    }
  }
  return col;
}

void main() {
  vec2 cellId = floor(gl_FragCoord.xy);                       // column, row (row 0 = top)
  vec3 starAdd = vec3(0.0);
  if (hash12(cellId) > 0.9945 && uDay < 1.0) {
    float s2 = hash12(cellId + 7.7), s3 = hash12(cellId + 3.1);
    float twinkle = 0.75 + 0.25 * sin(uTime * (0.15 + 0.35 * s2) + s3 * 6.2831853);   // very slow
    starAdd = vec3(0.8, 0.84, 0.95) * (0.3 + 0.6 * s2) * twinkle;
  }
  vec3 sum = vec3(0.0);
  for (int j = 0; j < 2; j++) {
    for (int i = 0; i < 2; i++) {
      sum += sky((cellId + vec2(0.25 + 0.5 * float(i), 0.25 + 0.5 * float(j))) * uCell, starAdd, uTime);
    }
  }
  gl_FragColor = vec4(clamp(sum * 0.25, 0.0, 1.0), 1.0);
}
`;
