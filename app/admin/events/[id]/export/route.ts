import { appliedAsLabel, parseAnswers, parseEventSnapshot } from "@/components/admin/event-snapshot";
import { getAdmin, recordAdminView } from "@/lib/admin";
import { csvCell, eventApplicationStatusLabel, parseQuestions } from "@/lib/events";
import {
  investorCheckSizeLabel,
  investorStageLabel,
  investorTypeLabel,
  studentAffiliationLabel,
  studentExpertiseLabel,
} from "@/lib/profiles";
import { isUuid, sectorLabel, stageLabel } from "@/lib/startups";
import { createClient } from "@/lib/supabase/server";

// GET /admin/events/<id>/export: an event's applications as CSV, with emails,
// for admins only (the proxy already 404s everyone else; this checks again,
// and admin_event_applications() checks and logs once more). Profile columns
// come from each application's snapshot, labelled as in the admin list; LinkedIn
// is filled only when the applicant shared it. Every cell,
// header row included, goes through csvCell(), so nothing an applicant wrote
// can run as a spreadsheet formula. Never cached.

const notFound = () =>
  new Response("Not found", {
    status: 404,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "private, no-store" },
  });

/** A safe file name from the event title: lowercase letters, digits and hyphens. */
function fileSlug(title: string): string {
  const slug = title
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
  return slug || "event";
}

export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const admin = await getAdmin();
  if (!admin) return notFound();
  const { id } = await ctx.params;
  if (!isUuid(id)) return notFound();
  const eventId = id.toLowerCase();

  const supabase = await createClient();
  const { data: event, error: eventError } = await supabase
    .from("events")
    .select("id, title, questions")
    .eq("id", eventId)
    .maybeSingle();
  if (eventError) console.error("Export: loading the event failed:", eventError.code, eventError.message);
  if (!event) return notFound();

  const { data: rows, error } = await supabase.rpc("admin_event_applications", { target_event_id: eventId });
  if (error) {
    console.error("Export: loading applications failed:", error.code, error.message);
    return new Response("Couldn't export the applications. Please try again.", {
      status: 500,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "private, no-store" },
    });
  }
  await recordAdminView("export event applications", "events", eventId);

  const questions = parseQuestions(event.questions);
  const header = [
    "Submitted at",
    "Status",
    "Name",
    "Email",
    "Applied as",
    "Verified",
    "LinkedIn",
    "Startup name",
    "Startup website",
    "Stage",
    "Sectors",
    "Affiliation",
    "Major",
    "Class of",
    "Headline",
    "Skills",
    "Expertise",
    "Investor type",
    "Firm",
    "Title",
    "Stage focus",
    "Industry focus",
    "Check size",
    "Average score",
    "Review count",
    ...questions.map((q) => q.label),
  ];
  const lines = [header.map(csvCell).join(",")];
  for (const r of rows ?? []) {
    const snap = parseEventSnapshot(r.applicant_snapshot);
    const answers = parseAnswers(r.answers);
    const s = snap.startup;
    const st = snap.student;
    const inv = snap.investor;
    // The snapshot holds a LinkedIn URL only when the applicant chose to share it.
    const linkedin = st?.linkedin_url ?? inv?.linkedin_url ?? "";
    const cells = [
      r.created_at,
      eventApplicationStatusLabel(r.status),
      snap.name ?? "",
      r.email ?? "",
      appliedAsLabel(r.as_role),
      snap.verified ? "Yes" : "No",
      linkedin,
      s?.name ?? "",
      s?.website ?? "",
      s?.stage ? (stageLabel(s.stage) ?? s.stage) : "",
      s?.sectors?.map(sectorLabel).join("; ") ?? "",
      studentAffiliationLabel(st?.stanford_affiliation) ?? "",
      st?.major ?? "",
      st?.graduation_year ? String(st.graduation_year) : "",
      st?.headline ?? "",
      st?.skills?.join("; ") ?? "",
      st?.expertise?.map(studentExpertiseLabel).join("; ") ?? "",
      investorTypeLabel(inv?.investor_type) ?? "",
      inv?.firm_name ?? "",
      inv?.title ?? "",
      inv?.stage_focus?.map(investorStageLabel).join("; ") ?? "",
      inv?.industry_focus?.map(sectorLabel).join("; ") ?? "",
      investorCheckSizeLabel(inv?.check_size) ?? "",
      r.average_score == null ? "" : String(Number(r.average_score)),
      String(r.review_count ?? 0),
      ...questions.map((q) => answers[q.id] ?? ""),
    ];
    lines.push(cells.map(csvCell).join(","));
  }
  // A BOM so spreadsheet apps read UTF-8; CRLF line ends per RFC 4180.
  const body = `﻿${lines.join("\r\n")}\r\n`;
  const filename = `${fileSlug(event.title)}-applications.csv`;

  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
