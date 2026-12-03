import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Nav } from "@/lib/Nav";
import { Player } from "@/lib/Player";
import { Portao } from "@/lib/Portao";

const titulo = localFont({
  src: "../public/fonts/barlow-condensed-latin-700-normal.woff2",
  weight: "700",
  display: "swap",
  variable: "--fonte-titulo",
});

const estreita = localFont({
  src: "../public/fonts/barlow-condensed-latin-600-normal.woff2",
  weight: "600",
  display: "swap",
});

const texto = localFont({
  src: [
    { path: "../public/fonts/rubik-latin-400-normal.woff2", weight: "400" },
    { path: "../public/fonts/rubik-latin-500-normal.woff2", weight: "500" },
    { path: "../public/fonts/rubik-latin-700-normal.woff2", weight: "700" },
  ],
  display: "swap",
  variable: "--fonte-texto",
});

export const metadata: Metadata = {
  title: "Estúdio de Voz — Marcelo",
  description:
    "Cola o texto, escolhe a voz, ouve antes de gerar e baixa em WAV e MP3. No celular.",
  metadataBase: new URL("https://estudio-voz.vercel.app"),
};

export const viewport: Viewport = {
  themeColor: "#0c0906",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${titulo.variable} ${texto.variable} ${estreita.className}`}>
      <body>
        <div className="app">
          <header className="topo">
            <div className="marca">
              <div className="marca-selo" aria-hidden />
              <div className="marca-txt">
                <b>Estúdio de Voz</b>
                <span>narrar é ofício</span>
              </div>
            </div>
          </header>

          <main className="conteudo">
            <Portao>{children}</Portao>
          </main>
        </div>

        <Player />
        <Nav />
      </body>
    </html>
  );
}
