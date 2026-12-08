import type { Metadata } from "next";
import { Suspense } from "react";
import { AppPageHeader } from "@/components/app/ui";
import { requireOwnStartup } from "@/components/dashboard/founder/data";
import { DeleteStartupForm } from "@/components/dashboard/founder/delete-startup-form";
import { StartupEditor } from "@/components/dashboard/founder/startup-editor";
import { maxFoundedYear, valuesFromStartup } from "@/components/dashboard/founder/startup-model";
import { StartupFormSkeleton } from "@/components/dashboard/founder/skeletons";
import { LoadError } from "@/components/dashboard/founder/states";

export const metadata: Metadata = {
  title: "Edit startup",
  description: "Edit your startup's profile: its name, one-liner, stage, sectors, team and founders.",
};

const PATH = "/dashboard/startup/edit";

export default function EditStartupPage() {
  return (
    <>
      <AppPageHeader
        trail={[{ label: "dashboard", href: "/dashboard" }, { label: "edit startup" }]}
        title="Edit startup"
        description="Saved changes show on your folder and your dossier right away."
      />
      <Suspense fallback={<StartupFormSkeleton />}>
        <EditStartup />
      </Suspense>
    </>
  );
}

async function EditStartup() {
  const { result } = await requireOwnStartup(PATH);
  if (result.status === "error") return <LoadError what="your startup" retryHref={PATH} />;
  const { startup } = result;
  // requireOwnStartup went through createClient(), which awaited io(): reading the clock is fine here.
  const maxYear = maxFoundedYear(new Date());

  return (
    <div className="mt-10 grid gap-14">
      <StartupEditor
        initialValues={valuesFromStartup(startup)}
        base={{ id: startup.id, slug: startup.slug, logo_path: startup.logo_path }}
        maxYear={maxYear}
      />
      <div className="lg:mr-[calc(300px+2rem)]">
        <DeleteStartupForm name={startup.name} />
      </div>
    </div>
  );
}
