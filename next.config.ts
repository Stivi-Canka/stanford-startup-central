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
      bodySizeLimit: "1.2mb",
    },
  },
  async redirects() {
    return [
      // Pages that no longer exist.
      { source: "/founders", destination: "/", permanent: false },
      { source: "/protected", destination: "/dashboard", permanent: false },
      { source: "/protected/:path*", destination: "/dashboard", permanent: false },
      // Adding and editing a startup moved to the founder dashboard.
      { source: "/startups/new", destination: "/dashboard", permanent: false },
      { source: "/startups/:id/edit", destination: "/dashboard/startup/edit", permanent: false },
    ];
  },
};

export default nextConfig;
