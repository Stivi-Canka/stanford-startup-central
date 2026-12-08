import { StartupEmblem } from "@/components/startups/emblem";
import type { Founder, Startup } from "@/lib/startups";
import type { PublicUpdate } from "@/lib/updates";

// INTERFACE OWNED BY THE INTEGRATOR; IMPLEMENTATION OWNED BY WORKSTREAM C (catalogue).
// Used by the full-page dossier (/startups/[slug]) and the intercepted overlay.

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

/** The full record of one startup (DESIGN.md §1.5). Placeholder until workstream C lands. */
export function Dossier({ startup, updates, followSlot, headingId, className }: DossierProps) {
  return (
    <article className={className} aria-labelledby={headingId}>
      <StartupEmblem id={startup.id} name={startup.name} logoPath={startup.logo_path} size={72} />
      <h1 id={headingId}>{startup.name}</h1>
      <p>{startup.one_liner}</p>
      {followSlot}
      <ol>
        {updates.map((u) => (
          <li key={u.id}>
            <h2>{u.title}</h2>
            <p className="whitespace-pre-line">{u.body}</p>
          </li>
        ))}
      </ol>
    </article>
  );
}
