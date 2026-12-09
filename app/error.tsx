"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Button, buttonClass } from "@/components/paper/button";

// The error screen for any page that throws while rendering. It replaces
// everything inside the root layout, so it brings its own background: the
// Scene's night as a still field of faint dots in CSS, with no canvas or WebGL
// that could fail again (DESIGN.md §1), and a paper card on it. It never shows
// the error itself; server errors arrive with a digest that matches the server
// logs.

const NIGHT: React.CSSProperties = {
  backgroundColor: "#04060b",
  backgroundImage:
    "radial-gradient(circle at 4px 4px, rgb(150 165 210 / 0.13) 1px, transparent 1.5px), linear-gradient(180deg, #0a0f24 0%, #0d1329 55%, #04060b 100%)",
  backgroundSize: "8px 8px, 100% 100%",
};

/** The paper card on the Scene (SCENE_CARD in components/page-shell.tsx, which a client file can't import). */
const CARD = "w-full max-w-[480px] rounded-[2px] bg-paper-sheet p-6 text-ink shadow-scene [color-scheme:light] sm:p-8";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    const digest = error && typeof error === "object" && "digest" in error ? String(error.digest) : null;
    console.error(digest ? `Page error (digest ${digest})` : "Page error", error);
  }, [error]);

  return (
    <main
      className="flex min-h-svh flex-col items-center justify-center px-5 py-16 [color-scheme:dark] sm:px-8"
      style={NIGHT}
    >
      <div className={CARD}>
        <div role="alert">
          <h1 className="text-2xl font-bold leading-[30px] tracking-[-0.02em] text-ink">Something went wrong</h1>
          <p className="mt-3 text-[15px] leading-[22px] text-ink-2">This page couldn&apos;t load.</p>
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button onClick={() => retry()}>Try again</Button>
          <Link href="/" className={buttonClass({ variant: "secondary" })}>
            Go home
          </Link>
        </div>
      </div>
    </main>
  );
}
