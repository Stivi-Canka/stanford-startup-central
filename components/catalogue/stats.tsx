import { createPublicClient } from "@/lib/supabase/public";
import { cn } from "@/lib/utils";

// The catalogue's quiet stats context line (mono 12–13/20, the gold Raising dot):
// how many listed startups are raising, and how many updates were posted in
// the last 30 days. Read as anon, so it counts only what everyone can see.

const DAY_MS = 86_400_000;

function Line({
  raising,
  updates,
  tone = "sky",
}: {
  raising: string;
  updates: string;
  tone?: "sky" | "paper";
}) {
  return (
    <span
      className={cn(
        "inline-flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs leading-5 sm:gap-x-5 sm:text-[13px]",
        tone === "paper" ? "text-ink-3" : "text-paper-board/90 [text-shadow:0_1px_8px_rgb(4_6_11/0.85)]",
      )}
    >
      <span className="inline-flex items-center gap-2">
        <span aria-hidden="true" className="h-[7px] w-[7px] shrink-0 rounded-full bg-gold" />
        {raising} raising
      </span>
      <span>{updates} in 30 days</span>
    </span>
  );
}

/** The stats line. Queries the database: render inside <Suspense> with <CatalogueStatsFallback />. */
export async function CatalogueStats({ tone = "sky" }: { tone?: "sky" | "paper" }) {
  const supabase = await createPublicClient();
  const since = new Date(Date.now() - 30 * DAY_MS).toISOString();
  const [raising, updates] = await Promise.all([
    supabase.from("startups").select("id", { count: "exact", head: true }).eq("listed", true).eq("raising", true),
    supabase.from("startup_updates").select("id", { count: "exact", head: true }).gte("created_at", since),
  ]);
  if (raising.error || updates.error || raising.count === null || updates.count === null) {
    return tone === "sky" ? <span>Stanford Founders Club community</span> : null;
  }
  const n = updates.count;
  return (
    <Line
      tone={tone}
      raising={raising.count.toLocaleString("en-US")}
      updates={`${n.toLocaleString("en-US")} ${n === 1 ? "update" : "updates"}`}
    />
  );
}

export function CatalogueStatsFallback({ tone = "sky" }: { tone?: "sky" | "paper" }) {
  return (
    <span aria-hidden="true" className="invisible inline-block">
      <Line tone={tone} raising="0" updates="0 updates" />
    </span>
  );
}
