import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirMestre } from "@/lib/sessao";
import { acervoDoMestre } from "@/lib/dados";
import { Casca } from "@/lib/vista/Casca";
import { FichaViva } from "@/lib/vista/FichaViva";
import { CodigoDoJogador } from "@/lib/vista/CodigoDoJogador";

export const dynamic = "force-dynamic";

export default async function FichaDoMestre({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const campanha = await exigirMestre();
  const a = await acervoDoMestre(campanha.id);
  const p = a.personagens.find((x) => x.id === id);
  if (!p) notFound();

  return (
    <Casca
      papel="mestre"
      titulo={p.classe === "combatente" ? p.nome : p.nome}
      acoes={
        <>
          <Link className="botao pequeno" href="/m/fichas">
            ← todas
          </Link>
          <Link className="botao pequeno" href="/m/combate">
            combate
          </Link>
        </>
      }
    >
      <FichaViva
        id={id}
        mestre
        aviso="Você é o mestre: pode corrigir qualquer número aqui. O jogador vê a mudança na hora."
        codigo={<CodigoDoJogador codigo={p.codigo} nome={p.nome} />}
      />
    </Casca>
  );
}
