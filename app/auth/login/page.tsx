import type { Metadata } from "next";
import { Suspense } from "react";
import { CardPage } from "@/components/card-page";
import { LoginForm, LoginFormFromParams } from "@/components/login-form";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to follow startups from the Stanford Founders Club community, or to post updates for yours.",
};

export default function Page() {
  return (
    <CardPage maxWidth="sm">
      {/* Reading ?next= needs a Suspense boundary; until then, the same form without it. */}
      <Suspense fallback={<LoginForm />}>
        <LoginFormFromParams />
      </Suspense>
    </CardPage>
  );
}
