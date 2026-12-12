// GLSL shared by the homepage scene (shaders.ts) and the backdrop
// (components/backdrop/shaders.ts): the vertex shader, the precision header,
// shapes and noise, and the swaying palm. GLSL ES 1.00, so it runs in WebGL 1
// and WebGL 2 contexts. Kept apart from shaders.ts so the backdrop doesn't load
// the homepage scene's field shader.

export const VERT = /* glsl */ `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

export const PRECISION = /* glsl */ `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
`;

/** Shapes and noise shared by the hero and the backdrop. */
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

// Golden-hour sky colours, shared with the backdrop.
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
 * The swaying palm, shared by the hero and the backdrop. Needs, in the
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
