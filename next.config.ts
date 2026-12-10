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
  },
};

export default nextConfig;
