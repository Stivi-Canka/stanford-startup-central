import { DotBackground } from "@/components/dot-background";
import { LazyPageSky } from "@/components/page-sky/lazy-page-sky";
import { SKY_PAGE } from "@/components/page-sky/styles";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";
import { cn } from "@/lib/utils";

/**
 * A marketing page (DESIGN.md §1) with the site header and, unless
 * `footer={false}`, the footer, on one of these backgrounds:
 * - `"sky"` (default): the hero's sky (night or golden hour). Pass `palms` for
 *   the swaying palms at the edges; add SKY_AVOID to content the sky's gulls
 *   shouldn't pass behind.
 * - `"dots"`: a static near-black dot grid (DotBackground), the same by day and
 *   night, with no WebGL and no sun/moon toggle in the header. `palms` is ignored.
 * - `"none"`: the page draws its own fixed background (e.g. the catalogue's
 *   quiet sky). The sun/moon toggle shows unless `showSkyToggle` is false.
 * Children bring their own <main>.
 */
export function PageShell({
  children,
  background = "sky",
  palms = false,
  footer = true,
  showSkyToggle,
  className,
}: {
  children: React.ReactNode;
  background?: "sky" | "dots" | "none";
  palms?: boolean;
  footer?: boolean;
  showSkyToggle?: boolean;
  className?: string;
}) {
  const dots = background === "dots";
  return (
    <div className={cn(SKY_PAGE, dots && "bg-[#060607]", "flex flex-col", className)}>
      {dots && <DotBackground />}
      {background === "sky" && <LazyPageSky palms={palms} className="fixed inset-0 -z-10 h-full w-full" />}
      <SiteNav showSkyToggle={showSkyToggle ?? !dots} />
      <div className="flex flex-1 flex-col">{children}</div>
      {footer && <SiteFooter />}
    </div>
  );
}
