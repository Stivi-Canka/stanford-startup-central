"use client";

import { useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";

const noSubscribe = () => () => {};
function readTime(): "day" | "night" | null {
  const t = new URLSearchParams(window.location.search).get("time");
  return t === "day" || t === "night" ? t : null;
}

// TEMPORARY (design-pass preview). The preview's own chrome, deliberately
// plain and the same in every direction so it doesn't read as part of the
// design: a switcher pinned to the bottom of the screen, and labelled
// dividers between the parts of each page.

export const VARIANTS = [
  { key: "a", label: "A", name: "Observatory" },
  { key: "b", label: "B", name: "Archive" },
  { key: "c", label: "C", name: "Editorial" },
] as const;
export type VariantKey = (typeof VARIANTS)[number]["key"];

const CHROME_FOCUS = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

/** The switcher: directions A, B, C and night or day. Plain links that reload, since ?time= is read once per page load. */
export function PreviewBar({ current }: { current: VariantKey | null }) {
  // The server render has no URL to go by; the browser reads ?time= once.
  const time = useSyncExternalStore(noSubscribe, readTime, () => null);
  const q = (t: "day" | "night" | null) => (t ? `?time=${t}` : "");
  const item = (on: boolean) =>
    cn(
      "inline-flex h-9 items-center rounded-full px-3 text-[13px] transition-colors [@media(pointer:coarse)]:h-11",
      on ? "bg-white text-black" : "text-neutral-300 hover:bg-white/10 hover:text-white",
      CHROME_FOCUS,
    );

  return (
    <nav
      aria-label="Design preview"
      className="fixed inset-x-0 bottom-3 z-50 flex justify-center px-3 font-sans [font-family:ui-sans-serif,system-ui,sans-serif]"
    >
      <div className="flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-white/15 bg-neutral-950/95 p-1 shadow-lg">
        <a href={`/preview${q(time)}`} className={item(current === null)} aria-current={current === null ? "page" : undefined}>
          Preview
        </a>
        {VARIANTS.map((v) => (
          <a
            key={v.key}
            href={`/preview/${v.key}${q(time)}`}
            className={item(current === v.key)}
            aria-current={current === v.key ? "page" : undefined}
          >
            {v.label}
            <span className="ml-1 max-sm:sr-only">{v.name}</span>
          </a>
        ))}
        <span aria-hidden="true" className="mx-1 h-5 w-px shrink-0 bg-white/20" />
        {(["night", "day"] as const).map((t) => (
          <a
            key={t}
            href={`${current ? `/preview/${current}` : "/preview"}?time=${t}`}
            className={item(time === t)}
            aria-current={time === t ? "true" : undefined}
          >
            {t === "night" ? "Night" : "Day"}
          </a>
        ))}
      </div>
    </nav>
  );
}

/** A labelled divider between the parts of a direction's page (catalogue, dossier, dashboard, components). */
export function PreviewDivider({ label, note, id }: { label: string; note?: string; id?: string }) {
  return (
    <div
      id={id}
      className="mx-auto mt-24 flex w-full max-w-6xl scroll-mt-6 items-center gap-3 px-5 pb-10 [font-family:ui-sans-serif,system-ui,sans-serif] sm:px-8 lg:px-14"
    >
      <span className="shrink-0 rounded-full border border-dashed border-white/30 px-3 py-1 text-xs text-neutral-300">
        Preview: {label}
      </span>
      {note && <span className="min-w-0 text-xs text-neutral-400">{note}</span>}
      <span aria-hidden="true" className="h-px flex-1 border-t border-dashed border-white/20" />
    </div>
  );
}
