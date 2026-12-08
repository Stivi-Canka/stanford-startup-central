import {
  inSignBox,
  SIGN_DOT,
  SIGN_FOOT,
  SIGN_H,
  SIGN_INNER,
  SIGN_PANEL,
  SIGN_POST,
  SIGN_STEM,
  SIGN_W,
} from "@/components/skyline/sign";
import { cn } from "@/lib/utils";

type Dot = { x: number; y: number; r: number; fill: string };

// The hero's About sign as halftone dots, one per design pixel, in the night
// scene's materials: sandstone frame and post, a dark panel with no dots, a
// pale "i". Computed once; the sign is small (8 x 16).
function signDots(panelOnly: boolean): Dot[] {
  const dots: Dot[] = [];
  const top = panelOnly ? SIGN_PANEL[3] : SIGN_H;
  for (let y = panelOnly ? SIGN_PANEL[1] : 0; y < top; y++) {
    for (let x = -SIGN_W / 2; x < SIGN_W / 2; x++) {
      const cx = x + SIGN_W / 2 + 0.5;
      const cy = top - y - 0.5;
      if (inSignBox(SIGN_STEM, x, y) || inSignBox(SIGN_DOT, x, y)) {
        dots.push({ x: cx, y: cy, r: 0.46, fill: "#efe6d2" });
      } else if (inSignBox(SIGN_PANEL, x, y) && !inSignBox(SIGN_INNER, x, y)) {
        dots.push({ x: cx, y: cy, r: 0.36, fill: "#d9c3a0" });
      } else if (!panelOnly && (inSignBox(SIGN_POST, x, y) || inSignBox(SIGN_FOOT, x, y))) {
        dots.push({ x: cx, y: cy, r: 0.32, fill: "#d9c3a0" });
      }
    }
  }
  return dots;
}

const FULL = signDots(false);
const PANEL = signDots(true);

/**
 * The About sign drawn as dots in SVG, decorative. `"sign"` is the whole sign
 * (post and panel, 8 x 16), used over the hero when the scene can't draw it;
 * `"panel"` is just the framed "i" (8 x 12), the mark on the About panel and
 * the About buttons. Size it with width/height classes; it keeps its aspect.
 */
export function SignMark({ variant = "sign", className }: { variant?: "sign" | "panel"; className?: string }) {
  const panel = variant === "panel";
  const dots = panel ? PANEL : FULL;
  const h = panel ? SIGN_PANEL[3] - SIGN_PANEL[1] : SIGN_H;
  return (
    <svg aria-hidden="true" focusable="false" viewBox={`0 0 ${SIGN_W} ${h}`} className={cn("block", className)}>
      {/* The dark panel behind the dots, so the "i" reads on any backdrop. */}
      <rect
        x={0}
        y={panel ? 0 : SIGN_H - SIGN_PANEL[3]}
        width={SIGN_W}
        height={SIGN_PANEL[3] - SIGN_PANEL[1]}
        rx={0.4}
        fill="#06080e"
        fillOpacity={0.85}
      />
      {dots.map((d) => (
        <circle key={`${d.x}-${d.y}`} cx={d.x} cy={d.y} r={d.r} fill={d.fill} />
      ))}
    </svg>
  );
}
