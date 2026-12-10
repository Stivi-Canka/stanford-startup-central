"use client";

import { useEffect } from "react";
import { PAPER_FONT_VARS } from "@/lib/fonts";

// The last-resort error page, shown when the root layout itself fails. It
// replaces the whole document, so it brings everything it needs: the faces
// (next/font, as CSS variables on <html>) and its own inline styles: the
// backdrop's muted night as a still CSS dot field (no canvas) with a paper
// sheet on it (DESIGN.md §1, §4). It never shows the error itself.

const CSS = `
  .ge-body { margin: 0; min-height: 100svh; display: flex; align-items: center; justify-content: center;
    padding: 64px 20px; box-sizing: border-box; color: #1c1b19; color-scheme: dark;
    background-color: #0e111e;
    background-image: radial-gradient(circle at 4px 4px, rgb(150 165 210 / 0.1) 1px, transparent 1.5px),
      linear-gradient(180deg, #0e111e 0%, #101320 40%, #121623 72%, #131724 100%);
    background-size: 8px 8px, 100% 100%;
    font: 15px/22px var(--font-grotesk), ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale; }
  .ge-card { width: 100%; max-width: 480px; box-sizing: border-box; padding: 32px; border-radius: 2px;
    background: #fff; color-scheme: light; box-shadow: 0 24px 64px -24px rgb(0 0 0 / 0.6); }
  .ge-title { margin: 0; font-size: 24px; line-height: 30px; font-weight: 700; letter-spacing: -0.02em; color: #1c1b19; }
  .ge-text { margin: 12px 0 0; color: #56524b; }
  .ge-actions { margin-top: 24px; display: flex; flex-wrap: wrap; gap: 12px; }
  .ge-button { display: inline-flex; align-items: center; justify-content: center; height: 40px; padding: 0 16px;
    box-sizing: border-box; border-radius: 6px; font: inherit; font-size: 15px; font-weight: 600; cursor: pointer;
    text-decoration: none; transition: background-color 120ms ease-out; }
  .ge-primary { border: 0; background: #1c1b19; color: #f3f1ec; }
  .ge-primary:hover { background: #33312d; }
  .ge-secondary { border: 1px solid #1c1b19; background: transparent; color: #1c1b19; }
  .ge-secondary:hover { background: rgb(28 27 25 / 0.05); }
  .ge-button:focus-visible { outline: 2px solid #7a5a12; outline-offset: 2px; }
  @media (pointer: coarse) { .ge-button { height: 44px; } }
  @media (max-width: 639px) { .ge-card { padding: 24px; } }
`;

export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    const digest = error && typeof error === "object" && "digest" in error ? String(error.digest) : null;
    console.error(digest ? `Site error (digest ${digest})` : "Site error", error);
  }, [error]);

  return (
    <html lang="en" className={PAPER_FONT_VARS}>
      <head>
        <title>Something went wrong | Stanford Startup Central</title>
        <meta name="robots" content="noindex" />
        <style>{CSS}</style>
      </head>
      <body className="ge-body">
        <main className="ge-card">
          <div role="alert">
            <h1 className="ge-title">Something went wrong</h1>
            <p className="ge-text">Stanford Startup Central couldn&apos;t load this page.</p>
          </div>
          <div className="ge-actions">
            <button type="button" className="ge-button ge-primary" onClick={() => retry()}>
              Try again
            </button>
            {/* A full page load, not a client navigation: the app around this page failed. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/" className="ge-button ge-secondary">
              Go home
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
