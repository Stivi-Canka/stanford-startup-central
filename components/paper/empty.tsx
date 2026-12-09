import { cn } from "@/lib/utils";
import { EmptyFolder } from "./folder";

// Empty states (DESIGN.md §6.15): one sentence, one action, one small piece of print.

/** A 5 x 3 patch of ink-3 dots, in three sizes like a halftone. Decorative. */
export function DotPatch({ className }: { className?: string }) {
  const sizes = [1.6, 2.4, 3.2, 2.4, 1.6, 2.4, 3.2, 4, 3.2, 2.4, 1.6, 2.4, 3.2, 2.4, 1.6];
  return (
    <svg aria-hidden="true" width={60} height={36} viewBox="0 0 60 36" className={cn("block text-ink-3", className)} focusable="false">
      {sizes.map((r, i) => (
        <circle key={i} cx={6 + (i % 5) * 12} cy={6 + Math.floor(i / 5) * 12} r={r} fill="currentColor" />
      ))}
    </svg>
  );
}

export function EmptyState({
  message,
  action,
  art = "dots",
  className,
}: {
  message: React.ReactNode;
  action?: React.ReactNode;
  /**
   * "folder": the message and action printed on an empty folder's cover (the
   * catalogue: it sits where the folders would, on the print). "dots": a dot
   * patch above them (dashboards, on a sheet or plain paper).
   */
  art?: "folder" | "dots";
  className?: string;
}) {
  const body = (
    <>
      <p className="text-base leading-6 text-ink">{message}</p>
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
