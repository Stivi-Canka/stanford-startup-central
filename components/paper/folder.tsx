import Link from "next/link";
import { isSector, sectorLabel, startupHref, type FolderStartup } from "@/lib/startups";
import { cn } from "@/lib/utils";
import styles from "./folder.module.css";
import { StartupMark } from "./mark";
import { RaisingLabel, StageTrack } from "./marks";
import { FOCUS } from "./tokens";

// The folder (DESIGN.md §6.9): a real letter folder lying closed, in paper
// stock. A back panel in a deeper stock carries the cut tab with the name
// printed on it, a white sheet peeks out above the shorter front cover, and
// the cover holds the mark, the one-liner, the stage and the sectors. Edges
// are hairlines in the rule colour with a soft paper shadow; ink lines appear
// only on hover and focus. A plain component (no hooks, no server-only
// imports): the catalogue renders it on the server, the founder's editor
// renders it live in the browser.

/** The mark's side on a cover. */
export const FOLDER_MARK_SIZE = 72;
/** The tab's least width, as a share of the folder's. */
const TAB_MIN = 46;
/** px: each angled shoulder of the cut tab. */
const SHOULDER = 10;

/** Where the tab sits along the free space, by grid position: five offsets that don't line up with 2 or 3 columns. */
const TAB_OFFSETS = [0.03, 0.5, 0.22, 0.86, 0.36];
const wrap = (index: number, n: number) => ((Math.trunc(index) % n) + n) % n;
export const tabOffset = (index: number) => TAB_OFFSETS[wrap(index, TAB_OFFSETS.length)];
/** A small fixed tilt for the sheet, in degrees. */
const TILTS = [-0.5, 0.35, -0.25, 0.6, -0.6, 0.4];

/** The edge colour of every part: a hairline, ink on hover and focus (folder.module.css). */
const EDGE = styles.edge;

/** One angled shoulder of the cut tab: a filled triangle with its edge, stretched to the tab's height. */
function Shoulder({ side, dashed }: { side: "left" | "right"; dashed?: boolean }) {
  const fill = side === "left" ? "0,100 10,0 10,100" : "0,0 10,100 0,100";
  const edge = side === "left" ? { x1: 0.5, y1: 100, x2: 10, y2: 0 } : { x1: 0, y1: 0, x2: 9.5, y2: 100 };
  return (
    <span aria-hidden="true" className="relative block shrink-0" style={{ width: SHOULDER }}>
    <svg
      viewBox="0 0 10 100"
      preserveAspectRatio="none"
      className={cn("absolute inset-0 block h-full w-full overflow-visible", !dashed && styles.shoulder)}
    >
      {!dashed && <polygon points={fill} fill="var(--paper-back)" />}
      <line
        {...edge}
        stroke={dashed ? "var(--rule-strong)" : "currentColor"}
        strokeWidth={1}
        strokeDasharray={dashed ? "4 3" : undefined}
        vectorEffect="non-scaling-stroke"
      />
    </svg>
    </span>
  );
}

/** The tab's width: the name at about 0.54em a character plus shoulders and padding, from 46% up to the full width (then it wraps). */
const tabWidth = (chars: number) => `max(${TAB_MIN}%, min(calc(${Math.min(chars, 80)} * 0.54em + 44px), 100%))`;

/**
 * The folder's frame: the tab, then the back panel, the sheet and the cover
 * holding `children`. Shared by the folder and its skeleton, so loading never
 * shifts the grid.
 */
export function FolderFrame({
  index = 0,
  label,
  chars = 0,
  children,
}: {
  index?: number;
  label?: React.ReactNode;
  /** The name's length: the tab widens to fit it. */
  chars?: number;
  children?: React.ReactNode;
}) {
  const width = tabWidth(chars);
  return (
    <>
      {/* The cut tab on the back panel, with the name printed on it. */}
      <span
        className="relative z-[1] -mb-px flex min-h-[25px] text-sm"
        style={{ width, marginLeft: `calc((100% - ${width}) * ${tabOffset(index)})` }}
      >
        <Shoulder side="left" />
        <span className={cn(EDGE, "flex min-w-0 flex-1 border-t bg-paper-back py-[3px] pl-1 pr-0.5")}>{label}</span>
        <Shoulder side="right" />
      </span>
      <span className="relative flex flex-1 flex-col">
        {/* The back panel, a deeper stock behind the cover. */}
        <span aria-hidden="true" className={cn(EDGE, "absolute inset-0 rounded-[2px] border bg-paper-back")} />
        {/* The sheet inside, peeking out above the cover. */}
        <span
          aria-hidden="true"
          className={cn(styles.sheet, "absolute inset-x-3 bottom-3 top-1.5 rounded-[1px] border bg-paper-sheet")}
          style={{ ["--tilt" as string]: `${TILTS[wrap(index, TILTS.length)]}deg` }}
        />
        {/* The front cover. */}
        <span className={cn(EDGE, "relative z-10 mt-4 flex flex-1 flex-col rounded-[2px] border bg-paper-board p-5")}>{children}</span>
      </span>
    </>
  );
}

/** The name printed on the tab: the whole name, wrapping to a second line if it must. */
function TabName({ children }: { children: React.ReactNode }) {
  return (
    <span className="block min-w-0 break-words text-sm font-semibold leading-[18px] tracking-[-0.005em] text-ink [text-wrap:balance]">
      {children}
    </span>
  );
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

/** A whole folder is 11¾ × 9½ in: width : height 1.24. The cover takes what the tab leaves, and grows if its content needs more. */
const FRAME_BOX = "relative flex aspect-[1.24] flex-col";

/** A closed folder in the catalogue. The whole folder is one link. */
export function StartupFolder({ startup, href, index = 0, priority, logoSrc, className }: StartupFolderProps) {
  const link = href === undefined ? startupHref(startup.slug) : href;
  const name = startup.name.trim() || "Untitled startup";
  const sectors = startup.sectors.filter(isSector).map(sectorLabel);

  const body = (
    <FolderFrame index={index} chars={name.length} label={<TabName>{name}</TabName>}>
      <span className="flex items-start justify-between gap-3">
        <StartupMark id={startup.id} name={name} logoPath={startup.logo_path} src={logoSrc} size={FOLDER_MARK_SIZE} priority={priority} />
        {startup.raising === true && <RaisingLabel />}
      </span>
      <span className="mt-auto block pt-4">
        {startup.one_liner && (
          <span className="block break-words text-[15px] leading-[22px] text-ink-2 [text-wrap:pretty]">{startup.one_liner}</span>
        )}
        <span className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5">
          <StageTrack stage={startup.stage} label="Stage: " />
          {sectors.length > 0 && <span className="font-mono text-xs leading-4 text-ink-3">{sectors.join(", ")}</span>}
        </span>
      </span>
    </FolderFrame>
  );

  if (!link) {
    return <div className={cn(styles.folder, FRAME_BOX, className)}>{body}</div>;
  }

  return (
    <Link
      href={link}
      // The catalogue opens the dossier as an overlay; keep the page where it is.
      scroll={false}
      data-folder-link={startup.slug}
      className={cn(styles.folder, styles.live, FRAME_BOX, "rounded-[3px]", FOCUS, "focus-visible:outline-offset-4", className)}
    >
      {body}
    </Link>
  );
}

/** A folder while it loads: the same frame with rule bars. Decorative; the caller announces loading. */
export function StartupFolderSkeleton({ index = 0, className }: { index?: number; className?: string }) {
  const bar = ["62%", "80%", "54%", "70%", "86%"][wrap(index, 5)];
  return (
    <div aria-hidden="true" className={cn(styles.folder, FRAME_BOX, className)}>
      <FolderFrame index={index} chars={14} label={<span className="my-[3px] block h-3 rounded-[1px] bg-rule" style={{ width: bar }} />}>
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
 * An empty folder drawn in dashed rule lines: the catalogue's empty state. Its
 * cover is opaque paper, so the message and action printed on it never sit on
 * the background print.
 */
export function EmptyFolder({ children, className }: { children?: React.ReactNode; className?: string }) {
  const width = tabWidth(0);
  return (
    <div className={cn(FRAME_BOX, "w-full max-w-[22rem]", className)}>
      <span
        aria-hidden="true"
        className="relative z-[1] -mb-px flex min-h-[25px]"
        style={{ width, marginLeft: `calc((100% - ${width}) * ${tabOffset(0)})` }}
      >
        <Shoulder side="left" dashed />
        <span className="flex-1 border-t border-dashed border-rule-strong bg-paper" />
        <Shoulder side="right" dashed />
      </span>
      <span className="relative flex flex-1 flex-col">
        <span aria-hidden="true" className="absolute inset-0 rounded-[2px] border border-dashed border-rule-strong bg-paper" />
        <div className="relative z-10 mt-4 flex flex-1 flex-col justify-end rounded-[2px] border border-dashed border-rule-strong bg-paper p-5">
          {children}
        </div>
      </span>
    </div>
  );
}
