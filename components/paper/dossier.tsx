import { ArrowUpRight, EyeOff } from "lucide-react";
import Link from "next/link";
import { CopyLinkButton } from "@/components/catalogue/copy-link";
import { DossierRoles, type DossierRole } from "@/components/roles/dossier-roles";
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
  isStage,
  lookingForLabel,
  sectorLabel,
  startupHref,
  type Founder,
  type Startup,
} from "@/lib/startups";
import type { PublicUpdate } from "@/lib/updates";
import { cn } from "@/lib/utils";
import { StartupMark } from "./mark";
import { HiringBadge, RaisingLabel, StageTrack, VerifiedBadge } from "./marks";
import { DossierUpdates } from "./dossier-updates";
import styles from "./dossier.module.css";
import { RelativeTime } from "./relative-time";
import { DOTO, FOCUS, LINK, META } from "./tokens";

export type DossierFounder = Founder;

export type DossierTeamMember = { name: string | null; role: "owner" | "editor"; verified: boolean };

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
  ownerVerified?: boolean;
  /** Accounts on the startup's team (public_team RPC): names and verification only. */
  team?: DossierTeamMember[];
  hiring?: boolean;
  /** Open roles, newest first (readDossier). */
  roles?: DossierRole[];
  /** Hidden by moderators (team-only read in readDossier): the unlisted notice says so. */
  moderationHidden?: boolean;
};

export type { DossierRole };

/** How many updates a dossier shows (the newest). Callers fetch at most this many. */
export const DOSSIER_UPDATES_LIMIT = 50;

export type DossierUpdate = Pick<PublicUpdate, "id" | "title" | "body" | "created_at" | "updated_at">;

/** The mark's side in the dossier's head. */
export const DOSSIER_MARK_SIZE = 60;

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

/** Errors and missing records use a single padded sheet. */
export const DOSSIER_SHEET =
  "relative isolate rounded-paper bg-paper-sheet px-5 pb-8 pt-6 text-ink shadow-sheet ring-1 ring-inset ring-rule max-sm:ring-0 sm:p-10 lg:p-12";

/** Both pages supply their own inset. The loader uses the same frame. */
export const DOSSIER_SPREAD = cn(DOSSIER_SHEET, "p-0 sm:p-0 lg:p-0");

const RECORD_VALUE = "text-[15px] leading-[22px] text-ink";

/** One label/value row of the record. */
function RecordRow({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("grid grid-cols-[min(33%,96px)_minmax(0,1fr)] items-baseline gap-x-3", className)}>
      <dt className={META}>{label}</dt>
      <dd className={cn(RECORD_VALUE, "min-w-0 [overflow-wrap:anywhere]")}>{children}</dd>
    </div>
  );
}

/** An external link: host (or custom label), an up-right arrow at stroke 1.5, opens in a new tab. */
function WebsiteLink({ href, label, className }: { href: string; label?: string; className?: string }) {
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

function Founders({
  founders,
  ownerVerified,
  heading: Heading,
}: {
  founders: Founder[];
  ownerVerified?: boolean;
  heading: "h2" | "h3";
}) {
  if (!founders.length && !ownerVerified) return null;
  return (
    <section className={styles.founders}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Heading className={styles.sectionTitle}>{founders.length <= 1 ? "Founder" : "Founders"}</Heading>
        {ownerVerified && <VerifiedBadge />}
      </div>
      {founders.length > 0 && (
        <ul>
          {founders.map((founder, i) => {
            const role = founderRoleLabel(founder.role);
            const affiliation = founderAffiliationLabel(founder.affiliation) || founder.program?.trim();
            const detail = [role, affiliation].filter(Boolean).join(", ");
            const href = safeLinkedInUrl(founder.linkedin);
            const words = founder.name.trim().split(/\s+/);
            const initials = (words.length > 1 ? [words[0], words[words.length - 1]] : words)
              .map((word) => Array.from(word)[0]).join("").toUpperCase();
            return (
              <li key={i} className="flex items-center gap-3">
                <span aria-hidden="true" className={styles.initials}>{initials}</span>
                <div className="min-w-0 flex-1">
                  <span className="block font-semibold">{founder.name}</span>
                  {detail && <span className="block text-[13px] leading-[19px] text-ink-3">{detail}</span>}
                </div>
                {href && (
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer nofollow ugc"
                    className={cn(FOCUS, "-mr-2 flex size-11 shrink-0 items-center justify-center rounded-paper text-ink-2 hover:bg-paper-back print:hidden")}
                    title={`View ${founder.name} on LinkedIn`}
                  >
                    <ArrowUpRight aria-hidden="true" className="size-[18px]" strokeWidth={1.5} />
                    <span className="sr-only">LinkedIn for {founder.name} (opens in a new tab)</span>
                  </a>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/** The accounts that run the startup, when more than its owner (the owner shows under Founders). */
function Team({ team, heading: Heading }: { team: DossierTeamMember[]; heading: "h2" | "h3" }) {
  if (team.length < 2) return null;
  return (
    <section className={styles.founders}>
      <Heading className={styles.sectionTitle}>Team on Startup Central</Heading>
      <ul>
        {team.map((member, i) => {
          const name = member.name ?? (member.role === "owner" ? "Owner" : "Teammate");
          return (
            <li key={i} className="flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <span className="block font-semibold">{name}</span>
                <span className="block text-[13px] leading-[19px] text-ink-3">{member.role === "owner" ? "Owner" : "Editor"}</span>
              </div>
              {member.verified && <VerifiedBadge compact />}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function Dossier({
  startup,
  updates,
  follow,
  intro,
  report,
  notes,
  applyFor,
  headingId,
  headingLevel = "h1",
  logoSrc,
  className,
}: {
  startup: DossierStartup;
  updates: DossierUpdate[];
  /** Auth-sensitive control supplied by the route inside its existing Suspense boundary. */
  follow?: React.ReactNode;
  /** "Request an intro" / "I'm interested" (signed-in students and investors), beside Follow. */
  intro?: React.ReactNode;
  /** A Report control, beside Copy link. */
  report?: React.ReactNode;
  /** An investor's private notes on a followed startup, under the record. */
  notes?: React.ReactNode;
  /**
   * The action under each open role (Apply, Applied, or a sign-in link),
   * supplied by the route; it streams inside its own Suspense. Left out on
   * hidden previews, where the roles show without one.
   */
  applyFor?: (role: DossierRole) => React.ReactNode;
  headingId: string;
  headingLevel?: "h1" | "h2";
  logoSrc?: string | null;
  className?: string;
}) {
  const name = startup.name.trim() || "Untitled startup";
  const website = safeWebsite(startup.website);
  const demo = safeDemoUrl(startup.demo_url);
  const path = startupHref(startup.slug);
  const sectors = startup.sectors.filter(isSector).map(sectorLabel);
  const description = startup.description?.trim();
  const lookingFor = (startup.looking_for ?? []).filter(isLookingFor).map(lookingForLabel);
  const Heading = headingLevel;
  const Section = Heading === "h1" ? "h2" : "h3";
  const mark = { id: startup.id, name, logoPath: startup.logo_path, src: logoSrc, decorative: true };
  const differentDay = startup.updated_at && formatAbsoluteDate(startup.updated_at) !== formatAbsoluteDate(startup.created_at);

  return (
    <article
      data-dossier-sheet=""
      aria-labelledby={headingId}
      className={cn(DOSSIER_SPREAD, className)}
    >
      {!startup.listed && (
        <p className="flex flex-wrap items-center gap-2 border-b border-dashed border-rule-strong bg-paper-wash p-4 pr-16 text-sm print:hidden">
          <EyeOff aria-hidden="true" className="size-4" strokeWidth={1.5} />
          {startup.moderationHidden ? (
            <>
              <strong>Hidden by moderators.</strong> Only your team can see it.
            </>
          ) : (
            <>
              <strong>Hidden from the catalogue.</strong> Only you can see it.
              <Link href="/dashboard" className={LINK}>Change</Link>
            </>
          )}
        </p>
      )}
      <div className={styles.spread}>
        <div className={styles.jacket}>
          <header className={styles.identity}>
            <StartupMark {...mark} size={DOSSIER_MARK_SIZE} preload className={styles.logo} />
            <div className="min-w-0 flex-1">
              {sectors.length > 0 && <span className="block font-mono text-sm font-medium">{sectors.join(", ")}</span>}
              {startup.location && <span className={cn(META, "block")}>{startup.location}</span>}
            </div>
            <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
              {startup.hiring && <HiringBadge />}
              {startup.raising && <RaisingLabel />}
            </div>
          </header>
          <Heading
            id={headingId}
            className={cn(DOTO, styles.name)}
            data-length={name.length > 24 ? "long" : name.length > 10 ? "medium" : "short"}
          >
            {name}
          </Heading>
          {startup.one_liner && <p className={styles.pitch}>{startup.one_liner}</p>}

          <div className={styles.actions}>
            {follow}
            {intro}
            {website && <WebsiteLink href={website} label="Visit website" className={styles.website} />}
            <div className={styles.actionTail}>
              {demo && <WebsiteLink href={demo} label="Demo" className={styles.demo} />}
              <span className="-mr-2 ml-auto flex items-center">
                {report}
                <CopyLinkButton path={path} title={name} iconLabel={`${name} profile`} />
              </span>
            </div>
          </div>

          <dl className={styles.metadata}>
            {isStage(startup.stage) && (
              <RecordRow label="Stage">
                <StageTrack stage={startup.stage} size="lg" className="[&>span:first-child>span]:w-3" />
              </RecordRow>
            )}
            {startup.founded_year != null && <RecordRow label="Founded">{startup.founded_year}</RecordRow>}
            {startup.team_size != null && <RecordRow label="Team">{people(startup.team_size)}</RecordRow>}
            {lookingFor.length > 0 && <RecordRow label="Seeking">{lookingFor.join(", ")}</RecordRow>}
            {startup.raising === false && <RecordRow label="Raising">Not raising</RecordRow>}
            {website && <RecordRow label="Website" className="hidden print:grid">{displayHost(website)}</RecordRow>}
            {demo && <RecordRow label="Demo" className="hidden print:grid">{displayHost(demo)}</RecordRow>}
          </dl>
          <Founders founders={startup.founders} ownerVerified={startup.ownerVerified} heading={Section} />
          <Team team={startup.team ?? []} heading={Section} />
          <DossierRoles
            roles={startup.roles ?? []}
            heading={Section}
            className={styles.founders}
            titleClassName={styles.sectionTitle}
            action={startup.listed ? applyFor : undefined}
          />
          {notes}
          <div aria-hidden="true" className={styles.quad} />
        </div>

        <div className={styles.story}>
          {description && (
            <section className={styles.about}>
              <Section className={styles.sectionTitle}>{name.length > 35 ? "About" : `About ${name}`}</Section>
              <p className={styles.prose}>{description}</p>
            </section>
          )}
          <DossierUpdates
            key={startup.id}
            name={name}
            path={path}
            headingId={`${headingId}-updates`}
            heading={Section}
            mark={<StartupMark {...mark} size={40} />}
            updates={updates}
            canFollow={startup.listed}
            reportable={startup.listed}
          />
          <div className={cn(META, styles.dates)}>
            <RelativeTime date={startup.created_at} prefix="Added" />
            {differentDay && startup.updated_at && <RelativeTime date={startup.updated_at} prefix="Updated" />}
            <span className="hidden print:inline">{SITE_NAME}</span>
          </div>
        </div>
      </div>
    </article>
  );
}
