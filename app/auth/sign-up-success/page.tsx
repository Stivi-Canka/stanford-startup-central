import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SKY_CARD } from "@/components/page-sky/styles";
import { roleFromParam } from "@/components/auth/landing";
import type { Role } from "@/lib/profiles";
import { Suspense } from "react";

type SearchParams = Promise<{ role?: string | string[] }>;

const NEXT_STEP: Record<Role, string> = {
  general: "Open the link in that email to confirm your account. You'll be signed in and taken to the homepage.",
  founder: "Open the link in that email to confirm your account. You'll be signed in and can add your startup.",
  investor: "Open the link in that email to confirm your account. You'll be signed in and taken to the startups.",
};

async function NextStep({ searchParams }: { searchParams: SearchParams }) {
  const { role } = await searchParams;
  return <>{NEXT_STEP[roleFromParam(typeof role === "string" ? role : null)]}</>;
}

export default function Page({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="flex w-full flex-1 items-center justify-center p-6 md:p-10">
      <div className="w-full max-w-sm">
        <div className="flex flex-col gap-6">
          <Card className={SKY_CARD}>
            <CardHeader>
              <CardTitle className="text-2xl">Check your email</CardTitle>
              <CardDescription className="text-zinc-300">
                We&apos;ve sent you a link to confirm your account.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-zinc-300">
                <Suspense fallback="Open the link in that email to confirm your account, then sign in.">
                  <NextStep searchParams={searchParams} />
                </Suspense>
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
