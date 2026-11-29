import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  trailingSlash: false,
  // O repositório tem mais de um projeto (site da Fornalha na raiz, Última
  // Chapa em ultima-chapa/). Fixar a raiz evita o Next subir um nível.
  outputFileTracingRoot: __dirname,
};

export default nextConfig;
