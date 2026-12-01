import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";

import { casa } from "@/lib/brasa";
import "./globals.css";

/**
 * Fontes servidas pelo projeto (next/font/local) — nenhuma requisição ao
 * Google, nenhum CLS. Oswald nos títulos (peso de cartaz de açougue) e Inter
 * no texto miúdo.
 */
const titulos = localFont({
  src: [
    { path: "../public/fonts/oswald-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "../public/fonts/oswald-latin-600-normal.woff2", weight: "600", style: "normal" },
    { path: "../public/fonts/oswald-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  variable: "--fonte-titulo",
  display: "swap",
  fallback: ["Impact", "Arial Narrow", "system-ui", "sans-serif"],
});

const texto = localFont({
  src: [
    { path: "../public/fonts/inter-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../public/fonts/inter-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "../public/fonts/inter-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  variable: "--fonte-texto",
  display: "swap",
  fallback: ["system-ui", "sans-serif"],
});

const descricao = `${casa.tipo} em ${casa.bairro}, ${casa.cidade}. Picanha, fraldinha, costela e linguiça na brasa. ${casa.dias}, ${casa.horario}.`;

export const metadata: Metadata = {
  metadataBase: new URL("https://brasa-crua.vercel.app"),
  title: `${casa.nome} — ${casa.tipo} em ${casa.cidade}`,
  description: descricao,
  applicationName: casa.nome,
  openGraph: {
    title: `${casa.nome} — ${casa.tipo}`,
    description: descricao,
    type: "website",
    locale: "pt_BR",
    siteName: casa.nome,
    images: [
      {
        url: "/images/grelha.jpg",
        width: 1536,
        height: 1024,
        alt: "Costela na grelha de ferro sobre a brasa, gordura pingando",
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
  themeColor: "#2B2B2B",
  width: "device-width",
  initialScale: 1,
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Restaurant",
  name: casa.nome,
  description: descricao,
  image: "/images/grelha.jpg",
  servesCuisine: "Churrasco, carnes na brasa",
  priceRange: "$$",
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
      dayOfWeek: ["Friday", "Saturday", "Sunday"],
      opens: "12:00",
      closes: "22:00",
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" className={`${titulos.variable} ${texto.variable}`}>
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
