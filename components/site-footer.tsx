import Link from "next/link";
import { FOCUS, FOCUS_SCENE } from "@/components/paper/tokens";
import { DISCLAIMER } from "@/lib/site";
import { cn } from "@/lib/utils";

/**
 * The footer (DESIGN.md §6.19): a hairline, then the disclaimer and a link to
 * the privacy page in mono. `"paper"` on the Print pages, `"scene"` on the sky.
 * The landing page and the auth pages have none.
 */
export function SiteFooter({ variant = "paper", className }: { variant?: "paper" | "scene"; className?: string }) {
  const scene = variant === "scene";
  return (
    <footer className={cn("border-t", scene ? "border-paper-board/15 text-paper-board/60" : "border-rule text-ink-3", className)}>
      <div className="mx-auto flex max-w-6xl flex-col gap-x-6 gap-y-2 px-5 py-6 font-mono text-xs leading-5 sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-12">
        <p>{DISCLAIMER}</p>
        <Link
          href="/privacy"
          className={cn(
            "-my-3 inline-flex min-h-11 w-fit items-center rounded-[2px] underline underline-offset-[3px] transition-colors duration-120 ease-out",
            scene
              ? cn("decoration-paper-board/30 hover:text-paper-board hover:decoration-[#e8c062]", FOCUS_SCENE)
              : cn("decoration-rule-strong hover:text-ink hover:decoration-gold-ink", FOCUS),
          )}
        >
          Privacy
        </Link>
      </div>
    </footer>
  );
}
