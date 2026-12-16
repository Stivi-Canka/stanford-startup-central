// The backdrop's colours and muting (DESIGN.md §2.4), shared by the WebGL passes
// (shaders.ts) and the 2D still (still.ts), so both draw the same sky, faint
// Stanford skyline silhouette, and palms across all three page forms.

import type { PageFormKind } from "@/lib/page-form";

export type V3 = [number, number, number];

/** How the dot pass turns the homepage's sky down. */
export type Mute = {
  /** Saturation kept: the field colour is pulled toward its luminance (1 = the homepage's colour). */
  sat: number;
  /** Added to every dot's tone before sizing it: lifts the darkest dots a little. */
  lift: number;
  /** Tone = (lum + lift) / (1 + knee * lum): pulls the brightest dots down, leaves dim ones nearly as they are. */
  knee: number;
  /** Ink brightness of the dimmest and the brightest dots (the homepage: 0.45 and 1). */
  inkLo: number;
  inkHi: number;
  /** The sun's glow and warmth, relative to the homepage's. */
  glow: number;
  /** The paper between the dots, night and golden hour (the homepage: #04060b, #05060c). */
  nightPaper: V3;
  dayPaper: V3;
};

export type MuteOverrides = Partial<Mute>;

const hex = (value: string): V3 => [
  parseInt(value.slice(0, 2), 16) / 255,
  parseInt(value.slice(2, 4), 16) / 255,
  parseInt(value.slice(4, 6), 16) / 255,
];

const NIGHT_PAPER = hex("0a0d17");
const DAY_PAPER = hex("0b0d1a");

/** Masthead form: calm, atmospheric sky keeping high WCAG AA contrast behind the left-aligned title and header. */
export const MUTE_MASTHEAD: Mute = {
  sat: 0.5,
  lift: 0.002,
  knee: 1.5,
  inkLo: 0.46,
  inkHi: 0.76,
  glow: 0.52,
  nightPaper: NIGHT_PAPER,
  dayPaper: DAY_PAPER,
};

/** Card form: noticeably brighter and lusher than the old sheet backdrop so wide screens feel intentional behind the compact card. */
export const MUTE_CARD: Mute = {
  sat: 0.68,
  lift: 0.006,
  knee: 1.1,
  inkLo: 0.52,
  inkHi: 0.88,
  glow: 0.68,
  nightPaper: NIGHT_PAPER,
  dayPaper: DAY_PAPER,
};

/** Home form: stands idle behind the homepage's own scene and anchors the start of transitions away from home. */
export const MUTE_HOME: Mute = {
  sat: 0.55,
  lift: 0.002,
  knee: 1.4,
  inkLo: 0.46,
  inkHi: 0.78,
  glow: 0.55,
  nightPaper: NIGHT_PAPER,
  dayPaper: DAY_PAPER,
};

/** Default muting (masthead). */
export const MUTE: Mute = MUTE_MASTHEAD;

/** The form's muting preset, with any development URL overrides applied. */
export function muteForForm(form: PageFormKind, overrides?: MuteOverrides): Mute {
  const base = form === "card" ? MUTE_CARD : form === "home" ? MUTE_HOME : MUTE_MASTHEAD;
  if (!overrides) return base;
  return { ...base, ...overrides };
}

/** Linearly interpolate two Mute presets during a form transition. */
export function lerpMute(a: Mute, b: Mute, t: number): Mute {
  const mix = (x: number, y: number) => x + (y - x) * t;
  const mix3 = (x: V3, y: V3): V3 => [mix(x[0], y[0]), mix(x[1], y[1]), mix(x[2], y[2])];
  return {
    sat: mix(a.sat, b.sat),
    lift: mix(a.lift, b.lift),
    knee: mix(a.knee, b.knee),
    inkLo: mix(a.inkLo, b.inkLo),
    inkHi: mix(a.inkHi, b.inkHi),
    glow: mix(a.glow, b.glow),
    nightPaper: mix3(a.nightPaper, b.nightPaper),
    dayPaper: mix3(a.dayPaper, b.dayPaper),
  };
}

/** The homepage's dot gain: how quickly dots grow with brightness. */
export const GAIN = 1.7;

/**
 * Right-edge horizontal fraction [0..1] of the masthead text-calming zone.
 * Wider on phones where titles span the screen; tighter on desktop so the
 * Stanford skyline silhouette and golden-hour sun on the right stay clear.
 */
export function mastheadCalmEnd(cssW: number): number {
  const t = Math.min(1, Math.max(0, (cssW - 420) / (1024 - 420)));
  const s = t * t * (3 - 2 * t);
  return 0.94 + (0.56 - 0.94) * s;
}

/**
 * Development only: `?mute=sat,lift,knee,inkLo,inkHi,glow` and
 * `?paper=0a0d17,0b0d1a` override the active form's muting, for tuning by eye.
 */
export function muteOverridesFromUrl(): MuteOverrides {
  if (process.env.NODE_ENV !== "development" || typeof window === "undefined") return {};
  const params = new URLSearchParams(window.location.search);
  const out: MuteOverrides = {};
  const nums = params.get("mute")?.split(",").map(Number);
  if (nums) {
    const keys = ["sat", "lift", "knee", "inkLo", "inkHi", "glow"] as const;
    keys.forEach((key, i) => {
      if (Number.isFinite(nums[i])) out[key] = nums[i];
    });
  }
  const papers = params.get("paper")?.split(",");
  if (papers?.[0] && /^[0-9a-f]{6}$/i.test(papers[0])) out.nightPaper = hex(papers[0]);
  if (papers?.[1] && /^[0-9a-f]{6}$/i.test(papers[1])) out.dayPaper = hex(papers[1]);
  return out;
}

/** Backwards-compatible helper returning default muting with dev URL overrides applied. */
export function muteFromUrl(): Mute {
  return muteForForm("masthead", muteOverridesFromUrl());
}

/** The paper between the dots at this much day. */
export const paperAt = (mute: Mute, day: number): V3 => [
  mute.nightPaper[0] + (mute.dayPaper[0] - mute.nightPaper[0]) * day,
  mute.nightPaper[1] + (mute.dayPaper[1] - mute.nightPaper[1]) * day,
  mute.nightPaper[2] + (mute.dayPaper[2] - mute.nightPaper[2]) * day,
];

// The homepage's sky colours (SHARED_GLSL and the backdrop's sky), mirrored here for still.ts.
export const N_TOP: V3 = [0.02, 0.03, 0.07];
export const N_LOW: V3 = [0.06, 0.078, 0.15];
export const STAR: V3 = [0.8, 0.84, 0.95];
export const G_TOP: V3 = [0.03, 0.06, 0.19];
export const G_MID: V3 = [0.19, 0.16, 0.3];
export const G_LOW: V3 = [0.62, 0.36, 0.15];
export const G_SUN: V3 = [1.0, 0.88, 0.62];
export const GLOW: V3 = [1.0, 0.66, 0.32];
export const PALM: V3 = [0.012, 0.018, 0.014];
export const PALM_RIM: V3 = [0.34, 0.39, 0.32];
export const G_DARK: V3 = [0.028, 0.026, 0.055];
export const G_RIM: V3 = [1.0, 0.62, 0.28];

// Faint halftone Stanford skyline silhouette colours (mirrored in shaders.ts).
export const SIL_N_BASE: V3 = [0.235, 0.265, 0.35];
export const SIL_N_RIM: V3 = [0.37, 0.405, 0.5];
export const SIL_N_ARCH: V3 = [0.032, 0.042, 0.088];
export const SIL_N_BELFRY: V3 = [0.74, 0.59, 0.32];
export const SIL_G_BASE: V3 = [0.072, 0.064, 0.112];
export const SIL_G_RIM: V3 = [0.46, 0.29, 0.16];
export const SIL_G_ARCH: V3 = [0.036, 0.032, 0.062];
export const GROUND_DARK: V3 = [0.012, 0.016, 0.028];
