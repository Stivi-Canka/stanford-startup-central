import { ArrowUpRight, EyeOff } from "lucide-react";
import Link from "next/link";
import { CopyLinkButton } from "@/components/catalogue/copy-link";
import { RaisingLabel, StageTrack } from "@/components/archive/marks";
import { META_PAPER, PAPER, PRESSBOARD } from "@/components/archive/tokens";
import { CAT_FOCUS, CAT_META, dossierTitleId } from "@/components/catalogue/styles";
import { StartupEmblem } from "@/components/startups/emblem";
import { TabLabel } from "@/components/startups/folder";
import { catalogueHref } from "@/lib/catalogue";
import { displayHost, formatAdded, formatDate, isSector, sectorLabel, startupHref, type Founder, type Startup } from "@/lib/startups";
import { wasEdited, type PublicUpdate } from "@/lib/updates";
import { cn } from "@/lib/utils";

// INTERFACE OWNED BY THE INTEGRATOR; IMPLEMENTATION OWNED BY WORKSTREAM C (catalogue).
// Used by the full-page dossier (/startups/[slug]) and the intercepted overlay.
//
// The full record of one startup, as a folder lying open (the Archive): the
// front cover with the mark, name, stage track, Raising label, one-liner and
// actions; the inside of the cover with the record's fields (mono labels,
// only the ones filled in); and the paper sheet with the updates, newest
// first. Everything from the database renders as plain text.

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
export const DOSSIER_EMBLEM_SIZE = 96;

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
                  "rounded-sm underline decoration-[#8a93a8] underline-offset-4 transition-colors hover:text-white hover:decoration-[#e8c062]",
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
      value: startup.raising ? "Raising now" : "Not raising",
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
              <span className="block break-words text-[#efe6d2]">{founder.name}</span>
              {founder.program && <span className="block break-words text-sm text-[#9aa1b2]">{founder.program}</span>}
            </li>
          ))}
        </ul>
      ),
    });
  }

  return (
    <article aria-labelledby={titleId} className={cn("relative text-[#efe6d2]", className)}>
      {/* The back's tab, cut into its shape, with the name on a stone label. */}
      <div aria-hidden="true" className={cn("relative h-8", variant === "overlay" && "max-sm:hidden")}>
        <div
          className="absolute bottom-0 left-4 h-8 w-[min(62%,24rem)] sm:left-6"
          style={{
            clipPath: "polygon(0 100%, 12px 3px, 15px 0, calc(100% - 15px) 0, calc(100% - 12px) 3px, 100% 100%)",
            ...PRESSBOARD,
            backgroundColor: "#1c2438",
          }}
        />
        <div className="absolute bottom-[7px] left-[38px] flex w-[calc(min(62%,24rem)-44px)] sm:left-[46px]">
          <TabLabel>{startup.name}</TabLabel>
        </div>
      </div>

      <div className="overflow-hidden rounded-[4px] shadow-[0_2px_12px_rgb(0_0_0/0.3)]">
        {startup.listed === false && (
          <div
            className={cn(
              "flex items-start gap-3 border-b border-[#e8c062]/25 bg-[#2a2a2a] px-5 py-3 text-sm text-[#f5ecd6] sm:px-8",
              // Clear of the overlay's close button.
              variant === "overlay" && "pr-16 sm:pr-20",
            )}
          >
            <EyeOff aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#e8c062]" strokeWidth={1.75} />
            <p>
              <strong className="font-semibold">Unlisted: only you can see this.</strong>{" "}
              <Link href="/dashboard/startup/visibility" className={cn("rounded-sm underline decoration-[#e8c062]/60 underline-offset-4 hover:decoration-[#e8c062]", CAT_FOCUS)}>
                Change visibility
              </Link>
            </p>
          </div>
        )}

        {/* The front cover: mark, name, stage, fundraising, one-liner and actions. */}
        <header
          className={cn("bg-[#1c2438] px-5 pb-7 pt-7 shadow-[inset_0_1px_0_rgb(255_255_255/0.09)] sm:px-8 sm:pt-8", variant === "overlay" && "pr-16 sm:pr-20")}
          style={{ ...PRESSBOARD, backgroundColor: "#1c2438" }}
        >
          <div className="flex items-start gap-4 sm:gap-6">
            <StartupEmblem id={startup.id} name={startup.name} logoPath={startup.logo_path} size={DOSSIER_EMBLEM_SIZE} priority />
            <div className="min-w-0 flex-1">
              <Title id={titleId} className="break-words text-3xl font-semibold leading-[1.1] tracking-tight text-[#f5ecd6] sm:text-4xl">
                {startup.name}
              </Title>
              {(startup.stage || startup.raising === true) && (
                <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-2">
                  <StageTrack stage={startup.stage} size="lg" label="Stage: " />
                  {startup.raising === true && <RaisingLabel label="Raising" className="px-2 py-0.5 text-xs" />}
                </div>
              )}
            </div>
          </div>
          <p className="mt-5 max-w-2xl break-words text-lg leading-snug text-[#c9c3b6]">{startup.one_liner}</p>

          <div className="mt-6 flex flex-wrap items-start gap-3">
            {followSlot}
            <CopyLinkButton path={startupHref(startup.slug)} />
            {website && (
              <a
                href={website}
                target="_blank"
                rel="noopener noreferrer nofollow ugc"
                className={cn(
                  "inline-flex h-10 items-center gap-1.5 rounded-[3px] px-2 text-sm text-[#efe6d2] underline decoration-[#8a93a8] underline-offset-4 transition-colors hover:decoration-[#e8c062] [@media(pointer:coarse)]:h-11",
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

        <div className={cn("grid", fields.length > 0 && "md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)]")}>
          {/* The inside of the cover: the record's typed fields. */}
          {fields.length > 0 && (
            <section
              aria-labelledby={`${titleId}-record`}
              className="order-2 border-t border-black/50 px-5 py-7 sm:px-8 md:order-1 md:border-r md:border-t-0 md:px-6"
              style={{ ...PRESSBOARD, backgroundColor: "#182033" }}
            >
              <Section id={`${titleId}-record`} className="sr-only">
                Details
              </Section>
              <dl className="grid grid-cols-2 gap-x-6 gap-y-5 md:grid-cols-1">
                {fields.map((field) => (
                  <div key={field.label} className={cn("min-w-0", field.wide && "col-span-2 md:col-span-1")}>
                    <dt className={CAT_META}>{field.label}</dt>
                    <dd className="mt-1.5 break-words text-[15px] leading-6 text-[#efe6d2]">{field.value}</dd>
                  </div>
                ))}
              </dl>
              <p className={cn(CAT_META, "mt-8 border-t border-white/[0.08] pt-4")}>
                Added <time dateTime={startup.created_at}>{formatAdded(startup.created_at)}</time>
              </p>
            </section>
          )}

          {/* The back, with the paper sheet: the updates as a typed log. */}
          <div
            className="order-1 p-2.5 shadow-[inset_10px_0_14px_-12px_rgb(0_0_0/0.7)] sm:p-4 md:order-2"
            style={{ ...PRESSBOARD, backgroundColor: "#151b2b" }}
          >
            <section aria-labelledby={`${titleId}-updates`} className={cn(PAPER, "px-5 pb-8 pt-6 sm:px-8")}>
              <div className="flex items-baseline justify-between gap-4 border-b-2 border-[#1a1c22]/70 pb-2">
                <Section id={`${titleId}-updates`} className="text-lg font-semibold tracking-tight">
                  Updates
                </Section>
                {updates.length > 0 && (
                  <span className={META_PAPER}>
                    {updates.length >= DOSSIER_UPDATES_LIMIT
                      ? `Latest ${DOSSIER_UPDATES_LIMIT}`
                      : `${updates.length} ${updates.length === 1 ? "update" : "updates"}`}
                  </span>
                )}
              </div>
              {updates.length === 0 ? (
                <p className="mt-5 text-[15px] text-[#2b2c31]">No updates yet.</p>
              ) : (
                <UpdateLog updates={updates} heading={Entry} />
              )}
              {fields.length === 0 && (
                <p className={cn(META_PAPER, "mt-8")}>
                  Added <time dateTime={startup.created_at}>{formatAdded(startup.created_at)}</time>
                </p>
              )}
            </section>
          </div>
        </div>
      </div>
    </article>
  );
}

/** Updates newest first, typed on the sheet. */
function UpdateLog({ updates, heading: Heading }: { updates: PublicUpdate[]; heading: "h3" | "h4" }) {
  return (
    <ol>
      {updates.map((update) => (
        <li key={update.id} className="min-w-0 border-b border-[#1a1c22]/15 py-6 last:border-b-0 last:pb-0">
          <p className={META_PAPER}>
            <time dateTime={update.created_at}>{formatDate(update.created_at)}</time>
            {wasEdited(update) && <span className="ml-3">Edited</span>}
          </p>
          <Heading className="mt-1.5 break-words text-base font-semibold leading-snug text-[#1a1c22]">{update.title}</Heading>
          <p className="mt-2 max-w-prose whitespace-pre-line break-words text-[15px] leading-[1.7] text-[#2b2c31]">{update.body}</p>
        </li>
      ))}
    </ol>
  );
}
