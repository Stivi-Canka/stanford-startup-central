import { cn } from "@/lib/utils";

// Monogram / avatar (DESIGN.md): crisp initials in a square 2px-radius paper
// frame matching StartupMark's geometry. Pure markup, no client JS.

export type MonogramTone = "paper" | "board" | "gold" | "ink";
export type MonogramSize = "xs" | "sm" | "md" | "lg" | "xl" | number;

const TONES: Record<MonogramTone, string> = {
  paper: "bg-paper text-ink ring-1 ring-inset ring-rule-strong",
  board: "bg-paper-board text-ink ring-1 ring-inset ring-rule-strong",
  gold: "bg-gold text-ink ring-1 ring-inset ring-ink/10",
  ink: "bg-ink text-paper-board",
};

const SIZES: Record<Exclude<MonogramSize, number>, string> = {
  xs: "h-7 w-7 text-[11px]",
  sm: "h-9 w-9 text-xs",
  md: "h-11 w-11 text-sm",
  lg: "h-14 w-14 text-base",
  xl: "h-[72px] w-[72px] text-xl",
};

/** Derive crisp 1–2 character initials from a display name or email. */
export function initialsFor(name: string | null | undefined, fallback = "?"): string {
  const cleaned = (name ?? "").trim();
  if (!cleaned) return fallback;

  // If an email is passed as fallback name, use the local part split on punctuation.
  const base = cleaned.includes("@") && !cleaned.includes(" ") ? cleaned.split("@")[0] ?? cleaned : cleaned;
  const parts = base
    .split(/[\s._-]+/)
    .map((part) => part.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ""))
    .filter(Boolean);

  if (parts.length === 0) return fallback;
  if (parts.length === 1) {
    const chars = [...parts[0]];
    return (chars.slice(0, 2).join("") || fallback).toUpperCase();
  }
  const first = [...parts[0]][0] ?? "";
  const last = [...parts[parts.length - 1]][0] ?? "";
  return `${first}${last}`.toUpperCase() || fallback;
}

export type MonogramProps = {
  /** Person or organization name used to derive initials (and accessible label when non-decorative). */
  name?: string | null;
  /** Explicit initials override (max 2 characters recommended). */
  initials?: string;
  /** Fallback text when `name` is empty. Default: "?". */
  fallback?: string;
  /** Paper surface tone. Default: "board". */
  tone?: MonogramTone;
  /** Preset token or exact CSS px side length. Default: "md" (44px). */
  size?: MonogramSize;
  /** True by default when the name is printed right beside the monogram. */
  decorative?: boolean;
  className?: string;
};

export function Monogram({
  name,
  initials,
  fallback = "?",
  tone = "board",
  size = "md",
  decorative = true,
  className,
}: MonogramProps) {
  const text = (initials?.trim() || initialsFor(name, fallback)).slice(0, 2);
  const numeric = typeof size === "number";
  const style = numeric
    ? { width: size, height: size, fontSize: Math.max(11, Math.round(size * 0.34)) }
    : undefined;

  return (
    <span
      aria-hidden={decorative ? "true" : undefined}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : name?.trim() || "Avatar"}
      style={style}
      className={cn(
        "inline-flex shrink-0 select-none items-center justify-center rounded-paper font-sans font-semibold leading-none tracking-[-0.01em]",
        TONES[tone],
        !numeric && SIZES[size],
        className,
      )}
    >
      {text}
    </span>
  );
}
