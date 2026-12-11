import type { NextConfig } from "next";
const site = process.env.SITE_URL || "http://localhost:3000";
const nextConfig: NextConfig = {
  // Standalone output is used by the Vultr Docker image; Cloudflare cannot.
  output: process.env.NEXT_OUTPUT_STANDALONE === "1" ? "standalone" : undefined,
  reactStrictMode: true,
  // E2E (and local tooling) run against 127.0.0.1; without this Next blocks
  // dev resources (HMR/hydration bundles) from that origin in development.
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  poweredByHeader: false,
  productionBrowserSourceMaps: false,
  images: { dangerouslyAllowSVG: false, dangerouslyAllowLocalIP: false, remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com" }] },
  experimental: { serverActions: { bodySizeLimit: "1mb", allowedOrigins: [new URL(site).origin] } },
  async headers() {
    return [
      { source: "/(.*)", headers: [
        { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
        { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
        { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
        { key: "X-DNS-Prefetch-Control", value: "off" }
      ] },
      { source: "/dashboard/:path*", headers: [{ key: "Cache-Control", value: "private, no-store" }] },
      { source: "/events/:path*", headers: [{ key: "Cache-Control", value: "private, no-store" }] },
      { source: "/admin/:path*", headers: [{ key: "Cache-Control", value: "private, no-store" }] }
    ];
  }
};
export default nextConfig;
