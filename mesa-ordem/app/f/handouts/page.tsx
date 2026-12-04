import { exigirJogador } from "@/lib/sessao";
import { acervoDoJogador } from "@/lib/dados";
import { Casca } from "@/lib/vista/Casca";
import { Handouts } from "@/lib/vista/Handouts";

export const dynamic = "force-dynamic";

export default async function HandoutsDoJogador() {
  const { campanha, personagemId } = await exigirJogador();
  const a = await acervoDoJogador(campanha.id, personagemId);

  return (
    <Casca papel="jogador" titulo="Handouts">
      <Handouts handouts={a.handouts} personagens={a.personagens} mestre={false} />
    </Casca>
  );
}
