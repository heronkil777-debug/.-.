import Link from "next/link";
import { lerConteudo } from "@/lib/dados";
import { dinheiro } from "@/lib/pedido";
import { PagamentoTela } from "@/lib/vista/PagamentoTela";
import { Surgir } from "@/lib/vista/Surgir";

export const dynamic = "force-dynamic";

export default async function PagamentoPagina() {
  const { pagamento, pacotes } = await lerConteudo();
  const exemplo = pacotes.find((p) => p.destaque)?.preco ?? pacotes[0]?.preco ?? 120;

  return (
    <section className="secao">
      <div className="faixa">
        <Surgir>
          <div className="cabeca-pagina">
            <div className="minusculo">pagamento</div>
            <h1>Pix e condições</h1>
            <p className="fraco">
              Metade para começar, metade na entrega. Combine o prazo comigo antes de pagar
              qualquer coisa.
            </p>
          </div>
        </Surgir>

        <Surgir atraso={70}>
          <PagamentoTela pagamento={pagamento} exemplo={exemplo} />
        </Surgir>

        <Surgir atraso={140} className="secao-fina">
          <div className="titulo-secao">
            <h2 style={{ fontSize: "1.3rem" }}>Antes de encomendar</h2>
            <span className="apoio">Ler isso evita retrabalho para os dois lados.</span>
          </div>
          <ol className="condicoes">
            {pagamento.condicoes.map((c, i) => (
              <li key={i}>
                <span className="num">{String(i + 1).padStart(2, "0")}</span>
                <span>{c}</span>
              </li>
            ))}
          </ol>
        </Surgir>

        <Surgir className="linha" atraso={200}>
          <Link className="botao acento" href="/montar">
            montar meu pedido
          </Link>
          <span className="fraco" style={{ fontSize: "0.85rem" }}>
            o valor exato sai na montagem ({dinheiro(exemplo)} é só o exemplo do pacote em destaque)
          </span>
        </Surgir>
      </div>
    </section>
  );
}
