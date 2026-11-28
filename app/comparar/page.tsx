import Link from "next/link";
import { buscarArquivo } from "@/lib/supabase";
import { ATRIBUTOS, formatarData, formatarNota, type Prova } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata = { title: "Comparar" };

type Props = { searchParams: Promise<{ a?: string; b?: string }> };

/**
 * Comparação de duas provas.
 *
 * A escolha mora dentro de <details>, e não em dois painéis lado a lado: a
 * página de comparação é sobre os dois cafés escolhidos, não sobre os onze
 * do arquivo. O seletor abre quando se quer trocar, e some quando não.
 */
export default async function CompararPage({ searchParams }: Props) {
  const { a, b } = await searchParams;
  const { provas } = await buscarArquivo();

  const ordenadas = [...provas].sort((x, y) => y.total - x.total);

  const esquerda = provas.find((p) => p.id === a) ?? ordenadas[0] ?? null;
  const direita =
    provas.find((p) => p.id === b) ??
    ordenadas.find((p) => p.id !== esquerda?.id) ??
    null;

  const troca = (alvo: "a" | "b", id: string) => {
    const pa = alvo === "a" ? id : esquerda?.id;
    const pb = alvo === "b" ? id : direita?.id;
    return `/comparar?a=${pa}&b=${pb}`;
  };

  const lados: Array<Prova | null> = [esquerda, direita];

  return (
    <>
      <section className="capa" style={{ paddingBottom: 0 }}>
        <div className="capa-fita">
          <span>
            arquivo <b>· comparar</b>
          </span>
          <span className="fita-linha" aria-hidden="true" />
          <span>lado a lado</span>
        </div>

        <h1 className="titulo" style={{ fontSize: "clamp(2.2rem,6.6vw,5rem)" }}>
          <span className="linha">
            <span style={{ "--i": 0 } as React.CSSProperties}>
              Dois cafés, <span className="grifo">um</span> lado.
            </span>
          </span>
        </h1>

        <div className="capa-base">
          <p className="capa-lede" data-surgir>
            Atributo por atributo, os dois lado a lado. A diferença de total
            quase nunca conta a história toda: um café pode ter mais acidez e
            menos corpo, e empatar na conta final.
          </p>
        </div>
      </section>

      {esquerda && direita ? (
        <section className="bloco" style={{ paddingTop: 30 }}>
          <div className="comparar-palco" data-surgir>
            {lados.map((p, i) => {
              if (!p) return null;
              const outro = i === 0 ? direita : esquerda;
              const delta = p.total - outro.total;

              return (
                <div
                  key={p.id}
                  className="comparar-lado"
                  data-vencedor={p.total > outro.total}
                >
                  <Link href={`/prova/${p.id}`} className="comparar-nome">
                    {p.lote}
                  </Link>
                  <p className="comparar-meta">
                    {p.produtor}
                    <br />
                    {p.metodo} · {p.variedade} · {formatarData(p.data)}
                  </p>

                  <p className="comparar-total">
                    {formatarNota(p.total)}
                    <small>SCA</small>
                  </p>

                  <span
                    className="comparar-delta"
                    data-sinal={
                      delta > 0 ? "mais" : delta < 0 ? "menos" : "igual"
                    }
                  >
                    {delta > 0
                      ? `+${formatarNota(delta)} acima`
                      : delta < 0
                        ? `${formatarNota(delta)} abaixo`
                        : "empate"}
                  </span>

                  <details className="troca">
                    <summary>trocar este café</summary>
                    <div className="escolha">
                      {ordenadas.map((o) => (
                        <Link
                          key={o.id}
                          href={troca(i === 0 ? "a" : "b", o.id)}
                          data-atual={o.id === p.id}
                        >
                          <span className="nome">{o.lote}</span>
                          <span className="nota">{formatarNota(o.total)}</span>
                        </Link>
                      ))}
                    </div>
                  </details>
                </div>
              );
            })}
          </div>

          {/* atributo por atributo: o número de cada lado, alinhado na mesma
              linha, para a comparação ser leitura e não adivinhação */}
          <div className="espelho-tabela" data-surgir>
            <div className="espelho-topo">
              <span className="rotulo">{esquerda.lote}</span>
              <span className="rotulo">atributo</span>
              <span className="rotulo" style={{ textAlign: "right" }}>
                {direita.lote}
              </span>
            </div>

            {ATRIBUTOS.map(({ chave, nome }) => {
              const va = Number(esquerda[chave]);
              const vb = Number(direita[chave]);
              return (
                <div
                  className="espelho-trilha"
                  key={chave}
                  data-vence={va > vb ? "a" : vb > va ? "b" : "igual"}
                >
                  <span className="espelho-num a">
                    {va.toFixed(1).replace(".", ",")}
                  </span>
                  <span className="espelho-centro">
                    <span className="espelho-nome">{nome}</span>
                    <span className="espelho-par">
                      <span className="espelho-barra a">
                        <i style={{ width: `${va * 10}%` }} />
                      </span>
                      <span className="espelho-barra b">
                        <i style={{ width: `${vb * 10}%` }} />
                      </span>
                    </span>
                  </span>
                  <span className="espelho-num b">
                    {vb.toFixed(1).replace(".", ",")}
                  </span>
                </div>
              );
            })}

            <div
              className="espelho-trilha total"
              data-vence={
                esquerda.total > direita.total
                  ? "a"
                  : direita.total > esquerda.total
                    ? "b"
                    : "igual"
              }
            >
              <span className="espelho-num a">{formatarNota(esquerda.total)}</span>
              <span className="espelho-centro">
                <span className="espelho-nome">total SCA</span>
              </span>
              <span className="espelho-num b">{formatarNota(direita.total)}</span>
            </div>
          </div>

          <p className="rotulo" data-surgir style={{ marginTop: 30 }}>
            outro par?{" "}
            <Link
              href={`/comparar?a=${direita.id}&b=${esquerda.id}`}
              style={{ color: "var(--orange)" }}
            >
              inverter os lados
            </Link>
          </p>
        </section>
      ) : (
        <section className="bloco">
          <p className="vazio">
            São necessárias pelo menos duas provas para comparar.{" "}
            <Link href="/">ver o arquivo</Link>
          </p>
        </section>
      )}
    </>
  );
}
