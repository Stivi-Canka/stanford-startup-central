// Daytime flyovers, in CSS px from the canvas's top left: the hero's red banner
// plane and the page sky's gulls. Shaders draw them by lighting dots on the
// fixed grid, so they move smoothly without moving the grid.

import { BANNER_ROWS, bannerBitmap } from "./banner";

export type Vec4 = [number, number, number, number];

const between = (a: number, b: number) => a + Math.random() * (b - a);

export type Gull = {
  start: number;      // scene clock, s
  x0: number;         // CSS px
  y: number;
  dir: 1 | -1;
  span: number;       // wingspan, dots
  speed: number;      // CSS px per s
  phase: number;
  cell: number;       // dot spacing, CSS px
};

/** A gull, or now and then two flying together, crossing at height y. */
export function newGulls(t: number, o: { width: number; cell: number; y: number; span: number; speed: number }): Gull[] {
  const dir = Math.random() < 0.5 ? 1 : -1;
  const margin = o.span * o.cell;
  const lead: Gull = {
    start: t, x0: dir > 0 ? -margin : o.width + margin, y: o.y, dir, span: o.span,
    speed: o.speed * between(0.9, 1.1), phase: Math.random() * 6.28, cell: o.cell,
  };
  if (Math.random() > 0.3) return [lead];
  // A second gull a little behind and above, slightly smaller, on its own wingbeat.
  const second: Gull = {
    ...lead, x0: lead.x0 - dir * 1.7 * margin, y: o.y - 0.55 * margin, span: o.span * 0.85, phase: lead.phase + 1.9,
  };
  return [lead, second];
}

/** Wing position, -1 (down) .. 1 (up): slow wingbeats, then glides with wings slightly raised. */
function wings(age: number, phase: number) {
  const beat = 0.5 + 0.5 * Math.sin((age * 2 * Math.PI) / 4.2 + phase);
  const flapping = beat * beat * (3 - 2 * beat);
  return 0.25 * (1 - flapping) + flapping * Math.sin(age * 2 * Math.PI * 1.1 + phase * 3);
}

/** The gull's shader uniform at time t (x, y, signed wingspan, wing position), or null once it has left. */
export function gullAt(g: Gull, t: number, width: number): Vec4 | null {
  const age = t - g.start;
  const x = g.x0 + g.dir * g.speed * age;
  const margin = g.span * g.cell * 2;
  if ((g.dir > 0 && x > width + margin) || (g.dir < 0 && x < -margin)) return null;
  const y = g.y + Math.sin(age * 0.45 + g.phase) * g.cell * 1.2;   // a gentle rise and fall
  return [x, y, g.dir * g.span, wings(age, g.phase)];
}

export type Plane = {
  start: number;
  dir: 1 | -1;
  y: number;          // fuselage centre, CSS px
  speed: number;
  cell: number;
  bannerWidth: number;  // dots
  text: Uint8Array;
};

const NOSE_TO_BANNER = 18;   // dots from the plane's nose to the banner's near edge

/**
 * The plane always flies right to left, towing the banner behind it to its
 * right. The text reads left to right from the plane, so the words come into
 * view in reading order as it enters.
 */
export function newPlane(t: number, o: { cell: number; y: number; speed: number; message: string }): Plane {
  const { data, width } = bannerBitmap(o.message);
  return { start: t, dir: -1, y: o.y, speed: o.speed, cell: o.cell, bannerWidth: width, text: data };
}

/** The plane (x, y, direction, opacity) and its banner (left, top, width and height in dots), or null once past. */
export function planeAt(pl: Plane, t: number, width: number): { plane: Vec4; banner: Vec4 } | null {
  const c = pl.cell;
  const length = (NOSE_TO_BANNER + pl.bannerWidth + 4) * c;   // nose to the banner's far end
  const travel = pl.speed * (t - pl.start);
  // Enters with the nose just off one edge; done once the banner's far end has left the other.
  const nose = pl.dir > 0 ? -8 * c + travel : width + 8 * c - travel;
  if (travel > width + length + 16 * c) return null;
  const near = nose - pl.dir * NOSE_TO_BANNER * c;
  const left = pl.dir > 0 ? near - pl.bannerWidth * c : near;
  const top = pl.y - (BANNER_ROWS / 2 - 0.5) * c;
  return { plane: [nose, pl.y, pl.dir, 1], banner: [left, top, pl.bannerWidth, BANNER_ROWS] };
}

/** Pick a message, not the same as last time. */
export function pickMessage(messages: string[], last: string | null) {
  const choices = messages.filter((m) => m !== last);
  return choices[Math.floor(Math.random() * choices.length)];
}
