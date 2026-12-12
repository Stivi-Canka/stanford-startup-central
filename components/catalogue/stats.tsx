import { getCatalogueStats } from "@/lib/public-data";
import { cn } from "@/lib/utils";

// The catalogue's quiet stats context line (mono 12–13/20): how many startups
// are listed, then, only when there are some, how many are raising (with the
// gold Raising dot) and how many updates were posted in the last 30 days.
// Read as anon through the shared cache (lib/public-data.ts), so it counts
// only what everyone can see.

const count = (n: number, one: string, many: string) => `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;

function Line({
  startups,
  raising,
  updates,
  tone = "sky",
}: {
  startups: string;
  raising?: string | null;
  updates?: string | null;
  tone?: "sky" | "paper";
}) {
  return (
    <span
      className={cn(
        "inline-flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs leading-5 sm:gap-x-5 sm:text-[13px]",
        tone === "paper" ? "text-ink-3" : "text-paper-board/90 [text-shadow:0_1px_8px_rgb(4_6_11/0.85)]",
      )}
    >
      <span>{startups}</span>
      {raising && (
        <span className="inline-flex items-center gap-2">
          <span aria-hidden="true" className="h-[7px] w-[7px] shrink-0 rounded-full bg-gold" />
          {raising}
        </span>
      )}
      {updates && <span>{updates}</span>}
    </span>
  );
}

/** The stats line. Reads the database (cached): render inside <Suspense> with <CatalogueStatsFallback />. */
export async function CatalogueStats({ tone = "sky" }: { tone?: "sky" | "paper" }) {
  const stats = await getCatalogueStats();
  if (!stats) return tone === "sky" ? <span>Stanford Founders Club community</span> : null;
  return (
    <Line
      tone={tone}
      startups={count(stats.startups, "startup", "startups")}
      raising={stats.raising > 0 ? `${stats.raising.toLocaleString("en-US")} raising` : null}
      updates={stats.updates > 0 ? `${count(stats.updates, "update", "updates")} in 30 days` : null}
    />
  );
}

export function CatalogueStatsFallback({ tone = "sky" }: { tone?: "sky" | "paper" }) {
  return (
    <span aria-hidden="true" className="invisible inline-block">
      <Line tone={tone} startups="0 startups" />
    </span>
  );
}
