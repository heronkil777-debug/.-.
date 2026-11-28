import type { NextConfig } from "next";

const config: NextConfig = {
  // O preview roda atrás de proxy (host diferente): origens de dev liberadas.
  allowedDevOrigins: ["*"],
  images: { remotePatterns: [{ protocol: "https", hostname: "i.scdn.co" }, { protocol: "https", hostname: "i.ytimg.com" }] },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // o app é pensado para rodar embutido no preview; nada de bloquear frame
          { key: "X-Frame-Options", value: "ALLOWALL" },
          { key: "Content-Security-Policy", value: "frame-ancestors *" },
        ],
      },
    ];
  },
};

export default config;
