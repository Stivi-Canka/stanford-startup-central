import { redirect } from "next/navigation";
import { Suspense } from "react";
import { DISCOVER_PATH, INTROS_PATH, OPPORTUNITIES_PATH } from "@/components/dashboard/investor/states";
import { requireViewer } from "@/lib/auth";

// M4's Intros tab now lives in Opportunities (students) and Discover
// (investors). Old links and notifications land here and are sent on.
export default function IntrosPage() {
  return (
    <Suspense fallback={null}>
      <IntrosRedirect />
    </Suspense>
  );
}

async function IntrosRedirect(): Promise<never> {
  const viewer = await requireViewer(INTROS_PATH);
  redirect(viewer.role === "investor" ? DISCOVER_PATH : viewer.role === "student" ? OPPORTUNITIES_PATH : "/dashboard");
}
