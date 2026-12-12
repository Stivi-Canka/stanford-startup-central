import { Button } from "./button";
import { cn } from "@/lib/utils";

/** Persistent forms announce the result next to the submit button, once. */
export function SaveRow({
  label,
  pending,
  success,
  error,
  className,
}: {
  label: string;
  pending: boolean;
  success?: string | null;
  error?: string | null;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-center gap-x-4 gap-y-2", className)}>
      <Button type="submit" loading={pending} loadingLabel="Saving…">
        {label}
      </Button>
      <p aria-live="polite" className={cn("text-sm leading-5 empty:sr-only", error ? "text-danger" : "text-ok")}>
        {!pending && (error || success)}
      </p>
    </div>
  );
}
