import Link from "next/link";
import { buscarArquivo } from "@/lib/supabase";
import { formatarNota } from "@/lib/types";
import { porProdutor } from "@/lib/agregados";

export const dynamic = "force-dynamic";
export const metadata = { title: "Produtores" };

export default async function ProdutoresPage() {
  const { provas } = await buscarArquivo();
  const produtores = porProdutor(provas);

  const estados = new Set(produtores.map((p) => p.estado)).size;
  const altitudes = produtores
    .map((p) => p.altitude)
    .filter((a): a is number => typeof a === "number");

  return (
    <>
      <section className="capa" style={{ paddingBottom: 0 }}>
        <div className="capa-fita">
          <span>
            arquivo <b>· produtores</b>
          </span>
          <span className="fita-linha" aria-hidden="true" />
          <span>{estados} estados</span>
        </div>

        <h1
          className="titulo"
          style={{ fontSize: "clamp(2.4rem,7.6vw,5.8rem)" }}
        >
          <span className="linha">
            <span style={{ "--i": 0 } as React.CSSProperties}>
              Quem <span className="grifo">plantou</span> isso.
            </span>
          </span>
        </h1>

        <div className="capa-base">
          <p className="capa-lede" data-surgir>
            Cada nome abaixo é um sítio com endereço, altitude e método de
            processamento. A nota do cartão é a média das provas registradas
            daquele produtor — não o melhor resultado dele.
          </p>

          {altitudes.length > 0 && (
            <p className="rotulo" data-surgir style={{ alignSelf: "end" }}>
              altitude média{" "}
              <b style={{ color: "var(--orange)" }}>
                {Math.round(
                  altitudes.reduce((s, a) => s + a, 0) / altitudes.length
                )}{" "}
                m
              </b>
            </p>
          )}
        </div>
      </section>

      <section className="bloco" style={{ paddingTop: 30 }}>
        <div className="grade-prod" data-surgir>
          {produtores.map((p, i) => (
            <Link
              key={p.slug}
              href={`/produtores/${p.slug}`}
              className="cartao-prod"
              style={{ "--i": i } as React.CSSProperties}
            >
              <span className="cartao-prod-topo">
                <span className="cartao-prod-num">
                  <b>{String(i + 1).padStart(2, "0")}</b> · {p.n}{" "}
                  {p.n === 1 ? "prova" : "provas"}
                </span>
                <span className="cartao-prod-num">
                  {p.melhor.total === p.media
                    ? ""
                    : `topo ${formatarNota(p.melhor.total)}`}
                </span>
              </span>

              <span className="cartao-prod-nome">{p.produtor}</span>

              <span className="cartao-prod-meta">
                {p.regiao} · {p.estado}
                {p.altitude ? ` · ${p.altitude} m` : ""}
              </span>

              <span className="cartao-prod-pe">
                <span className="cartao-prod-media">
                  {formatarNota(p.media)}
                  <small>média SCA</small>
                </span>
                <span className="tags">
                  {p.metodos.map((m) => (
                    <span className="tag" key={m}>
                      {m}
                    </span>
                  ))}
                </span>
              </span>
            </Link>
          ))}
        </div>

        {produtores.length === 0 && (
          <p className="vazio">O arquivo ainda não tem produtores.</p>
        )}
      </section>
    </>
  );
}
