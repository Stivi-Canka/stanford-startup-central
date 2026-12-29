import Link from "next/link";
import { AdminLoadError } from "@/components/admin/load-error";
import { AdminPagination, clampPage, TABLE, TABLE_SHELL, TBODY, TH, THEAD } from "@/components/admin/admin-table";
import { buttonClass } from "@/components/paper/button";
import { EmptyState } from "@/components/paper/empty";
import { GRID_12, H2, META, SMALL, TABULAR } from "@/components/paper/tokens";
import { CLAIM_LINK_DAYS } from "@/lib/events";
import { cn } from "@/lib/utils";
import { DraftForm } from "./draft-form";
import { DraftRow, type DraftItem } from "./draft-row";

// /admin/drafts content: new draft dossier form and paginated drafts table.

export type { DraftItem, DraftState } from "./draft-row";

const PAGE_SIZE = 25;

export function DraftsPanel({
  drafts,
  loadFailed = false,
  page: requestedPage = 1,
}: {
  drafts: DraftItem[];
  loadFailed?: boolean;
  page?: number;
}) {
  const claimed = drafts.filter((d) => d.state.kind === "claimed").length;
  const active = drafts.filter((d) => d.state.kind === "active").length;
  const { page, totalPages, start, end } = clampPage(requestedPage, drafts.length, PAGE_SIZE);
  const pageDrafts = drafts.slice(start, end);

  const hrefForPage = (p: number) => (p > 1 ? `/admin/drafts?page=${p}` : "/admin/drafts");

  return (
    <div className="space-y-10 sm:space-y-12">
      <section id="new-draft" aria-labelledby="new-draft-title" className={cn(GRID_12, "scroll-mt-8 items-start")}>
        <div className="col-span-full lg:col-span-4">
          <h2 id="new-draft-title" className={H2}>
            New draft dossier
          </h2>
          <p className={cn(SMALL, "mt-1.5 max-w-[36ch] text-ink-2")}>
            Unlisted until a founder claims it.
          </p>
        </div>
        <div className="col-span-full min-w-0 lg:col-span-8">
          <DraftForm />
        </div>
      </section>

      <section id="drafts" aria-labelledby="drafts-title" className="border-t border-rule pt-8 sm:pt-10">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="drafts-title" className={H2}>
              Drafts
            </h2>
            <p className={cn(SMALL, "mt-1 text-ink-2")}>
              Claim links work once, for {CLAIM_LINK_DAYS} days.
            </p>
            {!loadFailed && drafts.length > 0 && (
              <p className={cn(META, TABULAR, "mt-1")}>
                {drafts.length.toLocaleString("en-US")} {drafts.length === 1 ? "draft" : "drafts"} ·{" "}
                {active.toLocaleString("en-US")} active · {claimed.toLocaleString("en-US")} claimed
              </p>
            )}
          </div>
        </div>

        {loadFailed ? (
          <AdminLoadError title="Couldn't load drafts" />
        ) : drafts.length === 0 ? (
          <EmptyState
            art="none"
            title="No drafts yet"
            message="A draft gives you a claim link to send its founder."
            action={
              <Link href="#new-draft" className={buttonClass({ variant: "secondary", size: "sm" })}>
                Create a draft
              </Link>
            }
          />
        ) : (
          <>
            <div className={TABLE_SHELL}>
              <table role="table" className={TABLE}>
                <thead role="rowgroup" className={THEAD}>
                  <tr role="row">
                    <th role="columnheader" scope="col" className={TH}>
                      Startup
                    </th>
                    <th role="columnheader" scope="col" className={TH}>
                      Status
                    </th>
                    <th role="columnheader" scope="col" className={cn(TH, "sm:text-right")}>
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody role="rowgroup" className={TBODY}>
                  {pageDrafts.map((draft) => (
                    <DraftRow key={draft.id} draft={draft} />
                  ))}
                </tbody>
              </table>
            </div>
            <AdminPagination
              page={page}
              totalPages={totalPages}
              totalItems={drafts.length}
              pageSize={PAGE_SIZE}
              hrefForPage={hrefForPage}
            />
          </>
        )}
      </section>
    </div>
  );
}
