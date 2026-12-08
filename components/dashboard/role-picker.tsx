import type { Viewer } from "@/lib/auth";

// STUB: implemented by workstream B (auth). Keep the export name and props.
/** For accounts without a type (older ones): choose Founder or Investor, then continue to /dashboard. */
export function RolePicker({ viewer }: { viewer: Viewer }) {
  return <p className="font-mono text-sm text-app-muted">Choose an account type, {viewer.email}</p>;
}
