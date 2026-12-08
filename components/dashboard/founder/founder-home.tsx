import type { Viewer } from "@/lib/auth";

// STUB: implemented by workstream D (founder dashboard). Keep the export name and props.
/** The founder's dashboard home: the tile grid, or the guided "Create your startup" flow. */
export async function FounderHome({ viewer }: { viewer: Viewer }) {
  return <p className="font-mono text-sm text-app-muted">Founder dashboard for {viewer.email}</p>;
}
