import Link from "next/link";
import { buscarArquivo } from "@/lib/supabase";
import { formatarNota, METODOS } from "@/lib/types";
import { porMetodo } from "@/lib/agregados";

export const dynamic = "force-dynamic";
export const metadata = { title: "Métodos" };

/* a régua da dispersão cobre 70–90: abaixo de 70 não há prova neste arquivo */
const MIN = 70;
const MAX = 90;
const pos = (n: number) => ((n - MIN) / (MAX - MIN)) * 100;

export default async function MetodosPage() {
  const { provas } = await buscarArquivo();
  const grupos = porMetodo(provas);

  const naoProvados = METODOS.filter(
    (m) => !provas.some((p) => p.metodo === m)
  );

  return (
    <>
      <section className="capa" style={{ paddingBottom: 0 }}>
        <div className="capa-fita">
          <span>
            arquivo <b>· métodos</b>
          </span>
          <span className="fita-linha" aria-hidden="true" />
          <span>{grupos.length} métodos provados</span>
        </div>

        <h1
          className="titulo"
          style={{ fontSize: "clamp(2.4rem,7.6vw,5.8rem)" }}
        >
          <span className="linha">
            <span style={{ "--i": 0 } as React.CSSProperties}>
              O mesmo grão, <span className="grifo">outro</span> café.
            </span>
          </span>
        </h1>

        <div className="capa-base">
          <p className="capa-lede" data-surgir>
            Trocar o método muda o resultado mesmo com o mesmo lote. Aqui cada
            método aparece com a sua média, o seu teto e o seu piso — a
            extensão da faixa mostra o quanto ele varia.
          </p>
        </div>
      </section>

      <section className="bloco" style={{ paddingTop: 30 }}>
        <div className="grade-met" data-surgir>
          {grupos.map((g) => (
            <Link key={g.metodo} href={`/?metodo=${encodeURIComponent(g.metodo)}#provas`} className="cartao-met">
              <span className="cartao-met-nome">{g.metodo}</span>
              <span className="cartao-met-media">{formatarNota(g.media)}</span>
              <span className="cartao-met-pe">
                <span>{g.n} {g.n === 1 ? "prova" : "provas"}</span>
                <span>
                  {formatarNota(g.base)}–{formatarNota(g.topo)}
                </span>
              </span>
            </Link>
          ))}
        </div>

        <div className="cab" data-surgir style={{ marginTop: 44 }}>
          <h2>Dispersão</h2>
          <p className="cab-nota">piso, média e teto de cada método</p>
        </div>

        <div className="dispersao" data-surgir style={{ marginTop: 14 }}>
          {grupos.map((g) => (
            <div className="disp-linha" key={g.metodo}>
              <span className="disp-nome">{g.metodo}</span>
              <span className="disp-trilho" aria-hidden="true">
                <span
                  className="disp-faixa"
                  style={{
                    left: `${pos(g.base)}%`,
                    width: `${pos(g.topo) - pos(g.base)}%`,
                  }}
                />
                <span
                  className="disp-media"
                  style={{ left: `${pos(g.media)}%` }}
                />
              </span>
              <span className="disp-valor">{formatarNota(g.media)}</span>
            </div>
          ))}
        </div>

        {naoProvados.length > 0 && (
          <p className="vazio" data-surgir style={{ marginTop: 30 }}>
            ainda sem prova: {naoProvados.join(" · ")}
          </p>
        )}
      </section>
    </>
  );
}
