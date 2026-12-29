import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false,
  // Every page is rendered per visitor (their own orders, CSP nonce), so there is no static shell to cache.
  cacheComponents: false,
  poweredByHeader: false,
  // Lets a real phone on the same network open the dev server, e.g. DEV_ORIGIN=192.168.1.20
  allowedDevOrigins: process.env.DEV_ORIGIN ? [process.env.DEV_ORIGIN] : [],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async redirects() {
    // The kitchen's first address, for anyone who saved it.
    return [{ source: "/k", destination: "/kitchen", permanent: false }];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          // Other sites do not need to know which table or screen a visitor came from.
          { key: "Referrer-Policy", value: "same-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Strict-Transport-Security", value: "max-age=31536000" },
        ],
      },
    ];
  },
};

export default nextConfig;
