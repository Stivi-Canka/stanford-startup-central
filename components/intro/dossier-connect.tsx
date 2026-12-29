import Link from "next/link";
import { Suspense } from "react";
import { IntroButton } from "@/components/intro/intro-button";
import { NotesPanel } from "@/components/intro/notes-panel";
import { buttonClass } from "@/components/paper/button";
import { SMALL } from "@/components/paper/tokens";
import { ReportButton } from "@/components/report-button";
import { getMembership, getViewer, rolesToVerify, type Viewer } from "@/lib/auth";
import type { IntroKind } from "@/lib/intros";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

// The signed-in parts of a dossier beyond Follow: "Request intro" or "I'm
// interested", Report, and an investor's private notes. Each reads the
// session, so each streams inside its own <Suspense> (nothing meanwhile).

type DossierTarget = { id: string; name: string; listed: boolean };

/** Which request the viewer can send: their active role first, then any role they hold. */
function introKindFor(viewer: Viewer): IntroKind | null {
  if (viewer.role === "investor") return "intro";
  if (viewer.role === "student") return "interest";
  if (viewer.roles.includes("investor")) return "intro";
  if (viewer.roles.includes("student")) return "interest";
  return null;
}

/** A role they chose that isn't open yet: the step that opens it, in place of the request. */
function WaitingToConnect({ viewer }: { viewer: Viewer }) {
  if (rolesToVerify(viewer).includes("student")) {
    return (
      <Link href="/onboarding?role=student" className={buttonClass({ variant: "secondary", size: "sm" })}>
        Verify to connect
      </Link>
    );
  }
  if (viewer.investor.status === "pending") {
    return <p className={cn(SMALL, "text-ink-3")}>Intros open once you&apos;re approved.</p>;
  }
  if (viewer.investor.status === "none" && viewer.chosenRoles.includes("investor")) {
    return (
      <Link href="/onboarding?role=investor" className={buttonClass({ variant: "secondary", size: "sm" })}>
        Apply to request intros
      </Link>
    );
  }
  return null;
}

async function onTeam(viewer: Viewer, startupId: string) {
  return (await getMembership(viewer.id))?.startupId === startupId;
}

async function IntroControl({ startup }: { startup: DossierTarget }) {
  const viewer = await getViewer();
  if (!viewer) return null;
  if (await onTeam(viewer, startup.id)) return null;
  const kind = introKindFor(viewer);
  if (!kind) return <WaitingToConnect viewer={viewer} />;

  const supabase = await createClient();
  const [existing, student] = await Promise.all([
    supabase
      .from("intro_requests")
      .select("status")
      .eq("startup_id", startup.id)
      .eq("requester_id", viewer.id)
      .in("status", ["pending", "accepted"])
      .maybeSingle(),
    kind === "interest"
      ? supabase.from("student_profiles").select("resume_path, linkedin_url").eq("user_id", viewer.id).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);
  if (existing.error) console.error("Loading intro state failed:", existing.error.code, existing.error.message);
  if (student.error) console.error("Loading the student profile failed:", student.error.code, student.error.message);
  return (
    <IntroButton
      startupId={startup.id}
      startupName={startup.name}
      kind={kind}
      existing={existing.data ? { status: existing.data.status } : null}
      hasResume={Boolean(student.data?.resume_path)}
      hasLinkedin={Boolean(student.data?.linkedin_url)}
      profileHref={viewer.roles.length > 1 ? "/dashboard/profile?role=student" : "/dashboard/profile"}
    />
  );
}

/** Request intro / I'm interested, for signed-in students and investors (not the startup's own team). */
export function DossierIntro({ startup }: { startup: DossierTarget }) {
  if (!startup.listed) return null;
  return (
    <Suspense fallback={null}>
      <IntroControl startup={startup} />
    </Suspense>
  );
}

async function ReportControl({ startup }: { startup: DossierTarget }) {
  const viewer = await getViewer();
  if (viewer && (await onTeam(viewer, startup.id))) return null;
  return <ReportButton target="startup" targetId={startup.id} label={startup.name} iconOnly />;
}

/** Report this startup (signed-out visitors are asked to sign in when they send it). */
export function DossierReport({ startup }: { startup: DossierTarget }) {
  if (!startup.listed) return null;
  return (
    <Suspense fallback={null}>
      <ReportControl startup={startup} />
    </Suspense>
  );
}

/**
 * On the dossier the notes are one more section of the jacket (top rule, the
 * jacket's reading edge, an H3-sized title) rather than a boxed widget. The
 * investor dashboard keeps the boxed panel.
 */
const DOSSIER_NOTES =
  "mt-6 rounded-none border-x-0 border-b-0 border-t-rule bg-transparent pt-2 [&>form]:border-t-0 [&>form]:px-0 [&>form]:pt-2 [&>summary]:px-0 [&>summary]:text-lg [&>summary]:leading-6 [&>summary]:tracking-[-0.01em]";

async function NotesControl({ startup }: { startup: DossierTarget }) {
  const viewer = await getViewer();
  if (!viewer || !viewer.roles.includes("investor")) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("follows")
    .select("note, pipeline_stage")
    .eq("follower_id", viewer.id)
    .eq("startup_id", startup.id)
    .maybeSingle();
  if (error) console.error("Loading notes failed:", error.code, error.message);
  if (!data) return null;
  return (
    <NotesPanel
      startupId={startup.id}
      initialNote={data.note}
      initialStage={data.pipeline_stage}
      className={DOSSIER_NOTES}
    />
  );
}

/** An investor's private notes and pipeline stage, once they follow the startup. */
export function DossierNotes({ startup }: { startup: DossierTarget }) {
  if (!startup.listed) return null;
  return (
    <Suspense fallback={null}>
      <NotesControl startup={startup} />
    </Suspense>
  );
}
