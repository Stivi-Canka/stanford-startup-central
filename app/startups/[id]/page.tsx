import { PageShell } from "@/components/page-shell";
import { SKY_AVOID, SKY_CARD, SKY_LABEL, SKY_LINK } from "@/components/page-sky/styles";
import { RaisingBadge, SectorTags, StageChip } from "@/components/startups/chips";
import { JourneyTimeline } from "@/components/startups/milestones/journey-timeline";
import { Monogram } from "@/components/startups/monogram";
import { Button } from "@/components/ui/button";
import { MILESTONE_COLUMNS } from "@/lib/milestones";
import { displayHost, formatAdded, parseFounders, stageLabel, isUuid } from "@/lib/startups";
import { createClient } from "@/lib/supabase/server";
import { createPublicClient } from "@/lib/supabase/public";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache, Suspense } from "react";

const FALLBACK_TITLE = "Startup | Stanford Startup Central";

const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-200";
const LINK = SKY_LINK;

const COLUMNS =
  "id, name, one_liner, website, stage, sectors, location, founded_year, team_size, founders, raising, created_at, created_by";

type Props = { params: Promise<{ id: string }> };

/**
 * One startup, or null if there's none with this id. Startups are public, so
 * this reads them without the session cookie, which lets generateMetadata use
 * it too; React's cache() shares the one query between the title and the page.
 */
const getStartup = cache(async (id: string) => {
  if (!isUuid(id)) return { startup: null, failed: false };
  const supabase = await createPublicClient();
  const { data, error } = await supabase.from("startups").select(COLUMNS).eq("id", id).maybeSingle();
  if (error) {
    console.error("Loading startup failed:", error.code, error.message);
    return { startup: null, failed: true };
  }
  return { startup: data, failed: false };
});

/** The startup's milestones, oldest first. Public too, so also read without the cookie. */
const getMilestones = cache(async (id: string) => {
  if (!isUuid(id)) return { milestones: [], failed: false };
  const supabase = await createPublicClient();
  const { data, error } = await supabase
    .from("milestones")
    .select(MILESTONE_COLUMNS)
    .eq("startup_id", id)
    .order("happened_on", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) {
    console.error("Loading milestones failed:", error.code, error.message);
    return { milestones: [], failed: true };
  }
  return { milestones: data, failed: false };
});

/** The signed-in visitor's id, or null. Reads the session cookie, so only call it inside <Suspense>. */
const getViewerId = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return data?.claims?.sub ?? null;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const { startup } = await getStartup(id);
  return { title: startup ? `${startup.name} | Stanford Startup Central` : FALLBACK_TITLE };
}

// The header, back link and card frame are the static shell; the startup
// itself depends on the URL, so it streams in inside <Suspense> (required with
// cacheComponents, since params are runtime data without generateStaticParams).
export default function StartupPage({ params }: Props) {
  return (
    <PageShell background="dots">
      <main className={`${SKY_AVOID} mx-auto flex w-full max-w-3xl flex-col gap-5 px-5 py-10`}>
        <p>
          <Link
            href="/startups"
            className={`inline-flex items-center gap-1.5 rounded-sm text-sm text-zinc-300 hover:text-white ${FOCUS}`}
          >
            <span aria-hidden="true">←</span> All startups
          </Link>
        </p>
        <Suspense fallback={<StartupSkeleton />}>
          {params.then(({ id }) => (
            <StartupDetails id={id} />
          ))}
        </Suspense>
      </main>
    </PageShell>
  );
}

async function StartupDetails({ id }: { id: string }) {
  const [{ startup, failed }, journey] = await Promise.all([getStartup(id), getMilestones(id)]);

  if (failed) {
    return (
      <section className={`${SKY_CARD} p-6 sm:p-8`}>
        <h1 className="text-xl font-semibold">Couldn&apos;t load this startup</h1>
        <p className="mt-2 text-zinc-300">Please refresh the page, or try again in a moment.</p>
      </section>
    );
  }
  if (!startup) notFound();

  const founders = parseFounders(startup.founders);
  const details: { term: string; value: React.ReactNode }[] = [];
  if (startup.location) details.push({ term: "Location", value: startup.location });
  if (startup.founded_year != null) details.push({ term: "Founded", value: String(startup.founded_year) });
  if (startup.team_size != null) {
    const n = startup.team_size;
    details.push({ term: "Team", value: `${n.toLocaleString("en-US")} ${n === 1 ? "person" : "people"}` });
  }
  if (startup.website) {
    details.push({
      term: "Website",
      value: (
        <a href={startup.website} target="_blank" rel="noopener noreferrer nofollow ugc" className={LINK}>
          {displayHost(startup.website)}
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      ),
    });
  }
  const hasChips = Boolean(stageLabel(startup.stage) || startup.raising || startup.sectors.length);

  return (
    <article className={`${SKY_CARD} p-6 sm:p-8`} aria-labelledby="startup-name">
      <header className="flex flex-col gap-5">
        <div className="flex items-start gap-4 sm:gap-5">
          <Monogram name={startup.name} size="lg" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
              <h1 id="startup-name" className="min-w-0 break-words text-3xl font-semibold tracking-tight">
                {startup.name}
              </h1>
              <Suspense fallback={null}>
                <EditButton id={startup.id} ownerId={startup.created_by} />
              </Suspense>
            </div>
            <p className="mt-2 text-lg leading-snug text-zinc-200">{startup.one_liner}</p>
          </div>
        </div>
        {hasChips && (
          <div className="flex flex-wrap items-center gap-2">
            <StageChip stage={startup.stage} />
            <RaisingBadge raising={startup.raising} />
            <SectorTags sectors={startup.sectors} />
          </div>
        )}
      </header>

      {details.length > 0 && (
        <section aria-labelledby="startup-details" className="mt-8 border-t border-white/10 pt-6">
          <h2 id="startup-details" className="sr-only">
            Details
          </h2>
          <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
            {details.map((d) => (
              <div key={d.term} className="min-w-0">
                <dt className="text-xs font-medium uppercase tracking-[0.15em] text-zinc-400">{d.term}</dt>
                <dd className="mt-1 break-words text-zinc-100">{d.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {journey.milestones.length > 0 || journey.failed ? (
        <section aria-labelledby="startup-journey" className="mt-8 border-t border-white/10 pt-6">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
            <h2 id="startup-journey" className={SKY_LABEL}>
              Journey
            </h2>
            <Suspense fallback={null}>
              <OwnerOnly ownerId={startup.created_by}>
                <Link
                  href={`/startups/${startup.id}/edit#journey`}
                  className="rounded-sm text-sm text-zinc-300 underline decoration-white/30 underline-offset-4 hover:text-white hover:decoration-amber-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-200"
                >
                  Edit journey
                </Link>
              </OwnerOnly>
            </Suspense>
          </div>
          {journey.failed ? (
            <p className="mt-4 text-sm text-zinc-300">
              Couldn&apos;t load the journey. Please refresh the page, or try again in a moment.
            </p>
          ) : (
            <JourneyTimeline milestones={journey.milestones} className="mt-6" />
          )}
        </section>
      ) : (
        <Suspense fallback={null}>
          <OwnerOnly ownerId={startup.created_by}>
            <section aria-labelledby="startup-journey" className="mt-8 border-t border-white/10 pt-6">
              <h2 id="startup-journey" className={SKY_LABEL}>
                Journey
              </h2>
              <p className="mt-3 max-w-prose text-zinc-300">
                Show how far {startup.name} has come: when you founded it, your first users, a launch, a round.
                Only you can see this prompt.
              </p>
              <Button asChild size="sm" variant="outline" className={`mt-4 ${FOCUS}`}>
                <Link href={`/startups/${startup.id}/edit#journey`}>Add milestones</Link>
              </Button>
            </section>
          </OwnerOnly>
        </Suspense>
      )}

      {founders.length > 0 && (
        <section aria-labelledby="startup-founders" className="mt-8 border-t border-white/10 pt-6">
          <h2 id="startup-founders" className={SKY_LABEL}>
            {founders.length === 1 ? "Founder" : "Founders"}
          </h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {founders.map((f, i) => (
              <li key={`${f.name}-${i}`} className="min-w-0 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
                <p className="break-words font-medium text-zinc-100">{f.name}</p>
                {f.program && <p className="mt-0.5 break-words text-sm text-zinc-300">{f.program}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="mt-8 text-xs text-zinc-400">
        Added <time dateTime={startup.created_at}>{formatAdded(startup.created_at)}</time>
      </p>
    </article>
  );
}

/** Its children, shown only to the person who added the startup. Reads the session cookie. */
async function OwnerOnly({ ownerId, children }: { ownerId: string; children: React.ReactNode }) {
  return (await getViewerId()) === ownerId ? children : null;
}

/** "Edit", shown only to the person who added the startup. Reads the session cookie. */
async function EditButton({ id, ownerId }: { id: string; ownerId: string }) {
  if ((await getViewerId()) !== ownerId) return null;
  return (
    <Button asChild size="sm" variant="outline" className={`shrink-0 ${FOCUS}`}>
      <Link href={`/startups/${id}/edit`}>Edit</Link>
    </Button>
  );
}

function StartupSkeleton() {
  return (
    <div className={`${SKY_CARD} p-6 sm:p-8`} aria-busy="true">
      <span className="sr-only">Loading startup…</span>
      <div aria-hidden="true" className="flex animate-pulse items-start gap-4 sm:gap-5">
        <div className="h-16 w-16 shrink-0 rounded-xl bg-white/[0.06]" />
        <div className="flex-1 space-y-3 pt-1">
          <div className="h-7 w-1/2 rounded bg-white/[0.08]" />
          <div className="h-5 w-4/5 rounded bg-white/[0.05]" />
        </div>
      </div>
      <div aria-hidden="true" className="mt-8 h-20 animate-pulse rounded-lg border-t border-white/10 bg-white/[0.02]" />
    </div>
  );
}
