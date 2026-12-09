import Link from "next/link";
import { buttonClass } from "@/components/paper/button";
import { DotPatch } from "@/components/paper/empty";
import { CATALOGUE_PATH } from "@/lib/catalogue";

// /startups/<slug> with no listed startup (or one only its owner may see).
// It renders inside the catalogue's layout, on the Print: a short note on a
// sheet. The title comes from the page's generateMetadata ("Startup not
// found"); Next.js adds noindex.
export default function StartupNotFound() {
  return (
    <main className="mx-auto flex w-full max-w-[480px] flex-1 flex-col justify-center px-5 py-16 sm:px-0">
      <div className="rounded-[2px] bg-paper-sheet p-6 text-ink shadow-sheet sm:p-8">
        <DotPatch />
        <h1 className="mt-6 text-2xl font-bold leading-[30px] tracking-[-0.02em] text-ink">Startup not found</h1>
        <p className="mt-3 text-[15px] leading-[22px] text-ink-2">It may be unlisted, removed or mistyped.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href={CATALOGUE_PATH} className={buttonClass()}>
            Browse startups
          </Link>
          <Link href="/" className={buttonClass({ variant: "secondary" })}>
            Go home
          </Link>
        </div>
      </div>
    </main>
  );
}
