import { Check, Mail } from "lucide-react";
import { VerifiedBadge } from "@/components/paper/marks";
import { Monogram } from "@/components/paper/monogram";
import { RelativeTime } from "@/components/paper/relative-time";
import { LINK, META } from "@/components/paper/tokens";
import { cn } from "@/lib/utils";
import type { MatchCard } from "./data";

// Mutual matches: both people said yes, so each sees the other's email.
// Emails come only from public.cofounder_matches().

export function MatchList({ matches, headingLevel = 3 }: { matches: MatchCard[]; headingLevel?: 3 | 4 }) {
  const Heading = headingLevel === 3 ? "h3" : "h4";
  return (
    <ul className="divide-y divide-rule border-y border-rule">
      {matches.map((m) => {
        const name = m.name ?? "Your match";
        return (
          <li key={m.userId} className="flex items-start gap-3 py-4">
            <Monogram name={name} size="sm" tone="paper" />
            <div className="min-w-0 flex-1">
              <Heading className="flex flex-wrap items-center gap-2 text-base font-semibold leading-5 text-ink">
                <span className="min-w-0 [overflow-wrap:anywhere]">{name}</span>
                {m.verified && <VerifiedBadge compact />}
              </Heading>
              {m.headline && <p className="mt-1 text-[15px] leading-[22px] text-ink-2 [overflow-wrap:anywhere]">{m.headline}</p>}
              <p className="mt-3 flex flex-wrap items-center gap-1.5 rounded-paper bg-paper-wash p-3 text-sm leading-5">
                <Check aria-hidden="true" className="size-4 text-ok" strokeWidth={1.5} />
                <strong className="font-semibold">You both said yes.</strong>
                {m.email ? (
                  <>
                    Write to them at
                    <a href={`mailto:${m.email}`} className={cn(LINK, "inline-flex items-center gap-1 [overflow-wrap:anywhere]")}>
                      <Mail aria-hidden="true" className="size-3.5 shrink-0" strokeWidth={1.5} />
                      {m.email}
                    </a>
                  </>
                ) : (
                  "They can see your email too."
                )}
              </p>
              {m.matchedAt && (
                <p className={cn(META, "mt-2")}>
                  <RelativeTime date={m.matchedAt} prefix="Matched" />
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
