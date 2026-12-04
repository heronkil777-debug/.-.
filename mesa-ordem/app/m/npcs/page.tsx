import { exigirMestre } from "@/lib/sessao";
import { acervoDoMestre } from "@/lib/dados";
import { Casca } from "@/lib/vista/Casca";
import { Cofre } from "@/lib/vista/Cofre";

export const dynamic = "force-dynamic";

export default async function Npcs() {
  const campanha = await exigirMestre();
  const a = await acervoDoMestre(campanha.id);

  return (
    <Casca papel="mestre" titulo="NPCs">
      <Cofre
        tabela="npc"
        registros={a.npcs}
        tipo="npc"
        vazio="Nenhum NPC guardado. Nome, retrato e uma anotação — é o que basta para não gaguejar quando o grupo pergunta quem é."
      />
    </Casca>
  );
}
