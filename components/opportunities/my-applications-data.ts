import "server-only";

import { createClient } from "@/lib/supabase/server";

// The viewer's own role applications, newest first. Role title and startup name
// are stored on the row, so a closed role still reads well; the startup's slug
// comes through an embed that RLS leaves empty once the startup is hidden. The
// team's email appears only once the application is contacted.

export type MyApplication = {
  id: string;
  roleTitle: string;
  startupName: string;
  slug: string | null;
  note: string | null;
  status: string;
  createdAt: string;
  statusChangedAt: string | null;
  /** The teammate who contacted them (application_contacts). */
  contact: string | null;
};

export type MyApplicationsResult = { status: "ok"; applications: MyApplication[] } | { status: "error" };

const LIMIT = 100;

export async function loadMyApplications(viewerId: string): Promise<MyApplicationsResult> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("role_applications")
    .select("id, role_title, startup_name, note, status, created_at, status_changed_at, startups(slug)")
    .eq("applicant_id", viewerId)
    .order("created_at", { ascending: false })
    .limit(LIMIT);
  if (error) {
    console.error("Loading your applications failed:", error.code, error.message);
    return { status: "error" };
  }
  const applications = await Promise.all(
    (data ?? []).map(async (a): Promise<MyApplication> => {
      let contact: string | null = null;
      if (a.status === "contacted") {
        const { data: rows, error: contactError } = await supabase.rpc("application_contacts", {
          target_application_id: a.id,
        });
        if (contactError) console.error("application_contacts failed:", contactError.code, contactError.message);
        contact = rows?.[0]?.responder_email ?? null;
      }
      return {
        id: a.id,
        roleTitle: a.role_title.trim() || "A role",
        startupName: a.startup_name.trim() || "A startup",
        slug: a.startups?.slug ?? null,
        note: a.note,
        status: a.status,
        createdAt: a.created_at,
        statusChangedAt: a.status_changed_at,
        contact,
      };
    }),
  );
  return { status: "ok", applications };
}
