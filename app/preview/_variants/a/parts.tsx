"use client";

import { ChevronDown, Search, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { PREVIEW_TODAY, daysAgo, type SampleStartup } from "@/app/preview/_shared/sample";
import { STAGES, stageLabel, type Stage } from "@/lib/startups";
import { cn } from "@/lib/utils";
import { A_FOCUS, A_INPUT_LINE } from "./tokens";

// TEMPORARY (design-pass preview). Direction A's instruments: status lights,
// the stage meter, the signal line, and the filter controls.

/**
 * A small status light. On: mosaic gold with a soft glow (live: raising,
 * listed, following). Off: an unlit ring. Decorative: always pair it with text.
 */
export function Led({ on, className }: { on: boolean; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-block h-[7px] w-[7px] shrink-0 rounded-full",
        on
          ? "bg-[#e8c062] shadow-[0_0_0_2px_rgb(232_192_98/0.12),0_0_9px_rgb(232_192_98/0.55)]"
          : "bg-[#070a12] ring-1 ring-inset ring-[#56607c]",
        className,
      )}
    />
  );
}

/** The stage as four lights, lit up to this stage, then its label. */
export function StageLeds({ stage, className }: { stage: Stage | null; className?: string }) {
  const label = stageLabel(stage);
  if (!label) return null;
  const level = STAGES.findIndex((s) => s.value === stage);
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <span aria-hidden="true" className="flex items-center gap-[3px]">
        {STAGES.map((s, i) => (
          <span
            key={s.value}
            className={cn("h-[5px] w-[5px] rounded-full", i <= level ? "bg-[#d9c3a0]" : "ring-1 ring-inset ring-[#3a4460]")}
          />
        ))}
      </span>
      {label}
    </span>
  );
}

const DAY_MS = 86_400_000;

/**
 * Recent activity as a thin signal trace: a flat line with a ping on each day
 * an update was posted, over the last `days` days, newest at the right. The
 * newest ping carries a gold dot. With `ticks`, month initials sit under the
 * line. Decorative; `label` (e.g. "4 updates in the last 90 days") is read instead.
 */
export function SignalLine({
  startup,
  days = 90,
  width = 180,
  height = 26,
  ticks = false,
  className,
}: {
  startup: SampleStartup;
  days?: number;
  width?: number;
  height?: number;
  ticks?: boolean;
  className?: string;
}) {
  const base = Math.round(height * 0.62) + 0.5;
  const amp = Math.min(10, height * 0.42);
  const x = (ago: number) => width - 2 - (ago / days) * (width - 4);
  const pings = startup.updates
    .map((u) => daysAgo(u.created_at))
    .filter((d) => d >= 0 && d < days)
    .sort((a, b) => b - a); // oldest first, left to right
  let path = `M0 ${base}`;
  for (const ago of pings) {
    const px = x(ago);
    path += ` L${(px - 3).toFixed(1)} ${base} L${(px - 1).toFixed(1)} ${base - amp} L${(px + 1).toFixed(1)} ${base + amp * 0.35} L${(px + 2.6).toFixed(1)} ${base}`;
  }
  path += ` L${width} ${base}`;
  const newest = pings.length ? x(pings[pings.length - 1]) : null;

  // Month starts inside the window, for the ticks.
  const months: { x: number; label: string }[] = [];
  if (ticks) {
    const end = Date.parse(PREVIEW_TODAY);
    const start = new Date(end - days * DAY_MS);
    let m = Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 1);
    while (m <= end) {
      months.push({
        x: x((end - m) / DAY_MS),
        label: new Date(m).toLocaleDateString("en-US", { month: "short", timeZone: "UTC" }),
      });
      const d = new Date(m);
      m = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1);
    }
  }

  const h = ticks ? height + 16 : height;
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width={width}
      height={h}
      viewBox={`0 0 ${width} ${h}`}
      className={cn("block max-w-full overflow-visible", className)}
    >
      {months.map((m) => (
        <g key={m.label}>
          <line x1={m.x} x2={m.x} y1={base + 4} y2={base + 7} stroke="#3a4460" strokeWidth="1" />
          <text x={m.x + 3} y={height + 12} fill="#9aa1b2" fontSize="11" fontFamily="var(--font-geist-mono), monospace">
            {m.label}
          </text>
        </g>
      ))}
      <path d={path} fill="none" stroke={pings.length ? "#8a93a6" : "#3a4460"} strokeWidth="1" strokeLinejoin="round" />
      {newest !== null && (
        <>
          <circle cx={newest - 1} cy={base - amp} r="4.5" fill="#e8c062" opacity="0.18" />
          <circle cx={newest - 1} cy={base - amp} r="1.9" fill="#e8c062" />
        </>
      )}
    </svg>
  );
}

/** SignalLine at the full width of its container, redrawn (not scaled) when that changes. */
export function FluidSignalLine(props: Omit<Parameters<typeof SignalLine>[0], "width">) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(120, Math.round(entry.contentRect.width))));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={ref} className="w-full">
      <SignalLine {...props} width={width} />
    </div>
  );
}

/** "4 updates in the last 90 days", or "No updates in the last 90 days". */
export function activityText(startup: SampleStartup, days = 90) {
  const n = startup.updates.filter((u) => daysAgo(u.created_at) < days).length;
  return n === 0 ? `No updates in the last ${days} days` : `${n} ${n === 1 ? "update" : "updates"} in the last ${days} days`;
}

/** The catalogue search: filters as you type. No button; a clear button when there's text. */
export function SearchField({
  value,
  onChange,
  label = "Search startups",
  placeholder = "Search startups",
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  placeholder?: string;
  className?: string;
}) {
  const id = useId();
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div role="search" className={cn("relative min-w-0", className)}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Search aria-hidden="true" strokeWidth={1.5} className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9aa1b2]" />
      <input
        ref={ref}
        id={id}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        spellCheck={false}
        enterKeyHint="search"
        className={cn(A_INPUT_LINE, "pl-9 pr-10 [&::-webkit-search-cancel-button]:appearance-none")}
      />
      {value && (
        <button
          type="button"
          onClick={() => {
            onChange("");
            ref.current?.focus();
          }}
          className={cn(
            "absolute right-1 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-[3px] text-[#9aa1b2] hover:text-[#efe6d2] [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11",
            A_FOCUS,
          )}
        >
          <X aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
          <span className="sr-only">Clear search</span>
        </button>
      )}
    </div>
  );
}

/**
 * A compact menu: a native select (keyboard and phone pickers for free) with
 * its name shown inside the control in mono, like "Sector  All".
 */
export function SelectMenu<T extends string>({
  label,
  value,
  onChange,
  options,
  allLabel,
  bare = false,
  className,
}: {
  label: string;
  value: T | "";
  onChange: (value: T | "") => void;
  options: { value: T; label: string }[];
  /** The "no filter" option, e.g. "All". Omit for menus that always have a value. */
  allLabel?: string;
  /** No border: a small text control (sort). */
  bare?: boolean;
  className?: string;
}) {
  const id = useId();
  // Geist Mono is 0.6em per character: 12px labels are 7.2px a character.
  const inset = 12 + label.length * 7.2 + 8;
  return (
    <div className={cn("relative inline-flex shrink-0", className)}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value as T | "")}
        style={{ paddingLeft: inset }}
        className={cn(
          "h-10 cursor-pointer appearance-none rounded-[3px] pr-8 text-sm text-[#efe6d2] transition-colors duration-[120ms] [@media(pointer:coarse)]:h-11",
          bare
            ? "bg-transparent hover:bg-[#111829]"
            : "border border-[#6b7590] bg-[#070a12] hover:border-[#9aa1b2]",
          value && !bare && "border-[#e8c062]/80",
          A_FOCUS,
        )}
      >
        {allLabel !== undefined && <option value="">{allLabel}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <span aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono text-xs text-[#9aa1b2]">
        {label}
      </span>
      <ChevronDown aria-hidden="true" strokeWidth={1.5} className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9aa1b2]" />
    </div>
  );
}

/** A toggle with a status light: Raising in the filters, Follow on a dossier. */
export function LedToggle({
  pressed,
  onChange,
  children,
  srPrefix,
  className,
}: {
  pressed: boolean;
  onChange: (pressed: boolean) => void;
  children: React.ReactNode;
  /** Read before the label, e.g. "Only startups that are". */
  srPrefix?: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={() => onChange(!pressed)}
      className={cn(
        "inline-flex h-10 shrink-0 items-center gap-2.5 rounded-[3px] border px-3 text-sm transition-colors duration-[120ms] [@media(pointer:coarse)]:h-11",
        pressed
          ? "border-[#e8c062]/80 bg-[#e8c062]/[0.07] text-[#efe6d2]"
          : "border-[#6b7590] bg-[#070a12] text-[#c9c3b6] hover:border-[#9aa1b2] hover:text-[#efe6d2]",
        A_FOCUS,
        className,
      )}
    >
      <Led on={pressed} />
      {srPrefix && <span className="sr-only">{srPrefix} </span>}
      {children}
    </button>
  );
}

/** A row of dots, one per detail, lit for each one filled in ("8 of 9 added"). */
export function DotMeter({ filled, total, className }: { filled: number; total: number; className?: string }) {
  return (
    <span aria-hidden="true" className={cn("inline-flex items-center gap-[3px]", className)}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={cn("h-[5px] w-[5px] rounded-full", i < filled ? "bg-[#d9c3a0]" : "ring-1 ring-inset ring-[#3a4460]")} />
      ))}
    </span>
  );
}
