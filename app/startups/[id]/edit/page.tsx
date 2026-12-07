import { updateStartup, type StartupFormValues } from "@/app/startups/actions";
import { PageShell } from "@/components/page-shell";
import { SKY_AVOID, SKY_CARD } from "@/components/page-sky/styles";
import { StartupForm } from "@/components/startup-form";
import { MilestoneListEditor } from "@/components/startups/milestones/milestone-list-editor";
import { currentMonth } from "@/lib/milestones";
import { MILESTONE_COLUMNS } from "@/lib/milestones";
import { parseFounders, type Startup, isUuid } from "@/lib/startups";
import { createClient } from "@/lib/supabase/server";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Edit startup | Stanford Startup Central",
};

const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-200";
const LINK = `font-medium text-white underline decoration-white/40 underline-offset-[6px] hover:decoration-amber-200 ${FOCUS}`;

const COLUMNS =
  "id, name, one_liner, website, stage, sectors, location, founded_year, team_size, founders, raising, created_by";

type Props = { params: Promise<{ id: string }> };

// Signed-out visitors never get here: the proxy sends them to sign in. The
// startup depends on the URL and the session, so it streams in inside <Suspense>.
export default function EditStartupPage({ params }: Props) {
  return (
    <PageShell background="dots">
      <main className={`${SKY_AVOID} mx-auto flex w-full max-w-3xl flex-col gap-6 px-5 py-10`}>
        <Suspense fallback={<div className={`${SKY_CARD} mt-24 h-96`} aria-hidden="true" />}>
          {params.then(({ id }) => (
            <EditStartup id={id} />
          ))}
        </Suspense>
      </main>
    </PageShell>
  );
}

function BackLink({ id }: { id: string }) {
  return (
    <p>
      <Link
        href={`/startups/${id}`}
        className={`inline-flex items-center gap-1.5 rounded-sm text-sm text-zinc-300 hover:text-white ${FOCUS}`}
      >
        <span aria-hidden="true">←</span> Back to the startup
      </Link>
    </p>
  );
}

async function EditStartup({ id }: { id: string }) {
  if (!isUuid(id)) notFound();

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const { data: startup, error } = await supabase.from("startups").select(COLUMNS).eq("id", id).maybeSingle();
  if (error) {
    console.error("Loading startup to edit failed:", error.code, error.message);
    return (
      <>
        <BackLink id={id} />
        <section className={`${SKY_CARD} p-6 sm:p-8`}>
          <h1 className="text-2xl font-semibold tracking-tight">Couldn&apos;t load this startup</h1>
          <p className="mt-2 text-zinc-300">Please try again in a moment.</p>
        </section>
      </>
    );
  }
  if (!startup) notFound();

  if (auth?.claims?.sub !== startup.created_by) {
    return (
      <>
        <BackLink id={id} />
        <section className={`${SKY_CARD} p-6 sm:p-8`}>
          <h1 className="text-2xl font-semibold tracking-tight">You can&apos;t edit {startup.name}</h1>
          <p className="mt-2 text-zinc-300">Only the founder who added it can edit it.</p>
          <p className="mt-6">
            <Link href={`/startups/${id}`} className={LINK}>
              View {startup.name}
            </Link>
          </p>
        </section>
      </>
    );
  }

  const { data: milestones, error: milestonesError } = await supabase
    .from("milestones")
    .select(MILESTONE_COLUMNS)
    .eq("startup_id", id)
    .order("happened_on", { ascending: true })
    .order("created_at", { ascending: true });
  if (milestonesError) {
    console.error("Loading milestones to edit failed:", milestonesError.code, milestonesError.message);
  }

  // createClient() has already awaited io(), so reading the clock is fine here.
  const maxYear = new Date().getUTCFullYear() + 1;
  const maxMonth = currentMonth();
  return (
    <>
      <BackLink id={id} />
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Edit {startup.name}</h1>
        <p className="mt-2 text-zinc-300">Only the name and one-liner are required.</p>
      </div>
      <StartupForm
        action={updateStartup.bind(null, id)}
        initialValues={toFormValues(startup)}
        mode="edit"
        maxYear={maxYear}
        cancelHref={`/startups/${id}`}
      />

      {/* Milestones save one at a time, separately from the form above. */}
      <section id="journey" aria-labelledby="journey-heading" className={`${SKY_CARD} scroll-mt-24 p-5 sm:p-8`}>
        <h2 id="journey-heading" className="text-2xl font-semibold tracking-tight">
          Journey
        </h2>
        <p className="mt-2 text-zinc-300">
          The steps so far, by month. They show as a timeline on your startup&apos;s page, and the latest one shows
          on its card. Each change saves on its own.
        </p>
        <div className="mt-6">
          {milestonesError ? (
            <p role="alert" className="text-zinc-300">
              Couldn&apos;t load the milestones. Please refresh the page, or try again in a moment.
            </p>
          ) : (
            <MilestoneListEditor startupId={id} milestones={milestones} maxMonth={maxMonth} />
          )}
        </div>
      </section>
    </>
  );
}

type EditableStartup = Omit<Startup, "created_at">;

function toFormValues(startup: EditableStartup): StartupFormValues {
  return {
    name: startup.name,
    one_liner: startup.one_liner,
    website: startup.website ?? "",
    stage: startup.stage ?? "",
    sectors: startup.sectors,
    location: startup.location ?? "",
    founded_year: startup.founded_year?.toString() ?? "",
    team_size: startup.team_size?.toString() ?? "",
    founders: parseFounders(startup.founders).map((f) => ({ name: f.name, program: f.program ?? "" })),
    raising: startup.raising === true ? "yes" : startup.raising === false ? "no" : "",
  };
}
