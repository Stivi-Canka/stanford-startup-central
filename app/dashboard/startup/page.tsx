import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Your startup",
  description: "Manage your startup from your dashboard.",
};

// There's no page of its own at /dashboard/startup: the founder's tiles live
// on /dashboard, so a typed or trimmed URL lands there instead of a 404.
export default function FounderStartupIndex() {
  redirect("/dashboard");
}
