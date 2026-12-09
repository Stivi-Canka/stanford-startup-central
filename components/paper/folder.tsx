import Link from "next/link";
import { isSector, sectorLabel, startupHref, type FolderStartup } from "@/lib/startups";
import { cn } from "@/lib/utils";
import styles from "./folder.module.css";
import { StartupMark } from "./mark";
import { RaisingLabel, StageTrack } from "./marks";
import { FOCUS } from "./tokens";

// The folder (DESIGN.md §6.9): a real letter folder lying closed, drawn in
// 1px ink lines on folder stock. The back panel carries a cut tab with the
// name printed on it, a white sheet peeks out above the shorter front cover,
// and the cover holds the mark, the one-liner, the stage and the sectors.
// A plain component (no hooks, no server-only imports): the catalogue renders
// it on the server, the founder's editor renders it live in the browser.

/** px: the tab's height; the back panel's body starts under it. */
const TAB_H = 24;
/** px: the sheet's top edge (6px under the back's), and the cover's (10px of sheet shows). */
const SHEET_TOP = TAB_H + 6;
const COVER_TOP = TAB_H + 16;
/** The tab's width, as a share of the folder's. */
const TAB_W = 46;
/** px: each angled shoulder of the cut tab. */
const SHOULDER = 10;
/** The mark's side on a cover. */
export const FOLDER_MARK_SIZE = 72;
/** A whole folder is 11¾ × 9½ in: width : height 1.24. The cover takes what the tab leaves, and grows if its content needs more. */
const FRAME_BOX = "relative flex aspect-[1.24] flex-col";

/** Where the tab sits, by grid position: five offsets that don't line up with 2 or 3 columns. */
const TAB_OFFSETS = [0.03, 0.5, 0.22, 0.86, 0.36];
const wrap = (index: number, n: number) => ((Math.trunc(index) % n) + n) % n;
export const tabOffset = (index: number) => TAB_OFFSETS[wrap(index, TAB_OFFSETS.length)];
/** A small fixed tilt for the sheet, in degrees. */
const TILTS = [-0.5, 0.35, -0.25, 0.6, -0.6, 0.4];

/** One angled shoulder of the cut tab: a filled triangle with its ink edge. */
function Shoulder({ side, dashed }: { side: "left" | "right"; dashed?: boolean }) {
  const edge = side === "left" ? { x1: 0.5, y1: TAB_H + 1, x2: SHOULDER, y2: 0.5 } : { x1: 0, y1: 0.5, x2: SHOULDER - 0.5, y2: TAB_H + 1 };
  const fill = side === "left" ? `0,${TAB_H + 1} ${SHOULDER},0 ${SHOULDER},${TAB_H + 1}` : `0,0 ${SHOULDER},${TAB_H + 1} 0,${TAB_H + 1}`;
  return (
    <svg aria-hidden="true" width={SHOULDER} height={TAB_H + 1} viewBox={`0 0 ${SHOULDER} ${TAB_H + 1}`} className="block shrink-0 overflow-visible">
      {!dashed && <polygon points={fill} fill="var(--paper-back)" />}
      <line
        {...edge}
        stroke={dashed ? "var(--rule-strong)" : "var(--ink)"}
        strokeWidth={1}
        strokeDasharray={dashed ? "4 3" : undefined}
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/**
 * The folder's frame: back panel with its tab (carrying `label`), the sheet,
 * and the cover holding `children`. Shared by the folder and its skeleton so
 * loading never shifts the grid.
 */
export function FolderFrame({
  index = 0,
  label,
  chars = 0,
  children,
  coverClassName,
}: {
  index?: number;
  label?: React.ReactNode;
  /** The name's length: the tab widens to fit it, from 46% up to 82% of the folder. */
  chars?: number;
  children?: React.ReactNode;
  coverClassName?: string;
}) {
  // The tab's width in CSS (the name at about 0.54em a character, plus the
  // shoulders and padding), and its left edge along the free space.
  const tab = `max(${TAB_W}%, min(calc(${Math.min(chars, 80)} * 0.54em + 42px), 82%))`;
  return (
    <>
      {/* The back panel's body: a deeper stock than the cover, in shadow behind it. */}
      <span aria-hidden="true" className="absolute inset-x-0 bottom-0 rounded-[2px] border border-ink bg-paper-back" style={{ top: TAB_H }} />
      {/* The cut tab on the back panel, with the name printed on it. */}
      <span
        className="absolute top-0 flex text-sm"
        style={{ width: tab, left: `calc((100% - ${tab}) * ${tabOffset(index)})`, height: TAB_H + 1 }}
      >
        <Shoulder side="left" />
        <span className="flex min-w-0 flex-1 border-t border-ink bg-paper-back pl-1 pr-0.5 pt-[3px]">{label}</span>
        <Shoulder side="right" />
      </span>
      {/* The sheet inside, peeking out above the cover. */}
      <span
        aria-hidden="true"
        className={cn(styles.sheet, "absolute inset-x-3 bottom-3 rounded-[1px] border border-ink/40 bg-paper-sheet")}
        style={{ top: SHEET_TOP, ["--tilt" as string]: `${TILTS[wrap(index, TILTS.length)]}deg` }}
      />
      {/* The front cover. */}
      <span
        className={cn(
          "relative z-10 flex flex-1 flex-col rounded-[2px] border border-ink bg-paper-board p-5",
          coverClassName,
        )}
      >
        {children}
      </span>
    </>
  );
}

/** The name printed on the tab: one line, truncated. */
function TabName({ children }: { children: React.ReactNode }) {
  return <span className="block min-w-0 truncate text-sm font-semibold leading-5 tracking-[-0.005em] text-ink">{children}</span>;
}

export type StartupFolderProps = {
  startup: FolderStartup;
  /** Where it leads (default: the dossier, which the catalogue opens as an overlay). null: not a link (previews). */
  href?: string | null;
  /** Position in the grid: varies the tab's offset and the sheet's tilt. */
  index?: number;
  /** Load the logo eagerly (the first row). */
  priority?: boolean;
  /** A logo URL to show instead of the stored one (the editor's preview of a new upload). */
  logoSrc?: string | null;
  className?: string;
};

/** A closed folder in the catalogue. The whole folder is one link. */
export function StartupFolder({ startup, href, index = 0, priority, logoSrc, className }: StartupFolderProps) {
  const link = href === undefined ? startupHref(startup.slug) : href;
  const name = startup.name.trim() || "Untitled startup";
  const sectors = startup.sectors.filter(isSector).map(sectorLabel);

  const body = (
    <FolderFrame index={index} chars={name.length} label={<TabName>{name}</TabName>}>
      <span className="flex items-start justify-between gap-3">
        <StartupMark
          id={startup.id}
          name={name}
          logoPath={startup.logo_path}
          src={logoSrc}
          size={FOLDER_MARK_SIZE}
          priority={priority}
        />
        {startup.raising === true && <RaisingLabel />}
      </span>
      <span className="mt-auto block pt-4">
        <span className="line-clamp-2 min-h-11 break-words text-[15px] leading-[22px] text-ink-2">{startup.one_liner}</span>
        <span className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5">
          <StageTrack stage={startup.stage} label="Stage: " />
          {sectors.length > 0 && <span className="font-mono text-xs leading-4 text-ink-3">{sectors.join(", ")}</span>}
        </span>
      </span>
    </FolderFrame>
  );

  if (!link) {
    return (
      <div className={cn(FRAME_BOX, className)} style={{ paddingTop: COVER_TOP }}>
        {body}
      </div>
    );
  }

  return (
    <Link
      href={link}
      // The catalogue opens the dossier as an overlay; keep the page where it is.
      scroll={false}
      data-folder-link={startup.slug}
      className={cn(styles.folder, FRAME_BOX, "rounded-[3px]", FOCUS, "focus-visible:outline-offset-4", className)}
      style={{ paddingTop: COVER_TOP }}
    >
      {body}
    </Link>
  );
}

/** A folder while it loads: the same frame with rule bars. Decorative; the caller announces loading. */
export function StartupFolderSkeleton({ index = 0, className }: { index?: number; className?: string }) {
  const tabWidth = ["62%", "80%", "54%", "70%", "86%"][wrap(index, 5)];
  return (
    <div aria-hidden="true" className={cn(FRAME_BOX, className)} style={{ paddingTop: COVER_TOP }}>
      <FolderFrame index={index} label={<span className="mt-1 block h-3 rounded-[1px] bg-rule" style={{ width: tabWidth }} />}>
        <span className="block rounded-[2px] bg-rule/60" style={{ width: FOLDER_MARK_SIZE, height: FOLDER_MARK_SIZE }} />
        <span className="mt-auto block pt-4">
          <span className="block h-3 w-full rounded-[1px] bg-rule/80" />
          <span className="mt-2.5 block h-3 w-4/5 rounded-[1px] bg-rule/80" />
          <span className="mt-4 block h-2.5 w-1/3 rounded-[1px] bg-rule/80" />
        </span>
      </FolderFrame>
    </div>
  );
}

/**
 * An empty folder drawn in dashed rule lines: the catalogue's empty state.
 * Its cover is opaque paper, so the message and action printed on it never
 * sit on the background print.
 */
export function EmptyFolder({ children, className }: { children?: React.ReactNode; className?: string }) {
  const x = tabOffset(0) * (100 - TAB_W);
  return (
    <div className={cn(FRAME_BOX, "w-full max-w-[22rem]", className)} style={{ paddingTop: COVER_TOP }}>
      <span aria-hidden="true" className="absolute inset-x-0 bottom-0 rounded-[2px] border border-dashed border-rule-strong bg-paper" style={{ top: TAB_H }} />
      <span aria-hidden="true" className="absolute top-0 flex" style={{ left: `${x}%`, width: `${TAB_W}%`, height: TAB_H + 1 }}>
        <Shoulder side="left" dashed />
        <span className="flex-1 border-t border-dashed border-rule-strong bg-paper" />
        <Shoulder side="right" dashed />
      </span>
      <div className="relative z-10 flex flex-1 flex-col justify-end rounded-[2px] border border-dashed border-rule-strong bg-paper p-5">{children}</div>
    </div>
  );
}
