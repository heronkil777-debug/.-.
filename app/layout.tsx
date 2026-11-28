import type { Metadata, Viewport } from "next";
import "@fontsource/instrument-serif/400.css";
import "@fontsource/instrument-serif/400-italic.css";
import "@fontsource/fraunces/400.css";
import "@fontsource/fraunces/600.css";
import "@fontsource/ibm-plex-mono/400.css";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "MESA — caderno de degustação",
    template: "%s · MESA",
  },
  description:
    "Fichas de prova de café com nota na escala SCA, método, ratio e memória sensorial.",
};

export const viewport: Viewport = {
  themeColor: "#0c0a09",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>
        <SiteHeader />
        <main className="wrap">{children}</main>
        <footer className="rodape">
          <span className="rodape-txt">
            <b>MESA</b> · caderno de degustação
          </span>
          <span className="rodape-txt">escala SCA · 0–100</span>
          <span className="rodape-txt">arquivo aberto</span>
        </footer>
      </body>
    </html>
  );
}
