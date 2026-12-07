import { AuthButton } from "@/components/auth-button";
import { EnvVarWarning } from "@/components/env-var-warning";
import { HeroScroll } from "@/components/home/hero-scroll";
import { Reveal } from "@/components/home/reveal";
import { SiteHeader } from "@/components/home/site-header";
import { SkyModeToggle } from "@/components/sky-mode-toggle";
import { SKY_CARD } from "@/components/page-sky/styles";
import { Skyline } from "@/components/skyline/skyline";
import { createClient } from "@/lib/supabase/server";
import { hasEnvVars } from "@/lib/utils";
import Link from "next/link";
import { Suspense } from "react";

const LINK =
  "font-medium text-white underline decoration-white/40 underline-offset-[6px] hover:decoration-amber-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-200";

export default function Home() {
  return (
    // Always dark, whatever the theme; `dark` pins the shadcn tokens (the auth
    // buttons) to dark mode on this page.
    <div className="dark bg-[#04060b] text-white [color-scheme:dark]">
      {/* Stays at the top, so Sign in and Sign up are always reachable. */}
      <SiteHeader>
        <div className="ml-auto flex min-w-0 items-center gap-2">
          <SkyModeToggle />
          {!hasEnvVars ? (
            <EnvVarWarning />
          ) : (
            <Suspense>
              <AuthButton />
            </Suspense>
          )}
        </div>
      </SiteHeader>

      {/* The hero stays pinned while the sections slide up over it. Scrolling only
          changes opacity and moves page content; the dot canvas never moves. */}
      <HeroScroll className="z-0 isolate flex h-svh min-h-[560px] flex-col overflow-hidden">
        <div className="absolute inset-0 -z-10" style={{ opacity: "calc(1 - 0.65 * var(--hero-p))" }}>
          <Skyline className="h-full w-full" />
        </div>
        {/* A dark fade behind the text only. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_75%_32%_at_0%_100%,#04060b_0%,rgba(4,6,11,0.82)_50%,transparent_100%)]"
        />

        {/* Compact, so it fits in the dark strip below the buildings. Drifts up and
            fades out as the page scrolls. */}
        <div
          className="mt-auto px-6 pb-6 sm:px-10 sm:pb-7 lg:px-14"
          style={{ opacity: "calc(1 - 1.8 * var(--hero-p))", transform: "translateY(var(--hero-drift))" }}
        >
          <h1 className="text-5xl font-semibold leading-none tracking-tight sm:text-6xl">Stanford Startup Central</h1>
          <p className="mt-2 text-lg text-zinc-300">Coming soon.</p>
          <p className="mt-4">
            <Link href="/startups" className={`text-base ${LINK}`}>
              Browse startups →
            </Link>
          </p>
          <p className="mt-4 text-xs text-zinc-400">A student-led project of Stanford Founders Club.</p>
        </div>
      </HeroScroll>

      {/* At least a screen tall plus the leading edge, so the sections fully cover
          the hero once scrolled to the bottom. */}
      <div className="relative z-10 flex min-h-[calc(100svh+6rem)] flex-col">
        {/* A soft leading edge as the sections slide over the hero. */}
        <div aria-hidden="true" className="h-24 shrink-0 bg-gradient-to-b from-transparent to-[#04060b]" />
        <main className="flex-1 bg-[#04060b]">
          <section aria-labelledby="what-it-is" className="mx-auto max-w-5xl px-6 pb-20 pt-6 sm:px-10">
            <Reveal>
              <h2 id="what-it-is" className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-200/70">
                What it is
              </h2>
              <p className="mt-4 max-w-3xl text-2xl leading-snug text-white/90 sm:text-3xl">
                A year-round home for startups from the Stanford Founders Club community, where founders keep a
                profile and investors follow what they&apos;re building.
              </p>
            </Reveal>
          </section>

          <section aria-label="For founders and for investors" className="mx-auto grid max-w-5xl gap-5 px-6 pb-20 sm:px-10 md:grid-cols-2">
            <Reveal>
              <AudienceCard
                title="For founders"
                items={[
                  "A profile investors can follow",
                  "Early access to opportunities",
                  "One profile that doubles as your Demo Day application",
                ]}
              />
            </Reveal>
            <Reveal delay={120}>
              <AudienceCard
                title="For investors"
                items={["A weekly email with new startups", "Private follows", "Intros that founders approve"]}
              />
            </Reveal>
          </section>

          <section aria-labelledby="latest-startups" className="mx-auto max-w-5xl px-6 pb-24 sm:px-10">
            <Reveal>
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <h2 id="latest-startups" className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-200/70">
                  Latest startups
                </h2>
                <Link href="/startups" className={`text-sm ${LINK}`}>
                  See all startups →
                </Link>
              </div>
              <div className={`${SKY_CARD} mt-4 px-5 sm:px-6`}>
                <Suspense fallback={<p className="py-5 text-sm text-zinc-400">Loading startups…</p>}>
                  <LatestStartups />
                </Suspense>
              </div>
            </Reveal>
          </section>
        </main>

        <footer className="border-t border-white/10 bg-[#04060b]">
          <p className="mx-auto max-w-5xl px-6 py-8 text-xs text-zinc-400 sm:px-10">
            A student-led project of Stanford Founders Club. Not an official Stanford University website.
          </p>
        </footer>
      </div>
    </div>
  );
}

function AudienceCard({ title, items }: { title: string; items: string[] }) {
  return (
    <div className={`${SKY_CARD} h-full p-6`}>
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-lg font-semibold">{title}</h3>
        <span className="rounded-full border border-amber-200/30 px-2.5 py-0.5 text-xs text-amber-100/90">
          Coming soon.
        </span>
      </div>
      <ul className="mt-5 flex flex-col gap-3 text-zinc-300">
        {items.map((item) => (
          <li key={item} className="flex gap-3">
            <span aria-hidden="true" className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-200/70" />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

// The three newest startups. Reads the session cookie, so it sits in <Suspense>.
async function LatestStartups() {
  const supabase = await createClient();
  const { data: startups, error } = await supabase
    .from("startups")
    .select("id, name, one_liner, website")
    .order("created_at", { ascending: false })
    .limit(3);

  if (error) {
    console.error("Loading latest startups failed:", error.code, error.message);
    return <p className="py-5 text-sm text-zinc-400">Couldn&apos;t load startups right now.</p>;
  }
  if (startups.length === 0) {
    return (
      <p className="py-5 text-sm text-zinc-400">
        No startups yet.{" "}
        <Link href="/startups" className={LINK}>
          Add yours
        </Link>
      </p>
    );
  }
  return (
    <ul className="divide-y divide-white/10">
      {startups.map((startup) => (
        <li key={startup.id} className="flex flex-col gap-1 py-4">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h3 className="font-semibold">{startup.name}</h3>
            {startup.website && (
              <a
                href={startup.website}
                target="_blank"
                rel="noopener noreferrer nofollow ugc"
                className="text-sm text-zinc-400 underline underline-offset-4 hover:text-white"
              >
                {hostOf(startup.website)}
              </a>
            )}
          </div>
          <p className="text-zinc-300">{startup.one_liner}</p>
        </li>
      ))}
    </ul>
  );
}

function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}
