import Link from "next/link";
import { buscarArquivo } from "@/lib/supabase";
import { formatarNota } from "@/lib/types";
import { EIXOS, normalizarEixo, type ChaveEixo } from "@/lib/agregados";

export const dynamic = "force-dynamic";
export const metadata = { title: "Plano" };

type Props = { searchParams: Promise<{ x?: string; y?: string }> };

/* o plano desenha 0–10 nos dois eixos: é a escala real dos atributos */
const L = 340;
const A = 250;
const M = 34;

const px = (v: number) => M + (v / 10) * L;
const py = (v: number) => A + M - (v / 10) * A;

export default async function PlanoPage({ searchParams }: Props) {
  const { x, y } = await searchParams;
  const eixoX = normalizarEixo(x, "nota_acidez");
  const eixoY = normalizarEixo(y, "nota_corpo");

  const { provas } = await buscarArquivo();

  const nome = (c: ChaveEixo) => EIXOS.find((e) => e.chave === c)!.nome;

  const ordenadas = [...provas].sort(
    (a, b) => Number(b[eixoX]) - Number(a[eixoX])
  );

  const mediaX =
    provas.reduce((s, p) => s + Number(p[eixoX]), 0) / (provas.length || 1);
  const mediaY =
    provas.reduce((s, p) => s + Number(p[eixoY]), 0) / (provas.length || 1);

  /* evita rótulos empilhados: só rotula o primeiro de cada aglomerado */
  const rotulados = new Set<string>();
  for (const p of provas) {
    const chave = `${Math.round(Number(p[eixoX]))}:${Math.round(
      Number(p[eixoY])
    )}`;
    if (!rotulados.has(chave)) rotulados.add(chave);
    else rotulados.delete(p.id);
  }

  return (
    <>
      <section className="capa" style={{ paddingBottom: 0 }}>
        <div className="capa-fita">
          <span>
            arquivo <b>· plano</b>
          </span>
          <span className="fita-linha" aria-hidden="true" />
          <span>{nome(eixoX)} × {nome(eixoY)}</span>
        </div>

        <h1 className="titulo" style={{ fontSize: "clamp(2.2rem,6.6vw,5rem)" }}>
          <span className="linha">
            <span style={{ "--i": 0 } as React.CSSProperties}>
              A forma do <span className="grifo">arquivo</span>.
            </span>
          </span>
        </h1>

        <div className="capa-base">
          <p className="capa-lede" data-surgir>
            Cada ponto é uma prova, posicionada pela média de dois atributos.
            É a única tela onde se vê o caderno inteiro de uma vez: onde o
            arquivo se concentra, o que fica isolado no canto.
          </p>
        </div>
      </section>

      <section className="bloco" style={{ paddingTop: 28 }}>
        <div className="plano-grade" data-surgir="seco">
          <div>
            <p className="rotulo" style={{ marginBottom: 8 }}>
              eixo x
            </p>
            <div className="segmentado">
              {EIXOS.map((e) => (
                <Link
                  key={e.chave}
                  href={`/plano?x=${e.chave}&y=${eixoY}`}
                  aria-current={e.chave === eixoX ? "true" : undefined}
                >
                  {e.nome}
                </Link>
              ))}
            </div>
          </div>

          <div>
            <p className="rotulo" style={{ marginBottom: 8 }}>
              eixo y
            </p>
            <div className="segmentado">
              {EIXOS.filter((e) => e.chave !== eixoX).map((e) => (
                <Link
                  key={e.chave}
                  href={`/plano?x=${eixoX}&y=${e.chave}`}
                  aria-current={e.chave === eixoY ? "true" : undefined}
                >
                  {e.nome}
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div className="plano-caixa" data-surgir="seco">
          <svg
            viewBox={`0 0 ${L + M * 2} ${A + M * 2}`}
            role="img"
            aria-label={`Plano sensorial: ${nome(eixoX)} no eixo horizontal, ${nome(
              eixoY
            )} no vertical`}
          >
            {/* grade */}
            {[0, 2, 4, 6, 8, 10].map((v) => (
              <g key={v}>
                <line
                  className="plano-grade-linha"
                  x1={px(v)}
                  y1={py(0)}
                  x2={px(v)}
                  y2={py(10)}
                />
                <line
                  className="plano-grade-linha"
                  x1={px(0)}
                  y1={py(v)}
                  x2={px(10)}
                  y2={py(v)}
                />
                <text className="plano-eixo-txt" x={px(v)} y={py(0) + 14} textAnchor="middle">
                  {v}
                </text>
                <text
                  className="plano-eixo-txt"
                  x={px(0) - 8}
                  y={py(v) + 3}
                  textAnchor="end"
                >
                  {v}
                </text>
              </g>
            ))}

            {/* médias do arquivo: as linhas que dividem o caderno em quadrantes */}
            <line
              className="plano-media"
              x1={px(mediaX)}
              y1={py(0)}
              x2={px(mediaX)}
              y2={py(10)}
            />
            <line
              className="plano-media"
              x1={px(0)}
              y1={py(mediaY)}
              x2={px(10)}
              y2={py(mediaY)}
            />

            <text
              className="plano-eixo-txt"
              x={px(10)}
              y={py(0) + 28}
              textAnchor="end"
            >
              {nome(eixoX)} →
            </text>
            <text
              className="plano-eixo-txt"
              x={px(0) - 10}
              y={py(10) - 8}
              textAnchor="start"
            >
              ↑ {nome(eixoY)}
            </text>

            {/* pontos */}
            {provas.map((p) => {
              const cx = px(Number(p[eixoX]));
              const cy = py(Number(p[eixoY]));
              const rotular = rotulados.has(p.id);
              return (
                <g key={p.id}>
                  <a href={`/prova/${p.id}`}>
                    <title>
                      {p.lote} · {nome(eixoX)} {Number(p[eixoX]).toFixed(1)} ·{" "}
                      {nome(eixoY)} {Number(p[eixoY]).toFixed(1)} · SCA{" "}
                      {formatarNota(p.total)}
                    </title>
                    <circle className="plano-ponto" cx={cx} cy={cy} r={5.5} />
                  </a>
                  {rotular && (
                    <text className="plano-rotulo" x={cx + 9} y={cy + 3}>
                      {p.lote.split(" (")[0]}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        <div className="plano-grade" style={{ marginTop: 20 }}>
          <div className="legenda">
            <span>
              <i style={{ background: "var(--orange)" }} /> uma prova
            </span>
            <span>
              <i style={{ background: "var(--bone-dim)", opacity: 0.5 }} /> média
              do arquivo
            </span>
          </div>
          <p className="rotulo">
            {provas.length} pontos · {nome(eixoX)} × {nome(eixoY)}
          </p>
        </div>

        <div className="cab" data-surgir style={{ marginTop: 34 }}>
          <h2>Por {nome(eixoX).toLowerCase()}</h2>
          <p className="cab-nota">maior para menor</p>
        </div>

        <div className="lista-eixo" style={{ marginTop: 12 }}>
          {ordenadas.map((p) => (
            <div className="linha-eixo" key={p.id}>
              <Link href={`/prova/${p.id}`}>{p.lote}</Link>
              <span className="trilho" aria-hidden="true">
                <i
                  style={{ width: `${Math.max(3, Number(p[eixoX]) * 10)}%` }}
                />
              </span>
              <span className="val">
                {Number(p[eixoX]).toFixed(1).replace(".", ",")}
              </span>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
