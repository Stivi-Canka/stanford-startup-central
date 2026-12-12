// Where the backdrop's horizon, Stanford skyline silhouette, palms, and sun sit
// for each of the three page forms ("home" | "masthead" | "card"), plus smooth
// form-to-form interpolation. Pure functions of the viewport size so the WebGL
// pass and the 2D still always agree. CSS px from the window's top left, y down.
//
// A palm is PALM_GLSL's (components/skyline/shaders.ts): base point, size S
// (CSS px), crown 0.95 S above the base and leaning 0.06 S outward, fronds up
// to 1.04 L long from the crown (L = 0.3 S; len = L * (0.72 + 0.32 * hash)).
// Each palm keeps one fixed identity (`id`, in its own units) across all forms
// so its frond hashes never reshuffle while gliding between forms.

import { layoutFor } from "@/components/skyline/renderer";
import { BP_DESKTOP, BP_TABLET, CONTENT_MAX_WIDTH, HEADER_HEIGHT, mastheadHeight } from "@/lib/layout";
import type { PageFormKind } from "@/lib/page-form";
import { lerpMute, muteForForm, type Mute, type MuteOverrides } from "./palette";

export type Vec4 = [number, number, number, number];

/** A palm's base point (CSS px) and size S (CSS px). */
export type PalmPose = { x: number; y: number; size: number };

/** Canonical palm slots drawn far-to-near so each physical palm keeps a stable identity across forms. */
export type PalmSlotKey = "far-L" | "far-R" | "near-L" | "near-R";
export const PALM_SLOTS: readonly PalmSlotKey[] = ["far-L", "far-R", "near-L", "near-R"];

export type PalmSlot = {
  /** PALM_GLSL's pm in the palm's own units: base x, base y, size, sway phase. */
  id: Vec4;
  /** Where the palm stands (CSS px). */
  pose: PalmPose;
  /** Visibility 0..1 (0 = hidden in this form). */
  alpha: number;
  /** Atmospheric depth 0 (near) .. 1 (far) passed to pick() for subtle tonal recession. */
  depth: number;
};

/** A palm as drawn: identity, placement [baseX, baseY, pxPerUnit, alpha], and depth. */
export type PlacedPalm = { id: Vec4; at: Vec4; depth: number };

/** Faint halftone Stanford skyline silhouette standing on the horizon. */
export type SkylinePose = {
  /** Horizontal centre anchor (CSS px). */
  cx: number;
  /** Horizon baseline y where buildings stand (CSS px). */
  y: number;
  /** Height of Hoover Tower's finial above the horizon (CSS px). */
  scale: number;
  /** Visibility 0 (home) .. 1 (masthead / card). */
  alpha: number;
  /** Left arcade fade range [fadeStart, fadeEnd] in skyline units q.x. */
  fadeLeft: [number, number];
};

/** Complete visual state of the backdrop at a single instant or settled form. */
export type FormState = {
  horizon: number;
  skyline: SkylinePose;
  palms: Record<PalmSlotKey, PalmSlot>;
  sun: [number, number, number];
  /** Moon x, y and sun x, y (CSS px) for palm rim lighting. */
  lights: Vec4;
  mute: Mute;
  /** Palm silhouette lift: 0 on home, ~0.62 on masthead, 1.0 (lush & bright) on card. */
  palmLift: number;
  /** 1 in masthead form (calms golden-hour amber under the left title/context), 0 on home/card. */
  mastheadCalm: number;
};

/** The palms sway at this fraction of the homepage's speed. */
export const SWAY_SPEED = 0.7;

const FROND = 1.04; // longest frond, in frond lengths L
const LEAN = 0.06;  // crown outward lean, in sizes S
const RISE = 0.95;  // crown height above base, in sizes S

// Stable fallback identities for near/far palms when hero edge palms aren't present.
const NEAR_ID: Record<-1 | 1, Vec4> = {
  [-1]: [-0.6, 0, 0.6, 2.7],
  [1]: [0.6, 0, 0.6, 0.9],
};
const FAR_ID: Record<-1 | 1, Vec4> = {
  [-1]: [-0.75, 0, 0.42, 3.7],
  [1]: [0.75, 0, 0.4, 4.6],
};

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** How far a frond tip of a palm with fronds L CSS px long travels either way, CSS px (PALM_GLSL's amp). */
export const swayAmp = (L: number, cell: number) => 0.5 * (3 + smoothstep(40, 160, L)) * cell;

/** The homepage's height for a window h CSS px tall (components/home/hero.tsx: h-svh, at least 560px). */
export const heroHeight = (h: number) => Math.max(560, h);

/** Distance from the viewport edge to the left/right content edge (matches CONTAINER in lib/layout.ts). */
function contentInset(w: number): number {
  if (w < BP_TABLET) return 20;
  if (w < BP_DESKTOP) return 32;
  return Math.max(48, (w - CONTENT_MAX_WIDTH) / 2);
}

/**
 * The homepage's two big edge palms (renderer.ts layoutFor: on wide frames the
 * last two, left then right), in CSS px, with their identities (the scene's
 * own pm, so they're drawn identically). Null on tall frames, where the scene
 * places palms in the top corners instead.
 */
export function heroPoses(w: number, heroH: number): Record<-1 | 1, { id: Vec4; pose: PalmPose }> | null {
  if (w / heroH < 0.9) return null;
  const L = layoutFor(w, heroH);
  const left = L.palms[L.palms.length - 2];
  const right = L.palms[L.palms.length - 1];
  if (!left || !right || left[0] >= 0 || right[0] <= 0) return null;
  const at = (pm: number[]) => ({
    id: [pm[0], pm[1], pm[2], pm[3]] as Vec4,
    pose: {
      x: L.origin[0] + pm[0] * L.scale,
      y: L.origin[1] - pm[1] * L.scale,
      size: pm[2] * L.scale,
    },
  });
  return { [-1]: at(left), [1]: at(right) };
}

/** Place a palm by its crown distance inward from its side edge, resting its trunk on horizon `by`. */
function edgePose(side: -1 | 1, w: number, crownIn: number, by: number, size: number): PalmPose {
  const xIn = crownIn + LEAN * size;
  return { x: side < 0 ? xIn : w - xIn, y: by, size };
}

/** Hidden placeholder slot that keeps the palm's stable identity. */
function hiddenSlot(id: Vec4, x: number, y: number, size: number, depth: number): PalmSlot {
  return { id, pose: { x, y, size }, alpha: 0, depth };
}

/** Complete target backdrop state for `form` in a viewport `w` x `h` CSS px. */
export function formStateFor(
  form: PageFormKind,
  w: number,
  h: number,
  cell = 5,
  muteOverrides?: MuteOverrides,
): FormState {
  const heroH = heroHeight(h);
  const heroes = heroPoses(w, heroH);
  const nearIdL = heroes?.[-1].id ?? NEAR_ID[-1];
  const nearIdR = heroes?.[1].id ?? NEAR_ID[1];
  const mute = muteForForm(form, muteOverrides);

  if (form === "home") {
    const L = layoutFor(w, heroH);
    const css = (x: number, y: number): [number, number] => [
      L.origin[0] + x * L.scale,
      L.origin[1] - y * L.scale,
    ];
    const [moonX, moonY] = css(L.moon[0], L.moon[1]);
    const [sunX, sunY] = css(L.sun[0], L.sun[1]);
    const sunR = Math.min(22, Math.max(9, L.sun[2] * L.scale));
    return {
      horizon: h,
      skyline: {
        cx: 0.74 * w,
        y: h,
        scale: Math.min(300, Math.max(120, h * 0.3)),
        alpha: 0,
        fadeLeft: [-1.35, -0.82],
      },
      palms: {
        "far-L": hiddenSlot(FAR_ID[-1], 0.14 * w, h + cell, 0.32 * h, 0.45),
        "far-R": hiddenSlot(FAR_ID[1], 0.86 * w, h + cell, 0.32 * h, 0.45),
        "near-L": heroes
          ? { id: nearIdL, pose: heroes[-1].pose, alpha: 1, depth: 0 }
          : hiddenSlot(nearIdL, 0, h + cell, 0.45 * h, 0),
        "near-R": heroes
          ? { id: nearIdR, pose: heroes[1].pose, alpha: 1, depth: 0 }
          : hiddenSlot(nearIdR, w, h + cell, 0.45 * h, 0),
      },
      sun: [sunX, sunY, sunR],
      lights: [moonX, moonY, sunX, sunY],
      mute,
      palmLift: 0,
      mastheadCalm: 0,
    };
  }

  if (form === "masthead") {
    const H = mastheadHeight(w);
    const bandBelowHeader = Math.max(80, H - HEADER_HEIGHT);
    const inset = contentInset(w);
    const contentRight = w - inset;
    const by = H + cell;

    // Faint Stanford skyline positioned toward the right so the left-aligned
    // Doto title and context line stay completely clear and legible (WCAG AA).
    const silScale = Math.max(76, bandBelowHeader * 0.75);
    const silCx =
      w < BP_TABLET
        ? Math.min(w - 0.85 * silScale, 0.78 * w)
        : Math.min(w * 0.76, contentRight - 1.05 * silScale);
    const fadeLeft: [number, number] = w < BP_TABLET ? [-1.12, -0.72] : [-1.35, -0.82];

    // Golden hour's sun: low on the right, just above the horizon band, clear of the header.
    const sunX = Math.min(w - 44, Math.max(w * 0.82, silCx + 0.85 * silScale));
    const sunY = H - bandBelowHeader * 0.24;
    const sunR = Math.min(14, Math.max(7, bandBelowHeader * 0.055));

    // Palms anchored at the masthead's left and right edges, trunks resting on the horizon.
    const wide = inset >= 100; // w >= 1400: clear outer margins beside the 1200px container
    const rightSize = wide ? Math.min(192, (H - 46) / 1.24) : Math.max(84, (H - 68) / 1.24);
    const rightL = 0.3 * rightSize;
    const rightCrownIn = w < BP_TABLET ? 2 : wide ? Math.min(26, 0.32 * rightL) : Math.min(14, 0.22 * rightL);

    let leftSize: number;
    let leftCrownIn: number;
    let leftAlpha: number;
    if (wide) {
      leftSize = Math.min(184, (H - 52) / 1.24);
      const leftL = 0.3 * leftSize;
      // Keep innermost frond tips clear of the left-aligned masthead title at `inset`.
      leftCrownIn = Math.max(6, Math.min(0.3 * leftL, inset - 24 - FROND * leftL - 2 * cell));
      leftAlpha = 0.98;
    } else if (w >= BP_DESKTOP) {
      leftSize = Math.min(152, (H - 68) / 1.24);
      leftCrownIn = 1;
      leftAlpha = 0.82;
    } else if (w >= BP_TABLET) {
      leftSize = Math.min(124, (H - 68) / 1.24);
      leftCrownIn = -1;
      leftAlpha = 0.76;
    } else {
      leftSize = Math.min(82, (H - 68) / 1.24);
      leftCrownIn = -3;
      leftAlpha = 0.68;
    }

    const showFarR = w >= 1360;
    const showFarL = inset >= 190; // w >= 1580: plenty of clear space left of title
    const farSizeR = 0.68 * rightSize;
    const farSizeL = 0.72 * leftSize;
    const farInR = rightCrownIn + Math.min(1.55 * rightL, Math.max(64, inset * 0.62));
    const farInL = Math.min(leftCrownIn + 1.55 * (0.3 * leftSize), inset - 26 - FROND * (0.3 * farSizeL) - 2 * cell);

    return {
      horizon: H,
      skyline: {
        cx: silCx,
        y: H,
        scale: silScale,
        alpha: 1,
        fadeLeft,
      },
      palms: {
        "far-L": showFarL
          ? { id: FAR_ID[-1], pose: edgePose(-1, w, farInL, by, farSizeL), alpha: 0.74, depth: 0.45 }
          : hiddenSlot(FAR_ID[-1], Math.min(120, 0.12 * w), by, farSizeL, 0.45),
        "far-R": showFarR
          ? { id: FAR_ID[1], pose: edgePose(1, w, farInR, by, farSizeR), alpha: 0.8, depth: 0.44 }
          : hiddenSlot(FAR_ID[1], w - Math.min(120, 0.12 * w), by, farSizeR, 0.44),
        "near-L": {
          id: nearIdL,
          pose: edgePose(-1, w, leftCrownIn, by, leftSize),
          alpha: leftAlpha,
          depth: 0,
        },
        "near-R": {
          id: nearIdR,
          pose: edgePose(1, w, rightCrownIn, by, rightSize),
          alpha: w < BP_TABLET ? 0.9 : 0.98,
          depth: 0,
        },
      },
      sun: [sunX, sunY, sunR],
      lights: [-0.1 * w, -0.25 * H, sunX, sunY],
      mute,
      palmLift: 0.62,
      mastheadCalm: 1,
    };
  }

  // Card form: horizon at viewport bottom, larger skyline silhouette, lush bright side palms.
  const by = h + cell;
  const silScale = Math.min(320, Math.max(130, Math.min(h * 0.34, w * 0.24)));
  const silCx =
    w >= BP_DESKTOP
      ? Math.min(w - 0.55 * silScale, Math.max(w * 0.75, w / 2 + 240 + 0.58 * silScale))
      : w >= BP_TABLET
        ? 0.72 * w
        : 0.64 * w;

  const sunX = w >= BP_DESKTOP ? Math.min(w * 0.86, silCx + 0.45 * silScale) : 0.84 * w;
  const sunY = 0.78 * h;
  const sunR = Math.min(22, Math.max(10, 0.015 * Math.max(w, h)));

  // Open sky beside the centered compact card (~400..520px wide).
  const cardHalf = Math.min(w * 0.44, 260);
  const sideSpace = Math.max(0, w / 2 - cardHalf);

  let nearSize: number;
  let nearCrownIn: number;
  let nearAlpha: number;
  if (w >= BP_TABLET) {
    const nearL = Math.min(0.185 * h, Math.max(72, (sideSpace - 16) / 1.32));
    nearSize = nearL / 0.3;
    nearCrownIn = Math.min(62, Math.max(14, 0.24 * nearL));
    nearAlpha = 0.98;
  } else {
    nearSize = Math.min(220, 0.28 * h);
    nearCrownIn = -8;
    nearAlpha = 0.8;
  }

  const nearL = 0.3 * nearSize;
  const showFar = sideSpace >= 220; // laptops & desktops (w >= ~960)
  const farSize = 0.68 * nearSize;
  const farL = 0.3 * farSize;
  const farCrownIn = Math.max(
    nearCrownIn + 0.65 * nearL,
    Math.min(nearCrownIn + 1.05 * nearL, sideSpace - 16 - FROND * farL - 2 * cell),
  );

  return {
    horizon: h,
    skyline: {
      cx: silCx,
      y: h,
      scale: silScale,
      alpha: 1,
      fadeLeft: [-6.5, -5.8],
    },
    palms: {
      "far-L": showFar
        ? { id: FAR_ID[-1], pose: edgePose(-1, w, farCrownIn, by, farSize), alpha: 0.88, depth: 0.42 }
        : hiddenSlot(FAR_ID[-1], 0.16 * w, by, farSize, 0.42),
      "far-R": showFar
        ? { id: FAR_ID[1], pose: edgePose(1, w, farCrownIn, by, farSize), alpha: 0.88, depth: 0.42 }
        : hiddenSlot(FAR_ID[1], 0.84 * w, by, farSize, 0.42),
      "near-L": {
        id: nearIdL,
        pose: edgePose(-1, w, nearCrownIn, by, nearSize),
        alpha: nearAlpha,
        depth: 0,
      },
      "near-R": {
        id: nearIdR,
        pose: edgePose(1, w, nearCrownIn, by, nearSize),
        alpha: nearAlpha,
        depth: 0,
      },
    },
    sun: [sunX, sunY, sunR],
    lights: [-0.08 * w, -0.18 * h, sunX, sunY],
    mute,
    palmLift: 1,
    mastheadCalm: 0,
  };
}

function lerpPalmSlot(a: PalmSlot, b: PalmSlot, t: number): PalmSlot {
  const aOn = a.alpha > 0.002;
  const bOn = b.alpha > 0.002;
  if (!aOn && !bOn) return b;
  if (!aOn && bOn) {
    // Fading in: stand cleanly at the destination pose rather than flying in from elsewhere.
    return { id: b.id, pose: b.pose, alpha: b.alpha * t, depth: b.depth };
  }
  if (aOn && !bOn) {
    // Fading out: stay at departure pose while fading away.
    return { id: a.id, pose: a.pose, alpha: a.alpha * (1 - t), depth: a.depth };
  }
  return {
    id: b.id,
    pose: {
      x: mix(a.pose.x, b.pose.x, t),
      y: mix(a.pose.y, b.pose.y, t),
      size: mix(a.pose.size, b.pose.size, t),
    },
    alpha: mix(a.alpha, b.alpha, t),
    depth: mix(a.depth, b.depth, t),
  };
}

/** Smoothly interpolate between any two FormStates at eased progress `t` in [0, 1]. */
export function lerpFormState(a: FormState, b: FormState, t: number): FormState {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const horizon = mix(a.horizon, b.horizon, t);
  const aSil = a.skyline.alpha > 0.002;
  const bSil = b.skyline.alpha > 0.002;
  let skyline: SkylinePose;
  if (!aSil && bSil) {
    // Emerging onto the gliding horizon from home.
    skyline = { ...b.skyline, y: horizon, alpha: b.skyline.alpha * t };
  } else if (aSil && !bSil) {
    // Receding back toward home along the gliding horizon.
    skyline = { ...a.skyline, y: horizon, alpha: a.skyline.alpha * (1 - t) };
  } else {
    skyline = {
      cx: mix(a.skyline.cx, b.skyline.cx, t),
      y: horizon,
      scale: mix(a.skyline.scale, b.skyline.scale, t),
      alpha: mix(a.skyline.alpha, b.skyline.alpha, t),
      fadeLeft: [mix(a.skyline.fadeLeft[0], b.skyline.fadeLeft[0], t), mix(a.skyline.fadeLeft[1], b.skyline.fadeLeft[1], t)],
    };
  }
  return {
    horizon,
    skyline,
    palms: {
      "far-L": lerpPalmSlot(a.palms["far-L"], b.palms["far-L"], t),
      "far-R": lerpPalmSlot(a.palms["far-R"], b.palms["far-R"], t),
      "near-L": lerpPalmSlot(a.palms["near-L"], b.palms["near-L"], t),
      "near-R": lerpPalmSlot(a.palms["near-R"], b.palms["near-R"], t),
    },
    sun: [mix(a.sun[0], b.sun[0], t), mix(a.sun[1], b.sun[1], t), mix(a.sun[2], b.sun[2], t)],
    lights: [
      mix(a.lights[0], b.lights[0], t),
      mix(a.lights[1], b.lights[1], t),
      mix(a.lights[2], b.lights[2], t),
      mix(a.lights[3], b.lights[3], t),
    ],
    mute: lerpMute(a.mute, b.mute, t),
    palmLift: mix(a.palmLift, b.palmLift, t),
    mastheadCalm: mix(a.mastheadCalm, b.mastheadCalm, t),
  };
}

/** Extract visible palms in far-to-near draw order for WebGL / 2D still rendering. */
export function placedPalmsFrom(state: FormState): PlacedPalm[] {
  const out: PlacedPalm[] = [];
  for (const key of PALM_SLOTS) {
    const slot = state.palms[key];
    if (slot.alpha <= 0.002 || slot.pose.size <= 1) continue;
    out.push({
      id: slot.id,
      at: [slot.pose.x, slot.pose.y, slot.pose.size / slot.id[2], slot.alpha],
      depth: slot.depth,
    });
  }
  return out;
}

/**
 * A placed palm's box in CSS px (x0, y0, x1, y1) at any sway: what PALM_GLSL
 * can touch, plus a dot. Used by the 2D still for tight 2x2 supersampling.
 */
export function palmBox(p: PlacedPalm, cell: number): Vec4 {
  const [bx, by, U] = p.at;
  const size = p.id[2] * U;
  const L = 0.3 * size;
  const amp = swayAmp(L, cell);
  const crownX = bx + Math.sign(p.id[0]) * LEAN * size;
  const crownY = by - RISE * size;
  const reach = 1.15 * L + 2 * amp + cell;
  return [Math.min(bx, crownX) - reach, crownY - L - amp - cell, Math.max(bx, crownX) + reach, by + cell];
}
