import Link from "next/link";
import { CAT_FOCUS } from "@/components/catalogue/styles";
import { StartupEmblem } from "@/components/startups/emblem";
import {
  FOLDER_BACK_PANEL,
  FOLDER_EMBLEM_SIZE,
  FOLDER_FRONT_PANEL,
  FOLDER_SHEET_EDGE,
  FOLDER_TAB,
  FOLDER_TAB_ROW,
  tabOffset,
} from "@/components/startups/folder-frame";
import { RaisingMark } from "@/components/startups/raising-mark";
import { StageMeter } from "@/components/startups/stage-meter";
import { startupHref, type FolderStartup } from "@/lib/startups";
import { cn } from "@/lib/utils";
import styles from "./folder.module.css";

// INTERFACE OWNED BY THE INTEGRATOR; IMPLEMENTATION OWNED BY WORKSTREAM C (catalogue).
// Keep the exported names and props stable: the founder dashboard renders this
// as the live preview of a startup being edited.
//
// A plain synchronous component with no hooks and no server-only imports, so
// it renders the same in a Server Component (the catalogue) and inside a
// client component (the dashboard's live preview).

export type StartupFolderProps = {
  startup: FolderStartup;
  /**
   * Where the folder leads (default: the startup's dossier, which the
   * catalogue intercepts into an overlay). null renders a non-interactive
   * folder, for previews.
   */
  href?: string | null;
  /** Position in the grid, used to vary the index tab's offset. */
  index?: number;
  /** Load the logo eagerly (the first row). */
  priority?: boolean;
  className?: string;
};

/**
 * A closed folder in the catalogue (DESIGN.md §1.5): a dark folder whose index
 * tab carries the startup's name; the front shows its logo or emblem, the
 * one-liner (up to three lines), the stage and, when it's raising, a small
 * gold mark. The tab's position varies with `index`. As a link, hover and
 * focus lift the tab and run a gold glint once along the top edge
 * (folder.module.css). Fixed geometry, so it never shifts as it loads.
 */
export function StartupFolder({ startup, href, index = 0, priority, className }: StartupFolderProps) {
  const link = href === undefined ? startupHref(startup.slug) : href;
  const offset = tabOffset(index);
  const name = startup.name.trim() || "Untitled startup";

  const body = (
    <>
      {/* The index tab, on the folder's back, placed along the top by `index`. */}
      <div className={FOLDER_TAB_ROW}>
        <span aria-hidden="true" className="basis-0" style={{ flexGrow: offset }} />
        <span className={cn(styles.tab, FOLDER_TAB, "text-[13px] font-semibold tracking-tight text-zinc-100")}>
          <span className="min-w-0 truncate">{name}</span>
        </span>
        <span aria-hidden="true" className="basis-0" style={{ flexGrow: 1 - offset }} />
      </div>
      <span aria-hidden="true" className={FOLDER_BACK_PANEL} />
      <span aria-hidden="true" className={FOLDER_SHEET_EDGE} />

      {/* The front cover. */}
      <div className={cn(styles.edge, FOLDER_FRONT_PANEL)}>
        <span aria-hidden="true" className={styles.glint} />
        <div className="flex items-start justify-between gap-3">
          {/* The name is on the tab; the mark is decoration here. */}
          <span aria-hidden="true" className="shrink-0" style={{ width: FOLDER_EMBLEM_SIZE, height: FOLDER_EMBLEM_SIZE }}>
            <StartupEmblem
              id={startup.id}
              name={name}
              logoPath={startup.logo_path}
              size={FOLDER_EMBLEM_SIZE}
              priority={priority}
            />
          </span>
          {startup.raising === true && <RaisingMark className="pt-0.5" />}
        </div>
        <p className="mt-4 line-clamp-3 break-words text-[15px] leading-6 text-zinc-300">{startup.one_liner}</p>
        <StageMeter stage={startup.stage} className="mt-auto pt-3 text-xs text-zinc-400" />
      </div>
    </>
  );

  if (!link) {
    return <div className={cn("relative block", className)}>{body}</div>;
  }

  return (
    <Link
      href={link}
      // The catalogue opens the dossier as an overlay; keep the page where it is.
      scroll={false}
      data-folder-link={startup.slug}
      className={cn(styles.interactive, "relative block rounded-md", CAT_FOCUS, "focus-visible:outline-offset-4", className)}
    >
      {body}
    </Link>
  );
}
