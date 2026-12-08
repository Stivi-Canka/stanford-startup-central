import { Plus } from "lucide-react";
import { ABOUT_ACTION } from "@/components/about/about-panel";
import { AddStartupLink } from "@/components/nav/account";
import { cn } from "@/lib/utils";

// "Add your startup" on the catalogue: the same link as the hero and the About
// panel (AddStartupLink: the dashboard when signed in, otherwise sign-up as a
// founder; "Manage your startup" for founders who have one; nothing for
// investors), in the same secondary button (DESIGN.md §1.5), with a plus.

export function AddStartup({ className }: { className?: string }) {
  return (
    <AddStartupLink
      className={cn(ABOUT_ACTION.marketing.secondary, className)}
      icon={<Plus aria-hidden="true" strokeWidth={1.75} />}
    />
  );
}
