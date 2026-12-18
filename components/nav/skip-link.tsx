import { FOCUS_SCENE } from "@/components/paper/tokens";
import { cn } from "@/lib/utils";
import { HEADER_ROW } from "./styles";

/**
 * "Skip to content": the first stop for keyboard users on every page. Hidden
 * until focused, then a small paper label over the site name, on the header
 * row's grid. Targets the page's `<main id="main" tabIndex={-1}>`. Plain markup
 * (no session, no client JS), so the error pages' headers can use it too.
 */
export function SkipLink() {
  return (
    <div className={cn(HEADER_ROW, "pointer-events-none absolute inset-x-0 top-0 z-50")}>
      <a
        href="#main"
        data-skip-link=""
        className={cn(
          "sr-only rounded-control bg-paper-sheet text-sm font-semibold text-ink shadow-menu [color-scheme:light]",
          "focus:not-sr-only focus:pointer-events-auto focus:inline-flex focus:h-10 focus:items-center focus:px-4",
          FOCUS_SCENE,
        )}
      >
        Skip to content
      </a>
    </div>
  );
}
