import { LoadError } from "@/components/dashboard/investor/states";
import { MyIntros } from "@/components/intro/my-intros";
import { loadMyIntros } from "@/components/intro/my-intros-data";
import { H3 } from "@/components/paper/tokens";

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
  if (result.status === "error") {
    return <LoadError message={`Couldn't load ${title.toLowerCase()}.`} retryHref={retryHref} />;
  }
  if (result.intros.length === 0) return null;
  return (
    <section aria-labelledby="my-intros-title">
      <h2 id="my-intros-title" className={H3}>
        {title}
      </h2>
      <div className="mt-4">
        <MyIntros intros={result.intros} />
      </div>
    </section>
  );
}
