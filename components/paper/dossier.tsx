import { ArrowUpRight, EyeOff } from "lucide-react";
import Link from "next/link";
import { formatAbsoluteDate } from "@/lib/dates";
import { SITE_NAME } from "@/lib/site";
import {
  displayHost,
  founderAffiliationLabel,
  founderRoleLabel,
  isHttpsUrl,
  isLinkedInUrl,
  isLookingFor,
  isSector,
  lookingForLabel,
  sectorLabel,
  type Founder,
  type Startup,
} from "@/lib/startups";
import { wasEdited, type PublicUpdate } from "@/lib/updates";
import { cn } from "@/lib/utils";
import { LogoWash, StartupMark } from "./mark";
import { RaisingLabel, StageTrack } from "./marks";
import { PrintDossierButton } from "./print-button";
import { RelativeTime } from "./relative-time";
import { BODY, FOCUS, H1, H2, H3, LEDE, LINK, META } from "./tokens";

// The dossier (DESIGN.md): a white record laid on the paper page. The head
// (mark over a quiet wash of it, name with the Raising label, one-liner,
// actions), optional plain-text description, the record (label/value rows,
// only the fields filled in, all in one value face), the updates (newest
// first, each linkable as #update-<id>) and the dates it was added and last
// changed. Everything from the database renders as plain text.

export type DossierFounder = Founder;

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
> & {
  founders: DossierFounder[];
  description?: string | null;
  demo_url?: string | null;
  looking_for?: readonly string[] | null;
};

/** How many updates a dossier shows (the newest). Callers fetch at most this many. */
export const DOSSIER_UPDATES_LIMIT = 50;

export type DossierUpdate = Pick<PublicUpdate, "id" | "title" | "body" | "created_at" | "updated_at">;

/** The mark's side in the dossier's head. */
export const DOSSIER_MARK_SIZE = 88;

/** The website as a safe link target: http(s) only, else null (never rendered). */
export function safeWebsite(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:" ? parsed.href : null;
  } catch {
    return null;
  }
}

/** Strict https-only link target for demo URLs. */
function safeDemoUrl(url: string | null | undefined): string | null {
  const trimmed = url?.trim();
  if (!trimmed || !isHttpsUrl(trimmed)) return null;
  try {
    return new URL(trimmed).href;
  } catch {
    return null;
  }
}

/** Strict https-only LinkedIn link target for public founder profiles. */
function safeLinkedInUrl(url: string | null | undefined): string | null {
  const trimmed = url?.trim();
  if (!trimmed || !isLinkedInUrl(trimmed)) return null;
  try {
    return new URL(trimmed).href;
  } catch {
    return null;
  }
}

const people = (n: number) => `${n.toLocaleString("en-US")} ${n === 1 ? "person" : "people"}`;

/**
 * The white sheet itself: padding, 2px paper radius, a full hairline edge and
 * the sheet shadow (it lies on white paper, so the edge does the work), and a
 * stacking context for the head's wash. Callers drop the frame on phones.
 */
export const DOSSIER_SHEET =
  "relative isolate rounded-paper bg-paper-sheet px-5 pb-8 pt-6 text-ink shadow-sheet ring-1 ring-inset ring-rule max-sm:ring-0 sm:p-10 lg:p-12";

/** The record's one value face: 15/22 regular ink. */
const RECORD_VALUE = "text-[15px] leading-[22px] text-ink";

/** One label/value row of the record. */
export function RecordRow({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid grid-cols-[88px_minmax(0,1fr)] items-baseline gap-x-4 border-b border-rule py-3 print:grid-cols-[96px_minmax(0,1fr)] print:py-2 sm:grid-cols-[112px_minmax(0,1fr)]",
        className,
      )}
    >
      <dt className={META}>{label}</dt>
      <dd className={cn(RECORD_VALUE, "min-w-0 [overflow-wrap:anywhere]")}>{children}</dd>
    </div>
  );
}

/** An external link: host (or custom label), an up-right arrow at stroke 1.5, opens in a new tab. */
export function WebsiteLink({ href, label, className }: { href: string; label?: string; className?: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer nofollow ugc"
      className={cn(
        "inline-flex min-h-9 min-w-0 max-w-full items-center gap-1 rounded-paper text-[15px] text-ink underline decoration-rule-strong underline-offset-[3px] transition-colors duration-120 ease-out hover:decoration-gold-ink active:decoration-ink [@media(pointer:coarse)]:min-h-11",
        FOCUS,
        className,
      )}
    >
      <span className="min-w-0 [overflow-wrap:anywhere]">{label ?? displayHost(href)}</span>
      <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-ink-2" strokeWidth={1.5} />
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

export function Dossier({
  startup,
  updates,
  actions,
  headingId,
  headingLevel = "h1",
  logoSrc,
  className,
}: {
  startup: DossierStartup;
  /** Newest first. */
  updates: DossierUpdate[];
  /** A logo URL to show instead of the stored one (the editor's preview of a new upload). */
  logoSrc?: string | null;
  /** Follow and Copy link, rendered by the caller (Follow reads the session). */
  actions?: React.ReactNode;
  /** For the dialog's aria-labelledby. */
  headingId?: string;
  /** "h2" inside a page that has its own h1. */
  headingLevel?: "h1" | "h2";
  className?: string;
}) {
  const name = startup.name.trim() || "Untitled startup";
  const website = safeWebsite(startup.website);
  const demo = safeDemoUrl(startup.demo_url);
  const sectors = startup.sectors.filter(isSector).map(sectorLabel);
  const description = startup.description?.trim() || null;
  const lookingFor = (startup.looking_for ?? []).filter(isLookingFor).map(lookingForLabel);
  const Heading = headingLevel;
  const updatesId = headingId ? `${headingId}-updates` : undefined;
  const addedDay = formatAbsoluteDate(startup.created_at);
  const updatedDay = startup.updated_at ? formatAbsoluteDate(startup.updated_at) : null;

  return (
    <article data-dossier-sheet="" aria-labelledby={headingId} className={cn(DOSSIER_SHEET, className)}>
      {startup.listed === false && (
        // Only the owner can open an unlisted dossier.
        <p className="-mt-2 mb-6 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-paper border border-dashed border-rule-strong bg-paper-wash px-3 py-2 text-sm text-ink print:hidden">
          <EyeOff aria-hidden="true" className="h-4 w-4 text-ink-2" strokeWidth={1.5} />
          <span className="font-semibold">Hidden from the catalogue.</span>
          <span className="text-ink-2">Only you can see it.</span>
          <Link href="/dashboard" className={cn(LINK, "ml-auto")}>
            Change
          </Link>
        </p>
      )}
      {/* Phones: the sheet is frameless and meets the masthead, so no wash there. */}
      <LogoWash
        logoPath={startup.logo_path}
        src={logoSrc}
        markSize={DOSSIER_MARK_SIZE}
        tone="dossier"
        className="right-auto max-sm:hidden print:hidden sm:h-[208px] sm:w-[min(100%,36rem)] lg:h-[224px]"
      />
      <header className={cn("flex items-start gap-4 print:gap-4 sm:gap-6", headingLevel === "h2" && "pr-10 print:pr-0")}>
        {/* The name is right beside it, so the logo needs no alt text of its own. */}
        <StartupMark
          id={startup.id}
          name={name}
          logoPath={startup.logo_path}
          src={logoSrc}
          size={DOSSIER_MARK_SIZE}
          preload
          decorative
          className="max-sm:!h-16 max-sm:!w-16 print:!h-14 print:!w-14"
        />
        <div className="min-w-0">
          <div className="flex flex-wrap items-start gap-x-3 gap-y-1">
            <Heading id={headingId} className={cn(H1, "min-w-0 break-words [text-wrap:balance] print:text-[26px] print:leading-[30px]")}>
              {name}
            </Heading>
            {startup.raising === true && <RaisingLabel className="mt-[7px] print:mt-1 sm:mt-[10px]" />}
          </div>
          {startup.one_liner && (
            <p className={cn(LEDE, "mt-1.5 max-w-[60ch] break-words [text-wrap:pretty] print:mt-1 print:max-w-none print:text-[15px] print:leading-[21px]")}>
              {startup.one_liner}
            </p>
          )}
        </div>
      </header>

      {(actions || website || demo) && (
        // When the first action is a quiet one (Copy link alone), pull its padding back so its icon starts on the logo's edge.
        <div className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-1 print:hidden sm:mt-6 sm:gap-x-3 sm:gap-y-2 [&>[data-quiet-action]:first-child>button]:-ml-2.5">
          {actions}
          {website && <WebsiteLink href={website} className="sm:ml-2" />}
          {demo && <WebsiteLink href={demo} label="Demo" className="sm:ml-1" />}
          {actions && <PrintDossierButton className="sm:ml-auto" />}
        </div>
      )}

      {description && (
        <p className={cn(BODY, "mt-8 max-w-[66ch] whitespace-pre-line break-words print:mt-4 print:max-w-none print:text-[13px] print:leading-5")}>
          {description}
        </p>
      )}

      <dl className="mt-6 grid border-t border-rule print:mt-4 print:grid-cols-2 print:gap-x-6 sm:mt-8 lg:grid-cols-2 lg:gap-x-8">
        {website && (
          <RecordRow label="Website" className="hidden print:grid">
            {displayHost(website)}
          </RecordRow>
        )}
        {demo && (
          <RecordRow label="Demo" className="hidden print:grid">
            {displayHost(demo)}
          </RecordRow>
        )}
        {startup.stage && (
          <RecordRow label="Stage">
            <StageTrack stage={startup.stage} size="lg" />
          </RecordRow>
        )}
        {/* Raising shows beside the name; "Not raising" only when the founders say so. */}
        {startup.raising === false && <RecordRow label="Raising">Not raising</RecordRow>}
        {sectors.length > 0 && <RecordRow label="Sectors">{sectors.join(", ")}</RecordRow>}
        {startup.location && <RecordRow label="Location">{startup.location}</RecordRow>}
        {startup.founded_year !== null && (
          <RecordRow label="Founded">
            <span className="tabular-nums">{startup.founded_year}</span>
          </RecordRow>
        )}
        {startup.team_size !== null && (
          <RecordRow label="Team">
            <span className="tabular-nums">{people(startup.team_size)}</span>
          </RecordRow>
        )}
        {lookingFor.length > 0 && (
          <RecordRow label="Looking for" className="lg:col-span-2 print:col-span-2">
            {lookingFor.join(", ")}
          </RecordRow>
        )}
        {startup.founders.length > 0 && (
          <RecordRow label={startup.founders.length === 1 ? "Founder" : "Founders"} className="lg:col-span-2 print:col-span-2">
            <ul className="space-y-1.5">
              {startup.founders.map((founder, i) => {
                const role = founderRoleLabel(founder.role);
                const affiliation = founderAffiliationLabel(founder.affiliation);
                const details = [role, affiliation, !affiliation ? founder.program?.trim() || null : null].filter(Boolean);
                const linkedin = safeLinkedInUrl(founder.linkedin);
                return (
                  <li key={`${founder.name}-${i}`} className="flex min-w-0 flex-wrap items-baseline gap-x-2 break-words">
                    <span>
                      <span>{founder.name}</span>
                      {details.length > 0 && <span className="text-ink-2">, {details.join(", ")}</span>}
                    </span>
                    {linkedin && (
                      <a
                        href={linkedin}
                        target="_blank"
                        rel="noopener noreferrer nofollow ugc"
                        className={cn(
                          "inline-flex items-center gap-0.5 rounded-paper text-sm [@media(pointer:coarse)]:min-h-11 text-ink-2 underline decoration-rule-strong underline-offset-[3px] transition-colors duration-120 ease-out hover:text-ink hover:decoration-gold-ink print:hidden",
                          FOCUS,
                        )}
                      >
                        LinkedIn
                        <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
                        <span className="sr-only"> for {founder.name} (opens in a new tab)</span>
                      </a>
                    )}
                  </li>
                );
              })}
            </ul>
          </RecordRow>
        )}
      </dl>

      <section aria-labelledby={updatesId} className="mt-8 print:mt-5 sm:mt-10">
        <h2 id={updatesId} className={cn(H2, "print:text-lg print:leading-6")}>
          Updates
        </h2>
        {updates.length === 0 ? (
          <p className="mt-4 border-t border-rule pt-4 text-[15px] text-ink-2 print:mt-2 print:pt-2 print:text-[13px]">
            No updates yet.
          </p>
        ) : (
          <ol className="mt-4 border-t border-rule print:mt-2">
            {updates.map((update) => (
              <li
                key={update.id}
                id={`update-${update.id}`}
                data-dossier-update=""
                className="grid scroll-mt-24 gap-1.5 border-b border-rule py-5 print:grid-cols-[96px_minmax(0,1fr)] print:gap-3 print:py-2.5 sm:grid-cols-[112px_minmax(0,1fr)] sm:gap-4"
              >
                <p className={cn(META, "sm:pt-[5px] print:pt-0.5")}>
                  <RelativeTime date={update.created_at} />
                  {wasEdited(update) && <span className="ml-3 sm:ml-0 sm:mt-1 sm:block">Edited</span>}
                </p>
                <div className="min-w-0">
                  <h3 className={cn(H3, "break-words print:text-[15px] print:leading-5")}>{update.title}</h3>
                  <p className={cn(BODY, "mt-1.5 max-w-[66ch] whitespace-pre-line break-words print:mt-1 print:max-w-none print:text-[13px] print:leading-[19px]")}>
                    {update.body}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>

      <div className={cn(META, "mt-8 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 print:mt-4 print:border-t print:border-rule print:pt-2.5")}>
        <p className="flex flex-wrap gap-x-6 gap-y-1">
          <span>
            <RelativeTime date={startup.created_at} prefix="Added" />
          </span>
          {/* Left out when it would repeat the day it was added. */}
          {startup.updated_at && updatedDay && updatedDay !== addedDay && (
            <span>
              <RelativeTime date={startup.updated_at} prefix="Updated" />
            </span>
          )}
        </p>
        <span className="hidden print:inline">{SITE_NAME}</span>
      </div>
    </article>
  );
}
