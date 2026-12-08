import Link from "next/link";
import { APP_FOCUS } from "@/components/app/ui";
import { StartupEmblem } from "@/components/startups/emblem";
import type { FeedItem } from "@/lib/follows-server";
import { charLength, formatDate, startupHref } from "@/lib/startups";
import { wasEdited } from "@/lib/updates";
import { cn } from "@/lib/utils";

// One progress update in an investor's feed (DESIGN.md §2.5 Lists): the date
// in mono in the left column from 640px, then the startup, the title and the
// body as plain text. The home page shows an excerpt; the feed the full body.

const EXCERPT_MAX = 180;

/** The body on one line, cut at a word near `max` characters (code points), with an ellipsis. */
export function excerptOf(body: string, max = EXCERPT_MAX) {
  const flat = body.replace(/\s+/g, " ").trim();
  if (charLength(flat) <= max) return flat;
  const cut = [...flat].slice(0, max).join("");
  const space = cut.lastIndexOf(" ");
  const words = space > max * 0.6 ? cut.slice(0, space) : cut;
  return `${words.replace(/[\s.,;:!?'"-]+$/, "")}…`;
}

/** The startup's mark and name, linking to its dossier. */
export function StartupNameLink({ startup, className }: { startup: FeedItem["startup"]; className?: string }) {
  return (
    <Link
      href={startupHref(startup.slug)}
      className={cn(
        "group inline-flex max-w-full items-center gap-2.5 rounded-sm [@media(pointer:coarse)]:min-h-11",
        APP_FOCUS,
        className,
      )}
    >
      {/* The name is right beside it, so the logo's alt text would only repeat it. */}
      <span aria-hidden="true" className="flex shrink-0">
        <StartupEmblem id={startup.id} name={startup.name} logoPath={startup.logo_path} size={24} className="rounded-sm" />
      </span>
      <span className="truncate text-sm font-medium text-app-text underline decoration-app-line-strong underline-offset-4 transition-colors group-hover:decoration-app-gold">
        {startup.name}
      </span>
    </Link>
  );
}

export function UpdateEntry({ item, excerpt = false }: { item: FeedItem; excerpt?: boolean }) {
  const titleId = `update-${item.id}`;
  return (
    <article aria-labelledby={titleId} className="grid gap-x-6 gap-y-2 px-4 py-5 sm:grid-cols-[7rem_minmax(0,1fr)] sm:px-5">
      <p className="font-mono text-xs leading-6 text-app-faint">
        <time dateTime={item.created_at}>{formatDate(item.created_at)}</time>
      </p>
      <div className="min-w-0">
        <StartupNameLink startup={item.startup} />
        <h3 id={titleId} className="mt-2.5 break-words text-base font-semibold leading-snug text-app-text">
          {item.title}
        </h3>
        {excerpt ? (
          <p className="mt-1.5 max-w-prose break-words text-sm leading-relaxed text-app-muted">{excerptOf(item.body)}</p>
        ) : (
          <p className="mt-2 max-w-prose whitespace-pre-line break-words text-sm leading-relaxed text-app-text">{item.body}</p>
        )}
        {wasEdited(item) && (
          <p className="mt-3 font-mono text-xs text-app-faint">
            Edited <time dateTime={item.updated_at}>{formatDate(item.updated_at)}</time>
          </p>
        )}
      </div>
    </article>
  );
}
