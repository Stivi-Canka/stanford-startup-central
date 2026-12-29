import Link from "next/link";
import { buttonClass } from "@/components/paper/button";
import { StatusTag } from "@/components/paper/marks";
import { Skeleton } from "@/components/paper/skeleton";
import { LINK, SMALL } from "@/components/paper/tokens";
import { getMembership, getOwnProfiles, getViewer, rolesToVerify, signInPath, type Viewer } from "@/lib/auth";
import { applicationsOpen, eventEndMs, EVENT_ROLES, parseQuestions, type EventRole } from "@/lib/events";
import type { PublicEvent } from "@/lib/events-data";
import { roleLabel } from "@/lib/profiles";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import { EventApplicationStatusCard } from "./application-status";
import { ApplyForm, type ApplyRoleOption } from "./apply-form";
import { eventAudience } from "./event-card";
import { eventHref } from "./format";

// The Apply section of an event page, per viewer (reads the session, so it
// streams inside its own <Suspense>):
// - signed out: "Sign in to apply", then back to the event;
// - already applied: their application's status and date;
// - a founder whose startup already applied (a teammate sent it): the
//   startup's application status, plus the form for any other role they can
//   apply as while applications are open;
// - event over (eventEndMs), or happening now or upcoming with applications
//   closed: says so;
// - holding none of the roles the event accepts: who it's for;
// - otherwise: the apply form, with the roles they hold that the event accepts
//   (founders must be on a startup team; students and investors need their
//   profile).

const TEXT = cn(SMALL, "text-ink-2");

function Message({ children }: { children: React.ReactNode }) {
  return <div className={cn(TEXT, "space-y-3")}>{children}</div>;
}

function CheckFailed({ path }: { path: string }) {
  return (
    <div role="alert" className={TEXT}>
      Couldn&apos;t check your application.{" "}
      <a href={path} className={LINK}>
        Reload the page
      </a>{" "}
      to try again.
    </div>
  );
}

/** What the viewer can apply as, with the reason when they can't yet. */
async function roleOptions(viewer: Viewer, roles: EventRole[]): Promise<ApplyRoleOption[] | null> {
  let profiles;
  try {
    profiles = await getOwnProfiles(viewer.id);
  } catch {
    return null;
  }
  const options: ApplyRoleOption[] = [];
  for (const role of roles) {
    const label = roleLabel(role);
    if (role === "founder") {
      const membership = await getMembership(viewer.id);
      if (!membership) {
        options.push({ role, label, available: false, reason: "List your startup first to apply as a founder.", hasLinkedin: false });
        continue;
      }
      if (membership.role === "owner" && !viewer.stanfordVerified) {
        options.push({ role, label, available: false, reason: "Verify your Stanford email to apply as a founder.", hasLinkedin: false });
        continue;
      }
      if (!profiles.founder) {
        options.push({ role, label, available: false, reason: "Finish your founder profile first.", hasLinkedin: false });
        continue;
      }
      const supabase = await createClient();
      const { data } = await supabase.from("startups").select("name").eq("id", membership.startupId).maybeSingle();
      options.push({ role, label, available: true, startupName: data?.name?.trim() || undefined, hasLinkedin: false });
    } else {
      const profile = role === "student" ? profiles.student : profiles.investor;
      if (!profile) {
        options.push({ role, label, available: false, reason: `Finish your ${role} profile first.`, hasLinkedin: false });
        continue;
      }
      options.push({ role, label, available: true, hasLinkedin: Boolean(profile.linkedin_url) });
    }
  }
  return options;
}

export async function ApplyControl({ event }: { event: PublicEvent }) {
  const path = eventHref(event.id);
  const viewer = await getViewer();
  if (!viewer) {
    return (
      <Message>
        <p>Founders apply with their startup, others with their profile.</p>
        <p>
          {/* The section's one action, so primary. */}
          <Link href={signInPath(path)} className={buttonClass()}>
            Sign in to apply
          </Link>
        </p>
      </Message>
    );
  }

  const supabase = await createClient();
  // createClient() has awaited io(), so the clock is per request.
  const nowMs = Date.now();
  const { data: existing, error } = await supabase
    .from("event_applications")
    .select("as_role, status, created_at")
    .eq("event_id", event.id)
    .eq("applicant_id", viewer.id)
    .maybeSingle();
  if (error) {
    console.error("Loading the event application failed:", error.code, error.message);
    return <CheckFailed path={path} />;
  }
  if (existing) {
    return <EventApplicationStatusCard asRole={existing.as_role} status={existing.status} createdAt={existing.created_at} />;
  }

  let eligible = EVENT_ROLES.map((r) => r.value).filter(
    (r) => event.eligible_roles.includes(r) && viewer.roles.includes(r),
  );

  // Founders apply once per startup: if a teammate already applied, show that
  // application to the whole team (never who sent it) instead of the founder form.
  let startupApplication: { status: string; created_at: string } | null = null;
  if (eligible.includes("founder")) {
    const { data: teamApplications, error: teamError } = await supabase.rpc("startup_event_applications");
    if (teamError) {
      console.error("Loading the startup's event applications failed:", teamError.code, teamError.message);
      return <CheckFailed path={path} />;
    }
    startupApplication = teamApplications?.find((a) => a.event_id === event.id) ?? null;
    if (startupApplication) eligible = eligible.filter((r) => r !== "founder");
  }
  const startupCard = startupApplication ? (
    <EventApplicationStatusCard
      asRole="founder"
      status={startupApplication.status}
      createdAt={startupApplication.created_at}
      forStartup
    />
  ) : null;

  const end = eventEndMs(event);
  const ended = Number.isFinite(end) && end < nowMs;
  const happening = !ended && Date.parse(event.starts_at) <= nowMs;
  const open = applicationsOpen(event, nowMs);
  if (startupCard && (ended || !open || eligible.length === 0)) return startupCard;
  if (ended) {
    return (
      <Message>
        <p>This event has ended.</p>
      </Message>
    );
  }
  if (!open) {
    return (
      <Message>
        {happening && <StatusTag tone="ok">Happening now</StatusTag>}
        <p>Applications are closed.</p>
      </Message>
    );
  }

  if (eligible.length === 0) {
    // Roles they chose that the event accepts, waiting on one step.
    const accepts = (role: EventRole) => event.eligible_roles.includes(role);
    if (rolesToVerify(viewer).some(accepts)) {
      return (
        <Message>
          <p>Verify your Stanford email to apply.</p>
          <p>
            <Link href={`/onboarding?role=${rolesToVerify(viewer).find(accepts)}`} className={buttonClass()}>
              Verify
            </Link>
          </p>
        </Message>
      );
    }
    if (accepts("investor") && viewer.investor.status === "pending") {
      return (
        <Message>
          <p>You can apply once you&apos;re an approved investor.</p>
        </Message>
      );
    }
    return (
      <Message>
        <p>
          {eventAudience(event.eligible_roles)} only. Add the role in{" "}
          <Link href="/dashboard/account" className={LINK}>
            Settings
          </Link>
          .
        </p>
      </Message>
    );
  }

  const options = await roleOptions(viewer, eligible);
  if (!options) {
    return (
      <div role="alert" className={TEXT}>
        Couldn&apos;t load your profile.{" "}
        <a href={path} className={LINK}>
          Reload the page
        </a>{" "}
        to try again.
      </div>
    );
  }
  if (!options.some((o) => o.available)) {
    if (startupCard) return startupCard;
    return (
      <Message>
        {options.map((o) => (
          <p key={o.role}>{o.reason}</p>
        ))}
        <p>
          <Link href="/dashboard" className={buttonClass({ variant: "secondary" })}>
            Go to your dashboard
          </Link>
        </p>
      </Message>
    );
  }

  return (
    <div className="space-y-5">
      {startupCard && (
        <>
          {startupCard}
          <p className={TEXT}>You can also apply on your own.</p>
        </>
      )}
      {happening && <StatusTag tone="ok">Happening now</StatusTag>}
      <ApplyForm eventId={event.id} eventTitle={event.title} options={options} questions={parseQuestions(event.questions)} />
    </div>
  );
}

/** The Apply section while the session loads. */
export function ApplyControlSkeleton() {
  return (
    <div role="status" aria-label="Loading">
      <Skeleton className="h-5 w-2/3" />
      <Skeleton radius="control" tone="strong" className="mt-3 h-10 w-36 [@media(pointer:coarse)]:h-11" />
    </div>
  );
}
