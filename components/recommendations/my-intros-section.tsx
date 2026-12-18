import { MyIntros } from "@/components/intro/my-intros";
import { loadMyIntros } from "@/components/intro/my-intros-data";
import { H3, LINK, SMALL } from "@/components/paper/tokens";
import { cn } from "@/lib/utils";

// The viewer's M4 intro requests (investors) or interest (students), shown on
// Discover and Opportunities only when there is something to show. Reads the
// session: render inside <Suspense>.

export async function MyIntrosSection({
  viewerId,
  title,
  retryHref,
}: {
  viewerId: string;
  title: string;
  retryHref: string;
}) {
  const result = await loadMyIntros(viewerId);
  if (result.status !== "error" && result.intros.length === 0) return null;
  return (
    <section aria-labelledby="my-intros-title">
      <h2 id="my-intros-title" className={H3}>
        {title}
      </h2>
      {result.status === "error" ? (
        // A secondary list fails quietly, like the event applications beside it.
        // A plain <a>, so Try again is a real page load.
        <p role="alert" className={cn(SMALL, "mt-2 text-ink-2")}>
          Couldn&apos;t load {title.toLowerCase()}.{" "}
          <a href={retryHref} className={LINK}>
            Try again
          </a>
        </p>
      ) : (
        <div className="mt-3">
          <MyIntros intros={result.intros} />
        </div>
      )}
    </section>
  );
}
