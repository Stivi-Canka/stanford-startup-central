import { redirect } from "next/navigation";

// New updates are composed directly on the Updates tab (/dashboard/startup/updates).
export default function Page() {
  redirect("/dashboard/startup/updates");
}
