// Event times are entered and shown in Stanford time (America/Los_Angeles),
// whatever the admin's own clock says. The form's datetime-local values
// ("2026-12-14T18:00") are converted to ISO timestamps on the server. Pure
// functions: they never read the clock, so server components can use them.

export const EVENT_TIME_ZONE = "America/Los_Angeles";

const LOCAL = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;

const PARTS = new Intl.DateTimeFormat("en-US", {
  timeZone: EVENT_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** The wall-clock fields in Stanford time at an instant. */
function pacificParts(ms: number) {
  const out: Record<string, number> = {};
  for (const part of PARTS.formatToParts(new Date(ms))) {
    if (part.type !== "literal") out[part.type] = Number(part.value);
  }
  return {
    year: out.year,
    month: out.month,
    day: out.day,
    // Some engines print midnight as 24 even with h23.
    hour: out.hour === 24 ? 0 : out.hour,
    minute: out.minute,
  };
}

/** How far Stanford's wall clock is from UTC at an instant, in ms (negative). */
function offsetAt(ms: number): number {
  const p = pacificParts(ms);
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(ms / 60_000) * 60_000;
}

/** "2026-12-14T18:00" in Stanford time to an ISO timestamp, or null when it isn't a real date and time. */
export function pacificLocalToIso(local: string): string | null {
  const m = LOCAL.exec(local.trim());
  if (!m) return null;
  const [year, month, day, hour, minute] = m.slice(1).map(Number);
  if (year < 2000 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59) {
    return null;
  }
  const asUtc = Date.UTC(year, month - 1, day, hour, minute);
  // Reject Feb 30 and the like (Date.UTC rolls them over).
  const check = new Date(asUtc);
  if (check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) return null;
  // Two passes settle the offset across daylight saving changes.
  let ms = asUtc - offsetAt(asUtc);
  ms = asUtc - offsetAt(ms);
  return new Date(ms).toISOString();
}

const pad = (n: number) => String(n).padStart(2, "0");

/** An ISO timestamp as a datetime-local value in Stanford time ("" for none). */
export function isoToPacificLocal(iso: string | null | undefined): string {
  if (!iso) return "";
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return "";
  const p = pacificParts(ms);
  return `${p.year}-${pad(p.month)}-${pad(p.day)}T${pad(p.hour)}:${pad(p.minute)}`;
}

const DISPLAY = new Intl.DateTimeFormat("en-US", {
  timeZone: EVENT_TIME_ZONE,
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZoneName: "short",
});

const DISPLAY_TIME = new Intl.DateTimeFormat("en-US", {
  timeZone: EVENT_TIME_ZONE,
  hour: "numeric",
  minute: "2-digit",
  timeZoneName: "short",
});

/** "Mon, Dec 14, 2026, 6:00 PM PST" in Stanford time. */
export function formatPacific(iso: string): string {
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? DISPLAY.format(new Date(ms)) : iso;
}

/** An event's dates: the end shows only its time when it's on the same day. */
export function formatEventDates(startsAt: string, endsAt: string | null): string {
  const start = formatPacific(startsAt);
  if (!endsAt) return start;
  const startDay = isoToPacificLocal(startsAt).slice(0, 10);
  const endDay = isoToPacificLocal(endsAt).slice(0, 10);
  const ms = Date.parse(endsAt);
  if (!Number.isFinite(ms)) return start;
  return `${start} to ${startDay === endDay ? DISPLAY_TIME.format(new Date(ms)) : formatPacific(endsAt)}`;
}
