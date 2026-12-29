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
const DAY_NO_YEAR = new Intl.DateTimeFormat("en-US", {
  timeZone: EVENT_TIME_ZONE,
  weekday: "short",
  month: "short",
  day: "numeric",
});
const YEAR = new Intl.DateTimeFormat("en-US", { timeZone: EVENT_TIME_ZONE, year: "numeric" });
const CLOCK = new Intl.DateTimeFormat("en-US", {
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

// No-break spaces hold each date and each time together ("8:30 PM PST"), so a
// narrow column wraps a range only at its " · " or " – ", never leaving the
// zone or the year on a line of its own.
const NBSP = "\u00a0";
const keep = (s: string) => s.replace(/ /g, NBSP);

const parse = (iso: string | null | undefined) => {
  if (!iso) return null;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? new Date(ms) : null;
};

/** "6:00", "PM" and "PST" for a moment, in Stanford's time zone. */
function clock(at: Date) {
  const parts = CLOCK.formatToParts(at);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? "";
  return { time: `${part("hour")}:${part("minute")}`, period: part("dayPeriod"), zone: part("timeZoneName") };
}

const join = (...words: string[]) => words.filter(Boolean).join(NBSP);

/**
 * "Thu, Jan 14, 2027 · 6:00–8:30 PM PST" (same day; "11:00 AM–1:00 PM PST"
 * across noon), "Thu, Jan 14, 6:00 PM – Fri, Jan 15, 2027, 2:00 PM PST"
 * (across days: the year and zone once when they're shared), or
 * "Thu, Jan 14, 2027 · 6:00 PM PST" when there is no end.
 */
export function formatEventRange(startsAt: string, endsAt: string | null): string {
  const start = parse(startsAt);
  if (!start) return "";
  const from = clock(start);
  const end = parse(endsAt);
  if (!end || end.getTime() === start.getTime()) return `${keep(DAY.format(start))} · ${join(from.time, from.period, from.zone)}`;
  const to = clock(end);
  const sameZone = from.zone === to.zone;
  if (DAY.format(start) === DAY.format(end)) {
    const startTime = sameZone && from.period === to.period ? from.time : join(from.time, from.period, sameZone ? "" : from.zone);
    return `${keep(DAY.format(start))} · ${startTime}–\u2060${join(to.time, to.period, to.zone)}`;
  }
  const sameYear = YEAR.format(start) === YEAR.format(end);
  const startDay = sameYear ? DAY_NO_YEAR.format(start) : DAY.format(start);
  const startTime = join(from.time, from.period, sameYear && sameZone ? "" : from.zone);
  return `${keep(`${startDay}, ${startTime}`)} – ${keep(`${DAY.format(end)}, ${join(to.time, to.period, to.zone)}`)}`;
}

/** "Jan 10, 2027, 11:59 PM PST": when applications close. */
export function formatEventMoment(iso: string): string {
  const at = parse(iso);
  if (!at) return "";
  const { time, period, zone } = clock(at);
  return `${SHORT_DAY.format(at)}, ${join(time, period, zone)}`;
}

/** "Jan 14, 2027": a short date in Stanford's time zone. */
export function formatEventDay(iso: string): string {
  const at = parse(iso);
  return at ? SHORT_DAY.format(at) : "";
}
