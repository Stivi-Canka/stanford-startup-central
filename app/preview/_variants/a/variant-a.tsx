"use client";

import { useState } from "react";
import { PreviewBar, PreviewDivider } from "@/app/preview/_shared/chrome";
import { SAMPLE_OPEN, type SampleStartup } from "@/app/preview/_shared/sample";
import { SkyBand } from "@/app/preview/_shared/sky-band";
import { useSampleCatalogue } from "@/app/preview/_shared/use-catalogue";
import { CatalogueA } from "./catalogue";
import { ComponentsA } from "./components";
import { DashboardA } from "./dashboard";
import { DossierA } from "./dossier";
import { HeaderA } from "./header";

// TEMPORARY (design-pass preview). Direction A, Observatory: the whole page.
// Choosing a startup in the catalogue opens it in the dossier section below
// and moves focus to its name.

const DOSSIER_HEADING = "a-dossier-title";

export function VariantA() {
  const catalogue = useSampleCatalogue();
  const [open, setOpen] = useState<SampleStartup>(SAMPLE_OPEN);

  const openDossier = (startup: SampleStartup) => {
    setOpen(startup);
    requestAnimationFrame(() => {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      document.getElementById("dossier")?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
      document.getElementById(DOSSIER_HEADING)?.focus({ preventScroll: true });
    });
  };

  return (
    <div id="top" className="relative isolate min-h-svh bg-[#04060b] pb-32 font-sans text-[#efe6d2]">
      <SkyBand height={300} />
      <HeaderA />
      <CatalogueA catalogue={catalogue} onOpen={openDossier} />

      <PreviewDivider id="dossier" label="Open dossier" note="Opens over the catalogue, as it does now." />
      <div className="px-5 sm:px-8">
        <DossierA key={open.id} startup={open} headingId={DOSSIER_HEADING} />
      </div>

      <PreviewDivider label="Founder dashboard" />
      <DashboardA />

      <PreviewDivider label="Base components" />
      <ComponentsA />

      <PreviewBar current="a" />
    </div>
  );
}
