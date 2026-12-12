import { Plus } from "lucide-react";
import { AddStartupLink } from "@/components/nav/account";
import { buttonClass } from "@/components/paper/button";

// "Add your startup" on the catalogue: the same link as the hero and the About
// panel (AddStartupLink: the dashboard when signed in, otherwise sign-up as a
// founder; "Manage your startup" for founders who have one; nothing for
// investors), as a secondary button with a plus.
export function AddStartup({ className }: { className?: string }) {
  return (
    <AddStartupLink
      compact
      className={buttonClass({ variant: "secondary", className })}
      icon={<Plus aria-hidden="true" strokeWidth={1.5} />}
    />
  );
}
