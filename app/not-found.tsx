import { PageShell } from "@/components/page-shell";
import { SKY_CARD } from "@/components/page-sky/styles";
import Link from "next/link";

export default function NotFound() {
  return (
    <PageShell>
      <main className="flex flex-1 items-center justify-center p-6">
        <div className={`${SKY_CARD} w-full max-w-sm p-6 text-center`}>
          <h1 className="text-2xl font-semibold">Page not found</h1>
          <p className="mt-2 text-zinc-300">That page doesn&apos;t exist, or it has moved.</p>
          <p className="mt-5 flex justify-center gap-5 text-sm">
            <Link href="/" className="underline decoration-white/40 underline-offset-4 hover:decoration-amber-200">
              Home
            </Link>
            <Link href="/startups" className="underline decoration-white/40 underline-offset-4 hover:decoration-amber-200">
              Browse startups
            </Link>
          </p>
        </div>
      </main>
    </PageShell>
  );
}
