import type { Metadata } from "next";
import { Suspense } from "react";
import { AppPageHeader, AppSection, StatusLine } from "@/components/app/ui";
import { requireOwnStartup } from "@/components/dashboard/founder/data";
import { VisibilitySkeleton } from "@/components/dashboard/founder/skeletons";
import { LoadError } from "@/components/dashboard/founder/states";
import { VisibilityForm } from "@/components/dashboard/founder/visibility-form";

export const metadata: Metadata = {
  title: "Visibility",
  description: "List your startup in the catalogue, or unlist it so only you can see it.",
};

const PATH = "/dashboard/startup/visibility";

export default function VisibilityPage() {
  return (
    <>
      <AppPageHeader
        trail={[{ label: "dashboard", href: "/dashboard" }, { label: "visibility" }]}
        title="Visibility"
        description="Choose who can see your startup and its updates. You can switch at any time."
      />
      <Suspense fallback={<VisibilitySkeleton />}>
        <Visibility />
      </Suspense>
    </>
  );
}

async function Visibility() {
  const { result } = await requireOwnStartup(PATH);
  if (result.status === "error") return <LoadError what="your startup's visibility" retryHref={PATH} />;
  const { startup } = result;

  return (
    <AppSection
      id="visibility"
      title="Visibility"
      meta={<StatusLine on={startup.listed}>{startup.listed ? "Listed now" : "Unlisted now"}</StatusLine>}
      className="mt-10"
      bodyClassName="pt-7"
    >
      <VisibilityForm listed={startup.listed} />
    </AppSection>
  );
}
