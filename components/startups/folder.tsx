import Link from "next/link";
import { RaisingLabel, StageTrack } from "@/components/archive/marks";
import { FOCUS_DARK, MONO, PRESSBOARD } from "@/components/archive/tokens";
import { StartupEmblem } from "@/components/startups/emblem";
import { isSector, sectorLabel, startupHref, type FolderStartup } from "@/lib/startups";
import { cn } from "@/lib/utils";
import styles from "./folder.module.css";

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

/** The tab's width, as a share of the folder's. */
const TAB_W = 52;
/** px: the back panel's body starts under the tab. */
const TAB_H = 26;
/** px: the sheet inside starts here and 10px of it shows above the cover. */
const SHEET_TOP = 30;
const COVER_TOP = 40;
/** The logo or emblem's side on a folder cover, in px. */
export const FOLDER_EMBLEM_SIZE = 76;

/**
 * Where the tab sits along the top, by grid position: five offsets that don't
 * line up with two or three columns, so the grid reads like a drawer of files.
 */
const TAB_OFFSETS = [0, 0.44, 0.18, 0.72, 0.32];
export const tabOffset = (index: number) => TAB_OFFSETS[((Math.trunc(index) % 5) + 5) % 5];

/** A small, fixed tilt for the sheet inside, in degrees. */
const TILTS = [-0.5, 0.35, -0.3, 0.65, -0.7, 0.45];
const sheetTilt = (index: number) => TILTS[((Math.trunc(index) % 6) + 6) % 6];

/** The back panel's outline, tab included: sloped shoulders and slightly cut corners. */
function backClip(offset: number) {
  const x = offset * (100 - TAB_W);
  const end = x + TAB_W;
  const t = `${TAB_H}px`;
  return `polygon(0 ${TAB_H + 3}px, 3px ${t}, calc(${x}% + 4px) ${t}, calc(${x}% + 14px) 3px, calc(${x}% + 17px) 0, calc(${end}% - 17px) 0, calc(${end}% - 14px) 3px, calc(${end}% - 4px) ${t}, calc(100% - 3px) ${t}, 100% ${TAB_H + 3}px, 100% 100%, 0 100%)`;
}

/**
 * A folder's frame: the back panel and its tab in one silhouette, the name
 * on a stone label on the tab, a paper sheet peeking out above the shorter
 * front cover, and the cover holding `children`. Shared with the skeleton,
 * so loading never shifts the grid.
 */
export function FolderFrame({
  index,
  label,
  children,
}: {
  index: number;
  label: React.ReactNode;
  children: React.ReactNode;
}) {
  const offset = tabOffset(index);
  const x = offset * (100 - TAB_W);
  return (
    <>
      <span
        aria-hidden="true"
        className="absolute inset-0 rounded-[4px]"
        style={{ clipPath: backClip(offset), ...PRESSBOARD, backgroundColor: "#151b2b" }}
      />
      <span
        aria-hidden="true"
        className="absolute top-0 h-px bg-white/10"
        style={{ left: `calc(${x}% + 17px)`, width: `calc(${TAB_W}% - 34px)` }}
      />
      <span className="absolute top-1 flex" style={{ left: `calc(${x}% + 20px)`, width: `calc(${TAB_W}% - 40px)` }}>
        {label}
      </span>
      <span
        aria-hidden="true"
        className={cn(styles.sheet, "absolute inset-x-3.5 bottom-3 rounded-t-[2px] bg-[#e6dcc6] shadow-[inset_0_-1px_0_#d6cab0]")}
        style={{ top: SHEET_TOP, ["--tilt" as string]: `${sheetTilt(index)}deg` }}
      >
        <span className="absolute left-[8%] top-[4px] h-px w-[46%] bg-[#1a1c22]/25" />
        <span className="absolute left-[8%] top-[7px] h-px w-[30%] bg-[#1a1c22]/15" />
      </span>
      <span
        className="relative z-10 flex aspect-[3/2] min-h-[13.5rem] flex-col rounded-[4px] bg-[#1c2438] p-5 shadow-[inset_0_1px_0_rgb(255_255_255/0.09),0_-1px_0_rgb(0_0_0/0.4),0_2px_8px_rgb(0_0_0/0.25)]"
        style={PRESSBOARD}
      >
        {children}
      </span>
    </>
  );
}

/** The stone label on a folder's tab. */
export function TabLabel({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        styles.label,
        "inline-flex min-w-0 max-w-full items-center rounded-[2px] bg-[#efe6d2] px-2 text-[13px] font-semibold leading-[18px] tracking-tight text-[#1a1c22] shadow-[0_1px_0_rgb(0_0_0/0.45),inset_0_-1px_0_rgb(26_28_34/0.08)]",
        className,
      )}
    >
      <span className="min-w-0 truncate">{children}</span>
    </span>
  );
}

/**
 * A closed folder in the catalogue: navy pressboard, the name on the tab's
 * label, the logo or emblem, the one-liner (two lines), the stage track and
 * sectors, and the gold Raising label when it's raising. As a link, hover and
 * focus slide the sheet inside up a little (folder.module.css).
 */
export function StartupFolder({ startup, href, index = 0, priority, className }: StartupFolderProps) {
  const link = href === undefined ? startupHref(startup.slug) : href;
  const name = startup.name.trim() || "Untitled startup";
  const sectors = startup.sectors.filter(isSector);

  const body = (
    <FolderFrame index={index} label={<TabLabel>{name}</TabLabel>}>
      <span className="flex items-start justify-between gap-3">
        <span aria-hidden="true" className="shrink-0" style={{ width: FOLDER_EMBLEM_SIZE, height: FOLDER_EMBLEM_SIZE }}>
          <StartupEmblem id={startup.id} name={name} logoPath={startup.logo_path} size={FOLDER_EMBLEM_SIZE} priority={priority} />
        </span>
        {startup.raising === true && <RaisingLabel className="mt-0.5" />}
      </span>
      <span className="mt-auto block pt-3">
        <span className="line-clamp-2 min-h-[44px] break-words text-[15px] leading-[22px] text-[#c9c3b6]">{startup.one_liner}</span>
        <span className={cn(MONO, "mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#9aa1b2]")}>
          <StageTrack stage={startup.stage} label="Stage: " />
          {sectors.length > 0 && <span>{sectors.map(sectorLabel).join(" · ")}</span>}
        </span>
      </span>
    </FolderFrame>
  );

  if (!link) {
    return (
      <div className={cn("relative block", className)} style={{ paddingTop: COVER_TOP }}>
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
      className={cn(styles.folder, "relative block rounded-[4px]", FOCUS_DARK, "focus-visible:outline-offset-4", className)}
      style={{ paddingTop: COVER_TOP }}
    >
      {body}
    </Link>
  );
}

/** A closed folder while it loads, in the same frame. Decorative; the caller announces loading. */
export function StartupFolderSkeleton({ index = 0, className }: { index?: number; className?: string }) {
  const tabWidth = ["62%", "80%", "54%", "70%", "86%"][index % 5];
  return (
    <div aria-hidden="true" className={cn("relative block", className)} style={{ paddingTop: COVER_TOP }}>
      <FolderFrame index={index} label={<span className="block h-[18px] rounded-[2px] bg-[#efe6d2]/50" style={{ width: tabWidth }} />}>
        <span className="block rounded-md bg-white/[0.05]" style={{ width: FOLDER_EMBLEM_SIZE, height: FOLDER_EMBLEM_SIZE }} />
        <span className="mt-auto block pt-3">
          <span className="block h-3 w-full rounded-sm bg-white/[0.06]" />
          <span className="mt-2.5 block h-3 w-4/5 rounded-sm bg-white/[0.06]" />
          <span className="mt-4 block h-2.5 w-1/3 rounded-sm bg-white/[0.06]" />
        </span>
      </FolderFrame>
    </div>
  );
}
