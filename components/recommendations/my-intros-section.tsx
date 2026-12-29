import { MyIntros } from "@/components/intro/my-intros";
import { loadMyIntros } from "@/components/intro/my-intros-data";
import { LoadFailed } from "@/components/paper/load-failed";
import { H3 } from "@/components/paper/tokens";

// The viewer's M4 intro requests (investors) or interest (students), shown on
// Discover and Opportunities only when there is something to show. Reads the
// session: render inside <Suspense>.

export async function MyIntrosSection({
  viewerId,
  title,
}: {
  viewerId: string;
  title: string;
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
        <LoadFailed className="mt-2">Couldn&apos;t load {title.toLowerCase()}.</LoadFailed>
      ) : (
        <div className="mt-3">
          <MyIntros intros={result.intros} />
        </div>
      )}
    </section>
  );
}
