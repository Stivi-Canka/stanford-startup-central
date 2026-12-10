import { Sheet } from "@/components/paper/sheet";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";

/**
 * Every page but the homepage (DESIGN.md §5): the header on the sky, then the
 * page's content on one paper sheet, with the footer at the sheet's foot
 * unless `footer={false}`. The sky itself is the shared backdrop in the root
 * layout (components/backdrop), which never remounts between pages.
 * Children bring their own <main>.
 *
 * No wrapping element: the sheet's view transition only animates when it's at
 * the top of the page's tree (components/paper/sheet.tsx). The header and the
 * sheet are the body's children, in a column.
 */
export function PageShell({ children, footer = true }: { children: React.ReactNode; footer?: boolean }) {
  return (
    <>
      <SiteNav />
      <Sheet>
        {children}
        {footer && <SiteFooter />}
      </Sheet>
    </>
  );
}
