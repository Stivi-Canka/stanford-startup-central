"use client";

import { useCallback, useState } from "react";
import { PreviewBar, PreviewDivider } from "@/app/preview/_shared/chrome";
import { SAMPLE_OPEN, SAMPLE_STARTUPS } from "@/app/preview/_shared/sample";
import { SkyBand } from "@/app/preview/_shared/sky-band";
import { ArchiveCatalogue } from "./catalogue";
import { ArchiveComponents } from "./components";
import { ArchiveDashboard } from "./dashboard";
import { ArchiveDossier, B_DOSSIER_TITLE_ID } from "./dossier";
import { ArchiveHeader } from "./header";

// TEMPORARY (design-pass preview). Direction B, the archive: the catalogue as
// a drawer of navy pressboard folders, a folder opened flat as the dossier,
// the founder's own dossier as the dashboard, and the base components.

export function VariantB() {
  const [openId, setOpenId] = useState(SAMPLE_OPEN.id);
  const open = SAMPLE_STARTUPS.find((s) => s.id === openId) ?? SAMPLE_OPEN;

  const openFolder = useCallback((id: string) => {
    setOpenId(id);
    // After the new dossier renders: bring it into view and move focus to its name.
    requestAnimationFrame(() => {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      document.getElementById("dossier")?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      document.getElementById(B_DOSSIER_TITLE_ID)?.focus({ preventScroll: true });
    });
  }, []);

  return (
    <>
      <div className="relative isolate min-h-svh bg-[#04060b] pb-32 font-sans text-[#efe6d2]">
        <SkyBand height={300} />
        <ArchiveHeader />
        <main className="mx-auto max-w-6xl px-5 pt-8 sm:px-8 sm:pt-12 lg:px-14">
          <ArchiveCatalogue onOpen={openFolder} />
        </main>

        <PreviewDivider label="Open dossier" id="dossier" note="Choose any folder above to open it here." />
        <section aria-label="Open dossier" className="mx-auto max-w-6xl px-5 sm:px-8 lg:px-14">
          <ArchiveDossier startup={open} />
        </section>

        <PreviewDivider label="Founder dashboard" note="Signed in as the founder of Lagunita Water." />
        <ArchiveDashboard startup={SAMPLE_OPEN} />

        <PreviewDivider label="Base components" />
        <ArchiveComponents />
      </div>
      <PreviewBar current="b" />
    </>
  );
}
