import { exigirMestre } from "@/lib/sessao";
import { Casca } from "@/lib/vista/Casca";
import { DadosLivres } from "@/lib/vista/DadosLivres";

export const dynamic = "force-dynamic";

export default async function DadosDoMestre() {
  await exigirMestre();
  return (
    <Casca papel="mestre" titulo="Dados">
      <DadosLivres rotuloInicial="Mestre" />
    </Casca>
  );
}
