// Where the backdrop's palms stand, and where its sun sits (DESIGN.md §4).
// Pure functions of the window's size, so the WebGL pass, the 2D still and
// the checks all agree. CSS px from the window's top left, y down.
//
// A palm is PALM_GLSL's (components/skyline/shaders.ts): base point, size S
// (CSS px), crown 0.95 S above the base and leaning 0.06 S outward, fronds up
// to 1.04 L long from the crown (L = 0.3 S; len = L * (0.72 + 0.32 * hash)),
// whose tips sway at most `swayAmp` either way (the crown leans with 0.3 of
// it). Its frond lengths and angles are hashed from its own base and size, so
// each palm keeps one fixed identity (`id`, in its own units) and is moved and
// scaled as a whole (`at`): that way it keeps its shape while it glides.

import { layoutFor } from "@/components/skyline/renderer";
import { BP_DESKTOP, sideGutter } from "@/lib/sheet";

export type Vec4 = [number, number, number, number];

/** A palm's base point (CSS px) and size S (CSS px). */
export type PalmPose = { x: number; y: number; size: number };

export type GutterPalm = {
  /** -1 the left gutter, 1 the right. */
  side: -1 | 1;
  near: boolean;
  /** PALM_GLSL's pm in the palm's own units: base x, base y, size, sway phase. Fixed, so its shape is. */
  id: Vec4;
  /** Where it stands in its gutter. */
  gutter: PalmPose;
  /** Where the homepage's big edge palm on this side stands (the settle's start), or null. */
  hero: PalmPose | null;
  /** How strongly it shows in the gutter (1 = solid; a far palm is hazier). */
  alpha: number;
};

/** A palm as drawn: its identity, and base x, base y (CSS px), CSS px per palm unit, alpha. */
export type PlacedPalm = { id: Vec4; at: Vec4 };

/** Nothing comes closer than this to the sheet's edge, CSS px. */
export const SHEET_CLEAR = 28;
/** Nothing reaches above this, CSS px from the top (the header). */
export const TOP_CLEAR = 120;
export const PALMS_MIN_WIDTH = BP_DESKTOP;
export const PALMS_MIN_GUTTER = 150;
export const TWO_PALMS_GUTTER = 270;
export const PALMS_MIN_HEIGHT = 520;
/** The palms sway at this fraction of the homepage's speed. */
export const SWAY_SPEED = 0.7;

const FROND = 1.04;          // the longest frond, in frond lengths L
const LEAN = 0.06;           // the crown's outward lean, in sizes S
const RISE = 0.95;           // the crown's height above the base, in sizes S
const REACH_MAX = 0.17;      // the near palm's frond length, at most this much of the window's height
const NEAR_IN = 0.2;         // the near crown stands this many frond lengths in from the screen's edge
const FAR_SIZE = 0.62;       // the far palm's frond length, in the near one's
const FAR_GAP_MIN = 0.7;     // the far crown stands at least this far inward of the near one (near frond lengths)...
const FAR_GAP = 1.1;         // ...and at most this far, when the gutter is wide
const NEAR_CROWN = 0.6;      // crown heights, at least this far down the window
const FAR_CROWN = 0.7;
const NEAR_ALPHA = 0.93;     // in the gutters a little hazy (dim, never black cut-outs); the dots make small changes count
const FAR_ALPHA = 0.72;

// The fallback identities, for frames without the homepage's edge palms (tall
// windows), and the far palms' (the homepage has none in the gutters).
const NEAR_ID: Record<-1 | 1, Vec4> = { [-1]: [-0.6, 0, 0.6, 2.7], [1]: [0.6, 0, 0.6, 0.9] };
const FAR_ID: Record<-1 | 1, Vec4> = { [-1]: [-0.75, 0, 0.42, 3.7], [1]: [0.75, 0, 0.4, 4.6] };

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** How far a frond tip of a palm with fronds L CSS px long travels either way, CSS px (PALM_GLSL's amp). */
export const swayAmp = (L: number, cell: number) => 0.5 * (3 + smoothstep(40, 160, L)) * cell;

/** The homepage's height for a window h CSS px tall (components/home/hero.tsx: h-svh, at least 560px). */
export const heroHeight = (h: number) => Math.max(560, h);

/**
 * The palms in a window w x h CSS px with dots `cell` CSS px apart, far ones
 * first (drawn behind). None below 1024px wide, when the side gutter is under
 * 150px, or under 520px tall. One each side while the gutter is under 270px,
 * else two, the second smaller, a little hazier and standing inward of the
 * first, with its crown lower.
 *
 * The near palm's crown stands 0.2 L in from the screen's edge (its outer
 * fronds run off the screen, as on the homepage). Its fronds are as long as
 * the gutter allows: the crown's distance in, plus its longest frond (1.04 L),
 * plus the largest sway (2 dots) and a dot (antialiasing and the dot's own
 * size) must stay SHEET_CLEAR short of the sheet's edge, and L is at most 0.17
 * of the height. The crowns sit at least 0.6 (far: 0.7) of the way down and
 * lower if needed so the trunk still rises from below the bottom edge; with
 * L at most 0.17 h the fronds stay well under TOP_CLEAR. `heroH` is the
 * homepage's height (for the settle's start, the edge palms of its layout).
 */
export function gutterPalms(w: number, h: number, cell = 5, heroH = heroHeight(h)): GutterPalm[] {
  const G = sideGutter(w);
  if (w < PALMS_MIN_WIDTH || G < PALMS_MIN_GUTTER || h < PALMS_MIN_HEIGHT) return [];
  // How far in from the screen's edge a frond may reach at rest.
  const limit = G - SHEET_CLEAR - cell - 2 * cell;
  const two = G >= TWO_PALMS_GUTTER;
  const nearL = Math.min(REACH_MAX * h, limit / (two ? NEAR_IN + FAR_GAP_MIN + FROND * FAR_SIZE : NEAR_IN + FROND));
  const nearIn = NEAR_IN * nearL;
  // A palm by its crown's distance in from the edge, its crown's height (at least) and its frond length.
  const pose = (side: -1 | 1, crownIn: number, crownY: number, L: number): PalmPose => {
    const size = L / 0.3;
    const y = Math.max(crownY, h + cell - RISE * size) + RISE * size;
    const xIn = crownIn + LEAN * size;
    return { x: side < 0 ? xIn : w - xIn, y, size };
  };
  const heroes = heroPoses(w, heroH);
  const palms: GutterPalm[] = [];
  if (two) {
    const farL = FAR_SIZE * nearL;
    const farIn = Math.min(nearIn + FAR_GAP * nearL, limit - FROND * farL);
    for (const side of [-1, 1] as const) {
      palms.push({ side, near: false, id: FAR_ID[side], gutter: pose(side, farIn, FAR_CROWN * h, farL), hero: null, alpha: FAR_ALPHA });
    }
  }
  for (const side of [-1, 1] as const) {
    const hero = heroes?.[side] ?? null;
    palms.push({
      side,
      near: true,
      id: hero ? hero.id : NEAR_ID[side],
      gutter: pose(side, nearIn, NEAR_CROWN * h, nearL),
      hero: hero ? hero.pose : null,
      alpha: NEAR_ALPHA,
    });
  }
  return palms;
}

/**
 * The homepage's two big edge palms (renderer.ts layoutFor: on wide frames the
 * last two, left then right), in CSS px, with their identities (the scene's
 * own pm, so they're drawn exactly as there). Null on tall frames, where its
 * palms stand in the top corners instead.
 */
function heroPoses(w: number, heroH: number): Record<-1 | 1, { id: Vec4; pose: PalmPose }> | null {
  if (w / heroH < 0.9) return null;
  const L = layoutFor(w, heroH);
  const left = L.palms[L.palms.length - 2];
  const right = L.palms[L.palms.length - 1];
  if (!left || !right || left[0] >= 0 || right[0] <= 0) return null;
  const at = (pm: number[]) => ({
    id: [pm[0], pm[1], pm[2], pm[3]] as Vec4,
    pose: { x: L.origin[0] + pm[0] * L.scale, y: L.origin[1] - pm[1] * L.scale, size: pm[2] * L.scale },
  });
  return { [-1]: at(left), [1]: at(right) };
}

/**
 * The palms as drawn at settle s (0: the homepage's edge palms; 1: in the
 * gutters), far to near. A near palm with a homepage counterpart glides and
 * shrinks from it, solid at the start (as the homepage draws it) and hazing
 * to its gutter alpha; any other palm fades in with s.
 */
export function placePalms(palms: GutterPalm[], s: number): PlacedPalm[] {
  const out: PlacedPalm[] = [];
  for (const p of palms) {
    let pose = p.gutter;
    let alpha = p.alpha;
    if (p.hero) {
      pose = {
        x: p.hero.x + (p.gutter.x - p.hero.x) * s,
        y: p.hero.y + (p.gutter.y - p.hero.y) * s,
        size: p.hero.size + (p.gutter.size - p.hero.size) * s,
      };
      alpha = 1 + (p.alpha - 1) * s;
    } else {
      alpha *= s;
    }
    if (alpha <= 0.002) continue;
    out.push({ id: p.id, at: [pose.x, pose.y, pose.size / p.id[2], alpha] });
  }
  return out;
}

/** Golden hour's sun: low in the right-hand gutter when there is one, else near the right edge (x, y, radius). */
export function sunFor(w: number, h: number): [number, number, number] {
  const G = sideGutter(w);
  return [G >= 120 ? w - G / 2 : 0.86 * w, 0.86 * h, Math.min(22, Math.max(9, 0.014 * Math.max(w, h)))];
}

/**
 * Where the palms' rims catch the light at settle s: moon x, y and sun x, y,
 * CSS px. In the gutters, the moon high off the upper left and the backdrop's
 * sun; at s = 0 the homepage's moon and sun, so the palms match its edge palms.
 */
export function lightsAt(w: number, h: number, s: number, heroH = heroHeight(h)): Vec4 {
  const [sunX, sunY] = sunFor(w, h);
  const page: Vec4 = [-0.1 * w, -0.2 * h, sunX, sunY];
  if (s >= 1 || w / heroH < 0.9) return page;
  const L = layoutFor(w, heroH);
  const css = (x: number, y: number) => [L.origin[0] + x * L.scale, L.origin[1] - y * L.scale];
  const hero = [...css(L.moon[0], L.moon[1]), ...css(L.sun[0], L.sun[1])];
  return page.map((v, i) => hero[i] + (v - hero[i]) * s) as Vec4;
}

/**
 * A placed palm's box in CSS px (x0, y0, x1, y1) at any sway: what PALM_GLSL
 * can touch, plus a dot. For the 2D still and the checks.
 */
export function palmBox(p: PlacedPalm, cell: number): Vec4 {
  const [bx, by, U] = p.at;
  const size = p.id[2] * U, L = 0.3 * size;
  const amp = swayAmp(L, cell);
  const crownX = bx + Math.sign(p.id[0]) * LEAN * size;
  const crownY = by - RISE * size;
  const reach = 1.15 * L + 2 * amp + cell;
  return [Math.min(bx, crownX) - reach, crownY - L - amp - cell, Math.max(bx, crownX) + reach, by + cell];
}

/**
 * How far a placed palm can reach at the extremes of its sway, CSS px: its
 * innermost x (toward the sheet), and its top. Bounds from PALM_GLSL's shape
 * (fronds at most 1.04 L from the crown, the tips' sway, the trunk), plus a
 * dot for antialiasing and the dot's own size.
 */
export function palmReach(p: PlacedPalm, cell: number): { inner: number; top: number } {
  const [bx, by, U] = p.at;
  const side = Math.sign(p.id[0]);
  const size = p.id[2] * U, L = 0.3 * size;
  const amp = swayAmp(L, cell);
  const crownX = bx + side * LEAN * size;
  const fronds = crownX - side * (FROND * L + amp + cell);
  const trunk = bx - side * (0.03 * size + cell);
  return {
    inner: side < 0 ? Math.max(fronds, trunk) : Math.min(fronds, trunk),
    top: by - RISE * size - FROND * L - cell,
  };
}
