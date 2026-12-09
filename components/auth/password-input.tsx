"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { INPUT } from "@/components/paper/field";
import { cn } from "@/lib/utils";

/**
 * A paper password field (DESIGN.md §6.4) with a quiet show/hide icon button
 * inside its right edge. Pass `id`, `name`, `autoComplete` and the aria props
 * as for any input. `variant` is kept for callers from before the Print; both
 * values draw the same paper field.
 */
export function PasswordInput({
  id,
  // Taken out so it doesn't reach the <input>.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  variant,
  className,
  ...props
}: Omit<React.ComponentProps<"input">, "type"> & { id: string; variant?: "sky" | "app" }) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;

  return (
    <div className="relative">
      <input {...props} id={id} type={visible ? "text" : "password"} className={cn(INPUT, "pr-12", className)} />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-controls={id}
        aria-pressed={visible}
        className={cn(
          "absolute right-1 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-[4px] text-ink-2 transition-colors duration-120 ease-out hover:bg-paper-wash hover:text-ink",
          "focus-visible:[outline-style:solid] focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-gold-ink",
          "[@media(pointer:coarse)]:right-0 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11",
        )}
      >
        <Icon aria-hidden="true" className="h-[18px] w-[18px]" strokeWidth={1.5} />
        <span className="sr-only">Show password</span>
      </button>
    </div>
  );
}
