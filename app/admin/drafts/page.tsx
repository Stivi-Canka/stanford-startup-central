import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminPage, AdminSkeleton, AdminTabs } from "@/components/admin/admin-shell";
import { parsePage } from "@/components/admin/admin-table";
import { DraftsPanel, type DraftItem, type DraftState } from "@/components/admin/drafts-panel";
import { recordAdminView, requireAdmin } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Draft dossiers | Admin", robots: { index: false, follow: false } };

// Draft dossiers and their one-time claim links (Milestone 6). The proxy 404s
// non-admins before render; requireAdmin() checks again before anything
// renders, and RLS lets only admins read startup_drafts.

const DRAFT_COLUMNS =
  "id, name, one_liner, website, stage, sectors, claim_expires_at, claimed_at, startup_id, archived, created_at";

type SearchParams = Promise<{ page?: string | string[] }>;

export default function AdminDraftsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <AdminPage>
      <Suspense fallback={<AdminSkeleton current="drafts" shape="form" title="New draft dossier" />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </AdminPage>
  );
}

async function Content({ searchParams }: { searchParams: SearchParams }) {
  await requireAdmin();
  const params = await searchParams;
  const page = parsePage(params.page);
  await recordAdminView("view drafts");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("startup_drafts")
    .select(DRAFT_COLUMNS)
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) console.error("Loading drafts failed:", error.code, error.message);
  const rows = data ?? [];

  // Claimed drafts link to their startup's dossier only while it is listed.
  // A plain startups read: RLS returns only startups this admin may see, and
  // the listed filter keeps unlisted ones (their owner's call) out.
  const startupIds = [...new Set(rows.flatMap((r) => (r.claimed_at && r.startup_id ? [r.startup_id] : [])))];
  const slugs = new Map<string, string>();
  if (startupIds.length) {
    const { data: startups, error: startupsError } = await supabase
      .from("startups")
      .select("id, slug")
      .in("id", startupIds)
      .eq("listed", true);
    if (startupsError) console.error("Loading claimed startups failed:", startupsError.code, startupsError.message);
    for (const s of startups ?? []) slugs.set(s.id, s.slug);
  }

  // createClient() has awaited io(), so the clock can be read here.
  const now = Date.now();
  const drafts: DraftItem[] = rows.map((r) => {
    let state: DraftState;
    if (r.claimed_at) state = { kind: "claimed", claimedAt: r.claimed_at, slug: (r.startup_id && slugs.get(r.startup_id)) || null };
    else if (r.archived) state = { kind: "archived" };
    else if (!r.claim_expires_at) state = { kind: "unclaimed" };
    else if (Date.parse(r.claim_expires_at) > now) state = { kind: "active", expiresAt: r.claim_expires_at };
    else state = { kind: "expired", expiredAt: r.claim_expires_at };
    return {
      id: r.id,
      name: r.name,
      one_liner: r.one_liner,
      website: r.website,
      stage: r.stage,
      sectors: r.sectors,
      createdAt: r.created_at,
      state,
    };
  });

  return (
    <>
      <AdminTabs current="drafts" />
      <DraftsPanel drafts={drafts} loadFailed={Boolean(error)} page={page} />
    </>
  );
}
