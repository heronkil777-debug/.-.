import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";

import { casa } from "@/lib/estudio";
import "./globals.css";

/**
 * Fontes servidas pelo projeto — sem Google, sem CLS.
 * Archivo nos títulos (grotesca de sinalização) e Space Mono nos números,
 * porque preço e prazo aqui são dado técnico, não enfeite.
 */
const texto = localFont({
  src: [
    { path: "../public/fonts/archivo-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../public/fonts/archivo-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "../public/fonts/archivo-latin-600-normal.woff2", weight: "600", style: "normal" },
    { path: "../public/fonts/archivo-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  variable: "--fonte-texto",
  display: "swap",
  fallback: ["system-ui", "sans-serif"],
});

const mono = localFont({
  src: [
    { path: "../public/fonts/space-mono-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../public/fonts/space-mono-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  variable: "--fonte-mono",
  display: "swap",
  fallback: ["ui-monospace", "monospace"],
});

const descricao = `${casa.tipo} em ${casa.cidade}. Polimento de correção a partir de R$ 1.200, proteção cerâmica a partir de R$ 2.400 e restauração de interior a partir de R$ 900. Preço e prazo na página, sem cadastro.`;

export const metadata: Metadata = {
  metadataBase: new URL("https://atelier-verniz.vercel.app"),
  title: `${casa.nome} — ${casa.tipo}`,
  description: descricao,
  applicationName: casa.nome,
  openGraph: {
    title: `${casa.nome} — polimento, cerâmica e interior`,
    description: descricao,
    type: "website",
    locale: "pt_BR",
    siteName: casa.nome,
    images: [
      {
        url: "/images/capa.jpg",
        width: 1536,
        height: 1024,
        alt: "Porta de esportivo com a pintura espelhando o galpão",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${casa.nome} — ${casa.tipo}`,
    description: descricao,
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#1C1F24",
  width: "device-width",
  initialScale: 1,
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "AutoDetailing",
  name: casa.nome,
  description: descricao,
  image: "/images/capa.jpg",
  priceRange: "R$ 900 – R$ 4.500",
  telephone: casa.telefone,
  address: {
    "@type": "PostalAddress",
    streetAddress: casa.endereco,
    addressLocality: casa.cidade,
    addressRegion: casa.estado,
    addressCountry: "BR",
  },
  openingHoursSpecification: [
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
      opens: "08:00",
      closes: "18:00",
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" className={`${texto.variable} ${mono.variable}`}>
      <body>
        {children}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </body>
    </html>
  );
}
