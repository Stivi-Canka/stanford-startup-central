import { Suspense } from "react";
import { InviteFolder } from "@/components/paper/folder";
import { getOwnStartupId, getViewer } from "@/lib/auth";

// The dashed "Your startup" folder at the end of a sparse catalogue (fewer
// than six folders, no filters): the same destination as "Add your startup"
// (components/nav/account.tsx: the dashboard when signed in, else sign-up as a
// founder). It reads the session, so it streams in its own <Suspense>, and
// shows nothing for accounts that already own a startup or for investor
// accounts (their dashboard has nowhere to add one). Display only: listing a
// startup is still checked on the server and by RLS.

const SIGNED_OUT_HREF = "/auth/sign-up?role=founder";

async function InviteFolderResolved({ index, className }: { index: number; className?: string }) {
  const viewer = await getViewer();
  if (viewer?.role === "investor") return null;
  if (viewer && (await getOwnStartupId(viewer.id)) !== null) return null;
  return (
    <li>
      <InviteFolder href={viewer ? "/dashboard" : SIGNED_OUT_HREF} label="Add your startup" index={index} className={className} />
    </li>
  );
}

/**
 * The invite folder as a grid item (an <li>, or nothing). Nothing while the
 * session is read, so it never flashes for founders. `index` is its grid
 * position (the number of folders before it), for the tab's offset.
 */
export function InviteFolderSlot({ index, className }: { index: number; className?: string }) {
  return (
    <Suspense fallback={null}>
      <InviteFolderResolved index={index} className={className} />
    </Suspense>
  );
}
