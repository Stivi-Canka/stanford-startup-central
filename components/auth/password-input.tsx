"use client";

import { useState } from "react";
import { APP_FOCUS, APP_INPUT_LINE } from "@/components/app/ui";
import { AUTH_FIELD, AUTH_FOCUS } from "@/components/auth/styles";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/**
 * A password field with a Show / Hide button, on the sky cards ("sky") or in
 * the dashboard ("app"). Pass `id`, `name`, `autoComplete` and the aria props
 * as for any input.
 */
export function PasswordInput({
  id,
  variant = "sky",
  className,
  ...props
}: Omit<React.ComponentProps<"input">, "type"> & { id: string; variant?: "sky" | "app" }) {
  const [visible, setVisible] = useState(false);
  const field = cn("pr-16", className);

  return (
    <div className="relative">
      {variant === "sky" ? (
        <Input {...props} id={id} type={visible ? "text" : "password"} className={cn(AUTH_FIELD, field)} />
      ) : (
        <input {...props} id={id} type={visible ? "text" : "password"} className={cn(APP_INPUT_LINE, field)} />
      )}
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-controls={id}
        className={cn(
          "absolute inset-y-0 right-0 flex min-w-14 items-center justify-center px-3 text-xs font-medium transition-colors",
          variant === "sky"
            ? cn("rounded-r-md text-zinc-300 hover:text-white", AUTH_FOCUS)
            : cn("rounded-r-sm font-mono text-app-muted hover:text-app-text", APP_FOCUS),
        )}
      >
        {visible ? "Hide" : "Show"}
        <span className="sr-only"> password</span>
      </button>
    </div>
  );
}
