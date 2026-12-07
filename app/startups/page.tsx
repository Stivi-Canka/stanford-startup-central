import { AddStartupForm } from "@/components/add-startup-form";
import { AuthButton } from "@/components/auth-button";
import { EnvVarWarning } from "@/components/env-var-warning";
import { PageSky } from "@/components/page-sky/page-sky";
import { SKY_AVOID, SKY_CARD, SKY_PAGE } from "@/components/page-sky/styles";
import { SkyModeToggle } from "@/components/sky-mode-toggle";
import { createClient } from "@/lib/supabase/server";
import { hasEnvVars } from "@/lib/utils";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Startups | Stanford Startup Central",
};

// On the hero's sky (night or golden hour), like the rest of the site. Both sections read the
// session cookie, so each sits in its own <Suspense> (required with cacheComponents).
export default function StartupsPage() {
  return (
    <div className={SKY_PAGE}>
      <PageSky className="fixed inset-0 -z-10 h-full w-full" />
      <header>
        <nav className="mx-auto flex h-16 max-w-3xl items-center justify-between px-5 text-sm">
          <Link href="/" className="shrink-0 font-semibold text-white/90 hover:text-white">
            <span className="sm:hidden">Startup Central</span>
            <span className="hidden sm:inline">Stanford Startup Central</span>
          </Link>
          <div className="flex min-w-0 items-center gap-2">
            <SkyModeToggle />
            {!hasEnvVars ? (
              <EnvVarWarning />
            ) : (
              <Suspense>
                <AuthButton />
              </Suspense>
            )}
          </div>
        </nav>
      </header>

      <main className={`${SKY_AVOID} mx-auto flex max-w-3xl flex-col gap-8 px-5 py-10`}>
        <h1 className="text-3xl font-semibold tracking-tight">Startups</h1>
        <Suspense fallback={<div className="h-12" />}>
          <AddStartup />
        </Suspense>
        <section className={`${SKY_CARD} px-5 sm:px-6`}>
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
      <p className={`${SKY_CARD} px-5 py-4 sm:px-6`}>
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
