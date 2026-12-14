import { getCatalogueStats } from "@/lib/public-data";
import { cn } from "@/lib/utils";

// The catalogue's masthead context line (mono 12–13/20): specific and useful,
// at most two facts, where every number says what it counts. Read as anon
// through the shared cache (lib/public-data.ts), so it counts only what
// everyone can see.

const count = (n: number, one: string, many: string) => `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;

type SecondaryFact = {
  label: string;
  goldDot?: boolean;
};

function Line({
  primary,
  secondary,
  tone = "sky",
}: {
  primary: string;
  secondary?: SecondaryFact | null;
  tone?: "sky" | "paper";
}) {
  return (
    <span
      className={cn(
        "inline-flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-xs leading-5 sm:text-[13px]",
        tone === "paper" ? "text-ink-3" : "text-paper-board/90 [text-shadow:0_1px_8px_rgb(4_6_11/0.85)]",
      )}
    >
      <span className="tabular-nums">{primary}</span>
      {secondary && (
        <>
          <span aria-hidden="true" className={tone === "paper" ? "text-ink-3/70" : "text-paper-board/60"}>
            ·
          </span>
          <span className="inline-flex items-center gap-1.5 tabular-nums">
            {secondary.goldDot && (
              <span aria-hidden="true" className="h-[7px] w-[7px] shrink-0 rounded-full bg-gold" />
            )}
            {secondary.label}
          </span>
        </>
      )}
    </span>
  );
}

/** The stats line. Reads the database (cached): render inside <Suspense> with <CatalogueStatsFallback />. */
export async function CatalogueStats({ tone = "sky" }: { tone?: "sky" | "paper" }) {
  const stats = await getCatalogueStats();
  if (!stats) return tone === "sky" ? <span>Stanford Founders Club community</span> : null;

  const primary =
    stats.startups === 0 ? "No startups listed yet" : `${count(stats.startups, "startup", "startups")} listed`;

  const secondary: SecondaryFact | null =
    stats.raising > 0
      ? { label: `${stats.raising.toLocaleString("en-US")} raising a round now`, goldDot: true }
      : stats.updates > 0
        ? { label: `${count(stats.updates, "update", "updates")} this month` }
        : null;

  return <Line tone={tone} primary={primary} secondary={secondary} />;
}

export function CatalogueStatsFallback({ tone = "sky" }: { tone?: "sky" | "paper" }) {
  return (
    <span aria-hidden="true" className="invisible inline-block">
      <Line tone={tone} primary="0 startups listed" />
    </span>
  );
}
