"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { decideCofounder, type CofounderChoice } from "@/app/actions/matching";
import { Button, buttonClass } from "@/components/paper/button";
import { EmptyState } from "@/components/paper/empty";
import { VerifiedBadge } from "@/components/paper/marks";
import { Monogram } from "@/components/paper/monogram";
import { useToast } from "@/components/paper/toast";
import { FOCUS, META } from "@/components/paper/tokens";
import { REASON } from "@/components/recommendations/parts";
import { cn } from "@/lib/utils";
import type { SuggestionCard } from "./data";

// Suggested cofounders as cards: who they are, what they bring and look for,
// when they're free, and one reason they're suggested. "Interested" says yes,
// "Not now" says no; either way the card leaves the list. A mutual yes
// refreshes the page so the match (with both emails) appears above.

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  if (!children) return null;
  return (
    <div className="grid grid-cols-[112px_1fr] gap-3 py-1 text-sm leading-5">
      <dt className={META}>{label}</dt>
      <dd className="min-w-0 text-ink [overflow-wrap:anywhere]">{children}</dd>
    </div>
  );
}

const joined = (items: readonly string[]) => (items.length ? items.join(", ") : null);

const fallbackName = (side: SuggestionCard["side"]) => (side === "founder" ? "A Stanford founder" : "A Stanford student");

function Card({
  s,
  headingLevel,
  onDone,
  cardRef,
}: {
  s: SuggestionCard;
  headingLevel: 3 | 4;
  onDone: (userId: string, message: string | null) => void;
  cardRef: (el: HTMLLIElement | null) => void;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  const [choice, setChoice] = useState<CofounderChoice | null>(null);
  const [error, setError] = useState<string | null>(null);
  const name = s.name ?? fallbackName(s.side);
  const Heading = headingLevel === 3 ? "h3" : "h4";
  const titleId = `suggestion-${s.userId}`;

  const decide = (next: CofounderChoice) => {
    if (pending) return;
    setError(null);
    setChoice(next);
    startTransition(async () => {
      const result = await decideCofounder(s.userId, next);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      if (next === "no") {
        onDone(s.userId, `${name} won't be suggested again.`);
        return;
      }
      if (result.mutual) {
        toast({ message: "It's a match", tone: "ok" });
        onDone(s.userId, null);
        router.refresh();
        return;
      }
      toast({ message: "Interest saved", tone: "ok" });
      onDone(s.userId, null);
    });
  };

  const meta = [s.side === "founder" ? "Founder" : "Student", s.affiliation].filter(Boolean).join(", ");

  return (
    <li
      ref={cardRef}
      tabIndex={-1}
      aria-labelledby={titleId}
      className={cn("rounded-paper border border-rule-strong bg-paper-sheet p-4 sm:p-5", FOCUS)}
    >
      <div className="flex items-start gap-3">
        <Monogram name={name} size="sm" tone="paper" />
        <div className="min-w-0 flex-1">
          <Heading id={titleId} className="flex flex-wrap items-center gap-2 text-base font-semibold leading-5 text-ink">
            <span className="min-w-0 [overflow-wrap:anywhere]">{name}</span>
            {s.verified && <VerifiedBadge compact />}
          </Heading>
          <p className={cn(META, "mt-1")}>{meta}</p>
          {s.headline && <p className="mt-2 text-[15px] leading-[22px] text-ink-2 [overflow-wrap:anywhere]">{s.headline}</p>}
        </div>
      </div>

      {s.reason && <p className={cn(REASON, "mt-3")}>{s.reason}</p>}

      <dl className="mt-3 border-t border-rule pt-3">
        <Row label="Major">{s.major}</Row>
        <Row label="Skills">{joined(s.skills)}</Row>
        <Row label="Brings">{joined(s.bring)}</Row>
        <Row label="Looking for">{joined(s.lookingFor)}</Row>
        <Row label={s.side === "founder" ? "Startup sectors" : "Industries"}>{joined(s.industries)}</Row>
        <Row label="Status">{s.status}</Row>
        <Row label="Availability">{s.availability}</Row>
      </dl>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          onClick={() => decide("yes")}
          loading={pending && choice === "yes"}
          disabled={pending && choice !== "yes"}
          aria-describedby={error ? `${titleId}-error` : undefined}
        >
          Interested
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => decide("no")}
          loading={pending && choice === "no"}
          disabled={pending && choice !== "no"}
        >
          Not now
        </Button>
      </div>
      <p id={`${titleId}-error`} aria-live="polite" className={error ? "mt-2 text-sm leading-5 text-danger" : "sr-only"}>
        {error}
      </p>
    </li>
  );
}

export function SuggestionList({
  suggestions,
  headingLevel = 3,
  emptyTitle = "No suggestions",
  emptyMessage,
  emptyAction,
}: {
  suggestions: SuggestionCard[];
  /** The level of each card's name heading (one below the section heading). */
  headingLevel?: 3 | 4;
  emptyTitle?: string;
  emptyMessage: string;
  /** What to do meanwhile. */
  emptyAction: { href: string; label: string };
}) {
  // Cards the viewer answered leave at once. The server's list (refreshed
  // after each choice) drops them too, so the two stay in step without
  // remounting the list and losing the keyboard position.
  const [removed, setRemoved] = useState<ReadonlySet<string>>(() => new Set());
  const items = suggestions.filter((s) => !removed.has(s.userId));
  const [announcement, setAnnouncement] = useState("");
  const cards = useRef(new Map<string, HTMLLIElement>());
  const listEnd = useRef<HTMLDivElement>(null);
  const focusNext = useRef<string | null | undefined>(undefined);

  // After a card leaves, move focus to the card that took its place (or past
  // the list), so keyboard and screen reader users don't lose their spot.
  useEffect(() => {
    if (focusNext.current === undefined) return;
    const target = focusNext.current ? cards.current.get(focusNext.current) : listEnd.current;
    focusNext.current = undefined;
    target?.focus();
  }, [removed]);

  const done = (userId: string, message: string | null) => {
    const index = items.findIndex((s) => s.userId === userId);
    const rest = items.filter((s) => s.userId !== userId);
    focusNext.current = rest[index]?.userId ?? rest[index - 1]?.userId ?? null;
    setRemoved((current) => new Set(current).add(userId));
    if (message) setAnnouncement(message);
  };

  return (
    <>
      {items.length === 0 ? (
        <div ref={listEnd} tabIndex={-1} className={cn("rounded-paper", FOCUS)}>
          <EmptyState
            title={emptyTitle}
            message={emptyMessage}
            action={
              <Link href={emptyAction.href} className={buttonClass({ variant: "secondary" })}>
                {emptyAction.label}
              </Link>
            }
          />
        </div>
      ) : (
        <ul className="space-y-4">
          {items.map((s) => (
            <Card
              key={s.userId}
              s={s}
              headingLevel={headingLevel}
              onDone={done}
              cardRef={(el) => {
                if (el) cards.current.set(s.userId, el);
                else cards.current.delete(s.userId);
              }}
            />
          ))}
        </ul>
      )}
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </>
  );
}
