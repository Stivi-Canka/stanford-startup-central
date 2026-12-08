import { ImageResponse } from "next/og";
import { OG_IMAGE_ALT, OG_IMAGE_SIZE } from "@/lib/seo";
import { SITE_NAME, SITE_TAGLINE, STUDENT_LED } from "@/lib/site";

// The share image for every page that doesn't set its own: a row of folders
// (the catalogue's) standing on a horizon of dots, backlit by a gold glow, with
// the site's name and tagline above. Everything is drawn on one fixed dot grid,
// like the site's scenes (DESIGN.md §1): a dot's size is its brightness. The
// layout is computed, not random, so the image is the same on every build.
// next/og's bundled font (Geist Regular) sets the text; no files are loaded.

export const alt = OG_IMAGE_ALT;
export const size = OG_IMAGE_SIZE;
export const contentType = "image/png";

const W = OG_IMAGE_SIZE.width;
const H = OG_IMAGE_SIZE.height;
const PITCH = 12;                                  // px between dot centres
const COLS = Math.floor(W / PITCH);
const ROWS = Math.floor(H / PITCH);
const OY = (H - ROWS * PITCH) / 2;                 // centre the rows vertically
const HORIZON = 43;                                // first ground row; rows above are sky
const MAX_R = PITCH * 0.47;

/** Folders on the horizon, in grid cells: left column, width, body height, tab start (fraction of the free width). */
const FOLDERS: { col: number; w: number; h: number; tab: number }[] = [
  { col: 7, w: 12, h: 8, tab: 0.1 },
  { col: 22, w: 12, h: 10, tab: 0.65 },
  { col: 37, w: 13, h: 9, tab: 0.3 },
  { col: 53, w: 12, h: 11, tab: 0.85 },
  { col: 68, w: 13, h: 9, tab: 0.2 },
  { col: 84, w: 10, h: 10, tab: 0.55 },
];
const TAB_W = 5;
const TAB_H = 2;

/** Whether grid cell (i, j) is inside a folder silhouette. */
function inFolder(i: number, j: number): boolean {
  return FOLDERS.some((f) => {
    if (i < f.col || i >= f.col + f.w || j >= HORIZON) return false;
    const top = HORIZON - f.h;
    if (j >= top) return true;
    const tabCol = f.col + Math.round(f.tab * (f.w - TAB_W));
    return j >= top - TAB_H && i >= tabCol && i < tabCol + TAB_W;
  });
}

/**
 * Light from behind the folders: brightest on the horizon a little right of
 * centre, rising in a soft dome that fades out below the tagline.
 */
function glow(x: number, rowsAbove: number): number {
  const vertical = Math.exp(-rowsAbove / 10) * Math.min(1, Math.max(0, (25 - rowsAbove) / 9));
  const across = Math.exp(-(((x - 0.64 * W) / (0.42 * W)) ** 2));
  return vertical * (0.3 + 0.7 * across);
}

/** Dot radius for a brightness: a little fuller than area-true, so mid-tones read at thumbnail size. */
const radius = (t: number) => MAX_R * Math.pow(Math.min(1, t), 0.45);

// Slate in the dim dots, through sandstone and mosaic gold, to amber at the brightest.
const RAMP: [number, [number, number, number]][] = [
  [0, [40, 49, 78]],
  [0.14, [80, 91, 122]],
  [0.3, [138, 147, 166]],
  [0.46, [217, 195, 160]],
  [0.66, [232, 192, 98]],
  [0.92, [242, 166, 90]],
  [1, [242, 166, 90]],
];

function colour(t: number): string {
  const v = Math.min(1, Math.max(0, t));
  for (let k = 1; k < RAMP.length; k++) {
    const [t1, c1] = RAMP[k];
    if (v <= t1) {
      const [t0, c0] = RAMP[k - 1];
      const f = (v - t0) / (t1 - t0);
      const mix = (a: number, b: number) => Math.round(a + (b - a) * f);
      return `rgb(${mix(c0[0], c1[0])},${mix(c0[1], c1[1])},${mix(c0[2], c1[2])})`;
    }
  }
  return "rgb(242,166,90)";
}

/** A stable pseudo-random number in [0, 1) for a grid cell (no Math.random, so builds match). */
function hash(i: number, j: number): number {
  const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

type Dot = { x: number; y: number; r: number; fill: string; opacity?: number };

function dots(): Dot[] {
  const out: Dot[] = [];
  for (let j = 0; j < ROWS; j++) {
    for (let i = 0; i < COLS; i++) {
      const x = (i + 0.5) * PITCH;
      const y = OY + (j + 0.5) * PITCH;
      const rowsAbove = HORIZON - 0.5 - j;

      if (j >= HORIZON) {
        // The ground: one row of light along the horizon, broken where the folders stand.
        if (j > HORIZON || inFolder(i, HORIZON - 1)) continue;
        const t = glow(x, 0) * 0.35;
        if (t > 0.03) out.push({ x, y, r: radius(t), fill: colour(t) });
        continue;
      }

      if (inFolder(i, j)) {
        // The folder fronts face away from the light: tiny dark dots, and a lit
        // rim along each top edge (the folder's 1px highlight, in dots).
        const rim = !inFolder(i, j - 1);
        if (rim) {
          const t = Math.min(1, 0.3 + 1.2 * glow(x, rowsAbove));
          out.push({ x, y, r: radius(t) * 0.5, fill: colour(0.5 + 0.3 * t) });
        } else {
          out.push({ x, y, r: 0.9, fill: "rgb(30,37,58)" });
        }
        continue;
      }

      const t = glow(x, rowsAbove);
      if (t > 0.012) {
        out.push({ x, y, r: radius(t), fill: colour(t) });
        continue;
      }

      // Sparse stars in the upper sky, kept clear of the text.
      const h = hash(i, j);
      const behindText = x < 900 && y < 260;
      if (!behindText && h > 0.972) {
        out.push({ x, y, r: 0.8 + 1.1 * hash(j, i), fill: "rgb(239,230,210)", opacity: 0.35 + 0.5 * hash(i + 7, j + 3) });
      }
    }
  }
  return out;
}

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          // Night sky: ink at the top, navy at the horizon, then dark ground.
          background: `linear-gradient(180deg, #04060b 0%, #0a0e1b 45%, #121729 ${((OY + HORIZON * PITCH) / H) * 100}%, #05070d ${((OY + HORIZON * PITCH) / H) * 100}%, #04060b 100%)`,
        }}
      >
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", top: 0, left: 0 }}>
          {dots().map((d, k) => (
            <circle key={k} cx={d.x} cy={d.y} r={d.r} fill={d.fill} fillOpacity={d.opacity ?? 1} />
          ))}
        </svg>

        <div
          style={{
            position: "absolute",
            top: 64,
            left: 7 * PITCH,
            right: 7 * PITCH,
            display: "flex",
            flexDirection: "column",
          }}
        >
          <div style={{ fontSize: 76, lineHeight: 1.05, letterSpacing: -1.5, color: "#efe6d2" }}>{SITE_NAME}</div>
          <div style={{ marginTop: 22, fontSize: 32, lineHeight: 1.35, color: "#d4d4d8" }}>{SITE_TAGLINE}</div>
        </div>

        <div
          style={{
            position: "absolute",
            left: 7 * PITCH,
            bottom: 40,
            fontSize: 22,
            color: "#a1a1aa",
          }}
        >
          {STUDENT_LED}
        </div>
      </div>
    ),
    { ...size },
  );
}
