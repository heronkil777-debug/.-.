import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  trailingSlash: false,
  outputFileTracingRoot: __dirname,
  turbopack: {},
};

export default nextConfig;
