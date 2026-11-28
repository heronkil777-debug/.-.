import Link from "next/link";
import { notFound } from "next/navigation";
import { BarrasAtributos } from "@/components/barras-atributos";
import { NotaAnimada } from "@/components/nota-animada";
import { buscarProva } from "@/lib/supabase";
import { formatarData, formatarTempo } from "@/lib/types";

export const dynamic = "force-dynamic";

/* circunferência do arco da nota: 2πr com r = 46 */
const RAIO = 46;
const VOLTA = 2 * Math.PI * RAIO;

export default async function ProvaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const prova = await buscarProva(id);

  if (!prova) notFound();

  const tempo = formatarTempo(prova.tempo_s);

  /* a nota ocupa 70 pontos do arco: 70–100 vira leitura cheia */
  const preenchido = Math.max(0, Math.min(1, (prova.total - 70) / 30));

  const tecnicos: Array<[string, string]> = [];
  if (prova.dose_g !== null) tecnicos.push(["dose", `${prova.dose_g} g`]);
  if (prova.agua_ml !== null) tecnicos.push(["água", `${prova.agua_ml} ml`]);
  if (prova.ratio !== null)
    tecnicos.push(["ratio", `1:${Number(prova.ratio).toFixed(1)}`]);
  if (prova.temp_c !== null)
    tecnicos.push(["temperatura", `${Number(prova.temp_c).toFixed(0)} °C`]);
  if (tempo) tecnicos.push(["tempo", tempo]);
  if (prova.moagem) tecnicos.push(["moagem", prova.moagem]);
  tecnicos.push(["provador", prova.provador]);

  return (
    <>
      <div style={{ paddingTop: "clamp(96px,12vh,128px)" }}>
        <Link href="/#provas" className="voltar">
          ← todas as provas
        </Link>
      </div>

      <section className="detalhe-capa">
        <div>
          <p className="detalhe-eyebrow">{prova.metodo}</p>
          <h1 className="detalhe-titulo">{prova.lote}</h1>
          <p className="detalhe-sub">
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

        <div className="nota-heroi">
          <svg className="arco" viewBox="0 0 100 100" aria-hidden="true">
            <circle className="trilho" cx="50" cy="50" r={RAIO} />
            <circle
              className="valor"
              cx="50"
              cy="50"
              r={RAIO}
              style={
                {
                  "--dash": VOLTA.toFixed(2),
                  "--off": (VOLTA * (1 - preenchido)).toFixed(2),
                } as React.CSSProperties
              }
            />
          </svg>
          <NotaAnimada valor={prova.total} />
          <small>pontos SCA</small>
        </div>
      </section>

      <section className="bloco">
        <div className="duplo">
          <div data-surgir>
            <h3 className="sub">Perfil sensorial</h3>
            <BarrasAtributos valores={prova} />
          </div>

          <div data-surgir style={{ "--i": 1 } as React.CSSProperties}>
            <h3 className="sub">Preparo</h3>
            <dl className="ficha-tecnica">
              {tecnicos.map(([rot, val]) => (
                <div key={rot}>
                  <dt>{rot}</dt>
                  <dd>{val}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {prova.comentario && (
        <section className="bloco">
          <h3 className="sub" data-surgir>
            Na taça
          </h3>
          <div data-surgir>
            <blockquote>{prova.comentario}</blockquote>
          </div>
        </section>
      )}
    </>
  );
}
