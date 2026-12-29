import { buttonClass } from "@/components/paper/button";
import { EmptyState } from "@/components/paper/empty";

/** An admin query failed: what didn't load, and a full reload of the same view (an empty href keeps its filters). */
export function AdminLoadError({ title }: { title: string }) {
  return (
    <div role="alert">
      <EmptyState
        art="none"
        title={title}
        message="Check your connection, then try again."
        action={
          <a href="" className={buttonClass({ variant: "secondary", size: "sm" })}>
            Try again
          </a>
        }
      />
    </div>
  );
}
