import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Vercel image optimization returns 402 (OPTIMIZED_IMAGE_REQUEST_PAYMENT_REQUIRED)
  // for many tile widths, which paints a white broken-image box over the art.
  // Serve the original files from /art instead.
  images: {
    unoptimized: true,
  },
  // Static pages otherwise advertise s-maxage for a year. The preview proxy
  // honors that and keeps HTML after a rebuild, so the phone loads chunk URLs
  // that no longer exist and Next shows its reload error.
  async headers() {
    const noStore = [
      { key: "Cache-Control", value: "private, no-cache, no-store, max-age=0, must-revalidate" },
      { key: "CDN-Cache-Control", value: "no-store" },
    ];
    return [
      { source: "/", headers: noStore },
      { source: "/((?!_next/static|_next/image).*)", headers: noStore },
    ];
  },
  // Catalogue JSON is read from disk at runtime. Include it in the serverless bundle.
  outputFileTracingIncludes: {
    "/*": ["./data/catalogues/**/*"],
    "/games/[slug]": ["./data/catalogues/**/*"],
    "/games/[slug]/[service]": ["./data/catalogues/**/*"],
    "/api/marketplace": ["./data/catalogues/**/*"],
  },
  async redirects() {
    return [
      { source: "/games/wow-classic-fresh", destination: "/games", permanent: true },
      { source: "/games/wow-classic-fresh/:path*", destination: "/games", permanent: true },
      { source: "/games/season-of-discovery", destination: "/games", permanent: true },
      { source: "/games/season-of-discovery/:path*", destination: "/games", permanent: true },
      { source: "/accounts/wow-classic-fresh", destination: "/games", permanent: true },
      { source: "/accounts/season-of-discovery", destination: "/games", permanent: true },
      { source: "/currency/wow-classic-fresh", destination: "/games", permanent: true },
      { source: "/currency/season-of-discovery", destination: "/games", permanent: true },
      { source: "/coaching/wow-classic-fresh", destination: "/games", permanent: true },
      { source: "/coaching/season-of-discovery", destination: "/games", permanent: true },
    ];
  },
  allowedDevOrigins: ["127.0.0.1"],
  devIndicators: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
