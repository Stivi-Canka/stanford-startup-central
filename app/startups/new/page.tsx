import { createStartup } from "@/app/startups/actions";
import { PageShell } from "@/components/page-shell";
import { SKY_AVOID, SKY_CARD } from "@/components/page-sky/styles";
import { StartupForm } from "@/components/startup-form";
import { createClient } from "@/lib/supabase/server";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Add a startup | Stanford Startup Central",
};

const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-200";
const LINK = `font-medium text-white underline decoration-white/40 underline-offset-[6px] hover:decoration-amber-200 ${FOCUS}`;

// Public, so signed-out visitors get a way to sign in instead of a redirect.
// The form depends on the session cookie, so it streams in inside <Suspense>.
export default function NewStartupPage() {
  return (
    <PageShell background="dots">
      <main className={`${SKY_AVOID} mx-auto flex w-full max-w-3xl flex-col gap-6 px-5 py-10`}>
        <p>
          <Link
            href="/startups"
            className={`inline-flex items-center gap-1.5 rounded-sm text-sm text-zinc-300 hover:text-white ${FOCUS}`}
          >
            <span aria-hidden="true">←</span> All startups
          </Link>
        </p>
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Add your startup</h1>
          <p className="mt-2 text-zinc-300">
            Only the name and one-liner are required. You can edit everything later.
          </p>
        </div>
        <Suspense fallback={<div className={`${SKY_CARD} h-96`} aria-hidden="true" />}>
          <NewStartup />
        </Suspense>
      </main>
    </PageShell>
  );
}

async function NewStartup() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();

  if (!data?.claims) {
    return (
      <section className={`${SKY_CARD} p-6 sm:p-8`}>
        <h2 className="text-lg font-semibold">Sign in to add your startup</h2>
        <p className="mt-2 text-zinc-300">
          Startups are added by their founders, so you&apos;ll need an account first.
        </p>
        <p className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link href="/auth/login?role=founder&next=/startups/new" className={LINK}>
            Sign in
          </Link>
          <Link href="/auth/sign-up?role=founder&next=/startups/new" className={LINK}>
            Create a founder account
          </Link>
        </p>
      </section>
    );
  }

  // createClient() has already awaited io(), so reading the clock is fine here.
  const maxYear = new Date().getUTCFullYear() + 1;
  return <StartupForm action={createStartup} mode="create" maxYear={maxYear} cancelHref="/startups" />;
}
