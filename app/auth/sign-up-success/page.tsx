import type { Metadata } from "next";
import { CheckEmail } from "@/components/auth/check-email";
import { CardPage } from "@/components/card-page";

export const metadata: Metadata = {
  title: "Check your email",
  description: "Confirm your email address to finish creating your account.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <CardPage maxWidth="md">
      <CheckEmail />
    </CardPage>
  );
}
