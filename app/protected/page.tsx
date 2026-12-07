import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import { AccountTypeForm } from "@/components/auth/account-type-form";
import { isRole } from "@/lib/profiles";
import { InfoIcon } from "lucide-react";
import { Suspense } from "react";

async function UserDetails() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();

  if (error || !data?.claims) {
    redirect("/auth/login");
  }

  return JSON.stringify(data.claims, null, 2);
}

/** The account type saved in profiles (general if there's no row yet), with a form to change it. */
async function AccountType() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();

  if (error || !data?.claims) {
    redirect("/auth/login");
  }

  const userId = data.claims.sub;
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", userId).maybeSingle();

  return <AccountTypeForm userId={userId} current={isRole(profile?.role) ? profile.role : "general"} />;
}

export default function ProtectedPage() {
  return (
    <div className="flex-1 w-full flex flex-col gap-12">
      <div className="w-full">
        <div className="bg-accent text-sm p-3 px-5 rounded-md text-foreground flex gap-3 items-center">
          <InfoIcon size="16" strokeWidth={2} />
          This is a protected page that you can only see as an authenticated
          user
        </div>
      </div>
      <section aria-labelledby="account-type-heading" className="flex flex-col gap-2 items-start">
        <h2 id="account-type-heading" className="font-bold text-2xl mb-2">
          Account type
        </h2>
        <Suspense fallback={<p className="text-sm text-muted-foreground">Loading your account type...</p>}>
          <AccountType />
        </Suspense>
      </section>
      <div className="flex flex-col gap-2 items-start">
        <h2 className="font-bold text-2xl mb-4">Your user details</h2>
        <pre className="text-xs font-mono p-3 rounded border max-h-32 overflow-auto">
          <Suspense>
            <UserDetails />
          </Suspense>
        </pre>
      </div>
    </div>
  );
}
