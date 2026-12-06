import { AuthButton } from "@/components/auth-button";
import { EnvVarWarning } from "@/components/env-var-warning";
import { ForestBackdrop } from "@/components/forest-backdrop";
import { hasEnvVars } from "@/lib/utils";
import Link from "next/link";
import { Suspense } from "react";

export default function Home() {
  return (
    // `dark` pins the shadcn tokens (e.g. the auth buttons) to dark mode on this page.
    <div className="dark relative min-h-svh bg-black text-white [color-scheme:dark]">
      <ForestBackdrop />

      <header className="absolute inset-x-0 top-0 z-10">
        <nav className="flex h-16 items-center justify-end px-5 text-sm sm:px-8">
          {!hasEnvVars ? (
            <EnvVarWarning />
          ) : (
            <Suspense>
              <AuthButton />
            </Suspense>
          )}
        </nav>
      </header>

      <main className="relative">
        <section className="flex min-h-svh flex-col justify-end px-5 pb-[14svh] sm:px-8">
          <h1 className="text-5xl font-semibold tracking-tight sm:text-7xl">
            SFC Startup Central
          </h1>
          <p className="mt-4 text-lg text-zinc-300 sm:text-xl">Coming soon.</p>
          <p className="mt-8">
            <Link
              href="/startups"
              className="text-sm font-medium text-white underline underline-offset-4 hover:text-zinc-300"
            >
              Browse startups →
            </Link>
          </p>
        </section>
      </main>

      {/* Scroll room for the forest to zoom and fade, ending on the credit. */}
      <footer className="relative flex min-h-[50svh] items-end px-5 pb-8 text-xs text-zinc-500 sm:px-8">
        <p>
          Animation:{" "}
          <a
            href="https://www.ascii-magic.com/ascii/redwood-forest-light"
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-4 hover:text-zinc-300"
          >
            Redwood Forest Light
          </a>{" "}
          by{" "}
          <a
            href="https://www.ascii-magic.com"
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-4 hover:text-zinc-300"
          >
            ASCII Magic
          </a>
          , MIT License.
        </p>
      </footer>
    </div>
  );
}
