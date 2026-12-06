"use client";

import { useActionState } from "react";
import {
  addStartup,
  type AddStartupState,
  type StartupField,
} from "@/app/startups/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ONE_LINER_MAX } from "@/lib/startups";
import { NIGHT_CARD } from "@/components/night-sky/styles";
import { cn } from "@/lib/utils";

const initialState: AddStartupState = { status: "idle" };

export function AddStartupForm({ className }: { className?: string }) {
  const [state, formAction, pending] = useActionState(addStartup, initialState);

  // React resets the form after each submission; on errors, defaultValue
  // brings back what the visitor typed. After a success the fields clear.
  const field = (name: StartupField) => ({
    id: `startup-${name}`,
    name,
    defaultValue: state.values?.[name] ?? "",
    "aria-invalid": state.errors?.[name] ? true : undefined,
    "aria-describedby": state.errors?.[name] ? `startup-${name}-error` : undefined,
  });
  const error = (name: StartupField) =>
    state.errors?.[name] ? (
      <p id={`startup-${name}-error`} className="text-sm text-red-400">
        {state.errors[name]}
      </p>
    ) : null;

  return (
    <form
      action={formAction}
      className={cn(NIGHT_CARD, "p-5 sm:p-6", className)}
      noValidate
    >
      <h2 className="mb-4 font-semibold">Add your startup</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="startup-name">Name</Label>
          <Input {...field("name")} required autoComplete="organization" />
          {error("name")}
        </div>
        <div className="grid gap-2">
          <Label htmlFor="startup-website">
            Website <span className="font-normal text-muted-foreground">(optional)</span>
          </Label>
          <Input
            {...field("website")}
            type="url"
            inputMode="url"
            placeholder="https://"
            autoComplete="url"
          />
          {error("website")}
        </div>
        <div className="grid gap-2 sm:col-span-2">
          <Label htmlFor="startup-one_liner">One-liner</Label>
          <Input
            {...field("one_liner")}
            required
            maxLength={ONE_LINER_MAX}
            placeholder={`What it does, in ${ONE_LINER_MAX} characters or fewer`}
          />
          {error("one_liner")}
        </div>
      </div>
      <div className="mt-4 flex items-center gap-4">
        <Button type="submit" disabled={pending}>
          {pending ? "Adding…" : "Add startup"}
        </Button>
        <p
          aria-live="polite"
          className={cn(
            "text-sm",
            state.status === "error" ? "text-red-400" : "text-muted-foreground",
          )}
        >
          {state.message}
        </p>
      </div>
    </form>
  );
}
