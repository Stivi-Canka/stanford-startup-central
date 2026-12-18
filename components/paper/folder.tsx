import Link from "next/link";
import { logoUrl } from "@/lib/logos";
import { isSector, sectorLabel, startupHref, type FolderStartup } from "@/lib/startups";
import { cn } from "@/lib/utils";
import { buttonClass } from "./button";
import styles from "./folder.module.css";
import { StartupMark } from "./mark";
import { HiringBadge, RaisingLabel, StageTrack } from "./marks";
import { RelativeTime } from "./relative-time";
import { Skeleton } from "./skeleton";
import { META } from "./tokens";

// The folder (DESIGN.md): a real letter folder lying closed, in paper stock.
// A back panel in a deeper stock carries the cut tab with the name printed on
// it, a white sheet peeks out above the shorter front cover, and the cover
// holds the mark with a halftone imprint, the one-liner, then the stage, the
// sectors and the date of the last change. Edges are hairlines in the rule
// colour with a soft paper shadow; they darken on hover, and turn ink on focus
// and press. Plain component (renders on server and client).
//
// The frame is two grid rows, the tab and the body. In the catalogue grid
// (FOLDER_GRID) those rows are subgrid rows shared across a grid row, so every
// cover starts on one line and a long name's taller tab hangs up from it.

/** The mark's side on a cover. */
export const FOLDER_MARK_SIZE = 72;
/** The tab's least width, as a share of the folder's. */
const TAB_MIN = 56;
/** px: each angled shoulder of the cut tab. */
const SHOULDER = 10;

/** Where the tab sits along the free space, by grid position: five offsets that don't line up with 2 or 3 columns. */
const TAB_OFFSETS = [0.03, 0.5, 0.22, 0.86, 0.36];
const wrap = (index: number, n: number) => ((Math.trunc(index) % n) + n) % n;
export const tabOffset = (index: number) => TAB_OFFSETS[wrap(index, TAB_OFFSETS.length)];
/** A small fixed tilt for the sheet, in degrees. */
const TILTS = [-0.5, 0.35, -0.25, 0.6, -0.6, 0.4];

/** The edge colour of every part: a hairline that darkens on hover and turns ink on focus (folder.module.css). */
const EDGE = styles.edge;

/** One angled shoulder of the cut tab: a filled triangle with its edge, stretched to the tab's height. */
function Shoulder({ side, dashed, filled }: { side: "left" | "right"; dashed?: boolean; filled?: boolean }) {
  const fill = side === "left" ? "0,100 10,0 10,100" : "0,0 10,100 0,100";
  const edge = side === "left" ? { x1: 0.5, y1: 100, x2: 10, y2: 0 } : { x1: 0, y1: 0, x2: 9.5, y2: 100 };
  return (
    <span aria-hidden="true" className="relative block shrink-0" style={{ width: SHOULDER }}>
      <svg
        viewBox="0 0 10 100"
        preserveAspectRatio="none"
        className={cn("absolute inset-0 block h-full w-full overflow-visible", !dashed && styles.shoulder)}
      >
        {(!dashed || filled) && <polygon points={fill} fill="var(--paper-back)" />}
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

/** The tab's width: generous estimate per character plus shoulders and padding, from 56% up to 100% (natural wrap, never truncated). */
const tabWidth = (chars: number) => `max(${TAB_MIN}%, min(calc(${Math.min(chars, 80)} * 0.62em + 48px), 100%))`;

/**
 * The folder's frame: the tab, then the back panel, the sheet and the cover
 * holding `children`. Shared by the folder and its skeleton, so loading never
 * shifts the grid.
 */
export function FolderFrame({
  index = 0,
  label,
  chars = 0,
  imprint,
  children,
}: {
  index?: number;
  label?: React.ReactNode;
  /** The name's length: the tab widens to fit it. */
  chars?: number;
  /** A decorative layer behind the cover's content. */
  imprint?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const width = tabWidth(chars);
  return (
    <>
      {/* The cut tab on the back panel, with the name printed on it. */}
      <span
        className="relative z-[1] -mb-px flex min-h-11 self-end text-[19px] sm:text-[20px]"
        style={{ width, marginLeft: `calc((100% - ${width}) * ${tabOffset(index)})` }}
      >
        <Shoulder side="left" />
        <span className={cn(EDGE, "flex min-w-0 flex-1 items-center border-t bg-paper-back px-2.5 py-2")}>{label}</span>
        <Shoulder side="right" />
      </span>
      <span className="relative flex flex-col">
        {/* The back panel, a deeper stock behind the cover. */}
        <span aria-hidden="true" className={cn(EDGE, styles.back, "absolute inset-0 rounded-paper border bg-paper-back")} />
        {/* The sheet inside, peeking out above the cover. */}
        <span
          aria-hidden="true"
          className={cn(styles.sheet, "absolute inset-x-3 bottom-3 top-1.5 rounded-[1px] border bg-paper-sheet")}
          style={{ ["--tilt" as string]: `${TILTS[wrap(index, TILTS.length)]}deg` }}
        />
        {/* The front cover (a stacking context, so the imprint stays behind its content). */}
        <span className={cn(EDGE, "relative z-10 mt-6 flex flex-1 flex-col rounded-paper border bg-paper-board p-5")}>
          {imprint}
          {children}
        </span>
      </span>
    </>
  );
}

const TAB_NAME =
  "block min-w-0 break-words font-sans text-[19px] font-bold leading-6 tracking-[-0.02em] text-ink [text-wrap:balance] sm:text-[20px]";

/** The name printed on the tab: the whole name, wrapping to a second line if it must. A heading in lists of folders. */
function TabName({ as: Tag = "h2", children }: { as?: "h2" | "h3" | "span"; children: React.ReactNode }) {
  return <Tag className={TAB_NAME}>{children}</Tag>;
}

export type StartupFolderProps = {
  startup: FolderStartup;
  /** Where it leads (default: the dossier, which the catalogue opens as an overlay). null: not a link (previews). */
  href?: string | null;
  /** Position in the grid: varies the tab's offset and the sheet's tilt. */
  index?: number;
  /** Load the logo first (the first row). */
  preload?: boolean;
  /** The name's element: an h2 in a list of folders (default); "h3" under a section heading, "span" in a preview. */
  nameAs?: "h2" | "h3" | "span";
  /** A logo URL to show instead of the stored one (the editor's preview of a new upload). */
  logoSrc?: string | null;
  className?: string;
};

/**
 * A folder is as tall as its content, which flows from the top; folders in a
 * grid row share the row's height. Two rows, the tab and the body (FOLDER_GRID
 * turns them into subgrid rows, so tabs and covers line up across a row).
 */
const FRAME_BOX = "relative grid h-full grid-rows-[auto_1fr]";
/** On a link: only the folder itself takes clicks and hover, not the free space above a shorter tab in a subgrid row. The focus ring (styles.ring) is drawn round the body for the same reason. */
const HIT_FOLDER_ONLY = "pointer-events-none [&>*]:pointer-events-auto";

/** A closed folder in the catalogue. The whole folder is one link. */
export function StartupFolder({
  startup,
  href,
  index = 0,
  preload,
  nameAs,
  logoSrc,
  className,
}: StartupFolderProps) {
  const link = href === undefined ? startupHref(startup.slug) : href;
  const name = startup.name.trim() || "Untitled startup";
  const sectors = startup.sectors.filter(isSector).map(sectorLabel);
  const updatedAt = startup.updated_at;

  const mark = { id: startup.id, name, logoPath: startup.logo_path, src: logoSrc, size: FOLDER_MARK_SIZE };
  const hasLogo = Boolean(logoSrc ?? logoUrl(startup.logo_path));
  const body = (
    <FolderFrame
      index={index}
      chars={name.length}
      label={<TabName as={nameAs}>{name}</TabName>}
      imprint={
        <span className={cn(styles.imprint, hasLogo && styles.imprintScreened)} aria-hidden="true">
          <StartupMark {...mark} decorative className={styles.printedMark} />
        </span>
      }
    >
      <StartupMark {...mark} decorative preload={preload} />
      {startup.one_liner && (
        <span className="mt-5 block break-words text-base leading-6 text-ink [text-wrap:pretty]">
          {startup.one_liner}
        </span>
      )}
      {(startup.stage || sectors.length > 0 || updatedAt || startup.raising || startup.hiring) && (
        <span className="mt-auto block pt-5">
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-rule pt-3">
            <StageTrack stage={startup.stage} label="Stage: " className="[&>span:first-child>span]:w-3" />
            {sectors.length > 0 && <span className={cn(META, "min-w-0")}>{sectors.join(", ")}</span>}
          </span>
          {/* Always a second line, the date and then the tags, so every folder in a row ends on the same two lines. */}
          <span className="mt-1.5 flex min-h-[22px] flex-wrap items-center gap-x-2 gap-y-1">
            {updatedAt && (
              <span className={META}>
                <RelativeTime date={updatedAt} prefix="Updated" />
              </span>
            )}
            {(startup.hiring || startup.raising === true) && (
              <span className="ml-auto inline-flex items-center gap-1.5">
                {startup.hiring && <HiringBadge />}
                {startup.raising === true && <RaisingLabel />}
              </span>
            )}
          </span>
        </span>
      )}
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
      className={cn(styles.folder, styles.live, styles.ring, FRAME_BOX, HIT_FOLDER_ONLY, className)}
    >
      {body}
    </Link>
  );
}

/** A folder while it loads: the same frame with halftone dot-matrix bars. Decorative; caller announces loading. */
export function StartupFolderSkeleton({ index = 0, className }: { index?: number; className?: string }) {
  const bar = ["62%", "80%", "54%", "70%", "86%"][wrap(index, 5)];
  return (
    <div aria-hidden="true" className={cn(styles.folder, FRAME_BOX, className)}>
      <FolderFrame
        index={index}
        chars={14}
        label={<Skeleton tone="strong" className="my-1 h-3" style={{ width: bar }} />}
      >
        <span className="flex items-start justify-between gap-3">
          <Skeleton
            radius="paper"
            tone="strong"
            style={{ width: FOLDER_MARK_SIZE, height: FOLDER_MARK_SIZE }}
          />
        </span>
        <span className="mt-5 block space-y-2.5">
          <Skeleton className="h-3.5 w-full" />
          <Skeleton className="h-3.5 w-4/5" />
        </span>
        <span className="mt-auto block pt-5">
          <span className="flex h-[33px] items-center gap-4 border-t border-rule pt-3">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-3 w-24" />
          </span>
          <span className="mt-1.5 flex min-h-[22px] items-center">
            <Skeleton className="h-2.5 w-28" />
          </span>
        </span>
      </FolderFrame>
    </div>
  );
}

/** A small dashed folder sits above the message without reserving a grid cell. */
export function EmptyFolder() {
  return (
    <div aria-hidden="true" className="mb-5 w-20">
      <div className="relative z-[1] -mb-px ml-1 flex h-2 w-12">
        <Shoulder side="left" dashed />
        <span className="flex-1 border-t border-dashed border-rule-strong bg-paper" />
        <Shoulder side="right" dashed />
      </div>
      <div className="rounded-paper border border-dashed border-rule-strong bg-paper-back pt-2">
        <div className="h-10 border-t border-dashed border-rule-strong bg-paper-board" />
      </div>
    </div>
  );
}

/** The invite tab's width: room for "Your startup", from 56% up to 100%. */
const INVITE_TAB = "min(100%, max(56%, 12rem))";

/**
 * An open slot in the grid while the catalogue is sparse: a dashed folder with
 * a "Your startup" tab, one line and a button-styled label. Like every folder,
 * the whole folder is one link. Presentational; the caller decides when to
 * show it and where `href` leads. `index` is its grid position (tab offset).
 */
export function InviteFolder({
  href,
  label,
  index = 0,
  className,
}: {
  href: string;
  label: string;
  index?: number;
  className?: string;
}) {
  const dashed =
    "border-dashed border-rule-strong transition-colors duration-120 ease-out group-hover:border-field group-focus-visible:border-ink group-active:border-ink";
  return (
    <Link
      href={href}
      // The folder's lines would all be read as the link's name; the action is the name.
      aria-label={label}
      className={cn(styles.ring, FRAME_BOX, HIT_FOLDER_ONLY, "group", className)}
    >
      <span
        className="relative z-[1] -mb-px flex min-h-11 self-end"
        style={{ width: INVITE_TAB, marginLeft: `calc((100% - ${INVITE_TAB}) * ${tabOffset(index)})` }}
      >
        <Shoulder side="left" dashed filled />
        <span className={cn(dashed, "flex min-w-0 flex-1 items-center border-t bg-paper-back px-2.5 py-2")}>
          <span className={cn(TAB_NAME, "font-semibold text-ink-2")}>Your startup</span>
        </span>
        <Shoulder side="right" dashed filled />
      </span>
      <span className="relative flex flex-col">
        <span aria-hidden="true" className={cn(dashed, "absolute inset-0 rounded-paper border bg-paper-back")} />
        <span className={cn(dashed, "relative mt-6 flex flex-1 flex-col items-start gap-4 rounded-paper border bg-paper-board p-5")}>
          <span className="block text-base leading-6 text-ink-2 [text-wrap:pretty]">Post updates for students and investors.</span>
          <span
            className={buttonClass({
              variant: "secondary",
              size: "sm",
              className: "mt-auto group-hover:bg-ink/[0.05] group-active:bg-ink/[0.10]",
            })}
          >
            {label}
          </span>
        </span>
      </span>
    </Link>
  );
}
