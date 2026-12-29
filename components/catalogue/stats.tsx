import { MASTHEAD_CONTEXT, TABULAR } from "@/components/paper/tokens";
import { getCatalogueStats } from "@/lib/public-data";
import { cn } from "@/lib/utils";

// The catalogue's masthead context line (Schibsted MASTHEAD_CONTEXT, never mono):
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
}: {
  primary: string;
  secondary?: SecondaryFact | null;
}) {
  return (
    <span
      className={cn(
        "inline-flex flex-wrap items-center gap-x-2 gap-y-1",
        TABULAR,
        MASTHEAD_CONTEXT,
      )}
    >
      <span>{primary}</span>
      {secondary && (
        <>
          <span aria-hidden="true" className="text-paper-board/60">
            ·
          </span>
          <span className="inline-flex items-center gap-1.5">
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
export async function CatalogueStats() {
  const stats = await getCatalogueStats();
  if (!stats) return <span>Stanford Founders Club community</span>;

  const primary =
    stats.startups === 0 ? "No startups listed yet" : `${count(stats.startups, "startup", "startups")} listed`;

  const secondary: SecondaryFact | null =
    stats.raising > 0
      ? { label: `${stats.raising.toLocaleString("en-US")} raising now`, goldDot: true }
      : stats.updates > 0
        ? { label: `${count(stats.updates, "update", "updates")} this month` }
        : null;

  return <Line primary={primary} secondary={secondary} />;
}

export function CatalogueStatsFallback() {
  return (
    <span aria-hidden="true" className="invisible inline-block">
      <Line primary="0 startups listed" />
    </span>
  );
}
