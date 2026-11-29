import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { lugar, burger, abreAs, dataDaNoite } from "@/lib/noite";

/* Letra de anotação de cozinha: caneta em papel, sem ser infantil. */
const anotacao = localFont({
  src: [
    { path: "../public/fonts/kalam-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../public/fonts/kalam-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  variable: "--fonte-anotacao",
  display: "swap",
});

/* Texto limpo, leitura fácil no celular. */
const texto = localFont({
  src: [
    { path: "../public/fonts/barlow-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../public/fonts/barlow-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "../public/fonts/barlow-latin-600-normal.woff2", weight: "600", style: "normal" },
    { path: "../public/fonts/barlow-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  variable: "--fonte-texto",
  display: "swap",
});

/* Números do passe: preço, lote, horário. */
const passe = localFont({
  src: [
    { path: "../public/fonts/ibm-plex-mono-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../public/fonts/ibm-plex-mono-latin-500-normal.woff2", weight: "500", style: "normal" },
  ],
  variable: "--fonte-passe",
  display: "swap",
});

const titulo = `${lugar.nome} — ${burger.nome}, ${dataDaNoite}`;
const descricao = `Só ${abreAs}. Um burger por noite, lote limitado, retirada no balcão. ${burger.nome}, R$ ${burger.preco}.`;

export const metadata: Metadata = {
  metadataBase: new URL("https://ultimachapa.com.br"),
  title: titulo,
  description: descricao,
  applicationName: lugar.nome,
  authors: [{ name: "Léo" }],
  openGraph: {
    title: titulo,
    description: descricao,
    type: "website",
    locale: "pt_BR",
    siteName: lugar.nome,
    images: [{ url: "/images/capa.jpg", width: 1536, height: 1024, alt: "Burger pronto sobre papel encerado no passe da cozinha" }],
  },
  twitter: { card: "summary_large_image", title: titulo, description: descricao },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#20201E",
  width: "device-width",
  initialScale: 1,
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Restaurant",
  name: lugar.nome,
  description: descricao,
  image: "/images/capa.jpg",
  servesCuisine: "Hamburgueria artesanal",
  priceRange: "$$",
  telephone: `+${lugar.whatsapp}`,
  address: {
    "@type": "PostalAddress",
    streetAddress: lugar.endereco,
    addressLocality: "Presidente Prudente",
    addressRegion: "SP",
    addressCountry: "BR",
  },
  openingHoursSpecification: [
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Thursday", "Friday", "Saturday", "Sunday"],
      opens: "19:00",
      closes: "23:00",
    },
  ],
  sameAs: [lugar.instagramUrl],
  hasMenu: {
    "@type": "Menu",
    hasMenuSection: {
      "@type": "MenuSection",
      name: "Burger da noite",
      hasMenuItem: {
        "@type": "MenuItem",
        name: burger.nome,
        description: burger.resumo,
        offers: {
          "@type": "Offer",
          price: String(burger.preco),
          priceCurrency: "BRL",
          availability: "https://schema.org/LimitedAvailability",
        },
      },
    },
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="pt-BR"
      className={`${anotacao.variable} ${texto.variable} ${passe.variable}`}
    >
      <body>
        {children}
        <script
          type="application/ld+json"
          // eslint-disable-next-line react/no-danger
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </body>
    </html>
  );
}
