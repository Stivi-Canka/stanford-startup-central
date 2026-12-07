import { PageSky } from "@/components/page-sky/page-sky";
import { SKY_PAGE } from "@/components/page-sky/styles";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";
import { cn } from "@/lib/utils";

/**
 * A page on the hero's sky (night or golden hour), with the site header and
 * footer. Pass `palms` for the swaying palms at the edges. Children bring their
 * own <main>; add SKY_AVOID to content the sky's gulls shouldn't pass behind.
 */
export function PageShell({ children, palms = false, className }: { children: React.ReactNode; palms?: boolean; className?: string }) {
  return (
    <div className={cn(SKY_PAGE, "flex flex-col", className)}>
      <PageSky palms={palms} className="fixed inset-0 -z-10 h-full w-full" />
      <SiteNav />
      <div className="flex flex-1 flex-col">{children}</div>
      <SiteFooter />
    </div>
  );
}
