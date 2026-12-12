import type { Metadata } from "next";
import { Suspense } from "react";
import { CardPage } from "@/components/card-page";
import { SignUpForm, SignUpFormFromParams } from "@/components/sign-up-form";

export const metadata: Metadata = {
  title: "Create an account",
  description:
    "Create a founder account to list your startup and post progress updates, or an investor account to follow startups.",
};

export default function Page() {
  return (
    <CardPage maxWidth="md">
      {/* Reading ?role= and ?next= needs a Suspense boundary; until then, nothing preselected. */}
      <Suspense fallback={<SignUpForm />}>
        <SignUpFormFromParams />
      </Suspense>
    </CardPage>
  );
}
