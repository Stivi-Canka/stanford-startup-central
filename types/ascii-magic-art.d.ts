// ascii-magic-art ships plain ES modules without type declarations.
// These cover only the parts this app imports.

declare module "ascii-magic-art/runtime/player.js" {
  export interface PieceModule {
    meta: { cols: number; rows: number; cell?: string; [key: string]: unknown };
    default: (...args: never[]) => unknown;
  }

  export interface PlayOptions {
    speed?: number;
    /** Hold one frame. Defaults to the visitor's prefers-reduced-motion setting. */
    still?: boolean;
    look?: { look?: string; chars?: string; mono?: boolean; all?: boolean };
    maxFps?: number;
  }

  /** Draws the piece onto a canvas inserted after `pre`. Returns a stop function. */
  export function play(
    pre: HTMLPreElement,
    piece: PieceModule,
    opts?: PlayOptions,
  ): () => void;
}

declare module "ascii-magic-art/runtime/canvas.js" {
  /** Width of one monospace cell as a fraction of the font size. */
  export const CELL_W: number;
  /** Cell height / width for a piece. */
  export function cellAspect(meta: { cell?: string }): number;
}

declare module "ascii-magic-art/pieces/*" {
  export const meta: {
    slug: string;
    name: string;
    cols: number;
    rows: number;
    fps: number;
    cell?: string;
    [key: string]: unknown;
  };
  const create: (...args: never[]) => unknown;
  export default create;
}
