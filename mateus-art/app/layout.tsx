import type { Metadata } from "next";
import { cookies } from "next/headers";
import "./globals.css";
import { lerConteudo } from "@/lib/dados";
import { Topo } from "@/lib/vista/Topo";
import { Rodape } from "@/lib/vista/Rodape";
import { SeletorVisual } from "@/lib/vista/SeletorVisual";
import { Coracao, Estrela, Margarida, Brilho, Laco } from "@/lib/vista/Adornos";
import { estaLogado } from "@/lib/sessao";
import { podeVerVisual, visualDaSessao } from "@/lib/servidor/visual";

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

/** Enfeites da colagem. Ficam atrás de tudo e não pegam clique. */
function Enfeites() {
  return (
    <div className="enfeites" aria-hidden="true">
      {/* renda na lateral esquerda (só no computador) */}
      <div className="renda" />

      <Coracao className="enfeite e-c1" tamanho={15} />
      <Coracao className="enfeite e-c2" tamanho={11} />
      <Coracao className="enfeite e-c3" tamanho={18} />
      <Coracao className="enfeite e-c4" tamanho={10} />

      <Margarida className="enfeite e-m1" tamanho={34} />
      <Margarida className="enfeite e-m2" tamanho={26} />
      <Margarida className="enfeite e-m3" tamanho={30} />

      <Estrela className="enfeite e-s1" tamanho={13} />
      <Estrela className="enfeite e-s2" tamanho={10} />
      <Brilho className="enfeite e-b1" tamanho={22} />
      <Brilho className="enfeite e-b2" tamanho={16} />
      <Laco className="enfeite e-l1" tamanho={54} />
    </div>
  );
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { perfil } = await lerConteudo();
  const visual = await visualDaSessao();

  /* o seletor é do dono do site: sessão do painel, ou ?chave=SENHA na URL
     (que vira cookie de visualização por 7 dias) */
  const jarro = await cookies();
  const chave = jarro.get("chave")?.value ?? null;
  const dono = (await estaLogado()) || (await podeVerVisual(chave));

  return (
    <html lang="pt-BR" data-visual={visual}>
      <body>
        <div className="pagina-colagem">
          <Enfeites />
          <div className="folha">
            <Topo perfil={perfil} />
            <main>{children}</main>
            <Rodape perfil={perfil} />
          </div>
          {dono ? <SeletorVisual inicial={visual} /> : null}
        </div>
      </body>
    </html>
  );
}
