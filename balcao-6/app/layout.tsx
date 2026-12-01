import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { dataDeHoje, lugar, pecasRestantes } from "@/lib/balcao";

/* Serifa de jornal — a letra do menu, não letra de pincel. */
const titulo = localFont({
  src: [
    { path: "../public/fonts/instrument-serif-400.woff2", weight: "400", style: "normal" },
    { path: "../public/fonts/instrument-serif-400-italic.woff2", weight: "400", style: "italic" },
  ],
  variable: "--fonte-titulo",
  display: "swap",
  preload: true,
});

/* Texto limpo, pensado para celular no metrô. */
const texto = localFont({
  src: [
    { path: "../public/fonts/inter-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../public/fonts/inter-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "../public/fonts/inter-latin-600-normal.woff2", weight: "600", style: "normal" },
    { path: "../public/fonts/inter-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  variable: "--fonte-texto",
  display: "swap",
  preload: true,
});

const descricao = `Sushi bar de seis lugares em ${lugar.bairro}. Menu do dia, corte na frente de quem senta. ${lugar.dias}, ${lugar.horario}.`;

export const metadata: Metadata = {
  metadataBase: new URL("https://balcao-6.vercel.app"),
  title: `${lugar.nome} — ${dataDeHoje}`,
  description: descricao,
  applicationName: lugar.nome,
  openGraph: {
    title: `${lugar.nome} — ${dataDeHoje}`,
    description: descricao,
    type: "website",
    locale: "pt_BR",
    siteName: lugar.nome,
    images: [
      {
        url: "/images/corte.jpg",
        width: 1536,
        height: 1024,
        alt: "Mãos cortando peixe no balcão de madeira clara, arroz fumegando ao fundo",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${lugar.nome} — ${dataDeHoje}`,
    description: descricao,
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#171512",
  width: "device-width",
  initialScale: 1,
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Restaurant",
  name: lugar.nome,
  description: descricao,
  image: "/images/corte.jpg",
  servesCuisine: "Japonesa, sushi",
  priceRange: "$$$",
  telephone: lugar.telefone,
  address: {
    "@type": "PostalAddress",
    streetAddress: `${lugar.endereco}, ${lugar.bairro}`,
    addressLocality: "São Paulo",
    addressRegion: "SP",
    addressCountry: "BR",
  },
  openingHoursSpecification: [
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
      opens: "19:00",
      closes: "23:00",
    },
  ],
  acceptsReservations: "True",
  hasMap: lugar.endereco,
  additionalProperty: [
    { "@type": "PropertyValue", name: "Lugares no balcão", value: lugar.capacidade },
    { "@type": "PropertyValue", name: "Peças no menu hoje", value: pecasRestantes },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${titulo.variable} ${texto.variable}`}>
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
