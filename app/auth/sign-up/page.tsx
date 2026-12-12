import type { Metadata } from "next";
import { Suspense } from "react";
import { CardPage } from "@/components/card-page";
import { SignUpForm, SignUpFormFromParams } from "@/components/sign-up-form";

export const metadata: Metadata = {
  title: "Create an account",
  description:
    "Join Stanford Startup Central as a student to explore startups and build your profile, a founder to list your startup, or an investor to follow updates.",
};

export default function Page() {
  return (
    <CardPage maxWidth="lg">
      {/* Reading ?role= and ?next= needs a Suspense boundary; until then, nothing preselected. */}
      <Suspense fallback={<SignUpForm />}>
        <SignUpFormFromParams />
      </Suspense>
    </CardPage>
  );
}
