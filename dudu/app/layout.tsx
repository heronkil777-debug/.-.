import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { casa } from "@/lib/loja";
import "./globals.css";

const titulo = localFont({
  src: "../public/fonts/alfa-slab-one-latin-400-normal.woff2",
  weight: "400",
  display: "swap",
  variable: "--fonte-titulo",
});

const estreito = localFont({
  src: [
    { path: "../public/fonts/barlow-condensed-latin-600-normal.woff2", weight: "600" },
    { path: "../public/fonts/barlow-condensed-latin-700-normal.woff2", weight: "700" },
  ],
  display: "swap",
  variable: "--fonte-estreita",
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
  title: `${casa.nome} — hambúrguer na chapa, ${casa.endereco.bairro}`,
  description:
    "Hambúrguer do Du: lanche na chapa, entrega no bairro e pedido direto no WhatsApp. Cardápio com foto, preço e promoção do dia.",
  metadataBase: new URL("https://hamburguer-do-du.vercel.app"),
  openGraph: {
    title: `${casa.nome} — hambúrguer de bairro`,
    description: "Cardápio com foto, pedido no WhatsApp e entrega no bairro.",
    type: "website",
    locale: "pt_BR",
    images: ["/images/capa.jpg"],
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#150707",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const ficha = {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    name: casa.nome,
    servesCuisine: ["Hamburgueria", "Lanches"],
    priceRange: "R$ 10 a R$ 40",
    telephone: `+${casa.zap}`,
    address: {
      "@type": "PostalAddress",
      streetAddress: casa.endereco.rua,
      addressLocality: casa.endereco.cidade,
      addressRegion: casa.endereco.uf,
      postalCode: casa.endereco.cep,
      addressCountry: "BR",
    },
    image: "/images/capa.jpg",
  };

  return (
    <html lang="pt-BR" className={`${titulo.variable} ${estreito.variable} ${texto.variable}`}>
      <body>
        {children}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(ficha) }}
        />
      </body>
    </html>
  );
}
