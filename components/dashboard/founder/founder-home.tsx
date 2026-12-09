import { loadOwnStartup, loadOwnUpdates, type OwnUpdates } from "@/components/dashboard/founder/data";
import { FounderEditor } from "@/components/dashboard/founder/editor";
import { LoadError } from "@/components/dashboard/founder/states";
import { maxFoundedYear } from "@/components/dashboard/founder/startup-model";
import type { Viewer } from "@/lib/auth";

// The founder's dashboard (rendered by /dashboard for founder accounts, inside
// its <Suspense>): their own dossier, edited in place, with its updates. With
// no startup yet, the same sheet in create mode.

export async function FounderHome({ viewer }: { viewer: Viewer }) {
  const result = await loadOwnStartup(viewer.id);
  if (result.status === "error") return <LoadError what="your startup" retryHref="/dashboard" />;

  // loadOwnStartup went through createClient(), which awaited io(): reading the clock is fine here.
  const maxYear = maxFoundedYear(new Date());

  if (result.status === "none") {
    return <FounderEditor key="new" startup={null} updates={[]} updatesTotal={0} maxYear={maxYear} />;
  }

  const { startup } = result;
  const own: OwnUpdates = await loadOwnUpdates(startup.id);
  return (
    // Keyed by the startup, never by updated_at: posting an update touches it,
    // and a remount would drop unsaved edits.
    <FounderEditor
      key={startup.id}
      startup={startup}
      updates={own.status === "ok" ? own.updates : []}
      updatesTotal={own.status === "ok" ? own.total : 0}
      updatesFailed={own.status === "error"}
      maxYear={maxYear}
    />
  );
}
