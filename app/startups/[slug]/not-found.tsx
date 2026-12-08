import { DossierMissing } from "@/components/catalogue/dossier-states";

// /startups/<slug> with no listed startup (or one only its owner may see).
// It renders inside the catalogue's layout, on the quiet sky. The title comes
// from the page's generateMetadata ("Startup not found"); Next.js adds noindex.
export default function StartupNotFound() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-5 py-16 sm:px-8">
      <DossierMissing />
    </main>
  );
}
