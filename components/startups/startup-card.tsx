import { SKY_CARD } from "@/components/page-sky/styles";
import { RaisingBadge, SectorTags, StageChip } from "@/components/startups/chips";
import { Monogram } from "@/components/startups/monogram";
import { formatMonth, type Milestone } from "@/lib/milestones";
import { displayHost, formatAdded, type Startup } from "@/lib/startups";
import { cn } from "@/lib/utils";
import { ArrowUpRight, CalendarDays, MapPin, Users } from "lucide-react";
import Link from "next/link";

/** The columns a card needs; select exactly these for lists of cards. */
export const STARTUP_CARD_COLUMNS =
  "id, name, one_liner, website, stage, sectors, location, founded_year, team_size, raising, created_at";

export type StartupCardData = Pick<
  Startup,
  | "id"
  | "name"
  | "one_liner"
  | "website"
  | "stage"
  | "sectors"
  | "location"
  | "founded_year"
  | "team_size"
  | "raising"
  | "created_at"
>;

// A faint gold halftone, like the church's mosaic, that fades in from the
// monogram's corner on hover.
const MOSAIC_STYLE: React.CSSProperties = {
  backgroundImage:
    "radial-gradient(rgba(253,224,140,0.16) 0.9px, transparent 1.2px), radial-gradient(120% 90% at 0% 0%, rgba(251,191,36,0.10), transparent 60%)",
  backgroundSize: "6px 6px, 100% 100%",
  maskImage: "radial-gradient(130% 100% at 0% 0%, #000 0%, transparent 65%)",
  WebkitMaskImage: "radial-gradient(130% 100% at 0% 0%, #000 0%, transparent 65%)",
};

/**
 * One startup in a grid: its monogram, name, one-liner, chips and details.
 * The whole card links to the startup's page (the name's link is stretched
 * over the card); the website link sits above that overlay. Fields left empty
 * are simply not shown. `latestMilestone` (from latestMilestones() in
 * lib/milestones-server.ts) adds one quiet line for the journey's latest step.
 */
export function StartupCard({
  startup,
  latestMilestone,
  className,
}: {
  startup: StartupCardData;
  latestMilestone?: Pick<Milestone, "kind" | "title" | "happened_on"> | null;
  className?: string;
}) {
  const location = startup.location?.trim();
  const oneLiner = startup.one_liner?.trim();
  const website = startup.website?.trim();
  const sectors = startup.sectors ?? [];
  const hasChips = Boolean(startup.stage) || Boolean(startup.raising);

  const details = [
    location && { key: "location", icon: MapPin, text: location },
    startup.founded_year != null && { key: "founded", icon: CalendarDays, text: `Founded ${startup.founded_year}` },
    startup.team_size != null && {
      key: "team",
      icon: Users,
      text: `Team of ${startup.team_size.toLocaleString("en-US")}`,
    },
  ].filter((d) => !!d);

  return (
    <article
      className={cn(
        SKY_CARD,
        "group relative flex h-full flex-col overflow-hidden p-5 sm:p-6",
        "transition-[box-shadow,border-color] duration-300 ease-out motion-safe:transition-[transform,box-shadow,border-color]",
        "hover:border-amber-200/25 hover:shadow-[0_28px_60px_-24px_rgba(0,0,0,0.75)] motion-safe:hover:-translate-y-0.5",
        "focus-within:border-amber-200/25 focus-within:shadow-[0_28px_60px_-24px_rgba(0,0,0,0.75)] motion-safe:focus-within:-translate-y-0.5",
        className,
      )}
    >
      {/* Gold sheen: a mosaic glow that fades in, a hairline along the top, and
          (with motion allowed) one soft band that sweeps across. Decorative. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-focus-within:opacity-100 group-hover:opacity-100"
        style={MOSAIC_STYLE}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-amber-200/50 to-transparent opacity-0 transition-opacity duration-500 group-focus-within:opacity-100 group-hover:opacity-100"
      />
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-y-0 -left-1/2 hidden w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-amber-200/[0.08] to-transparent opacity-0 motion-safe:block",
          // Transitions only while hovered, so it sweeps in once and snaps back unseen.
          "motion-safe:group-hover:translate-x-[300%] motion-safe:group-hover:opacity-100 motion-safe:group-hover:transition-[transform,opacity] motion-safe:group-hover:duration-[1400ms] motion-safe:group-hover:ease-out",
          "motion-safe:group-focus-within:translate-x-[300%] motion-safe:group-focus-within:opacity-100 motion-safe:group-focus-within:transition-[transform,opacity] motion-safe:group-focus-within:duration-[1400ms] motion-safe:group-focus-within:ease-out",
        )}
      />

      <div className="flex items-start gap-4">
        <Monogram name={startup.name} />
        <div className="min-w-0 flex-1">
          <h3 className="text-lg font-semibold leading-snug tracking-tight text-white">
            <Link
              href={`/startups/${startup.id}`}
              className={cn(
                "break-words transition-colors group-hover:text-amber-50",
                // Stretched over the whole card; the ring shows on that overlay.
                "after:absolute after:inset-0 after:rounded-2xl",
                "focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-amber-200",
              )}
            >
              {startup.name}
            </Link>
          </h3>
          {hasChips && (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <StageChip stage={startup.stage} />
              <RaisingBadge raising={startup.raising} />
            </div>
          )}
        </div>
      </div>

      <div className="mt-4 flex flex-1 flex-col gap-4">
        {oneLiner && <p className="line-clamp-3 leading-relaxed text-zinc-300">{oneLiner}</p>}
        <SectorTags sectors={sectors} />
        {details.length > 0 && (
          <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-zinc-300">
            {details.map(({ key, icon: Icon, text }) => (
              <li key={key} className="flex min-w-0 items-center gap-1.5">
                <Icon aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                <span className="truncate">{text}</span>
              </li>
            ))}
          </ul>
        )}
        {latestMilestone && (
          <p className="mt-auto flex min-w-0 items-center gap-2 text-sm text-zinc-300">
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-300 shadow-[0_0_8px_rgba(252,211,77,0.55)]"
            />
            <span className="sr-only">Latest milestone: </span>
            <span className="min-w-0 truncate">{latestMilestone.title}</span>
            <span aria-hidden="true" className="shrink-0 text-zinc-400">
              ·
            </span>
            <time dateTime={latestMilestone.happened_on.slice(0, 7)} className="shrink-0 text-zinc-400">
              {formatMonth(latestMilestone.happened_on)}
            </time>
          </p>
        )}
      </div>

      <div className="mt-5 flex items-center justify-between gap-3 border-t border-white/10 pt-4 text-sm">
        {website ? (
          <a
            href={website}
            target="_blank"
            rel="noopener noreferrer nofollow ugc"
            className="relative z-10 inline-flex min-w-0 items-center gap-1 rounded-sm text-zinc-300 underline decoration-white/30 underline-offset-4 transition-colors hover:text-white hover:decoration-amber-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200"
          >
            <span className="truncate">{displayHost(website)}</span>
            <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        ) : (
          <span />
        )}
        <p className="shrink-0 text-xs text-zinc-400">
          Added <time dateTime={startup.created_at}>{formatAdded(startup.created_at)}</time>
        </p>
      </div>
    </article>
  );
}
