import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/forgot-password-form";

export const metadata: Metadata = {
  title: "Reset your password",
  description: "Get an email with a link to set a new password for your account.",
};

export default function Page() {
  return <ForgotPasswordForm />;
}
