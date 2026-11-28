import Link from "next/link";
import { buscarArquivo } from "@/lib/supabase";
import { formatarData, formatarNota } from "@/lib/types";
import { porData } from "@/lib/agregados";

export const dynamic = "force-dynamic";
export const metadata = { title: "Diário" };

const SEMANA = [
  "domingo",
  "segunda",
  "terça",
  "quarta",
  "quinta",
  "sexta",
  "sábado",
];

function diaDaSemana(iso: string): string {
  /* meio-dia evita que o fuso empurre a data para o dia anterior */
  const d = new Date(`${iso}T12:00:00`);
  return SEMANA[d.getDay()] ?? "";
}

export default async function DiarioPage() {
  const { provas } = await buscarArquivo();
  const dias = porData(provas);

  const primeiros = provas.length
    ? provas.reduce((a, b) => (a.data < b.data ? a : b)).data
    : null;

  return (
    <>
      <section className="capa" style={{ paddingBottom: 0 }}>
        <div className="capa-fita">
          <span>
            arquivo <b>· diário</b>
          </span>
          <span className="fita-linha" aria-hidden="true" />
          <span>{dias.length} dias de bancada</span>
        </div>

        <h1 className="titulo" style={{ fontSize: "clamp(2.4rem,7.6vw,5.8rem)" }}>
          <span className="linha">
            <span style={{ "--i": 0 } as React.CSSProperties}>
              O caderno, <span className="grifo">dia</span> por dia.
            </span>
          </span>
        </h1>

        <div className="capa-base">
          <p className="capa-lede" data-surgir>
            Prova é registro com data. Lido em ordem, o arquivo vira um diário
            de bancada: o que foi provado, com que método e o que ficou anotado
            na taça.
          </p>
          {primeiros && (
            <p className="rotulo" data-surgir style={{ alignSelf: "end" }}>
              desde <b style={{ color: "var(--orange)" }}>{formatarData(primeiros)}</b>
            </p>
          )}
        </div>
      </section>

      <section className="bloco" style={{ paddingTop: 34 }}>
        <div className="diario">
          {dias.map((d) => (
            <article className="dia" key={d.data} data-surgir>
              <div className="dia-data">
                {formatarData(d.data)}
                <span className="dia-quando">
                  {diaDaSemana(d.data)} · {d.n} {d.n === 1 ? "prova" : "provas"}
                </span>
              </div>

              <div className="dia-corpo">
                {d.provas.map((p) => (
                  <div key={p.id} style={{ marginBottom: 18 }}>
                    <div className="dia-nota">
                      <b>{formatarNota(p.total)}</b>
                      <span>
                        {p.metodo} · {p.produtor}
                      </span>
                    </div>
                    <Link href={`/prova/${p.id}`} className="dia-lote">
                      {p.lote}
                    </Link>
                    {p.comentario && <p className="dia-citacao">“{p.comentario}”</p>}
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>

        {dias.length === 0 && <p className="vazio">O diário está vazio.</p>}
      </section>
    </>
  );
}
