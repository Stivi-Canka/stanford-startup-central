import { Suspense } from "react";
import { getViewer } from "@/lib/auth";
import { investorTypeLabel, studentAffiliationLabel } from "@/lib/profiles";
import { createClient } from "@/lib/supabase/server";

// Quiet Plex Mono masthead context line for Dashboard and Profile pages:
//   - Founder  -> "Founder · <Startup name> · Listed" (or "Unlisted", or "Founder · No startup yet")
//   - Student  -> "Student · <stanford_affiliation>" (fallback "Student")
//   - Investor -> "Investor · <firm_name || investor_type>" (fallback "Investor")
// Wrapped in <Suspense> so cookie-based Supabase reads (createClient() awaits
// io()) never block static shell prerendering under Next.js 16 cacheComponents.

function Dot() {
  return (
    <span aria-hidden="true" className="shrink-0 text-paper-board/60">
      ·
    </span>
  );
}

async function ViewerContextText({ fallback }: { fallback?: string }) {
  const viewer = await getViewer();
  if (!viewer) return fallback ? <span>{fallback}</span> : null;
  if (!viewer.role) return <span>{fallback}</span>;

  const supabase = await createClient();

  if (viewer.role === "founder") {
    const { data: startup, error } = await supabase
      .from("startups")
      .select("name, listed")
      .eq("created_by", viewer.id)
      .maybeSingle();

    if (error) {
      console.error("Loading founder masthead context failed:", error.code, error.message);
      return <span>Founder</span>;
    }

    if (!startup) {
      return (
        <span className="inline-flex min-w-0 items-center gap-x-2">
          <span className="shrink-0">Founder</span>
          <Dot />
          <span className="truncate">No startup yet</span>
        </span>
      );
    }

    const startupName = startup.name.trim() || "Untitled startup";
    const status = startup.listed ? "Listed" : "Unlisted";
    return (
      <span className="inline-flex min-w-0 max-w-full items-center gap-x-2">
        <span className="shrink-0">Founder</span>
        <Dot />
        <span className="truncate">{startupName}</span>
        <Dot />
        <span className="shrink-0">{status}</span>
      </span>
    );
  }

  if (viewer.role === "student") {
    const { data: profile, error } = await supabase
      .from("student_profiles")
      .select("stanford_affiliation")
      .eq("user_id", viewer.id)
      .maybeSingle();

    if (error) console.error("Loading student masthead context failed:", error.code, error.message);

    const affiliation = studentAffiliationLabel(profile?.stanford_affiliation);
    if (!affiliation) return <span>Student</span>;
    return (
      <span className="inline-flex min-w-0 max-w-full items-center gap-x-2">
        <span className="shrink-0">Student</span>
        <Dot />
        <span className="truncate">{affiliation}</span>
      </span>
    );
  }

  const { data: profile, error } = await supabase
    .from("investor_profiles")
    .select("firm_name, investor_type")
    .eq("user_id", viewer.id)
    .maybeSingle();

  if (error) console.error("Loading investor masthead context failed:", error.code, error.message);

  const detail = profile?.firm_name?.trim() || investorTypeLabel(profile?.investor_type);
  if (!detail) return <span>Investor</span>;
  return (
    <span className="inline-flex min-w-0 max-w-full items-center gap-x-2">
      <span className="shrink-0">Investor</span>
      <Dot />
      <span className="truncate">{detail}</span>
    </span>
  );
}

/** Masthead context line showing the signed-in viewer's role and key context. */
export function DashboardContext({ fallback = "Account" }: { fallback?: string }) {
  return (
    <Suspense fallback={<span className="inline-block h-5" aria-hidden="true" />}>
      <ViewerContextText fallback={fallback} />
    </Suspense>
  );
}
