"use client";

import { ChevronDown } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { CopyLinkButton } from "@/components/catalogue/copy-link";
import { ReportButton } from "@/components/report-button";
import { wasEdited } from "@/lib/updates";
import { cn } from "@/lib/utils";
import type { DossierUpdate } from "./dossier";
import styles from "./dossier.module.css";
import { DotPatch } from "./empty";
import { PrintableDate } from "./relative-time";
import { FOCUS, META } from "./tokens";

type Props = {
  name: string;
  path: string;
  headingId: string;
  heading: "h2" | "h3";
  mark: ReactNode;
  /** Already ordered by creation time and id, newest first. */
  updates: DossierUpdate[];
  /** Whether visitors can publicly follow this startup (unlisted previews cannot). */
  canFollow?: boolean;
  /** Whether each update offers Report (listed startups). */
  reportable?: boolean;
};

export function DossierUpdates({
  name,
  path,
  headingId,
  heading: Heading,
  mark,
  updates,
  canFollow = true,
  reportable = false,
}: Props) {
  const [oldest, setOldest] = useState(false);
  const feed = useRef<HTMLOListElement>(null);

  // A shared link can arrive before the streamed post exists in the document.
  useEffect(() => {
    const target = feed.current?.querySelector(":target");
    if (!target) return;
    const { top, bottom } = target.getBoundingClientRect();
    if (top < 0 || bottom > window.innerHeight) target.scrollIntoView({ block: "start" });
  }, [path]);

  const Title = Heading === "h2" ? "h3" : "h4";
  const ordered = oldest ? [...updates].reverse() : updates;

  return (
    <section aria-labelledby={headingId} className={styles.updates}>
      <div className={styles.feedHead}>
        <Heading className={styles.sectionTitle} id={headingId}>Updates</Heading>
        {updates.length > 1 && (
          <label className={cn(META, "relative -mr-1 flex items-center print:hidden")}>
            <span className="sr-only">Order updates</span>
            <select
              className={cn(FOCUS, "h-11 cursor-pointer appearance-none rounded-paper bg-transparent pl-2 pr-6 hover:bg-paper-wash")}
              value={oldest ? "oldest" : "recent"}
              onChange={(e) => setOldest(e.target.value === "oldest")}
            >
              <option value="recent">Most recent</option>
              <option value="oldest">Oldest first</option>
            </select>
            <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-1 size-4" strokeWidth={1.5} />
          </label>
        )}
      </div>
      {updates.length === 0 ? (
        <div className={styles.emptyUpdates}>
          <div aria-hidden="true" className={cn(styles.emptyDots, "print:hidden")}>
            <DotPatch className="text-rule-strong" />
          </div>
          <p className={styles.emptyTitle}>No updates yet</p>
          <p className={cn(styles.emptyNote, "print:hidden")}>
            {canFollow
              ? `Follow ${name} to see updates in your feed.`
              : "Published updates appear here."}
          </p>
        </div>
      ) : (
        <ol ref={feed} className={styles.timeline}>
          {ordered.map((update) => (
            <li key={update.id} id={`update-${update.id}`} data-dossier-update="" className={cn("group/post", styles.post)}>
              <div className={styles.node}>
                {mark}
                {update.id === updates[0].id && updates.length > 1 && (
                  <span className={styles.latest}><span className="sr-only">Latest update</span></span>
                )}
              </div>
              <div className="min-w-0">
                <div className={styles.byline}>
                  {/* The whole sheet is this startup, and its mark sits beside each post: the byline is just the date. */}
                  <span className={cn(META, "flex min-w-0 flex-wrap gap-x-2")}>
                    <PrintableDate date={update.created_at} />
                    {wasEdited(update) && <span>Edited</span>}
                  </span>
                  {/* Quiet until the post is hovered or focused on a mouse; always shown on touch. */}
                  <span className="-mr-1.5 flex shrink-0 items-center gap-0.5 transition-opacity duration-150 ease-out motion-reduce:transition-none print:hidden [@media(pointer:fine)]:opacity-0 [@media(pointer:fine)]:group-focus-within/post:opacity-100 [@media(pointer:fine)]:group-hover/post:opacity-100">
                    {reportable && <ReportButton target="update" targetId={update.id} label={update.title} iconOnly />}
                    <CopyLinkButton path={`${path}#update-${update.id}`} title={update.title} iconLabel={update.title} />
                  </span>
                </div>
                <Title className={styles.postTitle}>{update.title}</Title>
                <p className={styles.prose}>{update.body}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
