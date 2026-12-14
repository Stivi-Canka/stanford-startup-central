import type { NextConfig } from "next";

// Logos load from this project's own Supabase Storage (the one allowed outside
// asset source). Only the public startup-logos bucket is allowed.
const supabaseHost = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").hostname;
  } catch {
    return "mwwtxtutudpqququrbkd.supabase.co";
  }
})();

const isDev = process.env.NODE_ENV === "development";

// Enforced Content-Security-Policy allowlist (verified with 0 violations across
// routes in Report-Only mode). Next.js's inline bootstrap scripts and styles
// need 'unsafe-inline' (no nonces: they would make every page dynamic under
// cacheComponents); React needs 'unsafe-eval' only in development.
// Supabase: REST, Auth and Storage over https, Realtime over wss, logos as images.
const CSP_ALLOWLIST = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: https://${supabaseHost}`,
  "font-src 'self'",
  `connect-src 'self' https://${supabaseHost} wss://${supabaseHost}${isDev ? " ws:" : ""}`,
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "object-src 'none'",
  "form-action 'self'",
].join("; ");

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Logo paths are never reused (each upload gets a fresh name), so an
    // optimized copy can be kept for a year.
    minimumCacheTTL: 31_536_000,
    remotePatterns: [
      { protocol: "https", hostname: supabaseHost, pathname: "/storage/v1/object/public/startup-logos/**" },
    ],
  },
  experimental: {
    serverActions: {
      // Logo uploads go through a Server Action: 1 MB files plus multipart overhead.
      // Resumes (5 MB) upload straight to Storage instead (lib/resume-upload.ts).
      bodySizeLimit: "1.2mb",
    },
  },
  // Security headers for every response: enforced CSP allowlist, nosniff,
  // Referrer-Policy, X-Frame-Options, COOP (keeps other sites' windows out of
  // this browsing context group) and Permissions-Policy. Vercel adds HSTS itself.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: CSP_ALLOWLIST },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()" },
        ],
      },
    ];
  },
  async redirects() {
    return [
      // Pages that no longer exist.
      { source: "/founders", destination: "/", permanent: false },
      { source: "/protected", destination: "/dashboard", permanent: false },
      { source: "/protected/:path*", destination: "/dashboard", permanent: false },
      // Adding and editing a startup moved to the founder dashboard.
      { source: "/startups/new", destination: "/dashboard", permanent: false },
      { source: "/startups/:id/edit", destination: "/dashboard", permanent: false },
    ];
  },
};

export default nextConfig;
