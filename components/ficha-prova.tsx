import Link from "next/link";
import {
  ATRIBUTOS,
  formatarData,
  formatarNota,
  type Prova,
} from "@/lib/types";

/**
 * Uma prova é um registro, não um cartão.
 *
 * `ordem` é o número de linha do caderno — dá ao arquivo a sensação de
 * inventário e não de feed. O perfil sensorial são cinco traços verticais:
 * a assinatura visual de cada café, legível de longe, antes de ler o número.
 */
export function FichaProva({ prova, ordem }: { prova: Prova; ordem: number }) {
  return (
    <li>
      <Link
        href={`/prova/${prova.id}`}
        className="prova"
        data-surgir
        style={{ "--i": ordem % 6 } as React.CSSProperties}
      >
        <span className="prova-num" aria-hidden="true">
          {String(ordem).padStart(2, "0")}
        </span>

        <div className="prova-corpo">
          <p className="prova-nome">
            {prova.lote}
            <span className="seta" aria-hidden="true">
              →
            </span>
          </p>
          <p className="prova-meta">
            <span className="met">{prova.metodo}</span>
            <span className="sep" aria-hidden="true" />
            <span>{prova.produtor}</span>
            <span className="sep esconde" aria-hidden="true" />
            <span className="esconde">
              {prova.regiao} · {prova.estado}
            </span>
            <span className="sep esconde" aria-hidden="true" />
            <span className="esconde">{prova.variedade}</span>
            <span className="sep" aria-hidden="true" />
            <span>{formatarData(prova.data)}</span>
          </p>
        </div>

        <div className="perfil" aria-hidden="true">
          {ATRIBUTOS.map(({ chave }, j) => (
            <span key={chave}>
              <i
                style={
                  {
                    "--h": `${Number(prova[chave]) * 10}%`,
                    "--j": j,
                  } as React.CSSProperties
                }
              />
            </span>
          ))}
        </div>

        <div className="prova-nota">
          {formatarNota(prova.total)}
          <small>SCA</small>
        </div>
      </Link>
    </li>
  );
}
