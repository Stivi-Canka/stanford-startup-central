// Cofounder matching (Milestone 5): shared labels and the one-line reason
// shown with each suggestion. Ranking happens in the database
// (public.cofounder_suggestions); contact emails come only from
// public.cofounder_matches(), for a mutual yes.

import { cofounderSkillLabel } from "@/lib/profiles";
import { sectorLabel } from "@/lib/startups";

/** Most reasons a suggestion or recommendation names ("Matches: Technical, Climate"). */
const REASON_PARTS = 3;

/** One concise reason, e.g. "Matches: Technical, Design, Climate". Null when nothing overlaps. */
export function matchReason(complements: readonly string[], sharedIndustries: readonly string[]): string | null {
  const parts = [...complements.map(cofounderSkillLabel), ...sharedIndustries.map(sectorLabel)].filter(Boolean);
  if (parts.length === 0) return null;
  return `Matches: ${parts.slice(0, REASON_PARTS).join(", ")}`;
}

/** "Matches: Climate, Seed" for a recommendation, from already-labelled parts. */
export function reasonFrom(parts: readonly (string | null | undefined)[]): string | null {
  const clean = parts.filter((p): p is string => Boolean(p));
  return clean.length ? `Matches: ${clean.slice(0, REASON_PARTS).join(", ")}` : null;
}

export const COFOUNDER_DECISIONS_PER_DAY = 30;
