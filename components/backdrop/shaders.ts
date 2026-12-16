// The backdrop's two passes (DESIGN.md §2.4), GLSL ES 1.00 like the homepage's.
//
// 1. backdropFieldFrag() runs once per halftone dot (a texture of cols x rows,
//    row 0 at the top): the homepage's sky compressed vertically into
//    [0, uHorizon], a faint Stanford skyline silhouette standing on the horizon
//    (arcade roofline, Memorial Church facade/pediment, Hoover Tower), and up
//    to four swaying palms (PALM_GLSL, shared with the homepage) anchored along
//    the horizon. Each palm keeps its own identity (uPalmId) across all three
//    page forms so its fronds never reshuffle during form transitions; uPalmLift
//    lifts palm brightness for masthead and lush card views via pick().
// 2. BACKDROP_DRAW_FRAG runs per screen pixel. It is the homepage's DRAW_FRAG
//    (components/skyline/shaders.ts) with form-tuned muting: saturation
//    (uMute.x), tone lift/knee (uMute.y, uMute.z), ink range (uInk), and dark
//    slate paper between the dots (uBg).

import { PALM_GLSL, PRECISION, SHARED_GLSL } from "@/components/skyline/glsl";
import { SIL_N_BASE, SIL_N_BELFRY, SIL_N_RIM } from "./palette";

export const MAX_BACKDROP_PALMS = 4;

/** The field pass. supersample: four samples per dot (desktop); else one (touch devices, slow frames). */
export const backdropFieldFrag = (supersample = true) => /* glsl */ `${PRECISION}
#define SAMPLES ${supersample ? 2 : 1}
#define MAX_PALMS ${MAX_BACKDROP_PALMS}

uniform float uCell;                 // dot spacing, CSS px
uniform vec2 uSize;                  // the canvas, CSS px
uniform float uHorizon;              // horizon y from top, CSS px (H on masthead, viewport height on card/home)
uniform float uDay;                  // 0 = night .. 1 = golden hour
uniform vec3 uSun;                   // golden hour: x, y, radius (CSS px)
uniform float uGlow;                 // the sun's glow and warmth, relative to the homepage's
uniform float uTime;                 // the palms' sway clock, s
uniform vec4 uPalmId[MAX_PALMS];     // each palm's identity: base x, base y, size, sway phase (its own units)
uniform vec4 uPalmAt[MAX_PALMS];     // where it's drawn: base x, base y (CSS px), CSS px per palm unit, alpha
uniform float uPalmDepth[MAX_PALMS]; // 0 = near .. 1 = far (subtle atmospheric recession)
uniform float uPalmCount;
uniform float uPalmLift;             // 0 = homepage palm tones .. 1 = bright lush card palms
uniform float uCalm;                 // 1 in masthead form (calms golden-hour lower-left text zone), 0 elsewhere
uniform vec4 uLights;                // moon x, y and sun x, y (CSS px): where the palms' rims catch the light
uniform vec4 uSkyline;               // Stanford silhouette: cx, horizonY, scale (Hoover height CSS px), alpha
uniform vec2 uSkylineFade;           // left arcade fade range [fadeStart, fadeEnd] in skyline units q.x

${SHARED_GLSL}

const vec3 N_TOP = vec3(0.02, 0.03, 0.07);
const vec3 N_LOW = vec3(0.06, 0.078, 0.15);
const vec3 STAR = vec3(0.8, 0.84, 0.95);
const vec3 GROUND_DARK = vec3(0.012, 0.016, 0.028);

// Faint halftone Stanford skyline silhouette colours (mirrored in palette.ts).
const vec3 SIL_N_BASE = vec3(${SIL_N_BASE.join(", ")});
const vec3 SIL_N_RIM = vec3(${SIL_N_RIM.join(", ")});
const vec3 SIL_N_ARCH = vec3(0.032, 0.042, 0.088);
const vec3 SIL_N_BELFRY = vec3(${SIL_N_BELFRY.join(", ")});
const vec3 SIL_G_BASE = vec3(0.072, 0.064, 0.112);
const vec3 SIL_G_RIM = vec3(0.46, 0.29, 0.16);
const vec3 SIL_G_ARCH = vec3(0.036, 0.032, 0.062);

float sdArch(vec2 p, float w, float h) {
  float body = sdBox(p - vec2(0.0, (h - w) * 0.5), vec2(w, (h - w) * 0.5));
  return min(body, sdCircle(p - vec2(0.0, h - w), w));
}

float sdGable(vec2 p, float halfBase, float height) {
  vec2 n = normalize(vec2(height, halfBase));
  return max(dot(vec2(abs(p.x), p.y) - vec2(halfBase, 0.0), n), -p.y);
}

// What PALM_GLSL reads: uScale is set per palm (CSS px per palm unit), no gusts.
float uScale;
const vec3 uGust = vec3(-1.0, 0.0, 1.0);
float gMos; // unused here; the shared palm code clears it under fronds

vec3 pick(vec3 n, vec3 g, float depth) {
  // On home (uPalmLift = 0), match the homepage's exact edge palms. On masthead
  // and especially card (uPalmLift = 1), lift palm foliage and rims so wide
  // screens read as lush halftone palms rather than dark side bars.
  float nearF = 1.0 - 0.35 * depth;
  vec3 nLifted = n * (1.0 + 0.65 * uPalmLift) + vec3(0.036, 0.058, 0.064) * uPalmLift * nearF;
  nLifted += vec3(0.16, 0.175, 0.21) * uCalm * nearF;
  vec3 gLifted = g * (1.0 + 0.55 * uPalmLift) + vec3(0.056, 0.052, 0.046) * uPalmLift * nearF;
  gLifted += vec3(0.035, 0.022, 0.012) * uPalmLift * depth;
  if (uDay <= 0.0) return nLifted;
  return uDay >= 1.0 ? gLifted : mix(nLifted, gLifted, uDay);
}

${PALM_GLSL}

// The sky gradient compressed vertically into [0, uHorizon] so golden hour's
// warm amber band sits right along the horizon while the top header stays dark.
vec3 sky(vec2 px, vec3 starAdd) {
  float hor = max(uHorizon, 1.0);
  float ny = clamp(px.y / hor, 0.0, 1.0);
  vec3 col = vec3(0.0);
  if (uDay < 1.0) {
    float starMask = 1.0 - smoothstep(0.72, 0.98, ny);
    col = mix(N_TOP, N_LOW, smoothstep(0.0, 1.0, ny)) + starAdd * starMask;
  }
  if (uDay > 0.0) {
    float t = 1.0 - ny;
    vec3 day = mix(G_LOW * 0.88, G_MID, smoothstep(0.0, 0.30, t));
    day = mix(day, G_TOP, smoothstep(0.32, 1.0, t));
    float toward = exp(-abs(px.x - uSun.x) / max(uSize.x, 1.0) * 2.4) * (1.0 - smoothstep(0.0, 0.38, t));
    day = mix(day, day * vec3(1.2, 1.02, 0.78) + vec3(0.12, 0.05, 0.0), toward * uGlow);
    float d = length(px - uSun.xy), R = max(uSun.z, 1.0), beyond = max(d - R, 0.0);
    day += vec3(1.0, 0.66, 0.32) * uGlow * (0.6 * exp(-beyond / (R * 1.3)) + 0.2 * exp(-beyond / (R * 6.0)));
    day = mix(day, G_SUN, fill(d - R, uCell * 0.5));
    // In masthead form, calm the golden-hour amber band under the lower-left
    // title and context zone while keeping the warm sunset glow, sun, and
    // Stanford skyline rich on the right.
    if (uCalm > 0.001) {
      float nx = px.x / max(uSize.x, 1.0);
      float calmEnd = mix(0.84, 0.72, smoothstep(420.0, 1024.0, uSize.x));
      float leftZone = 1.0 - smoothstep(calmEnd - 0.34, calmEnd, nx);
      float lowBand = smoothstep(0.28, 0.95, ny);
      day = mix(day, day * vec3(0.34, 0.38, 0.56), uCalm * leftZone * lowBand * 0.92);
    }
    col = uDay >= 1.0 ? day : mix(col, day, uDay);
  }
  float below = smoothstep(hor, hor + 10.0, px.y);
  if (below > 0.0) col = mix(col, GROUND_DARK, below);
  return col;
}

// Faint halftone Stanford skyline silhouette standing on the horizon:
// Main Quad arcade roofline, Memorial Church facade/pediment, and Hoover Tower.
void skyline(vec2 css, inout vec3 col) {
  float alpha = uSkyline.w;
  float sc = uSkyline.z;
  if (alpha <= 0.002 || sc <= 1.0) return;
  vec2 q = vec2((css.x - uSkyline.x) / sc, (uSkyline.y - css.y) / sc);
  if (q.y < -0.02 || q.y > 1.06 || q.x < uSkylineFade.x - 0.1) return;
  float hMask = smoothstep(uSkylineFade.x, uSkylineFade.y, q.x);
  if (hMask <= 0.002) return;
  float aa = 0.5 * uCell / sc;

  // 1. Main Quad arcade roofline along the horizon (wall + subtle overhanging eave).
  float dArcade = max(q.y - 0.215, -q.y);

  // 2. Memorial Church facade & triangular pediment (centered at q.x = +0.18).
  vec2 qc = vec2(q.x - 0.18, q.y);
  float churchBody = sdBox(qc - vec2(0.0, 0.215), vec2(0.30, 0.215));
  float churchGable = sdGable(qc - vec2(0.0, 0.428), 0.325, 0.242);
  float dChurch = min(churchBody, churchGable);

  // 3. Hoover Tower (centered at q.x = -0.52, left of Memorial Church, rising to q.y = 1.0).
  vec2 qh = vec2(q.x + 0.52, q.y);
  float hooverShaft = sdBox(qh - vec2(0.0, 0.32), vec2(0.105, 0.32));
  float hooverBelfry = sdBox(qh - vec2(0.0, 0.71), vec2(0.122, 0.072));
  float hooverCornice = sdBox(qh - vec2(0.0, 0.792), vec2(0.130, 0.014));
  float hooverDome = max(sdEllipse(qh - vec2(0.0, 0.805), vec2(0.086, 0.115)), 0.805 - qh.y);
  float hooverSpire = min(sdBox(qh - vec2(0.0, 0.952), vec2(0.013, 0.034)), sdCircle(qh - vec2(0.0, 0.992), 0.011));
  float dHoover = min(min(hooverShaft, min(hooverBelfry, hooverCornice)), min(hooverDome, hooverSpire));

  float dAll = max(min(dArcade, min(dChurch, dHoover)), -q.y);
  float cov = fill(dAll, aa) * hMask;
  if (cov <= 0.002) return;

  // Subtle architectural openings (fade smoothly on tiny mobile scales to keep dots clean).
  float archMask = 0.0;
  float detailFade = smoothstep(70.0, 140.0, sc);
  if (q.y < 0.14 && abs(qc.x) > 0.31) {
    float ax = mod(q.x + 0.5, 0.095) - 0.0475;
    archMask = fill(sdArch(vec2(ax, q.y), 0.028, 0.115), aa) * detailFade;
  }
  if (abs(qc.x) < 0.28 && q.y < 0.41) {
    vec2 qcw = vec2(abs(qc.x), qc.y);
    float cArch = min(sdArch(qc, 0.068, 0.18), sdArch(qcw - vec2(0.165, 0.0), 0.052, 0.155));
    float cWin = sdArch(qc - vec2(0.0, 0.245), 0.042, 0.135);
    archMask = max(archMask, fill(min(cArch, cWin), aa) * 0.75 * detailFade);
  }
  float belfryOpen = 0.0;
  if (abs(qh.x) < 0.12 && qh.y > 0.65 && qh.y < 0.77) {
    float bo = min(min(sdArch(qh - vec2(-0.062, 0.665), 0.019, 0.088),
                       sdArch(qh - vec2(0.0, 0.665), 0.019, 0.088)),
                   sdArch(qh - vec2(0.062, 0.665), 0.019, 0.088));
    belfryOpen = fill(bo, aa);
  }

  float edgeBand = 1.0 - smoothstep(0.0, max(aa * 2.5, 0.022), -dAll);
  float nightRim = edgeBand * smoothstep(0.16, 0.65, q.y);
  float sunSide = dHoover < dChurch ? qh.x : qc.x;
  float dayRim = edgeBand * (0.45 + 0.55 * smoothstep(-0.15, 0.15, sunSide)) * smoothstep(0.14, 0.55, q.y);

  vec3 silN = mix(SIL_N_BASE, SIL_N_RIM, nightRim * 0.75);
  silN = mix(silN, SIL_N_ARCH, archMask * 0.65);
  silN = mix(silN, SIL_N_BELFRY, belfryOpen * 0.72);

  vec3 silG = mix(SIL_G_BASE, SIL_G_RIM, dayRim * 0.65);
  silG = mix(silG, SIL_G_ARCH, archMask * 0.45);
  silG = mix(silG, SIL_G_ARCH * 0.85, belfryOpen * 0.65);

  float strength = mix(0.84, 0.66, uDay);
  vec3 silCol = uDay <= 0.0 ? silN : uDay >= 1.0 ? silG : mix(silN, silG, uDay);
  col = mix(col, silCol, cov * alpha * strength);
}

vec3 field(vec2 css, vec3 starAdd) {
  vec3 col = sky(css, starAdd);
  skyline(css, col);
  for (int i = 0; i < MAX_PALMS; i++) {
    if (float(i) >= uPalmCount) break;
    vec4 at = uPalmAt[i];
    vec4 id = uPalmId[i];
    uScale = at.z;
    vec2 p = id.xy + vec2(css.x - at.x, at.y - css.y) / at.z;
    vec2 moon = id.xy + vec2(uLights.x - at.x, at.y - uLights.y) / at.z;
    vec2 sun = id.xy + vec2(uLights.z - at.x, at.y - uLights.w) / at.z;
    vec3 before = col;
    palm(p, id, uTime, 0.5 * uCell / at.z, uPalmDepth[i], moon, sun, col);
    col = mix(before, col, at.w);
  }
  return col;
}

void main() {
  vec2 cellId = floor(gl_FragCoord.xy); // column, row (row 0 = top)
  // The homepage's stars (the same hash, so the same dots), held still.
  vec3 starAdd = vec3(0.0);
  if (uDay < 1.0 && hash12(cellId) > 0.9945) {
    float s2 = hash12(cellId + 7.7), s3 = hash12(cellId + 3.1);
    starAdd = STAR * (0.3 + 0.6 * s2) * (0.75 + 0.25 * sin(s3 * 6.2831853));
    // Dim stars inside the masthead text zone so bright specks never sit behind copy.
    if (uCalm > 0.001) {
      vec2 cellCss = (cellId + 0.5) * uCell;
      float nx = cellCss.x / max(uSize.x, 1.0);
      float ny = clamp(cellCss.y / max(uHorizon, 1.0), 0.0, 1.0);
      float calmEnd = mix(0.94, 0.72, smoothstep(420.0, 1024.0, uSize.x));
      float leftZone = 1.0 - smoothstep(calmEnd - 0.30, calmEnd, nx);
      float lowBand = smoothstep(0.24, 0.74, ny);
      starAdd *= 1.0 - uCalm * leftZone * lowBand * 0.85;
    }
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
uniform vec4 uTextCalm;    // widthPx, horizonPx, calmEnd fraction, mastheadCalm (0..1)

void main() {
  vec2 px = vec2(gl_FragCoord.x, uHeight - gl_FragCoord.y);   // top-left origin
  vec2 cell = floor(px / uCellPx);
  vec2 local = (px - (cell + 0.5) * uCellPx) / uCellPx;       // -0.5 .. 0.5
  vec3 c = texture2D(uField, (cell + 0.5) / uGrid).rgb;
  float lum = dot(c, vec3(0.299, 0.587, 0.114));
  c = mix(vec3(lum), c, uMute.x);                             // toward grey
  float tone = (lum + uMute.y) / (1.0 + uMute.z * lum);       // dim dots a little larger, bright ones smaller
  // Dim halftone dots behind the masthead text zone in both day and night so
  // light Schibsted titles and context lines stay well above WCAG AA 4.5:1.
  float textDim = 0.0;
  if (uTextCalm.w > 0.001) {
    float nx = px.x / max(uTextCalm.x, 1.0);
    float ny = clamp(px.y / max(uTextCalm.y, 1.0), 0.0, 1.0);
    float leftZone = 1.0 - smoothstep(uTextCalm.z - 0.30, uTextCalm.z, nx);
    float lowBand = smoothstep(0.24, 0.74, ny);
    textDim = uTextCalm.w * leftZone * lowBand;
  }
  // Dot area follows the tone, as in print halftone; ink keeps the (muted) hue.
  float r = 0.5 * sqrt(clamp(tone * uGain, 0.0, 1.0)) * (1.0 - 0.15 * textDim);
  float aa = 0.75 / uCellPx;
  float a = (1.0 - smoothstep(r - aa, r + aa, length(local))) * smoothstep(0.07, 0.11, r);
  float m = max(max(c.r, c.g), max(c.b, 0.0001));
  vec3 ink = c / m * mix(uInk.x, uInk.y, sqrt(m));
  ink = mix(uBg, ink, 1.0 - 0.45 * textDim);
  gl_FragColor = vec4(mix(uBg, ink, a), 1.0);
}
`;
