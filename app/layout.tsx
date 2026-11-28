import type { Metadata, Viewport } from "next";
import "@fontsource-variable/bricolage-grotesque/standard.css";
import "@fontsource/instrument-sans/400.css";
import "@fontsource/instrument-sans/500.css";
import "@fontsource/instrument-sans/600.css";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/500.css";
import { ProvedorExperiencia } from "@/components/provedor-experiencia";
import { SiteHeader } from "@/components/site-header";
import { FiltroLiquido } from "@/components/filtro-liquido";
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
  themeColor: "#0a0908",
  colorScheme: "dark",
};

/**
 * Marca o documento ANTES da primeira pintura.
 *
 * O CSS só esconde o que vai surgir quando `.js` está presente. Sem este
 * script, um navegador sem JS mostraria a página inteira — e um navegador com
 * JS mostraria um flash de conteúdo antes de esconder. Rodando aqui, o
 * conteúdo já nasce no estado certo.
 */
const MARCA_JS = `document.documentElement.classList.add('js')`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: MARCA_JS }} />
      </head>
      <body>
        <div className="cenario" aria-hidden="true" />
        <div className="progresso" aria-hidden="true" />
        <div className="fio" aria-hidden="true" />
        <FiltroLiquido />

        <SiteHeader />
        <main className="wrap">{children}</main>

        <footer className="rodape">
          <span className="rodape-txt">
            <b>MESA</b> · caderno de degustação
          </span>
          <span className="rodape-txt">escala SCA · 0–100</span>
          <span className="rodape-txt">arquivo aberto</span>
        </footer>

        <ProvedorExperiencia />
      </body>
    </html>
  );
}
