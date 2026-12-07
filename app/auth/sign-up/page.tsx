import { Suspense } from "react";
import { SignUpForm, SignUpFormFromParams } from "@/components/sign-up-form";

export default function Page() {
  return (
    <div className="flex w-full flex-1 items-center justify-center p-6 md:p-10">
      <div className="w-full max-w-sm">
        {/* Reading ?role= and ?next= needs a boundary; until then, the default (General) form. */}
        <Suspense fallback={<SignUpForm />}>
          <SignUpFormFromParams />
        </Suspense>
      </div>
    </div>
  );
}
