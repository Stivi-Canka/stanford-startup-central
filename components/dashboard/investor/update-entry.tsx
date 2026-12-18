import Link from "next/link";
import { StartupMark } from "@/components/paper/mark";
import { RelativeTime } from "@/components/paper/relative-time";
import { BODY, EASE, FOCUS, H3, META } from "@/components/paper/tokens";
import type { FeedItem } from "@/lib/follows-server";
import { startupHref } from "@/lib/startups";
import { wasEdited } from "@/lib/updates";
import { cn } from "@/lib/utils";

// The feed as a timeline (DESIGN.md): consecutive updates from one startup sit
// under one header (its small mark and name, linking to the dossier). From
// 560px each update has the dossier's date column on the left; on phones the
// date sits above the title. Titles link to the update on the dossier
// (/startups/<slug>#update-<id>). Everything renders as plain text.

/** The dossier's updates grid: a 112px date column from 560px up. */
const ROW = "grid gap-1.5 sm:grid-cols-[112px_minmax(0,1fr)] sm:gap-4";

type FeedGroup = { key: string; startup: FeedItem["startup"]; items: FeedItem[] };

/** Runs of consecutive updates from the same startup, in feed order. */
function groupByStartup(items: FeedItem[]): FeedGroup[] {
  const groups: FeedGroup[] = [];
  for (const item of items) {
    const last = groups[groups.length - 1];
    if (last && last.startup.id === item.startup.id) last.items.push(item);
    else groups.push({ key: item.id, startup: item.startup, items: [item] });
  }
  return groups;
}

export function FeedTimeline({ items }: { items: FeedItem[] }) {
  return (
    // Starts on the tabs' rhythm (no top padding) and ends without a rule of its own, so the footer's is the only one.
    <ol className="divide-y divide-rule">
      {groupByStartup(items).map((group) => (
        <li key={group.key} className="py-6 first:pt-0">
          <StartupHeader startup={group.startup} />
          <ol className="mt-4 space-y-6">
            {group.items.map((item) => (
              <li key={item.id}>
                <UpdateEntry item={item} />
              </li>
            ))}
          </ol>
        </li>
      ))}
    </ol>
  );
}

function StartupHeader({ startup }: { startup: FeedItem["startup"] }) {
  const name = startup.name.trim() || "Untitled startup";
  return (
    <div className="flex items-center gap-2.5 sm:ml-[128px]">
      {/* The name is right beside it, so the logo's alt text would only repeat it. */}
      <span aria-hidden="true" className="flex shrink-0">
        <StartupMark id={startup.id} name={name} logoPath={startup.logo_path} size={24} />
      </span>
      <Link
        href={startupHref(startup.slug)}
        className={cn(
          "block min-w-0 break-words rounded-paper text-sm font-semibold leading-5 text-ink decoration-1 underline-offset-[3px] [overflow-wrap:anywhere] hover:underline hover:decoration-gold-ink [@media(pointer:coarse)]:py-3",
          EASE,
          FOCUS,
        )}
      >
        {name}
      </Link>
    </div>
  );
}

/** One progress update: its date, then the title (linking to it on the dossier) and the body. */
function UpdateEntry({ item }: { item: FeedItem }) {
  const titleId = `feed-update-${item.id}`;
  return (
    <article aria-labelledby={titleId} className={ROW}>
      <p className={cn(META, "sm:pt-[5px]")}>
        <RelativeTime date={item.created_at} />
        {wasEdited(item) && <span className="ml-3 sm:ml-0 sm:mt-1 sm:block">Edited</span>}
      </p>
      <div className="min-w-0">
        <h3 id={titleId} className={cn(H3, "break-words")}>
          <Link
            href={`${startupHref(item.startup.slug)}#update-${item.id}`}
            className={cn(
              "rounded-paper decoration-1 underline-offset-[3px] hover:underline hover:decoration-gold-ink",
              EASE,
              FOCUS,
            )}
          >
            {item.title}
          </Link>
        </h3>
        <p className={cn(BODY, "mt-1.5 max-w-[66ch] whitespace-pre-line break-words")}>{item.body}</p>
      </div>
    </article>
  );
}
