import { lerConteudo } from "@/lib/dados";
import { Montagem } from "@/lib/vista/Montagem";
import { Surgir } from "@/lib/vista/Surgir";

export const dynamic = "force-dynamic";

export default async function Montar({
  searchParams,
}: {
  searchParams: Promise<{ servicos?: string; pacote?: string }>;
}) {
  const { servicos, pacotes, perfil, categorias, pagamento } = await lerConteudo();
  const q = await searchParams;

  /* ids que vieram da tela de comissões (/montar?servicos=a,b) */
  const pedidos = String(q.servicos ?? "")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
  const validos = pedidos.filter((id) => servicos.some((s) => s.id === id));
  const pacoteInicial = pacotes.some((p) => p.id === q.pacote) ? String(q.pacote) : "";

  return (
    <section className="secao">
      <div className="faixa">
        <Surgir>
          <div className="cabeca-pagina">
            <div className="minusculo">montagem</div>
            <h1>Monte sua comissão</h1>
            <p className="fraco">
              Escolha um pacote ou monte peça por peça. O que o pacote já inclui não é cobrado de
              novo — e o total muda na hora em que você marca ou desmarca.
            </p>
          </div>
        </Surgir>

        <Montagem
          categorias={categorias}
          servicos={servicos}
          pacotes={pacotes}
          perfil={perfil}
          pagamento={pagamento}
          iniciais={validos}
          pacoteInicial={pacoteInicial}
        />
      </div>
    </section>
  );
}
