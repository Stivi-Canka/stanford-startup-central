import { Plus } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { CAT_BUTTON_SECONDARY } from "@/components/catalogue/styles";
import { getOwnStartupId, getViewer } from "@/lib/auth";
import { cn } from "@/lib/utils";

// "Add your startup": the dashboard when signed in (it guides founders through
// adding one), otherwise sign-up as a founder. Founders who already have a
// startup see "Manage your startup" instead. Reads the session, so it streams
// in; the sign-up link is the fallback.

const SIGN_UP_AS_FOUNDER = "/auth/sign-up?role=founder";

function AddStartupLink({ href, label, className }: { href: string; label: string; className?: string }) {
  return (
    <Link href={href} className={cn(CAT_BUTTON_SECONDARY, className)}>
      <Plus aria-hidden="true" strokeWidth={1.75} />
      {label}
    </Link>
  );
}

async function AddStartupForViewer({ className }: { className?: string }) {
  const viewer = await getViewer();
  if (!viewer) return <AddStartupLink href={SIGN_UP_AS_FOUNDER} label="Add your startup" className={className} />;
  const owns = viewer.role === "founder" && (await getOwnStartupId(viewer.id)) !== null;
  return <AddStartupLink href="/dashboard" label={owns ? "Manage your startup" : "Add your startup"} className={className} />;
}

export function AddStartup({ className }: { className?: string }) {
  return (
    <Suspense fallback={<AddStartupLink href={SIGN_UP_AS_FOUNDER} label="Add your startup" className={className} />}>
      <AddStartupForViewer className={className} />
    </Suspense>
  );
}
