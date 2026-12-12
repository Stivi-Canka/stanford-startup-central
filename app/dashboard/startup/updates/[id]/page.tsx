import { redirect } from "next/navigation";
import { Suspense } from "react";
import { isUuid } from "@/lib/startups";

// Updates are edited in place on the Updates tab (/dashboard/startup/updates).
// Older links arrive here and jump straight to the update's open edit form via hash.
type Props = { params: Promise<{ id: string }> };

export default function EditUpdatePage({ params }: Props) {
  return (
    <Suspense fallback={null}>
      <ToUpdate params={params} />
    </Suspense>
  );
}

async function ToUpdate({ params }: Props): Promise<never> {
  const { id } = await params;
  redirect(isUuid(id) ? `/dashboard/startup/updates#update-${id.toLowerCase()}` : "/dashboard/startup/updates");
}
