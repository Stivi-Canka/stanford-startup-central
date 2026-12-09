"use client";

import { ArrowUpRight, Check, Link2 } from "lucide-react";
import { Fragment, useState } from "react";
import type { SampleStartup } from "@/app/preview/_shared/sample";
import { StartupEmblem } from "@/components/startups/emblem";
import { displayHost, formatAdded, formatDate, sectorLabel, stageLabel } from "@/lib/startups";
import { cn } from "@/lib/utils";
import { DotRow, RaisingMark, wasEdited } from "./parts";
import { C_BUTTON, C_GRID, C_LABEL, C_PAGE, SERIF } from "./styles";

// TEMPORARY (design-pass preview). Direction C's open dossier: a reading page
// on the night paper, no card. An editorial grid: the emblem and the update
// dates sit in a margin column, everything else in the text column. A line of
// halftone is the one ornament, between the facts and the updates.

const people = (n: number) => `${n} ${n === 1 ? "person" : "people"}`;

export function DossierC({
  startup,
  headingRef,
}: {
  startup: SampleStartup;
  /** The name heading, focused when an entry in the index opens this dossier. */
  headingRef?: React.Ref<HTMLHeadingElement>;
}) {
  const [following, setFollowing] = useState(false);
  const [copied, setCopied] = useState(false);
  const titleId = `c-dossier-${startup.slug}`;
  const updatesId = `${titleId}-updates`;

  const facts: { label: string; value: React.ReactNode }[] = [];
  const stage = stageLabel(startup.stage);
  if (stage) facts.push({ label: "Stage", value: stage });
  if (startup.sectors.length > 0) {
    facts.push({ label: startup.sectors.length === 1 ? "Sector" : "Sectors", value: startup.sectors.map(sectorLabel).join(", ") });
  }
  if (startup.raising !== null) {
    facts.push({ label: "Fundraising", value: startup.raising ? <RaisingMark label="Raising now" /> : "Not raising" });
  }
  if (startup.location) facts.push({ label: "Location", value: startup.location });
  if (startup.founded_year !== null) facts.push({ label: "Founded", value: String(startup.founded_year) });
  if (startup.team_size !== null) facts.push({ label: "Team", value: people(startup.team_size) });

  return (
    <article aria-labelledby={titleId} className={C_PAGE}>
      <div className={C_GRID}>
        <div className="mb-8 lg:mb-0 lg:pt-4">
          <StartupEmblem id={startup.id} name={startup.name} size={72} />
        </div>
        <div className="min-w-0">
          <h2
            id={titleId}
            ref={headingRef}
            tabIndex={-1}
            className={cn(SERIF, "break-words text-[44px] font-light leading-[1.02] tracking-[-0.015em] text-[#efe6d2] focus:outline-none sm:text-[64px]")}
          >
            {startup.name}
          </h2>
          <p className={cn(SERIF, "mt-5 max-w-[40ch] text-[24px] leading-[1.35] text-[#cfc8ba]")}>{startup.one_liner}</p>

          <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-3">
            <button type="button" aria-pressed={following} onClick={() => setFollowing(!following)} className={cn(C_BUTTON.primary, "min-w-[7.5rem]")}>
              {following && <Check aria-hidden="true" strokeWidth={1.75} />}
              {following ? "Following" : "Follow"}
            </button>
            <button type="button" onClick={() => setCopied(true)} className={C_BUTTON.text}>
              {copied ? <Check aria-hidden="true" strokeWidth={1.5} /> : <Link2 aria-hidden="true" strokeWidth={1.5} />}
              {copied ? "Link copied" : "Copy link"}
            </button>
            {startup.website && (
              <a href={startup.website} target="_blank" rel="noopener noreferrer nofollow ugc" className={C_BUTTON.text}>
                {displayHost(startup.website)}
                <ArrowUpRight aria-hidden="true" strokeWidth={1.5} />
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            )}
            <span aria-live="polite" className="sr-only">
              {copied ? "Link copied." : ""}
            </span>
          </div>

          {(facts.length > 0 || startup.founders.length > 0) && (
            <dl className="mt-14 grid max-w-3xl grid-cols-2 gap-x-10 gap-y-8 sm:grid-cols-3">
              {facts.map((fact) => (
                <div key={fact.label} className="min-w-0">
                  <dt className={C_LABEL}>{fact.label}</dt>
                  <dd className={cn(SERIF, "mt-1.5 break-words text-[18px] leading-snug text-[#efe6d2]")}>{fact.value}</dd>
                </div>
              ))}
              {startup.founders.length > 0 && (
                <div className="col-span-2 min-w-0 sm:col-span-3">
                  <dt className={C_LABEL}>{startup.founders.length === 1 ? "Founder" : "Founders"}</dt>
                  <dd className={cn(SERIF, "mt-1.5 max-w-[60ch] text-[18px] leading-relaxed text-[#efe6d2]")}>
                    {startup.founders.map((founder, i) => (
                      <Fragment key={`${i}-${founder.name}`}>
                        {i > 0 && (i === startup.founders.length - 1 ? " and " : ", ")}
                        <span className="whitespace-nowrap">{founder.name}</span>
                        {founder.program && <span className="text-[#9aa1b2]"> ({founder.program})</span>}
                      </Fragment>
                    ))}
                  </dd>
                </div>
              )}
            </dl>
          )}
        </div>
      </div>

      <div className={cn(C_GRID, "my-16 sm:my-20")}>
        <span className="hidden lg:block" />
        <DotRow />
      </div>

      <section aria-labelledby={updatesId}>
        <div className={C_GRID}>
          <span className="hidden lg:block" />
          <div className="flex items-baseline gap-4">
            <h3 id={updatesId} className={cn(SERIF, "text-[28px] leading-tight text-[#efe6d2]")}>
              Updates
            </h3>
            {startup.updates.length > 0 && (
              <span className={C_LABEL}>
                {startup.updates.length} {startup.updates.length === 1 ? "update" : "updates"}
              </span>
            )}
          </div>
        </div>

        {startup.updates.length === 0 ? (
          <div className={cn(C_GRID, "mt-5")}>
            <span className="hidden lg:block" />
            <p className={cn(SERIF, "max-w-[52ch] text-[19px] leading-relaxed text-[#cfc8ba]")}>
              No updates yet. When the founders post one, it shows here.
            </p>
          </div>
        ) : (
          <ol className="mt-10 space-y-14">
            {startup.updates.map((update) => (
              <li key={update.id} className={C_GRID}>
                <p className="font-mono text-xs leading-5 text-[#9aa1b2] lg:pt-2">
                  <time dateTime={update.created_at}>{formatDate(update.created_at)}</time>
                  {wasEdited(update) && <span className="ml-3 lg:ml-0 lg:block">Edited</span>}
                </p>
                <div className="mt-2 min-w-0 lg:mt-0">
                  <h4 className={cn(SERIF, "break-words text-[26px] leading-[1.2] text-[#efe6d2]")}>{update.title}</h4>
                  <p className={cn(SERIF, "mt-3 max-w-[62ch] whitespace-pre-line break-words text-[18px] leading-[1.65] text-[#cfc8ba]")}>
                    {update.body}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>

      <div className={cn(C_GRID, "mt-16")}>
        <span className="hidden lg:block" />
        <p className={C_LABEL}>
          Added <time dateTime={startup.created_at}>{formatAdded(startup.created_at)}</time>
        </p>
      </div>
    </article>
  );
}
