"use client";

import { useEffect } from "react";
import { PAPER_FONT_VARS } from "@/lib/fonts";
import { SITE_NAME } from "@/lib/site";

// Last-resort error screen shown when the root layout itself fails. Replaces
// the whole document, so it carries its own self-contained CSS matching the
// CardPage visual tokens (DESIGN.md §2.3, §3, §5): muted night CSS sky +
// halftone dots behind a centered compact board-stock card (`#f2efe8`, 2px
// paper radius, `shadow-card`, 6px control buttons). Never exposes raw errors.

const CSS = `
  .ge-body { margin: 0; min-height: 100svh; display: flex; align-items: center; justify-content: center;
    padding: 48px 20px; box-sizing: border-box; color: #1c1b19; color-scheme: dark;
    background-color: #0e111e;
    background-image: radial-gradient(circle at 4px 4px, rgb(150 165 210 / 0.1) 1px, transparent 1.5px),
      linear-gradient(180deg, #0e111e 0%, #101320 40%, #121623 72%, #131724 100%);
    background-size: 8px 8px, 100% 100%;
    font: 16px/26px var(--font-grotesk), ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale; }
  .ge-card { width: 100%; max-width: 440px; box-sizing: border-box; padding: 32px; border-radius: 2px;
    background: #f2efe8; color: #1c1b19; color-scheme: light;
    box-shadow: 0 1px 1px rgb(2 3 8 / 0.28), 0 4px 12px -4px rgb(2 3 8 / 0.36), 0 28px 64px -24px rgb(2 3 8 / 0.72); }
  .ge-title { margin: 0; font-size: 28px; line-height: 34px; font-weight: 700; letter-spacing: -0.02em; color: #1c1b19; }
  .ge-text { margin: 10px 0 0; color: #48453f; }
  .ge-actions { margin-top: 24px; display: flex; flex-wrap: wrap; gap: 12px; }
  .ge-button { display: inline-flex; align-items: center; justify-content: center; height: 40px; padding: 0 16px;
    box-sizing: border-box; border-radius: 6px; font: inherit; font-size: 14px; line-height: 20px; font-weight: 600; cursor: pointer;
    text-decoration: none; transition: background-color 120ms ease-out; }
  .ge-primary { border: 0; background: #1c1b19; color: #f2efe8; }
  .ge-primary:hover { background: #33312d; }
  .ge-primary:active { background: #0e0d0c; }
  .ge-secondary { border: 1px solid #1c1b19; background: transparent; color: #1c1b19; }
  .ge-secondary:hover { background: rgb(28 27 25 / 0.05); }
  .ge-secondary:active { background: rgb(28 27 25 / 0.10); }
  .ge-button:focus-visible { outline: 2px solid #7a5a12; outline-offset: 2px; }
  @media (pointer: coarse) { .ge-button { height: 44px; } }
  @media (max-width: 639px) { .ge-card { padding: 20px; } }
  @media (min-width: 640px) { .ge-title { font-size: 34px; line-height: 40px; } }
  @media (prefers-reduced-motion: reduce) { .ge-button { transition: none; } }
`;

export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    const digest = error && typeof error === "object" && "digest" in error ? String(error.digest) : null;
    console.error(digest ? `Site error (digest ${digest})` : "Site error", error);
  }, [error]);

  return (
    <html lang="en" className={PAPER_FONT_VARS}>
      <head>
        <title>Something went wrong | {SITE_NAME}</title>
        <meta name="robots" content="noindex" />
        <style>{CSS}</style>
      </head>
      <body className="ge-body">
        <main className="ge-card">
          <div role="alert">
            <h1 className="ge-title">Page unavailable</h1>
            <p className="ge-text">Something went wrong while loading it.</p>
          </div>
          <div className="ge-actions">
            <button type="button" className="ge-button ge-primary" onClick={() => retry()}>
              Try again
            </button>
            {/* Full page load, not a client navigation: the root layout failed. */}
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
