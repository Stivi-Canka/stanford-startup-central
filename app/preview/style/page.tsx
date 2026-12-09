import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import { SAMPLE_STARTUPS } from "@/app/preview/_shared/sample";
import { buttonClass } from "@/components/paper/button";
import { LINK, PAGE, TOUCH_LINK } from "@/components/paper/tokens";
import { DISCLAIMER } from "@/lib/site";
import { cn } from "@/lib/utils";
import { CatalogueDemo, SampleDossier } from "./catalogue-demo";
import { EditorDemo } from "./editor-demo";
import { HeaderSpecimen } from "./header-specimen";
import { SceneDemo } from "./scene-demo";
import {
  ButtonSpecimen,
  ColourSpecimen,
  DashboardSpecimen,
  EmptySpecimen,
  FieldSpecimen,
  MarkSpecimen,
  MenuSpecimen,
  Section,
  TypeSpecimen,
} from "./specimens";

// TEMPORARY (design-v2): the style tile. The background, the type scale, the
// colours, every core component, six sample folders and an open dossier, all
// in the new system (DESIGN.md), on made-up data. Public and never indexed
// (app/preview/layout.tsx); remove with the rest of app/preview.

export const metadata: Metadata = { title: "Style tile | Design preview" };

export default function StyleTile() {
  return (
    <>
      <CatalogueDemo />
      <div className={cn(PAGE, "space-y-16 pb-24")}>
        <Section id="dossier" title="Dossier, as its own page">
          <div className="mx-auto max-w-[880px]">
            <a href="#top" className={buttonClass({ variant: "quiet", size: "sm", className: "-ml-3 mb-4" })}>
              <ArrowLeft aria-hidden="true" strokeWidth={1.5} />
              All startups
            </a>
            <SampleDossier startup={SAMPLE_STARTUPS[0]} headingId="tile-dossier-title" headingLevel="h2" />
          </div>
        </Section>
        <Section id="editor" title="Founder dashboard: the dossier being edited">
          <EditorDemo />
        </Section>
        <Section id="header" title="Header">
          <HeaderSpecimen />
        </Section>
        <Section id="colour" title="Paper and ink">
          <ColourSpecimen />
        </Section>
        <Section id="type" title="Type">
          <TypeSpecimen />
        </Section>
        <Section id="controls" title="Buttons and links">
          <ButtonSpecimen />
        </Section>
        <Section id="forms" title="Fields and forms">
          <FieldSpecimen />
        </Section>
        <Section id="menus" title="Menus and tabs">
          <MenuSpecimen />
        </Section>
        <Section id="marks" title="Stage, Raising and marks">
          <MarkSpecimen />
        </Section>
        <Section id="empty" title="Empty states">
          <EmptySpecimen />
        </Section>
        <Section id="dashboards" title="Dashboard tiles and the feed">
          <DashboardSpecimen />
        </Section>
        <Section id="scene" title="On the Scene">
          <SceneDemo />
        </Section>
      </div>
      <footer className="border-t border-rule">
        <div className={cn(PAGE, "flex flex-wrap items-center justify-between gap-3 py-6 font-mono text-xs leading-4 text-ink-3")}>
          <p>{DISCLAIMER}</p>
          <a href="#top" className={cn(LINK, TOUCH_LINK, "text-ink-3 hover:text-ink")}>
            Privacy
          </a>
        </div>
      </footer>
    </>
  );
}
