import { cn } from "@/lib/utils";
import { EmptyFolder } from "./folder";

// Empty states (DESIGN.md): never blank — one short sentence (optional title),
// one quiet action, and one small piece of print (dashed folder or halftone dots).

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
  /** Optional concise heading above the message. */
  title?: React.ReactNode;
  message: React.ReactNode;
  action?: React.ReactNode;
  /**
   * "folder": the message and action printed on an empty folder's cover (the
   * catalogue). "dots": a 5 x 3 dot patch above them (dashboards, lists).
   */
  art?: "folder" | "dots";
  className?: string;
}) {
  const body = (
    <>
      {title && <h2 className="mb-1 text-lg font-semibold leading-6 tracking-[-0.01em] text-ink">{title}</h2>}
      <p className={cn("text-base leading-6", title ? "text-ink-2" : "text-ink")}>{message}</p>
      {action && <div className="mt-4">{action}</div>}
    </>
  );
  if (art === "folder") return <EmptyFolder className={className}>{body}</EmptyFolder>;
  return (
    <div className={cn("flex flex-col items-start", className)}>
      <DotPatch className="mb-5" />
      {body}
    </div>
  );
}
