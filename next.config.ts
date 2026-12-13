import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pages read the session cookie and the local store on each request.
  cacheComponents: false,
  // The preview proxy forwards its own host, so Server Actions need these.
  allowedDevOrigins: ["*.agent37.app", "*.freebuff.site"],
  experimental: {
    serverActions: {
      allowedOrigins: ["**.agent37.app", "**.freebuff.site"],
    },
    // Keep a page the user just visited in the client cache, so going back
    // to the feed does not fetch it again.
    staleTimes: { dynamic: 30, static: 180 },
    optimizePackageImports: ["lucide-react"],
  },
  /**
   * Small, safe headers for every answer. No frame, no guessed file type,
   * no extra browser powers, and HTTPS only.
   */
  async headers() {
    const common = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      {
        key: "Permissions-Policy",
        value: "camera=(), microphone=(), geolocation=(), payment=()",
      },
      {
        key: "Strict-Transport-Security",
        value: "max-age=63072000; includeSubDomains; preload",
      },
    ];
    return [{ source: "/:path*", headers: common }];
  },
};

export default nextConfig;
