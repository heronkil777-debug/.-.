import { exigirMestre } from "@/lib/sessao";
import { acervoDoMestre } from "@/lib/dados";
import { Casca } from "@/lib/vista/Casca";
import { DadosLivres } from "@/lib/vista/DadosLivres";
import { TestesDePericia } from "@/lib/vista/TestesDePericia";
import { HistoricoDeDados } from "@/lib/vista/HistoricoDeDados";

export const dynamic = "force-dynamic";

export default async function DadosDoMestre() {
  const campanha = await exigirMestre();
  const acervo = await acervoDoMestre(campanha.id);

  return (
    <Casca papel="mestre" titulo="Dados">
      <div className="grade grade-2">
        <TestesDePericia
          personagens={acervo.personagens}
          pericias={acervo.pericias}
          escolherQuem
        />
        <DadosLivres rotuloInicial="Mestre" />
      </div>
      <div style={{ marginTop: "0.7rem" }}>
        <HistoricoDeDados rolagens={acervo.rolagens} quantas={14} />
      </div>
    </Casca>
  );
}
