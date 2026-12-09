import Link from "next/link";
import { cn } from "@/lib/utils";
import { FOCUS } from "./tokens";

// Dashboard tiles (DESIGN.md §6.16): one frame divided into cells by 1px
// lines, like a printed form. Each tile is a link with a line icon, a title
// and one mono status line.

export function TileGrid({ children, className }: { children: React.ReactNode; className?: string }) {
  // The cells draw their right and bottom lines; the frame clips the outer ones.
  return (
    <div className={cn("overflow-hidden rounded-[2px] border border-rule-strong bg-paper-board", className)}>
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
}: {
  href: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number; "aria-hidden"?: boolean }>;
  title: string;
  /** One line: "Listed", "3 updates", "No logo yet". */
  status: string;
  /** A gold dot when active (listed, has updates); an empty ring when not. */
  active?: boolean;
}) {
  return (
    <li className="border-b border-r border-rule-strong">
      <Link
        href={href}
        className={cn(
          "group flex min-h-[132px] flex-col gap-3 p-5 transition-colors duration-120 ease-out hover:bg-paper-sheet",
          FOCUS,
          "focus-visible:-outline-offset-4",
        )}
      >
        <Icon aria-hidden className="h-5 w-5 text-ink-2" strokeWidth={1.5} />
        <span className="mt-auto text-[17px] font-semibold leading-6 tracking-[-0.01em] text-ink decoration-1 underline-offset-[3px] group-hover:underline">
          {title}
        </span>
        <span className="flex items-center gap-2 font-mono text-xs leading-4 text-ink-2">
          <span
            aria-hidden="true"
            className={cn("h-1.5 w-1.5 shrink-0 rounded-full", active ? "bg-gold" : "ring-1 ring-inset ring-rule-strong")}
          />
          {status}
        </span>
      </Link>
    </li>
  );
}
