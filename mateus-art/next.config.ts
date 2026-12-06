import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  trailingSlash: false,
  outputFileTracingRoot: __dirname,
  turbopack: {},
  // sem o selo flutuante do Next no canto das telas
  devIndicators: false,
};

export default nextConfig;
