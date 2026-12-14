import { normalizeQuery, searchTerms } from "@/lib/catalogue";
import { createPublicClient } from "@/lib/supabase/public";

// Public, cookie-free startup search endpoint for the Command Palette (Cmd/Ctrl+K).
// Queries only listed startups and public display columns (never created_by).
// Reuses searchTerms() from lib/catalogue.ts so PostgREST filter inputs are
// strictly allowlisted and quoted.

const SEARCH_LIMIT = 8;
const DEFAULT_LIMIT = 6;
const SEARCH_COLUMNS = "id, slug, name, one_liner, stage, sectors, raising, logo_path" as const;

export async function GET(request: Request) {
  const url = new URL(request.url);
  const q = normalizeQuery(url.searchParams.get("q") ?? "");
  const terms = searchTerms(q);

  const supabase = await createPublicClient();
  let query = supabase.from("startups").select(SEARCH_COLUMNS).eq("listed", true);

  for (const term of terms) {
    const pattern = `"%${term}%"`;
    query = query.or(`name.ilike.${pattern},one_liner.ilike.${pattern},description.ilike.${pattern}`);
  }

  const limit = terms.length > 0 ? SEARCH_LIMIT : DEFAULT_LIMIT;
  const { data, error } = await query
    .order("updated_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(limit);

  if (error) {
    console.error("Startup search failed:", error.code, error.message);
    return Response.json(
      { startups: [], error: "Search is temporarily unavailable." },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }

  return Response.json(
    { startups: data ?? [] },
    { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60" } },
  );
}
