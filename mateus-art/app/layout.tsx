import type { Metadata } from "next";
import "./globals.css";
import { lerConteudo } from "@/lib/dados";
import { Topo } from "@/lib/vista/Topo";
import { Rodape } from "@/lib/vista/Rodape";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { perfil } = await lerConteudo();
  const nome = perfil.nome || "Mateus";
  const titulo = `${nome} — comissões de arte`;
  return {
    metadataBase: new URL(process.env.SITE_URL ?? "http://localhost:3900"),
    title: titulo,
    description: `${perfil.titulo}. ${perfil.estilo}`,
    openGraph: {
      title: titulo,
      description: perfil.estilo,
      type: "website",
      images: perfil.foto ? [perfil.foto] : undefined,
    },
    icons: { icon: "/icone.svg" },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { perfil } = await lerConteudo();
  return (
    <html
      lang="pt-BR"
      data-tema={perfil.tema === "escuro" ? "escuro" : "claro"}
      data-fonte={perfil.fonte}
      data-paleta={perfil.paleta}
    >
      <body>
        <Topo perfil={perfil} />
        <main>{children}</main>
        <Rodape perfil={perfil} />
      </body>
    </html>
  );
}
