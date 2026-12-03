import type { NextConfig } from "next";
import path from "node:path";

const vazio = path.resolve(__dirname, "stubs/vazio.js");

const nextConfig: NextConfig = {
  trailingSlash: false,
  outputFileTracingRoot: __dirname,
  // kokoro-js / vits-web rodam no navegador; o vits-web importa 'fs' e 'path'
  // por causa do shim de Node, que nunca é usado no browser.
  turbopack: {},
  serverExternalPackages: ["@diffusionstudio/vits-web"],
  webpack: (config) => {
    config.resolve.fallback = { ...config.resolve.fallback, fs: vazio, path: vazio };
    return config;
  },
};

export default nextConfig;
