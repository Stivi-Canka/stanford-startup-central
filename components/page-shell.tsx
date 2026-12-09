import { LazyPageSky } from "@/components/page-sky/lazy-page-sky";
import { PrintBackground } from "@/components/paper/background";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";
import { cn } from "@/lib/utils";

/**
 * A page in one of the two editions (DESIGN.md §1), with the site header and,
 * unless `footer={false}`, the footer. Children bring their own <main>.
 * - `"print"` (default): paper, with the homepage's skyline printed faintly
 *   across the first screen (PrintBackground). The catalogue, the dossiers,
 *   the dashboards, the privacy page.
 * - `"scene"`: the hero's sky (night or golden hour) on near-black; `palms`
 *   adds the swaying palms at the edges. Everything you touch on it is paper
 *   (SCENE_CARD, the paper menus). The auth pages and the 404.
 */
export function PageShell({
  children,
  edition = "print",
  palms = false,
  footer = true,
  className,
}: {
  children: React.ReactNode;
  edition?: "print" | "scene";
  palms?: boolean;
  footer?: boolean;
  className?: string;
}) {
  const scene = edition === "scene";
  return (
    <div
      className={cn(
        "relative isolate flex min-h-svh flex-col",
        !scene && "print-arrive",
        scene ? "bg-[#04060b] text-paper-board [color-scheme:dark]" : "bg-paper text-ink",
        className,
      )}
    >
      {scene ? <LazyPageSky palms={palms} className="fixed inset-0 -z-10 h-full w-full" /> : <PrintBackground />}
      <SiteNav variant={scene ? "scene" : "paper"} />
      <div className="flex flex-1 flex-col">{children}</div>
      {footer && <SiteFooter variant={scene ? "scene" : "paper"} />}
    </div>
  );
}

/**
 * A paper card laid on the Scene (DESIGN.md §6.17): the auth forms and the 404.
 * `sky-avoid` keeps the sky's gulls clear of it.
 */
export const SCENE_CARD =
  "sky-avoid w-full rounded-[2px] bg-paper-sheet p-6 text-ink shadow-scene [color-scheme:light] sm:p-8";
