import { CatalogueAnnouncer } from "@/components/catalogue/announcer";

// Thin layout for /startups and /startups/[slug]: no wrapping DOM element above
// {children} so each page's top-level <ViewTransition>s inside <MastheadPage>
// activate per React 19.3 rules (DESIGN.md §8). `modal` is the @modal slot
// (the dossier overlay when a folder is opened from the catalogue); the polite
// live region stays mounted across filter/search navigations.
export default function StartupsLayout({ children, modal }: { children: React.ReactNode; modal: React.ReactNode }) {
  return (
    <>
      {children}
      <CatalogueAnnouncer />
      {modal}
    </>
  );
}
