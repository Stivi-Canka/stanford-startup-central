import { CatalogueAnnouncer } from "@/components/catalogue/announcer";
import { PageShell } from "@/components/page-shell";

// The catalogue and the dossiers share this frame: the header on the sky and
// the sheet (DESIGN.md §5). `modal` is the @modal slot: the dossier overlay
// when a folder is opened from the catalogue (an intercepted /startups/<slug>),
// otherwise nothing. It stays mounted across catalogue navigations, and so
// does the live region that announces result counts.
export default function StartupsLayout({ children, modal }: { children: React.ReactNode; modal: React.ReactNode }) {
  return (
    <>
      <PageShell>
        {children}
        <CatalogueAnnouncer />
      </PageShell>
      {modal}
    </>
  );
}
