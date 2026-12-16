"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { INPUT } from "@/components/paper/field";
import { cn } from "@/lib/utils";

/**
 * Paper password input (DESIGN.md §6.3) with a quiet show/hide icon button
 * inside its right edge. Passes `id`, `name`, `autoComplete`, and aria props
 * directly to `<input>`.
 */
export function PasswordInput({
  id,
  // Kept for backwards compatibility; stripped so it does not reach <input>.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  variant,
  className,
  disabled,
  ...props
}: Omit<React.ComponentProps<"input">, "type"> & { id: string; variant?: "sky" | "app" }) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;

  return (
    <div className="relative">
      <input
        {...props}
        id={id}
        disabled={disabled}
        type={visible ? "text" : "password"}
        className={cn(INPUT, "pr-12", className)}
      />
      <button
        type="button"
        disabled={disabled}
        onClick={() => setVisible((v) => !v)}
        aria-controls={id}
        aria-pressed={visible}
        title={visible ? "Hide password" : "Show password"}
        className={cn(
          "absolute right-1 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-control text-ink-2 transition-colors duration-120 ease-out hover:bg-paper-wash hover:text-ink active:bg-paper-back disabled:pointer-events-none disabled:text-ink-3",
          "focus-visible:[outline-style:solid] focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-gold-ink",
          "[@media(pointer:coarse)]:right-0 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11",
        )}
      >
        <Icon aria-hidden="true" className="size-4" strokeWidth={1.5} />
        <span className="sr-only">{visible ? "Hide password" : "Show password"}</span>
      </button>
    </div>
  );
}
