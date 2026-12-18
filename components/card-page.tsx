import { ViewTransition } from "react";
import { CARD_SHEET } from "@/components/paper/tokens";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";
import { PageForm } from "@/lib/page-form";
import { cn } from "@/lib/utils";

export type CardMaxWidth = "sm" | "md" | "lg";

const CARD_WIDTH: Record<CardMaxWidth, string> = {
  sm: "max-w-[440px]",
  md: "max-w-[520px]",
  lg: "max-w-[640px]",
};

export type CardPageProps = {
  /** Maximum card width: `"sm"` (440px), `"md"` (520px, default), `"lg"` (640px). */
  maxWidth?: CardMaxWidth;
  /** Optional quiet footer rendered inside the foot of the paper card. Defaults to false. */
  footer?: boolean;
  /**
   * `"center"` (default) centers the card in the viewport. `"top"` pins its top
   * edge below the header, for multistep cards whose height changes between
   * steps (onboarding), so the step track never moves.
   */
  align?: "center" | "top";
  /** Optional className merged onto the paper card `<main>` element. */
  className?: string;
  children: React.ReactNode;
};

/**
 * Single-task backdrop card layout (DESIGN.md §2, §5, §8) for sign-in, sign-up,
 * onboarding, password reset, and email confirmation: the full-viewport muted
 * sky backdrop with palms at the sides and one compact paper card centered in
 * the viewport.
 *
 * Renders a Fragment of top-level `<ViewTransition>`s with NO wrapping DOM
 * element above them: `site-header` and `card`.
 */
export function CardPage({ children, maxWidth = "md", footer = false, align = "center", className }: CardPageProps) {
  return (
    <>
      <PageForm form="card" />
      <SiteNav />

      <ViewTransition name="card" enter="auto" exit="auto" share="auto" default="none">
        <div
          className={cn(
            "relative z-10 flex min-h-[calc(100svh-4rem)] w-full flex-col items-center px-5 py-5 sm:px-8 sm:py-10",
            align === "top" ? "justify-start sm:pt-12" : "justify-center",
          )}
        >
          <main
            id="main"
            tabIndex={-1}
            className={cn(
              CARD_SHEET,
              "w-full p-5 outline-none sm:p-8",
              CARD_WIDTH[maxWidth],
              className,
            )}
          >
            {children}
            {footer && <SiteFooter className="pt-8" />}
          </main>
        </div>
      </ViewTransition>
    </>
  );
}
