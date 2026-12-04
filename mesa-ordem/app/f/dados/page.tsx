import { exigirJogador } from "@/lib/sessao";
import { acervoDoJogador } from "@/lib/dados";
import { Casca } from "@/lib/vista/Casca";
import { DadosLivres } from "@/lib/vista/DadosLivres";
import { TestesDePericia } from "@/lib/vista/TestesDePericia";
import { HistoricoDeDados } from "@/lib/vista/HistoricoDeDados";

export const dynamic = "force-dynamic";

export default async function DadosDoJogador() {
  const { campanha, personagemId } = await exigirJogador();
  const acervo = await acervoDoJogador(campanha.id, personagemId);

  return (
    <Casca papel="jogador" titulo="Dados">
      <div className="grade grade-2">
        <TestesDePericia
          personagens={acervo.personagens}
          pericias={acervo.pericias}
          personagemInicial={personagemId}
          dtPadrao={0}
        />
        <DadosLivres rotuloInicial={acervo.personagens[0]?.nome ?? "Jogador"} />
      </div>
      <div style={{ marginTop: "0.7rem" }}>
        <HistoricoDeDados rolagens={acervo.rolagens} quantas={14} />
      </div>
    </Casca>
  );
}
