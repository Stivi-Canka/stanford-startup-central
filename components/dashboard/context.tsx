import { Suspense } from "react";
import { getOwnStartupId, getViewer } from "@/lib/auth";
import { investorTypeLabel, studentAffiliationLabel } from "@/lib/profiles";
import { createClient } from "@/lib/supabase/server";

// Schibsted masthead context line for Dashboard and Profile pages:
//   - Founder  -> "Founder · <Startup name> · Listed" (or "Unlisted", or "Founder · No startup yet")
//   - Student  -> "Student · <stanford_affiliation>" (fallback "Student")
//   - Investor -> "Investor · <firm_name || investor_type>" (fallback "Investor")
//   - Member   -> "Member" (or "Member · Investor pending" while an application waits)
// When an account holds multiple roles and the line has fewer than 3 facts, appends
// "· N roles" so the masthead stays concise (at most 2-3 facts; DESIGN.md §2.2 & §7).
// Wrapped in <Suspense> so cookie-based Supabase reads (createClient() awaits
// io()) never block static shell prerendering under Next.js 16 cacheComponents.

function Dot() {
  return (
    <span aria-hidden="true" className="shrink-0 text-paper-board/60">
      ·
    </span>
  );
}

function ContextLine({
  role,
  detail,
  tail,
}: {
  role: string;
  detail?: string | null;
  tail?: string | null;
}) {
  if (!detail && !tail) return <span>{role}</span>;
  return (
    <span className="inline-flex min-w-0 max-w-full items-center gap-x-2">
      <span className="shrink-0">{role}</span>
      {detail && (
        <>
          <Dot />
          <span className="truncate">{detail}</span>
        </>
      )}
      {tail && (
        <>
          <Dot />
          <span className="shrink-0">{tail}</span>
        </>
      )}
    </span>
  );
}

async function ViewerContextText({ fallback }: { fallback?: string }) {
  const viewer = await getViewer();
  if (!viewer) return fallback ? <span>{fallback}</span> : null;
  if (!viewer.role) {
    return <ContextLine role="Member" tail={viewer.investor.status === "pending" ? "Investor pending" : null} />;
  }

  const multiRoleLabel = viewer.roles.length > 1 ? `${viewer.roles.length} roles` : null;
  const supabase = await createClient();

  if (viewer.role === "founder") {
    const teamStartupId = await getOwnStartupId(viewer.id);
    const { data: startup, error } = teamStartupId
      ? await supabase.from("startups").select("name, listed").eq("id", teamStartupId).maybeSingle()
      : { data: null, error: null };

    if (error) {
      console.error("Loading founder masthead context failed:", error.code, error.message);
      return <ContextLine role="Founder" tail={multiRoleLabel} />;
    }

    if (!startup) {
      return <ContextLine role="Founder" detail="No startup yet" tail={multiRoleLabel} />;
    }

    const startupName = startup.name.trim() || "Untitled startup";
    const status = startup.listed ? "Listed" : "Unlisted";
    // Already 3 facts ("Founder · <Startup> · Listed"): keep concise.
    return <ContextLine role="Founder" detail={startupName} tail={status} />;
  }

  if (viewer.role === "student") {
    const { data: profile, error } = await supabase
      .from("student_profiles")
      .select("stanford_affiliation")
      .eq("user_id", viewer.id)
      .maybeSingle();

    if (error) console.error("Loading student masthead context failed:", error.code, error.message);

    const affiliation = studentAffiliationLabel(profile?.stanford_affiliation);
    return <ContextLine role="Student" detail={affiliation} tail={multiRoleLabel} />;
  }

  const { data: profile, error } = await supabase
    .from("investor_profiles")
    .select("firm_name, investor_type")
    .eq("user_id", viewer.id)
    .maybeSingle();

  if (error) console.error("Loading investor masthead context failed:", error.code, error.message);

  const detail = profile?.firm_name?.trim() || investorTypeLabel(profile?.investor_type);
  return <ContextLine role="Investor" detail={detail} tail={multiRoleLabel} />;
}

/** Masthead context line showing the signed-in viewer's role and key context. */
export function DashboardContext({ fallback = "Account" }: { fallback?: string }) {
  return (
    // An empty line of text holds the line's exact height, so the title above never moves when it streams in.
    <Suspense fallback={<span aria-hidden="true">{"\u00a0"}</span>}>
      <ViewerContextText fallback={fallback} />
    </Suspense>
  );
}
