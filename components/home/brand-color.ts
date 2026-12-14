// Brand hues for the plaque names, tuned for the dark plaques (DESIGN.md §6.17):
// keep each company's hue, cap its chroma so the wall reads as lit signs rather
// than a rainbow, and lift its lightness until the name has at least
// MIN_CONTRAST against the darkest plaque surface. Pure and deterministic, so
// the server renders the final colours.

/** The plaque surfaces (golden hour and night, landing.module.css). */
export const PLAQUE_SURFACES = ["#0b0a14", "#090d18"] as const;
/** WCAG AA for large text is 3:1; the names aim higher. */
export const MIN_CONTRAST = 4.5;
/** Gradient stops aim higher, so the blend between two stops stays above MIN_CONTRAST. */
export const GRADIENT_STOP_CONTRAST = 5;
/** OKLCH chroma ceiling: enough to recognise the hue, not enough to glare. */
const MAX_CHROMA = 0.19;

type RGB = [number, number, number];

const hexToRgb = (hex: string): RGB => {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? [...h].map((c) => c + c).join("") : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const rgbToHex = ([r, g, b]: RGB) =>
  `#${[r, g, b].map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("")}`;

const toLinear = (c: number) => {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};
const fromLinear = (v: number) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);

export function relativeLuminance(hex: string) {
  const [r, g, b] = hexToRgb(hex).map(toLinear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: string, b: string) {
  const [hi, lo] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// OKLab / OKLCH (Björn Ottosson).
function rgbToOklch(rgb: RGB): [number, number, number] {
  const [r, g, b] = rgb.map(toLinear);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [L, Math.hypot(A, B), Math.atan2(B, A)];
}

function oklchToLinear(L: number, C: number, H: number): [number, number, number] {
  const A = C * Math.cos(H), B = C * Math.sin(H);
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

/** The colour at (L, C, H), with chroma reduced until it fits in sRGB. */
function oklchToHex(L: number, C: number, H: number) {
  let c = C;
  for (let i = 0; i < 40; i++) {
    const lin = oklchToLinear(L, c, H);
    if (lin.every((v) => v >= -0.0005 && v <= 1.0005)) return rgbToHex(lin.map(fromLinear) as RGB);
    c *= 0.94;
  }
  return rgbToHex(oklchToLinear(L, 0, H).map(fromLinear) as RGB);
}

const worstContrast = (hex: string) => Math.min(...PLAQUE_SURFACES.map((bg) => contrastRatio(hex, bg)));

/**
 * The plaque colour for a brand hue: same hue, chroma capped, lifted to
 * `min` contrast (MIN_CONTRAST by default; gradient stops pass a little more,
 * so the tones blended between them still clear MIN_CONTRAST).
 */
export function plaqueColor(brand: string, min = MIN_CONTRAST): string {
  const [L0, C0, H] = rgbToOklch(hexToRgb(brand));
  const C = Math.min(C0, MAX_CHROMA);
  let L = L0;
  if (worstContrast(oklchToHex(L, C, H)) < min) {
    let lo = L0, hi = 0.98;
    for (let i = 0; i < 30; i++) {
      const mid = (lo + hi) / 2;
      if (worstContrast(oklchToHex(mid, C, H)) >= min) hi = mid;
      else lo = mid;
    }
    L = hi;
  }
  return oklchToHex(L, C, H);
}
