import Link from "next/link";
import { buscarArquivo } from "@/lib/supabase";
import { formatarData, formatarNota, METODOS } from "@/lib/types";
import { media } from "@/lib/agregados";

export const dynamic = "force-dynamic";
export const metadata = { title: "Ranking" };

type Props = { searchParams: Promise<{ metodo?: string }> };

export default async function RankingPage({ searchParams }: Props) {
  const { metodo } = await searchParams;
  const { provas } = await buscarArquivo();

  const filtradas = metodo ? provas.filter((p) => p.metodo === metodo) : provas;
  const ordenadas = [...filtradas].sort((a, b) => b.total - a.total);
  const melhorNota = ordenadas[0]?.total ?? 0;
  const piorNota = ordenadas.at(-1)?.total ?? 0;

  return (
    <>
      <section className="capa" style={{ paddingBottom: 0 }}>
        <div className="capa-fita">
          <span>
            arquivo <b>· ranking</b>
          </span>
          <span className="fita-linha" aria-hidden="true" />
          <span>{ordenadas.length} provas</span>
        </div>

        <h1
          className="titulo"
          style={{ fontSize: "clamp(2.4rem,7.6vw,5.8rem)" }}
        >
          <span className="linha">
            <span style={{ "--i": 0 } as React.CSSProperties}>
              Tudo em <span className="grifo">ordem</span>.
            </span>
          </span>
        </h1>

        <div className="capa-base">
          <p className="capa-lede" data-surgir>
            Nenhuma nota aqui é ajustada à mão: é a ordenação do Postgres por{" "}
            <strong>total</strong>, o mesmo campo que aparece na ficha. A
            diferença entre o primeiro e o último é de{" "}
            {formatarNota(melhorNota - piorNota)} pontos.
          </p>
        </div>
      </section>

      <section className="bloco" style={{ paddingTop: 28 }}>
        <ul className="filtros" data-surgir="seco">
          <li>
            <Link
              href="/ranking"
              className="filtro"
              aria-current={!metodo ? "true" : undefined}
            >
              todas
            </Link>
          </li>
          {METODOS.map((m) => (
            <li key={m}>
              <Link
                href={`/ranking?metodo=${encodeURIComponent(m)}`}
                className="filtro"
                aria-current={metodo === m ? "true" : undefined}
              >
                {m}
              </Link>
            </li>
          ))}
        </ul>

        <div
          className="cab"
          data-surgir
          style={{ marginTop: 26, marginBottom: 0 }}
        >
          <h2>Ranking</h2>
          <p className="cab-nota">
            média do recorte <b>{formatarNota(media(filtradas))}</b>
          </p>
        </div>

        <ol className="ranking ranking-itens" style={{ marginTop: 10 }}>
          {ordenadas.map((p, i) => (
            <li key={p.id}>
              <Link
                href={`/prova/${p.id}`}
                className="linha-rank"
                data-podio={p.total === melhorNota}
                data-surgir
                style={{ "--i": i % 8 } as React.CSSProperties}
              >
                <span className="rank-pos">
                  {String(i + 1).padStart(2, "0")}
                </span>

                <span>
                  <span className="rank-nome">{p.lote}</span>
                  <span className="rank-meta">
                    {p.produtor} · {p.metodo} · {formatarData(p.data)}
                  </span>
                </span>

                <span className="rank-barra" aria-hidden="true">
                  <i
                    style={
                      {
                        width: `${Math.max(
                          4,
                          ((p.total - 70) / Math.max(1, melhorNota - 70)) * 100
                        )}%`,
                        "--i": i % 8,
                      } as React.CSSProperties
                    }
                  />
                </span>

                <span className="rank-nota">{formatarNota(p.total)}</span>
              </Link>
            </li>
          ))}
        </ol>

        {ordenadas.length === 0 && (
          <p className="vazio">
            Nenhuma prova com esse método. <Link href="/ranking">ver todas</Link>
          </p>
        )}
      </section>
    </>
  );
}
