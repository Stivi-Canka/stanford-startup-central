// The About sign in the hero (DESIGN.md §1.5): a campus wayfinding sign with
// a slim post, a dark panel in a sandstone frame and an "i". It's drawn on the
// dot grid in whole "design pixels" (renderer.ts decides how many dots each
// one spans), so its edges and its "i" stay crisp, like the banner's letters.
// The shader (shaders.ts) and the HTML stand-in (components/about/sign-mark.tsx)
// both draw it from these boxes.
//
// Design pixels: x from the sign's centre line, y up from its foot. Each box is
// [x0, y0, x1, y1], covering x0 <= x < x1 and y0 <= y < y1.

export type SignBox = readonly [number, number, number, number];

/** The sign's size in design pixels. */
export const SIGN_W = 8;
export const SIGN_H = 16;

export const SIGN_FOOT: SignBox = [-2, 0, 2, 1];
export const SIGN_POST: SignBox = [-1, 1, 1, 4];
export const SIGN_PANEL: SignBox = [-4, 4, 4, 16];
/** The panel inside its one-pixel frame. */
export const SIGN_INNER: SignBox = [-3, 5, 3, 15];
/** The "i": its stem and, a pixel above, its dot. */
export const SIGN_STEM: SignBox = [-1, 6, 1, 11];
export const SIGN_DOT: SignBox = [-1, 12, 1, 14];
/** Golden hour only: a short shadow on the paving, toward the viewer and away from the sun. */
export const SIGN_SHADOW: SignBox = [-6, -1, 1, 0];

/** How long the "i" glints, in seconds (the shader's envelope fits in this). */
export const SIGN_GLINT_LIFE = 1.2;

/** A box as a GLSL vec4 literal. */
export const glslBox = (b: SignBox) => `vec4(${b.map((n) => n.toFixed(1)).join(", ")})`;

/** Whether design pixel (x, y), by its lower-left corner, is inside the box. */
export const inSignBox = (b: SignBox, x: number, y: number) => x >= b[0] && x < b[2] && y >= b[1] && y < b[3];
