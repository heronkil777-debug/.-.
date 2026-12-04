import { exigirJogador } from "@/lib/sessao";
import { Casca } from "@/lib/vista/Casca";
import { FichaViva } from "@/lib/vista/FichaViva";

export const dynamic = "force-dynamic";

export default async function MinhaFicha() {
  const { personagemId } = await exigirJogador();
  return (
    <Casca papel="jogador" titulo="Minha ficha">
      <FichaViva id={personagemId} mestre={false} aviso="Sua ficha guarda tudo de uma sessão para a outra. Nada reseta sozinho — nem vida, nem esforço, nem sanidade." />
    </Casca>
  );
}
