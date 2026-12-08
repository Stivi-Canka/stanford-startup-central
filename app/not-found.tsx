import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/page-shell";
import { SKY_CARD, SKY_LINK } from "@/components/page-sky/styles";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// The site's 404, for unmatched URLs and notFound() anywhere without a closer
// not-found file. It sits on the page sky like the auth pages (DESIGN.md §1.6).
// Next.js adds <meta name="robots" content="noindex"> to it.

export const metadata: Metadata = {
  title: "Page not found",
  description: "There's no page at this address on Stanford Startup Central.",
};

const PITCH = 8;
const COLS = 10;
const ROWS = 7;    // row 0 is the tab
const TAB = 4;

const inFolder = (i: number, j: number) =>
  j === 0 ? i >= 0 && i < TAB : j > 0 && j < ROWS && i >= 0 && i < COLS;

/** An empty folder drawn in dots: only its outline, nothing filed inside. */
function EmptyFolder() {
  const dots: { x: number; y: number }[] = [];
  for (let j = 0; j < ROWS; j++) {
    for (let i = 0; i < COLS; i++) {
      if (!inFolder(i, j)) continue;
      const edge = !inFolder(i - 1, j) || !inFolder(i + 1, j) || !inFolder(i, j - 1) || !inFolder(i, j + 1);
      if (edge) dots.push({ x: PITCH / 2 + i * PITCH, y: PITCH / 2 + j * PITCH });
    }
  }
  return (
    <svg
      aria-hidden="true"
      width={COLS * PITCH}
      height={ROWS * PITCH}
      viewBox={`0 0 ${COLS * PITCH} ${ROWS * PITCH}`}
      className="block"
    >
      {dots.map((d) => (
        <circle key={`${d.x},${d.y}`} cx={d.x} cy={d.y} r={2} className="fill-site-sand/80" />
      ))}
    </svg>
  );
}

const FOCUS = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200 focus-visible:ring-0";

export default function NotFound() {
  return (
    <PageShell>
      <main className="flex flex-1 items-center justify-center px-5 py-16 sm:px-8">
        <div className={cn(SKY_CARD, "w-full max-w-md p-8 sm:p-10")}>
          <EmptyFolder />
          <h1 className="mt-8 text-3xl font-semibold leading-[1.1] tracking-tight">Page not found</h1>
          <p className="mt-3 leading-relaxed text-zinc-300">
            There&apos;s nothing at this address. The link may be mistyped, or the page may have moved.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Button asChild className={cn("h-11 px-5 text-sm", FOCUS)}>
              <Link href="/startups">Browse startups</Link>
            </Button>
            <Link href="/" className={cn(SKY_LINK, "inline-flex min-h-11 items-center rounded-sm text-sm")}>
              Home
            </Link>
          </div>
        </div>
      </main>
    </PageShell>
  );
}
