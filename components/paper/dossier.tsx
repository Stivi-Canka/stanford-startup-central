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
import { PrintableDate } from "./relative-time";
import { FOCUS, H1, LABEL, LINK, META, TABULAR } from "./tokens";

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
  /** Accounts on the startup's team (startup_team RPC): names and verification only. */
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

const RECORD_VALUE = "text-base leading-6 text-ink";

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

/**
 * An external link under About: its label and host, and an up-right arrow,
 * opening in a new tab. A pseudo-element extends the hit area to 44px on touch
 * without moving the text around it.
 */
function WebsiteLink({ href }: { href: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer nofollow ugc"
      className={cn(
        "relative inline-flex min-w-0 max-w-full items-center gap-1 rounded-paper text-ink underline decoration-rule-strong underline-offset-[3px] transition-colors duration-120 ease-out hover:decoration-gold-ink active:decoration-ink print:no-underline [@media(pointer:coarse)]:after:absolute [@media(pointer:coarse)]:after:inset-x-0 [@media(pointer:coarse)]:after:-inset-y-2.5 [@media(pointer:coarse)]:after:content-['']",
        FOCUS,
      )}
    >
      <span className="min-w-0 [overflow-wrap:anywhere]">{displayHost(href)}</span>
      <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-ink-2 print:hidden" strokeWidth={1.5} />
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

type UnifiedMember = {
  name: string;
  detail: string | null;
  linkedin: string | null;
  verified: boolean;
};

function normName(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

function initialsFor(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  return (words.length > 1 ? [words[0], words[words.length - 1]] : words)
    .map((word) => Array.from(word)[0] ?? "")
    .join("")
    .toUpperCase();
}

/**
 * One list for the Team section. Founders (startup.founders, typed by the team)
 * come first. Accounts on the startup's team are listed only when there is more
 * than the owner, as before the merge: a solo owner's account name stays off the
 * public page. An account whose name exactly matches a founder entry is folded
 * into that row instead of repeating it; unnamed accounts get a role label.
 */
function unifyTeam(founders: readonly Founder[], team: readonly DossierTeamMember[]): UnifiedMember[] {
  const members: UnifiedMember[] = [];
  const byName = new Map<string, number>();

  for (const founder of founders) {
    const name = founder.name.trim();
    if (!name) continue;
    const role = founderRoleLabel(founder.role);
    const affiliation = founderAffiliationLabel(founder.affiliation) || founder.program?.trim();
    byName.set(normName(name), members.length);
    members.push({
      name,
      detail: [role, affiliation].filter(Boolean).join(", ") || null,
      linkedin: safeLinkedInUrl(founder.linkedin),
      verified: false,
    });
  }

  if (team.length < 2) return members;

  for (const member of team) {
    const name = member.name?.trim();
    const match = name ? byName.get(normName(name)) : undefined;
    if (match !== undefined) {
      members[match].verified ||= member.verified;
      byName.delete(normName(name!));
      continue;
    }
    members.push({
      name: name || (member.role === "owner" ? "Owner" : "Teammate"),
      detail: member.role === "owner" ? "Owner" : "Editor",
      linkedin: null,
      verified: member.verified,
    });
  }

  return members;
}

/** Unified Team section (DESIGN.md §6.10): founders and Startup Central team accounts without duplicates. */
function TeamSection({
  founders,
  team,
  ownerVerified,
  heading: Heading,
}: {
  founders: readonly Founder[];
  team: readonly DossierTeamMember[];
  ownerVerified?: boolean;
  heading: "h2" | "h3";
}) {
  const members = unifyTeam(founders, team);
  if (members.length === 0 && !ownerVerified) return null;

  return (
    <section className={styles.founders}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Heading className={styles.sectionTitle}>Team</Heading>
        {ownerVerified && <VerifiedBadge />}
      </div>
      {members.length === 0 && <p className="text-sm leading-5 text-ink-3">The owner&apos;s Stanford email is confirmed.</p>}
      {members.length > 0 && (
        <ul>
          {members.map((member, i) => (
            <li key={`${member.name}-${i}`} className="flex items-center gap-3">
              <span aria-hidden="true" className={styles.initials}>
                {initialsFor(member.name)}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-semibold text-ink">{member.name}</span>
                  {member.verified && <VerifiedBadge compact />}
                </div>
                {member.detail && <span className="mt-0.5 block text-sm leading-5 text-ink-3">{member.detail}</span>}
              </div>
              {member.linkedin && (
                <a
                  href={member.linkedin}
                  target="_blank"
                  rel="noopener noreferrer nofollow ugc"
                  className={cn(
                    FOCUS,
                    "-mr-1.5 flex size-9 shrink-0 items-center justify-center rounded-control text-ink-2 transition-colors duration-120 ease-out hover:bg-paper-back hover:text-ink [@media(pointer:coarse)]:size-11 print:hidden",
                  )}
                  title={`View ${member.name} on LinkedIn`}
                  aria-label={`LinkedIn for ${member.name} (opens in a new tab)`}
                >
                  <ArrowUpRight aria-hidden="true" className="size-4" strokeWidth={1.5} />
                </a>
              )}
            </li>
          ))}
        </ul>
      )}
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
  /** "Request intro" / "I'm interested" (signed-in students and investors), beside Follow. */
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
  const roles = startup.roles ?? [];
  const team = startup.team ?? [];
  const links = [
    ...(website ? [{ label: "Website", href: website }] : []),
    ...(demo ? [{ label: "Demo", href: demo }] : []),
  ];
  const hasRecord =
    isStage(startup.stage) ||
    startup.founded_year != null ||
    startup.team_size != null ||
    lookingFor.length > 0 ||
    startup.raising === false;
  const hasTeam = Boolean(startup.ownerVerified) || unifyTeam(startup.founders, team).length > 0;
  // A new listing with nothing to read yet: the record and team fill the
  // reading page, so neither page of the folder is left blank.
  const bare = !description && links.length === 0 && roles.length === 0 && updates.length === 0;
  const differentDay = startup.updated_at && formatAbsoluteDate(startup.updated_at) !== formatAbsoluteDate(startup.created_at);

  const facts = (hasRecord || hasTeam) && (
    <>
      {hasRecord && (
        <dl className={styles.metadata}>
          {isStage(startup.stage) && (
            <RecordRow label="Stage">
              <StageTrack stage={startup.stage} size="lg" className="[&>span:first-child>span]:w-3" />
            </RecordRow>
          )}
          {startup.founded_year != null && (
            <RecordRow label="Founded">
              <span className={TABULAR}>{startup.founded_year}</span>
            </RecordRow>
          )}
          {startup.team_size != null && (
            <RecordRow label="Team size">
              <span className={TABULAR}>{people(startup.team_size)}</span>
            </RecordRow>
          )}
          {lookingFor.length > 0 && <RecordRow label="Seeking">{lookingFor.join(", ")}</RecordRow>}
          {startup.raising === false && <RecordRow label="Raising">Not raising</RecordRow>}
        </dl>
      )}
      <TeamSection founders={startup.founders} team={team} ownerVerified={startup.ownerVerified} heading={Section} />
    </>
  );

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
              <strong>Hidden from the catalogue.</strong> Only your team can see it.
              <Link href="/dashboard" className={LINK}>
                Change
              </Link>
            </>
          )}
        </p>
      )}
      <div className={styles.spread}>
        <div className={styles.jacket}>
          <header className={styles.identity}>
            <StartupMark {...mark} size={DOSSIER_MARK_SIZE} preload className={styles.logo} />
            {/* The badges sit beside the text while it has room (9rem), else drop under it, so sectors and place never wrap word by word. */}
            <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3 gap-y-2">
              <div className="min-w-0 flex-[1_1_9rem]">
                {sectors.length > 0 && <span className={cn(LABEL, "block text-ink")}>{sectors.join(", ")}</span>}
                {startup.location && <span className={cn(META, "mt-0.5 block")}>{startup.location}</span>}
              </div>
              {(startup.hiring || startup.raising) && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {startup.hiring && <HiringBadge />}
                  {startup.raising && <RaisingLabel />}
                </div>
              )}
            </div>
          </header>
          <Heading
            id={headingId}
            className={cn(H1, styles.name)}
            data-length={name.length > 24 ? "long" : name.length > 10 ? "medium" : "short"}
          >
            {name}
          </Heading>
          {startup.one_liner && <p className={styles.pitch}>{startup.one_liner}</p>}

          {/* Follow, the intro control, then the icon pair at the right. Website and demo sit under About, so a control streaming in never wraps the row. */}
          <div className={styles.actions}>
            {follow}
            {intro}
            <div className={styles.actionTail}>
              <span className="-mr-2 ml-auto flex items-center">
                {report}
                <CopyLinkButton path={path} title={name} iconLabel={`${name} profile`} />
              </span>
            </div>
          </div>

          {!bare && facts}
          {notes}
          <div aria-hidden="true" className={styles.quad} />
        </div>

        <div className={styles.story}>
          {bare && facts}
          {(description || links.length > 0) && (
            <section className={styles.about}>
              <Section className={styles.sectionTitle}>{description ? "About" : "Links"}</Section>
              {description && <p className={styles.prose}>{description}</p>}
              {links.length > 0 && (
                <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-3">
                  {links.map((link) => (
                    <div key={link.label} className="min-w-0">
                      <dt className={META}>{link.label}</dt>
                      <dd className={cn(RECORD_VALUE, "mt-1 min-w-0")}>
                        <WebsiteLink href={link.href} />
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </section>
          )}
          <DossierRoles
            roles={roles}
            heading={Section}
            headClassName={styles.feedHead}
            titleClassName={styles.sectionTitle}
            action={startup.listed ? applyFor : undefined}
          />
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
            <PrintableDate date={startup.created_at} prefix="Added" />
            {differentDay && startup.updated_at && <PrintableDate date={startup.updated_at} prefix="Updated" />}
            <span className="hidden print:inline">{SITE_NAME}</span>
          </div>
        </div>
      </div>
    </article>
  );
}
