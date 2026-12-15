import { EmptyState } from "@/components/paper/empty";
import { GRID_12, H3, META } from "@/components/paper/tokens";
import { CLAIM_LINK_DAYS } from "@/lib/events";
import { cn } from "@/lib/utils";
import { DraftForm } from "./draft-form";
import { DraftRow, type DraftItem } from "./draft-row";

// /admin/drafts content (AdminPage and AdminTabs own the masthead and tabs): how draft
// dossiers work, the new draft form, then every draft, newest first.

export type { DraftItem, DraftState } from "./draft-row";

const ROW = cn(GRID_12, "items-start border-t border-rule py-8 first:border-t-0 first:pt-0 last:pb-0 lg:py-10");

function Section({
  id,
  title,
  hint,
  children,
}: {
  id: string;
  title: string;
  hint?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={ROW}>
      <div className="col-span-full lg:col-span-4">
        <h2 id={`${id}-title`} className={H3}>
          {title}
        </h2>
        {hint && <div className={cn(META, "mt-1.5 max-w-[38ch] space-y-2")}>{hint}</div>}
      </div>
      <div className="col-span-full min-w-0 lg:col-span-8">{children}</div>
    </section>
  );
}

export function DraftsPanel({ drafts, loadFailed = false }: { drafts: DraftItem[]; loadFailed?: boolean }) {
  const claimed = drafts.filter((d) => d.state.kind === "claimed").length;
  const active = drafts.filter((d) => d.state.kind === "active").length;
  const summary = [
    `${drafts.length} ${drafts.length === 1 ? "draft" : "drafts"}`,
    `${active} with an active link`,
    `${claimed} claimed`,
  ].join(", ");

  return (
    <div>
      <Section
        id="new-draft"
        title="New draft dossier"
        hint={
          <>
            <p>
              Prepare a listing for a startup that isn&apos;t on the site yet, then make a claim link and send it to a
              founder yourself.
            </p>
            <p>
              Claiming creates an unlisted startup owned by the person who claims it. They review it, add their team and
              publish it when ready. Only these startup facts carry over: nothing about a person is imported.
            </p>
          </>
        }
      >
        <DraftForm />
      </Section>

      <Section
        id="drafts"
        title="Drafts"
        hint={
          <>
            <p>{loadFailed ? "Drafts couldn't be loaded." : summary}</p>
            <p>
              Each link works once and expires after {CLAIM_LINK_DAYS} days. Making a new link replaces the old one, and archiving a
              draft revokes its link. Claimed drafts can&apos;t be changed.
            </p>
          </>
        }
      >
        {loadFailed ? (
          <p role="alert" className="text-[15px] leading-[22px] text-danger">
            Drafts couldn&apos;t be loaded. Refresh the page to try again.
          </p>
        ) : drafts.length === 0 ? (
          <EmptyState message="No drafts yet. Create one to make a claim link." />
        ) : (
          <ul className="divide-y divide-rule border-y border-rule">
            {drafts.map((draft) => (
              <DraftRow key={draft.id} draft={draft} />
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}
