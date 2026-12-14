import "server-only";

import { createClient } from "@/lib/supabase/server";

// The viewer's own intro requests and interest, newest first, with the
// startup's contact email on accepted ones (intro_contacts).

export type MyIntro = {
  id: string;
  kind: "intro" | "interest";
  interest: string | null;
  note: string | null;
  status: string;
  createdAt: string;
  respondedAt: string | null;
  startup: { name: string; slug: string } | null;
  contact: string | null;
};

export type MyIntrosResult = { status: "ok"; intros: MyIntro[] } | { status: "error" };

export async function loadMyIntros(viewerId: string): Promise<MyIntrosResult> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("intro_requests")
    .select("id, kind, interest, note, status, created_at, responded_at, startups(name, slug)")
    .eq("requester_id", viewerId)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) {
    console.error("Loading your intros failed:", error.code, error.message);
    return { status: "error" };
  }
  const intros = await Promise.all(
    (data ?? []).map(async (r): Promise<MyIntro> => {
      let contact: string | null = null;
      if (r.status === "accepted") {
        const { data: rows } = await supabase.rpc("intro_contacts", { target_request_id: r.id });
        contact = rows?.[0]?.responder_email ?? null;
      }
      return {
        id: r.id,
        kind: r.kind === "intro" ? "intro" : "interest",
        interest: r.interest,
        note: r.note,
        status: r.status,
        createdAt: r.created_at,
        respondedAt: r.responded_at,
        startup: r.startups ? { name: r.startups.name, slug: r.startups.slug } : null,
        contact,
      };
    }),
  );
  return { status: "ok", intros };
}
