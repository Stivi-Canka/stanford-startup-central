import { cn } from "@/lib/utils";
import { EmptyFolder } from "./folder";
import { BODY, H3 } from "./tokens";

// Empty states (DESIGN.md §6.12): one concise sentence (optional title),
// one clear next action, and optional print ornament (dashed folder or halftone dots).

/** A 5 x 3 patch of halftone dots in three sizes. Decorative. */
export function DotPatch({ className }: { className?: string }) {
  const sizes = [1.6, 2.4, 3.2, 2.4, 1.6, 2.4, 3.2, 4, 3.2, 2.4, 1.6, 2.4, 3.2, 2.4, 1.6];
  return (
    <svg
      aria-hidden="true"
      width={60}
      height={36}
      viewBox="0 0 60 36"
      className={cn("block text-ink-3", className)}
      focusable="false"
    >
      {sizes.map((r, i) => (
        <circle key={i} cx={6 + (i % 5) * 12} cy={6 + Math.floor(i / 5) * 12} r={r} fill="currentColor" />
      ))}
    </svg>
  );
}

export function EmptyState({
  title,
  message,
  action,
  art = "dots",
  className,
}: {
  /** Optional concise heading above the message (1–4 words). */
  title?: React.ReactNode;
  message: React.ReactNode;
  action?: React.ReactNode;
  /**
   * "folder": a compact dashed folder above the message (the catalogue).
   * "dots": a 5 x 3 dot patch above them (dashboards, lists).
   * "none": plain empty block without artwork (compact tables, admin panels).
   */
  art?: "folder" | "dots" | "none";
  className?: string;
}) {
  const body = (
    <>
      {title && <h2 className={cn(H3, "mb-1")}>{title}</h2>}
      <p className={cn(BODY, title ? "text-ink-2" : "text-ink")}>{message}</p>
      {action && <div className="mt-4">{action}</div>}
    </>
  );
  if (art === "folder") {
    return (
      <div className={cn("flex flex-col items-center border-t border-rule py-10 text-center sm:py-16", className)}>
        <EmptyFolder />
        {body}
      </div>
    );
  }
  return (
    <div className={cn("flex flex-col items-start", className)}>
      {art === "dots" && <DotPatch className="mb-5" />}
      {body}
    </div>
  );
}
