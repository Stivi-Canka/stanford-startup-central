// Day and night on the site follow the time at Stanford, not the visitor's
// clock: daytime (golden hour) runs from sunrise to sunset at Stanford, with a
// gradual blend of about 30 minutes at each. Visitors can pin Day or Night with
// the sky toggle (remembered in localStorage), and ?time=day or ?time=night
// overrides both for testing. Browser-only; nothing is fetched.

export type SkyMode = "auto" | "day" | "night";

const LAT = 37.4275;            // Stanford, degrees north
const LON = -122.1697;          // degrees east (west is negative)
const BLEND_MS = 30 * 60_000;   // dawn and dusk each blend over about 30 minutes
const FADE_MS = 1200;           // a manual switch fades instead of jumping
const STORAGE_KEY = "sky-mode";

const rad = Math.PI / 180;
const dateInStanford = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Los_Angeles",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/**
 * Sunrise and sunset at Stanford (ms since the epoch) on the Stanford calendar
 * date of `now`, from the standard sunrise equation (good to about a minute).
 */
export function stanfordSun(now: number): { rise: number; set: number } {
  const [y, m, d] = dateInStanford.format(now).split("-").map(Number);
  const julianDay = Date.UTC(y, m - 1, d) / 86_400_000 + 2440587.5;
  const n = Math.ceil(julianDay - 2451545.0 + 0.0008);
  const meanNoon = n - LON / 360;
  const M = (357.5291 + 0.98560028 * meanNoon) % 360;
  const C = 1.9148 * Math.sin(M * rad) + 0.02 * Math.sin(2 * M * rad) + 0.0003 * Math.sin(3 * M * rad);
  const lambda = (M + C + 180 + 102.9372) % 360;
  const transit = 2451545.0 + meanNoon + 0.0053 * Math.sin(M * rad) - 0.0069 * Math.sin(2 * lambda * rad);
  const sinDec = Math.sin(lambda * rad) * Math.sin(23.4397 * rad);
  const cosDec = Math.cos(Math.asin(sinDec));
  const cosHour = (Math.sin(-0.833 * rad) - Math.sin(LAT * rad) * sinDec) / (Math.cos(LAT * rad) * cosDec);
  const hourAngle = Math.acos(Math.min(1, Math.max(-1, cosHour))) / rad;
  const toMs = (julian: number) => (julian - 2440587.5) * 86_400_000;
  return { rise: toMs(transit - hourAngle / 360), set: toMs(transit + hourAngle / 360) };
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** How much it is day at Stanford: 0 at night, 1 by day, blending at sunrise and sunset. */
export function stanfordDay(now: number): number {
  const { rise, set } = stanfordSun(now);
  const half = BLEND_MS / 2;
  return smooth(rise - half, rise + half, now) * (1 - smooth(set - half, set + half, now));
}

// The visitor's choice, and the ?time= override.
let stored: SkyMode = "auto";
let override: SkyMode | null = null;
let loaded = false;
const listeners = new Set<() => void>();
let fadeFrom = -1;
let fadeStart = 0;

const isMode = (value: unknown): value is SkyMode => value === "auto" || value === "day" || value === "night";

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (isMode(saved)) stored = saved;
  } catch {
    // Storage can be unavailable (private windows, blocked site data); Auto it is.
  }
  const time = new URLSearchParams(window.location.search).get("time");
  if (time === "day" || time === "night") override = time;
  window.addEventListener("storage", (event) => {
    if (event.key === STORAGE_KEY && isMode(event.newValue) && event.newValue !== stored) {
      beginFade();
      stored = event.newValue;
      listeners.forEach((listener) => listener());
    }
  });
}

function target(now: number) {
  const mode = getSkyMode();
  return mode === "day" ? 1 : mode === "night" ? 0 : stanfordDay(now);
}

function beginFade() {
  fadeFrom = skyDay();
  fadeStart = performance.now();
}

/** The current mode: the ?time= override, else the visitor's choice, else Auto. */
export function getSkyMode(): SkyMode {
  load();
  return override ?? stored;
}

export function setSkyMode(mode: SkyMode) {
  load();
  if (mode === getSkyMode()) return;
  beginFade();
  override = null;
  stored = mode;
  try {
    window.localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // Not remembered, but it still applies to this page.
  }
  listeners.forEach((listener) => listener());
}

export function subscribeSkyMode(listener: () => void) {
  load();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * How much the sky should show day right now, 0..1. A manual switch fades over
 * about a second; pass instant (reduced motion) to skip the fade.
 */
export function skyDay(instant = false): number {
  const day = target(Date.now());
  if (instant || fadeFrom < 0) return day;
  const k = (performance.now() - fadeStart) / FADE_MS;
  if (k >= 1) {
    fadeFrom = -1;
    return day;
  }
  return fadeFrom + (day - fadeFrom) * k * k * (3 - 2 * k);
}

/** True while a manual switch is still fading. */
export function skyFading() {
  return fadeFrom >= 0 && performance.now() - fadeStart < FADE_MS;
}
