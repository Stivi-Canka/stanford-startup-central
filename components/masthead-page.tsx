import { MastheadFrame, type MastheadPageProps } from "@/components/masthead-frame";
import { SiteNav } from "@/components/site-nav";

export type { MastheadPageProps } from "@/components/masthead-frame";

/** Session-aware navigation stays on the server. Error pages reuse the frame. */
export function MastheadPage(props: MastheadPageProps) {
  return <MastheadFrame {...props} header={<SiteNav />} />;
}
