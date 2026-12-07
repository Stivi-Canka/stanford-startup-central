import type { SkyView } from "@/lib/sky-time";

/**
 * What a halftone scene is showing. loading: nothing yet (the dark page shows
 * through for a moment). live: WebGL, animated or a still frame. still: the
 * pre-rendered still frame on a 2D canvas (no or failed WebGL). backdrop: even
 * that couldn't load, so a gradient in the scene's colours.
 */
export type SceneMode = "loading" | "live" | "still" | "backdrop";

/** The last-resort gradients: the scenes' sky colours, night and golden hour. */
export const BACKDROP: Record<"hero" | "sky", Record<SkyView, string>> = {
  hero: {
    night: "linear-gradient(to bottom, #050811 0%, #0b1022 55%, #121a33 78%, #04060b 80%)",
    day: "linear-gradient(to bottom, #08102f 0%, #30294d 40%, #9e5c26 76%, #05060c 80%)",
  },
  sky: {
    night: "linear-gradient(to bottom, #050811 0%, #0f1426 100%)",
    day: "linear-gradient(to bottom, #08102f 0%, #30294d 70%, #85502a 100%)",
  },
};
