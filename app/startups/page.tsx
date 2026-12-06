import { AddStartupForm } from "@/components/add-startup-form";
import { AuthButton } from "@/components/auth-button";
import { EnvVarWarning } from "@/components/env-var-warning";
import { NightSky } from "@/components/night-sky/night-sky";
import { NIGHT_CARD, NIGHT_PAGE } from "@/components/night-sky/styles";
import { createClient } from "@/lib/supabase/server";
import { hasEnvVars } from "@/lib/utils";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Startups | Stanford Startup Central",
};

// On the hero's night sky, like the rest of the site. Both sections read the
// session cookie, so each sits in its own <Suspense> (required with cacheComponents).
export default function StartupsPage() {
  return (
    <div className={NIGHT_PAGE}>
      <NightSky className="fixed inset-0 -z-10 h-full w-full" />
      <header>
        <nav className="mx-auto flex h-16 max-w-3xl items-center justify-between px-5 text-sm">
          <Link href="/" className="font-semibold text-white/90 hover:text-white">
            Stanford Startup Central
          </Link>
          {!hasEnvVars ? (
            <EnvVarWarning />
          ) : (
            <Suspense>
              <AuthButton />
            </Suspense>
          )}
        </nav>
      </header>

      <main className="mx-auto flex max-w-3xl flex-col gap-8 px-5 py-10">
        <h1 className="text-3xl font-semibold tracking-tight">Startups</h1>
        <Suspense fallback={<div className="h-12" />}>
          <AddStartup />
        </Suspense>
        <section className={`${NIGHT_CARD} px-5 sm:px-6`}>
          <Suspense fallback={<p className="py-5 text-muted-foreground">Loading startups…</p>}>
            <StartupList />
          </Suspense>
        </section>
      </main>
    </div>
  );
}

async function AddStartup() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();

  if (!data?.claims) {
    return (
      <p className={`${NIGHT_CARD} px-5 py-4 sm:px-6`}>
        <Link
          href="/auth/login?next=/startups"
          className="font-medium underline decoration-white/40 underline-offset-4 hover:decoration-amber-200"
        >
          Sign in to add your startup
        </Link>
      </p>
    );
  }
  return <AddStartupForm />;
}

async function StartupList() {
  const supabase = await createClient();
  const { data: startups, error } = await supabase
    .from("startups")
    .select("id, name, one_liner, website, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Loading startups failed:", error.code, error.message);
    return <p className="py-5 text-red-400">Couldn&apos;t load startups. Please refresh.</p>;
  }
  if (startups.length === 0) {
    return <p className="py-5 text-muted-foreground">No startups yet.</p>;
  }

  return (
    <ul className="divide-y divide-white/10">
      {startups.map((startup) => (
        <li key={startup.id} className="flex flex-col gap-1 py-4">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2 className="font-semibold">{startup.name}</h2>
            {startup.website && (
              <a
                href={startup.website}
                target="_blank"
                rel="noopener noreferrer nofollow ugc"
                className="text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
              >
                {displayHost(startup.website)}
              </a>
            )}
          </div>
          <p className="text-muted-foreground">{startup.one_liner}</p>
          <time dateTime={startup.created_at} className="text-xs text-muted-foreground">
            {new Date(startup.created_at).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
              timeZone: "UTC",
            })}
          </time>
        </li>
      ))}
    </ul>
  );
}

function displayHost(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}
