"use server";

import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { ONE_LINER_MAX, charLength, isWebUrl } from "@/lib/startups";

export type StartupField = "name" | "one_liner" | "website";

export type AddStartupState = {
  status: "idle" | "error" | "success";
  message?: string;
  errors?: Partial<Record<StartupField, string>>;
  /** Echoed back on errors so the form keeps what the visitor typed. */
  values?: Record<StartupField, string>;
};

export async function addStartup(
  _prev: AddStartupState,
  formData: FormData,
): Promise<AddStartupState> {
  const values = {
    name: String(formData.get("name") ?? "").trim(),
    one_liner: String(formData.get("one_liner") ?? "").trim(),
    website: String(formData.get("website") ?? "").trim(),
  };

  const errors: AddStartupState["errors"] = {};
  if (!values.name) errors.name = "Enter your startup's name.";
  if (!values.one_liner) {
    errors.one_liner = "Enter a one-liner.";
  } else if (charLength(values.one_liner) > ONE_LINER_MAX) {
    errors.one_liner = `Keep it to ${ONE_LINER_MAX} characters or fewer.`;
  }
  if (values.website && !isWebUrl(values.website)) {
    errors.website = "Enter a full URL, like https://example.com.";
  }
  if (Object.keys(errors).length > 0) {
    return { status: "error", errors, values };
  }

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) {
    return { status: "error", message: "Sign in to add your startup.", values };
  }

  // created_by defaults to auth.uid() in the database, and RLS checks it.
  const { error } = await supabase.from("startups").insert({
    name: values.name,
    one_liner: values.one_liner,
    website: values.website || null,
  });
  if (error) {
    console.error("addStartup insert failed:", error.code, error.message);
    return {
      status: "error",
      message: "Couldn't add your startup. Please try again.",
      values,
    };
  }

  refresh();
  return { status: "success", message: `Added ${values.name}.` };
}
