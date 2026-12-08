import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AppPageHeader } from "@/components/app/ui";
import { CreateStartupFlow } from "@/components/dashboard/founder/create-startup-flow";
import { loadOwnStartup, requireFounder } from "@/components/dashboard/founder/data";
import { maxFoundedYear } from "@/components/dashboard/founder/startup-model";
import { CreateFlowSkeleton } from "@/components/dashboard/founder/skeletons";
import { LoadError } from "@/components/dashboard/founder/states";

export const metadata: Metadata = {
  title: "Create your startup",
  description: "Add your startup to Stanford Startup Central in three short steps.",
};

const PATH = "/dashboard/startup/new";

export default function NewStartupPage() {
  return (
    <>
      <AppPageHeader
        trail={[{ label: "dashboard", href: "/dashboard" }, { label: "create startup" }]}
        title="Create your startup"
        description="Three short steps. Only the name and one-liner are required, and you can change everything later."
      />
      <Suspense fallback={<CreateFlowSkeleton />}>
        <NewStartup />
      </Suspense>
    </>
  );
}

async function NewStartup() {
  const viewer = await requireFounder(PATH);
  const result = await loadOwnStartup(viewer.id);
  // One startup per account: with one already, the dashboard is the place to manage it.
  if (result.status === "ok") redirect("/dashboard");
  if (result.status === "error") return <LoadError what="your account's startup" retryHref={PATH} />;
  // loadOwnStartup went through createClient(), which awaited io(): reading the clock is fine here.
  const maxYear = maxFoundedYear(new Date());
  return (
    <div className="mt-10">
      <CreateStartupFlow maxYear={maxYear} />
    </div>
  );
}
