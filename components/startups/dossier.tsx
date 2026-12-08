import { ArrowUpRight, EyeOff } from "lucide-react";
import Link from "next/link";
import { CopyLinkButton } from "@/components/catalogue/copy-link";
import { CAT_FOCUS, CAT_META, DOSSIER_PAPER, dossierTitleId } from "@/components/catalogue/styles";
import { StartupEmblem } from "@/components/startups/emblem";
import { RaisingMark } from "@/components/startups/raising-mark";
import { StageMeter } from "@/components/startups/stage-meter";
import { catalogueHref } from "@/lib/catalogue";
import { displayHost, formatAdded, formatDate, isSector, sectorLabel, startupHref, type Founder, type Startup } from "@/lib/startups";
import { wasEdited, type PublicUpdate } from "@/lib/updates";
import { cn } from "@/lib/utils";

// INTERFACE OWNED BY THE INTEGRATOR; IMPLEMENTATION OWNED BY WORKSTREAM C (catalogue).
// Used by the full-page dossier (/startups/[slug]) and the intercepted overlay.
//
// The full record of one startup (DESIGN.md §1.5): a sheet of dark paper with
// the mark, name and one-liner, the Follow and copy-link actions, the record's
// fields (mono labels, only the ones filled in) and the updates timeline,
// newest first. Everything from the database renders as plain text.

export type DossierStartup = Pick<
  Startup,
  | "id"
  | "slug"
  | "name"
  | "one_liner"
  | "website"
  | "stage"
  | "sectors"
  | "location"
  | "founded_year"
  | "team_size"
  | "raising"
  | "logo_path"
  | "listed"
  | "created_at"
  | "updated_at"
> & { founders: Founder[] };

export type DossierProps = {
  startup: DossierStartup;
  /** Newest first. */
  updates: PublicUpdate[];
  /**
   * The Follow control, rendered by the caller (it reads the session):
   * usually <Suspense fallback={...}><FollowControl .../></Suspense>.
   */
  followSlot?: React.ReactNode;
  /** "page": the direct URL; "overlay": inside the catalogue's dialog. */
  variant: "page" | "overlay";
  /** id for the name heading, so a dialog can use aria-labelledby. */
  headingId?: string;
  className?: string;
};

/** How many updates a dossier shows (the newest). Callers fetch at most this many. */
export const DOSSIER_UPDATES_LIMIT = 50;

/** The mark's side on a dossier, in px (the skeleton reserves the same). */
export const DOSSIER_EMBLEM_SIZE = 80;

/** The website as a safe link target: http(s) only, else null (never rendered). */
function safeWebsite(url: string | null): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:" ? parsed.href : null;
  } catch {
    return null;
  }
}

const people = (n: number) => `${n.toLocaleString("en-US")} ${n === 1 ? "person" : "people"}`;

export function Dossier({ startup, updates, followSlot, variant, headingId, className }: DossierProps) {
  const titleId = headingId ?? dossierTitleId(variant, startup.slug);
  const Title = variant === "page" ? "h1" : "h2";
  const Section = variant === "page" ? "h2" : "h3";
  const Entry = variant === "page" ? "h3" : "h4";
  const website = safeWebsite(startup.website);
  const sectors = startup.sectors.filter(isSector);

  const fields: { label: string; value: React.ReactNode; wide?: boolean }[] = [];
  if (startup.stage) fields.push({ label: "Stage", value: <StageMeter stage={startup.stage} /> });
  if (sectors.length > 0) {
    fields.push({
      label: sectors.length === 1 ? "Sector" : "Sectors",
      value: (
        <ul className="flex flex-wrap gap-x-3 gap-y-1">
          {sectors.map((sector) => (
            <li key={sector}>
              <Link
                href={catalogueHref({ sector })}
                className={cn(
                  "rounded-sm underline decoration-white/20 underline-offset-4 transition-colors hover:text-white hover:decoration-amber-200",
                  CAT_FOCUS,
                )}
              >
                {sectorLabel(sector)}
                <span className="sr-only"> (browse this sector)</span>
              </Link>
            </li>
          ))}
        </ul>
      ),
    });
  }
  if (startup.raising !== null) {
    fields.push({
      label: "Fundraising",
      value: startup.raising ? <RaisingMark label="Raising now" className="text-sm" /> : "Not raising",
    });
  }
  if (startup.location) fields.push({ label: "Location", value: startup.location });
  if (startup.founded_year !== null) fields.push({ label: "Founded", value: String(startup.founded_year) });
  if (startup.team_size !== null) fields.push({ label: "Team", value: people(startup.team_size) });
  if (startup.founders.length > 0) {
    fields.push({
      label: startup.founders.length === 1 ? "Founder" : "Founders",
      wide: true,
      value: (
        <ul className="space-y-2.5">
          {startup.founders.map((founder, i) => (
            <li key={`${i}-${founder.name}`} className="min-w-0">
              <span className="block break-words text-zinc-100">{founder.name}</span>
              {founder.program && <span className="block break-words text-sm text-zinc-400">{founder.program}</span>}
            </li>
          ))}
        </ul>
      ),
    });
  }

  return (
    <article
      aria-labelledby={titleId}
      className={cn(
        "relative rounded-md text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.08)] ring-1 ring-white/[0.06]",
        DOSSIER_PAPER,
        // The index tab, as on the folder it came out of.
        variant === "overlay" ? "sm:mt-7" : "mt-7",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          DOSSIER_PAPER,
          "absolute -top-7 left-5 h-7 max-w-[60%] truncate rounded-t-md px-3 pt-[7px] text-xs font-semibold tracking-tight text-zinc-300 shadow-[inset_0_1px_0_rgb(255_255_255/0.08)] sm:left-8",
          variant === "overlay" && "max-sm:hidden",
        )}
      >
        {startup.name}
      </span>

      {startup.listed === false && (
        <div
          className={cn(
            "flex items-start gap-3 rounded-t-md border-b border-amber-200/20 bg-amber-200/[0.06] px-5 py-3 text-sm text-amber-50 sm:px-8",
            // Clear of the overlay's close button.
            variant === "overlay" && "pr-16 sm:pr-20",
          )}
        >
          <EyeOff aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-amber-200" strokeWidth={1.75} />
          <p>
            <strong className="font-semibold">Unlisted: only you can see this.</strong>{" "}
            <Link href="/dashboard/startup/visibility" className={cn("underline decoration-amber-200/50 underline-offset-4 hover:decoration-amber-200", CAT_FOCUS, "rounded-sm")}>
              Change visibility
            </Link>
          </p>
        </div>
      )}

      <header className={cn("px-5 pt-7 sm:px-8 sm:pt-9", variant === "overlay" && "pr-16 sm:pr-20")}>
        <div className="flex items-start gap-4 sm:gap-6">
          <StartupEmblem id={startup.id} name={startup.name} logoPath={startup.logo_path} size={DOSSIER_EMBLEM_SIZE} priority />
          <div className="min-w-0 flex-1 pt-1">
            <Title id={titleId} className="break-words text-3xl font-semibold leading-[1.1] tracking-tight sm:text-4xl">
              {startup.name}
            </Title>
            <p className="mt-3 max-w-xl break-words text-lg leading-snug text-zinc-200">{startup.one_liner}</p>
          </div>
        </div>

        <div className="mt-7 flex flex-wrap items-start gap-3">
          {followSlot}
          <CopyLinkButton path={startupHref(startup.slug)} />
          {website && (
            <a
              href={website}
              target="_blank"
              rel="noopener noreferrer nofollow ugc"
              className={cn(
                "inline-flex h-10 items-center gap-1.5 rounded-md px-2 text-sm text-zinc-200 underline decoration-white/30 underline-offset-4 transition-colors hover:text-white hover:decoration-amber-200 [@media(pointer:coarse)]:h-11",
                CAT_FOCUS,
              )}
            >
              {displayHost(website)}
              <ArrowUpRight aria-hidden="true" className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          )}
        </div>
      </header>

      <div
        className={cn(
          "mt-8 border-t border-white/[0.08]",
          fields.length > 0 && "md:grid md:grid-cols-[minmax(0,14rem)_minmax(0,1fr)]",
        )}
      >
        {fields.length > 0 && (
          <section aria-labelledby={`${titleId}-record`} className="px-5 py-7 sm:px-8 md:border-r md:border-white/[0.08] md:pr-6">
            <Section id={`${titleId}-record`} className="sr-only">
              Details
            </Section>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-5 md:grid-cols-1">
              {fields.map((field) => (
                <div key={field.label} className={cn("min-w-0", field.wide && "col-span-2 md:col-span-1")}>
                  <dt className={CAT_META}>{field.label}</dt>
                  <dd className="mt-1.5 break-words text-[15px] leading-6 text-zinc-100">{field.value}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        <section aria-labelledby={`${titleId}-updates`} className={cn("px-5 py-7 sm:px-8", fields.length > 0 && "md:pl-8")}>
          <div className="flex items-baseline justify-between gap-4">
            <Section id={`${titleId}-updates`} className="text-lg font-semibold tracking-tight">
              Updates
            </Section>
            {updates.length > 0 && (
              <span className={CAT_META}>
                {updates.length >= DOSSIER_UPDATES_LIMIT
                  ? `Latest ${DOSSIER_UPDATES_LIMIT}`
                  : `${updates.length} ${updates.length === 1 ? "update" : "updates"}`}
              </span>
            )}
          </div>
          {updates.length === 0 ? (
            <p className="mt-4 max-w-prose text-zinc-300">No updates yet. When the founders post one, it shows here.</p>
          ) : (
            <UpdateTimeline updates={updates} heading={Entry} />
          )}
        </section>
      </div>

      <footer className={cn(CAT_META, "border-t border-white/[0.08] px-5 py-4 sm:px-8")}>
        Added <time dateTime={startup.created_at}>{formatAdded(startup.created_at)}</time>
      </footer>
    </article>
  );
}

/** Updates newest first along a thin vertical rule; the newest is marked in gold. */
function UpdateTimeline({ updates, heading: Heading }: { updates: PublicUpdate[]; heading: "h3" | "h4" }) {
  return (
    <ol className="mt-6 space-y-9 border-l border-white/10 pl-6">
      {updates.map((update, i) => (
        <li key={update.id} className="relative min-w-0">
          <span
            aria-hidden="true"
            className={cn(
              "absolute -left-[29.5px] top-[3px] h-2.5 w-2.5 rounded-full ring-4 ring-[#0c0e13]",
              i === 0 ? "bg-[#e8c062] shadow-[0_0_8px_rgb(232_192_98/0.5)]" : "bg-[#4a4f5c]",
            )}
          />
          <p className={CAT_META}>
            <time dateTime={update.created_at}>{formatDate(update.created_at)}</time>
            {wasEdited(update) && <span className="ml-2">Edited</span>}
          </p>
          <Heading className="mt-1.5 break-words text-base font-semibold leading-snug text-white">{update.title}</Heading>
          <p className="mt-2 max-w-prose whitespace-pre-line break-words text-[15px] leading-7 text-zinc-300">{update.body}</p>
        </li>
      ))}
    </ol>
  );
}
