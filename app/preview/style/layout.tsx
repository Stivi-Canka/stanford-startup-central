import { PrintBackground } from "@/components/paper/background";
import { PAPER_FONT_ROLES, PAPER_FONT_VARS } from "@/lib/fonts";
import { cn } from "@/lib/utils";

// TEMPORARY (design-v2): the style tile's page frame: the Print's faces and
// paper over the preview's dark frame, with the print behind.

export default function StyleTileLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={cn(PAPER_FONT_VARS, PAPER_FONT_ROLES, "relative isolate min-h-svh bg-paper text-ink antialiased [color-scheme:light]")}>
      <PrintBackground />
      {children}
    </div>
  );
}
