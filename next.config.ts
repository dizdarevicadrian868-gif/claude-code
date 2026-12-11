import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Share-card route reads these font files at runtime.
  outputFileTracingIncludes: { "/api/scent-card": ["./assets/fonts/**"] },
};

export default nextConfig;
