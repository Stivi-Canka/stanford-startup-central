// The backdrop's colours and its muting (DESIGN.md §4), shared by the WebGL
// passes (shaders.ts) and the 2D still (still.ts), so both draw the same sky.
//
// The sky's own colours are the homepage's (components/skyline/shaders.ts,
// SHARED_GLSL and the backdrop's sky gradient), copied here for the JavaScript
// still; the muting happens only in the backdrop's own dot pass.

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

const hex = (value: string): V3 => [
  parseInt(value.slice(0, 2), 16) / 255,
  parseInt(value.slice(2, 4), 16) / 255,
  parseInt(value.slice(4, 6), 16) / 255,
];

export const MUTE: Mute = {
  sat: 0.45,
  lift: 0.002,
  knee: 1.6,
  inkLo: 0.45,
  inkHi: 0.74,
  glow: 0.5,
  nightPaper: hex("0a0d17"),
  dayPaper: hex("0b0d1a"),
};

/** The homepage's dot gain: how quickly dots grow with brightness. */
export const GAIN = 1.7;

/**
 * Development only: `?mute=sat,lift,knee,inkLo,inkHi,glow` and
 * `?paper=0a0d17,0b0d1a` override the muting, for tuning by eye.
 */
export function muteFromUrl(): Mute {
  if (process.env.NODE_ENV !== "development" || typeof window === "undefined") return MUTE;
  const params = new URLSearchParams(window.location.search);
  const out: Mute = { ...MUTE };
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

/** The paper between the dots at this much day. */
export const paperAt = (mute: Mute, day: number): V3 => [
  mute.nightPaper[0] + (mute.dayPaper[0] - mute.nightPaper[0]) * day,
  mute.nightPaper[1] + (mute.dayPaper[1] - mute.nightPaper[1]) * day,
  mute.nightPaper[2] + (mute.dayPaper[2] - mute.nightPaper[2]) * day,
];

// The homepage's sky colours (SHARED_GLSL and the backdrop's sky), for still.ts.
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
