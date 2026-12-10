// The backdrop's two passes (DESIGN.md §4), GLSL ES 1.00 like the homepage's.
//
// 1. backdropFieldFrag() runs once per halftone dot (a texture of cols x rows,
//    row 0 at the top): the homepage's sky without its foreground, in CSS px
//    from the window's top left. Night: deep navy, darkest at the top, with
//    the homepage's stars as still dots (the same hash, so the same dots).
//    Golden hour: deep blue to a warm amber band low down, the sun low in the
//    right-hand gutter with a muted glow. uDay blends the two. Then up to four
//    palms (PALM_GLSL, shared with the homepage) in the side gutters. Each palm
//    keeps its own identity (uPalmId: PALM_GLSL's pm in the palm's own units,
//    which fixes its frond hashes) and is placed by uPalmAt: base x, base y
//    (CSS px), CSS px per palm unit, alpha. So a palm glides and shrinks
//    without its fronds reshuffling, and fades by alpha.
// 2. BACKDROP_DRAW_FRAG runs per screen pixel. It is the homepage's DRAW_FRAG
//    (components/skyline/shaders.ts) with the muting added: the colour is
//    pulled toward its luminance (uMute.x), each dot's tone is lifted a little
//    and its highlights compressed (uMute.y, uMute.z), the ink is dimmer at the
//    top end (uInk), and the paper between the dots (uBg) is a deep slate.
//
// The values are in palette.ts (MUTE): saturation 0.45, lift 0.002, knee 1.6,
// ink 0.45 to 0.74 (the homepage: 0.45 to 1), the sun's glow at 0.5, paper
// #0a0d17 at night and #0b0d1a by day (the homepage: #04060b, #05060c).

import { PALM_GLSL, SHARED_GLSL } from "@/components/skyline/shaders";

export const MAX_BACKDROP_PALMS = 4;

const PRECISION = /* glsl */ `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
`;

/** The field pass. supersample: four samples per dot (desktop); else one (touch devices, slow frames). */
export const backdropFieldFrag = (supersample = true) => /* glsl */ `${PRECISION}
#define SAMPLES ${supersample ? 2 : 1}
#define MAX_PALMS ${MAX_BACKDROP_PALMS}

uniform float uCell;              // dot spacing, CSS px
uniform vec2 uSize;               // the canvas, CSS px
uniform float uDay;               // 0 = night .. 1 = golden hour
uniform vec3 uSun;                // golden hour: x, y, radius (CSS px)
uniform float uGlow;              // the sun's glow and warmth, relative to the homepage's
uniform float uTime;              // the palms' sway clock, s
uniform vec4 uPalmId[MAX_PALMS];  // each palm's identity: base x, base y, size, sway phase (its own units)
uniform vec4 uPalmAt[MAX_PALMS];  // where it's drawn: base x, base y (CSS px), CSS px per palm unit, alpha
uniform float uPalmCount;
uniform vec4 uLights;             // moon x, y and sun x, y (CSS px): where the palms' rims catch the light

${SHARED_GLSL}

const vec3 N_TOP = vec3(0.02, 0.03, 0.07);
const vec3 N_LOW = vec3(0.06, 0.078, 0.15);
const vec3 STAR = vec3(0.8, 0.84, 0.95);

// What PALM_GLSL reads: uScale is set per palm (CSS px per palm unit), no gusts.
float uScale;
const vec3 uGust = vec3(-1.0, 0.0, 1.0);
float gMos;                       // unused here; the shared palm code clears it under fronds
vec3 pick(vec3 n, vec3 g, float depth) {
  if (uDay <= 0.0) return n;
  return uDay >= 1.0 ? g : mix(n, g, uDay);
}

${PALM_GLSL}

// The old page sky's gradient, on the window.
vec3 sky(vec2 px, vec3 starAdd) {
  vec3 col = vec3(0.0);
  if (uDay < 1.0) col = mix(N_TOP, N_LOW, smoothstep(0.0, 1.0, px.y / uSize.y)) + starAdd;
  if (uDay > 0.0) {
    float t = 1.0 - px.y / uSize.y;
    vec3 day = mix(G_LOW * 0.85, G_MID, smoothstep(0.0, 0.28, t));
    day = mix(day, G_TOP, smoothstep(0.3, 1.0, t));
    float toward = exp(-abs(px.x - uSun.x) / uSize.x * 2.4) * (1.0 - smoothstep(0.0, 0.35, t));
    day = mix(day, day * vec3(1.2, 1.02, 0.78) + vec3(0.12, 0.05, 0.0), toward * uGlow);
    float d = length(px - uSun.xy), R = uSun.z, beyond = max(d - R, 0.0);
    day += vec3(1.0, 0.66, 0.32) * uGlow * (0.6 * exp(-beyond / (R * 1.3)) + 0.2 * exp(-beyond / (R * 6.0)));
    day = mix(day, G_SUN, fill(d - R, uCell * 0.5));
    col = uDay >= 1.0 ? day : mix(col, day, uDay);
  }
  return col;
}

vec3 field(vec2 css, vec3 starAdd) {
  vec3 col = sky(css, starAdd);
  for (int i = 0; i < MAX_PALMS; i++) {
    if (float(i) >= uPalmCount) break;
    vec4 at = uPalmAt[i];
    vec4 id = uPalmId[i];
    uScale = at.z;
    vec2 p = id.xy + vec2(css.x - at.x, at.y - css.y) / at.z;
    vec2 moon = id.xy + vec2(uLights.x - at.x, at.y - uLights.y) / at.z;
    vec2 sun = id.xy + vec2(uLights.z - at.x, at.y - uLights.w) / at.z;
    vec3 before = col;
    palm(p, id, uTime, 0.5 * uCell / at.z, 0.0, moon, sun, col);
    col = mix(before, col, at.w);
  }
  return col;
}

void main() {
  vec2 cellId = floor(gl_FragCoord.xy);                       // column, row (row 0 = top)
  // The homepage's stars (the same rule, so the same dots), held still.
  vec3 starAdd = vec3(0.0);
  if (uDay < 1.0 && hash12(cellId) > 0.9945) {
    float s2 = hash12(cellId + 7.7), s3 = hash12(cellId + 3.1);
    starAdd = STAR * (0.3 + 0.6 * s2) * (0.75 + 0.25 * sin(s3 * 6.2831853));
  }
  vec3 sum = vec3(0.0);
  for (int j = 0; j < SAMPLES; j++) {
    for (int i = 0; i < SAMPLES; i++) {
      sum += field((cellId + (vec2(float(i), float(j)) + 0.5) / float(SAMPLES)) * uCell, starAdd);
    }
  }
  gl_FragColor = vec4(clamp(sum / float(SAMPLES * SAMPLES), 0.0, 1.0), 1.0);
}
`;

export const BACKDROP_DRAW_FRAG = /* glsl */ `${PRECISION}
uniform sampler2D uField;  // cols x rows, from the field pass
uniform vec2 uGrid;        // cols, rows
uniform float uCellPx;     // dot spacing, device px (whole number)
uniform float uHeight;     // canvas height, device px
uniform vec3 uBg;          // the paper between dots
uniform float uGain;       // how quickly dots grow with brightness
uniform vec3 uMute;        // saturation kept, lift, knee
uniform vec2 uInk;         // ink brightness of the dimmest and the brightest dots

void main() {
  vec2 px = vec2(gl_FragCoord.x, uHeight - gl_FragCoord.y);   // top-left origin
  vec2 cell = floor(px / uCellPx);
  vec2 local = (px - (cell + 0.5) * uCellPx) / uCellPx;       // -0.5 .. 0.5
  vec3 c = texture2D(uField, (cell + 0.5) / uGrid).rgb;
  float lum = dot(c, vec3(0.299, 0.587, 0.114));
  c = mix(vec3(lum), c, uMute.x);                             // toward grey
  float tone = (lum + uMute.y) / (1.0 + uMute.z * lum);       // dim dots a little larger, bright ones smaller
  // Dot area follows the tone, as in print halftone; ink keeps the (muted) hue.
  float r = 0.5 * sqrt(clamp(tone * uGain, 0.0, 1.0));
  float aa = 0.75 / uCellPx;
  float a = (1.0 - smoothstep(r - aa, r + aa, length(local))) * smoothstep(0.07, 0.11, r);
  float m = max(max(c.r, c.g), max(c.b, 0.0001));
  vec3 ink = c / m * mix(uInk.x, uInk.y, sqrt(m));
  gl_FragColor = vec4(mix(uBg, ink, a), 1.0);
}
`;
