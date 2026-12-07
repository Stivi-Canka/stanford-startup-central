import { PageShell } from "@/components/page-shell";
import { SKY_AVOID, SKY_CARD } from "@/components/page-sky/styles";
import Link from "next/link";

// Shown for an id that isn't a UUID or doesn't match a startup.
export default function StartupNotFound() {
  return (
    <PageShell background="dots">
      <main className={`${SKY_AVOID} mx-auto flex w-full max-w-3xl flex-col gap-5 px-5 py-10`}>
        <section className={`${SKY_CARD} p-6 sm:p-8`}>
          <h1 className="text-2xl font-semibold tracking-tight">Startup not found</h1>
          <p className="mt-2 text-zinc-300">It may have been removed, or the link may be wrong.</p>
          <p className="mt-6">
            <Link
              href="/startups"
              className="font-medium text-white underline decoration-white/40 underline-offset-[6px] hover:decoration-amber-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-200"
            >
              <span aria-hidden="true">← </span>All startups
            </Link>
          </p>
        </section>
      </main>
    </PageShell>
  );
}
