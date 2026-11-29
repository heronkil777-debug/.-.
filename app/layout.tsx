import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";

import { negocio } from "@/lib/dados";
import { Rodape } from "./components/Rodape";
import { Topo } from "./components/Topo";
import { ZapFlutuante } from "./components/ZapFlutuante";
import "./globals.css";

/**
 * Fontes servidas pelo próprio projeto (next/font/local): sem requisição ao
 * Google, sem CLS e sem dependência de terceiro no ar.
 * Inter no texto, Caveat no que é "feito à mão".
 */
const inter = localFont({
  src: [
    { path: "../public/fonts/inter-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../public/fonts/inter-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "../public/fonts/inter-latin-700-normal.woff2", weight: "700", style: "normal" },
    { path: "../public/fonts/inter-latin-800-normal.woff2", weight: "800", style: "normal" },
  ],
  variable: "--fonte-texto",
  display: "swap",
  fallback: ["system-ui", "sans-serif"],
});

const caveat = localFont({
  src: [
    { path: "../public/fonts/caveat-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../public/fonts/caveat-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  variable: "--fonte-script",
  display: "swap",
  fallback: ["cursive"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://fornalha.vercel.app"),
  title: {
    default: `${negocio.nome} — pizzaria artesanal, forno a lenha`,
    template: `%s — ${negocio.nome}`,
  },
  description: negocio.descricaoCurta,
  openGraph: {
    title: `${negocio.nome} — pizzaria artesanal`,
    description: "Forno a lenha de verdade, massa aberta na mão. 8 anos no bairro.",
    type: "website",
    locale: "pt_BR",
    images: [{ url: "/images/forno.jpg", width: 1536, height: 1024, alt: "Pizza assando no forno a lenha" }],
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#1a1613",
  width: "device-width",
  initialScale: 1,
};

/** Dados estruturados: é isso que faz o Google mostrar horário e endereço. */
const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Restaurant",
  name: negocio.nome,
  servesCuisine: ["Pizza", "Italiana"],
  priceRange: "$$",
  telephone: `+${negocio.whatsapp}`,
  address: {
    "@type": "PostalAddress",
    streetAddress: negocio.endereco.rua,
    addressLocality: negocio.endereco.cidade,
    addressRegion: negocio.endereco.uf,
    addressCountry: "BR",
  },
  image: "/images/forno.jpg",
  openingHoursSpecification: [
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Tuesday", "Wednesday", "Thursday"],
      opens: "18:00",
      closes: "23:00",
    },
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Friday", "Saturday"],
      opens: "18:00",
      closes: "23:30",
    },
    { "@type": "OpeningHoursSpecification", dayOfWeek: ["Sunday"], opens: "18:00", closes: "22:30" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${inter.variable} ${caveat.variable}`}>
      <body>
        <Topo />
        {children}
        <Rodape />
        <ZapFlutuante />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </body>
    </html>
  );
}
