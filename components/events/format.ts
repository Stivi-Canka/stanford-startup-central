// Event dates, always in Stanford's time zone with the zone shown ("PST" or
// "PDT"), so every visitor reads the same wall-clock time. Pure and
// deterministic (never reads the clock), so safe in Server Components.

export const EVENT_TIME_ZONE = "America/Los_Angeles";
export const EVENTS_PATH = "/events";
export const eventHref = (id: string) => `${EVENTS_PATH}/${id}`;

const DAY = new Intl.DateTimeFormat("en-US", {
  timeZone: EVENT_TIME_ZONE,
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric",
});
const TIME = new Intl.DateTimeFormat("en-US", { timeZone: EVENT_TIME_ZONE, hour: "numeric", minute: "2-digit" });
const TIME_ZONE = new Intl.DateTimeFormat("en-US", {
  timeZone: EVENT_TIME_ZONE,
  hour: "numeric",
  minute: "2-digit",
  timeZoneName: "short",
});
const SHORT_DAY = new Intl.DateTimeFormat("en-US", {
  timeZone: EVENT_TIME_ZONE,
  month: "short",
  day: "numeric",
  year: "numeric",
});

const parse = (iso: string | null | undefined) => {
  if (!iso) return null;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? new Date(ms) : null;
};

/**
 * "Thu, Jan 14, 2027, 6:00 PM to 8:30 PM PST" (same day), "Thu, Jan 14, 2027,
 * 6:00 PM PST to Fri, Jan 15, 2027, 2:00 PM PST" (across days), or the start
 * alone when there is no end.
 */
export function formatEventRange(startsAt: string, endsAt: string | null): string {
  const start = parse(startsAt);
  if (!start) return "";
  const end = parse(endsAt);
  if (!end || end.getTime() === start.getTime()) return `${DAY.format(start)}, ${TIME_ZONE.format(start)}`;
  if (DAY.format(start) === DAY.format(end)) {
    return `${DAY.format(start)}, ${TIME.format(start)} to ${TIME_ZONE.format(end)}`;
  }
  return `${DAY.format(start)}, ${TIME_ZONE.format(start)} to ${DAY.format(end)}, ${TIME_ZONE.format(end)}`;
}

/** "Jan 10, 2027, 11:59 PM PST": when applications close. */
export function formatEventMoment(iso: string): string {
  const at = parse(iso);
  return at ? `${SHORT_DAY.format(at)}, ${TIME_ZONE.format(at)}` : "";
}

/** "Jan 14, 2027": a short date in Stanford's time zone. */
export function formatEventDay(iso: string): string {
  const at = parse(iso);
  return at ? SHORT_DAY.format(at) : "";
}
