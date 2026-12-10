import { cn } from "@/lib/utils";
import { DotPatch } from "./empty";

/**
 * A short page message on the sheet (DESIGN.md §6.15): a page not found, a page
 * that didn't load. A centred 480px column: a dot patch, the heading, one
 * sentence and its actions. No server-only imports, so error pages (client
 * components) can use it.
 */
export function Notice({
  title,
  children,
  actions,
  role,
  as: Tag = "main",
  className,
}: {
  title: React.ReactNode;
  children?: React.ReactNode;
  actions?: React.ReactNode;
  /** "alert" for errors, so the message is announced. */
  role?: "alert";
  /** "div" inside a layout that already has the page's <main> (the dashboard). */
  as?: "main" | "div";
  className?: string;
}) {
  return (
    <Tag className={cn("flex flex-1 flex-col sm:pt-[6vh]", className)}>
      <div className="mx-auto w-full max-w-[480px]">
        <div role={role}>
          <DotPatch />
          <h1 className="mt-6 text-[30px] font-bold leading-[34px] tracking-[-0.02em] text-ink sm:text-[32px] sm:leading-[38px]">
            {title}
          </h1>
          {children && <div className="mt-3 text-base leading-[26px] text-ink-2">{children}</div>}
        </div>
        {actions && <div className="mt-8 flex flex-wrap gap-3">{actions}</div>}
      </div>
    </Tag>
  );
}
