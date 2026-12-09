"use client";

import { ArrowUpRight, Check, Link2 } from "lucide-react";
import { useState } from "react";
import type { SampleStartup } from "@/app/preview/_shared/sample";
import { sectorText } from "@/app/preview/_shared/use-catalogue";
import { displayHost, formatDate } from "@/lib/startups";
import { wasEdited } from "@/lib/updates";
import { cn } from "@/lib/utils";
import { EmblemPrint, RaisingStamp, StageMeter } from "./marks";
import { FolderSpread } from "./spread";
import { BTN_PAPER, MONO } from "./tokens";

// TEMPORARY (design-pass preview, direction B). The open dossier: the folder
// lying open. The record is typed on the inside of the cover (mono labels,
// sans values); the paper sheet holds the name, the actions and the updates
// as a typed log.

export const B_DOSSIER_TITLE_ID = "b-dossier-title";

const people = (n: number) => `${n} ${n === 1 ? "person" : "people"}`;

export function ArchiveDossier({ startup }: { startup: SampleStartup }) {
  return (
    <FolderSpread
      label={startup.name}
      cover={<RecordCard startup={startup} />}
      sheet={<RecordSheet startup={startup} />}
    />
  );
}

/** The inside of the cover: the emblem, printed large, and the record's fields (only those filled in). */
function RecordCard({ startup }: { startup: SampleStartup }) {
  const fields: { label: string; value: React.ReactNode }[] = [];
  if (startup.stage) fields.push({ label: "Stage", value: <StageMeter stage={startup.stage} /> });
  if (startup.sectors.length > 0)
    fields.push({ label: startup.sectors.length === 1 ? "Sector" : "Sectors", value: sectorText(startup.sectors) });
  if (startup.raising !== null)
    fields.push({
      label: "Fundraising",
      value: startup.raising ? <RaisingStamp label="Raising now" className="ml-0.5 mt-0.5" /> : "Not raising",
    });
  if (startup.location) fields.push({ label: "Location", value: startup.location });
  if (startup.founded_year !== null) fields.push({ label: "Founded", value: String(startup.founded_year) });
  if (startup.team_size !== null) fields.push({ label: "Team", value: people(startup.team_size) });

  return (
    <div>
      <EmblemPrint id={startup.id} size={152} className="-ml-2 -mt-2" />
      <dl className="mt-7 grid grid-cols-2 gap-x-6 gap-y-5">
        {fields.map((field) => (
          <div key={field.label} className="min-w-0">
            <dt className={cn(MONO, "text-xs text-[#9aa1b2]")}>{field.label}</dt>
            <dd className="mt-1.5 break-words text-[15px] leading-6 text-[#efe6d2]">{field.value}</dd>
          </div>
        ))}
        {startup.founders.length > 0 && (
          <div className="col-span-2 min-w-0">
            <dt className={cn(MONO, "text-xs text-[#9aa1b2]")}>{startup.founders.length === 1 ? "Founder" : "Founders"}</dt>
            <dd className="mt-1.5">
              <ul className="space-y-2">
                {startup.founders.map((founder) => (
                  <li key={founder.name} className="min-w-0 text-[15px] leading-6">
                    <span className="block break-words text-[#efe6d2]">{founder.name}</span>
                    {founder.program && <span className={cn(MONO, "block break-words text-xs text-[#c9c3b6]")}>{founder.program}</span>}
                  </li>
                ))}
              </ul>
            </dd>
          </div>
        )}
      </dl>
      <p className={cn(MONO, "mt-8 border-t border-white/[0.08] pt-4 text-xs text-[#9aa1b2]")}>
        Added <time dateTime={startup.created_at}>{formatDate(startup.created_at)}</time>
      </p>
    </div>
  );
}

/** The paper sheet: name, one-liner, actions, then the updates as a typed log, newest first. */
function RecordSheet({ startup }: { startup: SampleStartup }) {
  const [following, setFollowing] = useState(false);
  const [copied, setCopied] = useState(false);

  return (
    <div className="px-5 pb-8 pt-7 sm:px-9 sm:pt-9">
      <div className="flex items-start justify-between gap-4">
        <h2
          id={B_DOSSIER_TITLE_ID}
          tabIndex={-1}
          className="min-w-0 break-words text-[32px] font-semibold leading-[1.1] tracking-tight focus:outline-none"
        >
          {startup.name}
        </h2>
        {startup.raising === true && <RaisingStamp tone="paper" className="mt-2 shrink-0" />}
      </div>
      <p className="mt-3 max-w-xl break-words text-[17px] leading-relaxed text-[#2b2c31]">{startup.one_liner}</p>

      <div className="mt-6 flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          aria-pressed={following}
          onClick={() => setFollowing((f) => !f)}
          className={following ? BTN_PAPER.secondary : BTN_PAPER.primary}
        >
          {following && <Check aria-hidden="true" strokeWidth={1.75} />}
          {following ? "Following" : "Follow"}
        </button>
        <button
          type="button"
          onClick={() => {
            const url = `${window.location.origin}/startups/${startup.slug}`;
            navigator.clipboard?.writeText(url).then(
              () => setCopied(true),
              () => setCopied(false),
            );
          }}
          className={BTN_PAPER.secondary}
        >
          <Link2 aria-hidden="true" strokeWidth={1.75} />
          {copied ? "Link copied" : "Copy link"}
        </button>
        <span aria-live="polite" className="sr-only">
          {copied ? "Link copied" : ""}
        </span>
        {startup.website && (
          <a
            href={startup.website}
            target="_blank"
            rel="noopener noreferrer nofollow ugc"
            className={cn(BTN_PAPER.text, "gap-1")}
          >
            {displayHost(startup.website)}
            <ArrowUpRight aria-hidden="true" strokeWidth={1.75} />
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        )}
      </div>

      <div className="mt-10 flex items-baseline justify-between gap-4 border-b-2 border-[#1a1c22]/70 pb-2">
        <h3 className="text-lg font-semibold tracking-tight">Updates</h3>
        {startup.updates.length > 0 && (
          <span className={cn(MONO, "text-xs text-[#4b4a46]")}>
            {startup.updates.length} {startup.updates.length === 1 ? "update" : "updates"}
          </span>
        )}
      </div>
      {startup.updates.length === 0 ? (
        <p className="mt-5 max-w-prose text-[15px] leading-relaxed text-[#2b2c31]">
          No updates yet. When the founders post one, it shows here.
        </p>
      ) : (
        <ol>
          {startup.updates.map((update) => (
            <li key={update.id} className="border-b border-[#1a1c22]/15 py-6 last:border-b-0 last:pb-0">
              <p className={cn(MONO, "text-xs text-[#4b4a46]")}>
                <time dateTime={update.created_at}>{formatDate(update.created_at)}</time>
                {wasEdited(update) && <span className="ml-3">Edited</span>}
              </p>
              <h4 className="mt-1.5 break-words text-base font-semibold leading-snug">{update.title}</h4>
              <p className="mt-2 max-w-prose whitespace-pre-line break-words text-[15px] leading-[1.7] text-[#2b2c31]">{update.body}</p>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

