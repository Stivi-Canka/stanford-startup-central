// WebGL context helpers shared by the homepage scene (renderer.ts) and the
// backdrop (components/backdrop/renderer.ts).

export type GL = WebGLRenderingContext | WebGL2RenderingContext;

/**
 * A WebGL 2 (or 1) context for the halftone scenes, or null when there is
 * none (as in Chrome with graphics acceleration off). Never throws. `software`
 * is true when only a slow context with a major performance caveat (software
 * rendering) was available: good for one still frame, not for animation.
 */
export function createContext(canvas: HTMLCanvasElement): { gl: GL; software: boolean } | null {
  const base: WebGLContextAttributes = { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "low-power" };
  let reason = "";
  const onError = (event: Event) => {
    reason = (event as WebGLContextEvent).statusMessage || reason;
  };
  canvas.addEventListener("webglcontextcreationerror", onError);
  try {
    for (const software of [false, true]) {
      const opts = { ...base, failIfMajorPerformanceCaveat: !software };
      const gl =
        (canvas.getContext("webgl2", opts) as WebGL2RenderingContext | null) ??
        (canvas.getContext("webgl", opts) as WebGLRenderingContext | null);
      if (gl && !gl.isContextLost()) return { gl, software };
    }
    console.info(`Halftone sky: WebGL unavailable${reason ? ` (${reason})` : ""}; showing the still frame.`);
    return null;
  } catch (error) {
    console.info("Halftone sky: WebGL unavailable; showing the still frame.", error);
    return null;
  } finally {
    canvas.removeEventListener("webglcontextcreationerror", onError);
  }
}

/** The largest canvas side this context can draw to. */
export function maxCanvasSide(gl: GL) {
  const viewport = gl.getParameter(gl.MAX_VIEWPORT_DIMS) as Int32Array | null;
  return Math.min(
    (gl.getParameter(gl.MAX_TEXTURE_SIZE) as number) || 4096,
    (gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) as number) || 4096,
    viewport?.[0] || 4096,
    viewport?.[1] || 4096,
  );
}
