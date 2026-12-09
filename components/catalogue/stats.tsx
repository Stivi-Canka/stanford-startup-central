import { createPublicClient } from "@/lib/supabase/public";

// The catalogue's quiet stats line (mono 13, ink-3, the gold Raising dot) under the heading: how many listed
// startups are raising, and how many updates were posted in the last 30 days.
// Read as anon, so it counts only what everyone can see.

const DAY_MS = 86_400_000;

function Line({ raising, updates }: { raising: string; updates: string }) {
  return (
    <p className="flex flex-wrap items-center gap-x-6 gap-y-1 font-mono text-[13px] leading-5 text-ink-3">
      <span className="inline-flex items-center gap-2">
        <span aria-hidden="true" className="h-[7px] w-[7px] rounded-full bg-gold" />
        {raising} raising
      </span>
      <span>{updates} in the last 30 days</span>
    </p>
  );
}

/** The stats line. Queries the database: render it inside <Suspense> with <CatalogueStatsFallback />. */
export async function CatalogueStats() {
  const supabase = await createPublicClient();
  const since = new Date(Date.now() - 30 * DAY_MS).toISOString();
  const [raising, updates] = await Promise.all([
    supabase.from("startups").select("id", { count: "exact", head: true }).eq("listed", true).eq("raising", true),
    supabase.from("startup_updates").select("id", { count: "exact", head: true }).gte("created_at", since),
  ]);
  if (raising.error || updates.error || raising.count === null || updates.count === null) return null;
  const n = updates.count;
  return (
    <Line raising={raising.count.toLocaleString("en-US")} updates={`${n.toLocaleString("en-US")} ${n === 1 ? "update" : "updates"}`} />
  );
}

export function CatalogueStatsFallback() {
  return (
    <div aria-hidden="true" className="invisible">
      <Line raising="0" updates="0 updates" />
    </div>
  );
}
