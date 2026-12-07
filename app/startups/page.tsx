import { PageShell } from "@/components/page-shell";
import { SKY_AVOID, SKY_CARD, SKY_LABEL } from "@/components/page-sky/styles";
import { STARTUP_CARD_COLUMNS, StartupCard } from "@/components/startups/startup-card";
import { Button } from "@/components/ui/button";
import { latestMilestones } from "@/lib/milestones-server";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Startups | Stanford Startup Central",
};

// Everyone can browse; /startups/new handles signed-out visitors itself, so the
// button always shows. The grid reads the session cookie through the Supabase
// client, so it sits in <Suspense> (required with cacheComponents).
export default function StartupsPage() {
  return (
    <PageShell background="dots">
      <main className={cn(SKY_AVOID, "mx-auto w-full max-w-6xl px-5 pb-20 pt-8 sm:px-8 sm:pt-12")}>
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className={SKY_LABEL}>Directory</p>
            <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">Startups</h1>
            <p className="mt-3 max-w-xl text-zinc-300">
              What the Stanford Founders Club community is building, newest first.
            </p>
          </div>
          <AddStartupButton className="self-start sm:self-auto" />
        </div>

        <section aria-labelledby="all-startups" className="mt-10">
          <h2 id="all-startups" className="sr-only">
            All startups
          </h2>
          <Suspense fallback={<GridSkeleton />}>
            <StartupGrid />
          </Suspense>
        </section>
      </main>
    </PageShell>
  );
}

function AddStartupButton({ className }: { className?: string }) {
  return (
    <Button asChild className={cn("h-10 px-5", className)}>
      <Link href="/startups/new">
        <Plus aria-hidden="true" />
        Add your startup
      </Link>
    </Button>
  );
}

const GRID = "grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3";

async function StartupGrid() {
  const supabase = await createClient();
  const { data: startups, error } = await supabase
    .from("startups")
    .select(STARTUP_CARD_COLUMNS)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Loading startups failed:", error.code, error.message);
    return (
      <div role="alert" className={cn(SKY_CARD, "px-6 py-10 text-center")}>
        <p className="font-medium text-white">Couldn&apos;t load startups.</p>
        <p className="mt-1 text-sm text-zinc-300">Please refresh the page, or try again in a moment.</p>
      </div>
    );
  }

  if (startups.length === 0) return <EmptyState />;

  // One query for every card's latest milestone.
  const latest = await latestMilestones(
    supabase,
    startups.map((s) => s.id),
  );

  return (
    <ul className={GRID}>
      {startups.map((startup) => (
        <li key={startup.id}>
          <StartupCard startup={startup} latestMilestone={latest.get(startup.id)} />
        </li>
      ))}
    </ul>
  );
}

function EmptyState() {
  return (
    <div className={cn(SKY_CARD, "flex flex-col items-center px-6 py-14 text-center sm:py-16")}>
      {/* A small patch of gold halftone, like the mosaic. Decorative. */}
      <span
        aria-hidden="true"
        className="h-12 w-12 rounded-full"
        style={{
          backgroundImage: "radial-gradient(rgba(253,224,140,0.7) 1.1px, transparent 1.5px)",
          backgroundSize: "6px 6px",
          maskImage: "radial-gradient(closest-side, #000 35%, transparent 100%)",
          WebkitMaskImage: "radial-gradient(closest-side, #000 35%, transparent 100%)",
        }}
      />
      <h3 className="mt-5 text-lg font-semibold text-white">No startups yet</h3>
      <p className="mt-2 max-w-sm text-zinc-300">Be the first to put yours on the map.</p>
      <AddStartupButton className="mt-6" />
    </div>
  );
}

function GridSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Loading startups…</span>
      <ul aria-hidden="true" className={GRID}>
        {[0, 1, 2].map((i) => (
          <li key={i} className={cn(SKY_CARD, "h-full p-5 sm:p-6")}>
            <div className="flex items-start gap-4 motion-safe:animate-pulse">
              <div className="h-11 w-11 shrink-0 rounded-xl bg-white/[0.07]" />
              <div className="flex-1 space-y-2 pt-1">
                <div className="h-4 w-2/3 rounded bg-white/[0.08]" />
                <div className="h-3 w-1/3 rounded bg-white/[0.06]" />
              </div>
            </div>
            <div className="mt-5 space-y-2 motion-safe:animate-pulse">
              <div className="h-3 w-full rounded bg-white/[0.06]" />
              <div className="h-3 w-4/5 rounded bg-white/[0.06]" />
            </div>
            <div className="mt-6 h-px bg-white/10" />
            <div className="mt-4 h-3 w-1/2 rounded bg-white/[0.06]" />
          </li>
        ))}
      </ul>
    </div>
  );
}
