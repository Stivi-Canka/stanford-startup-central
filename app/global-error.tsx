"use client";

import { useEffect } from "react";

// The last-resort error page, shown when the root layout itself fails. It
// replaces the whole document, so the site's stylesheet and fonts aren't
// loaded: everything here is inline, dark like the rest of the site, in the
// system font. It never shows the error itself.

const CSS = `
  .ge-body { margin: 0; min-height: 100svh; display: flex; align-items: center; justify-content: center;
    padding: 64px 20px; box-sizing: border-box; color: #fff; color-scheme: dark;
    background-color: #04060b;
    background-image: radial-gradient(circle at 1px 1px, rgb(217 195 160 / 0.08) 0.9px, transparent 1.4px);
    background-size: 8px 8px;
    font: 16px/1.6 ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    -webkit-font-smoothing: antialiased; }
  .ge-card { width: 100%; max-width: 28rem; box-sizing: border-box; padding: 40px; border-radius: 16px;
    border: 1px solid rgb(255 255 255 / 0.1); background: rgb(7 10 18 / 0.92); }
  .ge-title { margin: 0; font-size: 30px; line-height: 1.1; font-weight: 600; letter-spacing: -0.02em; }
  .ge-text { margin: 12px 0 0; color: #d4d4d8; }
  .ge-actions { margin-top: 32px; display: flex; flex-wrap: wrap; align-items: center; gap: 12px 24px; }
  .ge-button { min-height: 44px; padding: 0 20px; border: 0; border-radius: 6px; background: #fafafa; color: #18181b;
    font: inherit; font-size: 14px; font-weight: 500; cursor: pointer; }
  .ge-button:hover { background: #e4e4e7; }
  .ge-link { display: inline-flex; align-items: center; min-height: 44px; border-radius: 2px; color: #fff; font-size: 14px;
    font-weight: 500; text-decoration: underline; text-decoration-color: rgb(255 255 255 / 0.4); text-underline-offset: 6px; }
  .ge-link:hover { text-decoration-color: #fde68a; }
  .ge-button:focus-visible, .ge-link:focus-visible { outline: 2px solid #fde68a; outline-offset: 2px; }
  @media (max-width: 480px) { .ge-card { padding: 32px 24px; } }
`;

export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    const digest = error && typeof error === "object" && "digest" in error ? String(error.digest) : null;
    console.error(digest ? `Site error (digest ${digest})` : "Site error", error);
  }, [error]);

  return (
    <html lang="en">
      <head>
        <title>Something went wrong | Stanford Startup Central</title>
        <meta name="robots" content="noindex" />
        <style>{CSS}</style>
      </head>
      <body className="ge-body">
        <main className="ge-card">
          <div role="alert">
            <h1 className="ge-title">Something went wrong</h1>
            <p className="ge-text">Stanford Startup Central couldn&apos;t load this page. Try again, or go back to the home page.</p>
          </div>
          <div className="ge-actions">
            <button type="button" className="ge-button" onClick={() => retry()}>
              Try again
            </button>
            {/* A full page load, not a client navigation: the app around this page failed. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/" className="ge-link">
              Home
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
