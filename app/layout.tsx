import type { Metadata, Viewport } from "next";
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
  themeColor: "#17120F",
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
          <span>MESA · caderno de degustação</span>
          <span>escala SCA · 0–100</span>
        </footer>
      </body>
    </html>
  );
}
