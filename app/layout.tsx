import type { Metadata, Viewport } from "next";

// fontes auto-hospedadas: a build não depende de fonts.googleapis.com
import "@fontsource-variable/inter";
import "@fontsource-variable/manrope";

import "./globals.css";

export const metadata: Metadata = {
  title: "Vitrine — catálogo musical diário",
  description:
    "Escolha de 1 a 25 artistas e receba todo dia um catálogo novo, com favoritas voltando no intervalo que você definir.",
  applicationName: "Vitrine",
};

export const viewport: Viewport = {
  themeColor: "#0a0a10",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" data-reduced-glass="false">
      <body>{children}</body>
    </html>
  );
}
