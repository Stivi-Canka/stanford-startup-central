// Dot-matrix boards for the landing page: the "$5T+" readout, plaque years,
// the blank "20__" and the Founders Club figures. One technique everywhere:
// every lit dot has a deterministic scatter offset and a left-to-right delay,
// so a board can fly in and settle from its own resting state.

export type Glyph = { rows: readonly string[]; accent?: boolean };
export type Font = Record<string, Glyph>;

export type BoardDot = {
  col: number;
  row: number;
  lit: boolean;
  accent: boolean;
  /** Where a lit dot starts before it settles, in cells. */
  dx: number;
  dy: number;
  /** When it starts moving, in ms. */
  delay: number;
};

export type Board = { cols: number; rows: number; dots: BoardDot[] };

/** A small deterministic hash in [0, 1), so the server and the browser scatter dots identically. */
export function hash(a: number, b: number) {
  let h = Math.imul(a + 1, 374761393) ^ Math.imul(b + 1, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/**
 * Lays `text` out on a board `rows` dots tall, one unlit column between
 * glyphs. Lit dots start up to `spread[0]` columns and `spread[1]` rows away
 * and set off `colDelay` ms apart from left to right, with up to `jitter` ms
 * of jitter. `withOff` keeps the unlit dots (the board's grid).
 */
export function buildBoard(
  text: string,
  font: Font,
  rows: number,
  { spread = [8, 5], colDelay = 26, jitter = 140, withOff = true }: {
    spread?: readonly [number, number];
    colDelay?: number;
    jitter?: number;
    withOff?: boolean;
  } = {},
): Board {
  const dots: BoardDot[] = [];
  let x = 0;
  const chars = [...text];
  chars.forEach((char, i) => {
    const glyph = font[char];
    if (!glyph) return;
    const width = glyph.rows[0].length;
    const totalRows = Math.max(rows, glyph.rows.length);
    for (let r = 0; r < totalRows; r++) {
      const rowStr = glyph.rows[r];
      for (let c = 0; c < width; c++) {
        const col = x + c;
        const lit = rowStr?.[c] === "#";
        // Extra descender rows (r >= rows) emit lit dots only so the unlit grid stays `rows` tall.
        if (!lit && (!withOff || r >= rows)) continue;
        dots.push({
          col,
          row: r,
          lit,
          accent: lit && Boolean(glyph.accent),
          dx: Math.round((hash(col, r) * 2 - 1) * spread[0] * 10) / 10,
          dy: Math.round((hash(r, col) * 2 - 1) * spread[1] * 10) / 10,
          delay: Math.round(col * colDelay + hash(col + 7, r + 3) * jitter),
        });
      }
    }
    x += width;
    if (i < chars.length - 1) {
      if (withOff) for (let r = 0; r < rows; r++) dots.push({ col: x, row: r, lit: false, accent: false, dx: 0, dy: 0, delay: 0 });
      x += 1;
    }
  });
  return { cols: x, rows, dots };
}

/** A 5x7 dot-matrix face for figures: digits, ",", "+" and "_". */
export const FIGURE_FONT: Font = {
  "0": { rows: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."] },
  "1": { rows: ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."] },
  "2": { rows: [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"] },
  "3": { rows: ["#####", "...#.", "..#..", "...#.", "....#", "#...#", ".###."] },
  "4": { rows: ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."] },
  "5": { rows: ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."] },
  "6": { rows: ["..##.", ".#...", "#....", "####.", "#...#", "#...#", ".###."] },
  "7": { rows: ["#####", "....#", "...#.", "..#..", ".#...", ".#...", ".#..."] },
  "8": { rows: [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."] },
  "9": { rows: [".###.", "#...#", "#...#", ".####", "....#", "...#.", ".##.."] },
  ",": { rows: ["..", "..", "..", "..", "..", ".#", ".#", "#."] },
  "+": { rows: [".....", "..#..", "..#..", "#####", "..#..", "..#..", "....."] },
  _: { accent: true, rows: [".....", ".....", ".....", ".....", ".....", ".....", "#####"] },
};
