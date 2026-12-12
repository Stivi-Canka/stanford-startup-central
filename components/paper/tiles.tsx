import Link from "next/link";
import { cn } from "@/lib/utils";
import { FOCUS } from "./tokens";

// Dashboard tiles (DESIGN.md): one board-stock frame divided into cells by 1px
// rule-strong lines, like a printed form. Each tile is a link with a 20px
// Lucide line icon (stroke 1.5), a title and one mono status line.

export function TileGrid({ children, className }: { children: React.ReactNode; className?: string }) {
  // The cells draw their right and bottom lines; the frame clips the outer ones.
  return (
    <div className={cn("overflow-hidden rounded-paper border border-rule-strong bg-paper-board", className)}>
      <ul className="-mb-px -mr-px grid sm:grid-cols-2 lg:grid-cols-3">{children}</ul>
    </div>
  );
}

export function Tile({
  href,
  icon: Icon,
  title,
  status,
  active = false,
  disabled = false,
  soon = false,
}: {
  href: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number; "aria-hidden"?: boolean }>;
  title: string;
  /** One line: "Listed", "3 updates", "No logo yet". */
  status: string;
  /** A gold dot when active (listed, has updates); an empty ring when not. */
  active?: boolean;
  disabled?: boolean;
  soon?: boolean;
}) {
  const nonInteractive = disabled || soon;
  const content = (
    <>
      <span className="flex items-start justify-between gap-2">
        <Icon aria-hidden className={cn("h-5 w-5", nonInteractive ? "text-ink-3" : "text-ink-2")} strokeWidth={1.5} />
        {soon && (
          <span className="rounded-paper border border-rule bg-paper-wash px-1.5 py-px font-mono text-[11px] font-medium leading-4 text-ink-3">
            Soon
          </span>
        )}
      </span>
      <span
        className={cn(
          "mt-auto text-[17px] font-semibold leading-6 tracking-[-0.01em] decoration-1 underline-offset-[3px]",
          nonInteractive ? "text-ink-3" : "text-ink group-hover:underline",
        )}
      >
        {title}
      </span>
      <span className={cn("flex items-center gap-2 font-mono text-xs leading-4", nonInteractive ? "text-ink-3" : "text-ink-2")}>
        <span
          aria-hidden="true"
          className={cn(
            "h-1.5 w-1.5 shrink-0 rounded-full",
            !nonInteractive && active ? "bg-gold" : "ring-1 ring-inset ring-rule-strong",
          )}
        />
        {status}
      </span>
    </>
  );

  return (
    <li className="border-b border-r border-rule-strong">
      {nonInteractive ? (
        <div
          aria-disabled="true"
          className="flex min-h-[132px] cursor-not-allowed flex-col gap-3 bg-paper-board/60 p-5"
        >
          {content}
        </div>
      ) : (
        <Link
          href={href}
          className={cn(
            "group flex min-h-[132px] flex-col gap-3 p-5 transition-colors duration-120 ease-out hover:bg-paper-sheet active:bg-paper-wash",
            FOCUS,
            "focus-visible:-outline-offset-4",
          )}
        >
          {content}
        </Link>
      )}
    </li>
  );
}
