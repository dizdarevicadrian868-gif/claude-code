import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Share-card route reads these font files at runtime.
  outputFileTracingIncludes: { "/api/scent-card": ["./assets/fonts/**"], "/credits": ["./data/perfume-images.csv"] },
};

export default nextConfig;
