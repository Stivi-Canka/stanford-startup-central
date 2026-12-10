// The hero's daytime flyover, in CSS px from the canvas's top left: the red
// banner plane. The shader draws it by lighting dots on the fixed grid, so it
// moves smoothly without moving the grid.

import { BANNER_ROWS, bannerBitmap } from "./banner";

export type Vec4 = [number, number, number, number];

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
