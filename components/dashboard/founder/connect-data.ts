import "server-only";

import { cache } from "react";
import { parseSnapshot, type RequesterSnapshot } from "@/lib/intros";
import { createClient } from "@/lib/supabase/server";

// Server reads for the founder's Team and Inbox tabs (call inside <Suspense>).
// RLS scopes everything to the viewer's team; follower counts come only as a
// number (startup_follower_count), never who follows.

export type TeamMember = {
  userId: string;
  name: string | null;
  role: "owner" | "editor";
  verified: boolean;
  joinedAt: string;
};

export type OpenInvite = { id: string; createdAt: string; expiresAt: string };

export type TeamData =
  | { status: "ok"; members: TeamMember[]; invites: OpenInvite[] }
  | { status: "error" };

/** The team's accounts, and (for the owner) the invite links still open. */
export async function loadTeam(startupId: string, isOwner: boolean): Promise<TeamData> {
  const supabase = await createClient();
  const [team, invites] = await Promise.all([
    supabase.rpc("startup_team", { target_startup_id: startupId }),
    isOwner
      ? supabase
          .from("startup_invites")
          .select("id, created_at, expires_at")
          .eq("startup_id", startupId)
          .is("used_at", null)
          .is("revoked_at", null)
          .gt("expires_at", new Date().toISOString())
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (team.error || invites.error) {
    const e = team.error ?? invites.error;
    console.error("Loading the team failed:", e?.code, e?.message);
    return { status: "error" };
  }
  return {
    status: "ok",
    members: (team.data ?? []).map((m) => ({
      userId: m.user_id,
      name: m.display_name?.trim() || null,
      role: m.role === "owner" ? "owner" : "editor",
      verified: Boolean(m.stanford_verified),
      joinedAt: m.joined_at,
    })),
    invites: (invites.data ?? []).map((i) => ({ id: i.id, createdAt: i.created_at, expiresAt: i.expires_at })),
  };
}

export type InboxRequest = {
  id: string;
  kind: "intro" | "interest";
  interest: string | null;
  note: string | null;
  shareResume: boolean;
  status: string;
  createdAt: string;
  respondedAt: string | null;
  requester: RequesterSnapshot;
  /** Both emails, once accepted (intro_contacts). */
  contact: { requester: string; responder: string } | null;
};

export type InboxData = { status: "ok"; requests: InboxRequest[] } | { status: "error" };

const INBOX_LIMIT = 100;

/** Requests to the team's startup, newest first, with contacts on accepted ones. */
export async function loadInbox(startupId: string): Promise<InboxData> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("intro_requests")
    .select("id, kind, interest, note, share_resume, status, created_at, responded_at, requester_snapshot")
    .eq("startup_id", startupId)
    .order("created_at", { ascending: false })
    .limit(INBOX_LIMIT);
  if (error) {
    console.error("Loading the inbox failed:", error.code, error.message);
    return { status: "error" };
  }
  const requests = await Promise.all(
    (data ?? []).map(async (r): Promise<InboxRequest> => {
      let contact: InboxRequest["contact"] = null;
      if (r.status === "accepted") {
        const { data: rows, error: contactError } = await supabase.rpc("intro_contacts", { target_request_id: r.id });
        if (contactError) console.error("Loading an intro's contacts failed:", contactError.code, contactError.message);
        if (rows?.[0]) contact = { requester: rows[0].requester_email, responder: rows[0].responder_email };
      }
      return {
        id: r.id,
        kind: r.kind === "intro" ? "intro" : "interest",
        interest: r.interest,
        note: r.note,
        shareResume: r.share_resume,
        status: r.status,
        createdAt: r.created_at,
        respondedAt: r.responded_at,
        requester: parseSnapshot(r.requester_snapshot),
        contact,
      };
    }),
  );
  return { status: "ok", requests };
}

/** Pending requests, for the Inbox tab's count. One query per request. */
export const pendingIntroCount = cache(async (startupId: string): Promise<number> => {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("intro_requests")
    .select("id", { count: "exact", head: true })
    .eq("startup_id", startupId)
    .eq("status", "pending");
  if (error) console.error("Counting pending intros failed:", error.code, error.message);
  return count ?? 0;
});

/** Applications still marked New, for the Inbox tab's count. One query per request. */
export const newApplicationCount = cache(async (startupId: string): Promise<number> => {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("role_applications")
    .select("id", { count: "exact", head: true })
    .eq("startup_id", startupId)
    .eq("status", "new");
  if (error) console.error("Counting new applications failed:", error.code, error.message);
  return count ?? 0;
});

/** The Inbox tab's count: pending intro requests plus new applications. */
export const inboxCount = cache(async (startupId: string): Promise<number> => {
  const [intros, applications] = await Promise.all([pendingIntroCount(startupId), newApplicationCount(startupId)]);
  return intros + applications;
});

/** How many accounts follow the startup: a number only, for its team. */
export const followerCount = cache(async (startupId: string): Promise<number | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("startup_follower_count", { target_startup_id: startupId });
  if (error) {
    console.error("Counting followers failed:", error.code, error.message);
    return null;
  }
  return typeof data === "number" ? data : null;
});
