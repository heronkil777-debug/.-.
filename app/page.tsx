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

  const melhor = provas.reduce(
    (acc, p) => (acc === null || p.total > acc.total ? p : acc),
    null as (typeof provas)[number] | null
  );

  return (
    <>
      <section>
        <p className="eyebrow">Caderno de degustação</p>
        <h1>
          Todo café passa pela <em>mesa</em>.
        </h1>
        <p className="lede">
          Cada prova registrada vira uma ficha com nota na escala SCA: aroma,
          acidez, corpo, doçura e final, cada um de 0 a 10. O que não foi anotado
          não existe.
        </p>
        {provas.length > 0 && melhor && (
          <p className="h2note" style={{ marginTop: 18 }}>
            {provas.length} {provas.length === 1 ? "prova" : "provas"} registradas
            {" · "}
            média {formatarNota(provas.reduce((s, p) => s + p.total, 0) / provas.length)}
            {" · "}
            melhor nota: {melhor.lote}, {formatarNota(melhor.total)}
          </p>
        )}
      </section>

      <section>
        <h2>Provas</h2>
        <p className="h2note">
          Ordenadas da mais recente para a mais antiga. Filtre por método.
        </p>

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
                href={`/?metodo=${encodeURIComponent(m)}`}
                className="filtro"
                aria-current={metodo === m ? "true" : undefined}
              >
                {m}
              </Link>
            </li>
          ))}
        </ul>

        {origem === "erro" && (
          <p className="vazio">
            Supabase não configurado. Copie <code>.env.example</code> para{" "}
            <code>.env.local</code> e preencha as duas variáveis.
          </p>
        )}

        {origem === "demo" && (
          <p className="aviso">
            <strong>Prévia local.</strong> Este ambiente de desenvolvimento não
            tem rota de rede até o Supabase, então as 11 fichas abaixo são o
            espelho do seed, renderizado pelo mesmo código. A leitura real do
            banco está comprovada no log de build da Vercel.
          </p>
        )}

        {origem === "erro" && (
          <p className="aviso">Não consegui ler o banco: {erro}</p>
        )}

        {origem !== "erro" && provas.length === 0 && (
          <p className="vazio">
            Nenhuma prova encontrada{metodo ? ` no método ${metodo}` : ""}.{" "}
            <Link href="/" style={{ color: "var(--clay)" }}>
              Ver todas
            </Link>
          </p>
        )}

        {provas.length > 0 && (
          <ul className="fichas">
            {provas.map((p) => (
              <FichaProva key={p.id} prova={p} />
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
