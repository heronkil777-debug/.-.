import Link from "next/link";
import { FichaProva } from "@/components/ficha-prova";
import { buscarProvas } from "@/lib/supabase";
import { formatarNota, METODOS } from "@/lib/types";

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
        <div className="capa-topo">
          <span>Caderno de degustação</span>
          <span className="ponto" aria-hidden="true" />
          <span>escala SCA</span>
          <span className="ponto" aria-hidden="true" />
          <span>arquivo aberto</span>
        </div>

        <h1 className="titulo">
          Todo café
          <br />
          passa pela <em>mesa.</em>
        </h1>

        <div className="capa-base">
          <p className="capa-lede">
            Cada prova registrada vira uma ficha com nota na escala SCA:
            aroma, acidez, corpo, doçura e final, cada um de 0 a 10.{" "}
            <strong>O que não foi anotado não existe.</strong>
          </p>

          <div className="capa-botoes">
            <Link href="#provas" className="btn">
              Ver as provas
            </Link>
            <Link href="/sobre" className="btn fantasma">
              O método
            </Link>
          </div>
        </div>

        {provas.length > 0 && (
          <div className="estatisticas">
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
        <div className="cab">
          <h2>Provas</h2>
          <p className="cab-nota">
            {melhor ? `destaque: ${melhor.lote} · ${formatarNota(melhor.total)}` : ""}
          </p>
        </div>

        <ul className="filtros">
          <li>
            <Link
              href="/"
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
          <p className="aviso">
            <strong>Prévia local.</strong> Este ambiente não tem rota de rede
            até o Supabase, então as fichas abaixo são o espelho do seed
            renderizado pelo mesmo código. A leitura real do banco está
            comprovada no log de build da Vercel.
          </p>
        )}

        {origem === "erro" && (
          <p className="aviso">
            <strong>Banco fora do ar.</strong> {erro}
          </p>
        )}

        {origem !== "erro" && provas.length === 0 && (
          <p className="vazio">
            Nenhuma prova com esse método.{" "}
            <Link href="/" style={{ color: "var(--coral)" }}>
              ver todas
            </Link>
          </p>
        )}

        {provas.length > 0 && (
          <ul className="provas">
            {provas.map((p) => (
              <FichaProva key={p.id} prova={p} />
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
