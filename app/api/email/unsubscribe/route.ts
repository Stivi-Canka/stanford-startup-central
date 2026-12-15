import { createPublicClient } from "@/lib/supabase/public";

// RFC 8058 one-click unsubscribe: mail clients POST here (body
// "List-Unsubscribe=One-Click") from the List-Unsubscribe header. The token in
// the URL is the proof; no session is needed. GET is deliberately not handled,
// so link scanners can't unsubscribe anyone (people use /email/unsubscribe).

const TOKEN = /^[A-Za-z0-9_-]{32,128}$/;
const NO_STORE = { "Cache-Control": "no-store" };

export async function POST(request: Request) {
  const token = new URL(request.url).searchParams.get("t");
  if (!token || !TOKEN.test(token)) {
    return Response.json({ ok: false, error: "This link has expired." }, { status: 400, headers: NO_STORE });
  }
  const supabase = await createPublicClient();
  const { data, error } = await supabase.rpc("email_unsubscribe", { unsubscribe_token: token });
  if (error) {
    console.error("One-click email_unsubscribe failed:", error.code);
    return Response.json({ ok: false, error: "Couldn't unsubscribe. Please try again." }, { status: 500, headers: NO_STORE });
  }
  // An unknown token still answers 200: there's nothing for the mail client to retry.
  return Response.json({ ok: data === "digest" || data === "notifications" }, { headers: NO_STORE });
}
