"use client";

import { ChevronDown } from "lucide-react";
import { useId } from "react";
import { cn } from "@/lib/utils";
import { C_FOCUS, C_FOCUS_WITHIN, TOUCH } from "./styles";

// TEMPORARY (design-pass preview). Direction C's small parts: the dot leader,
// the dotted ornament, the Raising mark, the text-style menus and the Raising
// toggle.

/**
 * A row of dots from a name to its value, like a book's contents. Put it in a
 * flex row with items-baseline: it sits on the text's baseline. The dots are
 * anchored to the right end and the leader runs on under the value column
 * (`under`, its width), where the value masks it with the page colour. So
 * every leader in a list ends on the same dot grid and the dots line up from
 * row to row. Slate, or gold for a startup that's raising.
 */
export function DotLeader({ gold, under, className }: { gold?: boolean; under?: string; className?: string }) {
  const color = gold ? "rgb(232 192 98 / 0.9)" : "rgb(138 147 166 / 0.55)";
  return (
    <span
      aria-hidden="true"
      className={cn("ml-3 h-1 min-w-6 flex-1", className)}
      style={{
        marginRight: under ? `calc(-1 * ${under})` : undefined,
        backgroundImage: `radial-gradient(circle at 4px 2px, ${color} 1.15px, transparent 1.65px)`,
        backgroundSize: "8px 4px",
        backgroundRepeat: "repeat-x",
        backgroundPosition: "right bottom",
        maskImage: "linear-gradient(to right, transparent, #000 24px)",
        WebkitMaskImage: "linear-gradient(to right, transparent, #000 24px)",
      }}
    />
  );
}

/**
 * The value at the end of a dot leader: a fixed-width, right-aligned column
 * whose text masks the leader running under it.
 */
export function LeaderValue({ width, children, className }: { width: string; children: React.ReactNode; className?: string }) {
  return (
    // Clicks pass through to a stretched link underneath (catalogue entries).
    <span className={cn("pointer-events-none relative shrink-0 text-right", className)} style={{ width }}>
      <span className="bg-[#070a14] pl-2.5">{children}</span>
    </span>
  );
}

// A line of halftone: dots that swell toward the middle, the largest in
// mosaic gold. The one ornament, between a dossier's facts and its updates.
const ROW = Array.from({ length: 41 }, (_, i) => {
  const t = (i - 20) / 20;
  const v = Math.exp(-t * t * 3.4);
  const level = v < 0.1 ? 1 : v < 0.32 ? 2 : v < 0.6 ? 3 : v < 0.93 ? 4 : 5;
  return { x: 4 + i * 8, r: [0, 0.7, 1.1, 1.6, 2.1, 2.6][level], gold: level === 5 };
});

export function DotRow({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" focusable="false" width={41 * 8} height={8} viewBox={`0 0 ${41 * 8} 8`} className={cn("block max-w-full", className)}>
      {ROW.map((d) => (
        <circle key={d.x} cx={d.x} cy={4} r={d.r} fill={d.gold ? "#e8c062" : "#d9c3a0"} opacity={d.gold ? 0.95 : 0.55} />
      ))}
    </svg>
  );
}

/** "Raising" in mosaic gold after a small gold dot. */
export function RaisingMark({ label = "Raising", className }: { label?: string; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-[#e8c062]", className)}>
      <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#e8c062]" />
      {label}
    </span>
  );
}

/**
 * A menu set as text, "Sector: All" with a small chevron. The control is a
 * native <select> laid invisibly over the text, so it keeps the platform's
 * keyboard handling and pickers (a sheet on Android) and a 44px touch target;
 * the wrapper draws the focus ring. The chosen value is underlined in gold
 * once it narrows the list.
 */
export function TextSelect({
  label,
  value,
  options,
  emptyLabel,
  onChange,
  small,
  className,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  /** The "no filter" option ("All", "Any"); omit when there is always a value (sort). */
  emptyLabel?: string;
  onChange: (value: string) => void;
  small?: boolean;
  className?: string;
}) {
  const id = useId();
  const current = options.find((o) => o.value === value)?.label ?? emptyLabel ?? "";
  const narrowing = emptyLabel !== undefined && value !== "";
  return (
    <span
      className={cn(
        "group relative inline-flex h-10 items-center gap-1 rounded-[2px] font-sans",
        small ? "text-[13px]" : "text-[15px]",
        TOUCH,
        C_FOCUS_WITHIN,
        className,
      )}
    >
      <span aria-hidden="true" className="text-[#9aa1b2]">
        {label}:
      </span>
      <span
        aria-hidden="true"
        className={cn(
          "whitespace-nowrap underline-offset-[6px]",
          small ? "text-[#cfc8ba]" : "text-[#efe6d2]",
          narrowing ? "underline decoration-[#e8c062] decoration-2" : "decoration-[#6b7590] group-hover:underline",
        )}
      >
        {current}
      </span>
      <ChevronDown aria-hidden="true" strokeWidth={1.5} className="h-3.5 w-3.5 shrink-0 text-[#9aa1b2]" />
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="absolute inset-0 h-full w-full cursor-pointer appearance-none opacity-0"
      >
        {emptyLabel !== undefined && <option value="">{emptyLabel}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </span>
  );
}

/** Raising as a text toggle: a small gold dot, filled when on. */
export function RaisingToggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onToggle}
      className={cn("group inline-flex h-10 items-center gap-2 rounded-[2px] font-sans text-[15px]", TOUCH, C_FOCUS)}
    >
      <span
        aria-hidden="true"
        className={cn("h-1.5 w-1.5 shrink-0 rounded-full", on ? "bg-[#e8c062]" : "ring-1 ring-inset ring-[#e8c062]/75")}
      />
      <span
        className={cn(
          "underline-offset-[6px]",
          on ? "text-[#efe6d2] underline decoration-[#e8c062] decoration-2" : "text-[#cfc8ba] decoration-[#6b7590] group-hover:underline",
        )}
      >
        <span className="sr-only">Only startups that are </span>
        Raising
      </span>
    </button>
  );
}

/** "42 / 120" in mono, red past the limit. Point the field's aria-describedby at `id`. */
export function Counter({ id, count, max }: { id: string; count: number; max: number }) {
  const over = count > max;
  return (
    <span id={id} className={cn("font-mono text-xs tabular-nums", over ? "text-[#f0958a]" : "text-[#9aa1b2]")}>
      {count} / {max}
      {over && <span className="sr-only"> (too long)</span>}
    </span>
  );
}

/** Whether an update was edited after posting (more than a minute later). */
export const wasEdited = (u: { created_at: string; updated_at: string }) =>
  Date.parse(u.updated_at) - Date.parse(u.created_at) > 60_000;

/** The start of a long text, cut at a word, with an ellipsis. */
export function excerpt(text: string, max: number) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max - 20)).trimEnd()}…`;
}
