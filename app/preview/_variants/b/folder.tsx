"use client";

import { sectorText } from "@/app/preview/_shared/use-catalogue";
import type { SampleStartup } from "@/app/preview/_shared/sample";
import { cn } from "@/lib/utils";
import styles from "./folder.module.css";
import { EmblemPrint, LabelStrip, RaisingStamp, StageMeter } from "./marks";
import { FOCUS_DARK, MONO, PRESSBOARD, sheetTilt, tabOffset } from "./tokens";

// TEMPORARY (design-pass preview, direction B). A closed folder in the
// archive: navy pressboard, wider than tall. The back panel and its tab are
// one piece (one clip-path silhouette, the tab with sloped shoulders), placed
// along the top by grid position. A paper sheet peeks 10px above the shorter
// front cover. The cover carries the emblem printed large, the one-liner, a
// meta line and, when raising, a gold stamp. The name is on the tab's label.

const TAB_W = 52; // % of the folder's width
const TAB_H = 26; // px: the back's body starts here
const SHEET_TOP = 30; // px
const COVER_TOP = 40; // px: so 10px of sheet shows

/** The back panel's outline, tab included: sloped shoulders and slightly cut corners. */
function backClip(offset: number) {
  const x = offset * (100 - TAB_W);
  const end = x + TAB_W;
  const t = `${TAB_H}px`;
  return `polygon(0 ${TAB_H + 3}px, 3px ${t}, calc(${x}% + 4px) ${t}, calc(${x}% + 14px) 3px, calc(${x}% + 17px) 0, calc(${end}% - 17px) 0, calc(${end}% - 14px) 3px, calc(${end}% - 4px) ${t}, calc(100% - 3px) ${t}, 100% ${TAB_H + 3}px, 100% 100%, 0 100%)`;
}

export function ArchiveFolder({
  startup,
  index,
  onOpen,
}: {
  startup: SampleStartup;
  index: number;
  onOpen: (id: string) => void;
}) {
  const offset = tabOffset(index);
  const x = offset * (100 - TAB_W);
  const descId = `b-folder-${startup.slug}-desc`;

  return (
    <a
      href="#dossier"
      aria-label={startup.name}
      aria-describedby={descId}
      onClick={(event) => {
        event.preventDefault();
        onOpen(startup.id);
      }}
      className={cn(styles.folder, "relative block rounded-[4px]", FOCUS_DARK, "focus-visible:outline-offset-4")}
      style={{ paddingTop: COVER_TOP, ["--tilt" as string]: `${sheetTilt(index)}deg` }}
    >
      {/* The back panel with its tab, one silhouette. */}
      <span
        aria-hidden="true"
        className="absolute inset-0 rounded-[4px] bg-[#151b2b]"
        style={{ clipPath: backClip(offset), ...PRESSBOARD, backgroundColor: "#151b2b" }}
      />
      {/* A faint lit edge along the tab's top. */}
      <span
        aria-hidden="true"
        className="absolute top-0 h-px bg-white/10"
        style={{ left: `calc(${x}% + 17px)`, width: `calc(${TAB_W}% - 34px)` }}
      />
      {/* The name on the tab's label. */}
      <span
        aria-hidden="true"
        className="absolute top-1 flex"
        style={{ left: `calc(${x}% + 20px)`, width: `calc(${TAB_W}% - 40px)` }}
      >
        <LabelStrip className={cn(styles.label, "max-w-full")}>{startup.name}</LabelStrip>
      </span>

      {/* The sheet inside, peeking out above the cover. */}
      <span
        aria-hidden="true"
        className={cn(styles.sheet, "absolute inset-x-3.5 bottom-3 rounded-t-[2px] bg-[#e6dcc6] shadow-[inset_0_-1px_0_#d6cab0]")}
        style={{ top: SHEET_TOP }}
      >
        {/* Two lines of typing just showing at the top. */}
        <span className="absolute left-[8%] top-[4px] h-px w-[46%] bg-[#1a1c22]/25" />
        <span className="absolute left-[8%] top-[7px] h-px w-[30%] bg-[#1a1c22]/15" />
      </span>

      {/* The front cover, shorter than the back. */}
      <span
        className="relative z-10 flex aspect-[3/2] flex-col rounded-[4px] bg-[#1c2438] p-5 shadow-[inset_0_1px_0_rgb(255_255_255/0.09),0_-1px_0_rgb(0_0_0/0.4)]"
        style={PRESSBOARD}
      >
        <span className="flex items-start justify-between gap-3">
          <EmblemPrint id={startup.id} size={104} className="-ml-1 -mt-1 lg:h-24 lg:w-24" />
          {startup.raising === true && <RaisingStamp className="mr-0.5 mt-1" />}
        </span>
        <span id={descId} className="mt-auto block pt-3">
          <span className="line-clamp-2 min-h-[44px] break-words text-[15px] leading-[22px] text-[#c9c3b6]">
            {startup.one_liner}
          </span>
          {startup.raising === true && <span className="sr-only">Raising. </span>}
          <span className={cn(MONO, "mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#9aa1b2]")}>
            <StageMeter stage={startup.stage} />
            {startup.sectors.length > 0 && <span>{sectorText(startup.sectors)}</span>}
            {startup.location && <span>{startup.location}</span>}
          </span>
        </span>
      </span>
    </a>
  );
}
