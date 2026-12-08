import type { Metadata } from "next";
import { Suspense } from "react";
import { AppPageHeader, AppSection, StatusLine } from "@/components/app/ui";
import { requireOwnStartup } from "@/components/dashboard/founder/data";
import { LogoManager } from "@/components/dashboard/founder/logo-form";
import { LogoSkeleton } from "@/components/dashboard/founder/skeletons";
import { LoadError } from "@/components/dashboard/founder/states";
import { StartupEmblem } from "@/components/startups/emblem";

export const metadata: Metadata = {
  title: "Logo",
  description: "Upload, replace or remove your startup's logo.",
};

const PATH = "/dashboard/startup/logo";

export default function LogoPage() {
  return (
    <>
      <AppPageHeader
        trail={[{ label: "dashboard", href: "/dashboard" }, { label: "logo" }]}
        title="Logo"
        description="Shown on your folder in the catalogue and on your dossier. Without one, your startup uses its generated emblem."
      />
      <Suspense fallback={<LogoSkeleton />}>
        <Logo />
      </Suspense>
    </>
  );
}

async function Logo() {
  const { result } = await requireOwnStartup(PATH);
  if (result.status === "error") return <LoadError what="your logo" retryHref={PATH} />;
  const { startup } = result;
  const hasLogo = Boolean(startup.logo_path);

  return (
    <div className="mt-10 grid gap-8 md:grid-cols-[220px_minmax(0,1fr)] md:items-start">
      <AppSection id="logo-current" title="Current" bodyClassName="grid justify-items-start gap-4 pt-6">
        {/* key: a new logo is a new image, never a stale one. */}
        <StartupEmblem key={startup.logo_path ?? "emblem"} id={startup.id} name={startup.name} logoPath={startup.logo_path} size={96} priority />
        <StatusLine on={hasLogo}>{hasLogo ? "Logo uploaded" : "Using the generated emblem"}</StatusLine>
      </AppSection>
      <AppSection id="logo-change" title={hasLogo ? "Replace or remove" : "Upload"} bodyClassName="pt-7">
        <LogoManager hasLogo={hasLogo} />
      </AppSection>
    </div>
  );
}
