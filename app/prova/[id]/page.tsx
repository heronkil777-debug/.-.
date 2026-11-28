import Link from "next/link";
import { notFound } from "next/navigation";
import { BarrasAtributos } from "@/components/barras-atributos";
import { buscarProva } from "@/lib/supabase";
import {
  formatarData,
  formatarNota,
  formatarTempo,
} from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function ProvaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const prova = await buscarProva(id);

  if (!prova) notFound();

  const tempo = formatarTempo(prova.tempo_s);

  return (
    <article>
      <Link href="/" className="voltar">
        ← todas as provas
      </Link>

      <div className="detalhe-topo">
        <div>
          <p className="eyebrow">{prova.metodo}</p>
          <h1 style={{ fontSize: "clamp(2rem,5vw,3.1rem)", marginBottom: 8 }}>
            {prova.lote}
          </h1>
          <p className="lede" style={{ fontSize: "0.95rem" }}>
            {prova.produtor} · {prova.regiao}, {prova.estado}
            {prova.altitude_m ? ` · ${prova.altitude_m} m` : ""}
          </p>
          <div className="detalhe-meta">
            <span>{formatarData(prova.data)}</span>
            <span>{prova.variedade}</span>
            <span>{prova.processo}</span>
            <span>torra {prova.torra}</span>
            {prova.safra && <span>safra {prova.safra}</span>}
          </div>
        </div>
        <div className="nota-grande">
          {formatarNota(prova.total)}
          <span>pontos SCA</span>
        </div>
      </div>

      <div className="duas-colunas">
        <div className="card">
          <h2 style={{ fontSize: "1.05rem", marginBottom: 16 }}>
            Perfil sensorial
          </h2>
          <BarrasAtributos valores={prova} />
        </div>

        <div className="card">
          <h2 style={{ fontSize: "1.05rem", marginBottom: 16 }}>
            Preparo
          </h2>
          <dl className="ficha-tecnica">
            {prova.dose_g !== null && (
              <>
                <dt>dose</dt>
                <dd>{prova.dose_g} g</dd>
              </>
            )}
            {prova.agua_ml !== null && (
              <>
                <dt>água</dt>
                <dd>{prova.agua_ml} ml</dd>
              </>
            )}
            {prova.ratio !== null && (
              <>
                <dt>ratio</dt>
                <dd>1:{Number(prova.ratio).toFixed(1)}</dd>
              </>
            )}
            {prova.temp_c !== null && (
              <>
                <dt>temperatura</dt>
                <dd>{Number(prova.temp_c).toFixed(0)} °C</dd>
              </>
            )}
            {tempo && (
              <>
                <dt>tempo</dt>
                <dd>{tempo}</dd>
              </>
            )}
            {prova.moagem && (
              <>
                <dt>moagem</dt>
                <dd>{prova.moagem}</dd>
              </>
            )}
            <dt>provador</dt>
            <dd>{prova.provador}</dd>
          </dl>
        </div>
      </div>

      {prova.comentario && (
        <section>
          <h2>Na taça</h2>
          <blockquote>{prova.comentario}</blockquote>
        </section>
      )}
    </article>
  );
}
