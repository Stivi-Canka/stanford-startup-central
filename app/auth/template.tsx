import { SheetContent } from "@/components/paper/sheet";

// A new instance for every page in this segment, so moving between its pages
// cross-fades the sheet's content (DESIGN.md §10) while the paper, the sky and
// the header stay put.
export default function Template({ children }: { children: React.ReactNode }) {
  return <SheetContent>{children}</SheetContent>;
}
