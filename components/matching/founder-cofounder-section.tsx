import { FOUNDER_ROLES_PATH } from "@/components/dashboard/founder/states";
import type { Viewer } from "@/lib/auth";
import { CofounderBoard } from "./cofounder-board";

/**
 * Cofounder matching for founders, on the Roles tab. The tab owns the section
 * around it (id "cofounders", where /dashboard/matches sends founders, and its
 * h2), so this renders only the body: suggestions and mutual matches for a
 * founder looking for a cofounder, or which settings to turn on otherwise.
 * Reads the session: the Roles tab renders it inside its own <Suspense>.
 */
export async function FounderCofounderSection({ viewer }: { viewer: Viewer }) {
  return (
    <div className="mt-1">
      <p className="max-w-[60ch] text-[15px] leading-[22px] text-ink-2">
        Stanford-verified students open to cofounding, picked for what your team needs.
      </p>
      <div className="mt-6">
        <CofounderBoard viewer={viewer} side="founder" headingLevel={3} retryHref={`${FOUNDER_ROLES_PATH}#cofounders`} />
      </div>
    </div>
  );
}
