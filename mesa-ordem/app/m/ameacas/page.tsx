import { exigirMestre } from "@/lib/sessao";
import { acervoDoMestre } from "@/lib/dados";
import { Casca } from "@/lib/vista/Casca";
import { Cofre } from "@/lib/vista/Cofre";

export const dynamic = "force-dynamic";

export default async function Ameacas() {
  const campanha = await exigirMestre();
  const a = await acervoDoMestre(campanha.id);

  return (
    <Casca papel="mestre" titulo="Ameaças">
      <Cofre
        tabela="ameaca"
        registros={a.ameacas}
        tipo="ameaca"
        vazio="Sua biblioteca está vazia. Guarde aqui as fichas de ameaça que você cria: elas se repetem de uma sessão para outra."
      />
    </Casca>
  );
}
