import Link from "next/link";
import { StartupMark } from "@/components/paper/mark";
import { BODY, EASE, FOCUS, H3, META } from "@/components/paper/tokens";
import type { FeedItem } from "@/lib/follows-server";
import { formatDate, startupHref } from "@/lib/startups";
import { wasEdited } from "@/lib/updates";
import { cn } from "@/lib/utils";

// One progress update in an investor's feed (DESIGN.md §6.18): the startup's
// mark and name (linking to its dossier) with the date at the right, then the
// title and the body as plain text.

export function UpdateEntry({ item }: { item: FeedItem }) {
  const titleId = `update-${item.id}`;
  const name = item.startup.name.trim() || "Untitled startup";
  return (
    <article aria-labelledby={titleId} className="py-6">
      <div className="flex items-center gap-3">
        {/* The name is right beside it, so the logo's alt text would only repeat it. */}
        <span aria-hidden="true" className="flex shrink-0">
          <StartupMark id={item.startup.id} name={name} logoPath={item.startup.logo_path} size={40} />
        </span>
        <Link
          href={startupHref(item.startup.slug)}
          className={cn(
            "block min-w-0 break-words rounded-[2px] [overflow-wrap:anywhere] [@media(pointer:coarse)]:py-3 text-[15px] font-semibold leading-5 tracking-[-0.01em] text-ink decoration-1 underline-offset-[3px] hover:underline hover:decoration-gold-ink",
            EASE,
            FOCUS,
          )}
        >
          {name}
        </Link>
        <p className={cn(META, "ml-auto shrink-0 text-right")}>
          <time dateTime={item.created_at}>{formatDate(item.created_at)}</time>
          {wasEdited(item) && <span className="max-sm:block sm:ml-2">Edited</span>}
        </p>
      </div>
      <h3 id={titleId} className={cn(H3, "mt-4 break-words")}>
        {item.title}
      </h3>
      <p className={cn(BODY, "mt-1.5 max-w-[66ch] whitespace-pre-line break-words")}>{item.body}</p>
    </article>
  );
}
