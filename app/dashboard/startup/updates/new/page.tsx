import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { APP_LINK, AppPageHeader, StatusLine } from "@/components/app/ui";
import { requireOwnStartup } from "@/components/dashboard/founder/data";
import { UpdateFormSkeleton } from "@/components/dashboard/founder/skeletons";
import { LoadError } from "@/components/dashboard/founder/states";
import { UpdateForm } from "@/components/dashboard/founder/update-form";

export const metadata: Metadata = {
  title: "Post an update",
  description: "Tell the people following your startup what changed.",
};

const PATH = "/dashboard/startup/updates/new";

export default function NewUpdatePage() {
  return (
    <>
      <AppPageHeader
        trail={[
          { label: "dashboard", href: "/dashboard" },
          { label: "updates", href: "/dashboard/startup/updates" },
          { label: "new" },
        ]}
        title="Post an update"
        description="What changed since your last one: a launch, a hire, a lesson. It shows on your dossier and in followers' feeds."
      />
      <Suspense fallback={<UpdateFormSkeleton mode="new" />}>
        <NewUpdate />
      </Suspense>
    </>
  );
}

async function NewUpdate() {
  const { result } = await requireOwnStartup(PATH);
  if (result.status === "error") return <LoadError what="your startup" retryHref={PATH} />;

  return (
    <div className="mt-10 grid gap-6">
      {!result.startup.listed && (
        <p>
          <StatusLine>
            Your startup is unlisted, so only you will see this update until you{" "}
            <Link href="/dashboard/startup/visibility" className={APP_LINK}>
              list it
            </Link>
            .
          </StatusLine>
        </p>
      )}
      <UpdateForm mode="new" />
    </div>
  );
}
