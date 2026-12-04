import { exigirJogador } from "@/lib/sessao";
import { Casca } from "@/lib/vista/Casca";
import { DadosLivres } from "@/lib/vista/DadosLivres";

export const dynamic = "force-dynamic";

export default async function DadosDoJogador() {
  await exigirJogador();
  return (
    <Casca papel="jogador" titulo="Dados">
      <DadosLivres rotuloInicial="Jogador" />
    </Casca>
  );
}
