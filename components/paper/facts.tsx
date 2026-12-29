import { cn } from "@/lib/utils";

/**
 * Short facts on one quiet line ("Intern · Engineering"), in the caller's type
 * style. Lines break only between facts, and no line starts with a dot: each
 * dot sits in its fact's left gutter, and the row clips that gutter at its left
 * edge, where a wrapped line begins. Screen readers hear a comma instead.
 */
export function Facts({ items, className }: { items: readonly string[]; className?: string }) {
  if (items.length === 0) return null;
  return (
    <p className={cn("overflow-x-clip", className)}>
      <span className="-ml-[2.5ch] flex flex-wrap">
        {items.map((item, i) => (
          <span key={`${i}-${item}`} className="relative whitespace-nowrap pl-[2.5ch]">
            <span aria-hidden="true" className="absolute left-0 w-[2.5ch] text-center">
              ·
            </span>
            {i > 0 && <span className="sr-only">, </span>}
            {item}
          </span>
        ))}
      </span>
    </p>
  );
}
