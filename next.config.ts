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

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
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
  // Basic hardening for every response. No script-src/connect-src/img-src
  // directives, so Next's inline scripts, Supabase calls, next/image and the
  // WebGL scenes are unaffected. Vercel adds HSTS itself.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'" },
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
