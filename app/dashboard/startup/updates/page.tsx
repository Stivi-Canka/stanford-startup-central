import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Plus } from "lucide-react";
import { APP_BUTTON, APP_LINK, AppPageHeader, AppSection, StatusLine } from "@/components/app/ui";
import { requireOwnStartup } from "@/components/dashboard/founder/data";
import { DeleteUpdateForm } from "@/components/dashboard/founder/delete-update-form";
import { Flash } from "@/components/dashboard/founder/flash";
import { UpdatesListSkeleton } from "@/components/dashboard/founder/skeletons";
import { LoadError } from "@/components/dashboard/founder/states";
import { excerpt } from "@/components/dashboard/founder/update-model";
import { formatDate } from "@/lib/startups";
import { createClient } from "@/lib/supabase/server";
import { UPDATE_PUBLIC_COLUMNS, wasEdited } from "@/lib/updates";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Updates",
  description: "Your startup's progress updates, newest first. Edit or delete them.",
};

const PATH = "/dashboard/startup/updates";
const LIMIT = 100;

/** Confirmations after a redirect from posting, saving or deleting. */
const FLASHES = {
  posted: "Update posted. It's on your dossier and in followers' feeds.",
  saved: "Update saved.",
  deleted: "Update deleted.",
} as const;

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default function UpdatesPage({ searchParams }: Props) {
  return (
    <>
      <AppPageHeader
        trail={[{ label: "dashboard", href: "/dashboard" }, { label: "updates" }]}
        title="Updates"
        description="Newest first. They show on your dossier and in the feeds of people who follow you."
        action={
          <Link href="/dashboard/startup/updates/new" className={cn(APP_BUTTON.primary, "[@media(pointer:coarse)]:h-11")}>
            <Plus aria-hidden="true" strokeWidth={1.5} />
            Post an update
          </Link>
        }
      />
      <Suspense fallback={<UpdatesListSkeleton />}>
        <UpdatesList searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function UpdatesList({ searchParams }: Props) {
  const { result } = await requireOwnStartup(PATH);
  if (result.status === "error") return <LoadError what="your updates" retryHref={PATH} />;
  const { startup } = result;

  const params = await searchParams;
  const flashKey = (Object.keys(FLASHES) as (keyof typeof FLASHES)[]).find((key) => params[key] !== undefined);

  const supabase = await createClient();
  const { data: updates, error, count } = await supabase
    .from("startup_updates")
    .select(UPDATE_PUBLIC_COLUMNS, { count: "exact" })
    .eq("startup_id", startup.id)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(LIMIT);
  if (error) {
    console.error("Loading updates failed:", error.code, error.message);
    return <LoadError what="your updates" retryHref={PATH} />;
  }
  const total = count ?? updates.length;

  return (
    <div className="mt-10 grid gap-6">
      {/* Keyed by the count too, so deleting two in a row announces both. */}
      {flashKey && <Flash key={`${flashKey}-${total}`} message={FLASHES[flashKey]} param={flashKey} />}
      {!startup.listed && (
        <p>
          <StatusLine>
            Your startup is unlisted, so only you can see these updates.{" "}
            <Link href="/dashboard/startup/visibility" className={APP_LINK}>
              Change visibility
            </Link>
          </StatusLine>
        </p>
      )}

      <AppSection
        id="posted-updates"
        title="Posted"
        meta={total > 0 ? `${total} ${total === 1 ? "update" : "updates"}` : undefined}
      >
        {updates.length === 0 ? (
          <div className="grid justify-items-start gap-4">
            <p className="text-sm text-app-muted">No updates yet. Post one to tell followers what you&apos;re working on.</p>
            <Link href="/dashboard/startup/updates/new" className={APP_BUTTON.secondary}>
              Post your first update
            </Link>
          </div>
        ) : (
          <>
            <ol className="-my-4 divide-y divide-app-line">
              {updates.map((u) => (
                <li key={u.id} className="grid gap-2 py-5 sm:grid-cols-[8.5rem_minmax(0,1fr)] sm:gap-4">
                  <p className="pt-0.5 font-mono text-xs text-app-faint">
                    <time dateTime={u.created_at}>{formatDate(u.created_at)}</time>
                    {wasEdited(u) && <span className="ml-2 sm:ml-0 sm:mt-1 sm:block">Edited</span>}
                  </p>
                  <div className="min-w-0">
                    <h3 className="break-words text-[15px] font-medium text-app-text">{u.title}</h3>
                    <p className="mt-1 break-words text-sm leading-relaxed text-app-muted">{excerpt(u.body)}</p>
                    <div className="mt-3 flex items-start gap-2">
                      <Link
                        href={`/dashboard/startup/updates/${u.id}`}
                        className={cn(APP_BUTTON.secondary, "h-9 px-3 [@media(pointer:coarse)]:h-11")}
                      >
                        Edit<span className="sr-only"> “{u.title}”</span>
                      </Link>
                      <DeleteUpdateForm updateId={u.id} title={u.title} />
                    </div>
                  </div>
                </li>
              ))}
            </ol>
            {total > updates.length && (
              <p className="mt-6 border-t border-app-line pt-4 font-mono text-xs text-app-faint">
                Showing the newest {updates.length} of {total}.
              </p>
            )}
          </>
        )}
      </AppSection>
    </div>
  );
}
