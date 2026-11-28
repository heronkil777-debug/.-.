import Link from "next/link";
import { FichaProva } from "@/components/ficha-prova";
import { buscarProvas } from "@/lib/supabase";
import { ATRIBUTOS, formatarNota, METODOS } from "@/lib/types";

export const dynamic = "force-dynamic";

type Props = {
  searchParams: Promise<{ metodo?: string }>;
};

export default async function Home({ searchParams }: Props) {
  const { metodo } = await searchParams;
  const { provas, origem, erro } = await buscarProvas(metodo);

  const media =
    provas.length > 0
      ? provas.reduce((s, p) => s + p.total, 0) / provas.length
      : 0;

  const melhor = provas.reduce<(typeof provas)[number] | null>(
    (acc, p) => (acc === null || p.total > acc.total ? p : acc),
    null
  );

  const metodosUsados = new Set(provas.map((p) => p.metodo)).size;
  const produtores = new Set(provas.map((p) => p.produtor)).size;

  return (
    <>
      <section className="capa">
        <div className="capa-fita">
          <span>
            caderno <b>nº 01</b>
          </span>
          <span className="fita-linha" aria-hidden="true" />
          <span>escala SCA</span>
          <span className="fita-linha" aria-hidden="true" />
          <span>arquivo aberto</span>
        </div>

        <span className="fantasma" aria-hidden="true">
          {String(provas.length || 11).padStart(2, "0")}
        </span>

        <h1 className="titulo">
          <span className="linha">
            <span style={{ "--i": 0 } as React.CSSProperties}>
              Todo café
            </span>
          </span>
          <span className="linha">
            <span style={{ "--i": 1 } as React.CSSProperties}>
              passa pela <span className="grifo">mesa</span>.
            </span>
          </span>
        </h1>

        <div className="capa-base">
          <div data-surgir>
            <p className="capa-lede">
              Cada prova registrada vira uma ficha com nota na escala SCA:
              aroma, acidez, corpo, doçura e final, cada um de 0 a 10.{" "}
              <strong>O que não foi anotado não existe.</strong>
            </p>

            <div className="capa-botoes">
              <Link href="#provas" className="btn">
                Ver as provas
                <span className="seta" aria-hidden="true">
                  →
                </span>
              </Link>
              <Link href="/sobre" className="btn fantasma">
                O método
              </Link>
            </div>
          </div>

          <ul className="capa-perfil" data-surgir>
            {ATRIBUTOS.map(({ nome }, i) => (
              <li key={nome}>
                <i aria-hidden="true">{String(i + 1).padStart(2, "0")}</i>
                {nome}
                <b>0–10</b>
              </li>
            ))}
          </ul>
        </div>

        {provas.length > 0 && (
          <div className="tira" data-surgir="seco">
            <div className="est">
              <span className="est-num">{provas.length}</span>
              <span className="est-rot">provas</span>
            </div>
            <div className="est">
              <span className="est-num hot">{formatarNota(media)}</span>
              <span className="est-rot">média SCA</span>
            </div>
            <div className="est">
              <span className="est-num">
                {melhor ? formatarNota(melhor.total) : "—"}
              </span>
              <span className="est-rot">melhor nota</span>
            </div>
            <div className="est">
              <span className="est-num">{produtores}</span>
              <span className="est-rot">produtores</span>
            </div>
            <div className="est">
              <span className="est-num">{metodosUsados}</span>
              <span className="est-rot">métodos</span>
            </div>
          </div>
        )}
      </section>

      <section className="bloco" id="provas">
        <div className="cab" data-surgir>
          <h2>Provas</h2>
          <p className="cab-nota">
            {melhor ? (
              <>
                destaque <b>{melhor.lote}</b> · {formatarNota(melhor.total)}
              </>
            ) : (
              "arquivo vazio"
            )}
          </p>
        </div>

        <ul className="filtros" data-surgir="seco">
          <li>
            <Link
              href="/#provas"
              className="filtro"
              aria-current={!metodo ? "true" : undefined}
            >
              todas
            </Link>
          </li>
          {METODOS.map((m) => (
            <li key={m}>
              <Link
                href={`/?metodo=${encodeURIComponent(m)}#provas`}
                className="filtro"
                aria-current={metodo === m ? "true" : undefined}
              >
                {m}
              </Link>
            </li>
          ))}
        </ul>

        {origem === "demo" && (
          <p className="aviso" data-surgir>
            <strong>Prévia local.</strong> Este ambiente não tem rota de rede até
            o Supabase, então as fichas abaixo são o espelho do seed renderizado
            pelo mesmo código. A leitura real do banco está comprovada no log de
            build da Vercel.
          </p>
        )}

        {origem === "erro" && (
          <p className="aviso" data-surgir>
            <strong>Banco fora do ar.</strong> {erro}
          </p>
        )}

        {origem !== "erro" && provas.length === 0 && (
          <p className="vazio" data-surgir>
            Nenhuma prova com esse método. <Link href="/">ver todas</Link>
          </p>
        )}

        {provas.length > 0 && (
          <ul className="provas">
            {provas.map((p, i) => (
              <FichaProva key={p.id} prova={p} ordem={i + 1} />
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
