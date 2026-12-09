import { CatalogueAnnouncer } from "@/components/catalogue/announcer";
import { PageShell } from "@/components/page-shell";

// The catalogue and the dossiers share this frame, in the Print edition
// (DESIGN.md): paper, the faint skyline print across the first screen, the
// paper header and footer. `modal` is the @modal slot: the dossier overlay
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
