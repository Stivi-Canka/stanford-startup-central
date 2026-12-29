import Link from "next/link";
import { cache, Suspense } from "react";
import { OPPORTUNITIES_PATH } from "@/components/dashboard/investor/states";
import { buttonClass } from "@/components/paper/button";
import { ApplyButton } from "@/components/roles/apply-button";
import { getMembership, getViewer, rolesToVerify, signInPath } from "@/lib/auth";
import { workAuthorizationLabel } from "@/lib/profiles";
import { roleAnchor } from "@/lib/roles";
import { startupHref } from "@/lib/startups";
import { createClient } from "@/lib/supabase/server";

// Apply, per viewer, under each open role on a dossier:
// - signed out: an "Apply" link to sign in, then back to the role;
// - holding the student role and not on the startup's team: ApplyButton
//   ("Applied" with its status once they have);
// - a student who hasn't verified their Stanford email: a link to do it;
// - everyone else (founders, investors without the student role): nothing.
// Reads the session, so each control streams inside its own <Suspense>, with
// the signed-out link meanwhile. The viewer's applications to this startup and
// their student profile flags load once per request for all of its roles.

type ApplyStartup = { id: string; slug: string; name: string; listed: boolean };
type ApplyRole = { id: string; title: string };

function SignInToApply({ startup, role }: { startup: ApplyStartup; role: ApplyRole }) {
  return (
    <Link
      href={signInPath(`${startupHref(startup.slug)}#${roleAnchor(role.id)}`)}
      className={buttonClass({ variant: "secondary", size: "sm" })}
    >
      Apply
      <span className="sr-only">
        {" "}
        to {role.title} at {startup.name}
      </span>
    </Link>
  );
}

type ApplyContext = {
  onTeam: boolean;
  /** role_id -> status of the viewer's application. */
  applied: Map<string, string>;
  hasResume: boolean;
  workAuthorization: string | null;
  hasLinkedin: boolean;
};

/** Everything the controls need for one viewer and startup, once per request. */
const loadApplyContext = cache(async (viewerId: string, startupId: string): Promise<ApplyContext> => {
  const membership = await getMembership(viewerId);
  if (membership?.startupId === startupId) {
    return { onTeam: true, applied: new Map(), hasResume: false, workAuthorization: null, hasLinkedin: false };
  }
  const supabase = await createClient();
  const [applications, student] = await Promise.all([
    supabase.from("role_applications").select("role_id, status").eq("startup_id", startupId).eq("applicant_id", viewerId),
    supabase
      .from("student_profiles")
      .select("resume_path, work_authorization, linkedin_url")
      .eq("user_id", viewerId)
      .maybeSingle(),
  ]);
  if (applications.error) console.error("Loading applications failed:", applications.error.code, applications.error.message);
  if (student.error) console.error("Loading the student profile failed:", student.error.code, student.error.message);
  return {
    onTeam: false,
    applied: new Map((applications.data ?? []).map((a) => [a.role_id, a.status])),
    hasResume: Boolean(student.data?.resume_path),
    workAuthorization: workAuthorizationLabel(student.data?.work_authorization),
    hasLinkedin: Boolean(student.data?.linkedin_url),
  };
});

async function ApplyControl({ startup, role }: { startup: ApplyStartup; role: ApplyRole }) {
  const viewer = await getViewer();
  if (!viewer) return <SignInToApply startup={startup} role={role} />;
  if (!viewer.roles.includes("student")) {
    if (!rolesToVerify(viewer).includes("student")) return null;
    return (
      <Link href="/onboarding?role=student" className={buttonClass({ variant: "secondary", size: "sm" })}>
        Verify to apply
        <span className="sr-only">
          {" "}
          to {role.title} at {startup.name}
        </span>
      </Link>
    );
  }
  const context = await loadApplyContext(viewer.id, startup.id);
  if (context.onTeam) return null;
  const status = context.applied.get(role.id);
  return (
    <ApplyButton
      roleId={role.id}
      roleTitle={role.title}
      startupName={startup.name}
      existing={status ? { status } : null}
      appliedHref={OPPORTUNITIES_PATH}
      hasResume={context.hasResume}
      workAuthorization={context.workAuthorization}
      hasLinkedin={context.hasLinkedin}
      profileHref={viewer.roles.length > 1 ? "/dashboard/profile?role=student" : "/dashboard/profile"}
    />
  );
}

/** The Apply control for one open role of a listed startup. Nothing on hidden previews. */
export function DossierApply({ startup, role }: { startup: ApplyStartup; role: ApplyRole }) {
  if (!startup.listed) return null;
  return (
    <Suspense fallback={<SignInToApply startup={startup} role={role} />}>
      <ApplyControl startup={startup} role={role} />
    </Suspense>
  );
}

/** The dossier's applyFor prop for `startup`. */
export function applyForStartup(startup: ApplyStartup) {
  function applyFor(role: ApplyRole) {
    return <DossierApply startup={startup} role={role} />;
  }
  return applyFor;
}
