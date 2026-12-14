// Scene geometry shared by the homepage scene (renderer.ts) and the backdrop:
// the framing for wide and tall screens and where the About sign stands. Kept
// apart from the renderer so the backdrop can use layoutFor without loading
// the homepage's shaders.

import { SIGN_H, SIGN_W } from "./sign";

export const CHURCH_W = 0.4;                 // facade width, scene units
export const HOOVER_SCALE = 0.73;            // close view: Hoover looks smaller next to the church
export const HOOVER_X = -0.325;
export const HEADER = 70;                    // CSS px kept clear for the page header
const TALLEST = 0.44;                 // scene units: Hoover's lantern, the scene's highest point
// Dots kept clear under the header for the banner plane: its centre line sits
// 5 dots below HEADER, the banner reaches 5 dots below that, and then at least
// 6 dots of open sky before the top of Hoover (the church's gable is lower
// still), so the plane clearly flies above the buildings.
export const PLANE_LINE = 5;
const PLANE_CLEAR = PLANE_LINE + 5 + 6;

// The About sign (sign.ts): on the paving in front of the right arcade, between
// the church's right pier (x 0.2) and the near palm's trunk (x 0.42), well
// below the sun. Scene units.
const SIGN_X_MAX = 0.36;              // as far right as it may move to clear the hero text
const SIGN_HEIGHT = 0.064;            // the height it aims for: about 40% of the arcade's
const SIGN_HEIGHT_MAX = 0.105;        // on smaller scenes it would tower over the arcade, so it's left out
const SIGN_MIN_WIDTH_PX = 36;         // below 36x72 CSS px the dot-grid sign is too small to read
const SIGN_MIN_HEIGHT_PX = 72;
const HERO_TEXT_GAP = 12;             // CSS px between the hero's text and the sign

/**
 * The hero's text block at the bottom left (components/home/hero.tsx): how
 * far it reaches from the bottom-left corner, in CSS px. The sign moves right
 * to clear it, or is left out. The hero measures the real block and passes it
 * to both the scene and aboutSignRect, so they agree.
 */
export type SignAvoid = { width: number; height: number };

/** A generous guess at the hero's text block, until it's measured. */
export const HERO_TEXT: SignAvoid = { width: 780, height: 250 };

export type Layout = {
  scale: number;
  origin: [number, number];
  dishX: number;
  dishScale: number;
  arcadeEnd: number;
  moon: [number, number, number, number];
  /** Golden hour: low on the right, just above the foothills, beside the Dish (x, y, radius). */
  sun: [number, number, number];
  palms: number[][];                  // base x, base y, size, sway phase
  palmBack: number;
  sky: { x0: number; x1: number; y0: number; y1: number };
  /** Scene y at the top edge, and the depth of paving below the church's foot. */
  top: number;
  groundDepth: number;
  /** The banner plane's height, in scene units. */
  plane: number;
  /** Where the About sign would stand (x, y of its foot, scene units), or null in this framing. */
  sign: [number, number] | null;
};

/**
 * Close view with the church centred. Laptop: the facade spans about 40% of the
 * width, Hoover to its left, the moon between them, the Dish small on the
 * foothills to the right, palms at several depths. Tall frames (phones): the
 * frame is just wide enough for Hoover, large palms in the top corners, the
 * Dish crops at the right edge, and the text sits below.
 */
export function layoutFor(w: number, h: number): Layout {
  const hooverLeft = HOOVER_X - 0.102 * HOOVER_SCALE;
  if (w / h < 0.9) {
    const scale = w / 2 / (-hooverLeft + 0.03);
    const horizon = h * 0.56;
    const halfW = w / 2 / scale;
    const top = horizon / scale;
    const S = (0.36 * w) / (0.3 * scale);                 // corner palms: crowns about 36% of the width
    return {
      scale, origin: [w / 2, horizon],
      dishX: halfW - 0.02, dishScale: 0.32, arcadeEnd: halfW + 0.1,
      moon: [-halfW + 0.52 * halfW, (horizon - 0.15 * h) / scale, (0.05 * w) / scale, 1.0],
      sun: [0.7 * halfW, 0.27, (0.025 * w) / scale],
      palms: [
        [-halfW - 0.02, (horizon - 0.06 * h) / scale - 0.95 * S, S, 1.3],
        [halfW + 0.02, (horizon - 0.1 * h) / scale - 0.95 * S, S, 2.2],
      ],
      palmBack: 0,
      sky: { x0: -halfW + 0.05, x1: halfW - 0.05, y0: top * 0.6, y1: top - 0.03 },
      top, groundDepth: (h - horizon) / scale,
      // The plane crosses the open sky between the header and the corner palms' crowns.
      plane: Math.min(0.7, top - 0.15),
      // Too small to read in this framing; the hero shows an About button instead.
      sign: null,
    };
  }
  const horizon = h * 0.78;
  // Small enough that the tallest building stays below the banner plane's lane
  // under the header (this only shrinks the scene on short, wide screens).
  const lane = HEADER + PLANE_CLEAR * (w < 640 ? 4 : 5);
  const scale = Math.max(1, Math.min((0.4 * w) / CHURCH_W, (0.7 * h) / 0.45, (horizon - lane) / TALLEST));
  const halfW = w / 2 / scale, left = -halfW, right = halfW;
  const top = horizon / scale;
  return {
    scale, origin: [w / 2, horizon],
    dishX: 0.32, dishScale: 0.32, arcadeEnd: halfW + 0.1,
    moon: [-0.2, Math.min(0.43, top - 0.06), 0.03, 1.0],
    sun: [0.255, 0.268, 0.016],
    palms: [
      // Behind the arcades: crowns above the roof, on both sides.
      [-0.44, 0.01, 0.15, 0.4], [-0.52, 0.01, 0.19, 2.1], [0.25, 0.01, 0.12, 4.4], [0.37, 0.01, 0.15, 1.9],
      [0.43, 0.01, 0.2, 3.3],
      // In front of the arcades.
      [-0.5, -0.03, 0.3, 5.2], [0.42, -0.035, 0.34, 1.1],
      // Large ones framing the edges, the left one kept clear of Hoover. Both trunks
      // stand just outside the frame so only the crowns show: inside it, the right
      // trunk read as a dark strip with a dotted edge on very wide screens.
      [left - 0.04, 0.42 - 0.95 * 0.55, 0.55, 2.7], [right + 0.04, 0.44 - 0.95 * 0.6, 0.6, 0.9],
    ],
    palmBack: 5,
    sky: { x0: left + 0.05, x1: right - 0.05, y0: top * 0.82, y1: top - 0.02 },
    top, groundDepth: (h - horizon) / scale,
    // The plane flies high, just under the header and above every building.
    plane: top,
    // The About sign is left out of the landing scene: beside the hero title it
    // read as a stray glyph. The hero shows a small About link instead. To bring
    // it back, set this to [0.29, -0.012] (its foot, in front of the right arcade).
    sign: null,
  };
}

/** The dot spacing in CSS px for a canvas w CSS px wide at this device pixel ratio (as SkylineRenderer.resize). */
export function cellCssFor(w: number, dpr: number) {
  return Math.max(2, Math.round((w < 640 ? 4 : 5) * dpr)) / dpr;
}

/**
 * Where the About sign sits on the dot grid: its foot's centre as a grid
 * corner (column, row; CSS px = value x cell) and k, the dots per design
 * pixel. Null when this layout leaves it out: the tall framing, a scene too
 * small for it to read at its size, no room clear of the hero text, or off
 * the canvas.
 */
export function signPlacement(
  L: Layout,
  w: number,
  h: number,
  cell: number,
  avoid: SignAvoid = HERO_TEXT,
): { col: number; row: number; k: number } | null {
  if (!L.sign) return null;
  const k = Math.max(1, Math.round((SIGN_HEIGHT * L.scale) / (SIGN_H * cell)));
  const width = SIGN_W * k * cell;
  const height = SIGN_H * k * cell;
  const half = width / 2;   // CSS px
  if (width < SIGN_MIN_WIDTH_PX || height < SIGN_MIN_HEIGHT_PX) return null;
  if (height / L.scale > SIGN_HEIGHT_MAX) return null;
  let x = L.origin[0] + L.sign[0] * L.scale;
  const bottom = L.origin[1] - L.sign[1] * L.scale;
  const clearOfText = avoid.width + HERO_TEXT_GAP + half;
  if (bottom > h - avoid.height && x < clearOfText) {
    x = clearOfText;
    if ((x - L.origin[0]) / L.scale > SIGN_X_MAX) return null;
  }
  if (x - half < 0 || x + half > w || bottom - height < HEADER || bottom > h) return null;
  return { col: Math.round(x / cell), row: Math.round(bottom / cell), k };
}

export type SignRect = { x: number; y: number; width: number; height: number };

/**
 * The About sign's box in CSS px from the hero's top left, for a hero w x h
 * CSS px with dots `cell` CSS px apart (the renderer's `cell`, or cellCssFor)
 * and the hero's text block `avoid`, or null when the scene doesn't show it.
 * Pure, so the HTML can place a button exactly over the drawn sign.
 */
export function aboutSignRect(w: number, h: number, cell = cellCssFor(w, 1), avoid: SignAvoid = HERO_TEXT): SignRect | null {
  const s = signPlacement(layoutFor(w, h), w, h, cell, avoid);
  if (!s) return null;
  return {
    x: (s.col - (SIGN_W / 2) * s.k) * cell,
    y: (s.row - SIGN_H * s.k) * cell,
    width: SIGN_W * s.k * cell,
    height: SIGN_H * s.k * cell,
  };
}
