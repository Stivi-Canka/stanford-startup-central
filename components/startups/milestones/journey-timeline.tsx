import { dateToMonth, formatMonth, milestoneKindLabel, type Milestone } from "@/lib/milestones";
import { cn } from "@/lib/utils";

// A startup's journey as a calm vertical timeline, oldest first: a dotted rail
// like the site's halftone, a quiet ring for each milestone and a gold dot for
// the latest. On phones the month sits above each entry; from `sm` up it sits
// in its own column left of the rail. Static, so nothing to reduce for motion.

export type TimelineMilestone = Pick<Milestone, "id" | "kind" | "title" | "details" | "happened_on">;

// The rail is a column of tiny dots, 6px apart.
const rail = (rgba: string): React.CSSProperties => ({
  backgroundImage: `radial-gradient(circle, ${rgba} 0.9px, transparent 1.3px)`,
  backgroundSize: "3px 6px",
  backgroundRepeat: "repeat-y",
  backgroundPosition: "center top",
});
const RAIL = rail("rgba(212,212,216,0.38)");
const RAIL_TO_LATEST = rail("rgba(252,211,77,0.55)");

// Geometry. Phones: the rail's centre is 5.5px in, content starts at 2rem, and
// the dot lines up with the month (a 1.25rem line). From sm: a 7rem month
// column and a 2rem gap put the rail at 8rem, and the dot lines up with the
// title (a 1.5rem line).
const DOT = "left-0 top-[calc(0.625rem_-_5.5px)] sm:left-[calc(8rem_-_5.5px)] sm:top-[calc(0.75rem_-_5.5px)]";
const SEGMENT =
  "left-[4px] top-[0.625rem] -bottom-[0.625rem] w-[3px] sm:left-[calc(8rem_-_1.5px)] sm:top-[0.75rem] sm:-bottom-[0.75rem]";

export function JourneyTimeline({ milestones, className }: { milestones: TimelineMilestone[]; className?: string }) {
  const last = milestones.length - 1;
  return (
    <ol className={cn("relative", className)}>
      {milestones.map((m, i) => {
        const latest = i === last;
        return (
          <li
            key={m.id}
            className="relative grid gap-1 pb-8 pl-8 last:pb-0 sm:grid-cols-[7rem_minmax(0,1fr)] sm:gap-x-8 sm:pl-0"
          >
            {/* The rail down to the next milestone; gold for the last stretch. Decorative. */}
            {!latest && (
              <span
                aria-hidden="true"
                className={cn("absolute", SEGMENT)}
                style={i === last - 1 ? RAIL_TO_LATEST : RAIL}
              />
            )}
            <span
              aria-hidden="true"
              className={cn(
                "absolute h-[11px] w-[11px] rounded-full",
                DOT,
                latest
                  ? "bg-amber-300 shadow-[0_0_0_3px_rgba(252,211,77,0.14),0_0_14px_rgba(252,211,77,0.45)]"
                  : "border border-zinc-400/80 bg-[#070a12]",
              )}
            />

            <time
              dateTime={dateToMonth(m.happened_on)}
              className={cn(
                "text-sm leading-5 tabular-nums sm:text-right sm:leading-6",
                latest ? "text-amber-100" : "text-zinc-400",
              )}
            >
              {formatMonth(m.happened_on)}
            </time>

            <div className="min-w-0">
              <h3 className="break-words font-medium leading-6 text-zinc-100">{m.title}</h3>
              <p className="mt-1.5">
                <span
                  className={cn(
                    "inline-flex items-center rounded-full border px-2 py-px text-xs",
                    latest ? "border-amber-200/35 text-amber-100" : "border-white/15 text-zinc-300",
                  )}
                >
                  {milestoneKindLabel(m.kind)}
                </span>
                {latest && <span className="sr-only"> (latest)</span>}
              </p>
              {m.details && (
                <p className="mt-2 whitespace-pre-line break-words text-sm leading-relaxed text-zinc-300">
                  {m.details}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
