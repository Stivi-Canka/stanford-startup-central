import { redirect } from "next/navigation";

// There's no page of its own at /dashboard/startup: the founder edits their
// startup on /dashboard, so a typed or trimmed URL lands there instead of a 404.
export default function FounderStartupIndex() {
  redirect("/dashboard");
}
