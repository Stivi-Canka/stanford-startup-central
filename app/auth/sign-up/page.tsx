import type { Metadata } from "next";
import { Suspense } from "react";
import { SignUpForm, SignUpFormFromParams } from "@/components/sign-up-form";

export const metadata: Metadata = {
  title: "Create an account",
  description:
    "Create a founder account to list your startup and post progress updates, or an investor account to follow startups.",
};

export default function Page() {
  return (
    // Reading ?role= and ?next= needs a boundary; until then, the form with nothing preselected.
    <Suspense fallback={<SignUpForm />}>
      <SignUpFormFromParams />
    </Suspense>
  );
}
