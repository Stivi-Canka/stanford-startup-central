import { cn } from "@/lib/utils";
import { LabelStrip } from "./marks";
import { PRESSBOARD } from "./tokens";

// TEMPORARY (design-pass preview, direction B). A folder opened flat: the
// inside of the front cover on the left, the back on the right with its tab
// (and the name's label) above it and the paper sheet lying on it. On phones
// the sheet comes first and the cover's inside follows below it. Used by the
// open dossier and by the founder's dashboard (their own dossier, editable).

export function FolderSpread({
  label,
  tabNote,
  cover,
  sheet,
  className,
}: {
  /** The name on the tab's label strip. */
  label: string;
  /** Optional small text beside the label, e.g. "Editing". */
  tabNote?: React.ReactNode;
  /** The inside of the front cover (dark pressboard). */
  cover: React.ReactNode;
  /** What's on the paper sheet. */
  sheet: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      {/* The back's tab, cut into its shape: same pressboard, no seam. */}
      <div className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div aria-hidden="true" className="max-lg:hidden" />
        <div className="relative h-8">
          <div
            aria-hidden="true"
            className="absolute bottom-0 left-[5%] h-8 w-[min(62%,24rem)] bg-[#151b2b]"
            style={{
              clipPath: "polygon(0 100%, 12px 3px, 15px 0, calc(100% - 15px) 0, calc(100% - 12px) 3px, 100% 100%)",
              ...PRESSBOARD,
              backgroundColor: "#151b2b",
            }}
          />
          <div
            className="absolute bottom-[7px] flex items-center gap-2"
            style={{ left: "calc(5% + 22px)", width: "calc(min(62%, 24rem) - 44px)" }}
          >
            <LabelStrip className="max-w-full">{label}</LabelStrip>
            {tabNote}
          </div>
        </div>
      </div>

      <div className="grid overflow-hidden rounded-[4px] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:rounded-tl-[4px]">
        <div
          className="order-2 border-t border-black/50 bg-[#182033] p-6 shadow-[inset_0_1px_0_rgb(255_255_255/0.05)] sm:p-8 lg:order-1 lg:border-r lg:border-t-0"
          style={{ ...PRESSBOARD, backgroundColor: "#182033" }}
        >
          {cover}
        </div>
        <div
          className="order-1 bg-[#151b2b] p-2.5 shadow-[inset_10px_0_14px_-12px_rgb(0_0_0/0.7)] sm:p-4 lg:order-2"
          style={{ ...PRESSBOARD, backgroundColor: "#151b2b" }}
        >
          <div className={cn("rounded-[2px] bg-[#e6dcc6] text-[#1a1c22] shadow-[0_1px_0_#d6cab0,0_2px_6px_rgb(0_0_0/0.35)]")}>{sheet}</div>
        </div>
      </div>
    </div>
  );
}
