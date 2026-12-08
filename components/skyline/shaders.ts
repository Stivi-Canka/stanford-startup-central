// GLSL ES 1.00, so the shaders run in WebGL 1 and WebGL 2 contexts.
//
// Two passes:
// 1. fieldFrag() runs once per halftone dot (a texture of cols x rows). It
//    paints the scene from simple shapes (four samples per dot, so edges stay
//    smooth; one on phones) and writes the colour at that dot, plus a size factor in alpha.
// 2. DRAW_FRAG runs once per screen pixel and draws the round dot of its cell:
//    the dot's area follows the brightness, its ink follows the colour.
//
// The dot grid never moves: animation only changes the size and colour of dots.
// Things that fly (the shooting star, the banner plane, the page sky's gulls) light dots as
// they pass, with soft edges.
//
// uDay blends two scenes on the same dark paper. Night: warm white and pale
// gold on deep navy, soft blue in the shadows, the moon, stars and Hoover's lit
// belfry. Golden hour: a deep blue sky to warm amber, the sun low on the right,
// the stone glowing on its sunlit side and long soft shadows on the other.
// Every material has both looks; distance adds haze and the church stays the
// focal point.
//
// Scene units: the foot of the church is y = 0, y points up, x = 0 is the
// church's centre line. One unit is uScale CSS px.

import { glslBox, SIGN_DOT, SIGN_FOOT, SIGN_INNER, SIGN_PANEL, SIGN_POST, SIGN_SHADOW, SIGN_STEM } from "./sign";

export const VERT = /* glsl */ `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const PRECISION = /* glsl */ `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
`;

/** Shapes and noise shared by the hero and the page sky. */
export const SHARED_GLSL = /* glsl */ `
float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x),
             mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fill(float d, float aa) { return clamp(0.5 - d / aa, 0.0, 1.0); }
float sdBox(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}
float sdCircle(vec2 p, float r) { return length(p) - r; }
float sdSegment(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));
}
float sdEllipse(vec2 p, vec2 ab) { return (length(p / ab) - 1.0) * min(ab.x, ab.y); }

// A gull gliding, seen as an "M" of two bent wings. Dot units, y up; s is the
// wingspan and f the wing position, -1 (down) to 1 (up).
float sdGull(vec2 q, float s, float f) {
  float h = 0.5 * s;
  q.x = abs(q.x);
  vec2 shoulder = vec2(0.06, 0.04) * h;
  vec2 wrist = vec2(0.45 * h, (0.2 + 0.2 * f) * h);
  vec2 tip = vec2(h, (0.02 + 0.5 * f) * h);
  float inner = sdSegment(q, shoulder, wrist) - max(0.11 * h, 0.75);
  float outer = sdSegment(q, wrist, tip) - max(0.05 * h, 0.45);
  float body = sdEllipse(q, vec2(max(0.2 * h, 1.4), max(0.1 * h, 0.8)));
  return min(min(inner, outer), body);
}
const vec3 GULL = vec3(0.025, 0.022, 0.045);   // a dark silhouette against the warm sky

// Golden-hour sky colours, shared with the page sky.
const vec3 G_TOP = vec3(0.03, 0.06, 0.19);
const vec3 G_MID = vec3(0.19, 0.16, 0.3);
const vec3 G_LOW = vec3(0.62, 0.36, 0.15);
const vec3 G_SUN = vec3(1.0, 0.88, 0.62);
// Palms (see PALM_GLSL), and golden hour's silhouettes and rims.
const vec3 PALM = vec3(0.012, 0.018, 0.014);  // near-black green silhouette
const vec3 PALM_RIM = vec3(0.34, 0.39, 0.32); // where the moonlight catches it
const vec3 G_DARK = vec3(0.028, 0.026, 0.055);  // openings and silhouettes
const vec3 G_RIM = vec3(1.0, 0.62, 0.28);
`;

/**
 * The swaying palm, shared by the hero and the page sky. Needs, in the
 * including shader: uScale (CSS px per scene unit), uCell, uGust (age, start x,
 * speed), a pick(night, goldenHour, depth) function and a gMos float. Scene
 * units, y up. moonAt and sunAt are where the light comes from.
 */
export const PALM_GLSL = /* glsl */ `
// A Canary Island date palm in the wind. The frond tips travel a few dots back
// and forth on the palm's own 4-6 s cycle, the top of the trunk leans with them,
// and a passing gust pushes them a little further downwind. The shape is warped,
// never the grid, so dots along the edges just grow and shrink. Night: a dark
// silhouette whose edges catch the moon. Golden hour: a silhouette with a thin
// warm rim on the sun's side.
void palm(vec2 p, vec4 pm, float t, float aa, float depth, vec2 moonAt, vec2 sunAt, inout vec3 col) {
  float size = pm.z, ph = pm.w;
  vec2 base = pm.xy;
  float L = 0.3 * size;

  // Tip travel, peak to peak: about 4 dots on the big palms, 3 on small far ones.
  float amp = 0.5 * mix(3.0, 4.0, smoothstep(40.0, 160.0, L * uScale)) * uCell / uScale;
  float w = 6.2831853 / (4.0 + 2.0 * fract(ph * 7.31));
  float osc = (sin(t * w + ph) + 0.2 * sin(t * w * 2.03 + ph * 2.3)) / 1.2;
  float gust = 0.0;
  if (uGust.x >= 0.0) {
    float tau = uGust.x - (base.x - uGust.y) / uGust.z;
    gust = smoothstep(0.0, 1.0, tau) * (1.0 - smoothstep(1.4, 3.8, tau));
  }
  float tip = amp * (osc * (1.0 + 0.3 * gust) + 0.8 * gust);   // + is downwind (to the right)
  float lean = 0.3 * tip;
  vec2 crown = base + vec2(sign(base.x) * 0.06 * size + lean, 0.95 * size);
  float reach = L * 1.15 + 2.0 * amp;
  if (p.y < base.y || p.y > crown.y + L + amp ||
      p.x < min(base.x, crown.x) - reach || p.x > max(base.x, crown.x) + reach) return;
  vec2 toMoon = normalize(moonAt - crown);
  vec2 toSun = normalize(sunAt - crown);

  float ty = clamp((p.y - base.y) / (crown.y - base.y), 0.0, 1.0);
  float cx = mix(base.x, crown.x, ty * ty);
  float tw = mix(0.03, 0.02, ty) * size;
  float trunk = max(abs(p.x - cx) - tw, p.y - crown.y);
  float side = clamp((p.x - cx) / tw * sign(toMoon.x), -1.0, 1.0);     // -1 shaded side .. 1 lit side
  float sideSun = clamp((p.x - cx) / tw * sign(toSun.x), -1.0, 1.0);
  float rings = 0.85 + 0.15 * sin(p.y * 230.0 / size);
  vec3 bark = pick(mix(PALM, PALM_RIM * 0.7, smoothstep(0.45, 0.95, side) * 0.8) * rings,
                   mix(G_DARK * 0.5, G_RIM * 0.5, smoothstep(0.7, 0.98, sideSun)), depth);
  float barkCover = fill(trunk, aa);
  col = mix(col, bark, barkCover);
  gMos *= 1.0 - barkCover;

  vec2 d = p - crown;
  float r0 = length(d);
  if (r0 > L * 1.1 + 2.0 * amp) return;
  // The fronds carry the rest of the sway, bending more toward their tips.
  d.x -= (tip - lean) * pow(min(r0 / L, 1.0), 1.5);
  float r = length(d);
  float phi = atan(d.y, d.x);
  float flutter = 0.012 * (1.0 + gust);
  float best = 1e5, edgeT = 0.0;
  vec2 normal = vec2(0.0);
  for (int k = 0; k < 18; k++) {
    float fk = float(k);
    float h = hash12(vec2(fk, base.x * 13.0 + size));
    float len = L * (0.72 + 0.32 * h);
    float u = r / len;
    if (u > 1.0) continue;
    float th = fk / 18.0 * 6.2831853 + h * 0.3 + flutter * sin(t * 1.8 + fk * 1.3 + ph);
    float a = th - sign(cos(th)) * (0.55 + 0.4 * sin(th)) * u * u * 1.15;
    float dA = mod(phi - a + 3.1415927, 6.2831853) - 3.1415927;
    float halfW = len * (0.065 * sin(3.1415927 * pow(u, 0.7)) + 0.004);
    halfW *= 0.7 + 0.3 * abs(sin(u * 64.0 + fk));
    float dist = abs(dA) * r - halfW;
    if (dist < best) {
      best = dist;
      // The side of the frond facing the light catches it along the edge.
      edgeT = abs(dA) * r / max(halfW, 1e-4);
      normal = vec2(-sin(a), cos(a)) * sign(dA);
    }
  }
  float rim = smoothstep(0.35, 1.0, edgeT) * max(0.0, dot(normal, toMoon));
  vec3 frond = pick(mix(PALM, PALM_RIM, rim),
                    mix(G_DARK * 0.45, G_RIM, 0.9 * smoothstep(0.62, 1.0, edgeT) * max(0.0, dot(normal, toSun))), depth);
  float cover = fill(best, aa);
  col = mix(col, frond, cover);
  gMos *= 1.0 - cover;
}
`;

export const MAX_PALMS = 16;

/**
 * The field pass. With supersample, four samples per dot keep edges smooth;
 * without (phones, slow devices) one sample per dot is about four times less
 * work, and the edges are only a little less smooth.
 */
export const fieldFrag = (supersample = true) => /* glsl */ `${PRECISION}
#define SAMPLES ${supersample ? 2 : 1}

uniform float uCell;          // dot spacing, CSS px
uniform vec2 uOrigin;         // CSS px from the top left of scene (0, 0)
uniform float uScale;         // CSS px per scene unit
uniform float uTime;          // seconds
uniform vec4 uLayout;         // Hoover x, Dish x, arcade end |x|, church facade width W
uniform vec4 uDepth;          // Hoover scale, Dish scale, foothill height, top of the frame
uniform vec4 uMoon;           // x, y, radius, halo strength
uniform vec4 uShoot;          // shooting star: start x, start y, angle, age (s); age < 0 = none
uniform float uBeam;          // age of the Dish's beam (s); < 0 = none
uniform float uStars;         // star brightness: 1 at rest, fading out as the page scrolls
uniform vec4 uPalms[${MAX_PALMS}];      // base x, base y, size, sway phase (far to near)
uniform float uPalmCount;
uniform float uPalmBack;      // the first uPalmBack palms stand behind the buildings
uniform vec3 uGust;           // a gust crossing left to right: age (s; < 0 = none), start x, speed (units/s)
uniform float uDay;           // 0 = night .. 1 = golden hour
uniform vec4 uSun;            // golden hour: x, y, radius, unused
uniform float uGroundDepth;   // scene units from the foot of the church to the bottom edge
uniform vec4 uPlane;          // banner plane: nose x, y (CSS px), direction (-1: flying left), opacity (0 = none)
uniform vec4 uBanner;         // its banner: left, top (CSS px), width, height (dots)
uniform sampler2D uBannerText;  // the message, one texel per dot (1 = ink)
uniform vec2 uBannerSize;     // texture size, texels
uniform vec4 uSign;           // About sign: its foot's centre as a dot-grid corner (column, row), dots per design pixel (0 = none), glint age (s; < 0 = none)

${SHARED_GLSL}

// Night
const vec3 MOON = vec3(0.98, 0.95, 0.86);
const vec3 STONE = vec3(0.62, 0.55, 0.42);    // warm white-gold sandstone
const vec3 SHADOW = vec3(0.1, 0.13, 0.23);    // soft blue
const vec3 MOSAIC = vec3(1.0, 0.8, 0.34);     // warm, bright gold
const vec3 BELFRY = vec3(0.95, 0.76, 0.42);
const vec3 TERRA = vec3(0.42, 0.25, 0.19);    // muted terracotta
// Golden hour (sky colours are in SHARED_GLSL)
const vec3 G_LIT = vec3(0.96, 0.62, 0.3);       // sunlit stone
const vec3 G_SHADE = vec3(0.1, 0.095, 0.19);
const vec3 G_LIFT = vec3(0.075, 0.058, 0.11);   // the deepest shade lifted a little, with a hint of violet
const vec3 G_ROOF = vec3(0.7, 0.3, 0.14);
const vec3 G_HAZE = vec3(0.26, 0.17, 0.16);
const vec3 G_GOLD = vec3(1.0, 0.8, 0.3);        // the mosaic: a brighter, yellower gold than the stone
const vec3 PLANE_RED = vec3(0.95, 0.16, 0.11);
const vec3 BANNER_CLOTH = vec3(0.96, 0.92, 0.84);
const vec3 BANNER_INK = vec3(0.32, 0.03, 0.03);

float gMos;      // how much of the current sample is mosaic, for its tesserae (see main)
vec2 gP;         // the current sample
vec2 gSunDir;    // where the sunlight comes from

float sdArch(vec2 p, float w, float h) {
  float body = sdBox(p - vec2(0.0, (h - w) * 0.5), vec2(w, (h - w) * 0.5));
  return min(body, sdCircle(p - vec2(0.0, h - w), w));
}
float sdGable(vec2 p, float halfBase, float height) {
  vec2 n = normalize(vec2(height, halfBase));
  return max(dot(vec2(abs(p.x), p.y) - vec2(halfBase, 0.0), n), -p.y);
}
vec2 rot(vec2 v, float a) { float c = cos(a), s = sin(a); return vec2(c * v.x - s * v.y, s * v.x + c * v.y); }
// Soft shade cast by a ledge at height y0 onto the wall below it, w deep.
float under(float y, float y0, float w) { float s = (y0 - y) / w; return step(0.0, s) * (1.0 - smoothstep(0.25, 1.0, s)); }

// Night stone lit at strength f: warm white-gold where lit, soft blue in the shadows.
vec3 lit(float f) { return mix(SHADOW, STONE, smoothstep(0.2, 0.95, f)) * (0.45 + 0.6 * f); }

// Golden-hour haze: depth 0 is the church, 1 the far hills.
vec3 air(vec3 c, float depth) { return mix(c, G_HAZE * (0.6 + 0.7 * exp(-abs(gP.x - uSun.x) * 3.0)), 0.5 * depth); }
// A material by night (n) or golden hour (g), blended by uDay.
vec3 pick(vec3 n, vec3 g, float depth) {
  if (uDay <= 0.0) return n;
  vec3 d = air(g, depth);
  return uDay >= 1.0 ? d : mix(n, d, uDay);
}
// Sandstone. n: the night colour. g: golden light from the right, 0 = shade .. 1 = lit.
vec3 stone(vec3 n, float g, float depth) {
  float tx = noise(gP * 70.0) - 0.5;   // a little texture, so no two dots match
  g = clamp(g, 0.0, 1.0);
  vec3 day = mix(G_SHADE, G_LIT * 0.8, smoothstep(0.0, 1.0, g)) * (0.62 + 0.38 * g) * (1.0 + 0.16 * tx)
           + G_LIFT * (1.0 - smoothstep(0.0, 0.45, g));
  return pick(n, day, depth);
}
// Red tile, lit like the stone.
vec3 roof(vec3 n, float g, float depth) {
  g = clamp(g, 0.0, 1.0);
  return pick(n, mix(G_SHADE * 1.1, G_ROOF, smoothstep(0.0, 1.0, g)) * (0.5 + 0.55 * g)
                 + G_LIFT * 0.7 * (1.0 - smoothstep(0.0, 0.45, g)), depth);
}
// Openings in shade: v = 0 deepest .. 1 their lighter edge. Little haze, so
// they stay darker than the shaded wall around them.
vec3 opening(vec3 n, float v, float depth) { return pick(n, G_DARK * (0.7 + 0.8 * v), depth * 0.4); }

float ridge(float x) {
  return uDepth.z + 0.022 * sin(x * 2.6 + 0.9) + 0.012 * sin(x * 6.3 + 2.1)
       + 0.05 * exp(-pow((x - uLayout.y) * 3.0, 2.0));
}

// The golden-hour sky: warm amber along the horizon (just above the roofs and
// hills), dusky blue, deep blue at the top; warmer on the sun's side.
vec3 daySky(vec2 p, float aa) {
  float d = length(p - uSun.xy), R = uSun.z, beyond = max(d - R, 0.0);
  float tv = clamp((p.y - 0.1) / max(uDepth.w - 0.1, 0.1), 0.0, 1.0);
  vec3 c = mix(G_LOW, G_MID, smoothstep(0.0, 0.5, tv));
  c = mix(c, G_TOP, smoothstep(0.35, 1.0, tv));
  float toward = exp(-abs(p.x - uSun.x) * 2.4) * (1.0 - smoothstep(0.0, 0.6, tv));
  c = mix(c, c * vec3(1.2, 1.02, 0.78) + vec3(0.12, 0.05, 0.0), toward);
  c += vec3(1.0, 0.66, 0.32) * (0.6 * exp(-beyond / (R * 1.3)) + 0.2 * exp(-beyond / (R * 6.0)));
  return mix(c, G_SUN, fill(d - R, aa));
}

${PALM_GLSL}

// The banner plane: a small red high-wing propeller plane, nose to +x. Dot units, y up.
void plane(vec2 q, inout vec3 col, float a) {
  float body = min(sdSegment(q, vec2(-6.5, 0.0), vec2(4.5, 0.2)) - 1.15, sdCircle(q - vec2(5.0, 0.15), 1.3));
  float tail = min(sdSegment(q, vec2(-6.2, 0.6), vec2(-7.6, 3.2)) - 0.75, sdSegment(q, vec2(-7.8, 0.4), vec2(-4.8, 0.4)) - 0.45);
  float wing = sdSegment(q, vec2(-1.6, 1.9), vec2(2.8, 1.9)) - 0.6;
  float gear = min(sdSegment(q, vec2(0.0, 0.0), vec2(0.8, 1.8)) - 0.3, sdCircle(q - vec2(1.2, -1.9), 0.65));
  float window = sdBox(q - vec2(2.1, 0.6), vec2(1.1, 0.45));
  float prop = sdSegment(q, vec2(6.5, -2.3), vec2(6.5, 2.5)) - 0.35;
  col = mix(col, vec3(0.5, 0.48, 0.45), 0.55 * fill(prop, 0.6) * a);   // a spinning blur
  col = mix(col, PLANE_RED, fill(min(body, tail), 0.6) * a);
  col = mix(col, PLANE_RED * 0.82, fill(wing, 0.6) * a);
  col = mix(col, vec3(0.08, 0.07, 0.08), fill(gear, 0.6) * a);
  col = mix(col, vec3(0.06, 0.05, 0.08), fill(window, 0.6) * a);
}

// The About sign's parts (sign.ts), in design pixels: x0, y0, x1, y1.
const vec4 SIGN_FOOT = ${glslBox(SIGN_FOOT)};
const vec4 SIGN_POST = ${glslBox(SIGN_POST)};
const vec4 SIGN_PANEL = ${glslBox(SIGN_PANEL)};
const vec4 SIGN_INNER = ${glslBox(SIGN_INNER)};
const vec4 SIGN_STEM = ${glslBox(SIGN_STEM)};
const vec4 SIGN_DOT = ${glslBox(SIGN_DOT)};
const vec4 SIGN_SHADOW = ${glslBox(SIGN_SHADOW)};
const vec3 SIGN_GLINT = vec3(1.0, 0.86, 0.5);   // the mosaic's gold, brightened
// 1 inside the box (x0, y0, x1, y1). The sign's edges fall between dots, so no smoothing.
float inBox(vec2 q, vec4 r) { return step(r.x, q.x) * step(q.x, r.z) * step(r.y, q.y) * step(q.y, r.w); }
float sdRect(vec2 q, vec4 r) { return sdBox(q - (r.xy + r.zw) * 0.5, (r.zw - r.xy) * 0.5); }

// The About sign: a campus wayfinding sign on the paving in front of the right
// arcade, drawn on the dot grid itself (uSign.z dots per design pixel) so its
// edges and its "i" stay crisp. A slim post and a dark panel in a sandstone
// frame, with a pale "i". Night: the frame and post catch the floodlight.
// Golden hour: backlit, a warm rim down the sunny side and a short shadow on
// the paving. Now and then the "i" glints: its dots brighten to gold for a
// moment, with a faint glow on the panel around it.
void aboutSign(vec2 p, inout vec3 col) {
  if (uSign.z <= 0.0) return;
  vec2 css = vec2(uOrigin.x + p.x * uScale, uOrigin.y - p.y * uScale);
  vec2 q = vec2(css.x / uCell - uSign.x, uSign.y - css.y / uCell) / uSign.z;   // design pixels
  if (q.x < SIGN_SHADOW.x || q.x > SIGN_PANEL.z || q.y < SIGN_SHADOW.y || q.y > SIGN_PANEL.w) return;
  if (q.y < 0.0) {
    if (uDay > 0.0) {
      float sh = inBox(q, SIGN_SHADOW) * smoothstep(SIGN_SHADOW.x, SIGN_SHADOW.z, q.x);
      col = pick(col, col * (1.0 - 0.5 * sh), 0.0);
    }
    return;
  }
  if (max(max(inBox(q, SIGN_FOOT), inBox(q, SIGN_POST)), inBox(q, SIGN_PANEL)) <= 0.0) return;
  float glint = uSign.w < 0.0 ? 0.0 : smoothstep(0.0, 0.4, uSign.w) * (1.0 - smoothstep(0.5, 1.2, uSign.w));
  vec3 n, g;
  if (inBox(q, SIGN_PANEL) > 0.0) {
    if (inBox(q, SIGN_INNER) <= 0.0) {
      // The frame: its right side catches the sun, its top a little.
      n = lit(0.62);
      g = mix(mix(vec3(0.15, 0.1, 0.1), G_RIM * 0.42, step(SIGN_INNER.w, q.y)), G_RIM * 0.72, step(SIGN_INNER.z, q.x));
    } else if (max(inBox(q, SIGN_STEM), inBox(q, SIGN_DOT)) > 0.0) {
      n = mix(vec3(0.52, 0.49, 0.42), SIGN_GLINT, glint);
      g = mix(vec3(0.62, 0.54, 0.42), SIGN_GLINT, glint);
    } else {
      float near = glint * (1.0 - smoothstep(0.0, 1.6, min(sdRect(q, SIGN_STEM), sdRect(q, SIGN_DOT))));
      vec3 halo = vec3(0.55, 0.4, 0.16) * 0.22 * near;
      n = vec3(0.022, 0.027, 0.048) + halo;
      g = G_DARK * 0.7 + halo;
    }
  } else {
    // The post and its foot: lit from the front at night; by day a silhouette with a warm rim on the right.
    n = lit(0.48);
    g = mix(G_DARK * 1.1, G_RIM * 0.5, step(0.0, q.x));
  }
  col = pick(n, g, 0.1);
  gMos = 0.0;
}

vec3 scene(vec2 p, vec3 starAdd, float aa, float t) {
  gMos = 0.0;
  gP = p;
  vec3 col = vec3(0.0);
  if (uDay < 1.0) {
    // Deep navy sky, a little lighter low down.
    float hy = max(p.y, 0.0);
    col = mix(vec3(0.07, 0.09, 0.17), vec3(0.02, 0.03, 0.07), smoothstep(0.0, 1.0, hy));
    col += starAdd;

    // A shooting star: quick, with a fading tail. The one thing that glides.
    if (uShoot.w >= 0.0) {
      vec2 dir = vec2(cos(uShoot.z), sin(uShoot.z));
      vec2 rel = p - (uShoot.xy + dir * 1.1 * uShoot.w);
      float behind = -dot(rel, dir);
      float perp = abs(dot(rel, vec2(-dir.y, dir.x)));
      float life = smoothstep(0.0, 0.08, uShoot.w) * (1.0 - smoothstep(0.5, 0.85, uShoot.w));
      float tail = step(0.0, behind) * (1.0 - smoothstep(0.0, 0.18, behind));
      col += vec3(0.9, 0.92, 0.98) * 1.3 * uStars * life * tail * tail * (1.0 - smoothstep(0.001, 0.0035, perp));
    }

    // The full moon with a soft halo.
    vec2 dm = p - uMoon.xy;
    float rm = length(dm), R = uMoon.z;
    float beyond = max(rm - R, 0.0);
    col += vec3(0.72, 0.74, 0.74) * uMoon.w * (0.2 * exp(-beyond / (R * 0.9)) + 0.1 * exp(-beyond / (R * 3.5)));
    float maria = smoothstep(0.52, 0.72, noise(dm / R * 2.4 + 3.0));
    vec3 disc = MOON * (0.96 - 0.14 * maria) * (1.0 - 0.12 * pow(rm / R, 4.0));
    col = mix(col, disc, fill(rm - R, aa));
  }
  if (uDay > 0.0) col = uDay >= 1.0 ? daySky(p, aa) : mix(col, daySky(p, aa), uDay);

  // Foothills far back, with the Dish small on its hill.
  float dh = p.y - ridge(p.x);
  float crest = smoothstep(-0.008, 0.0, dh);
  col = mix(col, pick(vec3(0.018, 0.024, 0.046) + vec3(0.1, 0.11, 0.14) * crest,           // dark hills, moonlit crest
                      mix(vec3(0.04, 0.035, 0.08), vec3(0.15, 0.09, 0.11), smoothstep(-0.08, 0.0, dh))
                        + G_RIM * 0.3 * crest * exp(-abs(p.x - uSun.x) * 5.0), 0.9), fill(dh, aa));
  {
    float k = uDepth.y;
    vec2 q = (p - vec2(uLayout.y, ridge(uLayout.y) - 0.003)) / k;
    float a2 = aa / k;
    // By day it's a small dark silhouette beside the sun's glow.
    float legs = min(sdSegment(q, vec2(-0.042, 0.0), vec2(-0.004, 0.088)),
                     sdSegment(q, vec2(0.042, 0.0), vec2(0.004, 0.088))) - 0.0065;
    legs = min(legs, sdBox(q - vec2(0.0, 0.05), vec2(0.006, 0.05)));
    col = mix(col, pick(vec3(0.26, 0.28, 0.33), G_DARK * 0.9, 0.22), fill(legs, a2));
    float tilt = 0.45;
    vec2 c = vec2(-0.004, 0.106);
    vec2 dd = rot(q - c, -tilt);
    col = mix(col, pick(SHADOW * 1.4, G_DARK * 0.8, 0.22), fill(max(sdEllipse(dd, vec2(0.095, 0.058)), dd.y), a2));
    col = mix(col, pick(vec3(0.52, 0.54, 0.57), G_DARK * 1.1, 0.22), fill(sdEllipse(dd, vec2(0.095, 0.03)), a2));
    vec2 focus = c + rot(vec2(0.0, 0.075), tilt);
    float struts = min(min(sdSegment(q, c + rot(vec2(-0.09, 0.0), tilt), focus),
                           sdSegment(q, c + rot(vec2(0.09, 0.0), tilt), focus)),
                       sdSegment(q, c, focus)) - 0.0035;
    col = mix(col, pick(vec3(0.44, 0.46, 0.5), G_DARK * 0.9, 0.22), fill(min(struts, sdCircle(q - focus, 0.007)), a2));
    // Now and then, at night, the Dish sends a faint beam of dots up into the sky.
    if (uBeam >= 0.0 && uDay < 1.0) {
      vec2 axis = rot(vec2(0.0, 1.0), tilt);
      vec2 rel = q - focus;
      float s = dot(rel, axis);
      float perp = abs(dot(rel, vec2(-axis.y, axis.x)));
      float width = 0.006 + s * 0.05;
      float env = smoothstep(0.0, 0.8, uBeam) * (1.0 - smoothstep(3.5, 5.5, uBeam)) * (1.0 - uDay);
      float beam = step(0.0, s) * (1.0 - smoothstep(0.8, 1.6, s)) * (1.0 - smoothstep(width * 0.5, width, perp));
      col += vec3(0.55, 0.62, 0.75) * 0.28 * env * beam * (0.55 + 0.45 * sin(s * 30.0 - uBeam * 6.0));
    }
  }

  // Palms behind the buildings.
  for (int i = 0; i < ${MAX_PALMS}; i++) {
    if (float(i) >= uPalmBack) break;
    palm(p, uPalms[i], t, aa, 0.65, uMoon.xy, uSun.xy, col);
  }

  // Hoover Tower: smaller dome, farther back. Night: lit from the moon's side,
  // soft blue on the other, the belfry glowing. Golden hour: lights off, the
  // right face and dome catching the sun, the church's long shadow fading up the shaft.
  {
    float hs = uDepth.x;
    vec2 q = (p - vec2(uLayout.x, 0.0)) / hs;
    float a2 = aa / hs;
    if (abs(q.x) < 0.2 && q.y < 0.62) {
      float side = 1.0 - smoothstep(-0.09, 0.09, q.x);
      float f = 0.5 + 0.35 * side + 0.15 * (1.0 - smoothstep(0.0, 0.4, q.y));
      float right = smoothstep(-0.1, 0.1, q.x);
      float g = mix(0.08, 0.75, smoothstep(0.0, 0.38, q.y)) * (0.45 + 0.55 * right);
      g = max(g, smoothstep(0.035, 0.075, q.x) * mix(0.3, 1.0, smoothstep(0.05, 0.3, q.y)));
      float panels = smoothstep(0.25, 0.35, abs(fract((q.x + 0.09) / 0.18 * 5.0) - 0.5));
      float slits = step(0.72, fract(q.y * 38.0)) * step(abs(q.x), 0.066) * step(0.06, q.y) * (1.0 - panels);
      float ledge = 1.0 - 0.45 * under(q.y, 0.378, 0.02);
      vec3 shaft = stone(lit(f * mix(0.85, 1.0, panels)) * (1.0 - 0.4 * slits), g * mix(0.8, 1.0, panels) * ledge, 0.35);
      if (uDay > 0.0) shaft = mix(shaft, opening(shaft, 0.4, 0.35), 0.7 * slits);
      col = mix(col, shaft, fill(sdBox(q - vec2(0.0, 0.19), vec2(0.09, 0.19)), a2));
      float belfry = min(sdBox(q - vec2(0.0, 0.386), vec2(0.102, 0.008)), sdBox(q - vec2(0.0, 0.432), vec2(0.097, 0.044)));
      col = mix(col, stone(lit(f + 0.15), g + 0.05 - 0.4 * under(q.y, 0.475, 0.014), 0.35), fill(belfry, a2));
      float openings = min(min(sdArch(q - vec2(-0.058, 0.398), 0.017, 0.07), sdArch(q - vec2(0.0, 0.398), 0.017, 0.07)),
                           sdArch(q - vec2(0.058, 0.398), 0.017, 0.07));
      // The belfry's lights: on at night, off by day, fading at dusk and dawn.
      col = mix(col, opening(BELFRY * 0.9, 1.0 - smoothstep(0.41, 0.46, q.y), 0.5), fill(openings, a2));
      col = mix(col, stone(lit(f + 0.2), g + 0.1, 0.5), fill(sdBox(q - vec2(0.0, 0.483), vec2(0.104, 0.008)), a2));
      float dome = max(sdEllipse(q - vec2(0.0, 0.49), vec2(0.07, 0.068)), 0.49 - q.y);
      vec2 dq = (q - vec2(0.0, 0.49)) / vec2(0.07, 0.068);
      vec2 light = normalize(uSun.xy - vec2(uLayout.x, 0.36));
      float onDome = max(0.0, dot(vec3(dq, sqrt(max(0.0, 1.0 - dot(dq, dq)))), normalize(vec3(light, 0.6))));
      col = mix(col, roof(TERRA * (0.75 + 0.6 * side), 0.2 + 0.9 * onDome, 0.5), fill(dome, a2));
      float lantern = min(sdBox(q - vec2(0.0, 0.574), vec2(0.009, 0.016)), sdCircle(q - vec2(0.0, 0.598), 0.0065));
      col = mix(col, stone(lit(f), g + 0.1, 0.5), fill(lantern, a2));
    }
    // At night the lit belfry's soft gold glow, pulsing gently.
    if (uDay < 1.0) col += BELFRY * 0.09 * (1.0 - uDay) * (0.82 + 0.18 * sin(t * 0.9)) * exp(-length((q - vec2(0.0, 0.43)) * vec2(1.0, 0.8)) * 8.0);
  }

  // Main Quad arcades across the width. Night: dimming away from the church.
  // Golden hour: hazier away from it, with shade under the roof's overhang; the
  // right arcade glows and the church's long shadow covers the left.
  {
    vec2 qa = vec2(abs(p.x), p.y);
    float x0 = uLayout.w * 0.5 - 0.004, x1 = uLayout.z;
    float f = (0.78 - 0.45 * smoothstep(x0, x0 + 0.8, qa.x)) * (0.85 + 0.25 * (1.0 - smoothstep(0.0, 0.15, qa.y)));
    float depthA = 0.2 + 0.4 * smoothstep(x0, x0 + 0.7, qa.x);
    float eave = 1.0 - 0.55 * under(qa.y, 0.12, 0.022);
    float g = (p.x > 0.0 ? 0.78 - 0.1 * smoothstep(x0, x0 + 0.6, qa.x) : 0.07 + 0.1 * smoothstep(-0.45, -0.85, p.x)) * eave;
    float body = sdBox(qa - vec2((x0 + x1) * 0.5, 0.06), vec2((x1 - x0) * 0.5, 0.06));
    col = mix(col, stone(lit(f), g, depthA), fill(body, aa));
    float roofD = sdBox(qa - vec2((x0 + x1) * 0.5, 0.135), vec2((x1 - x0) * 0.5 + 0.004, 0.015));
    float slope = smoothstep(0.122, 0.145, qa.y);
    col = mix(col, roof(TERRA * (0.45 + 0.5 * f), g / max(eave, 0.01) * mix(0.7, 1.0, slope), depthA), fill(roofD, aa));
    float ax = mod(qa.x - x0, 0.048) - 0.024;
    float arch = max(sdArch(vec2(ax, qa.y), 0.017, 0.082), body);
    float doorA = fill(sdBox(vec2(ax, qa.y - 0.028), vec2(0.007, 0.028)), aa);
    vec3 inside = SHADOW * mix(0.4, 0.75, smoothstep(0.008, 0.016, abs(ax))) * (0.6 + 0.5 * f);
    inside = mix(inside, SHADOW * 0.2, doorA);
    // By day a faint back wall inside each arch: warm on the sunlit side, dim
    // violet in the church's shadow, the inner doorway a little darker.
    vec3 back = (p.x > 0.0 ? vec3(0.17, 0.1, 0.08) : vec3(0.04, 0.032, 0.062)) * (0.85 + 0.3 * (1.0 - smoothstep(0.0, 0.08, qa.y)));
    col = mix(col, pick(inside, mix(back, back * 0.45, doorA), depthA * 0.4), fill(arch, aa));
  }

  // Memorial Church in facade units (width 1, base y = 0): arch zone to 0.37,
  // window zone to 0.69, gable to 1.06. Night: floodlit from below, brightest at
  // the bottom and centre, falling to soft blue toward the gable's edges. Golden
  // hour: warm light raking in from the right, with long soft shadows thrown to
  // the left of the right pier and of the window's surround.
  {
    float W = uLayout.w;
    vec2 u = p / W;
    vec2 uw = vec2(abs(u.x), u.y);
    float ua = aa / W;
    if (uw.x < 0.56 && u.y < 1.1) {
      float flood = (0.4 + 0.75 * (1.0 - smoothstep(0.0, 1.1, u.y))) * (1.0 - 0.4 * uw.x * uw.x * 4.0);
      float ledges = (1.0 - 0.4 * under(u.y, 0.368, 0.03) * step(uw.x, 0.5)) * (1.0 - 0.35 * under(u.y, 0.687, 0.03) * step(uw.x, 0.333));
      float rake = 0.45 + 0.5 * smoothstep(-0.5, 0.5, u.x);
      float pierThrow = smoothstep(0.2, 0.44, u.x) * (1.0 - smoothstep(0.442, 0.452, u.x));
      float surroundThrow = smoothstep(-0.3, -0.1, u.x) * (1.0 - smoothstep(-0.102, -0.094, u.x)) * smoothstep(0.4, 0.43, u.y) * (1.0 - smoothstep(0.66, 0.69, u.y));
      float g = rake * (1.0 - 0.6 * pierThrow) * (1.0 - 0.5 * surroundThrow) * mix(1.0, ledges, 0.6);
      float body = sdBox(u - vec2(0.0, 0.345), vec2(0.5, 0.345));
      col = mix(col, stone(lit(flood * (0.82 + 0.18 * smoothstep(0.0, 0.06, -body))), g, 0.0), fill(body, ua));
      float gPier = mix(0.4, 1.0, smoothstep(-0.02, 0.02, u.x - sign(u.x) * 0.474)) * (u.x > 0.0 ? 1.0 : 0.72);
      col = mix(col, stone(lit(flood * 1.08), gPier, 0.0), fill(sdBox(uw - vec2(0.474, 0.35), vec2(0.028, 0.35)), ua));
      float gable = sdGable(u - vec2(0.0, 0.685), 0.53, 0.375);
      float underCornice = 1.0 - smoothstep(0.022, 0.045, -gable);
      col = mix(col, stone(lit(flood * 0.95), rake * (1.0 - 0.4 * underCornice), 0.0), fill(gable, ua));
      // The cornice: the slope facing the sun is lit, the other in partial shade.
      float slope = smoothstep(-0.03, 0.03, u.x * sign(gSunDir.x));
      col = mix(col, stone(lit(flood * 1.25), mix(0.35, 1.0, slope), 0.0), fill(max(gable, -gable - 0.022), ua));

      // The mosaic over the gable and the window zone's sides: gold tesserae,
      // warmer and brighter than the stone, in broad patches. The dot pass gives
      // each dot its own size and runs the shimmer and glints (see main).
      float mz = min(sdGable(u - vec2(0.0, 0.71), 0.46, 0.325), sdBox(uw - vec2(0.392, 0.5625), vec2(0.055, 0.1525)));
      if (mz < ua) {
        float tex = 0.82 + 0.2 * noise(u * 14.0) + 0.12 * noise(u * 41.0 + 7.0);
        float patches = 0.6 * smoothstep(0.55, 0.8, noise(u * 9.0 + 3.0));
        vec3 gold = MOSAIC * tex * (0.62 + 0.4 * flood);
        gold = mix(gold, gold * vec3(0.95, 0.78, 0.6), patches);
        vec3 goldG = G_GOLD * tex * (0.76 + 0.28 * smoothstep(-0.5, 0.5, u.x)) * (1.0 - 0.22 * pierThrow);
        goldG = mix(goldG, goldG * vec3(0.9, 0.7, 0.55), patches);
        float m = fill(mz, ua);
        col = mix(col, pick(gold, goldG, 0.0), m);
        gMos = m;
      }
      float band = fill(sdBox(u - vec2(0.0, 0.698), vec2(0.333, 0.011)), ua);
      col = mix(col, stone(lit(flood * 1.2), rake + 0.08, 0.0), band);
      gMos *= 1.0 - band;

      // Window zone: the round-arched stained-glass window under its carved band,
      // three narrow windows each side. Night: amber light with darker leading.
      // Golden hour: every pane the same dim dark glass, with frames about one
      // dot wide and a little lighter, so the grid stays visible (the night's
      // fine leading is narrower than a dot): four lights with crossbars in the
      // big window, crossbars in the narrow ones.
      col = mix(col, stone(lit(flood * 1.15), rake * (1.0 - 0.6 * pierThrow) + 0.05, 0.0), fill(sdArch(u - vec2(0.0, 0.415), 0.1, 0.265), ua));
      vec2 pane = floor(u * vec2(48.0, 36.0));
      vec2 pf = fract(u * vec2(48.0, 36.0));
      vec3 glassCol = vec3(0.74, 0.52, 0.24) * (0.6 + 0.4 * hash12(pane)) * (1.0 - 0.7 * step(0.82, max(pf.x, pf.y)));
      float dotF = uCell / (uScale * W);
      vec2 cellBig = abs(fract(vec2(u.x / 0.036, (u.y - 0.43) / 0.047) + 0.5) - 0.5) * vec2(0.036, 0.047);
      float frameBig = 1.0 - smoothstep(0.4 * dotF, 0.7 * dotF, min(cellBig.x, cellBig.y));
      float frameNarrow = 1.0 - smoothstep(0.4 * dotF, 0.7 * dotF, abs(fract((u.y - 0.44) / 0.047 + 0.5) - 0.5) * 0.047);
      vec3 PANE = vec3(0.045, 0.04, 0.075), FRAME = vec3(0.2, 0.12, 0.085);
      col = mix(col, pick(glassCol * 0.6, mix(PANE, FRAME, frameBig), 0.0), fill(sdArch(u - vec2(0.0, 0.43), 0.072, 0.235), ua));
      float narrow = 1e5;
      for (int i = 0; i < 3; i++) narrow = min(narrow, sdArch(uw - vec2(0.15 + float(i) * 0.062, 0.44), 0.02, 0.185));
      col = mix(col, pick(glassCol * 0.45, mix(PANE, FRAME, frameNarrow), 0.0), fill(narrow, ua));
      float ridges = step(0.62, fract(u.x * 55.0));
      col = mix(col, stone(lit(flood * (1.15 - 0.25 * ridges)), (rake + 0.05) * (1.0 - 0.3 * ridges) * (1.0 - 0.5 * pierThrow), 0.0),
                fill(sdBox(u - vec2(0.0, 0.385), vec2(0.5, 0.017)), ua));

      // Arch zone: three deep arches with heavy piers, reveals in shade, and
      // wooden doors. Golden hour: the jamb facing the sun catches its light;
      // the doors are deep, dim warm brown, two leaves of recessed panels each
      // under a darker arched head, the middle door the largest.
      float reveal = min(sdArch(u, 0.14, 0.345), sdArch(uw - vec2(0.322, 0.0), 0.112, 0.302));
      float archX = (u.x - (uw.x < 0.21 ? 0.0 : sign(u.x) * 0.322)) * sign(gSunDir.x);
      float jamb = (1.0 - smoothstep(-0.096, -0.088, archX)) * (1.0 - smoothstep(0.2, 0.26, u.y));
      col = mix(col, stone(SHADOW * (0.8 + 0.4 * flood), mix(0.04, 0.85, jamb), 0.0), fill(reveal, ua));
      float door = min(sdArch(u, 0.118, 0.318), sdArch(uw - vec2(0.322, 0.0), 0.092, 0.278));
      float dx = uw.x < 0.21 ? u.x : uw.x - 0.322;
      float planks = 0.82 + 0.18 * step(0.25, fract(dx * 70.0)) - 0.35 * (1.0 - step(0.006, abs(dx)));
      float head = step(uw.x < 0.21 ? 0.2 : 0.186, u.y);
      float leaf = abs(dx) / (uw.x < 0.21 ? 0.118 : 0.092);
      float ly = fract(u.y / (uw.x < 0.21 ? 0.2 : 0.186) * 3.0);
      float lx = fract(leaf * 2.0);
      float panel = step(0.2, lx) * step(lx, 0.8) * step(0.14, ly) * step(ly, 0.86) * (1.0 - head);
      vec3 wood = mix(vec3(0.28, 0.16, 0.09), vec3(0.115, 0.063, 0.04), panel);
      wood = mix(wood, vec3(0.08, 0.045, 0.03), 1.0 - step(0.035, leaf));                 // the seam between leaves
      wood = mix(wood, vec3(0.13, 0.075, 0.048), head) * mix(1.0, 0.82, smoothstep(0.12, 0.3, u.y));
      col = mix(col, pick(vec3(0.2, 0.13, 0.08) * planks * mix(1.0, 0.5, head), wood, 0.0), fill(door, ua));
    }
  }

  // The paving. Night: a short strip that fades quickly into darkness. Golden
  // hour: in shade, warm near the foot of the sunlit side, fading into the dark.
  {
    float depth = -p.y;
    if (depth > -aa) {
      vec3 ground = vec3(0.09, 0.08, 0.085) * exp(-depth * 14.0) * (0.88 + 0.24 * noise(p * 60.0));
      if (uDay > 0.0) {
        float gt = clamp(depth / uGroundDepth, 0.0, 1.0);
        float foot = 1.0 - smoothstep(0.0, 0.014, depth);
        vec3 groundG = (vec3(0.07, 0.05, 0.065) + vec3(0.42, 0.24, 0.1) * smoothstep(-0.1, 0.5, p.x) * exp(-depth * 22.0))
                       * exp(-gt * 2.6) * (0.85 + 0.3 * noise(p * vec2(30.0, 80.0))) * (1.0 - 0.5 * foot);
        ground = pick(ground, groundG, 0.0);
      }
      col = mix(col, ground, fill(p.y, aa));
    }
  }

  // The About sign, standing on the paving.
  aboutSign(p, col);

  // Palms in front, far to near; the big ones nearest.
  for (int i = 0; i < ${MAX_PALMS}; i++) {
    float fi = float(i);
    if (fi < uPalmBack) continue;
    if (fi >= uPalmCount) break;
    palm(p, uPalms[i], t, aa, 0.25 * (1.0 - smoothstep(0.25, 0.55, uPalms[i].z)), uMoon.xy, uSun.xy, col);
  }

  // By day, now and then the banner plane, in front of everything. Its position
  // is in CSS px; its shape in dots.
  if (uDay > 0.0) {
    vec2 css = vec2(uOrigin.x + p.x * uScale, uOrigin.y - p.y * uScale);
    if (uPlane.w > 0.0) {
      float a = uPlane.w * uDay;
      vec2 q = vec2((css.x - uPlane.x) * uPlane.z, uPlane.y - css.y) / uCell;
      // The tow rope, sagging a little between the tail and the banner (18 dots behind the nose).
      float rope = min(sdSegment(q, vec2(-10.3, 0.5), vec2(-14.2, -0.9)), sdSegment(q, vec2(-14.2, -0.9), vec2(-18.0, -0.5))) - 0.3;
      col = mix(col, vec3(0.55, 0.5, 0.45), 0.7 * fill(rope, 0.6) * a);
      plane(q / 1.35, col, a);
    }
  }
  return col;
}

void main() {
  gSunDir = normalize(uSun.xy - vec2(0.0, 0.12));
  vec2 cellId = floor(gl_FragCoord.xy);
  float aa = 0.5 * uCell / uScale;
  vec2 centre = (cellId + 0.5) * uCell;
  vec2 pc = vec2(centre.x - uOrigin.x, uOrigin.y - centre.y) / uScale;
  // Stars at night: one dot each, fewer near the moon and low down.
  vec3 starAdd = vec3(0.0);
  float s = hash12(cellId);
  if (s > 0.9945 && uDay < 1.0) {
    float s2 = hash12(cellId + 7.7), s3 = hash12(cellId + 3.1);
    float twinkle = 0.6 + 0.4 * sin(uTime * (0.5 + 1.5 * s2) + s3 * 6.2831853);
    float away = smoothstep(uMoon.z * 2.5, uMoon.z * 7.0, length(pc - uMoon.xy));
    starAdd = vec3(0.8, 0.84, 0.95) * (0.3 + 0.6 * s2) * twinkle * away * smoothstep(0.3, 0.5, pc.y) * uStars;
  }
  vec3 sum = vec3(0.0);
  float mos = 0.0;
  for (int j = 0; j < SAMPLES; j++) {
    for (int i = 0; i < SAMPLES; i++) {
      vec2 css = (cellId + (vec2(float(i), float(j)) + 0.5) / float(SAMPLES)) * uCell;
      sum += scene(vec2(css.x - uOrigin.x, uOrigin.y - css.y) / uScale, starAdd, aa, uTime);
      mos += gMos;
    }
  }
  sum /= float(SAMPLES * SAMPLES);
  mos /= float(SAMPLES * SAMPLES);
  // The mosaic's tesserae: every dot keeps its own size (fixed per dot, so
  // nothing flickers), and every 14 s a slow sweep of light crosses the gold,
  // brightening it and filling the dots out. In golden hour, now and then a
  // tessera glints, each on its own slow cycle.
  float size = 1.0;
  if (mos > 0.0) {
    vec2 u = pc / uLayout.w;
    float sweep = exp(-pow((u.x * 0.8 + u.y * 0.6 - (-0.4 + 1.8 * fract(uTime / 14.0))) / 0.09, 2.0));
    size = mix(1.0, mix(0.55 + 0.45 * hash12(cellId * 0.731 + 17.0), 1.0, 0.7 * sweep), mos);
    sum = mix(sum, vec3(1.0, 0.92, 0.66), 0.35 * sweep * mos);
    if (uDay > 0.0) {
      float h = hash12(cellId * 1.37 + 5.0);
      float glint = step(0.9, h) * (0.5 + 0.5 * sin(uTime * (0.6 + 3.0 * (h - 0.9)) + h * 40.0)) * mos * uDay;
      sum = mix(sum, vec3(1.0, 0.96, 0.78), 0.65 * glint);
      size = mix(size, 1.0, glint);
    }
  }
  // The plane's banner: cream cloth with deep red letters, one letter pixel per
  // dot. The sub-dot position is sharpened so the letters stay crisp as it glides.
  if (uPlane.w > 0.0 && uDay > 0.0) {
    vec2 b = (centre - uBanner.xy) / uCell;   // dots from the banner's top left, y down
    vec2 e = min(b, uBanner.zw - b);
    float cloth = clamp(min(e.x, e.y) + 0.5, 0.0, 1.0);
    if (cloth > 0.0) {
      vec2 tc = b - 0.5;
      vec2 ink = texture2D(uBannerText, (floor(tc) + smoothstep(0.2, 0.8, fract(tc)) + 0.5) / uBannerSize).rr;
      float a = cloth * uPlane.w * uDay;
      sum = mix(sum, mix(BANNER_CLOTH, BANNER_INK, ink.x), a);
      size = mix(size, 1.0, a);
    }
  }
  gl_FragColor = vec4(clamp(sum, 0.0, 1.0), size);
}
`;

export const DRAW_FRAG = /* glsl */ `${PRECISION}
uniform sampler2D uField;  // cols x rows, from FIELD_FRAG; alpha scales the dot's size
uniform vec2 uGrid;        // cols, rows
uniform float uCellPx;     // dot spacing, device px (whole number)
uniform float uHeight;     // canvas height, device px
uniform vec3 uBg;          // the paper between dots
uniform float uGain;       // how quickly dots grow with brightness

void main() {
  vec2 px = vec2(gl_FragCoord.x, uHeight - gl_FragCoord.y);   // top-left origin
  vec2 cell = floor(px / uCellPx);
  vec2 local = (px - (cell + 0.5) * uCellPx) / uCellPx;       // -0.5 .. 0.5
  vec4 field = texture2D(uField, (cell + 0.5) / uGrid);
  vec3 c = field.rgb;
  float lum = dot(c, vec3(0.299, 0.587, 0.114));
  // Dot area follows brightness, as in print halftone; ink keeps the hue.
  float r = 0.5 * sqrt(clamp(lum * uGain, 0.0, 1.0)) * field.a;
  float aa = 0.75 / uCellPx;
  float a = (1.0 - smoothstep(r - aa, r + aa, length(local))) * smoothstep(0.07, 0.11, r);
  float m = max(max(c.r, c.g), max(c.b, 0.0001));
  vec3 ink = c / m * mix(0.45, 1.0, sqrt(m));
  gl_FragColor = vec4(mix(uBg, ink, a), 1.0);
}
`;
