import { HeaderActions } from "@/components/site-nav";

/**
 * The landing page's header: fixed and transparent over the scene, with the
 * same actions as every other page (HeaderActions). No site name: the hero's
 * heading is right there.
 */
export function SiteHeader() {
  return (
    <header className="fixed inset-x-0 top-0 z-30">
      <nav aria-label="Main" className="flex h-16 items-center justify-end gap-3 px-5 sm:px-8">
        <HeaderActions />
      </nav>
    </header>
  );
}
