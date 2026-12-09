import { redirect } from "next/navigation";
import { Suspense } from "react";
import { isUuid } from "@/lib/startups";

// Updates are edited in place on /dashboard now. This older address leads to
// the update there, which opens in its edit form (the list reads the hash).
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
  redirect(isUuid(id) ? `/dashboard#update-${id.toLowerCase()}` : "/dashboard");
}
