import { ViewTransition } from "react";
import { SiteFooter } from "@/components/site-footer";
import { MASTHEAD_CONTEXT, MASTHEAD_TITLE } from "@/components/paper/tokens";
import { CONTAINER } from "@/lib/layout";
import { PageForm } from "@/lib/page-form";
import { cn } from "@/lib/utils";

export type MastheadPageProps = {
  /** Page title rendered in the masthead band in bold Schibsted Grotesk (DISPLAY scale). */
  title: React.ReactNode;
  /** Optional quiet context line below the title in Schibsted Grotesk (15–16px). */
  context?: React.ReactNode;
  /** Heading tag for the masthead title. Use `"p"` when page content owns the `<h1>` (e.g. dossier). */
  titleAs?: "h1" | "p";
  /**
   * Optional compact light-on-sky action(s) aligned at the right end of the masthead band.
   * Keep primary page CTAs on paper so the compact 112px phone masthead band stays uncluttered.
   */
  actions?: React.ReactNode;
  /** Render the site footer at the foot of the paper surface. Defaults to true. */
  footer?: boolean;
  /** Optional className merged onto `<main>` inside `page-content`. */
  className?: string;
  children: React.ReactNode;
};

/**
 * Standard browse/work page layout (DESIGN.md §2, §5, §8):
 * - Top full-width masthead band (height `--mh`: 176 / 240 / 280px) over the
 *   shared sky backdrop with dimmed dots and a soft dark scrim behind the
 *   Schibsted title and context line for >= 4.5:1 contrast in day and night.
 * - Full-width white paper surface starting at `top: var(--mh)` down
 *   to the bottom of the page, with content on the centered 1200px grid.
 *
 * Renders a Fragment of top-level `<ViewTransition>`s with NO wrapping DOM
 * element above them (required by React 19.3 so enter/exit/share transitions
 * fire): `site-header`, `masthead-text`, `paper`, `page-content`.
 */
export function MastheadFrame({
  header,
  title,
  context,
  titleAs = "h1",
  actions,
  footer = true,
  className,
  children,
}: MastheadPageProps & { header: React.ReactNode }) {
  const TitleTag = titleAs;

  return (
    <>
      <PageForm form="masthead" />
      {header}

      <div
        aria-hidden="true"
        data-masthead-scrim=""
        className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[var(--mh)] print:hidden"
        style={{ backgroundImage: "var(--masthead-scrim)" }}
      />

      <ViewTransition name="masthead-text" enter="auto" exit="auto" share="auto" default="none">
        <div
          data-masthead-band=""
          className={cn(
            CONTAINER,
            "relative z-20 flex h-[calc(var(--mh)-4rem)] flex-col justify-end pb-4 text-paper-board [color-scheme:dark] sm:pb-7 lg:pb-8",
          )}
        >
          <div className="flex flex-nowrap items-end justify-between gap-x-4 sm:flex-wrap sm:gap-x-6 sm:gap-y-2">
            <div className="min-w-0 [text-shadow:0_1px_10px_rgb(4_6_11/0.72)]">
              <TitleTag className={MASTHEAD_TITLE}>
                {title}
              </TitleTag>
              {context ? (
                <div className={cn(MASTHEAD_CONTEXT, "mt-2")}>
                  {context}
                </div>
              ) : null}
            </div>
            {actions ? <div className="flex shrink-0 items-center gap-2.5 sm:flex-wrap">{actions}</div> : null}
          </div>
        </div>
      </ViewTransition>

      <ViewTransition name="paper" enter="auto" exit="auto" share="auto" default="none">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 top-[var(--mh)] z-0 bg-paper [color-scheme:light]"
        />
      </ViewTransition>

      <ViewTransition name="page-content" enter="auto" exit="auto" share="auto" default="none">
        <div className={cn(CONTAINER, "relative z-10 flex min-h-[calc(100svh-var(--mh))] flex-col text-ink [color-scheme:light]")}>
          <main id="main" tabIndex={-1} className={cn("flex min-w-0 flex-1 flex-col outline-none pt-6 sm:pt-8 lg:pt-10", !footer && "pb-12 sm:pb-14 lg:pb-16", className)}>
            {children}
          </main>
          {footer && <SiteFooter />}
        </div>
      </ViewTransition>
    </>
  );
}
