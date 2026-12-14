// Deterministic absolute date formatting (SSR-safe under cacheComponents and
// partialPrefetching — never reads the current clock) paired with pure relative
// date formatting that takes `nowMs` explicitly from client effects.

const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;
const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Deterministic UTC short date like "Dec 7, 2026".
 * Accepts ISO timestamps or "YYYY-MM-DD" date-only strings.
 * Safe in Server Components because it never reads the system clock.
 */
export function formatAbsoluteDate(input: string): string {
  const trimmed = input.trim();
  const dateOnly = DATE_ONLY.exec(trimmed);
  if (dateOnly) {
    const year = Number(dateOnly[1]);
    const month = Number(dateOnly[2]);
    const day = Number(dateOnly[3]);
    const label = SHORT_MONTHS[month - 1];
    if (label && day >= 1 && day <= 31) return `${label} ${day}, ${year}`;
  }
  const ms = Date.parse(trimmed);
  if (!Number.isFinite(ms)) return input;
  const parsed = new Date(ms);
  return `${SHORT_MONTHS[parsed.getUTCMonth()]} ${parsed.getUTCDate()}, ${parsed.getUTCFullYear()}`;
}

function formatDayDistance(diffDays: number): string {
  if (diffDays <= 0) return "today";
  if (diffDays === 1) return "yesterday";
  if (diffDays < 7) return `${diffDays} days ago`;
  if (diffDays < 30) {
    const weeks = Math.floor(diffDays / 7);
    return weeks === 1 ? "1 week ago" : `${weeks} weeks ago`;
  }
  if (diffDays < 365) {
    const months = Math.floor(diffDays / 30);
    return months === 1 ? "1 month ago" : `${months} months ago`;
  }
  const years = Math.floor(diffDays / 365);
  return years === 1 ? "1 year ago" : `${years} years ago`;
}

/**
 * Relative date string ("just now", "5 minutes ago", "3 hours ago", "yesterday",
 * "2 days ago", "3 weeks ago", "2 months ago", "1 year ago") computed against an
 * explicit `nowMs` timestamp. Never call with `Date.now()` during SSR.
 */
export function formatRelativeDate(input: string, nowMs: number): string {
  const trimmed = input.trim();
  const dateOnly = DATE_ONLY.exec(trimmed);
  if (dateOnly) {
    const year = Number(dateOnly[1]);
    const month = Number(dateOnly[2]);
    const day = Number(dateOnly[3]);
    const now = new Date(nowMs);
    const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    const targetUtc = Date.UTC(year, month - 1, day);
    const diffDays = Math.round((todayUtc - targetUtc) / 86_400_000);
    if (diffDays < 0) return formatAbsoluteDate(trimmed);
    return formatDayDistance(diffDays);
  }

  const ms = Date.parse(trimmed);
  if (!Number.isFinite(ms)) return input;

  const diffMs = nowMs - ms;
  if (diffMs < -60_000) return formatAbsoluteDate(trimmed);

  const diffSec = Math.max(0, Math.floor(diffMs / 1000));
  if (diffSec < 60) return "just now";
  if (diffSec < 3600) {
    const mins = Math.floor(diffSec / 60);
    return mins === 1 ? "1 minute ago" : `${mins} minutes ago`;
  }
  if (diffSec < 86_400) {
    const hours = Math.floor(diffSec / 3600);
    return hours === 1 ? "1 hour ago" : `${hours} hours ago`;
  }

  const diffDays = Math.floor(diffSec / 86_400);
  return formatDayDistance(diffDays);
}
