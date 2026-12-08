import type { Metadata } from "next";
import { Suspense } from "react";
import { AppPageHeader, AppRule } from "@/components/app/ui";
import { requireOwnStartup } from "@/components/dashboard/founder/data";
import { DeleteUpdateForm } from "@/components/dashboard/founder/delete-update-form";
import { UpdateFormSkeleton } from "@/components/dashboard/founder/skeletons";
import { LoadError, Missing } from "@/components/dashboard/founder/states";
import { UpdateForm } from "@/components/dashboard/founder/update-form";
import { formatDate, isUuid } from "@/lib/startups";
import { createClient } from "@/lib/supabase/server";
import { UPDATE_PUBLIC_COLUMNS, wasEdited } from "@/lib/updates";

export const metadata: Metadata = {
  title: "Edit update",
  description: "Edit or delete one of your startup's progress updates.",
};

type Props = { params: Promise<{ id: string }> };

export default function EditUpdatePage({ params }: Props) {
  return (
    <>
      <AppPageHeader
        trail={[
          { label: "dashboard", href: "/dashboard" },
          { label: "updates", href: "/dashboard/startup/updates" },
          { label: "edit" },
        ]}
        title="Edit update"
        description="Changes show on your dossier and in followers' feeds as soon as you save."
      />
      <Suspense fallback={<UpdateFormSkeleton mode="edit" />}>
        <EditUpdate params={params} />
      </Suspense>
    </>
  );
}

const GONE = "This update doesn't exist, or it was deleted.";

async function EditUpdate({ params }: Props) {
  const { id } = await params;
  const path = `/dashboard/startup/updates/${encodeURIComponent(id)}`;
  const { result } = await requireOwnStartup(path);
  if (result.status === "error") return <LoadError what="this update" retryHref={path} />;
  if (!isUuid(id)) return <Missing message={GONE} href="/dashboard/startup/updates" action="Back to updates" />;

  // Only updates of the founder's own startup: RLS would also show other
  // listed startups' updates, so the startup_id filter is the ownership check.
  const supabase = await createClient();
  const { data: update, error } = await supabase
    .from("startup_updates")
    .select(UPDATE_PUBLIC_COLUMNS)
    .eq("id", id)
    .eq("startup_id", result.startup.id)
    .maybeSingle();
  if (error) {
    console.error("Loading the update failed:", error.code, error.message);
    return <LoadError what="this update" retryHref={path} />;
  }
  if (!update) return <Missing message={GONE} href="/dashboard/startup/updates" action="Back to updates" />;

  return (
    <div className="mt-10 grid gap-10">
      <p className="font-mono text-xs text-app-faint">
        Posted <time dateTime={update.created_at}>{formatDate(update.created_at)}</time>
        {wasEdited(update) && (
          <>
            , last edited <time dateTime={update.updated_at}>{formatDate(update.updated_at)}</time>
          </>
        )}
      </p>
      <UpdateForm mode="edit" updateId={update.id} initialValues={{ title: update.title, body: update.body }} />
      <div className="grid max-w-2xl gap-4">
        <AppRule label="Delete" />
        <DeleteUpdateForm updateId={update.id} title={update.title} />
      </div>
    </div>
  );
}
