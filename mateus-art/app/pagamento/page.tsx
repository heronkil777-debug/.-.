import Link from "next/link";
import { lerConteudo } from "@/lib/dados";
import { calcularPedido, dinheiro } from "@/lib/pedido";
import { PagamentoTela } from "@/lib/vista/PagamentoTela";
import { Surgir } from "@/lib/vista/Surgir";

export const dynamic = "force-dynamic";

export const metadata = { title: "Como pagar — Mateus" };

export default async function PagamentoPagina({
  searchParams,
}: {
  searchParams: Promise<{ s?: string; p?: string; v?: string; n?: string }>;
}) {
  const { pagamento, pacotes, servicos } = await lerConteudo();
  const q = await searchParams;
  const exemplo = pacotes.find((p) => p.destaque)?.preco ?? pacotes[0]?.preco ?? 120;

  /* a montagem manda a escolha pela URL: assim o QR já nasce com o valor
     certo, em vez de o cliente digitar o número na hora de pagar */
  const pacote = pacotes.find((p) => p.id === q.p) ?? null;
  const escolhidos = (q.s ?? "")
    .split(",")
    .filter(Boolean)
    .map((id) => servicos.find((s) => s.id === id))
    .filter((s): s is (typeof servicos)[number] => Boolean(s))
    .map((s) => ({ nome: s.nome, preco: s.preco }));

  const conta = calcularPedido(
    pacote ? { nome: pacote.nome, preco: pacote.preco, inclui: pacote.inclui } : null,
    escolhidos,
  );

  const pedido =
    conta.total > 0
      ? {
          total: conta.total,
          entrada: conta.entrada,
          restante: conta.restante,
          itens: conta.linhas.length,
          modo: q.v === "inteiro" ? ("inteiro" as const) : ("entrada" as const),
          cliente: (q.n ?? "").slice(0, 40),
        }
      : null;

  return (
    <section className="secao">
      <div className="faixa">
        <Surgir>
          <div className="cabeca-pagina">
            <div className="minusculo">como pagar</div>
            <h1>Pix e condições</h1>
            <p className="fraco">
              Metade para começar, metade na entrega — você escolhe pagar a entrada ou o total.
              O pagamento sai do seu banco, pelo Pix: o site só monta o código e o valor. Prazo e
              referências a gente combina na conversa.
            </p>
          </div>
        </Surgir>

        <Surgir atraso={70}>
          <PagamentoTela pagamento={pagamento} exemplo={exemplo} pedido={pedido} />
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
            {pedido
              ? `este é o valor do seu pedido: ${dinheiro(pedido.total)}`
              : `o valor exato sai na montagem (${dinheiro(exemplo)} é só o exemplo do pacote em destaque)`}
          </span>
        </Surgir>
      </div>
    </section>
  );
}
