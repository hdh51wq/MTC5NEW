import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/lib/i18n/request.ts");

const nextConfig: NextConfig = {
  output: "standalone",
  outputFileTracingRoot: process.cwd(),
  // Renamed 2026-11-17: /configurateur-3d is now /configurateur-cuisine.
  // Keep the old URL redirecting so bookmarks and shared links don't 404.
  async headers() {
    return [
      {
        source: "/hero-geode/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=86400" },
        ],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/:locale/configurateur-3d",
        destination: "/:locale/configurateur-cuisine",
        permanent: true,
      },
    ];
  },
  experimental: {
    serverActions: {
      ...(process.env.SERVER_ACTIONS_ALLOWED_ORIGINS
        ? {
            allowedOrigins: process.env.SERVER_ACTIONS_ALLOWED_ORIGINS
              .split(",")
              .map((origin) => origin.trim())
              .filter(Boolean),
          }
        : {}),
      bodySizeLimit: "31mb",
    },
  },
  images: {
    // Keep optimized images cached 31 days: the free Vercel
    // transformation quota (5,000) was exhausted on 2026-12-20, so
    // repeat transformations of the same image must be avoided.
    minimumCacheTTL: 2678400,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "placehold.co",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "plus.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "images.pexels.com",
      },
      {
        // Stone lifestyle photos (own storage, 2026-12-15).
        protocol: "https",
        hostname: "mtc-stone-gallery.pages.dev",
      },
    ],
  },
};

export default withNextIntl(nextConfig);
