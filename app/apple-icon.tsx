import { ImageResponse } from "next/og";

// The home-screen icon: the favicon's folder (app/icon.svg) drawn in more dots,
// sandstone at the top warming to amber at the bottom, on a faint dot field.
// iOS rounds the corners itself, so the tile is full-bleed.

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

const S = 180;
const PITCH = 14;
const BODY_COLS = 9;
const BODY_ROWS = 6;
const TAB_COLS = 3;

// Sandstone -> mosaic gold -> amber, by height in the folder (0 top, 1 bottom).
const RAMP: [number, [number, number, number]][] = [
  [0, [217, 195, 160]],
  [0.55, [232, 192, 98]],
  [1, [242, 166, 90]],
];

function colour(t: number): string {
  for (let k = 1; k < RAMP.length; k++) {
    const [t1, c1] = RAMP[k];
    if (t <= t1) {
      const [t0, c0] = RAMP[k - 1];
      const f = (t - t0) / (t1 - t0);
      const mix = (a: number, b: number) => Math.round(a + (b - a) * f);
      return `rgb(${mix(c0[0], c1[0])},${mix(c0[1], c1[1])},${mix(c0[2], c1[2])})`;
    }
  }
  return "rgb(242,166,90)";
}

type Dot = { x: number; y: number; r: number; fill: string };

function dots(): Dot[] {
  const out: Dot[] = [];
  const width = (BODY_COLS - 1) * PITCH;
  const height = BODY_ROWS * PITCH; // from the tab row (0) to the last body row
  const ox = (S - width) / 2;
  const oy = (S - height) / 2;
  const folder = new Set<string>();
  for (let i = 0; i < TAB_COLS; i++) folder.add(`${i},0`);
  for (let j = 1; j <= BODY_ROWS; j++) for (let i = 0; i < BODY_COLS; i++) folder.add(`${i},${j}`);

  // One grid for the whole tile, aligned with the folder's dots.
  const startI = -Math.ceil(ox / PITCH);
  const startJ = -Math.ceil(oy / PITCH);
  for (let j = startJ; oy + j * PITCH < S; j++) {
    for (let i = startI; ox + i * PITCH < S; i++) {
      const x = ox + i * PITCH;
      const y = oy + j * PITCH;
      if (x < 0 || y < 0) continue;
      if (folder.has(`${i},${j}`)) {
        const t = j / BODY_ROWS;
        out.push({ x, y, r: PITCH * (0.3 + 0.14 * t), fill: colour(t) });
      } else {
        out.push({ x, y, r: 1.3, fill: "rgb(36,44,68)" });
      }
    }
  }
  return out;
}

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#0b0f1c" }}>
        <svg width={S} height={S} viewBox={`0 0 ${S} ${S}`}>
          {dots().map((d, k) => (
            <circle key={k} cx={d.x} cy={d.y} r={d.r} fill={d.fill} />
          ))}
        </svg>
      </div>
    ),
    { ...size },
  );
}
