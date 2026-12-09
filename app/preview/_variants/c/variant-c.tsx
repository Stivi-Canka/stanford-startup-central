"use client";

import { useRef, useState } from "react";
import { PreviewBar, PreviewDivider } from "@/app/preview/_shared/chrome";
import { SAMPLE_OPEN, SAMPLE_STARTUPS } from "@/app/preview/_shared/sample";
import { SkyBand } from "@/app/preview/_shared/sky-band";
import { CatalogueC } from "./catalogue";
import { ComponentsC } from "./components";
import { DashboardC } from "./dashboard";
import { DossierC } from "./dossier";
import { HeaderC } from "./header";
import { scrollToId } from "./styles";

// TEMPORARY (design-pass preview). Direction C, quiet editorial: the whole
// page. Choosing a startup in the index opens its dossier below, scrolls to
// it and moves focus to its name.

export function VariantC() {
  const [openId, setOpenId] = useState(SAMPLE_OPEN.id);
  const open = SAMPLE_STARTUPS.find((s) => s.id === openId) ?? SAMPLE_OPEN;
  const headingRef = useRef<HTMLHeadingElement>(null);

  const openDossier = (id: string) => {
    setOpenId(id);
    requestAnimationFrame(() => {
      scrollToId("dossier");
      headingRef.current?.focus({ preventScroll: true });
    });
  };

  return (
    <div className="relative isolate min-h-svh bg-[#070a14] pb-32 font-sans text-[#efe6d2] antialiased">
      <SkyBand height={240} solid={0.35} />
      <HeaderC />
      <CatalogueC onOpen={openDossier} />

      <PreviewDivider label="Open dossier" id="dossier" note="Choose a startup in the index to open it here." />
      <DossierC key={open.id} startup={open} headingRef={headingRef} />

      <PreviewDivider label="Founder dashboard" id="dashboard" />
      <DashboardC startup={SAMPLE_OPEN} />

      <PreviewDivider label="Base components" />
      <ComponentsC />

      <PreviewBar current="c" />
    </div>
  );
}
