import { exigirMestre } from "@/lib/sessao";
import { acervoDoMestre } from "@/lib/dados";
import { Casca } from "@/lib/vista/Casca";
import { Handouts } from "@/lib/vista/Handouts";

export const dynamic = "force-dynamic";

export default async function HandoutsDoMestre() {
  const campanha = await exigirMestre();
  const a = await acervoDoMestre(campanha.id);

  return (
    <Casca papel="mestre" titulo="Handouts">
      <Handouts handouts={a.handouts} personagens={a.personagens} mestre />
    </Casca>
  );
}
