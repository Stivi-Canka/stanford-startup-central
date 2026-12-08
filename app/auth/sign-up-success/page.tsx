import type { Metadata } from "next";
import { CheckEmail } from "@/components/auth/check-email";

export const metadata: Metadata = {
  title: "Check your email",
  description: "Confirm your email address to finish creating your account.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <CheckEmail />;
}
