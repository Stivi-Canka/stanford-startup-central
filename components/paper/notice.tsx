import { cn } from "@/lib/utils";
import { CARD_TITLE } from "./tokens";
import { DotPatch } from "./empty";

/**
 * A short page message on paper (DESIGN.md): a page not found, a page that
 * didn't load, or a status confirmation. A 480px column on the page's left
 * edge, under the masthead title: a dot patch, the heading, one sentence and
 * its actions. No server-only imports, so error
 * pages (client components) can use it.
 */
export function Notice({
  title,
  children,
  actions,
  role,
  tone = "default",
  headingLevel = "h1",
  as: Tag = "main",
  className,
}: {
  title: React.ReactNode;
  children?: React.ReactNode;
  actions?: React.ReactNode;
  /** "alert" for errors, so the message is announced. */
  role?: "alert";
  /** Subtle tint on the decorative dot patch. Default: "default". */
  tone?: "default" | "danger" | "ok";
  /** Use "h2" inside a MastheadPage whose masthead already renders the page <h1>. */
  headingLevel?: "h1" | "h2";
  /** "div" inside a layout that already has the page's <main>. */
  as?: "main" | "div";
  className?: string;
}) {
  const Heading = headingLevel;
  const dotTone = tone === "danger" ? "text-danger/70" : tone === "ok" ? "text-ok/80" : undefined;

  return (
    <Tag className={cn("flex-1 py-4 sm:py-6", className)}>
      <div className="w-full max-w-[480px]">
        <div role={role}>
          <DotPatch className={dotTone} />
          <Heading className={cn(CARD_TITLE, "mt-5")}>
            {title}
          </Heading>
          {children && <div className="mt-3 text-base leading-[26px] text-ink-2 [text-wrap:pretty]">{children}</div>}
        </div>
        {actions && <div className="mt-6 flex flex-wrap gap-3">{actions}</div>}
      </div>
    </Tag>
  );
}
