import { CatalogueAnnouncer } from "@/components/catalogue/announcer";
import { ArchiveBackground } from "@/components/archive/background";
import { PageShell } from "@/components/page-shell";

// The catalogue and the dossiers share this frame: the site header and footer
// on the Archive background (components/archive/background.tsx), which
// follows day and night and stays quiet, so the folders are the focus. `modal` is the @modal slot: the dossier
// overlay when a folder is opened from the catalogue (an intercepted
// /startups/<slug>), otherwise nothing. It stays mounted across catalogue
// navigations, and so does the live region that announces result counts.

export default function StartupsLayout({ children, modal }: { children: React.ReactNode; modal: React.ReactNode }) {
  return (
    <>
      <PageShell background="none" showSkyToggle>
        <ArchiveBackground />
        {children}
        <CatalogueAnnouncer />
      </PageShell>
      {modal}
    </>
  );
}
