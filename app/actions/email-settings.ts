"use server";

import { revalidatePath } from "next/cache";
import { getViewer, TWO_FACTOR_NEEDED } from "@/lib/auth";
import { emailEnabled } from "@/lib/email/config";
import { kickEmailWorker } from "@/lib/email/worker";
import { createClient } from "@/lib/supabase/server";

// The secondary Stanford email (public.secondary_emails, own row only). A
// request queues a one-time verification link (request_secondary_email, 3 a
// day); opening it confirms the address (app/actions/email-verify.ts) and earns
// the Stanford-verified badge. The RPC leaves the same pending row whether or
// not the address belongs to another account (a taken address just gets no
// link), so neither the reply nor the pending state says more than "if that
// address can be verified, a link is on its way".

export type SecondaryEmailState = {
  status: "idle" | "ok" | "error";
  message?: string;
  /** "address" when the typed address is the problem, so the field shows it. */
  field?: "address";
};

const SETTINGS_PATH = "/dashboard/account";
const EMAIL_OFF = "Email isn't switched on for this site yet, so a link can't be sent.";
const SENT = "If that address can be verified, a link is on its way. It expires in 24 hours.";

const NOT_STANFORD = "Use your stanford.edu or alumni.stanford.edu address.";

/** Ask for a verification link for a Stanford address (form field "address"). */
export async function requestSecondaryEmail(_prev: SecondaryEmailState, formData: FormData): Promise<SecondaryEmailState> {
  const viewer = await getViewer();
  if (!viewer) return { status: "error", message: "Your session has ended. Sign in again, then retry." };

  const raw = formData.get("address");
  const address = typeof raw === "string" ? raw.trim().toLowerCase() : "";
  if (!address) return { status: "error", field: "address", message: "Enter your Stanford email address." };
  if (address.length > 320) return { status: "error", field: "address", message: NOT_STANFORD };
  if (viewer.email && viewer.email.trim().toLowerCase() === address) {
    return { status: "error", field: "address", message: "That's the email you sign in with. Add a different one." };
  }
  if (!emailEnabled()) return { status: "error", message: EMAIL_OFF };

  const supabase = await createClient();
  const { error } = await supabase.rpc("request_secondary_email", { address });
  if (error) {
    switch (error.hint) {
      case "email_disabled":
        return { status: "error", message: EMAIL_OFF };
      case "not_stanford":
        return { status: "error", field: "address", message: NOT_STANFORD };
      case "rate_limit":
        return { status: "error", message: "You've asked 3 times today. Try again tomorrow." };
      case "two_factor_required":
        return { status: "error", message: TWO_FACTOR_NEEDED };
      default:
        console.error("requestSecondaryEmail failed:", error.code, error.message);
        return { status: "error", message: "Couldn't send the link. Please try again." };
    }
  }

  // Send the queued link now rather than at the next cron run.
  kickEmailWorker();
  revalidatePath(SETTINGS_PATH);
  return { status: "ok", message: SENT };
}

/** Remove the secondary address, and the badge it earned. */
export async function removeSecondaryEmail(_prev: SecondaryEmailState, _formData: FormData): Promise<SecondaryEmailState> {
  void _formData;
  const viewer = await getViewer();
  if (!viewer) return { status: "error", message: "Your session has ended. Sign in again, then retry." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("remove_secondary_email");
  if (error?.hint === "two_factor_required") return { status: "error", message: TWO_FACTOR_NEEDED };
  if (error) {
    console.error("removeSecondaryEmail failed:", error.code, error.message);
    return { status: "error", message: "Couldn't remove the address. Please try again." };
  }
  // The RPC returns nothing: confirm the row is gone.
  const { data: left, error: readError } = await supabase.from("secondary_emails").select("user_id").maybeSingle();
  if (readError || left) {
    if (readError) console.error("removeSecondaryEmail check failed:", readError.code, readError.message);
    return { status: "error", message: "Couldn't remove the address. Please try again." };
  }
  // The badge shows across the site (profiles, dossiers, the header).
  revalidatePath("/", "layout");
  return { status: "ok", message: "Stanford email removed." };
}
