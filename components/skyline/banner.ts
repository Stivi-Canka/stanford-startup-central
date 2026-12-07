// The banner plane's messages, and a 5 x 7 dot font to print them on the
// halftone grid: one glyph pixel is one dot, so the letters stay crisp.

export const BANNER_MESSAGES = [
  "NOW BOARDING: YOUR SEED ROUND",
  "SHIP IT BEFORE FINALS",
  "FOUNDERS, LOOK UP",
  "DEMO DAY IS COMING",
  "RAISE. BUILD. REPEAT.",
  "MVP BY MIDTERMS",
  "TALK TO USERS TODAY",
  "BUILD WHAT YOU'D USE",
  "COFFEE CHAT? SAY YES",
  "ANOTHER DAY, ANOTHER DEMO",
];

// Rows top to bottom; "#" is a lit pixel. Widths vary (punctuation is narrow).
const GLYPHS: Record<string, string> = {
  A: ".###.|#...#|#...#|#####|#...#|#...#|#...#",
  B: "####.|#...#|#...#|####.|#...#|#...#|####.",
  C: ".###.|#...#|#....|#....|#....|#...#|.###.",
  D: "####.|#...#|#...#|#...#|#...#|#...#|####.",
  E: "#####|#....|#....|####.|#....|#....|#####",
  F: "#####|#....|#....|####.|#....|#....|#....",
  G: ".###.|#...#|#....|#.###|#...#|#...#|.###.",
  H: "#...#|#...#|#...#|#####|#...#|#...#|#...#",
  I: "###|.#.|.#.|.#.|.#.|.#.|###",
  J: "..###|...#.|...#.|...#.|...#.|#..#.|.##..",
  K: "#...#|#..#.|#.#..|##...|#.#..|#..#.|#...#",
  L: "#....|#....|#....|#....|#....|#....|#####",
  M: "#...#|##.##|#.#.#|#.#.#|#...#|#...#|#...#",
  N: "#...#|#...#|##..#|#.#.#|#..##|#...#|#...#",
  O: ".###.|#...#|#...#|#...#|#...#|#...#|.###.",
  P: "####.|#...#|#...#|####.|#....|#....|#....",
  Q: ".###.|#...#|#...#|#...#|#.#.#|#..#.|.##.#",
  R: "####.|#...#|#...#|####.|#.#..|#..#.|#...#",
  S: ".####|#....|#....|.###.|....#|....#|####.",
  T: "#####|..#..|..#..|..#..|..#..|..#..|..#..",
  U: "#...#|#...#|#...#|#...#|#...#|#...#|.###.",
  V: "#...#|#...#|#...#|#...#|#...#|.#.#.|..#..",
  W: "#...#|#...#|#...#|#.#.#|#.#.#|#.#.#|.#.#.",
  X: "#...#|#...#|.#.#.|..#..|.#.#.|#...#|#...#",
  Y: "#...#|#...#|.#.#.|..#..|..#..|..#..|..#..",
  Z: "#####|....#|...#.|..#..|.#...|#....|#####",
  ".": ".|.|.|.|.|.|#",
  ",": "..|..|..|..|..|.#|#.",
  ":": ".|.|#|.|.|#|.",
  "!": "#|#|#|#|#|.|#",
  "?": ".###.|#...#|....#|...#.|..#..|.....|..#..",
  "'": "#|#|.|.|.|.|.",
  "-": "...|...|...|###|...|...|...",
  " ": "..|..|..|..|..|..|..",
};

export const BANNER_ROWS = 9;          // one dot of cloth above and below the 7-dot letters
export const BANNER_TEX_W = 256;
export const BANNER_TEX_H = 16;
const PAD = 3;                         // dots of cloth at each end

/** The message as a luminance bitmap (255 = ink), and the banner's width in dots. */
export function bannerBitmap(text: string): { data: Uint8Array; width: number } {
  const data = new Uint8Array(BANNER_TEX_W * BANNER_TEX_H);
  let x = PAD;
  for (const char of text.toUpperCase()) {
    const rows = (GLYPHS[char] ?? GLYPHS[" "]).split("|");
    rows.forEach((row, r) => {
      for (let c = 0; c < row.length; c++) {
        if (row[c] === "#" && x + c < BANNER_TEX_W) data[(r + 1) * BANNER_TEX_W + x + c] = 255;
      }
    });
    x += rows[0].length + 1;
  }
  return { data, width: Math.min(BANNER_TEX_W, x - 1 + PAD) };
}
