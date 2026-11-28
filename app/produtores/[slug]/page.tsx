import Link from "next/link";
import { notFound } from "next/navigation";
import { buscarArquivo } from "@/lib/supabase";
import { formatarData, formatarNota } from "@/lib/types";
import { media, porProdutor, slug } from "@/lib/agregados";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { slug: alvo } = await params;
  const { provas } = await buscarArquivo();
  const p = provas.find((x) => slug(x.produtor) === alvo);
  return { title: p ? p.produtor : "Produtor" };
}

export default async function ProdutorPage({ params }: Props) {
  const { slug: alvo } = await params;
  const { provas } = await buscarArquivo();

  const doProdutor = provas
    .filter((p) => slug(p.produtor) === alvo)
    .sort((a, b) => b.total - a.total);

  if (!doProdutor.length) notFound();

  const primeiro = doProdutor[0];
  const grupo = porProdutor(provas).find((p) => p.slug === alvo)!;
  const outros = porProdutor(provas)
    .filter((p) => p.slug !== alvo)
    .slice(0, 4);

  return (
    <>
      <div style={{ paddingTop: "clamp(96px,12vh,128px)" }}>
        <Link href="/produtores" className="voltar">
          ← todos os produtores
        </Link>
      </div>

      <section className="detalhe-capa">
        <p className="detalhe-eyebrow">
          {primeiro.regiao} · {primeiro.estado}
          {primeiro.altitude_m ? ` · ${primeiro.altitude_m} m` : ""}
        </p>
        <h1 className="detalhe-titulo">{primeiro.produtor}</h1>
        <p className="detalhe-sub">
          {doProdutor.length}{" "}
          {doProdutor.length === 1 ? "prova registrada" : "provas registradas"} ·
          variedade {[...new Set(doProdutor.map((p) => p.variedade))].join(", ")} ·
          processo {[...new Set(doProdutor.map((p) => p.processo))].join(", ")}
        </p>
      </section>

      <div className="nota-faixa" data-surgir="seco">
        <span className="nota-faixa-num">{formatarNota(grupo.media)}</span>
        <div className="nota-faixa-lado">
          <span className="rotulo">média SCA do produtor</span>
          <span className="rotulo" style={{ color: "var(--orange)" }}>
            melhor {formatarNota(grupo.melhor.total)} · {grupo.melhor.metodo}
          </span>
        </div>
      </div>

      <section className="bloco">
        <div className="cab" data-surgir>
          <h2>Provas</h2>
          <p className="cab-nota">
            {grupo.metodos.length} {grupo.metodos.length === 1 ? "método" : "métodos"}
          </p>
        </div>

        <ol className="ranking ranking-itens" style={{ marginTop: 10 }}>
          {doProdutor.map((p, i) => (
            <li key={p.id}>
              <Link
                href={`/prova/${p.id}`}
                className="linha-rank"
                data-podio={p.total === grupo.melhor.total}
                data-surgir
                style={{ "--i": i } as React.CSSProperties}
              >
                <span className="rank-pos">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span>
                  <span className="rank-nome">{p.lote}</span>
                  <span className="rank-meta">
                    {p.metodo} · {p.variedade} · {formatarData(p.data)}
                  </span>
                </span>
                <span className="rank-barra" aria-hidden="true">
                  <i
                    style={
                      {
                        width: `${Math.max(
                          4,
                          ((p.total - 70) / Math.max(1, grupo.melhor.total - 70)) *
                            100
                        )}%`,
                        "--i": i,
                      } as React.CSSProperties
                    }
                  />
                </span>
                <span className="rank-nota">{formatarNota(p.total)}</span>
              </Link>
            </li>
          ))}
        </ol>

        <p className="rotulo" data-surgir style={{ marginTop: 26 }}>
          média geral do caderno{" "}
          <b style={{ color: "var(--orange)" }}>{formatarNota(media(provas))}</b>
        </p>

        {outros.length > 0 && (
          <>
            <div className="cab" data-surgir style={{ marginTop: 44 }}>
              <h2>Outros produtores</h2>
            </div>
            <div className="grade-prod" data-surgir style={{ marginTop: 16 }}>
              {outros.map((o) => (
                <Link
                  key={o.slug}
                  href={`/produtores/${o.slug}`}
                  className="cartao-prod"
                >
                  <span className="cartao-prod-topo">
                    <span className="cartao-prod-num">
                      {o.n} {o.n === 1 ? "prova" : "provas"}
                    </span>
                  </span>
                  <span className="cartao-prod-nome">{o.produtor}</span>
                  <span className="cartao-prod-meta">
                    {o.regiao} · {o.estado}
                  </span>
                  <span className="cartao-prod-pe">
                    <span className="cartao-prod-media">
                      {formatarNota(o.media)}
                      <small>média</small>
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          </>
        )}
      </section>
    </>
  );
}
