import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Paths anyone may open without signing in. Everything else (notably
 * /dashboard/**) redirects signed-out visitors to sign in, then back.
 * - the landing page, the privacy page and the auth pages
 * - the catalogue, each dossier (/startups/<slug>, not deeper paths) and public search (/api/search)
 * - the open roles board (/roles)
 * - email links (/email/*: unsubscribe, verify a secondary address), one-click
 *   unsubscribe (/api/email/unsubscribe) and the cron routes (/api/cron/*,
 *   which check their own bearer secret)
 * - metadata routes: sitemap, robots, icons and Open Graph images
 */
function isPublic(path: string) {
  return (
    path === "/" ||
    path === "/privacy" ||
    // The internal 404 target that hidden /admin paths are rewritten to.
    path === "/__not-found" ||
    /^\/events(\/[^/]+)?\/?$/.test(path) ||
    path === "/api/search" ||
    path === "/roles" ||
    /^\/email\/[^/]+\/?$/.test(path) ||
    path === "/api/email/unsubscribe" ||
    /^\/api\/cron\/[^/]+\/?$/.test(path) ||
    /^\/startups(\/[^/]+)?\/?$/.test(path) ||
    path.startsWith("/auth") ||
    path === "/sitemap.xml" ||
    path === "/robots.txt" ||
    path === "/manifest.webmanifest" ||
    /^\/(icon|apple-icon|opengraph-image|twitter-image)(?:[-.][^/]*)?$/.test(path) ||
    /^\/startups\/[^/]+\/(opengraph-image|twitter-image)(?:[-.][^/]*)?$/.test(path)
  );
}

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });
  // Cache-Control and friends that @supabase/ssr asks for whenever it writes
  // refreshed session cookies, so no shared cache stores a response that
  // carries someone's session. Merged, because setAll can run more than once.
  const authHeaders: Record<string, string> = {};

  // With Fluid compute, don't put this client in a global environment
  // variable. Always create a new one on each request.
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
          Object.assign(authHeaders, headers ?? {});
          Object.entries(authHeaders).forEach(([key, value]) => supabaseResponse.headers.set(key, value));
        },
      },
    },
  );

  // Do not run code between createServerClient and
  // supabase.auth.getClaims(). A simple mistake could make it very hard to debug
  // issues with users being randomly logged out.

  // IMPORTANT: If you remove getClaims() and you use server-side rendering
  // with the Supabase client, your users may be randomly logged out.
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims;

  const path = request.nextUrl.pathname;

  // /admin is hidden: it answers exactly like a path that doesn't exist.
  // Signed out, that's the usual sign-in redirect (below); signed in without
  // being on the admin allowlist, the site's ordinary 404, before any of the
  // page renders. The pages and the database check again (requireAdmin,
  // private.is_admin).
  if (user && (path === "/admin" || path.startsWith("/admin/"))) {
    let allowed = false;
    if (typeof user.sub === "string") {
      const { data: admin } = await supabase.from("admins").select("user_id").eq("user_id", user.sub).maybeSingle();
      allowed = Boolean(admin);
    }
    if (!allowed) {
      const url = request.nextUrl.clone();
      url.pathname = "/__not-found";
      url.search = "";
      const hidden = NextResponse.rewrite(url, { request });
      supabaseResponse.cookies.getAll().forEach((cookie) => hidden.cookies.set(cookie));
      Object.entries(authHeaders).forEach(([key, value]) => hidden.headers.set(key, value));
      hidden.headers.set("Cache-Control", "private, no-store");
      return hidden;
    }
    // Admin tools need a two-factor session (requireAdmin and RLS decide): send
    // page visits to the code first, so no admin page starts to render.
    if (request.method === "GET" && user.aal !== "aal2") {
      const url = request.nextUrl.clone();
      url.pathname = "/auth/two-factor";
      url.search = "";
      url.searchParams.set("next", `${path}${request.nextUrl.search}`);
      const redirect = NextResponse.redirect(url);
      supabaseResponse.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
      Object.entries(authHeaders).forEach(([key, value]) => redirect.headers.set(key, value));
      return redirect;
    }
  }

  if (!user && !isPublic(path)) {
    // Signed out: sign in first, then come back here (same-site paths only;
    // the sign-in form re-checks ?next= with safeNextPath()).
    const url = request.nextUrl.clone();
    url.pathname = "/auth/login";
    url.search = "";
    url.searchParams.set("next", `${path}${request.nextUrl.search}`);
    const redirect = NextResponse.redirect(url);
    // Keep any refreshed session cookies (and their no-store headers) on the redirect.
    supabaseResponse.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    Object.entries(authHeaders).forEach(([key, value]) => redirect.headers.set(key, value));
    return redirect;
  }

  // Legacy /startups/<uuid> links: a real 308 to /startups/<slug>. RLS decides
  // what this session may see (listed startups, or the owner's own); anything
  // else falls through to the page, which 404s.
  const legacy = /^\/startups\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/?$/i.exec(path);
  if (legacy) {
    const { data: startup } = await supabase.from("startups").select("slug").eq("id", legacy[1].toLowerCase()).maybeSingle();
    if (startup && typeof startup.slug === "string" && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(startup.slug)) {
      const redirect = NextResponse.redirect(new URL(`/startups/${startup.slug}`, request.url), 308);
      supabaseResponse.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
      Object.entries(authHeaders).forEach(([key, value]) => redirect.headers.set(key, value));
      return redirect;
    }
  }

  // IMPORTANT: You *must* return the supabaseResponse object as it is.
  // If you're creating a new response object with NextResponse.next() make sure to:
  // 1. Pass the request in it, like so:
  //    const myNewResponse = NextResponse.next({ request })
  // 2. Copy over the cookies, like so:
  //    myNewResponse.cookies.setAll(supabaseResponse.cookies.getAll())
  // 3. Change the myNewResponse object to fit your needs, but avoid changing
  //    the cookies!
  // 4. Finally:
  //    return myNewResponse
  // If this is not done, you may be causing the browser and server to go out
  // of sync and terminate the user's session prematurely!

  return supabaseResponse;
}
