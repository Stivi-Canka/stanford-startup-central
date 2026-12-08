import type { Viewer } from "@/lib/auth";

// STUB: implemented by workstream E (investor dashboard). Keep the export name and props.
/** The investor's dashboard home: following, the updates feed, discover, account. */
export async function InvestorHome({ viewer }: { viewer: Viewer }) {
  return <p className="font-mono text-sm text-app-muted">Investor dashboard for {viewer.email}</p>;
}
