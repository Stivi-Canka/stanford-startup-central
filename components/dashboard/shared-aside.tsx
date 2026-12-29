import { InvestorAside } from "@/components/dashboard/investor/investor-home";
import { MemberAside } from "@/components/dashboard/member/member-home";
import { StudentAside } from "@/components/dashboard/student/student-home";
import { getViewer } from "@/lib/auth";

/** The aside beside Following and Feed, which every kind of account has. */
export async function SharedAside() {
  const viewer = await getViewer();
  if (!viewer) return null;
  if (viewer.role === "student") return <StudentAside viewer={viewer} />;
  if (viewer.role === "investor") return <InvestorAside viewer={viewer} />;
  return <MemberAside viewer={viewer} />;
}
