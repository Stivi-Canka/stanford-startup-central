// An on-screen readout of how a halftone scene is running, for checking on a
// phone without developer tools: open any page with ?debug=sky. It shows
// whether WebGL is available, whether the browser asks for reduced motion,
// the frame rate actually drawn, and any error. Off unless asked for.

export type SkyDebug = {
  set: (key: string, value: unknown) => void;
  /** Count a drawn frame (for the measured frame rate). */
  frame: () => void;
  dispose: () => void;
};

export function createSkyDebug(name: string): SkyDebug | null {
  if (typeof window === "undefined" || new URLSearchParams(window.location.search).get("debug") !== "sky") return null;
  const values = new Map<string, string>();
  let frames = 0;
  let windowFrames = 0;
  let windowStart = performance.now();
  let fps = 0;

  const panel = document.createElement("pre");
  panel.setAttribute("aria-hidden", "true");
  Object.assign(panel.style, {
    position: "fixed",
    left: "8px",
    bottom: `${8 + document.querySelectorAll("[data-sky-debug]").length * 190}px`,
    zIndex: "9999",
    maxWidth: "calc(100vw - 16px)",
    margin: "0",
    padding: "8px 10px",
    font: "11px/1.45 ui-monospace, SFMono-Regular, Menlo, monospace",
    color: "#e4e4e7",
    background: "rgba(0,0,0,0.82)",
    border: "1px solid rgba(255,255,255,0.2)",
    borderRadius: "8px",
    whiteSpace: "pre-wrap",
    pointerEvents: "none",
  } satisfies Partial<CSSStyleDeclaration>);
  panel.dataset.skyDebug = name;
  document.body.appendChild(panel);

  const paint = () => {
    const now = performance.now();
    fps = (windowFrames * 1000) / Math.max(1, now - windowStart);
    windowFrames = 0;
    windowStart = now;
    const lines = [`[${name}]`, `frames drawn: ${frames}  (${fps.toFixed(1)}/s)`];
    for (const [key, value] of values) lines.push(`${key}: ${value}`);
    panel.textContent = lines.join("\n");
  };
  const timer = window.setInterval(paint, 1000);
  paint();

  return {
    set: (key, value) => {
      values.set(key, typeof value === "string" ? value : JSON.stringify(value));
    },
    frame: () => {
      frames++;
      windowFrames++;
    },
    dispose: () => {
      window.clearInterval(timer);
      panel.remove();
    },
  };
}

/** What the browser reports about WebGL, for the readout. */
export function describeGl(gl: WebGLRenderingContext | WebGL2RenderingContext | null) {
  if (!gl) return "none";
  const version = typeof WebGL2RenderingContext !== "undefined" && gl instanceof WebGL2RenderingContext ? "WebGL 2" : "WebGL 1";
  let renderer = String(gl.getParameter(gl.RENDERER) ?? "");
  try {
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    if (info) renderer = String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL) ?? renderer);
  } catch {
    // Not available everywhere; the basic RENDERER string will do.
  }
  const highp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT)?.precision ?? 0;
  return `${version}, ${renderer}, highp ${highp > 0 ? "yes" : "no"}`;
}
