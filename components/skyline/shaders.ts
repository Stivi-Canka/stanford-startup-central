// GLSL ES 1.00, so the shaders run in WebGL 1 and WebGL 2 contexts.
//
// Two passes:
// 1. FIELD_FRAG runs once per halftone dot (a texture of cols x rows). It
//    paints the night scene from simple shapes (four samples per dot, so edges
//    stay smooth) and writes the colour at that dot, plus a size factor in alpha.
// 2. DRAW_FRAG runs once per screen pixel and draws the round dot of its cell:
//    the dot's area follows the brightness, its ink follows the colour.
//
// The dot grid never moves: animation only changes the size and colour of dots.
// The shooting star is the one thing that glides.
//
// The palette is restrained: warm white and pale gold on deep navy, soft blue in
// the shadows, colour only on the mosaic, Hoover's belfry, the roofs and palms.
//
// Scene units: the foot of the church is y = 0, y points up, x = 0 is the
// church's centre line. One unit is uScale CSS px.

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

export const MAX_PALMS = 16;

export const FIELD_FRAG = /* glsl */ `${PRECISION}

uniform float uCell;          // dot spacing, CSS px
uniform vec2 uOrigin;         // CSS px from the top left of scene (0, 0)
uniform float uScale;         // CSS px per scene unit
uniform float uTime;          // seconds
uniform vec4 uLayout;         // Hoover x, Dish x, arcade end |x|, church facade width W
uniform vec4 uDepth;          // Hoover scale, Dish scale, foothill height, unused
uniform vec4 uMoon;           // x, y, radius, halo strength
uniform vec4 uShoot;          // shooting star: start x, start y, angle, age (s); age < 0 = none
uniform float uBeam;          // age of the Dish's beam (s); < 0 = none
uniform float uStars;         // star brightness: 1 at rest, fading out as the page scrolls
uniform vec4 uPalms[${MAX_PALMS}];      // base x, base y, size, sway phase (far to near)
uniform float uPalmCount;
uniform float uPalmBack;      // the first uPalmBack palms stand behind the buildings
uniform vec3 uGust;           // a gust crossing left to right: age (s; < 0 = none), start x, speed (units/s)

const vec3 MOON = vec3(0.98, 0.95, 0.86);
const vec3 STONE = vec3(0.62, 0.55, 0.42);    // warm white-gold sandstone
const vec3 SHADOW = vec3(0.1, 0.13, 0.23);    // soft blue
const vec3 MOSAIC = vec3(1.0, 0.8, 0.34);     // warm, bright gold
const vec3 BELFRY = vec3(0.95, 0.76, 0.42);
const vec3 TERRA = vec3(0.42, 0.25, 0.19);    // muted terracotta
const vec3 PALM = vec3(0.012, 0.018, 0.014);  // near-black green silhouette
const vec3 PALM_RIM = vec3(0.34, 0.39, 0.32); // where the moonlight catches it

float gMos;    // how much of the current sample is mosaic, for its tesserae (see main)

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
float sdArch(vec2 p, float w, float h) {
  float body = sdBox(p - vec2(0.0, (h - w) * 0.5), vec2(w, (h - w) * 0.5));
  return min(body, sdCircle(p - vec2(0.0, h - w), w));
}
float sdGable(vec2 p, float halfBase, float height) {
  vec2 n = normalize(vec2(height, halfBase));
  return max(dot(vec2(abs(p.x), p.y) - vec2(halfBase, 0.0), n), -p.y);
}
float sdEllipse(vec2 p, vec2 ab) { return (length(p / ab) - 1.0) * min(ab.x, ab.y); }
vec2 rot(vec2 v, float a) { float c = cos(a), s = sin(a); return vec2(c * v.x - s * v.y, s * v.x + c * v.y); }

// Stone lit at strength f: warm white-gold where lit, soft blue in the shadows.
vec3 lit(float f) { return mix(SHADOW, STONE, smoothstep(0.2, 0.95, f)) * (0.45 + 0.6 * f); }

float ridge(float x) {
  return uDepth.z + 0.022 * sin(x * 2.6 + 0.9) + 0.012 * sin(x * 6.3 + 2.1)
       + 0.05 * exp(-pow((x - uLayout.y) * 3.0, 2.0));
}

// A Canary Island date palm in the wind: a dark silhouette whose edges catch
// the moon. The frond tips travel a few dots back and forth on the palm's own
// 4-6 s cycle, the top of the trunk leans with them, and a passing gust pushes
// them a little further downwind. The shape is warped, never the grid, so dots
// along the edges just grow and shrink.
void palm(vec2 p, vec4 pm, float t, float aa, inout vec3 col) {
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
  vec2 toMoon = normalize(uMoon.xy - crown);

  float ty = clamp((p.y - base.y) / (crown.y - base.y), 0.0, 1.0);
  float cx = mix(base.x, crown.x, ty * ty);
  float tw = mix(0.03, 0.02, ty) * size;
  float trunk = max(abs(p.x - cx) - tw, p.y - crown.y);
  float edge = smoothstep(0.45, 0.95, clamp((p.x - cx) / tw * sign(toMoon.x), -1.0, 1.0));
  vec3 bark = mix(PALM, PALM_RIM * 0.7, edge * 0.8) * (0.85 + 0.15 * sin(p.y * 230.0 / size));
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
  float best = 1e5, rim = 0.0;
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
      // The side of the frond facing the moon catches its light along the edge.
      vec2 n = vec2(-sin(a), cos(a)) * sign(dA);
      rim = smoothstep(0.35, 1.0, abs(dA) * r / max(halfW, 1e-4)) * max(0.0, dot(n, toMoon));
    }
  }
  float cover = fill(best, aa);
  col = mix(col, mix(PALM, PALM_RIM, rim), cover);
  gMos *= 1.0 - cover;
}

vec3 scene(vec2 p, vec3 starAdd, float aa, float t) {
  gMos = 0.0;
  // Deep navy sky, a little lighter low down.
  float hy = max(p.y, 0.0);
  vec3 col = mix(vec3(0.07, 0.09, 0.17), vec3(0.02, 0.03, 0.07), smoothstep(0.0, 1.0, hy));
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

  // Foothills far back, with the Dish small on its hill.
  float dh = p.y - ridge(p.x);
  col = mix(col, vec3(0.018, 0.024, 0.046) + vec3(0.1, 0.11, 0.14) * smoothstep(-0.008, 0.0, dh), fill(dh, aa));   // dark hills, moonlit crest
  {
    float k = uDepth.y;
    vec2 q = (p - vec2(uLayout.y, ridge(uLayout.y) - 0.003)) / k;
    float a2 = aa / k;
    float legs = min(sdSegment(q, vec2(-0.042, 0.0), vec2(-0.004, 0.088)),
                     sdSegment(q, vec2(0.042, 0.0), vec2(0.004, 0.088))) - 0.0065;
    legs = min(legs, sdBox(q - vec2(0.0, 0.05), vec2(0.006, 0.05)));
    col = mix(col, vec3(0.26, 0.28, 0.33), fill(legs, a2));
    float tilt = 0.45;
    vec2 c = vec2(-0.004, 0.106);
    vec2 dd = rot(q - c, -tilt);
    col = mix(col, SHADOW * 1.4, fill(max(sdEllipse(dd, vec2(0.095, 0.058)), dd.y), a2));
    col = mix(col, vec3(0.52, 0.54, 0.57), fill(sdEllipse(dd, vec2(0.095, 0.03)), a2));
    vec2 focus = c + rot(vec2(0.0, 0.075), tilt);
    float struts = min(min(sdSegment(q, c + rot(vec2(-0.09, 0.0), tilt), focus),
                           sdSegment(q, c + rot(vec2(0.09, 0.0), tilt), focus)),
                       sdSegment(q, c, focus)) - 0.0035;
    col = mix(col, vec3(0.44, 0.46, 0.5), fill(min(struts, sdCircle(q - focus, 0.007)), a2));
    // Now and then the Dish sends a faint beam of dots up into the sky.
    if (uBeam >= 0.0) {
      vec2 axis = rot(vec2(0.0, 1.0), tilt);
      vec2 rel = q - focus;
      float s = dot(rel, axis);
      float perp = abs(dot(rel, vec2(-axis.y, axis.x)));
      float width = 0.006 + s * 0.05;
      float env = smoothstep(0.0, 0.8, uBeam) * (1.0 - smoothstep(3.5, 5.5, uBeam));
      float beam = step(0.0, s) * (1.0 - smoothstep(0.8, 1.6, s)) * (1.0 - smoothstep(width * 0.5, width, perp));
      col += vec3(0.55, 0.62, 0.75) * 0.28 * env * beam * (0.55 + 0.45 * sin(s * 30.0 - uBeam * 6.0));
    }
  }

  // Palms behind the buildings.
  for (int i = 0; i < ${MAX_PALMS}; i++) {
    if (float(i) >= uPalmBack) break;
    palm(p, uPalms[i], t, aa, col);
  }

  // Hoover Tower: smaller dome; lit from the moon's side, soft blue on the other.
  {
    float hs = uDepth.x;
    vec2 q = (p - vec2(uLayout.x, 0.0)) / hs;
    float a2 = aa / hs;
    if (abs(q.x) < 0.2 && q.y < 0.62) {
      float side = 1.0 - smoothstep(-0.09, 0.09, q.x);
      float f = 0.5 + 0.35 * side + 0.15 * (1.0 - smoothstep(0.0, 0.4, q.y));
      float panels = smoothstep(0.25, 0.35, abs(fract((q.x + 0.09) / 0.18 * 5.0) - 0.5));
      float slits = step(0.72, fract(q.y * 38.0)) * step(abs(q.x), 0.066) * step(0.06, q.y) * (1.0 - panels);
      col = mix(col, lit(f * mix(0.85, 1.0, panels)) * (1.0 - 0.4 * slits), fill(sdBox(q - vec2(0.0, 0.19), vec2(0.09, 0.19)), a2));
      float belfry = min(sdBox(q - vec2(0.0, 0.386), vec2(0.102, 0.008)), sdBox(q - vec2(0.0, 0.432), vec2(0.097, 0.044)));
      col = mix(col, lit(f + 0.15), fill(belfry, a2));
      float openings = min(min(sdArch(q - vec2(-0.058, 0.398), 0.017, 0.07), sdArch(q - vec2(0.0, 0.398), 0.017, 0.07)),
                           sdArch(q - vec2(0.058, 0.398), 0.017, 0.07));
      col = mix(col, BELFRY * 0.9, fill(openings, a2));
      col = mix(col, lit(f + 0.2), fill(sdBox(q - vec2(0.0, 0.483), vec2(0.104, 0.008)), a2));
      float dome = max(sdEllipse(q - vec2(0.0, 0.49), vec2(0.07, 0.068)), 0.49 - q.y);
      col = mix(col, TERRA * (0.75 + 0.6 * side), fill(dome, a2));
      float lantern = min(sdBox(q - vec2(0.0, 0.574), vec2(0.009, 0.016)), sdCircle(q - vec2(0.0, 0.598), 0.0065));
      col = mix(col, lit(f), fill(lantern, a2));
    }
    // The lit belfry's soft gold glow, pulsing gently.
    col += BELFRY * 0.09 * (0.82 + 0.18 * sin(t * 0.9)) * exp(-length((q - vec2(0.0, 0.43)) * vec2(1.0, 0.8)) * 8.0);
  }

  // Main Quad arcades across the width, dimming away from the church.
  {
    vec2 qa = vec2(abs(p.x), p.y);
    float x0 = uLayout.w * 0.5 - 0.004, x1 = uLayout.z;
    float f = (0.78 - 0.45 * smoothstep(x0, x0 + 0.8, qa.x)) * (0.85 + 0.25 * (1.0 - smoothstep(0.0, 0.15, qa.y)));
    float body = sdBox(qa - vec2((x0 + x1) * 0.5, 0.06), vec2((x1 - x0) * 0.5, 0.06));
    col = mix(col, lit(f), fill(body, aa));
    float roof = sdBox(qa - vec2((x0 + x1) * 0.5, 0.135), vec2((x1 - x0) * 0.5 + 0.004, 0.015));
    col = mix(col, TERRA * (0.45 + 0.5 * f), fill(roof, aa));
    float ax = mod(qa.x - x0, 0.048) - 0.024;
    float arch = max(sdArch(vec2(ax, qa.y), 0.017, 0.082), body);
    vec3 inside = SHADOW * mix(0.4, 0.75, smoothstep(0.008, 0.016, abs(ax))) * (0.6 + 0.5 * f);
    inside = mix(inside, SHADOW * 0.2, fill(sdBox(vec2(ax, qa.y - 0.028), vec2(0.007, 0.028)), aa));
    col = mix(col, inside, fill(arch, aa));
  }

  // Memorial Church in facade units (width 1, base y = 0): arch zone to 0.37,
  // window zone to 0.69, gable to 1.06. Floodlit from below: brightest at the
  // bottom and centre, falling to soft blue toward the gable's edges.
  {
    float W = uLayout.w;
    vec2 u = p / W;
    vec2 uw = vec2(abs(u.x), u.y);
    float ua = aa / W;
    if (uw.x < 0.56 && u.y < 1.1) {
      float flood = (0.4 + 0.75 * (1.0 - smoothstep(0.0, 1.1, u.y))) * (1.0 - 0.4 * uw.x * uw.x * 4.0);
      float body = sdBox(u - vec2(0.0, 0.345), vec2(0.5, 0.345));
      col = mix(col, lit(flood * (0.82 + 0.18 * smoothstep(0.0, 0.06, -body))), fill(body, ua));
      col = mix(col, lit(flood * 1.08), fill(sdBox(uw - vec2(0.474, 0.35), vec2(0.028, 0.35)), ua));
      float gable = sdGable(u - vec2(0.0, 0.685), 0.53, 0.375);
      col = mix(col, lit(flood * 0.95), fill(gable, ua));
      col = mix(col, lit(flood * 1.25), fill(max(gable, -gable - 0.022), ua));

      // The mosaic over the gable and the window zone's sides: gold tesserae,
      // warmer and brighter than the stone, in broad patches. The dot pass gives
      // each dot its own size and runs the slow shimmer sweep (see main).
      float mz = min(sdGable(u - vec2(0.0, 0.71), 0.46, 0.325), sdBox(uw - vec2(0.392, 0.5625), vec2(0.055, 0.1525)));
      if (mz < ua) {
        float tex = 0.82 + 0.2 * noise(u * 14.0) + 0.12 * noise(u * 41.0 + 7.0);
        vec3 gold = MOSAIC * tex * (0.62 + 0.4 * flood);
        gold = mix(gold, gold * vec3(0.95, 0.78, 0.6), 0.6 * smoothstep(0.55, 0.8, noise(u * 9.0 + 3.0)));
        float m = fill(mz, ua);
        col = mix(col, gold, m);
        gMos = m;
      }
      float band = fill(sdBox(u - vec2(0.0, 0.698), vec2(0.333, 0.011)), ua);
      col = mix(col, lit(flood * 1.2), band);
      gMos *= 1.0 - band;

      // Window zone: the round-arched stained-glass window under its carved band,
      // three narrow windows each side. Amber light with a few deep blue panes.
      col = mix(col, lit(flood * 1.15), fill(sdArch(u - vec2(0.0, 0.415), 0.1, 0.265), ua));
      vec2 pane = floor(u * vec2(48.0, 36.0));
      vec2 pf = fract(u * vec2(48.0, 36.0));
      // Warm amber light only, panes varying a little, with darker leading.
      vec3 glassCol = vec3(0.74, 0.52, 0.24) * (0.6 + 0.4 * hash12(pane)) * (1.0 - 0.7 * step(0.82, max(pf.x, pf.y)));
      col = mix(col, glassCol * 0.6, fill(sdArch(u - vec2(0.0, 0.43), 0.072, 0.235), ua));
      float narrow = 1e5;
      for (int i = 0; i < 3; i++) narrow = min(narrow, sdArch(uw - vec2(0.15 + float(i) * 0.062, 0.44), 0.02, 0.185));
      col = mix(col, glassCol * 0.45, fill(narrow, ua));
      col = mix(col, lit(flood * (1.15 - 0.25 * step(0.62, fract(u.x * 55.0)))), fill(sdBox(u - vec2(0.0, 0.385), vec2(0.5, 0.017)), ua));

      // Arch zone: three deep arches with heavy piers, reveals in soft blue shadow,
      // dim wooden doors.
      float reveal = min(sdArch(u, 0.14, 0.345), sdArch(uw - vec2(0.322, 0.0), 0.112, 0.302));
      col = mix(col, SHADOW * (0.8 + 0.4 * flood), fill(reveal, ua));
      float door = min(sdArch(u, 0.118, 0.318), sdArch(uw - vec2(0.322, 0.0), 0.092, 0.278));
      float dx = uw.x < 0.21 ? u.x : uw.x - 0.322;
      float planks = 0.82 + 0.18 * step(0.25, fract(dx * 70.0)) - 0.35 * (1.0 - step(0.006, abs(dx)));
      float head = step(uw.x < 0.21 ? 0.2 : 0.186, u.y);
      col = mix(col, vec3(0.2, 0.13, 0.08) * planks * mix(1.0, 0.5, head), fill(door, ua));
    }
  }

  // A short strip of paving that fades quickly into darkness.
  {
    float depth = -p.y;
    if (depth > -aa) {
      vec3 ground = vec3(0.09, 0.08, 0.085) * exp(-depth * 14.0) * (0.88 + 0.24 * noise(p * 60.0));
      col = mix(col, ground, fill(p.y, aa));
    }
  }

  // Palms in front, far to near.
  for (int i = 0; i < ${MAX_PALMS}; i++) {
    float fi = float(i);
    if (fi < uPalmBack) continue;
    if (fi >= uPalmCount) break;
    palm(p, uPalms[i], t, aa, col);
  }
  return col;
}

void main() {
  vec2 cellId = floor(gl_FragCoord.xy);
  float aa = 0.5 * uCell / uScale;
  vec2 centre = (cellId + 0.5) * uCell;
  vec2 pc = vec2(centre.x - uOrigin.x, uOrigin.y - centre.y) / uScale;
  // Stars: one dot each, fewer near the moon and low down.
  vec3 starAdd = vec3(0.0);
  float s = hash12(cellId);
  if (s > 0.9945) {
    float s2 = hash12(cellId + 7.7), s3 = hash12(cellId + 3.1);
    float twinkle = 0.6 + 0.4 * sin(uTime * (0.5 + 1.5 * s2) + s3 * 6.2831853);
    float away = smoothstep(uMoon.z * 2.5, uMoon.z * 7.0, length(pc - uMoon.xy));
    starAdd = vec3(0.8, 0.84, 0.95) * (0.3 + 0.6 * s2) * twinkle * away * smoothstep(0.3, 0.5, pc.y) * uStars;
  }
  vec3 sum = vec3(0.0);
  float mos = 0.0;
  for (int j = 0; j < 2; j++) {
    for (int i = 0; i < 2; i++) {
      vec2 css = (cellId + vec2(0.25 + 0.5 * float(i), 0.25 + 0.5 * float(j))) * uCell;
      sum += scene(vec2(css.x - uOrigin.x, uOrigin.y - css.y) / uScale, starAdd, aa, uTime);
      mos += gMos;
    }
  }
  sum *= 0.25;
  mos *= 0.25;
  // The mosaic's tesserae: every dot keeps its own size (fixed per dot, so
  // nothing flickers), and every 14 s a slow sweep of light crosses the gold,
  // brightening it and filling the dots out.
  float size = 1.0;
  if (mos > 0.0) {
    vec2 u = pc / uLayout.w;
    float sweep = exp(-pow((u.x * 0.8 + u.y * 0.6 - (-0.4 + 1.8 * fract(uTime / 14.0))) / 0.09, 2.0));
    size = mix(1.0, mix(0.55 + 0.45 * hash12(cellId * 0.731 + 17.0), 1.0, 0.7 * sweep), mos);
    sum = mix(sum, vec3(1.0, 0.92, 0.66), 0.35 * sweep * mos);
  }
  gl_FragColor = vec4(clamp(sum, 0.0, 1.0), size);
}
`;

export const DRAW_FRAG = /* glsl */ `${PRECISION}
uniform sampler2D uField;  // cols x rows, from FIELD_FRAG; alpha scales the dot's size
uniform vec2 uGrid;        // cols, rows
uniform float uCellPx;     // dot spacing, device px (whole number)
uniform float uHeight;     // canvas height, device px
uniform vec3 uBg;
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
