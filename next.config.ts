import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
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
