"use client";

import { ArrowUpRight, Check, Link2 } from "lucide-react";
import { useEffect, useState } from "react";
import { type SampleStartup } from "@/app/preview/_shared/sample";
import { StartupEmblem } from "@/components/startups/emblem";
import { displayHost, formatDate, sectorLabel } from "@/lib/startups";
import { cn } from "@/lib/utils";
import { FluidSignalLine, Led, LedToggle, StageLeds, activityText } from "./parts";
import { A_BUTTON, A_LABEL, A_LINK, A_PANEL, A_READOUT } from "./tokens";

// TEMPORARY (design-pass preview). Direction A's dossier: one channel in
// detail. The name and one-liner, Follow (a status light that comes on), a
// readout bar of the record, the signal line over 90 days with month marks,
// then founders and sectors beside the updates log, newest first.

const edited = (u: { created_at: string; updated_at: string }) => Date.parse(u.updated_at) - Date.parse(u.created_at) > 60_000;

export function DossierA({ startup: s, headingId }: { startup: SampleStartup; headingId: string }) {
  const [following, setFollowing] = useState(false);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(t);
  }, [copied]);

  const cells: { label: string; value: React.ReactNode }[] = [
    { label: "Stage", value: <StageLeds stage={s.stage} className="text-[15px]" /> },
    {
      label: "Fundraising",
      value:
        s.raising === null ? (
          <span className="text-[#9aa1b2]">Not shared</span>
        ) : (
          <span className={cn("inline-flex items-center gap-2", s.raising ? "text-[#e8c062]" : "text-[#c9c3b6]")}>
            <Led on={s.raising} />
            {s.raising ? "Raising" : "Not raising"}
          </span>
        ),
    },
    { label: "Founded", value: s.founded_year ? <span className={cn(A_READOUT, "text-[26px]")}>{s.founded_year}</span> : "Not shared" },
    {
      label: "Team",
      value: s.team_size ? (
        <span className="inline-flex items-baseline gap-2">
          <span className={cn(A_READOUT, "text-[26px]")}>{s.team_size}</span>
          <span className="font-mono text-xs text-[#9aa1b2]">{s.team_size === 1 ? "person" : "people"}</span>
        </span>
      ) : (
        "Not shared"
      ),
    },
    { label: "Location", value: s.location ?? "Not shared" },
  ];

  return (
    <article aria-labelledby={headingId} className={cn(A_PANEL, "mx-auto max-w-4xl overflow-hidden")}>
      <header className="px-5 pb-7 pt-7 sm:px-8 sm:pt-9">
        <div className="flex items-start gap-5 sm:gap-6">
          <StartupEmblem id={s.id} name={s.name} size={72} />
          <div className="min-w-0 flex-1">
            <h2
              id={headingId}
              tabIndex={-1}
              className="break-words text-[30px] font-semibold leading-[1.08] tracking-tight text-[#efe6d2] focus:outline-none sm:text-[40px]"
            >
              {s.name}
            </h2>
            <p className="mt-3 max-w-xl text-lg leading-snug text-[#c9c3b6]">{s.one_liner}</p>
          </div>
        </div>
        <div className="mt-7 flex flex-wrap items-center gap-2">
          <LedToggle pressed={following} onChange={setFollowing} className="px-4">
            {following ? "Following" : "Follow"}
          </LedToggle>
          <button type="button" onClick={() => setCopied(true)} className={A_BUTTON.ghost}>
            {copied ? <Check aria-hidden="true" strokeWidth={1.5} /> : <Link2 aria-hidden="true" strokeWidth={1.5} />}
            {copied ? "Link copied" : "Copy link"}
          </button>
          {s.website && (
            <a
              href={s.website}
              target="_blank"
              rel="noopener noreferrer nofollow ugc"
              className={cn(A_LINK, "inline-flex h-10 items-center gap-1.5 px-2 text-sm [@media(pointer:coarse)]:h-11")}
            >
              {displayHost(s.website)}
              <ArrowUpRight aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          )}
        </div>
      </header>

      <dl className="grid grid-cols-2 gap-px border-y border-[#1e2640] bg-[#1e2640] sm:grid-cols-5">
        {cells.map((cell) => (
          <div key={cell.label} className="min-w-0 bg-[#0a0e1a] px-5 py-4 last:col-span-2 sm:px-6 sm:last:col-span-1">
            <dt className={A_LABEL}>{cell.label}</dt>
            <dd className="mt-2 flex min-h-[26px] items-center break-words text-[15px] text-[#efe6d2]">{cell.value}</dd>
          </div>
        ))}
      </dl>

      <section aria-labelledby={`${headingId}-activity`} className="border-b border-[#1e2640] px-5 py-6 sm:px-8">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h3 id={`${headingId}-activity`} className={A_LABEL}>
            Activity
          </h3>
          <p className="font-mono text-xs text-[#c9c3b6]">{activityText(s)}</p>
        </div>
        <FluidSignalLine startup={s} height={34} ticks className="mt-4" />
      </section>

      <div className="md:grid md:grid-cols-[15rem_minmax(0,1fr)]">
        <section
          aria-labelledby={`${headingId}-people`}
          className="border-b border-[#1e2640] px-5 py-7 sm:px-8 md:border-b-0 md:border-r"
        >
          <h3 id={`${headingId}-people`} className={A_LABEL}>
            {s.founders.length === 1 ? "Founder" : "Founders"}
          </h3>
          <ul className="mt-3 space-y-3">
            {s.founders.map((f) => (
              <li key={f.name}>
                <span className="block text-[15px] text-[#efe6d2]">{f.name}</span>
                {f.program && <span className="block text-sm text-[#9aa1b2]">{f.program}</span>}
              </li>
            ))}
          </ul>
          <h3 className={cn(A_LABEL, "mt-7")}>{s.sectors.length === 1 ? "Sector" : "Sectors"}</h3>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
            {s.sectors.map((sector) => (
              <li key={sector}>
                <a href="#catalogue" className={cn(A_LINK, "text-[15px]")}>
                  {sectorLabel(sector)}
                  <span className="sr-only"> (browse this sector)</span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby={`${headingId}-updates`} className="px-5 py-7 sm:px-8">
          <div className="flex items-baseline justify-between gap-4">
            <h3 id={`${headingId}-updates`} className="text-lg font-semibold tracking-tight text-[#efe6d2]">
              Updates
            </h3>
            {s.updates.length > 0 && (
              <span className={A_LABEL}>
                {s.updates.length} {s.updates.length === 1 ? "update" : "updates"}
              </span>
            )}
          </div>
          {s.updates.length === 0 ? (
            <p className="mt-4 max-w-prose text-[15px] text-[#c9c3b6]">No updates yet. When the founders post one, it shows here.</p>
          ) : (
            <ol className="mt-2 divide-y divide-[#1e2640]">
              {s.updates.map((u, i) => (
                <li key={u.id} className="grid gap-1.5 py-5 sm:grid-cols-[7rem_minmax(0,1fr)] sm:gap-5">
                  <p className="flex items-center gap-2 font-mono text-xs text-[#9aa1b2] sm:pt-1">
                    {i === 0 && <Led on />}
                    <time dateTime={u.created_at}>{formatDate(u.created_at)}</time>
                  </p>
                  <div className="min-w-0">
                    <h4 className="break-words text-base font-semibold leading-snug text-[#efe6d2]">{u.title}</h4>
                    <p className="mt-1.5 max-w-prose whitespace-pre-line break-words text-[15px] leading-7 text-[#c9c3b6]">{u.body}</p>
                    {edited(u) && <p className="mt-2 font-mono text-xs text-[#9aa1b2]">Edited</p>}
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <footer className="border-t border-[#1e2640] px-5 py-4 font-mono text-xs text-[#9aa1b2] sm:px-8">
        Added <time dateTime={s.created_at}>{formatDate(s.created_at)}</time>
      </footer>
    </article>
  );
}

